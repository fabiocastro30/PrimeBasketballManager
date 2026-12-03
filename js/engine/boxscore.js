import { roundTo } from '../core/math.js';

function createEmptyPlayerStats(player) {
  return {
    playerId: player.id,
    name: player.name,
    position: player.position,
    overall: player.overall,
    secondsPlayed: 0,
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
    dnp: true,
  };
}

function createEmptyTeamExtras() {
  return {
    pointsInPaint: 0,
    fastBreakPoints: 0,
    pointsOffTurnovers: 0,
    benchPoints: 0,
    largestLead: 0,
    leadChanges: 0,
    ties: 0,
    possessions: 0,
  };
}

/**
 * Reconstrói o Box Score completo a partir do EventLog e dos elencos iniciais.
 * Garante consistência absoluta entre modo rápido e modo ao vivo.
 */
export function buildBoxScoreFromEvents({ homePlayers, awayPlayers, events, totalGameSeconds }) {
  const homeMap = Object.fromEntries(homePlayers.map((p) => [p.id, createEmptyPlayerStats(p)]));
  const awayMap = Object.fromEntries(awayPlayers.map((p) => [p.id, createEmptyPlayerStats(p)]));
  const starterIds = new Set([
    ...homePlayers.slice(0, 5).map((p) => p.id),
    ...awayPlayers.slice(0, 5).map((p) => p.id),
  ]);

  const homeExtras = createEmptyTeamExtras();
  const awayExtras = createEmptyTeamExtras();

  let homeScore = 0;
  let awayScore = 0;
  let prevLeader = null;
  let leadChanges = 0;
  let ties = 0;

  for (const ev of events) {
    const isHome = ev.team === 'home';
    const map = isHome ? homeMap : awayMap;
    const oppMap = isHome ? awayMap : homeMap;
    const extras = isHome ? homeExtras : awayExtras;

    if (ev.type === 'possession_start') {
      extras.possessions += 1;
      continue;
    }

    if (ev.type === 'turnover') {
      if (ev.playerId && map[ev.playerId]) map[ev.playerId].to += 1;
      if (ev.stealerId && oppMap[ev.stealerId]) oppMap[ev.stealerId].stl += 1;
      continue;
    }

    if (ev.type === 'foul') {
      if (ev.playerId && map[ev.playerId]) map[ev.playerId].pf += 1;
      continue;
    }

    if (ev.type === 'rebound') {
      if (ev.playerId && map[ev.playerId]) {
        if (ev.offensive) {
          map[ev.playerId].oreb += 1;
        } else {
          map[ev.playerId].dreb += 1;
        }
        map[ev.playerId].reb += 1;
      }
      continue;
    }

    if (ev.type === 'shot') {
      const shooter = map[ev.playerId];
      if (shooter) {
        shooter.fga += 1;
        if (ev.isThree) shooter.tpa += 1;
        if (ev.made) {
          shooter.fgm += 1;
          if (ev.isThree) shooter.tpm += 1;
          shooter.pts += ev.points;
        }
      }
      if (ev.blocked && ev.blockerId && oppMap[ev.blockerId]) {
        oppMap[ev.blockerId].blk += 1;
      }
      if (ev.made && ev.assisterId && map[ev.assisterId]) {
        map[ev.assisterId].ast += 1;
      }
      if (ev.made) {
        if (ev.inPaint) extras.pointsInPaint += ev.points;
        if (ev.fastBreak) extras.fastBreakPoints += ev.points;
        if (ev.offTurnover) extras.pointsOffTurnovers += ev.points;
        if (ev.playerId && !starterIds.has(ev.playerId)) extras.benchPoints += ev.points;
      }
    } else if (ev.type === 'free_throw') {
      const shooter = map[ev.playerId];
      if (shooter) {
        shooter.fta += 1;
        if (ev.made) {
          shooter.ftm += 1;
          shooter.pts += 1;
          if (!starterIds.has(ev.playerId)) extras.benchPoints += 1;
          if (ev.offTurnover) extras.pointsOffTurnovers += 1;
        }
      }
    }

    // Atualiza placar, plus/minus, maior vantagem, viradas e empates
    if (ev.pointsDelta) {
      if (isHome) homeScore += ev.pointsDelta;
      else awayScore += ev.pointsDelta;

      if (Array.isArray(ev.homeOnCourt)) {
        for (const pid of ev.homeOnCourt) {
          if (homeMap[pid]) homeMap[pid].plusMinus += isHome ? ev.pointsDelta : -ev.pointsDelta;
        }
      }
      if (Array.isArray(ev.awayOnCourt)) {
        for (const pid of ev.awayOnCourt) {
          if (awayMap[pid]) awayMap[pid].plusMinus += isHome ? -ev.pointsDelta : ev.pointsDelta;
        }
      }

      const diff = homeScore - awayScore;
      if (diff > homeExtras.largestLead) homeExtras.largestLead = diff;
      if (-diff > awayExtras.largestLead) awayExtras.largestLead = -diff;

      if (diff === 0) {
        ties += 1;
      } else {
        const leader = diff > 0 ? 'home' : 'away';
        if (prevLeader && prevLeader !== leader) {
          leadChanges += 1;
        }
        prevLeader = leader;
      }
    }
  }

  // Sincroniza minutos jogados do estado de rotação
  for (const p of homePlayers) {
    const row = homeMap[p.id];
    row.secondsPlayed = Math.round(p.secondsPlayed);
    row.min = roundTo(p.secondsPlayed / 60, 1);
    row.dnp = p.secondsPlayed === 0;
  }
  for (const p of awayPlayers) {
    const row = awayMap[p.id];
    row.secondsPlayed = Math.round(p.secondsPlayed);
    row.min = roundTo(p.secondsPlayed / 60, 1);
    row.dnp = p.secondsPlayed === 0;
  }

  homeExtras.leadChanges = leadChanges;
  awayExtras.leadChanges = leadChanges;
  homeExtras.ties = ties;
  awayExtras.ties = ties;

  const homeList = Object.values(homeMap);
  const awayList = Object.values(awayMap);

  return {
    boxScore: { home: homeList, away: awayList },
    teamStats: {
      home: aggregateTeamStats(homeList, homeExtras, awayScore, totalGameSeconds),
      away: aggregateTeamStats(awayList, awayExtras, homeScore, totalGameSeconds),
    },
  };
}

