import { ECONOMY } from '../config/constants.js';
import { createRng } from '../core/rng.js';
import { computeAskingPrice, replenishFreeAgencyPool, runAiFreeAgencyDay } from './freeagency.js';
import { buildGmProfiles } from './gmProfile.js';
import { syncRotationAfterRosterChange } from './rotation.js';
import { recalculateTeamFinance } from './salary.js';
import { ensureTeamPicks } from './trade.js';
import { logTransaction } from './transactions.js';

/**
 * Etapa de offseason da Fase 4:
 * 1. Limpa deadMoney do ano anterior e reseta exceções (MLE/BAE).
 * 2. Decrementa anos de contrato; processa Team Options e Player Options.
 * 3. Move contratos expirados para a Free Agency.
 * 4. Reabastece pool e preenche elencos da IA (12-15 jogadores).
 */
export function runGmOffseasonStep(league, { userTeamId = null, seed = 'OFFSEASON' } = {}) {
  const rng = createRng(`${seed}::offseason::${league.seasonYear || 2026}`);
  if (!league.freeAgency) league.freeAgency = { pool: [], day: 1, offers: [] };
  league.freeAgency.day = 1;

  for (const team of league.teams) {
    team.finance.deadMoney = 0;
    team.finance.mleUsed = false;
    team.finance.biAnnualUsed = false;
    team.tradeBlock = [];

    const keptRoster = [];
    for (const pid of team.roster) {
      const p = league.players[pid];
      if (!p || !p.contract) continue;

      p.age = (p.age || 25) + 1;
      p.contract.years -= 1;

      // Último ano era opção?
      if (p.contract.years === 1 && p.contract.option) {
        const optType = p.contract.option;
        p.contract.option = null;
        if (optType === 'team') {
          const market = computeAskingPrice(p, 1);
          if (p.contract.salary > market * 1.25 && team.id !== userTeamId) {
            // IA recusa team option cara
            p.contract.years = 0;
            logTransaction(league, {
              type: 'option',
              teamIds: [team.id],
              summary: `${team.abbr} recusou Team Option de ${p.name}.`,
            });
          }
        } else if (optType === 'player') {
          const market = computeAskingPrice(p, 1);
          if (market > p.contract.salary * 1.12 && rng.next() < 0.75) {
            // Jogador recusa player option para buscar mais no mercado
            p.contract.years = 0;
            logTransaction(league, {
              type: 'option',
              teamIds: [team.id],
              summary: `${p.name} recusou Player Option em ${team.abbr} e virou Agente Livre.`,
            });
          }
        }
      }

      if (p.contract.years <= 0) {
        p.lastTeamId = team.id;
        p.teamId = null;
        if (!league.freeAgency.pool.includes(pid)) {
          league.freeAgency.pool.push(pid);
        }
      } else {
        keptRoster.push(pid);
      }
    }

    team.roster = keptRoster;
    recalculateTeamFinance(team, league.players);
  }

  replenishFreeAgencyPool(league, seed, 50);

  // IA preenche elencos durante 5 dias simulados de FA
  for (let d = 0; d < 5; d++) {
    runAiFreeAgencyDay(league, { userTeamId, seed });
  }

  // Garante mínimo de 12 jogadores para todos os times (incluindo IA ou usuário se vazio)
  for (const team of league.teams) {
    while (team.roster.length < ECONOMY.MIN_ROSTER && league.freeAgency.pool.length > 0) {
      const pid = league.freeAgency.pool.pop();
      const p = league.players[pid];
      if (!p) continue;
      p.teamId = team.id;
      p.contract = { salary: ECONOMY.MIN_SALARY, years: 1, guaranteed: true, option: null };
      team.roster.push(pid);
    }
    recalculateTeamFinance(team, league.players);
    syncRotationAfterRosterChange(team, league.players);
  }

  ensureTeamPicks(league);
  league.gmProfiles = buildGmProfiles(league, seed);
}
