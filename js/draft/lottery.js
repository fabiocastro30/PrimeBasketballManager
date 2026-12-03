import { createRng, hashSeed } from '../core/rng.js';

export const LOTTERY_ODDS = [
  14.0, 14.0, 14.0, 12.5, 10.5, 9.0, 7.5, 6.0, 4.5, 3.0, 2.0, 1.5, 1.0, 0.5,
];

/**
 * Seleciona os 14 times que ficaram fora dos playoffs em ordem inversa de campanha.
 */
export function getLotteryTeams(league, seed = 'LOTTERY') {
  const allRows = [...(league.standings?.East || []), ...(league.standings?.West || [])];
  const poSeries = league.playoffs?.bracket?.series || [];
  const r1Teams = new Set();
  for (const s of poSeries) {
    if (s.round === 1) {
      r1Teams.add(s.topTeamId);
      r1Teams.add(s.bottomTeamId);
    }
  }

  let nonPlayoff;
  if (r1Teams.size === 16) {
    nonPlayoff = allRows.filter((r) => !r1Teams.has(r.teamId));
  } else {
    // Fallback se chamado sem bracket completo
    nonPlayoff = allRows.filter((r) => r.seed > 8);
  }

  return nonPlayoff
    .slice()
    .sort((a, b) => a.pct - b.pct || a.diff - b.diff || hashSeed(`${seed}::${a.teamId}`) - hashSeed(`${seed}::${b.teamId}`))
    .slice(0, 14);
}

/**
 * Executa a loteria estilo NBA (sorteio das 4 primeiras escolhas sem reposição; 5-14 por campanha inversa).
 */
export function runDraftLottery(league, seed = 'LOTTERY') {
  const candidates = getLotteryTeams(league, seed);
  const rng = createRng(`${seed}::lottery::${league.seasonYear || 2026}`);

  const pool = candidates.map((row, idx) => ({
    teamId: row.teamId,
    record: `${row.w}-${row.l}`,
    preLotteryRank: idx + 1,
    odds: LOTTERY_ODDS[idx] ?? 0.5,
  }));

  const top4 = [];
  const remaining = pool.slice();

  for (let pick = 1; pick <= 4 && remaining.length > 0; pick++) {
    const totalWeight = remaining.reduce((s, t) => s + t.odds, 0);
    let roll = rng.float(0, totalWeight);
    let chosenIdx = remaining.length - 1;
    for (let i = 0; i < remaining.length; i++) {
      roll -= remaining[i].odds;
      if (roll <= 0) {
        chosenIdx = i;
        break;
      }
    }
    const [winner] = remaining.splice(chosenIdx, 1);
    top4.push({ ...winner, pick });
  }

  const rest = remaining.map((t, idx) => ({ ...t, pick: 5 + idx }));
  return [...top4, ...rest];
}
