import {
  AGE_BOUNDS,
  ECONOMY,
  RATING_BOUNDS,
  RATING_KEYS,
} from '../config/constants.js';
import { clamp } from '../core/math.js';
import { COUNTRIES, FIRST_NAMES, LAST_NAMES } from '../data/names.js';
import { POSITION_PROFILES } from '../data/positions.js';

/**
 * Calcula o Overall ponderado pela posição do jogador.
 */
export function computeOverall(ratings, position) {
  const profile = POSITION_PROFILES[position];
  if (!profile) {
    throw new Error(`Posição inválida: ${position}`);
  }
  let weighted = 0;
  for (const key of RATING_KEYS) {
    weighted += (ratings[key] ?? RATING_BOUNDS.MIN) * profile.weights[key];
  }
  return clamp(Math.round(weighted), RATING_BOUNDS.MIN, RATING_BOUNDS.MAX);
}

/**
 * Calcula salário anual (em $ mil) baseado em overall, idade e potencial.
 */
export function computeSalary(overall, age, potential, rng) {
  // Curva exponencial suave: reservas perto do mínimo, estrelas perto do máximo ($55M)
  const effectiveOvr = overall + Math.max(0, potential - overall) * (age <= 23 ? 0.22 : 0.05);
  const norm = clamp((effectiveOvr - 58) / 36, 0, 1);
  const base = ECONOMY.MIN_SALARY + Math.pow(norm, 2.45) * (ECONOMY.MAX_SALARY - ECONOMY.MIN_SALARY);
  const jitter = rng ? rng.float(0.94, 1.06) : 1;
  // Arredonda para múltiplos de 50 ($50k)
  const raw = Math.round((base * jitter) / 50) * 50;
  return clamp(raw, ECONOMY.MIN_SALARY, ECONOMY.MAX_SALARY);
}

function pickCountry(rng) {
  const total = COUNTRIES.reduce((acc, c) => acc + c.weight, 0);
  let roll = rng.float(0, total);
  for (const c of COUNTRIES) {
    roll -= c.weight;
    if (roll <= 0) return c.code;
  }
  return 'USA';
}

function pickUniqueName(rng, usedNames) {
  for (let attempt = 0; attempt < 250; attempt++) {
    const firstName = rng.pick(FIRST_NAMES);
    const lastName = rng.pick(LAST_NAMES);
    const full = `${firstName} ${lastName}`;
    if (!usedNames.has(full)) {
      usedNames.add(full);
      return { firstName, lastName, name: full };
    }
  }
  // Fallback garantido caso o pool se esgote
  const firstName = rng.pick(FIRST_NAMES);
  const lastName = rng.pick(LAST_NAMES);
  let suffix = 2;
  while (usedNames.has(`${firstName} ${lastName} ${suffix}`)) {
    suffix++;
  }
  const full = `${firstName} ${lastName} ${suffix}`;
  usedNames.add(full);
  return { firstName, lastName: `${lastName} ${suffix}`, name: full };
}

/**
 * Gera um jogador procedural coerente com posição, faixa de qualidade e profundidade.
 */
export function generatePlayer({
  id,
  teamId,
  position,
  depth,
  targetOverall,
  rng,
  usedNames,
}) {
  const profile = POSITION_PROFILES[position];
  const { firstName, lastName, name } = pickUniqueName(rng, usedNames);

  // Idade: titulares tendem a estar no auge; banco mistura jovens e veteranos
  let age;
  if (depth < 5) {
    age = clamp(Math.round(rng.normal(26.5, 3.3)), AGE_BOUNDS.MIN, AGE_BOUNDS.MAX);
  } else {
    age = clamp(Math.round(rng.normal(24.8, 4.4)), AGE_BOUNDS.MIN, AGE_BOUNDS.MAX);
  }

  // Potencial depende da idade e qualidade atual
  const baseTarget = clamp(Math.round(targetOverall), RATING_BOUNDS.MIN + 15, RATING_BOUNDS.MAX - 2);
  let potentialBonus = 0;
  if (age <= 22) {
    potentialBonus = rng.int(4, 15);
  } else if (age <= 25) {
    potentialBonus = rng.int(1, 7);
  } else if (age <= 28) {
    potentialBonus = rng.int(0, 2);
  }

  // Gera atributos ao redor do targetOverall + bias da posição + ruído
  const ratings = {};
  for (const key of RATING_KEYS) {
    const bias = profile.bias[key] ?? 0;
    const noise = rng.normal(0, 3.8);
    ratings[key] = clamp(
      Math.round(baseTarget + bias * 0.55 + noise),
      RATING_BOUNDS.MIN,
      RATING_BOUNDS.MAX
    );
  }

  const overall = computeOverall(ratings, position);
  const potential = clamp(
    Math.max(overall, overall + potentialBonus),
    RATING_BOUNDS.MIN,
    RATING_BOUNDS.MAX
  );

  // Veteranos acima de 31 têm contratos mais curtos
  const maxYears = age >= 33 ? 2 : 4;
  const years = rng.int(1, maxYears);
  const salary = computeSalary(overall, age, potential, rng);

  const heightCm = rng.int(profile.heightCm[0], profile.heightCm[1]);
  const weightKg = rng.int(profile.weightKg[0], profile.weightKg[1]);
  const durability = clamp(Math.round(rng.normal(82 - Math.max(0, age - 30) * 2.5, 9)), 45, 99);

  return {
    id,
    firstName,
    lastName,
    name,
    age,
    country: pickCountry(rng),
    position,
    heightCm,
    weightKg,
    ratings,
    potential,
    overall,
    durability,
    contract: {
      salary,
      years,
    },
    teamId,
    depth,
  };
}
