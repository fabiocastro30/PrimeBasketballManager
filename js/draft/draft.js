import { ECONOMY } from '../config/constants.js';
import { createRng } from '../core/rng.js';
import { syncRotationAfterRosterChange } from '../gm/rotation.js';
import { recalculateTeamFinance } from '../gm/salary.js';
import { logTransaction } from '../gm/transactions.js';
import { runDraftLottery } from './lottery.js';
import { buildFullDraftOrder } from './order.js';
import { generateDraftClass } from './prospects.js';
import { buildRookieContract } from './rookieContract.js';

/**
 * Inicializa loteria, ordem de 60 escolhas e classe de prospectos para o Draft.
 */
export function initDraftSession(league, seed = 'DRAFT') {
  if (league.draft && league.draft.seasonYear === league.seasonYear && !league.draft.completed) {
    return league.draft;
  }

  const lotteryResults = runDraftLottery(league, seed);
  const order = buildFullDraftOrder(league, lotteryResults, seed);
  const draftClass = generateDraftClass(league, seed);

  league.draft = {
    seasonYear: league.seasonYear || 2026,
    lotteryResults,
    order,
    classStrength: draftClass.strength,
    prospects: draftClass.prospects,
    picksMade: [],
    currentPickIndex: 0,
    completed: false,
  };

  return league.draft;
}

export function getCurrentDraftSlot(league) {
  const d = league.draft;
  if (!d || d.completed || d.currentPickIndex >= d.order.length) return null;
  return d.order[d.currentPickIndex];
}

/**
 * Executa uma escolha do Draft (usuário ou IA), criando contrato rookie ou stashing se elenco cheio.
 */
export function executeDraftPick(league, prospectId) {
  const d = league.draft;
  if (!d || d.completed) throw new Error('Draft já foi concluído.');
  const slot = getCurrentDraftSlot(league);
  if (!slot) throw new Error('Nenhuma escolha pendente no Draft.');

  const prospect = d.prospects.find((p) => p.id === prospectId && !p.draftedBy);
  if (!prospect) throw new Error('Prospecto indisponível.');

  const team = league.teams.find((t) => t.id === slot.ownerTeamId);
  if (!team) throw new Error('Time dono da pick não encontrado.');

  prospect.draftedBy = team.id;
  prospect.pickNumber = slot.pickNumber;

  const contract = buildRookieContract(slot.pickNumber, slot.round, league.seasonYear || 2026);
  const playerObj = {
    id: prospect.id,
    firstName: prospect.firstName,
    lastName: prospect.lastName,
    name: prospect.name,
    age: prospect.age,
    country: prospect.country,
    position: prospect.position,
    heightCm: prospect.heightCm,
    weightKg: prospect.weightKg,
    ratings: { ...prospect.ratings },
    potential: prospect.potential,
    overall: prospect.overall,
    durability: prospect.durability,
    contract,
    teamId: team.id,
    depth: 10,
    isRookie: true,
    draftYear: league.seasonYear || 2026,
    draftPick: slot.pickNumber,
  };

  league.players[playerObj.id] = playerObj;

  let stashed = false;
  if (team.roster.length < ECONOMY.MAX_ROSTER) {
    team.roster.push(playerObj.id);
    recalculateTeamFinance(team, league.players);
    syncRotationAfterRosterChange(team, league.players);
  } else {
    team.stashed = team.stashed || [];
    team.stashed.push(playerObj.id);
    stashed = true;
  }

  d.picksMade.push({
    pickNumber: slot.pickNumber,
    round: slot.round,
    teamId: team.id,
    originalTeamId: slot.originalTeamId,
    playerId: playerObj.id,
    playerName: playerObj.name,
    position: playerObj.position,
    overall: playerObj.overall,
    potential: playerObj.potential,
    stashed,
  });

  logTransaction(league, {
    type: 'sign',
    teamIds: [team.id],
    summary: `Draft #${slot.pickNumber}: ${team.abbr} selecionou ${playerObj.name} (${playerObj.position}, OVR ${playerObj.overall})${stashed ? ' [Stashed]' : ''}.`,
  });

  d.currentPickIndex += 1;
  if (d.currentPickIndex >= d.order.length) {
    finalizeDraft(league);
  }

  return playerObj;
}

/**
 * IA escolhe o melhor prospecto disponível considerando necessidade e cronologia.
 */
export function aiPickProspect(league, seed = 'DRAFT_AI') {
  const d = league.draft;
  const slot = getCurrentDraftSlot(league);
  if (!slot) return null;

  const team = league.teams.find((t) => t.id === slot.ownerTeamId);
  const gmProfile = league.gmProfiles?.[team.id] || { timeline: 'balanced', needs: [] };
  const rng = createRng(`${seed}::aiPick::${d.seasonYear}::${slot.pickNumber}`);

  const available = d.prospects.filter((p) => !p.draftedBy);
  if (available.length === 0) {
    finalizeDraft(league);
    return null;
  }

  let best = available[0];
  let bestScore = -Infinity;

  for (const p of available.slice(0, 20)) {
    const base =
      gmProfile.timeline === 'rebuild'
        ? p.potential * 0.58 + p.overall * 0.42
        : gmProfile.timeline === 'winNow'
        ? p.overall * 0.72 + p.potential * 0.28
        : p.trueScore;
    const needBonus = gmProfile.needs?.includes(p.position) ? 2.5 : 0;
    const score = base + needBonus + rng.normal(0, 1.8);
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }

  return executeDraftPick(league, best.id);
}

export function simulateUntilUserPick(league, userTeamId, seed = 'DRAFT_AI') {
  let safety = 0;
  while (league.draft && !league.draft.completed && safety < 70) {
    const slot = getCurrentDraftSlot(league);
    if (!slot || slot.ownerTeamId === userTeamId) break;
    aiPickProspect(league, seed);
    safety++;
  }
}

export function simulateRemainingDraft(league, seed = 'DRAFT_AI') {
  let safety = 0;
  while (league.draft && !league.draft.completed && safety < 70) {
    aiPickProspect(league, seed);
    safety++;
  }
}

function finalizeDraft(league) {
  const d = league.draft;
  d.completed = true;

  // Prospectos não draftados entram na Free Agency
  if (!league.freeAgency) league.freeAgency = { pool: [], day: 1, offers: [] };
  for (const p of d.prospects) {
    if (!p.draftedBy) {
      const undrafted = {
        ...p,
        teamId: null,
        contract: { salary: ECONOMY.MIN_SALARY, years: 1, guaranteed: true, option: null },
        isRookie: true,
      };
      league.players[undrafted.id] = undrafted;
      if (!league.freeAgency.pool.includes(undrafted.id)) {
        league.freeAgency.pool.push(undrafted.id);
      }
    }
  }
}
