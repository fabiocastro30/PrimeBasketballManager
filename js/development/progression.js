import { RATING_BOUNDS, RATING_KEYS } from '../config/constants.js';
import { clamp } from '../core/math.js';
import { createRng } from '../core/rng.js';
import { computeOverall } from '../generation/player.js';
import { getAgeTrend } from './aging.js';

/**
 * Aplica evolução/regressão anual a todos os jogadores ativos da liga.
 * Retorna relatório com saltos, quedas e mudanças do time do usuário.
 */
export function runLeagueProgression(league, { userTeamId = null, seed = 'DEV' } = {}) {
  const rng = createRng(`${seed}::progression::${league.seasonYear || 2026}`);
  const teamDevMap = Object.fromEntries(league.teams.map((t) => [t.id, t.development ?? 6]));
  const regStats = league.stats?.regular?.players || {};

  const changes = [];

  for (const player of Object.values(league.players || {})) {
    const prevOvr = player.overall;
    const age = player.age ?? 25;
    const trend = getAgeTrend(age);
    const gap = Math.max(0, (player.potential ?? prevOvr) - prevOvr);

    const st = regStats[player.id];
    const mpg = st && st.gp > 0 ? st.min / st.gp : 10;
    const minutesFactor = 0.5 + 0.5 * clamp(mpg / 28, 0, 1);
    const devRating = player.teamId ? teamDevMap[player.teamId] ?? 6 : 5;
    const devFactor = 0.84 + ((clamp(devRating, 1, 10) - 1) / 9) * 0.36;

    let rawDelta;
    if (trend >= 0) {
      rawDelta = trend * (0.4 + 0.6 * clamp(gap / 18, 0, 1.5)) * minutesFactor * devFactor + rng.normal(0, 1.0);
    } else {
      rawDelta = trend * (2.05 - devFactor) + rng.normal(0, 1.0);
    }

    const attrDelta = Math.round(rawDelta);

    for (const key of RATING_KEYS) {
      let specific = attrDelta;
      if (age >= 31 && key === 'athleticism') {
        specific -= 2;
      } else if (age >= 31 && (key === 'iq' || key === 'shooting')) {
        specific += 1;
      } else if (age <= 22 && (key === 'athleticism' || key === 'finishing')) {
        specific += 1;
      }
      const noise = rng.int(-1, 1);
      player.ratings[key] = clamp(player.ratings[key] + specific + noise, RATING_BOUNDS.MIN, RATING_BOUNDS.MAX);
    }

    // Potencial pode se revelar em jovens
    if (age <= 23 && rng.next() < 0.35) {
      const potShift = rng.int(-2, 3);
      player.potential = clamp((player.potential ?? prevOvr) + potShift, player.overall, RATING_BOUNDS.MAX);
    }

    player.overall = computeOverall(player.ratings, player.position);
    if (player.potential < player.overall) {
      player.potential = player.overall;
    }
    player.isRookie = false;

    const ovrDelta = player.overall - prevOvr;
    changes.push({
      playerId: player.id,
      name: player.name,
      teamId: player.teamId,
      position: player.position,
      age,
      prevOvr,
      newOvr: player.overall,
      delta: ovrDelta,
    });
  }

  const risers = changes.slice().sort((a, b) => b.delta - a.delta).slice(0, 8);
  const fallers = changes.slice().sort((a, b) => a.delta - b.delta).slice(0, 8);
  const userChanges = userTeamId ? changes.filter((c) => c.teamId === userTeamId) : [];

  const report = {
    seasonYear: league.seasonYear || 2026,
    userChanges,
    risers,
    fallers,
  };
  league.lastDevelopmentReport = report;
  return report;
}
