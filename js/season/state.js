import { buildEngineTeamInput, simulateGame } from '../engine/simulate.js';
import { replenishFreeAgencyPool } from '../gm/freeagency.js';
import { buildGmProfiles } from '../gm/gmProfile.js';
import { syncRotationAfterRosterChange } from '../gm/rotation.js';
import { recalculateTeamFinance } from '../gm/salary.js';
import { createDefaultTactics } from '../gm/tactics.js';
import { ensureTeamPicks } from '../gm/trade.js';
import { updateGameRecords } from '../history/records.js';
import { finalizeSeasonAwards } from './awards.js';
import { addDays, buildSeasonCalendar, computeStartingFatigue, getTeamRestDays } from './calendar.js';
import { advancePlayInAfterGame, initPlayIn } from './playin.js';
import { advancePlayoffsAfterGame, initPlayoffsBracket } from './playoffs.js';
import { runSeasonRollover } from './rollover.js';
import { generateRegularSchedule } from './schedule.js';
import { computeStandings } from './standings.js';
import { accumulateGameStats, createEmptySeasonStats } from './stats.js';

/**
 * Garante que a liga esteja inicializada para a temporada (calendário, schedule, standings, stats).
 */
export function ensureSeasonInitialized(league, seed, { enablePlayIn = true } = {}) {
  const year = league.seasonYear ?? league.season ?? 2026;
  league.seasonYear = year;
  league.season = year;

  if (!league.calendar || !Array.isArray(league.schedule) || league.schedule.length === 0) {
    league.phase = 'regular';
    league.calendar = buildSeasonCalendar(year);
    league.schedule = generateRegularSchedule({
      teams: league.teams,
      calendar: league.calendar,
      seasonYear: year,
      seed,
    });
    league.stats = createEmptySeasonStats();
    league.standings = computeStandings(league, seed);
    league.playoffs = {
      enablePlayIn,
      playin: null,
      bracket: null,
      championId: null,
      runnerUpId: null,
      finalsMvpId: null,
    };
    league.awards = {
      regularSeason: null,
      allNba: null,
      allDefensive: null,
      finalsMvp: null,
    };
  }

  // Inicializa estruturas GM da Fase 4 e Dynasty da Fase 5 se ausentes
  if (!league.cap) league.cap = { salaryCap: 140_000, taxLine: 170_000, floor: 126_000 };
  if (!league.freeAgency) league.freeAgency = { pool: [], day: 1, offers: [] };
  if (!Array.isArray(league.transactions)) league.transactions = [];
  if (!Array.isArray(league.hof)) league.hof = [];
  if (!Array.isArray(league.retiredPlayers)) league.retiredPlayers = [];
  ensureTeamPicks(league);
  if (!league.gmProfiles || Object.keys(league.gmProfiles).length === 0) {
    league.gmProfiles = buildGmProfiles(league, seed);
  }
  for (const team of league.teams) {
    if (!team.tactics) team.tactics = createDefaultTactics();
    if (!team.rotation) syncRotationAfterRosterChange(team, league.players);
    if (!Array.isArray(team.tradeBlock)) team.tradeBlock = [];
    if (!Array.isArray(team.stashed)) team.stashed = [];
    if (typeof team.scouting !== 'number') team.scouting = Math.min(10, Math.max(3, Math.round((team.market || 6) * 0.9)));
    if (typeof team.development !== 'number') team.development = Math.min(10, Math.max(3, Math.round((team.market || 6) * 0.85)));
    recalculateTeamFinance(team, league.players);
  }
  replenishFreeAgencyPool(league, seed, 45);

  return league;
}

function getGameContext(game) {
  if (game.phase === 'finals') return 'finals';
  if (game.phase === 'playoffs') return 'playoff';
  if (game.phase === 'playin') return 'playin';
  return 'regular';
}

export function simulateScheduledGame(league, game, seed) {
  const teamsById = Object.fromEntries(league.teams.map((t) => [t.id, t]));
  const homeTeam = teamsById[game.homeTeamId];
  const awayTeam = teamsById[game.awayTeamId];

  const homeRest = getTeamRestDays(league.schedule, game.homeTeamId, game.date);
  const awayRest = getTeamRestDays(league.schedule, game.awayTeamId, game.date);

  return simulateGame({
    home: buildEngineTeamInput(homeTeam, league.players),
    away: buildEngineTeamInput(awayTeam, league.players),
    seed: `${seed}::${league.seasonYear}::${game.id}`,
    options: {
      gameId: game.id,
      gameContext: getGameContext(game),
      startingFatigue: {
        home: computeStartingFatigue(homeRest),
        away: computeStartingFatigue(awayRest),
      },
    },
  });
}

