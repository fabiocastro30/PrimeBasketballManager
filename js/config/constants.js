export const SCHEMA_VERSION = 5;

export const LEAGUE_CONFIG = {
  TEAM_COUNT: 30,
  ROSTER_SIZE: 15,
  PLAYERS_PER_POSITION: 3,
  INITIAL_SEASON: 2026,
  INITIAL_PHASE: 'preseason',
};

export const ECONOMY = {
  SALARY_CAP: 140_000,   // $140M em milhares
  LUXURY_TAX: 170_000,   // $170M em milhares
  SALARY_FLOOR: 126_000, // $126M (90% do cap)
  MIN_SALARY: 1_200,     // $1.2M
  MAX_SALARY: 55_000,    // $55.0M
  MLE_SALARY: 12_900,    // $12.9M
  BAE_SALARY: 4_700,     // $4.7M
  MIN_ROSTER: 12,
  MAX_ROSTER: 15,
};

export const RATING_BOUNDS = {
  MIN: 25,
  MAX: 99,
};

export const AGE_BOUNDS = {
  MIN: 19,
  MAX: 38,
};

export const RATING_KEYS = [
  'finishing',
  'shooting',
  'playmaking',
  'defense',
  'rebounding',
  'athleticism',
  'iq',
];

export const RATING_LABELS = {
  finishing: 'Finalização',
  shooting: 'Arremesso',
  playmaking: 'Armação',
  defense: 'Defesa',
  rebounding: 'Rebote',
  athleticism: 'Atleticismo',
  iq: 'QI de Jogo',
};

export const SAVE_SLOTS = ['slot_1', 'slot_2', 'slot_3'];
export const AUTOSAVE_ID = 'autosave';
