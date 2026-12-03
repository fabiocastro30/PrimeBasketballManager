import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { buildEngineTeamInput, simulateGame } from '../js/engine/simulate.js';
import { createGameSession } from '../js/engine/game.js';

const fixtureLeague = JSON.parse(
  fs.readFileSync(new URL('./fixtures/league.json', import.meta.url), 'utf8')
);

const homeInput = buildEngineTeamInput(fixtureLeague.teams[0], fixtureLeague.players);
const awayInput = buildEngineTeamInput(fixtureLeague.teams[1], fixtureLeague.players);

test('mesma seed produz resultado exatamente idêntico', () => {
  const r1 = simulateGame({ home: homeInput, away: awayInput, seed: 'DET_TEST_1' });
  const r2 = simulateGame({ home: homeInput, away: awayInput, seed: 'DET_TEST_1' });
  const r3 = simulateGame({ home: homeInput, away: awayInput, seed: 'DET_TEST_2' });

  r1.meta.durationMs = 0;
  r2.meta.durationMs = 0;
  assert.equal(JSON.stringify(r1), JSON.stringify(r2));
  assert.notEqual(JSON.stringify(r1), JSON.stringify(r3));
});

test('modo rápido (simulateGame) e modo ao vivo (advance) geram box score idêntico', () => {
  const fast = simulateGame({ home: homeInput, away: awayInput, seed: 'SYNC_LIVE_FAST' });
  const session = createGameSession({ home: homeInput, away: awayInput, seed: 'SYNC_LIVE_FAST' });

  while (session.state.status === 'live') {
    session.advance();
  }
  const live = session.result;

  fast.meta.durationMs = 0;
  live.meta.durationMs = 0;
  assert.equal(JSON.stringify(fast), JSON.stringify(live));
});

test('invariantes matemáticas e de regras em 25 partidas variadas', () => {
  for (let i = 0; i < 25; i++) {
    const h = buildEngineTeamInput(fixtureLeague.teams[i % 30], fixtureLeague.players);
    const a = buildEngineTeamInput(fixtureLeague.teams[(i + 5) % 30], fixtureLeague.players);
    const res = simulateGame({ home: h, away: a, seed: `INV_${i}` });

    assert.notEqual(res.finalScore.home, res.finalScore.away, 'Partida não pode terminar empatada');
    assert.ok(res.quarters.length >= 4);

    for (const side of ['home', 'away']) {
      const players = res.boxScore[side];
      const team = res.teamStats[side];

      const sumPts = players.reduce((s, p) => s + p.pts, 0);
      const sumReb = players.reduce((s, p) => s + p.reb, 0);
      const sumMin = players.reduce((s, p) => s + p.min, 0);

      assert.equal(sumPts, res.finalScore[side]);
      assert.equal(sumPts, team.pts);
      assert.equal(sumReb, team.reb);

      const expectedTeamMinutes = 240 + res.meta.overtime * 25;
      assert.ok(
        Math.abs(sumMin - expectedTeamMinutes) <= 2.5,
        `Minutos totais ${sumMin} fora do esperado ${expectedTeamMinutes}`
      );

      for (const p of players) {
        const twoPm = p.fgm - p.tpm;
        assert.equal(p.pts, twoPm * 2 + p.tpm * 3 + p.ftm);
        assert.ok(p.fgm <= p.fga);
        assert.ok(p.tpm <= p.tpa);
        assert.ok(p.ftm <= p.fta);
        assert.equal(p.reb, p.oreb + p.dreb);
        assert.ok(p.pf <= 6);
        assert.ok(p.pts >= 0 && p.reb >= 0 && p.ast >= 0 && p.to >= 0 && p.stl >= 0 && p.blk >= 0);
      }
    }
  }
});

test('time com menos de 5 jogadores lança erro claro sem travar', () => {
  const brokenTeam = { ...homeInput, roster: homeInput.roster.slice(0, 4) };
  assert.throws(
    () => simulateGame({ home: brokenTeam, away: awayInput, seed: 'ERR_4' }),
    /pelo menos 5 jogadores/
  );
});
