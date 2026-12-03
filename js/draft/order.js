import { hashSeed } from '../core/rng.js';
import { resolvePickProtections } from './protections.js';

/**
 * Constrói a ordem completa de 60 escolhas (2 rodadas) a partir do resultado da loteria e classificação.
 */
export function buildFullDraftOrder(league, lotteryResults, seed = 'ORDER') {
  const year = (league.seasonYear || 2026) + 1;
  const allRows = [...(league.standings?.East || []), ...(league.standings?.West || [])];
  const lotteryIds = new Set(lotteryResults.map((l) => l.teamId));
  const championId = league.playoffs?.championId;

  const playoffRows = allRows
    .filter((r) => !lotteryIds.has(r.teamId))
    .slice()
    .sort((a, b) => {
      if (a.teamId === championId) return 1;
      if (b.teamId === championId) return -1;
      return a.pct - b.pct || a.diff - b.diff || hashSeed(`${seed}::${a.teamId}`) - hashSeed(`${seed}::${b.teamId}`);
    });

  const rawFirstRound = [
    ...lotteryResults.map((l, idx) => ({ pickNumber: idx + 1, round: 1, originalTeamId: l.teamId })),
    ...playoffRows.map((r, idx) => ({ pickNumber: 15 + idx, round: 1, originalTeamId: r.teamId })),
  ];

  const firstRound = resolvePickProtections(league, rawFirstRound);

  // 2ª rodada: ordem inversa geral da classificação (pior para melhor, campeão por último)
  const fullInverse = allRows
    .slice()
    .sort((a, b) => {
      if (a.teamId === championId) return 1;
      if (b.teamId === championId) return -1;
      return a.pct - b.pct || a.diff - b.diff || hashSeed(`${seed}::${a.teamId}`) - hashSeed(`${seed}::${b.teamId}`);
    });

  const picks = league.picks || [];
  const secondRound = fullInverse.map((r, idx) => {
    const pk = picks.find((p) => p.year === year && p.round === 2 && p.originalTeamId === r.teamId);
    return {
      pickNumber: 31 + idx,
      round: 2,
      originalTeamId: r.teamId,
      ownerTeamId: pk ? pk.ownerTeamId : r.teamId,
      pickId: pk ? pk.id : null,
      rolledOver: false,
    };
  });

  return [...firstRound, ...secondRound];
}
