import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { buildSeasonCalendar, computeStartingFatigue } from '../js/season/calendar.js';
import { generateRegularSchedule, validateSchedule } from '../js/season/schedule.js';
import {
  advanceDay,
  ensureSeasonInitialized,
  simulatePlayoffRound,
  simulateToEndOfRegular,
  startNextSeason,
} from '../js/season/state.js';
import { getLeaders } from '../js/season/stats.js';

const fixtureLeague = JSON.parse(
  fs.readFileSync(new URL('./fixtures/league.json', import.meta.url), 'utf8')
);

test('calendário tem 1230 jogos, 41H/41A por time, sem conflitos e determinístico', () => {
  const cal = buildSeasonCalendar(2026);
  const s1 = generateRegularSchedule({ teams: fixtureLeague.teams, calendar: cal, seasonYear: 2026, seed: 'SCHED_DET' });
  const s2 = generateRegularSchedule({ teams: fixtureLeague.teams, calendar: cal, seasonYear: 2026, seed: 'SCHED_DET' });

  assert.equal(JSON.stringify(s1), JSON.stringify(s2));
  const check = validateSchedule(s1, fixtureLeague.teams, cal);
  assert.equal(check.valid, true, check.errors.join('; '));

  assert.equal(computeStartingFatigue(0), -8);
  assert.equal(computeStartingFatigue(1), -3);
  assert.equal(computeStartingFatigue(2), 0);
});

test('temporada completa: regular -> playin -> playoffs -> campeão -> rollover', () => {
  const league = structuredClone(fixtureLeague);
  ensureSeasonInitialized(league, 'FULL_SEASON_TEST');

  const reg = simulateToEndOfRegular(league, {
    userTeamId: 'BOS',
    seed: 'FULL_SEASON_TEST',
    pauseOnUserGame: false,
  });
  assert.equal(reg.simulatedCount, 1230);
  assert.equal(league.phase, 'playin');

  // Verifica W+L = 82 para todos os 30 times
  for (const conf of ['East', 'West']) {
    assert.equal(league.standings[conf].length, 15);
    for (const row of league.standings[conf]) {
      assert.equal(row.w + row.l, 82, `${row.teamId} tem ${row.w + row.l} jogos`);
    }
  }

  // Verifica líderes e prêmios
  const leaders = getLeaders(league, { category: 'ppg' });
  assert.ok(leaders.items.length > 0);
  assert.ok(league.awards?.regularSeason?.mvp);
  assert.equal(league.awards?.allNba?.length, 3);

  // Simula Play-In
  while (league.phase === 'playin') {
    advanceDay(league, { userTeamId: 'BOS', seed: 'FULL_SEASON_TEST', pauseOnUserGame: false });
  }
  assert.equal(league.phase, 'playoffs');
  assert.equal(league.playoffs.playin.completed, true);

  // Simula 4 rodadas de Playoffs
  for (const round of [1, 2, 3, 4]) {
    simulatePlayoffRound(league, round, { userTeamId: 'BOS', seed: 'FULL_SEASON_TEST' });
  }

  assert.equal(league.phase, 'offseason');
  assert.ok(league.playoffs.championId);
  assert.ok(league.playoffs.runnerUpId);
  assert.ok(league.awards.finalsMvp);

  // Verifica que nenhuma série passou de 4 vitórias e formato 2-2-1-1-1
  for (const s of league.playoffs.bracket.series) {
    assert.ok(s.topWins === 4 || s.bottomWins === 4);
    assert.ok(s.games.length >= 4 && s.games.length <= 7);
    assert.equal(s.games[0].homeTeamId, s.topTeamId);
    if (s.games[2]) assert.equal(s.games[2].homeTeamId, s.bottomTeamId);
  }

  // Rollover para 2027
  startNextSeason(league, { seed: 'FULL_SEASON_TEST' });
  assert.equal(league.seasonYear, 2027);
  assert.equal(league.phase, 'regular');
  assert.equal(league.history.length, 1);
  assert.equal(league.schedule.length, 1230);
});
