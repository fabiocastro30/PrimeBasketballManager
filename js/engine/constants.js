export const ENGINE_VERSION = '2.0.0';

export const GAME_RULES = {
  QUARTERS: 4,
  QUARTER_SECONDS: 12 * 60,     // 720s por quarto
  REGULATION_SECONDS: 48 * 60,  // 2880s
  OT_SECONDS: 5 * 60,           // 300s por prorrogação
  SHOT_CLOCK: 24,
  BONUS_FOUL_LIMIT: 5,
  MAX_PLAYER_FOULS: 6,
  INITIAL_TIMEOUTS: 7,
  DEFAULT_ARCADE_INTENSITY: 60, // 0..100
};

export const TARGET_MINUTES = [34, 32, 30, 28, 26, 18, 14, 10, 6, 4, 0, 0, 0, 0, 0];

export const ACTION_TYPES = [
  'transition',
  'pnr',
  'iso',
  'post',
  'spotup',
  'cut',
  'putback',
];

export const BASE_SHOT_PROBS = {
  transition_rim: 0.635,
  rim: 0.575,
  post: 0.50,
  mid: 0.405,
  corner3: 0.385,
  arc3: 0.35,
  freeThrow: 0.77,
};

export const ENGINE_TARGETS = {
  points: [108, 115],
  fgPct: [0.46, 0.48],
  threePa: [32, 40],
  threePct: [0.35, 0.37],
  fta: [20, 24],
  ftPct: [0.76, 0.79],
  rebounds: [42, 46],
  assists: [24, 27],
  turnovers: [13, 15],
  steals: [7, 8],
  blocks: [4, 5],
  pace: [98, 102],
  ortg: [110, 115],
  homeWinRate: [0.55, 0.58],
  closeGamesRate: [0.18, 0.22],
  otRate: [0.05, 0.07],
};
