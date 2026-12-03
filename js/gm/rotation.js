import { POSITIONS } from '../data/positions.js';

const DEFAULT_MINUTES_DIST = [34, 32, 30, 28, 26, 22, 20, 16, 12, 10, 10]; // soma = 240 se 11? Vamos normalizar exato

export function getPositionDistance(naturalPos, assignedPos) {
  const i1 = POSITIONS.indexOf(naturalPos);
  const i2 = POSITIONS.indexOf(assignedPos);
  if (i1 === -1 || i2 === -1) return 0;
  return Math.abs(i1 - i2);
}

/**
 * Normaliza um mapa de minutos para somar exatamente 240 entre os jogadores do elenco.
 */
export function normalizeMinutes(minutesMap, rosterIds) {
  const out = {};
  let sum = 0;
  for (const pid of rosterIds) {
    const val = Math.max(0, Math.min(40, Math.round(minutesMap[pid] ?? 0)));
    out[pid] = val;
    sum += val;
  }

  if (rosterIds.length === 0) return out;
  if (sum === 0) {
    const base = [34, 32, 30, 28, 26, 22, 18, 16, 14, 12, 8];
    rosterIds.forEach((pid, idx) => {
      out[pid] = base[idx] ?? 0;
    });
    sum = Object.values(out).reduce((a, b) => a + b, 0);
  }

  // Ajusta proporcionalmente para somar exatamente 240
  const scaled = {};
  let newSum = 0;
  for (const pid of rosterIds) {
    const v = Math.min(40, Math.round((out[pid] / sum) * 240));
    scaled[pid] = v;
    newSum += v;
  }

  let diff = 240 - newSum;
  let guard = 0;
  while (diff !== 0 && guard < 500) {
    for (const pid of rosterIds) {
      if (diff === 0) break;
      if (diff > 0 && scaled[pid] < 40) {
        scaled[pid] += 1;
        diff -= 1;
      } else if (diff < 0 && scaled[pid] > 0) {
        scaled[pid] -= 1;
        diff += 1;
      }
    }
    guard++;
  }

  return scaled;
}

/**
 * Constrói rotação automática válida (5 titulares por posição + 240 min).
 */
export function buildAutoRotation(team, playersMap) {
  const roster = (team.roster || [])
    .map((pid) => playersMap[pid])
    .filter(Boolean)
    .sort((a, b) => b.overall - a.overall);

  const used = new Set();
  const starters = {};

  for (const pos of POSITIONS) {
    const bestNatural = roster.find((p) => !used.has(p.id) && p.position === pos);
    const pick = bestNatural || roster.find((p) => !used.has(p.id));
    if (pick) {
      starters[pos] = pick.id;
      used.add(pick.id);
    }
  }

  const starterIds = Object.values(starters);
  const bench = roster.filter((p) => !used.has(p.id)).map((p) => p.id);

  const rawMinutes = {};
  const starterMins = [34, 32, 30, 28, 26];
  starterIds.forEach((pid, i) => {
    rawMinutes[pid] = starterMins[i] ?? 28;
  });

  const benchMins = [22, 20, 18, 16, 14];
  bench.forEach((pid, i) => {
    rawMinutes[pid] = benchMins[i] ?? 0;
  });

  const minutes = normalizeMinutes(rawMinutes, roster.map((p) => p.id));

  return {
    starters,
    minutes,
    benchOrder: bench,
    autoRotate: true,
  };
}

/**
 * Sincroniza rotação após troca, dispensa ou contratação.
 */
export function syncRotationAfterRosterChange(team, playersMap) {
  if (!team.rotation || team.rotation.autoRotate) {
    team.rotation = buildAutoRotation(team, playersMap);
    return team.rotation;
  }

  const validSet = new Set(team.roster || []);
  const rosterPlayers = (team.roster || []).map((pid) => playersMap[pid]).filter(Boolean);
  const starters = { ...(team.rotation.starters || {}) };
  const used = new Set();

  for (const pos of POSITIONS) {
    if (starters[pos] && validSet.has(starters[pos]) && !used.has(starters[pos])) {
      used.add(starters[pos]);
    } else {
      starters[pos] = null;
    }
  }

  for (const pos of POSITIONS) {
    if (!starters[pos]) {
      const candidate =
        rosterPlayers.find((p) => !used.has(p.id) && p.position === pos) ||
        rosterPlayers.find((p) => !used.has(p.id));
      if (candidate) {
        starters[pos] = candidate.id;
        used.add(candidate.id);
      }
    }
  }

  const cleanMins = {};
  for (const pid of team.roster || []) {
    cleanMins[pid] = team.rotation.minutes?.[pid] ?? (used.has(pid) ? 28 : 8);
  }
  const minutes = normalizeMinutes(cleanMins, team.roster || []);

  team.rotation = {
    starters,
    minutes,
    benchOrder: (team.roster || []).filter((pid) => !used.has(pid)),
    autoRotate: false,
  };
  return team.rotation;
}

export function validateTeamRotation(team, playersMap) {
  const errors = [];
  if (!team.roster || team.roster.length < 8) {
    errors.push('Elenco precisa de pelo menos 8 jogadores válidos.');
    return { valid: false, errors };
  }
  const rot = team.rotation;
  if (!rot) {
    errors.push('Rotação não configurada.');
    return { valid: false, errors };
  }

  const starterIds = Object.values(rot.starters || {}).filter((pid) => playersMap[pid] && team.roster.includes(pid));
  if (new Set(starterIds).size !== 5) {
    errors.push('É necessário definir 5 titulares válidos e distintos.');
  }

  const totalMin = Object.values(rot.minutes || {}).reduce((a, b) => a + (b || 0), 0);
  if (totalMin !== 240) {
    errors.push(`Total de minutos deve ser 240 (atual: ${totalMin}).`);
  }

  const activePlayers = Object.values(rot.minutes || {}).filter((m) => m > 0).length;
  if (activePlayers < 8) {
    errors.push(`Pelo menos 8 jogadores devem ter minutos > 0 (atual: ${activePlayers}).`);
  }

  return { valid: errors.length === 0, errors };
}
