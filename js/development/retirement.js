import { createRng } from '../core/rng.js';
import { syncRotationAfterRosterChange } from '../gm/rotation.js';
import { recalculateTeamFinance } from '../gm/salary.js';
import { logTransaction } from '../gm/transactions.js';

/**
 * Calcula probabilidade anual de aposentadoria (a partir dos 32 anos; forçada aos 42).
 */
export function computeRetirementProbability(player, mpg = 15) {
  const age = player.age ?? 25;
  if (age < 32) return 0;
  if (age >= 42) return 1;

  const base = (age - 31) * 0.055;
  const ovrPenalty = player.overall < 68 ? 0.14 : player.overall < 73 ? 0.05 : 0;
  const minPenalty = mpg < 8 ? 0.10 : 0;
  return Math.min(0.95, base + ovrPenalty + minPenalty);
}

/**
 * Executa aposentadorias da offseason, removendo contratos (sem dead money) e movendo para retiredPlayers.
 */
export function runLeagueRetirements(league, { seed = 'RET' } = {}) {
  const rng = createRng(`${seed}::retire::${league.seasonYear || 2026}`);
  const regStats = league.stats?.regular?.players || {};
  if (!Array.isArray(league.retiredPlayers)) league.retiredPlayers = [];

  const retiredThisYear = [];
  const toDelete = [];

  for (const player of Object.values(league.players || {})) {
    const st = regStats[player.id];
    const mpg = st && st.gp > 0 ? st.min / st.gp : 8;
    const prob = computeRetirementProbability(player, mpg);

    if (prob > 0 && rng.next() < prob) {
      toDelete.push(player.id);
      const summary = {
        playerId: player.id,
        name: player.name,
        position: player.position,
        age: player.age,
        lastTeamId: player.teamId || player.lastTeamId || null,
        retiredYear: league.seasonYear || 2026,
        peakOverall: player.career?.peakOverall || player.overall,
        career: player.career || {
          seasons: 1,
          teams: player.teamId ? [player.teamId] : [],
          gp: st?.gp || 0,
          pts: st?.pts || 0,
          reb: st?.reb || 0,
          ast: st?.ast || 0,
          stl: st?.stl || 0,
          blk: st?.blk || 0,
          championships: 0,
          awards: [],
          allNba: [],
          debutYear: (league.seasonYear || 2026) - Math.max(1, (player.age || 25) - 19),
        },
        hofYear: null,
      };
      summary.career.retiredYear = league.seasonYear || 2026;
      league.retiredPlayers.push(summary);
      retiredThisYear.push(summary);

      if (player.teamId) {
        logTransaction(league, {
          type: 'option',
          teamIds: [player.teamId],
          summary: `${player.name} (${player.age} anos) anunciou aposentadoria.`,
        });
      }
    }
  }

  const delSet = new Set(toDelete);
  for (const pid of toDelete) {
    delete league.players[pid];
  }

  if (league.freeAgency?.pool) {
    league.freeAgency.pool = league.freeAgency.pool.filter((id) => !delSet.has(id));
  }

  for (const team of league.teams) {
    const before = team.roster.length;
    team.roster = team.roster.filter((id) => !delSet.has(id));
    team.tradeBlock = (team.tradeBlock || []).filter((id) => !delSet.has(id));
    if (team.roster.length !== before) {
      recalculateTeamFinance(team, league.players);
      syncRotationAfterRosterChange(team, league.players);
    }
  }

  return retiredThisYear;
}
