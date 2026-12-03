import { computeDerivedPlayerStats } from './stats.js';

function getEligibilityMinGames(league) {
  const teamsBucket = league.stats?.regular?.teams || {};
  const maxGp = Math.max(1, ...Object.values(teamsBucket).map((t) => t.gp), 1);
  if (maxGp >= 80) return 65;
  if (maxGp < 10) return 1;
  return Math.floor(maxGp * 0.78);
}

function buildStandingMap(league) {
  const map = {};
  for (const conf of ['East', 'West']) {
    for (const row of league.standings?.[conf] || []) {
      map[row.teamId] = row;
    }
  }
  return map;
}

function scoreCandidates(league) {
  const minGp = getEligibilityMinGames(league);
  const standingMap = buildStandingMap(league);
  const regPlayers = league.stats?.regular?.players || {};
  const maxTeamWins = Math.max(1, ...Object.values(standingMap).map((s) => s.w), 1);

  return Object.values(regPlayers)
    .filter((r) => r.gp >= minGp)
    .map((r) => {
      const d = computeDerivedPlayerStats(r);
      const st = standingMap[r.teamId] || { w: 0, seed: 15, pa: 0, pf: 0 };
      const playerObj = league.players[r.playerId];
      const seedBonus = Math.max(0, 9 - st.seed);
      const winRatio = st.w / maxTeamWins;

      const mvpScore =
        0.9 * d.ppg +
        0.6 * d.apg +
        0.5 * d.rpg +
        0.4 * d.spg +
        0.4 * d.bpg +
        25 * d.tsPct +
        14 * winRatio +
        1.5 * seedBonus +
        0.05 * d.gp;

      const dpoyScore =
        3.5 * d.spg +
        3.2 * d.bpg +
        0.4 * d.rpg +
        0.08 * (playerObj?.ratings?.defense ?? 70) +
        8 * winRatio +
        0.05 * d.mpg;

      const sixthManScore =
        d.gs < d.gp * 0.5
          ? 1.0 * d.ppg + 0.6 * d.apg + 0.5 * d.rpg + 15 * d.tsPct + 6 * winRatio
          : -1;

      const isRookie = Boolean(playerObj?.isRookie) || (playerObj?.age ?? 25) <= 20;
      const royScore = isRookie
        ? 0.9 * d.ppg + 0.6 * d.apg + 0.5 * d.rpg + 12 * d.tsPct + 4 * winRatio
        : -1;

      const prevPpg = playerObj?.prevSeasonPpg ?? null;
      const mipScore =
        prevPpg !== null
          ? (d.ppg - prevPpg) * 2.2 + 0.3 * d.apg + 10 * d.tsPct
          : 0.4 * d.ppg + (playerObj?.age <= 24 ? 6 : 0) + 10 * d.tsPct;

      return {
        ...d,
        seed: st.seed,
        teamWins: st.w,
        mvpScore,
        dpoyScore,
        sixthManScore,
        royScore,
        mipScore,
      };
    });
}

function topN(list, key, n = 5) {
  return list
    .filter((x) => x[key] >= 0)
    .slice()
    .sort((a, b) => b[key] - a[key] || a.seed - b.seed)
    .slice(0, n)
    .map((x) => ({
      playerId: x.playerId,
      name: x.name,
      teamId: x.teamId,
      position: x.position,
      ppg: x.ppg,
      rpg: x.rpg,
      apg: x.apg,
      spg: x.spg,
      bpg: x.bpg,
      score: Number(x[key].toFixed(2)),
    }));
}

function buildAllTeamsSelection(candidates, scoreKey, teamCount) {
  const used = new Set();
  const teams = [];

  for (let t = 0; t < teamCount; t++) {
    const pickByPos = (allowedPos, count) => {
      const chosen = candidates
        .filter((c) => !used.has(c.playerId) && allowedPos.includes(c.position))
        .sort((a, b) => b[scoreKey] - a[scoreKey])
        .slice(0, count);
      for (const c of chosen) used.add(c.playerId);
      return chosen.map((c) => ({
        playerId: c.playerId,
        name: c.name,
        teamId: c.teamId,
        position: c.position,
        ppg: c.ppg,
        rpg: c.rpg,
        apg: c.apg,
      }));
    };

    const guards = pickByPos(['PG', 'SG'], 2);
    const forwards = pickByPos(['SF', 'PF'], 2);
    const centers = pickByPos(['C'], 1);
    teams.push([...guards, ...forwards, ...centers]);
  }

  return teams;
}

/**
 * Calcula a corrida atual de prêmios (Top 5 por categoria).
 */
export function computeAwardsRace(league) {
  const candidates = scoreCandidates(league);
  return {
    mvp: topN(candidates, 'mvpScore', 5),
    dpoy: topN(candidates, 'dpoyScore', 5),
    roy: topN(candidates, 'royScore', 5),
    sixthMan: topN(candidates, 'sixthManScore', 5),
    mip: topN(candidates, 'mipScore', 5),
  };
}

/**
 * Consolida os vencedores oficiais da temporada regular e times All-NBA / All-Defensive.
 */
export function finalizeSeasonAwards(league) {
  const candidates = scoreCandidates(league);
  const race = {
    mvp: topN(candidates, 'mvpScore', 5),
    dpoy: topN(candidates, 'dpoyScore', 5),
    roy: topN(candidates, 'royScore', 5),
    sixthMan: topN(candidates, 'sixthManScore', 5),
    mip: topN(candidates, 'mipScore', 5),
  };

  league.awards = {
    regularSeason: {
      mvp: race.mvp[0] || null,
      dpoy: race.dpoy[0] || null,
      roy: race.roy[0] || null,
      sixthMan: race.sixthMan[0] || null,
      mip: race.mip[0] || null,
      race,
    },
    allNba: buildAllTeamsSelection(candidates, 'mvpScore', 3),
    allDefensive: buildAllTeamsSelection(candidates, 'dpoyScore', 2),
    finalsMvp: league.awards?.finalsMvp || null,
  };

  return league.awards;
}
