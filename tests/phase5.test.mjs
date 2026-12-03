import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { ECONOMY, SCHEMA_VERSION } from '../js/config/constants.js';
import { runLeagueProgression } from '../js/development/progression.js';
import { computeRetirementProbability } from '../js/development/retirement.js';
import { executeDraftPick, initDraftSession, simulateRemainingDraft } from '../js/draft/draft.js';
import { runDraftLottery } from '../js/draft/lottery.js';
import { resolvePickProtections } from '../js/draft/protections.js';
import { buildRookieContract } from '../js/draft/rookieContract.js';
import { migrateSave } from '../js/persistence/migrate.js';
import { ensureSeasonInitialized, startNextSeason } from '../js/season/state.js';

const fixtureLeague = JSON.parse(
  fs.readFileSync(new URL('./fixtures/league.json', import.meta.url), 'utf8')
);

test('loteria em 1.000 simulações respeita distribuição de odds NBA (~14% para o #1)', () => {
  const league = structuredClone(fixtureLeague);
  ensureSeasonInitialized(league, 'LOT_TEST');

  // Atribui campanhas distintas para evitar empate em 0-0
  const allRows = [...league.standings.East, ...league.standings.West];
  allRows.forEach((r, idx) => {
    r.w = 70 - idx * 2;
    r.l = 82 - r.w;
    r.pct = r.w / 82;
  });
  const worstTeamId = allRows.slice().sort((a, b) => a.pct - b.pct)[0].teamId;

  let firstOverallWins = 0;
  const N = 1000;

  for (let i = 0; i < N; i++) {
    const res = runDraftLottery(league, `LOT_${i}`);
    assert.equal(res.length, 14);
    assert.equal(new Set(res.map((r) => r.teamId)).size, 14);
    if (res[0].teamId === worstTeamId) {
      firstOverallWins++;
    }
  }
  const rate = firstOverallWins / N;
  assert.ok(rate > 0.09 && rate < 0.20, `Taxa #1 obtida: ${(rate * 100).toFixed(1)}% (esperado ~14%)`);
});

test('proteção de pick rola para o ano seguinte quando cai dentro do limite', () => {
  const league = structuredClone(fixtureLeague);
  ensureSeasonInitialized(league, 'PROT_TEST');

  const pk2027 = league.picks.find((p) => p.year === 2027 && p.round === 1 && p.originalTeamId === 'BOS');
  pk2027.ownerTeamId = 'NYK';
  pk2027.protection = { type: 'top', n: 4 };

  const slots = [{ pickNumber: 2, round: 1, originalTeamId: 'BOS' }];
  const resolved = resolvePickProtections(league, slots);
  assert.equal(resolved[0].ownerTeamId, 'BOS');
  assert.equal(resolved[0].rolledOver, true);

  const pk2028 = league.picks.find((p) => p.year === 2028 && p.round === 1 && p.originalTeamId === 'BOS');
  assert.equal(pk2028.ownerTeamId, 'NYK');
  assert.equal(pk2028.protection, null);
});

test('draft completo de 60 escolhas, contratos rookie e stash quando elenco cheio', () => {
  const league = structuredClone(fixtureLeague);
  ensureSeasonInitialized(league, 'DRAFT_FULL');

  const c1 = buildRookieContract(1, 1, 2026);
  assert.equal(c1.salary, 10_500);
  assert.deepEqual(c1.optionYears, [3, 4]);
  const c2 = buildRookieContract(35, 2, 2026);
  assert.equal(c2.years, 2);

  initDraftSession(league, 'DRAFT_FULL');
  const firstProspect = league.draft.prospects[0];
  const drafted = executeDraftPick(league, firstProspect.id);
  assert.ok(drafted.id);

  simulateRemainingDraft(league, 'DRAFT_FULL');
  assert.equal(league.draft.completed, true);
  assert.equal(league.draft.picksMade.length, 60);
  assert.ok(league.freeAgency.pool.length >= 30);
});

test('evolução/regressão por idade e aposentadoria forçada aos 42', () => {
  const league = structuredClone(fixtureLeague);
  ensureSeasonInitialized(league, 'DEV_TEST');

  const report = runLeagueProgression(league, { userTeamId: 'BOS', seed: 'DEV_TEST' });
  assert.ok(report.risers.length > 0);
  assert.ok(report.fallers.length > 0);

  assert.equal(computeRetirementProbability({ age: 29, overall: 80 }), 0);
  assert.equal(computeRetirementProbability({ age: 42, overall: 75 }), 1);
});

test('20 temporadas seguidas apenas com IA mantêm elencos legais e talento estável', () => {
  const league = structuredClone(fixtureLeague);
  ensureSeasonInitialized(league, 'DYNASTY_20Y');

  for (let y = 0; y < 20; y++) {
    startNextSeason(league, { seed: `DYNASTY_20Y_${y}`, autoDraft: true });
    for (const t of league.teams) {
      assert.ok(
        t.roster.length >= ECONOMY.MIN_ROSTER && t.roster.length <= ECONOMY.MAX_ROSTER,
        `Ano ${league.seasonYear}: ${t.id} com ${t.roster.length} jogadores`
      );
    }
  }

  const allPlayers = Object.values(league.players);
  const avgOvr = allPlayers.reduce((s, p) => s + p.overall, 0) / allPlayers.length;
  assert.ok(avgOvr >= 67 && avgOvr <= 79, `OVR médio após 20 anos fora do esperado: ${avgOvr.toFixed(1)}`);
  assert.equal(league.history.length, 20);
  assert.equal(league.seasonYear, 2046);
  assert.ok(league.retiredPlayers.length > 0);
});

test('migrateSave atualiza v1 para v5', () => {
  const v1 = {
    meta: { id: 'autosave', name: 'Old', schemaVersion: 1, seed: 'S', userTeamId: 'BOS' },
    league: structuredClone(fixtureLeague),
  };
  const migrated = migrateSave(v1);
  assert.equal(migrated.meta.schemaVersion, SCHEMA_VERSION);
  assert.ok(Array.isArray(migrated.league.hof));
  assert.ok(typeof migrated.league.teams[0].scouting === 'number');
});
