const HOF_THRESHOLD = 28;

/**
 * Calcula score de carreira para elegibilidade ao Hall da Fama.
 */
export function computeHofScore(retired) {
  const c = retired.career || {};
  const ptsScore = (c.pts || 0) / 1000;
  const rebScore = (c.reb || 0) / 500;
  const astScore = (c.ast || 0) / 500;
  const awardsScore = (c.awards?.length || 0) * 2.5;
  const titlesScore = (c.championships || 0) * 3.0;
  const allNbaScore = (c.allNba?.length || 0) * 1.8;
  const longevity = (c.seasons || 0) * 0.4;
  const peak = Math.max(0, (c.peakPpg || 0) - 18) * 0.4;

  return Number(
    (ptsScore + rebScore + astScore + awardsScore + titlesScore + allNbaScore + longevity + peak).toFixed(2)
  );
}

/**
 * Induz de 0 a 3 jogadores aposentados há >= 3 anos que atinjam o corte.
 */
export function runHallOfFameInduction(league) {
  if (!Array.isArray(league.hof)) league.hof = [];
  const currentYear = league.seasonYear || 2026;
  const inductedIds = new Set(league.hof.map((h) => h.playerId));

  const eligible = (league.retiredPlayers || [])
    .filter((r) => !inductedIds.has(r.playerId) && currentYear - (r.retiredYear || currentYear) >= 3)
    .map((r) => ({ retired: r, score: computeHofScore(r) }))
    .filter((item) => item.score >= HOF_THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const newlyInducted = [];
  for (const { retired, score } of eligible) {
    retired.hofYear = currentYear;
    const entry = {
      playerId: retired.playerId,
      name: retired.name,
      position: retired.position,
      primaryTeamId: retired.lastTeamId,
      retiredYear: retired.retiredYear,
      hofYear: currentYear,
      score,
      career: retired.career,
    };
    league.hof.push(entry);
    newlyInducted.push(entry);
  }

  return newlyInducted;
}
