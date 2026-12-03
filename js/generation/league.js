import {
  AGE_BOUNDS,
  ECONOMY,
  LEAGUE_CONFIG,
  RATING_BOUNDS,
  RATING_KEYS,
} from '../config/constants.js';
import { TEAMS_CATALOG } from '../config/teams.js';
import { clamp } from '../core/math.js';
import { createRng } from '../core/rng.js';
import { POSITIONS } from '../data/positions.js';
import { computeOverall } from './player.js';
import { generateTeam } from './team.js';

/**
 * Gera uma liga determinística completa a partir de uma seed.
 */
export function generateLeague(seed) {
  const rng = createRng(seed);
  const usedNames = new Set();
  const nextPlayerNumberRef = { current: 1 };

  const teams = [];
  const players = {};

  for (const catalogTeam of TEAMS_CATALOG) {
    // Força do time: normal ~71, criando poucos times elite e poucos fracos
    const teamStrength = clamp(rng.normal(71, 3.4), 64, 80);
    const { team, players: teamPlayers } = generateTeam({
      catalogTeam,
      teamStrength,
      rng,
      usedNames,
      nextPlayerNumberRef,
    });
    teams.push(team);
    Object.assign(players, teamPlayers);
  }

  const league = {
    season: LEAGUE_CONFIG.INITIAL_SEASON,
    phase: LEAGUE_CONFIG.INITIAL_PHASE,
    teams,
    players,
  };

  const validation = validateLeague(league);
  if (!validation.valid) {
    throw new Error(`Liga gerada inválida: ${validation.errors.join('; ')}`);
  }

  return league;
}

/**
 * Valida integridade estrutural e numérica da liga gerada.
 */
export function validateLeague(league) {
  const errors = [];

  if (!league || !Array.isArray(league.teams) || typeof league.players !== 'object') {
    return { valid: false, errors: ['Estrutura básica da liga ausente'] };
  }

  if (league.teams.length !== LEAGUE_CONFIG.TEAM_COUNT) {
    errors.push(`Esperado ${LEAGUE_CONFIG.TEAM_COUNT} times, encontrado ${league.teams.length}`);
  }

  const allPlayerIds = Object.keys(league.players);
  const expectedTotal = LEAGUE_CONFIG.TEAM_COUNT * LEAGUE_CONFIG.ROSTER_SIZE;
  if (allPlayerIds.length !== expectedTotal) {
    errors.push(`Esperado ${expectedTotal} jogadores, encontrado ${allPlayerIds.length}`);
  }

  const seenNames = new Set();
  for (const team of league.teams) {
    if (team.roster.length !== LEAGUE_CONFIG.ROSTER_SIZE) {
      errors.push(`${team.id}: elenco com ${team.roster.length} jogadores`);
    }

    const posCount = Object.fromEntries(POSITIONS.map((p) => [p, 0]));
    let payrollSum = 0;

    for (const pid of team.roster) {
      const p = league.players[pid];
      if (!p) {
        errors.push(`${team.id}: jogador ${pid} ausente`);
        continue;
      }
      if (p.teamId !== team.id) {
        errors.push(`${pid}: teamId divergente (${p.teamId} vs ${team.id})`);
      }
      if (seenNames.has(p.name)) {
        errors.push(`Nome duplicado: ${p.name}`);
      }
      seenNames.add(p.name);

      posCount[p.position] = (posCount[p.position] || 0) + 1;

      if (p.age < AGE_BOUNDS.MIN || p.age > AGE_BOUNDS.MAX) {
        errors.push(`${pid}: idade fora do intervalo (${p.age})`);
      }
      for (const k of RATING_KEYS) {
        const val = p.ratings[k];
        if (val < RATING_BOUNDS.MIN || val > RATING_BOUNDS.MAX) {
          errors.push(`${pid}: rating ${k} fora do intervalo (${val})`);
        }
      }
      const expectedOvr = computeOverall(p.ratings, p.position);
      if (p.overall !== expectedOvr) {
        errors.push(`${pid}: overall ${p.overall} difere do calculado ${expectedOvr}`);
      }
      if (p.potential < p.overall || p.potential > RATING_BOUNDS.MAX) {
        errors.push(`${pid}: potencial inválido (${p.potential} vs ovr ${p.overall})`);
      }
      if (p.contract.salary < ECONOMY.MIN_SALARY || p.contract.salary > ECONOMY.MAX_SALARY) {
        errors.push(`${pid}: salário fora do intervalo (${p.contract.salary})`);
      }
      payrollSum += p.contract.salary;
    }

    for (const pos of POSITIONS) {
      if (posCount[pos] !== LEAGUE_CONFIG.PLAYERS_PER_POSITION) {
        errors.push(`${team.id}: posição ${pos} com ${posCount[pos]} jogadores`);
      }
    }

    if (team.finance.payroll !== payrollSum) {
      errors.push(`${team.id}: payroll ${team.finance.payroll} difere da soma ${payrollSum}`);
    }
    if (team.finance.capSpace !== ECONOMY.SALARY_CAP - payrollSum) {
      errors.push(`${team.id}: capSpace inconsistente`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
