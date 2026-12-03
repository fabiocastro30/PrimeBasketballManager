import { createRng } from '../core/rng.js';
import { buildBoxScoreFromEvents, computeLeaders } from './boxscore.js';
import { ENGINE_VERSION, GAME_RULES } from './constants.js';
import { resolveSinglePossession } from './possession.js';
import {
  createTeamRotationState,
  getOnCourtPlayers,
  runSubstitutions,
  updateStaminaAndMinutes,
} from './rotation.js';

function normalizeTeamInput(team, fallbackId, startingFatigueDelta = 0, overrideOpts = {}) {
  const mergedTactics = {
    pace: overrideOpts.tactics?.pace ?? team.tactics?.pace ?? 5,
    offenseFocus: overrideOpts.tactics?.offenseFocus ?? team.tactics?.offenseFocus ?? 'balanced',
    threeRate: overrideOpts.tactics?.threeRate ?? team.tactics?.threeRate ?? 0.42,
    defenseScheme: overrideOpts.tactics?.defenseScheme ?? team.tactics?.defenseScheme ?? team.tactics?.defense ?? 'man',
    defenseAggression: overrideOpts.tactics?.defenseAggression ?? team.tactics?.defenseAggression ?? 5,
    crashBoards: overrideOpts.tactics?.crashBoards ?? team.tactics?.crashBoards ?? 5,
    clutchOption: overrideOpts.tactics?.clutchOption ?? team.tactics?.clutchOption ?? 'auto',
  };
  const teamWithRot = overrideOpts.rotation ? { ...team, rotation: overrideOpts.rotation } : team;

  return {
    teamId: team.teamId || team.id || fallbackId,
    name: team.name || fallbackId,
    abbr: team.abbr || String(team.teamId || fallbackId).slice(0, 3).toUpperCase(),
    colors: team.colors || { primary: '#f97316', secondary: '#fb923c' },
    tactics: mergedTactics,
    players: createTeamRotationState(teamWithRot, startingFatigueDelta),
  };
}

