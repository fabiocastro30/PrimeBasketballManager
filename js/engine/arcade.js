import { clamp } from '../core/math.js';
import { GAME_RULES } from './constants.js';

export function getArcadeScale(intensity = GAME_RULES.DEFAULT_ARCADE_INTENSITY) {
  return clamp(intensity, 0, 100) / 100;
}

export function isClutchTime(period, periodSecondsLeft, scoreDiff) {
  return (period === 4 && periodSecondsLeft <= 300 && Math.abs(scoreDiff) <= 5) || period > GAME_RULES.QUARTERS;
}

/**
 * Atualiza momentum após evento de impacto, respeitando fator casa e clutch.
 */
export function applyMomentumDelta(teamState, delta, { isHome, isClutch, intensity }) {
  if (isClutch) return; // momentum congela no clutch
  const scale = getArcadeScale(intensity);
  const homeFactor = isHome && delta > 0 ? 1.15 : 1.0;
  teamState.momentum = clamp(teamState.momentum + delta * scale * homeFactor, -10, 10);
}

/**
 * Decaimento natural de momentum por posse.
 */
export function decayMomentum(teamState) {
  if (teamState.momentum > 0) {
    teamState.momentum = Math.max(0, teamState.momentum - 0.15);
  } else if (teamState.momentum < 0) {
    teamState.momentum = Math.min(0, teamState.momentum + 0.15);
  }
}

/**
 * Atualiza sequência quente (Hot Hand) do jogador.
 */
export function updateHotHand(player, madeShot, intensity) {
  const scale = getArcadeScale(intensity);
  if (scale <= 0) return false;

  if (madeShot) {
    player.streakMade += 1;
    if (player.streakMade >= 3 && player.hotPossessionsLeft === 0) {
      player.hotPossessionsLeft = 3;
      return true; // acabou de entrar "ON FIRE"
    }
  } else {
    player.streakMade = 0;
  }
  return false;
}

export function tickHotHandOnTeam(players) {
  for (const p of players) {
    if (p.hotPossessionsLeft > 0) {
      p.hotPossessionsLeft -= 1;
    }
  }
}

/**
 * Decide se a IA pede timeout (em runs >= 8-0, fadiga alta ou fim de jogo) e aplica efeitos.
 */
export function maybeCallAiTimeout(defTeamState, offTeamState, players, { period, periodSecondsLeft, rng, intensity }) {
  if (defTeamState.timeouts <= 0) return null;

  const avgStamina = players.filter((p) => p.onCourt).reduce((s, p) => s + p.stamina, 0) / 5;
  const oppRun = offTeamState.currentRun >= 8;
  const lateGame = period >= 4 && periodSecondsLeft <= 120 && Math.abs(offTeamState.score - defTeamState.score) <= 6;

  let shouldCall = false;
  let reason = 'fatigue';

  if (oppRun && rng.next() < 0.60) {
    shouldCall = true;
    reason = 'run';
  } else if (avgStamina < 58 && rng.next() < 0.35) {
    shouldCall = true;
    reason = 'fatigue';
  } else if (lateGame && rng.next() < 0.25) {
    shouldCall = true;
    reason = 'clutch';
  }

  if (!shouldCall) return null;

  defTeamState.timeouts -= 1;
  // Recupera fadiga e corta 30% do momentum adversário
  for (const p of players) {
    p.stamina = clamp(p.stamina + 8, 35, 100);
  }
  const scale = getArcadeScale(intensity);
  offTeamState.momentum = offTeamState.momentum * (1 - 0.30 * scale);
  offTeamState.currentRun = 0;

  return { reason, timeoutsLeft: defTeamState.timeouts };
}
