import { ECONOMY } from '../config/constants.js';
import { createRng } from '../core/rng.js';
import { diffDays } from '../season/calendar.js';
import { syncRotationAfterRosterChange } from './rotation.js';
import { recalculateTeamFinance } from './salary.js';
import { logTransaction } from './transactions.js';
import { computePickValue, computePlayerValue } from './value.js';

/**
 * Garante que todos os times possuam picks dos próximos 4 drafts (1ª e 2ª rodadas).
 */
export function ensureTeamPicks(league) {
  if (!Array.isArray(league.picks)) {
    league.picks = [];
  }
  const baseYear = (league.seasonYear || 2026) + 1;
  const existingIds = new Set(league.picks.map((p) => p.id));

  for (let offset = 0; offset < 4; offset++) {
    const year = baseYear + offset;
    for (const team of league.teams) {
      for (const round of [1, 2]) {
        const id = `pick_${year}_r${round}_${team.id}`;
        if (!existingIds.has(id)) {
          league.picks.push({
            id,
            year,
            round,
            originalTeamId: team.id,
            ownerTeamId: team.id,
            protection: null,
          });
          existingIds.add(id);
        }
      }
    }
  }
  return league.picks;
}

export function isPastTradeDeadline(league) {
  if (league.phase === 'offseason' || league.phase === 'preseason') return false;
  if (league.phase === 'playin' || league.phase === 'playoffs' || league.phase === 'finals') return true;
  const cur = league.calendar?.currentDate;
  if (!cur) return false;
  const deadline = `${(league.seasonYear || 2026) + 1}-02-05`;
  return cur > deadline;
}

/**
 * Regra Stepien simplificada: não ficar sem nenhuma 1ª rodada em 2 anos consecutivos futuros.
 */
function violatesStepien(league, teamId, outgoingPickIds, incomingPickIds) {
  const baseYear = (league.seasonYear || 2026) + 1;
  const outSet = new Set(outgoingPickIds);
  const inSet = new Set(incomingPickIds);

  const firstsByYear = {};
  for (let y = baseYear; y < baseYear + 4; y++) {
    firstsByYear[y] = 0;
  }

  for (const p of league.picks || []) {
    if (p.round !== 1 || p.year < baseYear || p.year >= baseYear + 4) continue;
    const stays = p.ownerTeamId === teamId && !outSet.has(p.id);
    const arrives = inSet.has(p.id);
    if (stays || arrives) {
      firstsByYear[p.year] += 1;
    }
  }

  for (let y = baseYear; y < baseYear + 3; y++) {
    if (firstsByYear[y] === 0 && firstsByYear[y + 1] === 0) {
      return true;
    }
  }
  return false;
}

/**
 * Valida legalidade completa de uma troca (deadline, matching salarial, elenco 12-15, Stepien, 60 dias).
 */
