import {
  advanceDay,
  simulateNextUserGame,
  simulatePlayoffRound,
  simulateSeries,
  simulateToDate,
  simulateToEndOfRegular,
  simulateWeek,
} from '../state.js';

export function runWorkerAction(action, league, payload = {}, hooks = {}) {
  const opts = {
    userTeamId: payload.userTeamId ?? null,
    seed: payload.seed ?? 'SEASON',
    pauseOnUserGame: payload.pauseOnUserGame ?? false,
    ...hooks,
  };

  if (action === 'advanceDay') return advanceDay(league, opts);
  if (action === 'simulateWeek') return simulateWeek(league, opts);
  if (action === 'simulateToDate') return simulateToDate(league, payload.endDate, opts);
  if (action === 'simulateNextUserGame') return simulateNextUserGame(league, opts);
  if (action === 'simulateToEndOfRegular') return simulateToEndOfRegular(league, opts);
  if (action === 'simulateSeries') return simulateSeries(league, payload.seriesId, opts);
  if (action === 'simulatePlayoffRound') return simulatePlayoffRound(league, payload.round, opts);

  throw new Error(`Ação desconhecida no worker: ${action}`);
}

export function simulateEndOfRegularSafe(league, opts) {
  return simulateToEndOfRegular(league, opts);
}
