import { clamp } from '../core/math.js';
import { pickWeighted } from './turnover.js';

/**
 * Resolve rebote após arremesso errado ou bloqueado.
 */
export function resolveRebound({ offCourt, defCourt, crashBoards = 5, defScheme = 'man', rng }) {
  const avgOffReb = offCourt.reduce((s, p) => s + p.ratings.rebounding, 0) / 5;
  const avgDefReb = defCourt.reduce((s, p) => s + p.ratings.rebounding, 0) / 5;

  const crashBonus = (crashBoards - 5) * 0.008;
  const zoneBonus = defScheme === 'zone' ? 0.02 : 0;
  const orebChance = clamp(0.24 + (avgOffReb - avgDefReb) * 0.002 + crashBonus + zoneBonus, 0.12, 0.38);
  const isOffensive = rng.next() < orebChance;

  const pool = isOffensive ? offCourt : defCourt;
  const rebounder = pickWeighted(
    pool,
    (p) => Math.pow(Math.max(25, p.ratings.rebounding), 1.65) * (p.position === 'C' ? 1.45 : p.position === 'PF' ? 1.25 : 0.85),
    rng
  );

  return {
    offensive: isOffensive,
    playerId: rebounder.id,
    playerName: rebounder.name,
  };
}
