import { createRng } from '../core/rng.js';
import { diffDays } from './calendar.js';

function shuffle(arr, rng) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Gera exatamente 1.230 confrontos (82 por time, 41 casa / 41 fora).
 */
export function generateRegularMatchups(teams, seasonYear, seed) {
  const rng = createRng(`${seed}::matchups::${seasonYear}`);
  const matchups = [];

  // 1. Ida e volta contra todos os 29 adversários (58 jogos/time)
  for (let i = 0; i < teams.length; i++) {
    for (let j = i + 1; j < teams.length; j++) {
      matchups.push({ homeTeamId: teams[i].id, awayTeamId: teams[j].id });
      matchups.push({ homeTeamId: teams[j].id, awayTeamId: teams[i].id });
    }
  }

  // 2. Agrupa por conferência e divisão
  const byConf = { East: {}, West: {} };
  for (const t of teams) {
    if (!byConf[t.conference][t.division]) byConf[t.conference][t.division] = [];
    byConf[t.conference][t.division].push(t);
  }

  for (const conf of ['East', 'West']) {
    const divisions = Object.values(byConf[conf]).map((div) => shuffle(div, rng));

    // 2a. 2 extras (1H/1A) contra cada rival de divisão (8 jogos/time)
    for (const div of divisions) {
      for (let i = 0; i < div.length; i++) {
        for (let j = i + 1; j < div.length; j++) {
          matchups.push({ homeTeamId: div[i].id, awayTeamId: div[j].id });
          matchups.push({ homeTeamId: div[j].id, awayTeamId: div[i].id });
        }
      }
    }

    // 2b. Entre divisões da mesma conferência: 16 jogos/time (8H/8A)
    const pairs = [
      [divisions[0], divisions[1]],
      [divisions[1], divisions[2]],
      [divisions[2], divisions[0]],
    ];

    for (const [divA, divB] of pairs) {
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 5; j++) {
          const d = (j - i + 5) % 5;
          if (d <= 2) {
            matchups.push({ homeTeamId: divA[i].id, awayTeamId: divB[j].id });
            matchups.push({ homeTeamId: divB[j].id, awayTeamId: divA[i].id });
          } else if (d === 3) {
            matchups.push({ homeTeamId: divA[i].id, awayTeamId: divB[j].id });
          } else {
            matchups.push({ homeTeamId: divB[j].id, awayTeamId: divA[i].id });
          }
        }
      }
    }
  }

  return matchups;
}

/**
 * Distribui os confrontos nas datas jogáveis respeitando descanso e limites.
 */
export function generateRegularSchedule({ teams, calendar, seasonYear, seed }) {
  const baseMatchups = generateRegularMatchups(teams, seasonYear, seed);
  const dates = calendar.playableDates;
  const teamIds = teams.map((t) => t.id);

  for (let attempt = 0; attempt < 25; attempt++) {
    const rng = createRng(`${seed}::sched::${seasonYear}::${attempt}`);
    const pool = shuffle(baseMatchups, rng);

    const dayGames = dates.map(() => []);
    const teamDayIndices = Object.fromEntries(teamIds.map((id) => [id, []]));

    let unplaced = [];
    for (const m of pool) {
      let bestDay = -1;
      let bestScore = Infinity;

      for (let d = 0; d < dates.length; d++) {
        // Máximo 1 jogo por time/dia e alvo ~8 jogos/dia
        if (dayGames[d].length >= 11) continue;
        const hDays = teamDayIndices[m.homeTeamId];
        const aDays = teamDayIndices[m.awayTeamId];
        if (hDays.includes(d) || aDays.includes(d)) continue;

        // Não permitir 3 dias seguidos jogando
        if (wouldCauseTriple(hDays, d) || wouldCauseTriple(aDays, d)) continue;
        // Máximo 5 jogos em 7 dias
        if (countInWindow(hDays, d, 6) >= 4 || countInWindow(aDays, d, 6) >= 4) continue;

        const isB2B = (hDays.includes(d - 1) || hDays.includes(d + 1) ? 1 : 0) +
                      (aDays.includes(d - 1) || aDays.includes(d + 1) ? 1 : 0);
        const loadScore = dayGames[d].length * 2.5 + isB2B * 8 + rng.float(0, 1.5);
        if (loadScore < bestScore) {
          bestScore = loadScore;
          bestDay = d;
        }
      }

      if (bestDay !== -1) {
        dayGames[bestDay].push(m);
        teamDayIndices[m.homeTeamId].push(bestDay);
        teamDayIndices[m.awayTeamId].push(bestDay);
      } else {
        unplaced.push(m);
      }
    }

    // Passo de reparo relaxando limite de B2B se algum jogo sobrou
    for (const m of unplaced) {
      let placed = false;
      for (let d = 0; d < dates.length; d++) {
        if (dayGames[d].length >= 15) continue;
        const hDays = teamDayIndices[m.homeTeamId];
        const aDays = teamDayIndices[m.awayTeamId];
        if (hDays.includes(d) || aDays.includes(d)) continue;
        if (wouldCauseTriple(hDays, d) || wouldCauseTriple(aDays, d)) continue;
        dayGames[d].push(m);
        hDays.push(d);
        aDays.push(d);
        placed = true;
        break;
      }
      if (!placed) {
        unplaced = null;
        break;
      }
    }

    if (unplaced === null) continue;

    const schedule = [];
    let gid = 1;
    for (let d = 0; d < dates.length; d++) {
      for (const m of dayGames[d]) {
        schedule.push({
          id: `reg_${seasonYear}_${String(gid++).padStart(4, '0')}`,
          date: dates[d],
          phase: 'regular',
          round: null,
          seriesId: null,
          homeTeamId: m.homeTeamId,
          awayTeamId: m.awayTeamId,
          status: 'scheduled',
          result: null,
        });
      }
    }

    const check = validateSchedule(schedule, teams, calendar);
    if (check.valid) {
      return schedule;
    }
  }

  throw new Error('Falha ao gerar calendário válido após múltiplas tentativas.');
}