/**
 * Aplica o resultado de uma partida finalizada à liga de forma idempotente.
 */
export function applyFinalGameToLeague(league, game, engineResult, { userTeamId = null, seed = 'SEASON' } = {}) {
  if (!game || game.status === 'final') return false;

  const isUserGame = Boolean(userTeamId && (game.homeTeamId === userTeamId || game.awayTeamId === userTeamId));
  const keepBoxScore = isUserGame || game.phase !== 'regular';

  game.status = 'final';
  game.result = {
    homeScore: engineResult.finalScore.home,
    awayScore: engineResult.finalScore.away,
    quarters: engineResult.quarters,
    teamStats: engineResult.teamStats,
    top: engineResult.leaders,
    ...(keepBoxScore ? { boxScore: engineResult.boxScore } : {}),
  };

  accumulateGameStats(league, game, engineResult);
  updateGameRecords(league, game, engineResult);

  if (game.phase === 'playin') {
    advancePlayInAfterGame(league, game);
  } else if (game.phase === 'playoffs' || game.phase === 'finals') {
    advancePlayoffsAfterGame(league, game);
  }

  checkPhaseTransition(league, seed);
  return true;
}

export function checkPhaseTransition(league, seed) {
  if (league.phase === 'regular') {
    const hasPendingRegular = league.schedule.some((g) => g.phase === 'regular' && g.status !== 'final');
    if (!hasPendingRegular) {
      league.standings = computeStandings(league, seed);
      finalizeSeasonAwards(league);
      const enablePlayIn = league.playoffs?.enablePlayIn !== false;
      const lastRegDate = league.calendar?.endDate || `${league.seasonYear + 1}-04-12`;
      if (enablePlayIn) {
        league.phase = 'playin';
        initPlayIn(league, lastRegDate);
      } else {
        league.phase = 'playoffs';
        initPlayoffsBracket(league, addDays(lastRegDate, 3));
      }
      league.calendar.currentDate = getNextScheduledDate(league) || league.calendar.currentDate;
    }
  } else if (league.phase === 'playin') {
    if (league.playoffs?.playin?.completed) {
      league.phase = 'playoffs';
      const lastDate = league.schedule.filter((g) => g.phase === 'playin').reduce((m, g) => (g.date > m ? g.date : m), league.calendar.endDate);
      initPlayoffsBracket(league, addDays(lastDate, 2));
      league.calendar.currentDate = getNextScheduledDate(league) || league.calendar.currentDate;
    }
  } else if (league.phase === 'playoffs' || league.phase === 'finals') {
    if (league.playoffs?.championId) {
      league.phase = 'offseason';
    }
  }
}

export function getNextScheduledDate(league) {
  let minDate = null;
  for (const g of league.schedule) {
    if (g.status === 'scheduled') {
      if (!minDate || g.date < minDate) minDate = g.date;
    }
  }
  return minDate;
}

export function getUserPendingGameToday(league, userTeamId) {
  const curDate = league.calendar?.currentDate;
  if (!curDate || !userTeamId) return null;
  return (
    league.schedule.find(
      (g) => g.date === curDate && g.status === 'scheduled' && (g.homeTeamId === userTeamId || g.awayTeamId === userTeamId)
    ) || null
  );
}

/**
 * Avança o dia atual. Se houver jogo do usuário e pauseOnUserGame=true, simula os outros jogos do dia e pausa.
 */
export function advanceDay(league, { userTeamId = null, seed = 'SEASON', pauseOnUserGame = true, onProgress } = {}) {
  if (league.phase === 'offseason') return { status: 'offseason', simulatedCount: 0 };

  const targetDate = getNextScheduledDate(league);
  if (!targetDate) {
    checkPhaseTransition(league, seed);
    return { status: league.phase, simulatedCount: 0 };
  }

  league.calendar.currentDate = targetDate;
  const todaysGames = league.schedule.filter((g) => g.date === targetDate && g.status === 'scheduled');
  let simulatedCount = 0;

  for (const g of todaysGames) {
    const isUser = userTeamId && (g.homeTeamId === userTeamId || g.awayTeamId === userTeamId);
    if (isUser && pauseOnUserGame) continue;

    const res = simulateScheduledGame(league, g, seed);
    applyFinalGameToLeague(league, g, res, { userTeamId, seed });
    simulatedCount += 1;
    if (onProgress) onProgress(g, simulatedCount);
  }

  const userPending = getUserPendingGameToday(league, userTeamId);
  if (userPending && pauseOnUserGame) {
    league.standings = computeStandings(league, seed);
    return { status: 'paused_user_game', userGame: userPending, simulatedCount };
  }

  if (league.phase === 'regular') {
    league.standings = computeStandings(league, seed);
  }
  const nextDate = getNextScheduledDate(league);
  if (nextDate) league.calendar.currentDate = nextDate;

  return { status: 'day_complete', simulatedCount };
}

