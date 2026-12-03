import { clamp } from '../core/math.js';

export function pickWeighted(items, weightFn, rng) {
  let total = 0;
  const weights = items.map((item) => {
    const w = Math.max(0.01, weightFn(item));
    total += w;
    return w;
  });
  let roll = rng.float(0, total);
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1];
}

/**
 * Resolve chance de turnover (~12.5%) e eventual roubo de bola.
 */
export function resolveTurnover({ offCourt, defCourt, action, rng }) {
  const avgPlaymaking = offCourt.reduce((s, p) => s + p.ratings.playmaking, 0) / 5;
  const avgDef = defCourt.reduce((s, p) => s + p.ratings.defense, 0) / 5;

  let prob = 0.138;
  if (action === 'transition') prob += 0.018;
  if (action === 'spotup') prob -= 0.025;
  prob += (avgDef - 70) * 0.0012 - (avgPlaymaking - 70) * 0.0014;
  prob = clamp(prob, 0.06, 0.22);

  if (rng.next() >= prob) return null;

  const handler = pickWeighted(
    offCourt,
    (p) => (p.position === 'PG' ? 2.2 : p.position === 'SG' ? 1.4 : 1.0) + (100 - p.ratings.iq) * 0.01,
    rng
  );

  // ~57% dos turnovers são roubos (steals)
  const isSteal = rng.next() < 0.57;
  let stealer = null;
  let reason = 'bad_pass';

  if (isSteal) {
    reason = 'steal';
    stealer = pickWeighted(
      defCourt,
      (p) => Math.pow(Math.max(30, p.ratings.defense + p.ratings.athleticism * 0.4), 1.5),
      rng
    );
  } else {
    const r = rng.next();
    reason = r < 0.15 ? 'shot_clock' : r < 0.35 ? 'offensive_foul' : 'bad_pass';
  }

  return {
    playerId: handler.id,
    playerName: handler.name,
    stealerId: stealer ? stealer.id : null,
    stealerName: stealer ? stealer.name : null,
    reason,
  };
}