function wouldCauseTriple(days, d) {
  const has = (x) => days.includes(x);
  return (has(d - 2) && has(d - 1)) || (has(d - 1) && has(d + 1)) || (has(d + 1) && has(d + 2));
}

function countInWindow(days, d, span) {
  let count = 0;
  for (const x of days) {
    if (Math.abs(x - d) <= span) count++;
  }
  return count;
}

/**
 * Valida integridade do calendário regular: 82 jogos/time, 41H/41A, sem conflito diário.
 */
export function validateSchedule(schedule, teams, calendar) {
  const errors = [];
  if (schedule.length !== 1230) {
    errors.push(`Esperado 1230 jogos, obtido ${schedule.length}`);
  }

  const homeCount = Object.fromEntries(teams.map((t) => [t.id, 0]));
  const awayCount = Object.fromEntries(teams.map((t) => [t.id, 0]));
  const teamDates = Object.fromEntries(teams.map((t) => [t.id, new Set()]));

  for (const g of schedule) {
    if (g.date < calendar.startDate || g.date > calendar.endDate) {
      errors.push(`Jogo ${g.id} fora da janela: ${g.date}`);
    }
    if (g.date >= calendar.allStarBreak.start && g.date <= calendar.allStarBreak.end) {
      errors.push(`Jogo ${g.id} no All-Star Break: ${g.date}`);
    }
    if (teamDates[g.homeTeamId].has(g.date)) {
      errors.push(`${g.homeTeamId} com dois jogos em ${g.date}`);
    }
    if (teamDates[g.awayTeamId].has(g.date)) {
      errors.push(`${g.awayTeamId} com dois jogos em ${g.date}`);
    }
    teamDates[g.homeTeamId].add(g.date);
    teamDates[g.awayTeamId].add(g.date);
    homeCount[g.homeTeamId]++;
    awayCount[g.awayTeamId]++;
  }

  for (const t of teams) {
    if (homeCount[t.id] !== 41 || awayCount[t.id] !== 41) {
      errors.push(`${t.id}: ${homeCount[t.id]}H/${awayCount[t.id]}A (esperado 41/41)`);
    }
    const sortedDates = Array.from(teamDates[t.id]).sort();
    for (let i = 2; i < sortedDates.length; i++) {
      if (
        diffDays(sortedDates[i - 1], sortedDates[i]) === 1 &&
        diffDays(sortedDates[i - 2], sortedDates[i - 1]) === 1
      ) {
        errors.push(`${t.id} com 3 jogos seguidos em ${sortedDates[i]}`);
        break;
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
