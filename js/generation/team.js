import { ECONOMY, LEAGUE_CONFIG } from '../config/constants.js';
import { clamp } from '../core/math.js';
import { POSITIONS } from '../data/positions.js';
import { generatePlayer } from './player.js';

/**
 * Calcula finanças do time a partir da soma dos contratos do elenco.
 */
export function computeTeamFinance(rosterIds, playersMap) {
  let payroll = 0;
  for (const pid of rosterIds) {
    const p = playersMap[pid];
    if (p) payroll += p.contract.salary;
  }
  return {
    payroll,
    capSpace: ECONOMY.SALARY_CAP - payroll,
  };
}

/**
 * Gera um time completo com 15 jogadores (3 por posição) e folha salarial calculada.
 */
export function generateTeam({
  catalogTeam,
  teamStrength,
  rng,
  usedNames,
  nextPlayerNumberRef,
}) {
  // 15 slots: 3 por posição.
  // Tier 0 = titular (0..4), Tier 1 = rotação principal (5..9), Tier 2 = fundo de banco (10..14)
  const slots = [];
  for (let tier = 0; tier < LEAGUE_CONFIG.PLAYERS_PER_POSITION; tier++) {
    for (const pos of POSITIONS) {
      slots.push({ pos, tier });
    }
  }

  // Sorteia qual posição tem a estrela principal do time para dar variedade
  const starPosIndex = rng.int(0, POSITIONS.length - 1);
  const coStarPosIndex = (starPosIndex + rng.int(1, 4)) % POSITIONS.length;

  const teamPlayers = [];
  for (let i = 0; i < slots.length; i++) {
    const { pos, tier } = slots[i];
    const posIndex = POSITIONS.indexOf(pos);

    let targetOvr;
    if (tier === 0) {
      // Titulares
      let starBoost = 0;
      if (posIndex === starPosIndex) {
        starBoost = rng.float(5.5, 11.8);
      } else if (posIndex === coStarPosIndex) {
        starBoost = rng.float(2.0, 5.5);
      } else {
        starBoost = rng.float(-2.5, 2.0);
      }
      targetOvr = teamStrength + 3 + starBoost;
    } else if (tier === 1) {
      // Reservas imediatos (6º-10º homem)
      targetOvr = teamStrength - rng.float(2.0, 6.5);
    } else {
      // Fundo de banco (11º-15º homem)
      targetOvr = teamStrength - rng.float(8.0, 14.0);
    }

    targetOvr = clamp(targetOvr, 58, 94);
    const pid = `p_${String(nextPlayerNumberRef.current++).padStart(4, '0')}`;
    const player = generatePlayer({
      id: pid,
      teamId: catalogTeam.id,
      position: pos,
      depth: i,
      targetOverall: targetOvr,
      rng,
      usedNames,
    });
    teamPlayers.push(player);
  }

  // Ordena por overall decrescente para atribuir depth 0..14 coerente
  teamPlayers.sort((a, b) => b.overall - a.overall);
  teamPlayers.forEach((p, idx) => {
    p.depth = idx;
  });

  const roster = teamPlayers.map((p) => p.id);
  const playersMap = {};
  for (const p of teamPlayers) {
    playersMap[p.id] = p;
  }

  const finance = computeTeamFinance(roster, playersMap);

  const team = {
    id: catalogTeam.id,
    city: catalogTeam.city,
    name: catalogTeam.name,
    abbr: catalogTeam.abbr,
    conference: catalogTeam.conference,
    division: catalogTeam.division,
    colors: { ...catalogTeam.colors },
    arena: catalogTeam.arena,
    market: catalogTeam.market,
    roster,
    finance,
  };

  return { team, players: playersMap };
}
