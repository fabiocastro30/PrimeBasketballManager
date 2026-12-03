import { addDays } from './calendar.js';

const HOME_PATTERN = [true, true, false, false, true, false, true]; // 2-2-1-1-1

function createSeries({ id, conference, round, topTeamId, bottomTeamId, topSeed, bottomSeed, startDate, seasonYear }) {
  const firstGameDate = startDate;
  const firstGame = {
    id: `po_${seasonYear}_${id}_g1`,
    date: firstGameDate,
    phase: round === 4 ? 'finals' : 'playoffs',
    round,
    seriesId: id,
    homeTeamId: topTeamId,
    awayTeamId: bottomTeamId,
    status: 'scheduled',
    result: null,
  };

  return {
    id,
    conference,
    round,
    topTeamId,
    bottomTeamId,
    topSeed,
    bottomSeed,
    topWins: 0,
    bottomWins: 0,
    winnerId: null,
    loserId: null,
    games: [firstGame],
  };
}

/**
 * Inicializa o bracket de Playoffs (16 times, melhor de 7, sem reseed).
 */
export function initPlayoffsBracket(league, startDate) {
  const eastRows = league.standings.East;
  const westRows = league.standings.West;
  const pi = league.playoffs.playin;

  const getConfSeeds = (rows, confPi) => {
    const top6 = rows.slice(0, 6).map((r) => r.teamId);
    const s7 = confPi?.seed7 || rows[6].teamId;
    const s8 = confPi?.seed8 || rows[7].teamId;
    return [top6[0], top6[1], top6[2], top6[3], top6[4], top6[5], s7, s8];
  };

  const eastSeeds = getConfSeeds(eastRows, pi?.East);
  const westSeeds = getConfSeeds(westRows, pi?.West);

  const r1Pairs = [
    [0, 7, 1, 8],
    [3, 4, 4, 5],
    [2, 5, 3, 6],
    [1, 6, 2, 7],
  ];

  const round1 = [];
  r1Pairs.forEach(([iTop, iBot, sTop, sBot], idx) => {
    round1.push(
      createSeries({
        id: `E_R1_${idx + 1}`,
        conference: 'East',
        round: 1,
        topTeamId: eastSeeds[iTop],
        bottomTeamId: eastSeeds[iBot],
        topSeed: sTop,
        bottomSeed: sBot,
        startDate: addDays(startDate, idx % 2 === 0 ? 1 : 2),
        seasonYear: league.seasonYear,
      })
    );
    round1.push(
      createSeries({
        id: `W_R1_${idx + 1}`,
        conference: 'West',
        round: 1,
        topTeamId: westSeeds[iTop],
        bottomTeamId: westSeeds[iBot],
        topSeed: sTop,
        bottomSeed: sBot,
        startDate: addDays(startDate, idx % 2 === 0 ? 2 : 1),
        seasonYear: league.seasonYear,
      })
    );
  });

  const bracket = {
    currentRound: 1,
    series: round1,
    finalsGames: [],
  };

  league.playoffs.bracket = bracket;
  for (const s of round1) {
    league.schedule.push(s.games[0]);
  }
  return bracket;
}

function getStandingRow(league, teamId) {
  for (const conf of ['East', 'West']) {
    const found = league.standings?.[conf]?.find((r) => r.teamId === teamId);
    if (found) return found;
  }
  return null;
}

/**
 * Atualiza série após jogo finalizado; agenda próximo jogo da série (2-2-1-1-1) ou próxima rodada.
 */
export function advancePlayoffsAfterGame(league, game) {
  const bracket = league.playoffs?.bracket;
  if (!bracket) return;

  const series = bracket.series.find((s) => s.id === game.seriesId);
  if (!series || series.winnerId) return;

  const winnerId = game.result.homeScore > game.result.awayScore ? game.homeTeamId : game.awayTeamId;
  if (winnerId === series.topTeamId) series.topWins += 1;
  else series.bottomWins += 1;

  if (series.round === 4 && game.result.boxScore) {
    bracket.finalsGames.push({
      winnerId,
      boxScore: game.result.boxScore,
      homeTeamId: game.homeTeamId,
      awayTeamId: game.awayTeamId,
    });
  }

  if (series.topWins >= 4 || series.bottomWins >= 4) {
    series.winnerId = series.topWins >= 4 ? series.topTeamId : series.bottomTeamId;
    series.loserId = series.winnerId === series.topTeamId ? series.bottomTeamId : series.topTeamId;

    if (series.round === 4) {
      league.playoffs.championId = series.winnerId;
      league.playoffs.runnerUpId = series.loserId;
      league.playoffs.finalsMvpId = computeFinalsMvp(bracket.finalsGames, series.winnerId, league);
      return;
    }

    maybeAdvanceRound(league, series.round, game.date);
    return;
  }

  // Agenda próximo jogo da série (formato 2-2-1-1-1)
  const nextGameNum = series.games.length + 1;
  const topIsHome = HOME_PATTERN[nextGameNum - 1];
  const nextDate = addDays(game.date, 2);

  const nextGame = {
    id: `po_${league.seasonYear}_${series.id}_g${nextGameNum}`,
    date: nextDate,
    phase: series.round === 4 ? 'finals' : 'playoffs',
    round: series.round,
    seriesId: series.id,
    homeTeamId: topIsHome ? series.topTeamId : series.bottomTeamId,
    awayTeamId: topIsHome ? series.bottomTeamId : series.topTeamId,
    status: 'scheduled',
    result: null,
  };

  series.games.push(nextGame);
  league.schedule.push(nextGame);
}

