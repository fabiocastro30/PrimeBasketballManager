export const POSITIONS = ['PG', 'SG', 'SF', 'PF', 'C'];

export const POSITION_LABELS = {
  PG: 'Armador',
  SG: 'Ala-Armador',
  SF: 'Ala',
  PF: 'Ala-Pivô',
  C: 'Pivô',
};

/**
 * Biotipo (altura em cm, peso em kg) e perfil de atributos por posição.
 * Template representa desvios médios sobre a base de qualidade do jogador.
 */
export const POSITION_PROFILES = {
  PG: {
    heightCm: [183, 196],
    weightKg: [79, 93],
    bias: {
      finishing: -2,
      shooting: 6,
      playmaking: 12,
      defense: 0,
      rebounding: -12,
      athleticism: 4,
      iq: 6,
    },
    weights: {
      finishing: 0.12,
      shooting: 0.22,
      playmaking: 0.28,
      defense: 0.12,
      rebounding: 0.03,
      athleticism: 0.11,
      iq: 0.12,
    },
  },
  SG: {
    heightCm: [191, 201],
    weightKg: [86, 100],
    bias: {
      finishing: 3,
      shooting: 9,
      playmaking: 3,
      defense: 2,
      rebounding: -6,
      athleticism: 6,
      iq: 2,
    },
    weights: {
      finishing: 0.18,
      shooting: 0.28,
      playmaking: 0.13,
      defense: 0.15,
      rebounding: 0.05,
      athleticism: 0.12,
      iq: 0.09,
    },
  },
  SF: {
    heightCm: [198, 207],
    weightKg: [95, 109],
    bias: {
      finishing: 5,
      shooting: 4,
      playmaking: 0,
      defense: 5,
      rebounding: 2,
      athleticism: 5,
      iq: 2,
    },
    weights: {
      finishing: 0.20,
      shooting: 0.20,
      playmaking: 0.10,
      defense: 0.20,
      rebounding: 0.10,
      athleticism: 0.12,
      iq: 0.08,
    },
  },
  PF: {
    heightCm: [203, 211],
    weightKg: [103, 118],
    bias: {
      finishing: 7,
      shooting: -2,
      playmaking: -5,
      defense: 6,
      rebounding: 9,
      athleticism: 3,
      iq: 1,
    },
    weights: {
      finishing: 0.22,
      shooting: 0.12,
      playmaking: 0.06,
      defense: 0.22,
      rebounding: 0.20,
      athleticism: 0.10,
      iq: 0.08,
    },
  },
  C: {
    heightCm: [208, 221],
    weightKg: [110, 132],
    bias: {
      finishing: 10,
      shooting: -9,
      playmaking: -9,
      defense: 9,
      rebounding: 14,
      athleticism: 0,
      iq: 1,
    },
    weights: {
      finishing: 0.23,
      shooting: 0.06,
      playmaking: 0.04,
      defense: 0.25,
      rebounding: 0.26,
      athleticism: 0.08,
      iq: 0.08,
    },
  },
};
