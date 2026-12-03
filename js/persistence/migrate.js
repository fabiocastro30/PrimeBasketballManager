import { SCHEMA_VERSION } from '../config/constants.js';
import { validateLeague } from '../generation/league.js';

/**
 * Migra um save de versões anteriores até o SCHEMA_VERSION atual.
 * Em v1, garante campos padrão sem alterar dados existentes.
 */
export function migrateSave(rawSave) {
  if (!rawSave || typeof rawSave !== 'object') {
    throw new Error('Arquivo de save inválido: objeto JSON esperado.');
  }

  const save = structuredClone(rawSave);
  if (!save.meta || typeof save.meta !== 'object') {
    throw new Error('Save inválido: metadados ausentes.');
  }

  const version = Number(save.meta.schemaVersion);
  if (!Number.isInteger(version) || version < 1) {
    throw new Error('Save inválido: versão de schema desconhecida.');
  }
  if (version > SCHEMA_VERSION) {
    throw new Error(`Save criado em versão mais recente (v${version}). Atualize o jogo.`);
  }

  // Migração v1/v2 -> v3 (estrutura de temporada, calendário, classificação, stats, playoffs, prêmios)
  if (version < 3 && save.league) {
    save.league.seasonYear = save.league.seasonYear ?? save.league.season ?? 2026;
    save.league.season = save.league.seasonYear;
    if (!save.league.calendar) save.league.calendar = null;
    if (!Array.isArray(save.league.schedule)) save.league.schedule = [];
    if (!save.league.standings) save.league.standings = { East: [], West: [] };
    if (!save.league.stats) {
      save.league.stats = {
        regular: { players: {}, teams: {} },
        playoffs: { players: {}, teams: {} },
      };
    }
    if (!save.league.playoffs) {
      save.league.playoffs = {
        playin: null,
        bracket: null,
        championId: null,
        runnerUpId: null,
        finalsMvpId: null,
      };
    }
    if (!save.league.awards) {
      save.league.awards = { regularSeason: null, allNba: null, allDefensive: null, finalsMvp: null };
    }
  }

  // Migração v3 -> v4 (cap, opções, picks, táticas, rotação, free agency, transações, perfis GM)
  if (version < 4 && save.league) {
    save.league.cap = save.league.cap || { salaryCap: 140_000, taxLine: 170_000, floor: 126_000 };
    save.league.freeAgency = save.league.freeAgency || { pool: [], day: 1, offers: [] };
    save.league.transactions = Array.isArray(save.league.transactions) ? save.league.transactions : [];
    save.league.picks = Array.isArray(save.league.picks) ? save.league.picks : [];
    save.league.gmProfiles = save.league.gmProfiles || {};
    for (const t of save.league.teams || []) {
      t.tradeBlock = Array.isArray(t.tradeBlock) ? t.tradeBlock : [];
      t.finance = {
        deadMoney: 0,
        taxBill: 0,
        mleUsed: false,
        biAnnualUsed: false,
        ...(t.finance || {}),
      };
    }
  }

  // Migração v4 -> v5 (scouting, development, stashed, records, hof, draft, careers)
  if (version < 5 && save.league) {
    if (!save.league.records) save.league.records = null;
    if (!Array.isArray(save.league.hof)) save.league.hof = [];
    if (!Array.isArray(save.league.retiredPlayers)) save.league.retiredPlayers = [];
    if (!save.league.draft) save.league.draft = null;
    for (const t of save.league.teams || []) {
      if (typeof t.scouting !== 'number') t.scouting = Math.min(10, Math.max(3, Math.round((t.market || 6) * 0.9)));
      if (typeof t.development !== 'number') t.development = Math.min(10, Math.max(3, Math.round((t.market || 6) * 0.85)));
      if (!Array.isArray(t.stashed)) t.stashed = [];
    }
  }

  save.meta.schemaVersion = SCHEMA_VERSION;

  if (!Array.isArray(save.history)) {
    save.history = [];
  }

  return save;
}

/**
 * Valida estrutura completa do save após migração.
 */
export function validateSave(save) {
  if (!save || !save.meta || !save.league) {
    return { valid: false, errors: ['Save incompleto (meta ou league ausente).'] };
  }
  if (!save.meta.name || !save.meta.seed || !save.meta.userTeamId) {
    return { valid: false, errors: ['Metadados obrigatórios ausentes (name, seed ou userTeamId).'] };
  }

  const leagueCheck = validateLeague(save.league);
  if (!leagueCheck.valid) {
    return leagueCheck;
  }

  const hasUserTeam = save.league.teams.some((t) => t.id === save.meta.userTeamId);
  if (!hasUserTeam) {
    return { valid: false, errors: [`Time do usuário (${save.meta.userTeamId}) não encontrado na liga.`] };
  }

  return { valid: true, errors: [] };
}
