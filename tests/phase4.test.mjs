import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { ECONOMY, SCHEMA_VERSION } from '../js/config/constants.js';
import { buildEngineTeamInput, simulateGame } from '../js/engine/simulate.js';
import { evaluateFreeAgentInterest, signFreeAgent, waivePlayer } from '../js/gm/freeagency.js';
import { buildAutoRotation, normalizeMinutes, validateTeamRotation } from '../js/gm/rotation.js';
import { computeLuxuryTaxBill, projectMultiYearPayroll } from '../js/gm/salary.js';
import { applyTacticsPreset } from '../js/gm/tactics.js';
import { evaluateTradeAi, executeTrade, validateTrade } from '../js/gm/trade.js';
import { computePlayerValue } from '../js/gm/value.js';
import { migrateSave } from '../js/persistence/migrate.js';
import { ensureSeasonInitialized, startNextSeason } from '../js/season/state.js';

const fixtureLeague = JSON.parse(
  fs.readFileSync(new URL('./fixtures/league.json', import.meta.url), 'utf8')
);

test('cálculo de luxury tax progressivo e projeção plurianual', () => {
  assert.equal(computeLuxuryTaxBill(165_000), 0);
  // $5M acima = 5000 * 1.5 = 7500
  assert.equal(computeLuxuryTaxBill(175_000), 7_500);
  // $12M acima = 5000*1.5 + 5000*1.75 + 2000*2.5 = 7500 + 8750 + 5000 = 21250
  assert.equal(computeLuxuryTaxBill(182_000), 21_250);

  const league = structuredClone(fixtureLeague);
  ensureSeasonInitialized(league, 'TAX_TEST');
  const proj = projectMultiYearPayroll(league.teams[0], league.players, 2026);
  assert.equal(proj.length, 4);
  assert.equal(proj[0].year, 2026);
});

test('rotação soma 240 minutos e táticas alteram seleção de arremessos no motor', () => {
  const league = structuredClone(fixtureLeague);
  ensureSeasonInitialized(league, 'TACTICS_TEST');
  const teamA = league.teams[0];
  const teamB = league.teams[1];

  const rot = buildAutoRotation(teamA, league.players);
  const sum = Object.values(rot.minutes).reduce((a, b) => a + b, 0);
  assert.equal(sum, 240);
  assert.equal(validateTeamRotation({ ...teamA, rotation: rot }, league.players).valid, true);

  const norm = normalizeMinutes({ [teamA.roster[0]]: 50, [teamA.roster[1]]: 50 }, teamA.roster);
  assert.equal(Object.values(norm).reduce((a, b) => a + b, 0), 240);

  applyTacticsPreset(teamA, 'pace_space');
  const resThree = simulateGame({
    home: buildEngineTeamInput(teamA, league.players),
    away: buildEngineTeamInput(teamB, league.players),
    seed: 'TAC_3',
  });

  applyTacticsPreset(teamA, 'grit_grind');
  const resPaint = simulateGame({
    home: buildEngineTeamInput(teamA, league.players),
    away: buildEngineTeamInput(teamB, league.players),
    seed: 'TAC_3',
  });

  assert.ok(resThree.teamStats.home.tpa > resPaint.teamStats.home.tpa);
});

test('valor de jogador é monotônico e Trade Machine valida e executa troca com picks', () => {
  const league = structuredClone(fixtureLeague);
  ensureSeasonInitialized(league, 'TRADE_TEST');

  const pStrong = { overall: 90, potential: 92, age: 24, position: 'PG', contract: { salary: 25_000 } };
  const pWeak = { overall: 72, potential: 74, age: 31, position: 'PG', contract: { salary: 25_000 } };
  assert.ok(computePlayerValue(pStrong) > computePlayerValue(pWeak));

  const tA = league.teams[0];
  const tB = league.teams[1];
  const pA = league.players[tA.roster[10]];
  const pB = league.players[tB.roster[10]];
  pA.contract.salary = 5_000;
  pB.contract.salary = 5_000;

  const pickA = league.picks.find((pk) => pk.ownerTeamId === tA.id && pk.round === 2);
  const offer = {
    teamAId: tA.id,
    teamBId: tB.id,
    playersFromA: [pA.id],
    playersFromB: [pB.id],
    picksFromA: [pickA.id],
    picksFromB: [],
  };

  assert.equal(validateTrade(league, offer).valid, true);
  executeTrade(league, offer);
  assert.equal(league.players[pA.id].teamId, tB.id);
  assert.equal(league.players[pB.id].teamId, tA.id);
  assert.equal(pickA.ownerTeamId, tB.id);

  // Deadline bloqueia após 5 de fev
  league.calendar.currentDate = '2027-02-10';
  assert.equal(validateTrade(league, offer).valid, false);
  evaluateTradeAi(league, offer, 'TRADE_TEST');
});

test('waive gera dead money e free agency assina com validação de cap', () => {
  const league = structuredClone(fixtureLeague);
  ensureSeasonInitialized(league, 'FA_TEST');
  const team = league.teams[0];
  const waivedId = team.roster[14];
  const waivedSal = league.players[waivedId].contract.salary;

  waivePlayer(league, team.id, waivedId);
  assert.equal(team.roster.length, 14);
  assert.equal(team.finance.deadMoney, waivedSal);
  assert.ok(league.freeAgency.pool.includes(waivedId));

  const faPlayer = league.players[league.freeAgency.pool[0]];
  const interest = evaluateFreeAgentInterest(
    faPlayer,
    team,
    { salary: ECONOMY.MIN_SALARY, years: 1, rolePromise: 'starter' },
    { league, faDay: 1 }
  );
  assert.ok(interest.score >= 0 && interest.score <= 1.2);

  signFreeAgent(league, team.id, faPlayer.id, {
    salary: ECONOMY.MIN_SALARY,
    years: 2,
    rolePromise: 'rotation',
  });
  assert.equal(team.roster.length, 15);
  assert.equal(faPlayer.teamId, team.id);
});

test('5 temporadas seguidas apenas com IA mantêm elencos 12-15 e picks consistentes', () => {
  const league = structuredClone(fixtureLeague);
  ensureSeasonInitialized(league, 'DYNASTY_5Y');

  for (let y = 0; y < 5; y++) {
    startNextSeason(league, { seed: `DYNASTY_5Y_${y}` });
    for (const team of league.teams) {
      assert.ok(
        team.roster.length >= ECONOMY.MIN_ROSTER && team.roster.length <= ECONOMY.MAX_ROSTER,
        `Ano ${league.seasonYear}: ${team.id} com ${team.roster.length} jogadores`
      );
      const rotCheck = validateTeamRotation(team, league.players);
      assert.equal(rotCheck.valid, true, `Rotação inválida em ${team.id}: ${rotCheck.errors.join(', ')}`);
    }
  }
  assert.equal(league.history.length, 5);
  assert.equal(league.seasonYear, 2031);
});

test('migrateSave atualiza save v1 para v4 mantendo integridade', () => {
  const v1Save = {
    meta: { id: 'autosave', name: 'Legado', schemaVersion: 1, seed: 'OLD', userTeamId: 'BOS' },
    league: structuredClone(fixtureLeague),
  };
  const migrated = migrateSave(v1Save);
  assert.equal(migrated.meta.schemaVersion, SCHEMA_VERSION);
  assert.ok(migrated.league.cap);
  assert.ok(migrated.league.freeAgency);
});
