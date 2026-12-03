import { runGmOffseasonStep } from '../gm/offseason.js';
import { buildSeasonCalendar } from './calendar.js';
import { archiveSeason } from './history.js';
import { generateRegularSchedule } from './schedule.js';
import { computeStandings } from './standings.js';
import { createEmptySeasonStats } from './stats.js';

/**
 * Pipeline extensível de offseason (Fases 4 e 5 plugam etapas em offseasonSteps).
 */
export function runSeasonRollover(league, { userTeamId = null, seed = 'SEASON', offseasonSteps = [] } = {}) {
  archiveSeason(league);

  // Salva PPG anterior para cálculo de MIP na próxima temporada
  const prevRegPlayers = league.stats?.regular?.players || {};
  for (const [pid, row] of Object.entries(prevRegPlayers)) {
    if (league.players[pid] && row.gp > 0) {
      league.players[pid].prevSeasonPpg = Number((row.pts / row.gp).toFixed(1));
    }
  }

  runGmOffseasonStep(league, { userTeamId, seed });

  for (const stepFn of offseasonSteps) {
    if (typeof stepFn === 'function') {
      stepFn(league);
    }
  }

  league.seasonYear = (league.seasonYear || league.season || 2026) + 1;
  league.season = league.seasonYear;
  league.phase = 'regular';

  league.calendar = buildSeasonCalendar(league.seasonYear);
  league.schedule = generateRegularSchedule({
    teams: league.teams,
    calendar: league.calendar,
    seasonYear: league.seasonYear,
    seed,
  });
  league.stats = createEmptySeasonStats();
  league.standings = computeStandings(league, seed);
  league.playoffs = {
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

  return league;
}
