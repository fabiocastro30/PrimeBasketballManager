const EFFECTS_PREFS_KEY = 'pbm_effects_prefs';

export function getEffectsPrefs() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(EFFECTS_PREFS_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        level: ['full', 'reduced', 'off'].includes(parsed.level) ? parsed.level : 'full',
        arcadeIntensity: typeof parsed.arcadeIntensity === 'number' ? parsed.arcadeIntensity : 60,
      };
    }
  } catch {
    // ignore
  }
  return { level: 'full', arcadeIntensity: 60 };
}

export function saveEffectsPrefs(prefs) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(EFFECTS_PREFS_KEY, JSON.stringify(prefs));
    }
  } catch {
    // ignore
  }
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function shouldAnimateEffects() {
  if (prefersReducedMotion()) return false;
  return getEffectsPrefs().level === 'full';
}
