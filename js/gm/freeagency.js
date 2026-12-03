import { ECONOMY } from '../config/constants.js';
import { clamp } from '../core/math.js';
import { createRng } from '../core/rng.js';
import { POSITIONS } from '../data/positions.js';
import { computeSalary, generatePlayer } from '../generation/player.js';
import { syncRotationAfterRosterChange } from './rotation.js';
import {
  getMaxSalaryForPlayer,
  getMinSalaryForPlayer,
  recalculateTeamFinance,
  validateContractSigning,
} from './salary.js';
import { logTransaction } from './transactions.js';

export function computeAskingPrice(player, faDay = 1) {
  const base = computeSalary(player.overall, player.age, player.potential, null);
  const decay = Math.pow(0.97, Math.max(0, faDay - 1));
  return clamp(Math.round((base * decay) / 50) * 50, getMinSalaryForPlayer(player), getMaxSalaryForPlayer(player));
}

/**
 * Calcula interesse (0..1) do agente livre numa proposta.
 * interesse = 0.50*dinheiro + 0.20*papel + 0.15*time + 0.10*mercado + 0.05*lealdade
 */
export function evaluateFreeAgentInterest(player, team, offer, { league, faDay = 1 }) {
  const asking = computeAskingPrice(player, faDay);
  const moneyRatio = clamp((offer.salary || ECONOMY.MIN_SALARY) / Math.max(1, asking), 0, 1.2);

  const roleMap = { starter: 1.0, rotation: 0.7, bench: 0.4 };
  const expectedRole = player.overall >= 78 ? 'starter' : player.overall >= 70 ? 'rotation' : 'bench';
  let roleScore = roleMap[offer.rolePromise || 'rotation'] ?? 0.7;
  if (expectedRole === 'starter' && offer.rolePromise === 'bench') roleScore = 0.2;

  const standingRow = [...(league.standings?.East || []), ...(league.standings?.West || [])].find(
    (r) => r.teamId === team.id
  );
  const winPct = standingRow ? standingRow.pct : 0.5;
  const teamScore = clamp(0.3 + winPct * 0.7, 0.2, 1.0);
  const marketScore = clamp((team.market ?? 5) / 10, 0.2, 1.0);
  const loyaltyScore = player.lastTeamId === team.id ? 1.0 : 0.3;

  const score =
    0.50 * clamp(moneyRatio, 0, 1.1) +
    0.20 * roleScore +
    0.15 * teamScore +
    0.10 * marketScore +
    0.05 * loyaltyScore;

  if (score >= 0.65) {
    return {
      score: Number(score.toFixed(2)),
      decision: 'accept',
      reason: 'Proposta aceita pelo jogador!',
    };
  }
  if (score >= 0.45) {
    return {
      score: Number(score.toFixed(2)),
      decision: 'counter',
      counterSalary: Math.min(getMaxSalaryForPlayer(player), Math.round((asking * 1.05) / 50) * 50),
      counterYears: offer.years || 2,
      reason: 'Jogador pede um pouco mais de salário ou papel maior.',
    };
  }
  return {
    score: Number(score.toFixed(2)),
    decision: 'reject',
    reason: 'Oferta muito abaixo do valor de mercado ou papel desejado.',
  };
}

/**
 * Assina agente livre para um time de forma atômica.
 */
export function signFreeAgent(
  league,
  teamId,
  playerId,
  { salary, years = 2, rolePromise = 'rotation', option = null, useBird = false }
) {
  const team = league.teams.find((t) => t.id === teamId);
  const player = league.players[playerId];
  if (!team || !player) throw new Error('Time ou jogador inválido.');

  const check = validateContractSigning(team, salary, player, { useBird });
  if (!check.valid) throw new Error(check.reason);

  const maxYears = useBird ? 5 : 4;
  const cleanYears = clamp(Math.round(years), 1, maxYears);

  if (check.exception === 'mle') team.finance.mleUsed = true;
  if (check.exception === 'bae') team.finance.biAnnualUsed = true;

  league.freeAgency.pool = (league.freeAgency.pool || []).filter((id) => id !== playerId);
  if (!team.roster.includes(playerId)) {
    team.roster.push(playerId);
  }

  player.teamId = teamId;
  player.contract = {
    salary,
    years: cleanYears,
    signedYear: league.seasonYear || 2026,
    guaranteed: true,
    rolePromise,
    option: cleanYears > 1 ? option : null,
  };

  recalculateTeamFinance(team, league.players);
  syncRotationAfterRosterChange(team, league.players);

  logTransaction(league, {
    type: 'sign',
    teamIds: [teamId],
    summary: `${team.abbr} contratou ${player.name} (${cleanYears}a, $${(salary / 1000).toFixed(1)}M/ano via ${check.exception}).`,
  });

  return player;
}

