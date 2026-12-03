/**
 * Converte uma string de seed qualquer para inteiro 32-bit determinístico (FNV-1a).
 */
export function hashSeed(seedInput) {
  const str = String(seedInput ?? 'prime-default');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Gera uma string de seed legível usando crypto ou fallback Math.random.
 */
export function createRandomSeed() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

/**
 * PRNG determinístico Mulberry32.
 */
export function createRng(seedInput) {
  let state = hashSeed(seedInput) || 1;

  function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function int(min, max) {
    return Math.floor(next() * (max - min + 1)) + min;
  }

  function float(min, max) {
    return next() * (max - min) + min;
  }

  function pick(arr) {
    return arr[Math.floor(next() * arr.length)];
  }

  /**
   * Distribuição normal aproximada (Box-Muller).
   */
  function normal(mean = 0, stdDev = 1) {
    let u = 0;
    let v = 0;
    while (u === 0) u = next();
    while (v === 0) v = next();
    const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    return mean + z * stdDev;
  }

  return { next, int, float, pick, normal };
}
