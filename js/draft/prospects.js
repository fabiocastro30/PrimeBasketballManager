import { RATING_BOUNDS, RATING_KEYS } from '../config/constants.js';
import { clamp } from '../core/math.js';
import { createRng } from '../core/rng.js';
import { POSITIONS } from '../data/positions.js';
import { generatePlayer } from '../generation/player.js';

const COLLEGES = [
  'Duke', 'Kentucky', 'Kansas', 'North Carolina', 'UCLA', 'Gonzaga',
  'UConn', 'Arizona', 'Villanova', 'Michigan', 'Texas', 'Baylor',
  'Internacional (Europa)', 'Internacional (Austrália)', 'G-League Ignite',
];

const RISKS = [
  'Consistência no arremesso de 3',
  'Seleção de arremessos sob pressão',
  'Força física no contato',
  'Disciplina defensiva (faltas)',
  'Baixo risco — perfil pronto para contribuir',
];

function pickClassStrength(rng) {
  const r = rng.next();
  if (r < 0.05) return 'generational';
  if (r < 0.30) return 'strong';
  if (r < 0.80) return 'average';
  return 'weak';
}

/**
 * Gera uma classe anual de 90 prospectos (60 draftáveis + 30 não draftados).
 */
export function generateDraftClass(league, seed = 'DRAFT') {
  const year = league.seasonYear || 2026;
  const rng = createRng(`${seed}::draftClass::${year}`);
  const strength = pickClassStrength(rng);
  const strengthMod = strength === 'generational' ? 3 : strength === 'strong' ? 1.5 : strength === 'weak' ? -2 : 0;

  const usedNames = new Set(Object.values(league.players || {}).map((p) => p.name));
  let nextNum = Object.keys(league.players || {}).length + (league.retiredPlayers?.length || 0) + 1;

  const totalProspects = 90;
  const prospects = [];

  for (let i = 0; i < totalProspects; i++) {
    const pos = POSITIONS[i % POSITIONS.length];
    let targetOvr;
    let potRange;

    if (i < 3) {
      targetOvr = rng.int(77, 81) + strengthMod;
      potRange = [88, 96];
    } else if (i < 18) {
      targetOvr = rng.int(70, 76) + strengthMod;
      potRange = [80, 89];
    } else if (i < 60) {
      targetOvr = rng.int(61, 69) + strengthMod;
      potRange = [72, 84];
    } else {
      targetOvr = rng.int(55, 63);
      potRange = [63, 74];
    }

    const pid = `p_${year}_${String(nextNum++).padStart(4, '0')}`;
    const base = generatePlayer({
      id: pid,
      teamId: null,
      position: pos,
      depth: 8,
      targetOverall: clamp(Math.round(targetOvr), 54, 84),
      rng,
      usedNames,
    });

    const ageRoll = rng.next();
    base.age = ageRoll < 0.45 ? 19 : ageRoll < 0.78 ? 20 : ageRoll < 0.92 ? 21 : 22;
    base.potential = clamp(rng.int(potRange[0], potRange[1]) + Math.round(strengthMod * 0.5), base.overall, 99);
    base.isRookie = true;
    base.draftYear = year;

    const origin = rng.pick(COLLEGES);
    const isIntl = origin.startsWith('Internacional');
    const trueScore = base.overall * 0.65 + base.potential * 0.35;

    prospects.push({
      ...base,
      origin,
      isInternational: isIntl,
      risk: rng.pick(RISKS),
      trueScore: Number(trueScore.toFixed(2)),
      mockScore: Number((trueScore + rng.normal(0, 3.2)).toFixed(2)),
      mockRank: 0,
      draftedBy: null,
      pickNumber: null,
    });
  }

  prospects.sort((a, b) => b.mockScore - a.mockScore);
  prospects.forEach((p, idx) => {
    p.mockRank = idx + 1;
  });

  return {
    year,
    strength,
    prospects,
  };
}

/**
 * Aplica névoa de scouting conforme qualidade do scout do time (1-10), idade e origem.
 */
export function getScoutedProspectView(prospect, teamScouting = 6, seed = 'SCOUT') {
  const rng = createRng(`${seed}::scout::${prospect.id}::${teamScouting}`);
  const baseRadius = Math.max(2, 11 - clamp(teamScouting, 1, 10));
  const intlBonus = prospect.isInternational ? 2 : 0;
  const ageBonus = prospect.age <= 19 ? 1 : 0;
  const radius = baseRadius + intlBonus + ageBonus;

  const makeRange = (val) => {
    const centerBias = rng.int(-Math.floor(radius * 0.35), Math.floor(radius * 0.35));
    const low = clamp(val + centerBias - radius, RATING_BOUNDS.MIN, RATING_BOUNDS.MAX);
    const high = clamp(val + centerBias + radius, RATING_BOUNDS.MIN, RATING_BOUNDS.MAX);
    return [Math.min(low, high), Math.max(low, high)];
  };

  const ratingsRange = {};
  for (const k of RATING_KEYS) {
    ratingsRange[k] = makeRange(prospect.ratings[k]);
  }

  return {
    ...prospect,
    overallRange: makeRange(prospect.overall),
    potentialRange: makeRange(prospect.potential),
    ratingsRange,
  };
}
