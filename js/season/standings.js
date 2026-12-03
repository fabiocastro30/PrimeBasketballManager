import { hashSeed } from '../core/rng.js';

function createEmptyRow(team) {
  return {
    teamId: team.id,
    city: team.city,
    name: team.name,
    abbr: team.abbr,
    conference: team.conference,
    division: team.division,
    w: 0,
    l: 0,
    pct: 0,
    gb: 0,
    homeW: 0,
    homeL: 0,
    awayW: 0,
    awayL: 0,
    divW: 0,
    divL: 0,
    confW: 0,
    confL: 0,
    pf: 0,
    pa: 0,
    diff: 0,
    last10: [],
    streak: 0, // positivo = vitórias, negativo = derrotas
    seed: 0,
    statusBadge: '',
  };
}

/**
 * Calcula classificação completa das conferências Leste e Oeste a partir dos jogos finalizados.
 */
export function computeStandings(league, seed = 'STANDINGS') {
  const teamsById = Object.fromEntries(league.teams.map((t) => [t.id, t]));
  const rows = Object.fromEntries(league.teams.map((t) => [t.id, createEmptyRow(t)]));
  const h2h = {}; // "A|B" -> { wA, wB }

  const finished = (league.schedule || [])
    .filter((g) => g.phase === 'regular' && g.status === 'final' && g.result)
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  for (const g of finished) {
    const hTeam = teamsById[g.homeTeamId];
    const aTeam = teamsById[g.awayTeamId];
    const hRow = rows[g.homeTeamId];
    const aRow = rows[g.awayTeamId];
    if (!hRow || !aRow) continue;

    const hScore = g.result.homeScore;
    const aScore = g.result.awayScore;
    const homeWon = hScore > aScore;

    hRow.pf += hScore;
    hRow.pa += aScore;
    aRow.pf += aScore;
    aRow.pa += hScore;

    if (homeWon) {
      hRow.w += 1;
      hRow.homeW += 1;
      aRow.l += 1;
      aRow.awayL += 1;
      hRow.last10.push('W');
      aRow.last10.push('L');
      hRow.streak = hRow.streak > 0 ? hRow.streak + 1 : 1;
      aRow.streak = aRow.streak < 0 ? aRow.streak - 1 : -1;
    } else {
      aRow.w += 1;
      aRow.awayW += 1;
      hRow.l += 1;
      hRow.homeL += 1;
      aRow.last10.push('W');
      hRow.last10.push('L');
      aRow.streak = aRow.streak > 0 ? aRow.streak + 1 : 1;
      hRow.streak = hRow.streak < 0 ? hRow.streak - 1 : -1;
    }

    if (hRow.last10.length > 10) hRow.last10.shift();
    if (aRow.last10.length > 10) aRow.last10.shift();

    if (hTeam.conference === aTeam.conference) {
      if (homeWon) {
        hRow.confW += 1;
        aRow.confL += 1;
      } else {
        aRow.confW += 1;
        hRow.confL += 1;
      }
      if (hTeam.division === aTeam.division) {
        if (homeWon) {
          hRow.divW += 1;
          aRow.divL += 1;
        } else {
          aRow.divW += 1;
          hRow.divL += 1;
        }
      }
    }

    const pairKey = [g.homeTeamId, g.awayTeamId].sort().join('|');
    if (!h2h[pairKey]) h2h[pairKey] = {};
    const winnerId = homeWon ? g.homeTeamId : g.awayTeamId;
    h2h[pairKey][winnerId] = (h2h[pairKey][winnerId] || 0) + 1;
  }

  for (const r of Object.values(rows)) {
    const gp = r.w + r.l;
    r.pct = gp > 0 ? r.w / gp : 0;
    r.diff = gp > 0 ? (r.pf - r.pa) / gp : 0;
  }

  const sortConference = (conf) => {
    const list = Object.values(rows).filter((r) => r.conference === conf);
    list.sort((a, b) => {
      if (b.pct !== a.pct) return b.pct - a.pct;

      const pairKey = [a.teamId, b.teamId].sort().join('|');
      const rec = h2h[pairKey];
      if (rec) {
        const wA = rec[a.teamId] || 0;
        const wB = rec[b.teamId] || 0;
        if (wB !== wA) return wB - wA;
      }

      if (a.division === b.division) {
        const divPctA = a.divW + a.divL > 0 ? a.divW / (a.divW + a.divL) : 0;
        const divPctB = b.divW + b.divL > 0 ? b.divW / (b.divW + b.divL) : 0;
        if (divPctB !== divPctA) return divPctB - divPctA;
      }

      const confPctA = a.confW + a.confL > 0 ? a.confW / (a.confW + a.confL) : 0;
      const confPctB = b.confW + b.confL > 0 ? b.confW / (b.confW + b.confL) : 0;
      if (confPctB !== confPctA) return confPctB - confPctA;

      if (b.diff !== a.diff) return b.diff - a.diff;

      return hashSeed(`${seed}::${b.teamId}`) - hashSeed(`${seed}::${a.teamId}`);
    });

    const leader = list[0];
    const allRegularDone = finished.length >= 1230 || league.phase !== 'regular';

    list.forEach((row, idx) => {
      row.seed = idx + 1;
      if (leader) {
        row.gb = idx === 0 ? 0 : ((leader.w - row.w) + (row.l - leader.l)) / 2;
      }
      if (allRegularDone) {
        row.statusBadge = idx < 6 ? 'Playoffs' : idx < 10 ? 'Play-In' : 'Eliminado';
      } else {
        row.statusBadge = idx < 6 ? 'Top 6' : idx < 10 ? 'Zona Play-In' : '';
      }
    });

    return list;
  };

  return {
    East: sortConference('East'),
    West: sortConference('West'),
  };
}
