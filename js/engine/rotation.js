import { clamp } from '../core/math.js';
import { getPositionDistance } from '../gm/rotation.js';
import { GAME_RULES, TARGET_MINUTES } from './constants.js';

/**
 * Inicializa o estado de rotação/fadiga/faltas de um time para a partida.
 */
export function createTeamRotationState(team, startingFatigueDelta = 0) {
  if (!team || !Array.isArray(team.roster) || team.roster.length < 5) {
    throw new Error(`Time "${team?.name || team?.teamId || '?'}" precisa de pelo menos 5 jogadores válidos.`);
  }

  const initialStamina = clamp(100 + (startingFatigueDelta || 0), 75, 100);
  const rot = team.rotation;
  const starterPosById = {};
  if (rot?.starters) {
    for (const [pos, pid] of Object.entries(rot.starters)) {
      if (pid) starterPosById[pid] = pos;
    }
  }

  const ordered = team.roster.slice().sort((a, b) => {
    const aStart = starterPosById[a.id] ? 1 : 0;
    const bStart = starterPosById[b.id] ? 1 : 0;
    if (bStart !== aStart) return bStart - aStart;
    return (b.overall ?? 0) - (a.overall ?? 0);
  });

  const players = ordered.map((p, idx) => {
    const assignedPos = starterPosById[p.id];
    const dist = assignedPos ? getPositionDistance(p.position, assignedPos) : 0;
    const oopPenalty = dist > 0 ? 1 - Math.min(0.15, dist * 0.05) : 1;
    const customMin = rot?.minutes?.[p.id];

    return {
      ...p,
      depthIndex: idx,
      targetMinutes: typeof customMin === 'number' ? customMin : TARGET_MINUTES[idx] ?? 0,
      oopMultiplier: oopPenalty,
      secondsPlayed: 0,
      stamina: initialStamina,
      fouls: 0,
      fouledOut: false,
      onCourt: Object.keys(starterPosById).length === 5 ? Boolean(starterPosById[p.id]) : idx < 5,
      streakMade: 0,
      hotPossessionsLeft: 0,
    };
  });

  return players;
}

export function getOnCourtPlayers(players) {
  return players.filter((p) => p.onCourt);
}

export function getBenchPlayers(players) {
  return players.filter((p) => !p.onCourt);
}

/**
 * Atualiza minutos jogados e fadiga após uma posse.
 */
export function updateStaminaAndMinutes(players, elapsedSec, paceMultiplier = 1) {
  for (const p of players) {
    if (p.onCourt) {
      p.secondsPlayed += elapsedSec;
      const athFactor = 1 - ((p.ratings.athleticism ?? 70) - 70) * 0.004;
      const drain = 0.175 * paceMultiplier * clamp(athFactor, 0.82, 1.18);
      p.stamina = clamp(p.stamina - drain, 35, 100);
    } else if (!p.fouledOut) {
      p.stamina = clamp(p.stamina + 0.52, 35, 100);
    }
  }
}

/**
 * Verifica se o jogador está em foul trouble para o período atual.
 */
function isInFoulTrouble(player, period) {
  if (player.fouledOut) return true;
  if (period === 1 && player.fouls >= 2) return true;
  if (period === 2 && player.fouls >= 3) return true;
  if (period === 3 && player.fouls >= 4) return true;
  if (period === 4 && player.fouls >= 5) return true;
  return false;
}

/**
 * Garante 5 jogadores válidos em quadra; em emergência (todos eliminados), mantém quem tem menos faltas.
 */
function ensureFiveOnCourt(players) {
  const onCourt = players.filter((p) => p.onCourt);
  if (onCourt.length === 5) return;

  // Desmarca excedentes se houver
  while (onCourt.length > 5) {
    const removed = onCourt.pop();
    removed.onCourt = false;
  }

  // Completa se faltar
  const candidates = players
    .filter((p) => !p.onCourt && !p.fouledOut)
    .sort((a, b) => b.stamina * 0.5 + b.overall - (a.stamina * 0.5 + a.overall));

  while (players.filter((p) => p.onCourt).length < 5 && candidates.length > 0) {
    candidates.shift().onCourt = true;
  }

  // Regra arcade de emergência: se não houver 5 elegíveis, retorna jogador com menos faltas
  if (players.filter((p) => p.onCourt).length < 5) {
    const emergency = players
      .filter((p) => !p.onCourt)
      .sort((a, b) => a.fouls - b.fouls || b.overall - a.overall);
    while (players.filter((p) => p.onCourt).length < 5 && emergency.length > 0) {
      const p = emergency.shift();
      p.fouledOut = false;
      p.onCourt = true;
    }
  }
}

/**
 * Realiza substituições automáticas baseadas em minutos-alvo, fadiga, foul trouble, garbage time e OT.
 */
export function runSubstitutions(players, { period, periodSecondsLeft, scoreDiff }) {
  const isOT = period > GAME_RULES.QUARTERS;
  const isGarbageTime = !isOT && period === 4 && periodSecondsLeft < 360 && Math.abs(scoreDiff) >= 18;
  const isCrunch = !isOT && period === 4 && periodSecondsLeft <= 300 && Math.abs(scoreDiff) <= 8;

  // Calcula pontuação de desejo de estar em quadra para cada jogador elegível
  const scored = players.map((p) => {
    if (p.fouledOut) return { p, score: -9999 };

    const minsPlayed = p.secondsPlayed / 60;
    const minDeficit = p.targetMinutes - minsPlayed;
    let score = p.overall * 1.1 + minDeficit * 1.8;

    if (p.stamina < 62) score -= (62 - p.stamina) * 1.6;
    if (isInFoulTrouble(p, period) && !isCrunch && !isOT) score -= 28;

    if (isGarbageTime) {
      score = p.depthIndex >= 5 ? 90 + (p.stamina * 0.2) : 20 + p.depthIndex;
    } else if (isCrunch || isOT) {
      score = p.depthIndex < 5 ? 120 + p.overall : p.overall * 0.7;
      if (p.stamina < 50) score -= 12;
    }

    return { p, score };
  });

  scored.sort((a, b) => b.score - a.score);

  for (let i = 0; i < scored.length; i++) {
    scored[i].p.onCourt = i < 5;
  }

  ensureFiveOnCourt(players);
}

export function handlePlayerFoul(players, fouledPlayer) {
  fouledPlayer.fouls += 1;
  const eligibleCount = players.filter((p) => !p.fouledOut && p.id !== fouledPlayer.id).length;

  if (fouledPlayer.fouls >= GAME_RULES.MAX_PLAYER_FOULS && eligibleCount >= 5) {
    fouledPlayer.fouledOut = true;
    fouledPlayer.onCourt = false;
    ensureFiveOnCourt(players);
    return true; // eliminado
  }
  return false;
}