export function simulateToDate(league, endDate, { userTeamId = null, seed = 'SEASON', pauseOnUserGame = true, onProgress, shouldCancel } = {}) {
  let totalSim = 0;
  while (league.phase !== 'offseason') {
    if (shouldCancel && shouldCancel()) return { status: 'cancelled', simulatedCount: totalSim };
    const nextDate = getNextScheduledDate(league);
    if (!nextDate || nextDate > endDate) break;

    const step = advanceDay(league, { userTeamId, seed, pauseOnUserGame, onProgress });
    totalSim += step.simulatedCount;
    if (step.status === 'paused_user_game') {
      return { ...step, simulatedCount: totalSim };
    }
  }
  return { status: 'done', simulatedCount: totalSim };
}

export function simulateWeek(league, options = {}) {
  const cur = league.calendar?.currentDate || getNextScheduledDate(league);
  if (!cur) return { status: 'done', simulatedCount: 0 };
  return simulateToDate(league, addDays(cur, 6), options);
}

export function simulateNextUserGame(league, { userTeamId, seed = 'SEASON', onProgress, shouldCancel } = {}) {
  let totalSim = 0;
  while (league.phase !== 'offseason') {
    if (shouldCancel && shouldCancel()) return { status: 'cancelled', simulatedCount: totalSim };
    const nextDate = getNextScheduledDate(league);
    if (!nextDate) break;
    const step = advanceDay(league, { userTeamId, seed, pauseOnUserGame: true, onProgress });
    totalSim += step.simulatedCount;
    if (step.status === 'paused_user_game') {
      return { ...step, simulatedCount: totalSim };
    }
  }
  return { status: 'done', simulatedCount: totalSim };
}

export function simulateToEndOfRegular(league, { userTeamId = null, seed = 'SEASON', pauseOnUserGame = false, onProgress, shouldCancel } = {}) {
  let totalSim = 0;
  while (league.phase === 'regular') {
    if (shouldCancel && shouldCancel()) return { status: 'cancelled', simulatedCount: totalSim };
    const nextDate = getNextScheduledDate(league);
    if (!nextDate) break;
    const step = advanceDay(league, { userTeamId, seed, pauseOnUserGame, onProgress });
    totalSim += step.simulatedCount;
    if (step.status === 'paused_user_game') {
      return { ...step, simulatedCount: totalSim };
    }
  }
  league.standings = computeStandings(league, seed);
  return { status: 'done', simulatedCount: totalSim };
}

export function simulateSeries(league, seriesId, { userTeamId = null, seed = 'SEASON', onProgress } = {}) {
  let totalSim = 0;
  while (league.phase === 'playoffs' || league.phase === 'finals') {
    const g = league.schedule.find((item) => item.seriesId === seriesId && item.status === 'scheduled');
    if (!g) break;
    const res = simulateScheduledGame(league, g, seed);
    applyFinalGameToLeague(league, g, res, { userTeamId, seed });
    totalSim += 1;
    if (onProgress) onProgress(g, totalSim);
  }
  return { status: 'done', simulatedCount: totalSim };
}

export function simulatePlayoffRound(league, round, { userTeamId = null, seed = 'SEASON', onProgress } = {}) {
  let totalSim = 0;
  while (league.phase === 'playoffs' || league.phase === 'finals') {
    const g = league.schedule.find(
      (item) => (item.phase === 'playoffs' || item.phase === 'finals') && item.round === round && item.status === 'scheduled'
    );
    if (!g) break;
    const res = simulateScheduledGame(league, g, seed);
    applyFinalGameToLeague(league, g, res, { userTeamId, seed });
    totalSim += 1;
    if (onProgress) onProgress(g, totalSim);
  }
  return { status: 'done', simulatedCount: totalSim };
}

export function startNextSeason(league, { userTeamId = null, seed = 'SEASON', offseasonSteps = [], autoDraft = true } = {}) {
  return runSeasonRollover(league, { userTeamId, seed, offseasonSteps, autoDraft });
}
