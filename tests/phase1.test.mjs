import test from 'node:test';
import assert from 'node:assert/strict';

import { ECONOMY, LEAGUE_CONFIG, RATING_BOUNDS, RATING_KEYS, SCHEMA_VERSION } from '../js/config/constants.js';
import { generateLeague, validateLeague } from '../js/generation/league.js';
import { computeOverall } from '../js/generation/player.js';
import { migrateSave, validateSave } from '../js/persistence/migrate.js';
import {
  buildExportFilename,
  buildSaveObject,
  parseImportedSave,
  serializeSaveForExport,
} from '../js/persistence/saves.js';

test('mesma seed gera liga byte-a-byte equivalente', () => {
  const leagueA = generateLeague('PRIME_TEST_SEED');
  const leagueB = generateLeague('PRIME_TEST_SEED');
  const leagueC = generateLeague('OUTRA_SEED');

  assert.equal(JSON.stringify(leagueA), JSON.stringify(leagueB));
  assert.notEqual(JSON.stringify(leagueA), JSON.stringify(leagueC));
});

test('liga gerada possui 30 times, 450 jogadores válidos, nomes únicos e folha correta', () => {
  const league = generateLeague('ACCEPTANCE_2026');
  const check = validateLeague(league);
  assert.equal(check.valid, true, `Erros de validação: ${check.errors.join(', ')}`);

  assert.equal(league.teams.length, LEAGUE_CONFIG.TEAM_COUNT);
  assert.equal(Object.keys(league.players).length, 450);

  const names = new Set();
  for (const player of Object.values(league.players)) {
    assert.equal(names.has(player.name), false, `Nome repetido: ${player.name}`);
    names.add(player.name);

    for (const k of RATING_KEYS) {
      assert.ok(player.ratings[k] >= RATING_BOUNDS.MIN && player.ratings[k] <= RATING_BOUNDS.MAX);
    }
    assert.equal(player.overall, computeOverall(player.ratings, player.position));
    assert.ok(player.contract.salary >= ECONOMY.MIN_SALARY && player.contract.salary <= ECONOMY.MAX_SALARY);
  }
});

test('export e import preservam dados idênticos e rejeitam arquivos inválidos', () => {
  const league = generateLeague('ROUNDTRIP_SEED');
  const save = buildSaveObject({
    name: 'Liga Teste',
    seed: 'ROUNDTRIP_SEED',
    userTeamId: 'BOS',
    league,
  });

  const filename = buildExportFilename(save);
  assert.match(filename, /^pbm-save-liga-teste-\d{4}-\d{2}-\d{2}\.json$/);

  const json = serializeSaveForExport(save);
  const imported = parseImportedSave(json);

  assert.equal(imported.meta.schemaVersion, SCHEMA_VERSION);
  assert.equal(imported.meta.seed, 'ROUNDTRIP_SEED');
  assert.equal(JSON.stringify(imported.league), JSON.stringify(save.league));

  assert.throws(() => parseImportedSave('{invalid json'), /JSON válido/);
  assert.throws(() => parseImportedSave('{}'), /metadados ausentes/);
  assert.throws(
    () => parseImportedSave(JSON.stringify({ meta: { schemaVersion: 999 }, league: {} })),
    /versão mais recente/
  );
  assert.throws(
    () =>
      parseImportedSave(
        JSON.stringify({
          meta: { schemaVersion: 1, name: 'X', seed: 'Y', userTeamId: 'BOS' },
          league: { teams: [], players: {} },
        })
      ),
    /rejeitado na validação/
  );
});

test('migrateSave e validateSave validam integridade do save', () => {
  const league = generateLeague('MIGRATE_SEED');
  const save = buildSaveObject({
    name: 'Migração',
    seed: 'MIGRATE_SEED',
    userTeamId: 'NYK',
    league,
  });

  const migrated = migrateSave(save);
  const res = validateSave(migrated);
  assert.equal(res.valid, true);
});
