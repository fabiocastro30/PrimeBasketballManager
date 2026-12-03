import { clamp } from '../core/math.js';
import {
  applyMomentumDelta,
  decayMomentum,
  getArcadeScale,
  isClutchTime,
  maybeCallAiTimeout,
  tickHotHandOnTeam,
  updateHotHand,
} from './arcade.js';
import { GAME_RULES } from './constants.js';
import { formatNarration } from './narration.js';
import { resolveRebound } from './rebound.js';
import { handlePlayerFoul } from './rotation.js';
import {
  computeShotProbability,
  determineShotProfile,
  maybeBlockShot,
  pickAssister,
  resolveFreeThrow,
} from './shot.js';
import { pickWeighted, resolveTurnover } from './turnover.js';

export function selectAction({ tactics, offCourt, isPutback, rng }) {
  if (isPutback) return 'putback';
  const pace = tactics?.pace ?? 5;
  const focus = tactics?.offenseFocus ?? 'balanced';
  let transWeight = 12 + pace * 1.1;
  let spotWeight = 16 + ((tactics?.threeRate ?? 0.42) - 0.30) * 80;
  const avgPost = offCourt.filter((p) => p.position === 'C' || p.position === 'PF').reduce((s, p) => s + p.ratings.finishing, 0) / 2;
  let postWeight = 8 + Math.max(0, avgPost - 70) * 0.3;
  let isoWeight = 15;
  let pnrWeight = 28;
  let cutWeight = 12;

  if (focus === 'three') {
    spotWeight *= 1.35;
    postWeight *= 0.75;
  } else if (focus === 'paint') {
    postWeight *= 1.45;
    cutWeight *= 1.35;
    spotWeight *= 0.7;
  } else if (focus === 'transition') {
    transWeight *= 1.45;
  } else if (focus === 'star') {
    isoWeight *= 1.5;
  }

  const table = [
    { key: 'transition', w: transWeight },
    { key: 'pnr', w: pnrWeight },
    { key: 'spotup', w: spotWeight },
    { key: 'iso', w: isoWeight },
    { key: 'post', w: postWeight },
    { key: 'cut', w: cutWeight },
  ];

  return pickWeighted(table, (item) => item.w, rng).key;
}

export function selectActor({ offCourt, action, tactics, isClutch, arcadeScale, rng }) {
  const focus = tactics?.offenseFocus ?? 'balanced';
  const clutchTargetId = tactics?.clutchOption;
  const topStar = offCourt.slice().sort((a, b) => b.overall - a.overall)[0];

  return pickWeighted(
    offCourt,
    (p) => {
      let base =
        p.ratings.shooting * 0.35 +
        p.ratings.finishing * 0.35 +
        p.ratings.playmaking * 0.20 +
        p.ratings.iq * 0.10;

      if (action === 'post' && (p.position === 'C' || p.position === 'PF')) base *= 1.45;
      if (action === 'pnr' && (p.position === 'PG' || p.position === 'SG')) base *= 1.3;
      if (focus === 'star' && topStar && p.id === topStar.id) base *= 1.25;
      if (isClutch) {
        if (clutchTargetId && clutchTargetId !== 'auto' && p.id === clutchTargetId) {
          base *= 1.35;
        } else {
          base *= 1 + Math.max(0, p.overall - 78) * 0.03 * arcadeScale;
        }
      }

      return Math.pow(Math.max(30, base), 2.1);
    },
    rng
  );
}

/**
 * Executa uma posse completa (incluindo eventuais rebotes ofensivos com putback ou nova jogada).
 * Retorna { elapsedSeconds, nextPossessionSide }.
 */
