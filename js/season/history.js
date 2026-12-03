/**
 * Arquiva o resumo da temporada finalizada em league.history.
 */
export function archiveSeason(league) {
  if (!Array.isArray(league.history)) {
    league.history = [];
  }

  const already = league.history.some((h) => h.seasonYear === league.seasonYear);
  if (already) return;

  // Recordes da temporada regular
  let highScoreGame = null;
  for (const g of league.schedule || []) {
    if (g.status !== 'final' || !g.result) continue;
    const maxPts = Math.max(g.result.homeScore, g.result.awayScore);
    if (!highScoreGame || maxPts > highScoreGame.score) {
      highScoreGame = {
        gameId: g.id,
        homeTeamId: g.homeTeamId,
        awayTeamId: g.awayTeamId,
        homeScore: g.result.homeScore,
        awayScore: g.result.awayScore,
        score: maxPts,
      };
    }
  }

  const allStandings = [...(league.standings?.East || []), ...(league.standings?.West || [])];
  const bestRecord = allStandings.slice().sort((a, b) => b.w - a.w)[0] || null;

  league.history.push({
    seasonYear: league.seasonYear,
    championId: league.playoffs?.championId || null,
    runnerUpId: league.playoffs?.runnerUpId || null,
    finalsMvpId: league.playoffs?.finalsMvpId || null,
    awards: league.awards || null,
    standingsSnapshot: {
      East: (league.standings?.East || []).map((r) => ({ teamId: r.teamId, w: r.w, l: r.l, seed: r.seed })),
      West: (league.standings?.West || []).map((r) => ({ teamId: r.teamId, w: r.w, l: r.l, seed: r.seed })),
    },
    playoffResults: (league.playoffs?.bracket?.series || []).map((s) => ({
      id: s.id,
      round: s.round,
      topTeamId: s.topTeamId,
      bottomTeamId: s.bottomTeamId,
      topWins: s.topWins,
      bottomWins: s.bottomWins,
      winnerId: s.winnerId,
    })),
    records: {
      highScoreGame,
      bestRecord: bestRecord ? { teamId: bestRecord.teamId, w: bestRecord.w, l: bestRecord.l } : null,
    },
  });
}
