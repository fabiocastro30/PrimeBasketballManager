import { createRng } from '../core/rng.js';
import { POSITIONS } from '../data/positions.js';

/**
 * Gera perfil determinístico de GM para cada time (winNow, balanced, rebuild) e carências por posição.
 */
export function buildGmProfiles(league, seed = 'GM') {
  const rng = createRng(`${seed}::gmProfiles::${league.seasonYear || 2026}`);
  const profiles = {};

  for (const team of league.teams) {
    const roster = (team.roster || []).map((pid) => league.players[pid]).filter(Boolean);
    const avgOvr = roster.length ? roster.reduce((s, p) => s + p.overall, 0) / roster.length : 70;
    const topOvr = roster.length ? Math.max(...roster.map((p) => p.overall)) : 75;

    let timeline = 'balanced';
    if (topOvr >= 86 || avgOvr >= 76) timeline = 'winNow';
    else if (avgOvr < 72 && topOvr < 82) timeline = 'rebuild';

    // Identifica as 2 posições com menor OVR titular
    const posBest = POSITIONS.map((pos) => {
      const best = roster.filter((p) => p.position === pos).sort((a, b) => b.overall - a.overall)[0];
      return { pos, ovr: best ? best.overall : 60 };
    }).sort((a, b) => a.ovr - b.ovr);

    profiles[team.id] = {
      timeline,
      aggression: rng.int(3, 9),
      needs: [posBest[0].pos, posBest[1].pos],
      capStrategy: (team.finance?.payroll || 0) > 165_000 ? 'tax' : (team.finance?.capSpace || 0) > 15_000 ? 'space' : 'reset',
    };
  }

  return profiles;
}