/**
 * Dispensa jogador (waive), convertendo o salário atual em dead money no cap.
 */
export function waivePlayer(league, teamId, playerId, { allowBelowMin = false } = {}) {
  const team = league.teams.find((t) => t.id === teamId);
  const player = league.players[playerId];
  if (!team || !player || !team.roster.includes(playerId)) {
    throw new Error('Jogador não pertence ao elenco.');
  }
  if (!allowBelowMin && team.roster.length <= ECONOMY.MIN_ROSTER) {
    throw new Error(`Elenco não pode ficar abaixo de ${ECONOMY.MIN_ROSTER} jogadores.`);
  }

  team.roster = team.roster.filter((id) => id !== playerId);
  team.tradeBlock = (team.tradeBlock || []).filter((id) => id !== playerId);
  team.finance.deadMoney = (team.finance.deadMoney || 0) + (player.contract?.salary || 0);

  player.lastTeamId = teamId;
  player.teamId = null;
  if (!league.freeAgency) league.freeAgency = { pool: [], day: 1, offers: [] };
  if (!league.freeAgency.pool.includes(playerId)) {
    league.freeAgency.pool.push(playerId);
  }

  recalculateTeamFinance(team, league.players);
  syncRotationAfterRosterChange(team, league.players);

  logTransaction(league, {
    type: 'waive',
    teamIds: [teamId],
    summary: `${team.abbr} dispensou ${player.name} ($${((player.contract?.salary || 0) / 1000).toFixed(1)}M em dead money).`,
  });

  return true;
}

/**
 * Garante que o pool de Free Agency tenha ao menos ~45 jogadores disponíveis.
 */
export function replenishFreeAgencyPool(league, seed = 'FA_POOL', targetCount = 45) {
  if (!league.freeAgency) league.freeAgency = { pool: [], day: 1, offers: [] };
  const pool = league.freeAgency.pool;
  if (pool.length >= targetCount) return pool;

  const rng = createRng(`${seed}::faPool::${league.seasonYear || 2026}`);
  const usedNames = new Set(Object.values(league.players).map((p) => p.name));
  let nextNum = Object.keys(league.players).length + 1;

  while (pool.length < targetCount) {
    const pid = `p_${String(nextNum++).padStart(4, '0')}`;
    const pos = rng.pick(POSITIONS);
    const player = generatePlayer({
      id: pid,
      teamId: null,
      position: pos,
      depth: 8,
      targetOverall: rng.int(62, 77),
      rng,
      usedNames,
    });
    player.contract.years = 1;
    league.players[pid] = player;
    pool.push(pid);
  }

  return pool;
}

/**
 * Simula um dia de Free Agency para os times da IA (mantendo elencos entre 12 e 15).
 */
export function runAiFreeAgencyDay(league, { userTeamId = null, seed = 'FA_AI' } = {}) {
  replenishFreeAgencyPool(league, seed, 45);
  const faDay = league.freeAgency.day || 1;
  const rng = createRng(`${seed}::faDay::${league.seasonYear}::${faDay}`);

  const available = league.freeAgency.pool
    .map((id) => league.players[id])
    .filter(Boolean)
    .sort((a, b) => b.overall - a.overall);

  for (const team of league.teams) {
    if (team.id === userTeamId) continue;
    if (team.roster.length >= 14) continue;
    if (available.length === 0) break;

    // Pega melhor jogador acessível pelo cap/exceções
    for (let i = 0; i < available.length; i++) {
      const candidate = available[i];
      const ask = computeAskingPrice(candidate, faDay);
      const minSal = getMinSalaryForPlayer(candidate);
      const offerSal = team.finance.capSpace >= ask ? ask : team.roster.length < 12 ? minSal : Math.min(ask, minSal);
      const check = validateContractSigning(team, offerSal, candidate);
      if (check.valid && (team.roster.length < 13 || rng.next() < 0.45)) {
        signFreeAgent(league, team.id, candidate.id, {
          salary: offerSal,
          years: rng.int(1, 3),
          rolePromise: candidate.overall >= 77 ? 'starter' : 'rotation',
        });
        available.splice(i, 1);
        break;
      }
    }
  }

  league.freeAgency.day = faDay + 1;
  return league.freeAgency.day;
}