export function resolveSinglePossession({
  state,
  offSide,
  defSide,
  offPlayers,
  defPlayers,
  offCourt,
  defCourt,
  outcomeRng,
  flavorRng,
  arcadeIntensity,
  isPutback = false,
  offTurnover = false,
}) {
  const offTeam = state[offSide];
  const defTeam = state[defSide];
  const isHomeOff = offSide === 'home';
  const arcadeScale = getArcadeScale(arcadeIntensity);
  const periodSecondsLeft = state.clock.periodSecondsLeft;
  const scoreDiff = offTeam.score - defTeam.score;
  const isClutch = isClutchTime(state.clock.period, periodSecondsLeft, scoreDiff);

  const pace = offTeam.tactics?.pace ?? 5;
  const threeRate = offTeam.tactics?.threeRate ?? 0.42;

  // Tempo da posse (média ~14.4s em pace 5; putback/buzzer limitado ao relógio restante)
  let elapsed = isPutback
    ? outcomeRng.int(2, 4)
    : Math.round(clamp(outcomeRng.normal(14.9 - pace * 0.20, 3.5), 4, GAME_RULES.SHOT_CLOCK));
  elapsed = Math.min(elapsed, Math.max(1, periodSecondsLeft));
  const isBuzzer = periodSecondsLeft - elapsed <= 0;

  const homeOnCourt = state.home.players.filter((p) => p.onCourt).map((p) => p.id);
  const awayOnCourt = state.away.players.filter((p) => p.onCourt).map((p) => p.id);

  const pushEvent = (ev) => {
    const full = {
      id: state.events.length + 1,
      period: state.clock.period,
      clockSecondsLeft: Math.max(0, periodSecondsLeft - elapsed),
      team: offSide,
      homeScore: state.home.score,
      awayScore: state.away.score,
      homeOnCourt,
      awayOnCourt,
      ...ev,
    };
    full.text = formatNarration(full, flavorRng, {
      offTeamName: offTeam.abbr,
      defTeamName: defTeam.abbr,
    });
    state.events.push(full);
  };

  if (!isPutback) {
    state.events.push({
      id: state.events.length + 1,
      type: 'possession_start',
      period: state.clock.period,
      clockSecondsLeft: periodSecondsLeft,
      team: offSide,
      homeScore: state.home.score,
      awayScore: state.away.score,
    });
  }

  decayMomentum(offTeam);
  tickHotHandOnTeam(offPlayers);

  const action = selectAction({ tactics: offTeam.tactics, offCourt, isPutback, rng: outcomeRng });

  // 1. Turnover (não ocorre em putback imediato)
  if (!isPutback && !isBuzzer) {
    const to = resolveTurnover({ offCourt, defCourt, action, rng: outcomeRng });
    if (to) {
      offTeam.currentRun = 0;
      if (to.stealerId) {
        applyMomentumDelta(defTeam, 1.4, { isHome: !isHomeOff, isClutch, intensity: arcadeIntensity });
      }
      pushEvent({
        type: 'turnover',
        playerId: to.playerId,
        playerName: to.playerName,
        stealerId: to.stealerId,
        stealerName: to.stealerName,
        reason: to.reason,
      });
      return {
        elapsedSeconds: elapsed,
        nextPossessionSide: defSide,
        keepOffTurnover: Boolean(to.stealerId),
      };
    }
  }

  const shooter = selectActor({ offCourt, action, tactics: offTeam.tactics, isClutch, arcadeScale, rng: outcomeRng });
  let effectiveThreeRate = threeRate;
  if (offTeam.tactics?.offenseFocus === 'three') effectiveThreeRate = clamp(threeRate + 0.08, 0.25, 0.58);
  else if (offTeam.tactics?.offenseFocus === 'paint') effectiveThreeRate = clamp(threeRate - 0.06, 0.20, 0.50);
  const shotProfile = determineShotProfile(action, shooter, effectiveThreeRate, outcomeRng);

  // 2. Falta antes/durante arremesso
  const aggDelta = ((defTeam.tactics?.defenseAggression ?? 5) - 5) * 0.005;
  const switchFoul = defTeam.tactics?.defenseScheme === 'switch' ? 0.008 : 0;
  const foulBase = (shotProfile.inPaint ? 0.165 : shotProfile.isThree ? 0.032 : 0.095) + aggDelta + switchFoul;
  const isFoul = outcomeRng.next() < foulBase;

  if (isFoul) {
    const fouler = pickWeighted(defCourt, (p) => 110 - p.ratings.defense + p.fouls * 3, outcomeRng);
    defTeam.teamFouls += 1;
    const fouledOut = handlePlayerFoul(defPlayers, fouler);

    pushEvent({
      type: 'foul',
      team: defSide,
      playerId: fouler.id,
      playerName: fouler.name,
      fouledOut,
      inBonus: defTeam.teamFouls >= GAME_RULES.BONUS_FOUL_LIMIT,
      bonusTeamName: offTeam.abbr,
    });

    // Chance de And-1 (~24% nas faltas de arremesso de 2pts)
    const isAndOne = !shotProfile.isThree && outcomeRng.next() < 0.24;
    if (isAndOne) {
      const pts = 2;
      const assister = pickAssister(offCourt, shooter, action, outcomeRng);
      offTeam.score += pts;
      offTeam.currentRun += pts;
      defTeam.currentRun = 0;
      updateHotHand(shooter, true, arcadeIntensity);
      pushEvent({
        type: 'shot',
        playerId: shooter.id,
        playerName: shooter.name,
        assisterId: assister?.id ?? null,
        assisterName: assister?.name ?? null,
        isThree: false,
        inPaint: shotProfile.inPaint,
        fastBreak: action === 'transition',
        offTurnover,
        made: true,
        points: pts,
        pointsDelta: pts,
        andOne: true,
      });
    }

    const ftCount = isAndOne ? 1 : shotProfile.isThree ? 3 : 2;
    for (let f = 0; f < ftCount; f++) {
      const madeFt = resolveFreeThrow(shooter, outcomeRng);
      if (madeFt) {
        offTeam.score += 1;
        offTeam.currentRun += 1;
        defTeam.currentRun = 0;
      }
      pushEvent({
        type: 'free_throw',
        playerId: shooter.id,
        playerName: shooter.name,
        made: madeFt,
        attemptNumber: f + 1,
        totalAttempts: ftCount,
        offTurnover,
        pointsDelta: madeFt ? 1 : 0,
      });
    }

    // Último lance livre errado pode gerar rebote (se não for buzzer)
    const lastMade = state.events[state.events.length - 1]?.made;
    if (!lastMade && !isBuzzer) {
      const reb = resolveRebound({
    offCourt,
    defCourt,
    crashBoards: offTeam.tactics?.crashBoards ?? 5,
    defScheme: defTeam.tactics?.defenseScheme ?? 'man',
    rng: outcomeRng,
  });
      pushEvent({
        type: 'rebound',
        team: reb.offensive ? offSide : defSide,
        playerId: reb.playerId,
        playerName: reb.playerName,
        offensive: reb.offensive,
      });
      if (reb.offensive) {
        return { elapsedSeconds: elapsed, nextPossessionSide: offSide, isPutback: true };
      }
    }

    return { elapsedSeconds: elapsed, nextPossessionSide: defSide };
  }

  // 3. Toco
  const blocker = maybeBlockShot({ shotProfile, defCourt, rng: outcomeRng });
  if (blocker) {
    applyMomentumDelta(defTeam, 1.5, { isHome: !isHomeOff, isClutch, intensity: arcadeIntensity });
    updateHotHand(shooter, false, arcadeIntensity);

    pushEvent({
      type: 'shot',
      playerId: shooter.id,
      playerName: shooter.name,
      isThree: shotProfile.isThree,
      inPaint: shotProfile.inPaint,
      made: false,
      blocked: true,
      blockerId: blocker.id,
      blockerName: blocker.name,
      points: 0,
      pointsDelta: 0,
    });

    if (isBuzzer) {
      return { elapsedSeconds: elapsed, nextPossessionSide: defSide };
    }

    const reb = resolveRebound({
    offCourt,
    defCourt,
    crashBoards: offTeam.tactics?.crashBoards ?? 5,
    defScheme: defTeam.tactics?.defenseScheme ?? 'man',
    rng: outcomeRng,
  });
    pushEvent({
      type: 'rebound',
      team: reb.offensive ? offSide : defSide,
      playerId: reb.playerId,
      playerName: reb.playerName,
      offensive: reb.offensive,
    });
    return {
      elapsedSeconds: elapsed,
      nextPossessionSide: reb.offensive ? offSide : defSide,
      isPutback: reb.offensive,
    };
  }

  // 4. Arremesso normal
  let prob = computeShotProbability({
    shooter,
    defCourt,
    shotProfile,
    offMomentum: offTeam.momentum,
    isHome: isHomeOff,
    isClutch,
    arcadeScale,
  });

  if (shooter.oopMultiplier && shooter.oopMultiplier < 1) {
    prob = clamp(prob * shooter.oopMultiplier, 0.02, 0.95);
  }
  if (defTeam.tactics?.defenseScheme === 'zone' && shotProfile.isThree) {
    prob = clamp(prob - 0.015, 0.02, 0.95);
  } else if (defTeam.tactics?.defenseScheme === 'switch') {
    prob = clamp(prob - 0.01, 0.02, 0.95);
  }

  const made = outcomeRng.next() < prob;
  const pts = made ? (shotProfile.isThree ? 3 : 2) : 0;

  if (made) {
    const assister = pickAssister(offCourt, shooter, action, outcomeRng);
    offTeam.score += pts;
    offTeam.currentRun += pts;
    defTeam.currentRun = 0;

    const becameHot = updateHotHand(shooter, true, arcadeIntensity);
    const momGain = shotProfile.isThree ? 1.4 : action === 'transition' ? 1.2 : 0.8;
    applyMomentumDelta(offTeam, momGain, { isHome: isHomeOff, isClutch, intensity: arcadeIntensity });

    pushEvent({
      type: 'shot',
      playerId: shooter.id,
      playerName: shooter.name,
      assisterId: assister?.id ?? null,
      assisterName: assister?.name ?? null,
      isThree: shotProfile.isThree,
      inPaint: shotProfile.inPaint,
      fastBreak: action === 'transition',
      offTurnover,
      made: true,
      buzzerBeater: isBuzzer,
      becameHot,
      points: pts,
      pointsDelta: pts,
    });

    // Verifica timeout da IA defensiva após sequência >= 8-0
    const toCall = maybeCallAiTimeout(defTeam, offTeam, defPlayers, {
      period: state.clock.period,
      periodSecondsLeft: Math.max(0, periodSecondsLeft - elapsed),
      rng: outcomeRng,
      intensity: arcadeIntensity,
    });
    if (toCall) {
      pushEvent({
        type: 'timeout',
        team: defSide,
        reason: toCall.reason,
        timeoutsLeft: toCall.timeoutsLeft,
      });
    }

    return { elapsedSeconds: elapsed, nextPossessionSide: defSide };
  }

  // Erro no arremesso
  updateHotHand(shooter, false, arcadeIntensity);
  pushEvent({
    type: 'shot',
    playerId: shooter.id,
    playerName: shooter.name,
    isThree: shotProfile.isThree,
    inPaint: shotProfile.inPaint,
    made: false,
    points: 0,
    pointsDelta: 0,
  });

  if (isBuzzer) {
    return { elapsedSeconds: elapsed, nextPossessionSide: defSide };
  }

  const reb = resolveRebound({
    offCourt,
    defCourt,
    crashBoards: offTeam.tactics?.crashBoards ?? 5,
    defScheme: defTeam.tactics?.defenseScheme ?? 'man',
    rng: outcomeRng,
  });
  pushEvent({
    type: 'rebound',
    team: reb.offensive ? offSide : defSide,
    playerId: reb.playerId,
    playerName: reb.playerName,
    offensive: reb.offensive,
  });

  return {
    elapsedSeconds: elapsed,
    nextPossessionSide: reb.offensive ? offSide : defSide,
    isPutback: reb.offensive,
  };
}