export function validateTrade(
  league,
  { teamAId, teamBId, playersFromA = [], playersFromB = [], picksFromA = [], picksFromB = [] }
) {
  const errors = [];
  if (teamAId === teamBId) errors.push('Selecione dois times diferentes.');
  if (isPastTradeDeadline(league)) errors.push('Prazo de trocas encerrado (após 5 de fevereiro).');

  if (playersFromA.length + picksFromA.length === 0 || playersFromB.length + picksFromB.length === 0) {
    errors.push('Ambos os times precisam enviar pelo menos um ativo.');
  }

  const teamA = league.teams.find((t) => t.id === teamAId);
  const teamB = league.teams.find((t) => t.id === teamBId);
  if (!teamA || !teamB) {
    return { valid: false, errors: ['Time inválido na troca.'] };
  }

  // Sem duplicatas
  if (new Set(playersFromA).size !== playersFromA.length || new Set(playersFromB).size !== playersFromB.length) {
    errors.push('Jogador duplicado na proposta.');
  }

  const curDate = league.calendar?.currentDate;
  const checkRecentTrade = (pid) => {
    const p = league.players[pid];
    if (p?.lastTradedDate && curDate && diffDays(p.lastTradedDate, curDate) < 60) {
      errors.push(`${p.name} foi trocado há menos de 60 dias.`);
    }
  };
  playersFromA.forEach(checkRecentTrade);
  playersFromB.forEach(checkRecentTrade);

  // Tamanho dos elencos (12-15)
  const newSizeA = teamA.roster.length - playersFromA.length + playersFromB.length;
  const newSizeB = teamB.roster.length - playersFromB.length + playersFromA.length;
  if (newSizeA < ECONOMY.MIN_ROSTER || newSizeA > ECONOMY.MAX_ROSTER) {
    errors.push(`${teamA.abbr} ficaria com ${newSizeA} jogadores (permitido: 12–15).`);
  }
  if (newSizeB < ECONOMY.MIN_ROSTER || newSizeB > ECONOMY.MAX_ROSTER) {
    errors.push(`${teamB.abbr} ficaria com ${newSizeB} jogadores (permitido: 12–15).`);
  }

  // Matching salarial
  const sumSal = (ids) => ids.reduce((s, id) => s + (league.players[id]?.contract?.salary || 0), 0);
  const outSalA = sumSal(playersFromA);
  const outSalB = sumSal(playersFromB);

  const checkSalaryMatch = (team, outgoing, incoming) => {
    const capSpace = team.finance?.capSpace ?? 0;
    if (capSpace >= incoming - outgoing) return true;
    return incoming <= outgoing * 1.25 + 100;
  };

  if (!checkSalaryMatch(teamA, outSalA, outSalB)) {
    errors.push(`Salário não fecha para ${teamA.abbr} (regra 125% + $100K).`);
  }
  if (!checkSalaryMatch(teamB, outSalB, outSalA)) {
    errors.push(`Salário não fecha para ${teamB.abbr} (regra 125% + $100K).`);
  }

  // Regra Stepien
  if (violatesStepien(league, teamAId, picksFromA, picksFromB)) {
    errors.push(`${teamA.abbr} violaria a regra Stepien (2 anos seguidos sem 1ª rodada).`);
  }
  if (violatesStepien(league, teamBId, picksFromB, picksFromA)) {
    errors.push(`${teamB.abbr} violaria a regra Stepien (2 anos seguidos sem 1ª rodada).`);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Avalia proposta sob a ótica da IA do time B (receptor da proposta do usuário A).
 */
export function evaluateTradeAi(league, offer, seed = 'TRADE') {
  const validation = validateTrade(league, offer);
  if (!validation.valid) {
    return { accepted: false, reason: validation.errors[0], validation };
  }

  const { teamBId, playersFromA = [], playersFromB = [], picksFromA = [], picksFromB = [] } = offer;
  const gmProfile = league.gmProfiles?.[teamBId] || { timeline: 'balanced', needs: [] };
  const year = league.seasonYear || 2026;
  const rng = createRng(`${seed}::trade::${teamBId}::${playersFromA.join(',')}::${playersFromB.join(',')}`);

  const pickById = Object.fromEntries((league.picks || []).map((p) => [p.id, p]));
  const sumAssets = (pIds, pkIds) => {
    let val = 0;
    for (const id of pIds) {
      if (league.players[id]) val += computePlayerValue(league.players[id], { gmProfile });
    }
    for (const id of pkIds) {
      if (pickById[id]) val += computePickValue(pickById[id], year);
    }
    return val;
  };

  const incomingToB = sumAssets(playersFromA, picksFromA);
  const outgoingFromB = sumAssets(playersFromB, picksFromB);

  const hasStarOut = playersFromB.some((id) => (league.players[id]?.overall ?? 0) >= 88);
  const baseThreshold = gmProfile.timeline === 'winNow' ? 1.02 : gmProfile.timeline === 'rebuild' ? 0.98 : 1.00;
  const threshold = hasStarOut ? Math.max(baseThreshold, 1.15) : baseThreshold;
  const noise = rng.float(0.96, 1.04);

  const ratio = outgoingFromB > 0 ? (incomingToB * noise) / outgoingFromB : 2;

  if (ratio >= threshold) {
    return { accepted: true, reason: 'Proposta aceita pela diretoria adversária.', ratio };
  }

  return {
    accepted: false,
    reason: hasStarOut
      ? 'Não trocamos nossa estrela sem um pacote claramente superior.'
      : 'Valor insuficiente pelo pacote pedido. Adicione um jogador ou escolha de draft.',
    ratio,
  };
}

/**
 * Executa troca atômica após validar.
 */
export function executeTrade(league, offer) {
  const check = validateTrade(league, offer);
  if (!check.valid) {
    throw new Error(`Troca ilegal: ${check.errors.join(' ')}`);
  }

  const { teamAId, teamBId, playersFromA = [], playersFromB = [], picksFromA = [], picksFromB = [] } = offer;
  const teamA = league.teams.find((t) => t.id === teamAId);
  const teamB = league.teams.find((t) => t.id === teamBId);

  const setA = new Set(playersFromA);
  const setB = new Set(playersFromB);

  teamA.roster = teamA.roster.filter((id) => !setA.has(id)).concat(playersFromB);
  teamB.roster = teamB.roster.filter((id) => !setB.has(id)).concat(playersFromA);

  const curDate = league.calendar?.currentDate || `${league.seasonYear || 2026}-10-20`;
  for (const pid of playersFromA) {
    if (league.players[pid]) {
      league.players[pid].teamId = teamBId;
      league.players[pid].lastTradedDate = curDate;
    }
  }
  for (const pid of playersFromB) {
    if (league.players[pid]) {
      league.players[pid].teamId = teamAId;
      league.players[pid].lastTradedDate = curDate;
    }
  }

  for (const pkId of picksFromA) {
    const pk = league.picks.find((p) => p.id === pkId);
    if (pk) pk.ownerTeamId = teamBId;
  }
  for (const pkId of picksFromB) {
    const pk = league.picks.find((p) => p.id === pkId);
    if (pk) pk.ownerTeamId = teamAId;
  }

  // Remove de tradeBlocks
  teamA.tradeBlock = (teamA.tradeBlock || []).filter((id) => !setA.has(id));
  teamB.tradeBlock = (teamB.tradeBlock || []).filter((id) => !setB.has(id));

  recalculateTeamFinance(teamA, league.players);
  recalculateTeamFinance(teamB, league.players);
  syncRotationAfterRosterChange(teamA, league.players);
  syncRotationAfterRosterChange(teamB, league.players);

  const namesA = playersFromA.map((id) => league.players[id]?.name).filter(Boolean);
  const namesB = playersFromB.map((id) => league.players[id]?.name).filter(Boolean);
  logTransaction(league, {
    type: 'trade',
    teamIds: [teamAId, teamBId],
    summary: `Troca ${teamA.abbr} ↔ ${teamB.abbr}: ${[...namesA, `${picksFromA.length} pick(s)`].join(', ')} por ${[...namesB, `${picksFromB.length} pick(s)`].join(', ')}.`,
  });

  return true;
}

/**
 * Gera 0–2 propostas ativas da IA para jogadores no trade block do usuário.
 */
export function generateAiTradeProposals(league, userTeamId, seed = 'AI_OFFERS') {
  const userTeam = league.teams.find((t) => t.id === userTeamId);
  if (!userTeam || !userTeam.tradeBlock?.length || isPastTradeDeadline(league)) return [];

  const rng = createRng(`${seed}::proposals::${league.calendar?.currentDate || ''}`);
  const proposals = [];

  for (const targetPid of userTeam.tradeBlock.slice(0, 2)) {
    const targetPlayer = league.players[targetPid];
    if (!targetPlayer) continue;

    const candidates = league.teams.filter((t) => t.id !== userTeamId && t.roster.length >= 13);
    const partner = rng.pick(candidates);
    const partnerPlayers = partner.roster
      .map((id) => league.players[id])
      .filter(Boolean)
      .sort((a, b) => Math.abs(a.contract.salary - targetPlayer.contract.salary) - Math.abs(b.contract.salary - targetPlayer.contract.salary));

    const offeredPlayer = partnerPlayers[0];
    if (!offeredPlayer) continue;

    const offer = {
      teamAId: userTeamId,
      teamBId: partner.id,
      playersFromA: [targetPid],
      playersFromB: [offeredPlayer.id],
      picksFromA: [],
      picksFromB: [],
    };
    const check = validateTrade(league, offer);
    if (check.valid) {
      proposals.push({
        id: `prop_${partner.id}_${targetPid}`,
        fromTeamId: partner.id,
        reason: `${partner.city} ${partner.name} busca reforçar a posição ${targetPlayer.position}.`,
        offer,
      });
    }
  }

  return proposals;
}
