/**
 * Utilitários de data ISO (YYYY-MM-DD) em UTC para evitar problemas de fuso/horário de verão.
 */
export function parseIsoDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatIsoDate(dateObj) {
  const y = dateObj.getUTCFullYear();
  const m = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso, days) {
  const d = parseIsoDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return formatIsoDate(d);
}

export function diffDays(isoA, isoB) {
  const ms = parseIsoDate(isoB).getTime() - parseIsoDate(isoA).getTime();
  return Math.round(ms / 86400000);
}

/**
 * Gera o calendário da temporada regular (20/out a 12/abr) com All-Star Break em fevereiro.
 */
export function buildSeasonCalendar(seasonYear) {
  const startDate = `${seasonYear}-10-20`;
  const endDate = `${seasonYear + 1}-04-12`;
  const allStarStart = `${seasonYear + 1}-02-12`;
  const allStarEnd = `${seasonYear + 1}-02-18`;

  const allDates = [];
  const playableDates = [];

  let cursor = startDate;
  while (cursor <= endDate) {
    allDates.push(cursor);
    if (cursor < allStarStart || cursor > allStarEnd) {
      playableDates.push(cursor);
    }
    cursor = addDays(cursor, 1);
  }

  return {
    startDate,
    endDate,
    allStarBreak: { start: allStarStart, end: allStarEnd },
    dates: allDates,
    playableDates,
    currentDateIndex: 0,
    currentDate: playableDates[0],
  };
}

/**
 * Calcula ajuste de fadiga inicial com base nos dias de descanso desde o último jogo.
 * 0 dias (back-to-back) -> -8; 1 dia -> -3; 2+ dias -> 0.
 */
export function computeStartingFatigue(restDays) {
  if (restDays === 0) return -8;
  if (restDays === 1) return -3;
  return 0;
}

export function getTeamRestDays(schedule, teamId, targetDate) {
  let lastDate = null;
  for (let i = schedule.length - 1; i >= 0; i--) {
    const g = schedule[i];
    if (g.date >= targetDate) continue;
    if (g.homeTeamId === teamId || g.awayTeamId === teamId) {
      if (!lastDate || g.date > lastDate) {
        lastDate = g.date;
      }
    }
  }
  if (!lastDate) return 3;
  return Math.max(0, diffDays(lastDate, targetDate) - 1);
}
