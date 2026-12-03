import { runLeagueProgression } from '../development/progression.js';
import { runLeagueRetirements } from '../development/retirement.js';
import { initDraftSession, simulateRemainingDraft } from '../draft/draft.js';
import { runGmOffseasonStep } from '../gm/offseason.js';
import { finalizeSeasonDynastyArchive } from '../history/archive.js';
import { buildSeasonCalendar } from './calendar.js';
import { generateRegularSchedule } from './schedule.js';
import { computeStandings } from './standings.js';
import { createEmptySeasonStats } from './stats.js';

/**
 * Pipeline completo de offseason (Fases 3, 4 e 5):
 * arquivar -> HOF -> opções/contratos -> aposentadorias -> evolução -> loteria/draft -> FA -> nova temporada.
 */
export function runSeasonRollover(league, { userTeamId = null, seed = 'SEASON', offseasonSteps = [], autoDraft = true } = {}) {
  finalizeSeasonDynastyArchive(league);

  // Salva PPG anterior para cálculo de MIP na próxima temporada
  const prevRegPlayers = league.stats?.regular?.players || {};
  for (const [pid, row] of Object.entries(prevRegPlayers)) {
    if (league.players[pid] && row.gp > 0) {
      league.players[pid].prevSeasonPpg = Number((row.pts / row.gp).toFixed(1));
    }
  }

  runLeagueRetirements(league, { seed });
  runLeagueProgression(league, { userTeamId, seed });

  if (autoDraft) {
    initDraftSession(league, seed);
    simulateRemainingDraft(league, seed);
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
  league.draft = null;

  return league;
}
