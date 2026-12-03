export const TACTICS_PRESETS = {
  balanced: {
    label: 'Equilibrado',
    pace: 5,
    offenseFocus: 'balanced',
    threeRate: 0.40,
    defenseScheme: 'man',
    defenseAggression: 5,
    crashBoards: 5,
  },
  pace_space: {
    label: 'Pace & Space',
    pace: 8,
    offenseFocus: 'three',
    threeRate: 0.48,
    defenseScheme: 'switch',
    defenseAggression: 6,
    crashBoards: 3,
  },
  grit_grind: {
    label: 'Grit & Grind',
    pace: 3,
    offenseFocus: 'paint',
    threeRate: 0.32,
    defenseScheme: 'man',
    defenseAggression: 8,
    crashBoards: 8,
  },
  run_gun: {
    label: 'Run & Gun',
    pace: 10,
    offenseFocus: 'transition',
    threeRate: 0.44,
    defenseScheme: 'switch',
    defenseAggression: 7,
    crashBoards: 4,
  },
  star: {
    label: 'Foco na Estrela',
    pace: 5,
    offenseFocus: 'star',
    threeRate: 0.38,
    defenseScheme: 'zone',
    defenseAggression: 5,
    crashBoards: 6,
  },
};

export function createDefaultTactics() {
  const base = TACTICS_PRESETS.balanced;
  return {
    pace: base.pace,
    offenseFocus: base.offenseFocus,
    threeRate: base.threeRate,
    defenseScheme: base.defenseScheme,
    defenseAggression: base.defenseAggression,
    crashBoards: base.crashBoards,
    clutchOption: 'auto',
    autoTactics: true,
  };
}

export function applyTacticsPreset(team, presetKey) {
  const preset = TACTICS_PRESETS[presetKey];
  if (!preset) return team.tactics;
  team.tactics = {
    ...(team.tactics || createDefaultTactics()),
    pace: preset.pace,
    offenseFocus: preset.offenseFocus,
    threeRate: preset.threeRate,
    defenseScheme: preset.defenseScheme,
    defenseAggression: preset.defenseAggression,
    crashBoards: preset.crashBoards,
    autoTactics: false,
  };
  return team.tactics;
}
