import { AUTOSAVE_ID, SAVE_SLOTS, SCHEMA_VERSION } from '../config/constants.js';
import {
  deleteSaveRecord,
  getSaveRecord,
  listMetaRecords,
  putSaveRecord,
} from './db.js';
import { migrateSave, validateSave } from './migrate.js';

export function buildSaveObject({ id = AUTOSAVE_ID, name, seed, userTeamId, league }) {
  const now = new Date().toISOString();
  return {
    meta: {
      id,
      name: String(name || 'Minha Liga').trim() || 'Minha Liga',
      createdAt: now,
      updatedAt: now,
      schemaVersion: SCHEMA_VERSION,
      seed: String(seed),
      userTeamId,
    },
    league,
    history: [],
  };
}

export async function commitSave(save, targetId = AUTOSAVE_ID) {
  const copy = structuredClone(save);
  copy.meta.id = targetId;
  copy.meta.updatedAt = new Date().toISOString();
  await putSaveRecord(copy);
  return copy;
}

export async function saveToSlot(slotId, save) {
  if (!SAVE_SLOTS.includes(slotId)) {
    throw new Error(`Slot inválido: ${slotId}`);
  }
  return commitSave(save, slotId);
}

export async function loadSave(id) {
  const raw = await getSaveRecord(id);
  if (!raw) return null;
  const migrated = migrateSave(raw);
  const check = validateSave(migrated);
  if (!check.valid) {
    throw new Error(`Save corrompido: ${check.errors[0]}`);
  }
  return migrated;
}

export async function listSaves() {
  const metas = await listMetaRecords();
  return metas.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

export async function removeSave(id) {
  await deleteSaveRecord(id);
}

export function buildExportFilename(save) {
  const slug = String(save.meta.name || 'liga')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'liga';
  const date = new Date().toISOString().slice(0, 10);
  return `pbm-save-${slug}-${date}.json`;
}

export function serializeSaveForExport(save) {
  return JSON.stringify(save, null, 2);
}

export function parseImportedSave(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Arquivo inválido: não é um JSON válido.');
  }

  const migrated = migrateSave(parsed);
  const check = validateSave(migrated);
  if (!check.valid) {
    throw new Error(`Save rejeitado na validação: ${check.errors[0]}`);
  }

  migrated.meta.id = AUTOSAVE_ID;
  migrated.meta.updatedAt = new Date().toISOString();
  return migrated;
}