export function createGameSession({ home, away, seed = 'GAME_DEFAULT', options = {} }) {
  const gameId = options.gameId || `g_${seed}`;
  const gameContext = options.gameContext || 'regular';
  const defaultIntensity =
    gameContext === 'finals' || gameContext === 'elimination'
      ? Math.min(100, GAME_RULES.DEFAULT_ARCADE_INTENSITY + 15)
      : gameContext === 'playoff' || gameContext === 'playin'
      ? Math.min(100, GAME_RULES.DEFAULT_ARCADE_INTENSITY + 10)
      : GAME_RULES.DEFAULT_ARCADE_INTENSITY;
  const arcadeIntensity = options.arcadeIntensity ?? defaultIntensity;

  const outcomeRng = createRng(`${seed}::outcome`);
  const flavorRng = createRng(`${seed}::flavor`);

  const homeFatigue = options.home?.startingFatigue ?? options.startingFatigue?.home ?? 0;
  const awayFatigue = options.away?.startingFatigue ?? options.startingFatigue?.away ?? 0;
  const homeState = normalizeTeamInput(home, 'HOME', homeFatigue, options.home || {});
  const awayState = normalizeTeamInput(away, 'AWAY', awayFatigue, options.away || {});

  const internal = {
    status: 'live',
    gameId,
    seed: String(seed),
    clock: {
      period: 1,
      periodSecondsLeft: GAME_RULES.QUARTER_SECONDS,
      totalSecondsElapsed: 0,
      shotClock: GAME_RULES.SHOT_CLOCK,
      possession: outcomeRng.next() < 0.5 ? 'home' : 'away',
    },
    home: {
      ...homeState,
      score: 0,
      teamFouls: 0,
      timeouts: GAME_RULES.INITIAL_TIMEOUTS,
      momentum: 0,
      currentRun: 0,
    },
    away: {
      ...awayState,
      score: 0,
      teamFouls: 0,
      timeouts: GAME_RULES.INITIAL_TIMEOUTS,
      momentum: 0,
      currentRun: 0,
    },
    quarters: [],
    quarterStartScores: { home: 0, away: 0 },
    possessionIndex: 0,
    isPutbackNext: false,
    offTurnoverNext: false,
    events: [],
    result: null,
  };

  function finalizePeriod() {
    const qHome = internal.home.score - internal.quarterStartScores.home;
    const qAway = internal.away.score - internal.quarterStartScores.away;
    internal.quarters.push([qHome, qAway]);
    internal.quarterStartScores = {
      home: internal.home.score,
      away: internal.away.score,
    };

    internal.events.push({
      id: internal.events.length + 1,
      type: 'period_end',
      period: internal.clock.period,
      clockSecondsLeft: 0,
      homeScore: internal.home.score,
      awayScore: internal.away.score,
      text: `Fim do ${internal.clock.period <= 4 ? `${internal.clock.period}º Quarto` : `OT${internal.clock.period - 4}`}.`,
    });

    const isRegulationEnd = internal.clock.period >= GAME_RULES.QUARTERS;
    if (isRegulationEnd && internal.home.score !== internal.away.score) {
      finishGame();
      return;
    }

    // Próximo quarto ou Overtime
    internal.clock.period += 1;
    internal.clock.periodSecondsLeft =
      internal.clock.period <= GAME_RULES.QUARTERS
        ? GAME_RULES.QUARTER_SECONDS
        : GAME_RULES.OT_SECONDS;
    internal.home.teamFouls = 0;
    internal.away.teamFouls = 0;
    internal.isPutbackNext = false;
    internal.offTurnoverNext = false;
    internal.clock.possession = internal.clock.period % 2 === 1 ? 'home' : 'away';

    runSubstitutions(internal.home.players, {
      period: internal.clock.period,
      periodSecondsLeft: internal.clock.periodSecondsLeft,
      scoreDiff: internal.home.score - internal.away.score,
    });
    runSubstitutions(internal.away.players, {
      period: internal.clock.period,
      periodSecondsLeft: internal.clock.periodSecondsLeft,
      scoreDiff: internal.away.score - internal.home.score,
    });
  }

  function finishGame() {
    internal.status = 'final';
    const { boxScore, teamStats } = buildBoxScoreFromEvents({
      homePlayers: internal.home.players,
      awayPlayers: internal.away.players,
      events: internal.events,
      totalGameSeconds: internal.clock.totalSecondsElapsed,
    });

    internal.result = {
      gameId: internal.gameId,
      seed: internal.seed,
      engineVersion: ENGINE_VERSION,
      homeTeamId: internal.home.teamId,
      awayTeamId: internal.away.teamId,
      finalScore: {
        home: internal.home.score,
        away: internal.away.score,
      },
      quarters: internal.quarters,
      boxScore,
      teamStats,
      leaders: computeLeaders(boxScore),
      meta: {
        possessions: teamStats.home.possessions + teamStats.away.possessions,
        pace: Number(((teamStats.home.pace + teamStats.away.pace) / 2).toFixed(1)),
        durationMs: 0,
        overtime: Math.max(0, internal.quarters.length - GAME_RULES.QUARTERS),
      },
    };
  }

  function step() {
    if (internal.status === 'final') return false;

    const offSide = internal.clock.possession;
    const defSide = offSide === 'home' ? 'away' : 'home';
    const offTeam = internal[offSide];
    const defTeam = internal[defSide];

    const offCourt = getOnCourtPlayers(offTeam.players);
    const defCourt = getOnCourtPlayers(defTeam.players);

    const outcome = resolveSinglePossession({
      state: internal,
      offSide,
      defSide,
      offPlayers: offTeam.players,
      defPlayers: defTeam.players,
      offCourt,
      defCourt,
      outcomeRng,
      flavorRng,
      arcadeIntensity,
      isPutback: internal.isPutbackNext,
      offTurnover: internal.offTurnoverNext,
    });

    const elapsed = outcome.elapsedSeconds;
    internal.clock.periodSecondsLeft = Math.max(0, internal.clock.periodSecondsLeft - elapsed);
    internal.clock.totalSecondsElapsed += elapsed;
    internal.possessionIndex += 1;

    const paceMult = 0.9 + ((offTeam.tactics.pace + defTeam.tactics.pace) / 2) * 0.02;
    updateStaminaAndMinutes(internal.home.players, elapsed, paceMult);
    updateStaminaAndMinutes(internal.away.players, elapsed, paceMult);

    internal.clock.possession = outcome.nextPossessionSide;
    internal.isPutbackNext = Boolean(outcome.isPutback);
    internal.offTurnoverNext = Boolean(outcome.keepOffTurnover);

    if (internal.clock.periodSecondsLeft <= 0) {
      finalizePeriod();
    } else if (!internal.isPutbackNext && internal.possessionIndex % 3 === 0) {
      runSubstitutions(internal.home.players, {
        period: internal.clock.period,
        periodSecondsLeft: internal.clock.periodSecondsLeft,
        scoreDiff: internal.home.score - internal.away.score,
      });
      runSubstitutions(internal.away.players, {
        period: internal.clock.period,
        periodSecondsLeft: internal.clock.periodSecondsLeft,
        scoreDiff: internal.away.score - internal.home.score,
      });
    }

    return true;
  }

  function advance() {
    if (internal.status === 'final') return internal.result;
    step();
    return getStateSnapshot();
  }

  function simulateToEnd() {
    while (internal.status === 'live') {
      step();
    }
    return internal.result;
  }

  function getStateSnapshot() {
    return {
      status: internal.status,
      gameId: internal.gameId,
      seed: internal.seed,
      clock: {
        period: internal.clock.period,
        secondsLeft: internal.clock.periodSecondsLeft,
        totalSecondsElapsed: internal.clock.totalSecondsElapsed,
        shotClock: internal.clock.shotClock,
        possession: internal.clock.possession,
      },
      home: {
        teamId: internal.home.teamId,
        name: internal.home.name,
        abbr: internal.home.abbr,
        colors: internal.home.colors,
        score: internal.home.score,
        teamFouls: internal.home.teamFouls,
        timeouts: internal.home.timeouts,
        momentum: Number(internal.home.momentum.toFixed(2)),
        currentRun: internal.home.currentRun,
        lineup: internal.home.players.filter((p) => p.onCourt).map((p) => ({
          id: p.id,
          name: p.name,
          position: p.position,
          stamina: Math.round(p.stamina),
          fouls: p.fouls,
          hot: p.hotPossessionsLeft > 0,
        })),
      },
      away: {
        teamId: internal.away.teamId,
        name: internal.away.name,
        abbr: internal.away.abbr,
        colors: internal.away.colors,
        score: internal.away.score,
        teamFouls: internal.away.teamFouls,
        timeouts: internal.away.timeouts,
        momentum: Number(internal.away.momentum.toFixed(2)),
        currentRun: internal.away.currentRun,
        lineup: internal.away.players.filter((p) => p.onCourt).map((p) => ({
          id: p.id,
          name: p.name,
          position: p.position,
          stamina: Math.round(p.stamina),
          fouls: p.fouls,
          hot: p.hotPossessionsLeft > 0,
        })),
      },
      quarters: internal.quarters.slice(),
      possessionIndex: internal.possessionIndex,
      events: internal.events,
      result: internal.result,
    };
  }

  return {
    advance,
    simulateToEnd,
    get state() {
      return getStateSnapshot();
    },
    get result() {
      return internal.result;
    },
  };
}
