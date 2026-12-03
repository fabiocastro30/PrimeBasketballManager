export function createEmptyRecords() {
  return {
    game: { pts: [], reb: [], ast: [], stl: [], blk: [], tpm: [] },
    season: { pts: [], ppg: [], rpg: [], apg: [], tpm: [] },
    career: { pts: [], reb: [], ast: [], gp: [], championships: [] },
    team: { wins: [] },
  };
}

function insertTop10(list, entry, key = 'value') {
  const existingIdx = list.findIndex((item) => item.uniqueKey && item.uniqueKey === entry.uniqueKey);
  if (existingIdx !== -1) {
    if (entry[key] > list[existingIdx][key]) {
      list[existingIdx] = entry;
    }
  } else {
    list.push(entry);
  }
  list.sort((a, b) => b[key] - a[key] || (a.year ?? 0) - (b.year ?? 0));
  if (list.length > 10) list.length = 10;
}

/**
 * Atualiza recordes de jogo único após uma partida finalizada.
 */
export function updateGameRecords(league, game, engineResult) {
  if (!league.records) league.records = createEmptyRecords();
  const year = league.seasonYear || 2026;

  for (const side of ['home', 'away']) {
    const teamId = side === 'home' ? game.homeTeamId : game.awayTeamId;
    for (const p of engineResult.boxScore?.[side] || []) {
      if (p.dnp) continue;
      for (const stat of ['pts', 'reb', 'ast', 'stl', 'blk', 'tpm']) {
        const val = p[stat] || 0;
        const minThreshold = stat === 'pts' ? 35 : stat === 'reb' ? 14 : stat === 'ast' ? 12 : stat === 'tpm' ? 7 : 5;
        if (val < minThreshold) continue;
        insertTop10(league.records.game[stat], {
          uniqueKey: `${game.id}_${p.playerId}_${stat}`,
          playerId: p.playerId,
          name: p.name,
          teamId,
          year,
          value: val,
        });
      }
    }
  }
}

/**
 * Atualiza recordes de temporada, carreira e time ao fim da temporada.
 */
export function updateSeasonAndCareerRecords(league) {
  if (!league.records) league.records = createEmptyRecords();
  const year = league.seasonYear || 2026;
  const regPlayers = league.stats?.regular?.players || {};

  for (const r of Object.values(regPlayers)) {
    if (r.gp < 20) continue;
    insertTop10(league.records.season.pts, {
      uniqueKey: `${year}_${r.playerId}_pts`,
      playerId: r.playerId,
      name: r.name,
      teamId: r.teamId,
      year,
      value: r.pts,
    });
    insertTop10(league.records.season.tpm, {
      uniqueKey: `${year}_${r.playerId}_tpm`,
      playerId: r.playerId,
      name: r.name,
      teamId: r.teamId,
      year,
      value: r.tpm,
    });
    if (r.gp >= 50) {
      insertTop10(league.records.season.ppg, {
        uniqueKey: `${year}_${r.playerId}_ppg`,
        playerId: r.playerId,
        name: r.name,
        teamId: r.teamId,
        year,
        value: Number((r.pts / r.gp).toFixed(1)),
      });
      insertTop10(league.records.season.rpg, {
        uniqueKey: `${year}_${r.playerId}_rpg`,
        playerId: r.playerId,
        name: r.name,
        teamId: r.teamId,
        year,
        value: Number((r.reb / r.gp).toFixed(1)),
      });
      insertTop10(league.records.season.apg, {
        uniqueKey: `${year}_${r.playerId}_apg`,
        playerId: r.playerId,
        name: r.name,
        teamId: r.teamId,
        year,
        value: Number((r.ast / r.gp).toFixed(1)),
      });
    }
  }

  for (const p of Object.values(league.players || {})) {
    const c = p.career;
    if (!c) continue;
    for (const stat of ['pts', 'reb', 'ast', 'gp', 'championships']) {
      insertTop10(league.records.career[stat], {
        uniqueKey: `car_${p.id}_${stat}`,
        playerId: p.id,
        name: p.name,
        teamId: p.teamId || c.teams[c.teams.length - 1] || '—',
        year,
        value: c[stat] || 0,
      });
    }
  }

  for (const conf of ['East', 'West']) {
    for (const row of league.standings?.[conf] || []) {
      insertTop10(league.records.team.wins, {
        uniqueKey: `team_${year}_${row.teamId}`,
        name: `${row.city} ${row.name}`,
        teamId: row.teamId,
        year,
        value: row.w,
      });
    }
  }
}
