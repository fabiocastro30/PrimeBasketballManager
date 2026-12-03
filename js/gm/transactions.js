/**
 * Registra transações e notícias da liga com limite de 200 itens por temporada.
 */
export function logTransaction(league, { type, teamIds = [], summary, details = {} }) {
  if (!Array.isArray(league.transactions)) {
    league.transactions = [];
  }

  const entry = {
    id: `tx_${league.seasonYear || 2026}_${league.transactions.length + 1}`,
    date: league.calendar?.currentDate || `${league.seasonYear || 2026}-10-20`,
    seasonYear: league.seasonYear || 2026,
    type, // trade | sign | waive | option | cpu_move
    teamIds,
    summary,
    details,
  };

  league.transactions.unshift(entry);
  if (league.transactions.length > 200) {
    league.transactions.length = 200;
  }
  return entry;
}
