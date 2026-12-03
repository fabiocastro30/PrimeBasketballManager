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

  // Futuras migrações: if (version < 2) { ... }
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