function maybeAdvanceRound(league, finishedRound, lastDate) {
  const bracket = league.playoffs.bracket;
  const roundSeries = bracket.series.filter((s) => s.round === finishedRound);
  if (roundSeries.some((s) => !s.winnerId)) return;

  const nextRound = finishedRound + 1;
  bracket.currentRound = nextRound;
  const nextStart = addDays(lastDate, 3);
  const newSeries = [];

  if (nextRound === 2 || nextRound === 3) {
    for (const conf of ['East', 'West']) {
      const prefix = conf === 'East' ? 'E' : 'W';
      const confSeries = roundSeries.filter((s) => s.conference === conf);
      for (let i = 0; i < confSeries.length; i += 2) {
        const sA = confSeries[i];
        const sB = confSeries[i + 1];
        const seedA = getStandingRow(league, sA.winnerId)?.seed ?? 8;
        const seedB = getStandingRow(league, sB.winnerId)?.seed ?? 8;
        const aIsTop = seedA <= seedB;
        newSeries.push(
          createSeries({
            id: `${prefix}_R${nextRound}_${i / 2 + 1}`,
            conference: conf,
            round: nextRound,
            topTeamId: aIsTop ? sA.winnerId : sB.winnerId,
            bottomTeamId: aIsTop ? sB.winnerId : sA.winnerId,
            topSeed: aIsTop ? seedA : seedB,
            bottomSeed: aIsTop ? seedB : seedA,
            startDate: addDays(nextStart, i / 2),
            seasonYear: league.seasonYear,
          })
        );
      }
    }
  } else if (nextRound === 4) {
    const eastChamp = roundSeries.find((s) => s.conference === 'East');
    const westChamp = roundSeries.find((s) => s.conference === 'West');
    const eRow = getStandingRow(league, eastChamp.winnerId);
    const wRow = getStandingRow(league, westChamp.winnerId);
    const eastBetter = (eRow?.pct ?? 0) >= (wRow?.pct ?? 0);

    newSeries.push(
      createSeries({
        id: 'FINALS',
        conference: 'NBA',
        round: 4,
        topTeamId: eastBetter ? eastChamp.winnerId : westChamp.winnerId,
        bottomTeamId: eastBetter ? westChamp.winnerId : eastChamp.winnerId,
        topSeed: eastBetter ? eRow?.seed ?? 1 : wRow?.seed ?? 1,
        bottomSeed: eastBetter ? wRow?.seed ?? 1 : eRow?.seed ?? 1,
        startDate: nextStart,
        seasonYear: league.seasonYear,
      })
    );
  }

  for (const s of newSeries) {
    bracket.series.push(s);
    league.schedule.push(s.games[0]);
  }
}

function computeFinalsMvp(finalsGames, championId, league) {
  const scores = {};
  for (const g of finalsGames) {
    const champSide = g.homeTeamId === championId ? 'home' : 'away';
    for (const p of g.boxScore[champSide] || []) {
      if (!scores[p.playerId]) {
        scores[p.playerId] = { playerId: p.playerId, name: p.name, total: 0, pts: 0, reb: 0, ast: 0, gp: 0 };
      }
      scores[p.playerId].total += p.pts + p.reb * 0.7 + p.ast * 0.8 + p.stl * 1.2 + p.blk * 1.2 - p.to * 0.6;
      scores[p.playerId].pts += p.pts;
      scores[p.playerId].reb += p.reb;
      scores[p.playerId].ast += p.ast;
      scores[p.playerId].gp += 1;
    }
  }

  const best = Object.values(scores).sort((a, b) => b.total - a.total)[0];
  if (!best) return null;

  const gp = Math.max(1, best.gp);
  league.awards.finalsMvp = {
    playerId: best.playerId,
    name: best.name,
    teamId: championId,
    ppg: Number((best.pts / gp).toFixed(1)),
    rpg: Number((best.reb / gp).toFixed(1)),
    apg: Number((best.ast / gp).toFixed(1)),
  };
  return best.playerId;
}