function aggregateTeamStats(playerRows, extras, oppPoints, totalGameSeconds) {
  const sum = (key) => playerRows.reduce((acc, r) => acc + r[key], 0);
  const pts = sum('pts');
  const fgm = sum('fgm');
  const fga = sum('fga');
  const tpm = sum('tpm');
  const tpa = sum('tpa');
  const ftm = sum('ftm');
  const fta = sum('fta');
  const oreb = sum('oreb');
  const dreb = sum('dreb');
  const reb = sum('reb');
  const ast = sum('ast');
  const stl = sum('stl');
  const blk = sum('blk');
  const to = sum('to');
  const pf = sum('pf');

  const fgPct = fga > 0 ? roundTo(fgm / fga, 3) : 0;
  const tpPct = tpa > 0 ? roundTo(tpm / tpa, 3) : 0;
  const ftPct = fta > 0 ? roundTo(ftm / fta, 3) : 0;
  const efgPct = fga > 0 ? roundTo((fgm + 0.5 * tpm) / fga, 3) : 0;
  const tsDenom = 2 * (fga + 0.44 * fta);
  const tsPct = tsDenom > 0 ? roundTo(pts / tsDenom, 3) : 0;

  const poss = Math.max(1, extras.possessions);
  const gameMins = Math.max(48, totalGameSeconds / 60);
  const pace = roundTo(poss * (48 / gameMins), 1);
  const ortg = roundTo((pts / poss) * 100, 1);
  const drtg = roundTo((oppPoints / poss) * 100, 1);

  return {
    pts,
    fgm,
    fga,
    fgPct,
    tpm,
    tpa,
    tpPct,
    ftm,
    fta,
    ftPct,
    efgPct,
    tsPct,
    oreb,
    dreb,
    reb,
    ast,
    stl,
    blk,
    to,
    pf,
    possessions: extras.possessions,
    pace,
    ortg,
    drtg,
    pointsInPaint: extras.pointsInPaint,
    fastBreakPoints: extras.fastBreakPoints,
    pointsOffTurnovers: extras.pointsOffTurnovers,
    benchPoints: extras.benchPoints,
    largestLead: extras.largestLead,
    leadChanges: extras.leadChanges,
    ties: extras.ties,
  };
}

export function computeLeaders(boxScore) {
  const all = [...boxScore.home, ...boxScore.away];
  const pickLeader = (stat) => {
    const sorted = all.slice().sort((a, b) => {
      if (b[stat] !== a[stat]) return b[stat] - a[stat];
      const effB = b.pts + b.reb + b.ast - (b.fga - b.fgm) - b.to;
      const effA = a.pts + a.reb + a.ast - (a.fga - a.fgm) - a.to;
      return effB - effA;
    });
    const top = sorted[0];
    return top ? { playerId: top.playerId, name: top.name, value: top[stat] } : null;
  };

  return {
    points: pickLeader('pts'),
    rebounds: pickLeader('reb'),
    assists: pickLeader('ast'),
  };
}
