import { roundTo } from '../core/math.js';

export function createEmptySeasonStats() {
  return {
    regular: { players: {}, teams: {} },
    playoffs: { players: {}, teams: {} },
  };
}

function ensurePlayerSeasonRow(bucket, playerRow, teamId) {
  if (!bucket[playerRow.playerId]) {
    bucket[playerRow.playerId] = {
      playerId: playerRow.playerId,
      name: playerRow.name,
      position: playerRow.position,
      teamId,
      gp: 0,
      gs: 0,
      min: 0,
      pts: 0,
      fgm: 0,
      fga: 0,
      tpm: 0,
      tpa: 0,
      ftm: 0,
      fta: 0,
      oreb: 0,
      dreb: 0,
      reb: 0,
      ast: 0,
      stl: 0,
      blk: 0,
      to: 0,
      pf: 0,
      plusMinus: 0,
    };
  }
  return bucket[playerRow.playerId];
}

function ensureTeamSeasonRow(bucket, teamId) {
  if (!bucket[teamId]) {
    bucket[teamId] = {
      teamId,
      gp: 0,
      w: 0,
      l: 0,
      pf: 0,
      pa: 0,
      possessions: 0,
      reb: 0,
      ast: 0,
      to: 0,
      stl: 0,
      blk: 0,
    };
  }
  return bucket[teamId];
}

/**
 * Acumula estatísticas de uma partida finalizada de forma incremental (idempotência garantida pelo chamador).
 */
export function accumulateGameStats(league, game, engineResult) {
  if (!league.stats) league.stats = createEmptySeasonStats();
  const scope = game.phase === 'regular' ? 'regular' : 'playoffs';
  const target = league.stats[scope];

  const sides = [
    { side: 'home', teamId: game.homeTeamId, oppScore: engineResult.finalScore.away },
    { side: 'away', teamId: game.awayTeamId, oppScore: engineResult.finalScore.home },
  ];

  for (const { side, teamId, oppScore } of sides) {
    const tStats = engineResult.teamStats[side];
    const tRow = ensureTeamSeasonRow(target.teams, teamId);
    tRow.gp += 1;
    if (tStats.pts > oppScore) tRow.w += 1;
    else tRow.l += 1;
    tRow.pf += tStats.pts;
    tRow.pa += oppScore;
    tRow.possessions += tStats.possessions;
    tRow.reb += tStats.reb;
    tRow.ast += tStats.ast;
    tRow.to += tStats.to;
    tRow.stl += tStats.stl;
    tRow.blk += tStats.blk;

    const pRows = engineResult.boxScore[side];
    // Os 5 primeiros por minutos ou ordem inicial representam titulares aproximados
    const starterSet = new Set(
      pRows
        .slice()
        .sort((a, b) => b.overall - a.overall)
        .slice(0, 5)
        .map((r) => r.playerId)
    );

    for (const pr of pRows) {
      if (pr.dnp) continue;
      const acc = ensurePlayerSeasonRow(target.players, pr, teamId);
      acc.teamId = teamId;
      acc.gp += 1;
      if (starterSet.has(pr.playerId)) acc.gs += 1;
      acc.min += pr.min;
      acc.pts += pr.pts;
      acc.fgm += pr.fgm;
      acc.fga += pr.fga;
      acc.tpm += pr.tpm;
      acc.tpa += pr.tpa;
      acc.ftm += pr.ftm;
      acc.fta += pr.fta;
      acc.oreb += pr.oreb;
      acc.dreb += pr.dreb;
      acc.reb += pr.reb;
      acc.ast += pr.ast;
      acc.stl += pr.stl;
      acc.blk += pr.blk;
      acc.to += pr.to;
      acc.pf += pr.pf;
      acc.plusMinus += pr.plusMinus;
    }
  }
}

export function computeDerivedPlayerStats(row) {
  const gp = Math.max(1, row.gp);
  const fgPct = row.fga > 0 ? roundTo(row.fgm / row.fga, 3) : 0;
  const tpPct = row.tpa > 0 ? roundTo(row.tpm / row.tpa, 3) : 0;
  const ftPct = row.fta > 0 ? roundTo(row.ftm / row.fta, 3) : 0;
  const efgPct = row.fga > 0 ? roundTo((row.fgm + 0.5 * row.tpm) / row.fga, 3) : 0;
  const tsDenom = 2 * (row.fga + 0.44 * row.fta);
  const tsPct = tsDenom > 0 ? roundTo(row.pts / tsDenom, 3) : 0;

  return {
    ...row,
    mpg: roundTo(row.min / gp, 1),
    ppg: roundTo(row.pts / gp, 1),
    rpg: roundTo(row.reb / gp, 1),
    apg: roundTo(row.ast / gp, 1),
    spg: roundTo(row.stl / gp, 1),
    bpg: roundTo(row.blk / gp, 1),
    topg: roundTo(row.to / gp, 1),
    fgPct,
    tpPct,
    ftPct,
    efgPct,
    tsPct,
  };
}

export function getLeaders(
  league,
  { category = 'ppg', scope = 'regular', conference = 'All', position = 'All', teamId = 'All', page = 1, pageSize = 20 } = {}
) {
  const bucket = league.stats?.[scope]?.players || {};
  const teamsBucket = league.stats?.[scope]?.teams || {};
  const maxTeamGp = Math.max(1, ...Object.values(teamsBucket).map((t) => t.gp), 1);
  const progress = Math.min(1, maxTeamGp / 82);

  const minGp = maxTeamGp < 10 ? 1 : Math.floor(maxTeamGp * 0.7);
  const minFga = Math.max(5, Math.round(300 * progress));
  const minTpa = Math.max(3, Math.round(100 * progress));
  const minFta = Math.max(3, Math.round(100 * progress));

  const teamConfMap = Object.fromEntries(league.teams.map((t) => [t.id, t.conference]));

  let list = Object.values(bucket)
    .filter((r) => r.gp >= minGp)
    .filter((r) => conference === 'All' || teamConfMap[r.teamId] === conference)
    .filter((r) => position === 'All' || r.position === position)
    .filter((r) => teamId === 'All' || r.teamId === teamId)
    .map(computeDerivedPlayerStats);

  if (category === 'fgPct') list = list.filter((r) => r.fga >= minFga);
  if (category === 'tpPct') list = list.filter((r) => r.tpa >= minTpa);
  if (category === 'ftPct') list = list.filter((r) => r.fta >= minFta);
  if (category === 'tsPct') list = list.filter((r) => r.fga >= minFga);

  list.sort((a, b) => (b[category] ?? 0) - (a[category] ?? 0));

  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: list.slice(start, start + pageSize),
    total,
    page: safePage,
    totalPages,
    minGp,
  };
}
