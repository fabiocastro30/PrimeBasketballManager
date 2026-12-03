/**
 * Atualiza estatísticas de carreira, prêmios e títulos de todos os jogadores ao fim da temporada.
 */
export function updatePlayerCareers(league) {
  const year = league.seasonYear || 2026;
  const regPlayers = league.stats?.regular?.players || {};
  const champId = league.playoffs?.championId;
  const regAwards = league.awards?.regularSeason || {};
  const allNba = league.awards?.allNba || [];
  const fmvpId = league.awards?.finalsMvp?.playerId;

  const awardMap = {};
  const addAward = (pid, label) => {
    if (!pid) return;
    if (!awardMap[pid]) awardMap[pid] = [];
    awardMap[pid].push(label);
  };

  addAward(regAwards.mvp?.playerId, `MVP ${year}`);
  addAward(regAwards.dpoy?.playerId, `DPOY ${year}`);
  addAward(regAwards.roy?.playerId, `ROY ${year}`);
  addAward(regAwards.sixthMan?.playerId, `6º Homem ${year}`);
  addAward(regAwards.mip?.playerId, `MIP ${year}`);
  addAward(fmvpId, `Finals MVP ${year}`);

  const allNbaMap = {};
  allNba.forEach((teamList, idx) => {
    for (const p of teamList) {
      allNbaMap[p.playerId] = `${idx + 1}º Time All-NBA (${year})`;
    }
  });

  for (const player of Object.values(league.players || {})) {
    if (!player.career) {
      player.career = {
        seasons: 0,
        teams: [],
        gp: 0,
        pts: 0,
        reb: 0,
        ast: 0,
        stl: 0,
        blk: 0,
        championships: 0,
        awards: [],
        allNba: [],
        peakOverall: player.overall,
        peakPpg: 0,
        debutYear: player.draftYear || year,
        retiredYear: null,
        hofYear: null,
        seasonLogs: [],
      };
    }

    const c = player.career;
    const st = regPlayers[player.id];
    c.seasons += 1;
    if (player.teamId && !c.teams.includes(player.teamId)) {
      c.teams.push(player.teamId);
    }
    if (player.overall > c.peakOverall) c.peakOverall = player.overall;

    if (st && st.gp > 0) {
      c.gp += st.gp;
      c.pts += st.pts;
      c.reb += st.reb;
      c.ast += st.ast;
      c.stl += st.stl;
      c.blk += st.blk;
      const ppg = Number((st.pts / st.gp).toFixed(1));
      if (ppg > c.peakPpg) c.peakPpg = ppg;

      c.seasonLogs.push({
        year,
        teamId: st.teamId,
        gp: st.gp,
        ppg,
        rpg: Number((st.reb / st.gp).toFixed(1)),
        apg: Number((st.ast / st.gp).toFixed(1)),
      });
      if (c.seasonLogs.length > 25) c.seasonLogs.shift();
    }

    if (champId && player.teamId === champId) {
      c.championships += 1;
    }
    if (awardMap[player.id]) {
      c.awards.push(...awardMap[player.id]);
    }
    if (allNbaMap[player.id]) {
      c.allNba.push(allNbaMap[player.id]);
    }
  }
}
