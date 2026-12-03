const AUDIO_PREFS_KEY = 'pbm_audio_prefs';

let ctx = null;

export function loadAudioPrefs() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(AUDIO_PREFS_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        muted: parsed.muted !== undefined ? Boolean(parsed.muted) : true,
        volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : 0.4,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { muted: true, volume: 0.4 };
}

export function saveAudioPrefs(prefs) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
    }
  } catch {
    // ignore
  }
}

function ensureAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(freq, durationSec, type = 'sine', gainMult = 0.25) {
  const prefs = loadAudioPrefs();
  if (prefs.muted || prefs.volume <= 0) return;
  const audio = ensureAudioContext();
  if (!audio) return;

  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audio.currentTime);
  gain.gain.setValueAtTime(prefs.volume * gainMult, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + durationSec);

  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + durationSec);
}

export function playGameSound(soundKind) {
  if (!soundKind) return;
  if (soundKind === 'swish') {
    playTone(880, 0.11, 'triangle', 0.18);
  } else if (soundKind === 'rim') {
    playTone(190, 0.12, 'square', 0.14);
  } else if (soundKind === 'whistle') {
    playTone(2450, 0.16, 'sine', 0.14);
  } else if (soundKind === 'buzzer') {
    playTone(135, 0.45, 'sawtooth', 0.28);
  } else if (soundKind === 'dunk') {
    playTone(110, 0.18, 'triangle', 0.3);
  } else if (soundKind === 'crowd') {
    playTone(440, 0.22, 'triangle', 0.16);
  }
}
