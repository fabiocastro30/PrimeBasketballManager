import { addDays } from './calendar.js';

/**
 * Inicializa o torneio Play-In (seeds 7–10 de cada conferência).
 */
export function initPlayIn(league, startDate) {
  const playin = {
    East: buildConfPlayIn('East', league.standings.East, startDate, league.seasonYear),
    West: buildConfPlayIn('West', league.standings.West, startDate, league.seasonYear),
    completed: false,
  };

  const games = [];
  for (const conf of ['East', 'West']) {
    games.push(playin[conf].gameA, playin[conf].gameB);
  }

  league.playoffs.playin = playin;
  league.schedule.push(...games);
  return playin;
}

function buildConfPlayIn(conf, standingRows, startDate, seasonYear) {
  const s7 = standingRows[6]?.teamId;
  const s8 = standingRows[7]?.teamId;
  const s9 = standingRows[8]?.teamId;
  const s10 = standingRows[9]?.teamId;

  const dateAB = addDays(startDate, 2);
  const dateC = addDays(startDate, 4);

  return {
    conference: conf,
    seed7: null,
    seed8: null,
    gameA: {
      id: `pi_${seasonYear}_${conf}_A`,
      date: dateAB,
      phase: 'playin',
      round: 'A',
      seriesId: `pi_${conf}`,
      homeTeamId: s7,
      awayTeamId: s8,
      status: 'scheduled',
      result: null,
    },
    gameB: {
      id: `pi_${seasonYear}_${conf}_B`,
      date: dateAB,
      phase: 'playin',
      round: 'B',
      seriesId: `pi_${conf}`,
      homeTeamId: s9,
      awayTeamId: s10,
      status: 'scheduled',
      result: null,
    },
    gameC: {
      id: `pi_${seasonYear}_${conf}_C`,
      date: dateC,
      phase: 'playin',
      round: 'C',
      seriesId: `pi_${conf}`,
      homeTeamId: null,
      awayTeamId: null,
      status: 'pending',
      result: null,
    },
  };
}

/**
 * Atualiza o estado do Play-In após um jogo finalizado e agenda o Jogo C quando A e B terminarem.
 */
export function advancePlayInAfterGame(league, game) {
  const playin = league.playoffs?.playin;
  if (!playin) return;

  const conf = game.id.includes('_East_') ? 'East' : 'West';
  const pi = playin[conf];
  if (!pi) return;

  const winnerId = game.result.homeScore > game.result.awayScore ? game.homeTeamId : game.awayTeamId;
  const loserId = winnerId === game.homeTeamId ? game.awayTeamId : game.homeTeamId;

  if (game.round === 'A') {
    pi.gameA.status = 'final';
    pi.gameA.result = game.result;
    pi.seed7 = winnerId;
    pi.gameC.homeTeamId = loserId;
  } else if (game.round === 'B') {
    pi.gameB.status = 'final';
    pi.gameB.result = game.result;
    pi.gameC.awayTeamId = winnerId;
  } else if (game.round === 'C') {
    pi.gameC.status = 'final';
    pi.gameC.result = game.result;
    pi.seed8 = winnerId;
  }

  if (pi.gameC.status === 'pending' && pi.gameC.homeTeamId && pi.gameC.awayTeamId) {
    pi.gameC.status = 'scheduled';
    league.schedule.push(pi.gameC);
  }

  if (playin.East.seed7 && playin.East.seed8 && playin.West.seed7 && playin.West.seed8) {
    playin.completed = true;
  }
}
