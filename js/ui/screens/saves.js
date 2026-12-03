import { AUTOSAVE_ID, SAVE_SLOTS } from '../../config/constants.js';
import { el } from '../../core/dom.js';
import { formatDate } from '../../core/format.js';
import { isUsingFallbackStorage } from '../../persistence/db.js';
import { showConfirmModal } from '../components/modal.js';

export function renderSavesScreen(ctx) {
  const { save, savesMeta, onSaveToSlot, onLoadSave, onDeleteSave, onExportSave, onImportFile } = ctx;

  const metaById = Object.fromEntries(savesMeta.map((m) => [m.id, m]));

  const fileInput = el('input', {
    type: 'file',
    accept: '.json,application/json',
    className: 'sr-only',
    onChange: async (e) => {
      const file = e.target.files?.[0];
      if (file) {
        await onImportFile(file);
        e.target.value = '';
      }
    },
  });

  function renderSlotCard(id, label) {
    const meta = metaById[id];
    const isAutosave = id === AUTOSAVE_ID;

    return el('div', { className: 'card stack-sm' }, [
      el('div', { className: 'card-header' }, [
        el('div', {}, [
          el('div', { className: 'kpi-label', text: label }),
          el('div', { className: 'card-title', text: meta ? meta.name : 'Slot Vazio' }),
        ]),
        meta ? el('span', { className: 'badge', text: `v${meta.schemaVersion}` }) : null,
      ]),
      meta
        ? el('div', { className: 'text-muted', style: { fontSize: '0.82rem' } }, [
            el('div', { text: `Seed: ${meta.seed} · Time: ${meta.userTeamId}` }),
            el('div', { text: `Atualizado: ${formatDate(meta.updatedAt)}` }),
          ])
        : el('div', { className: 'text-muted', style: { fontSize: '0.82rem' }, text: 'Nenhum dado salvo neste slot.' }),

      el('div', { className: 'row-wrap', style: { marginTop: '0.35rem' } }, [
        !isAutosave && save
          ? el('button', {
              type: 'button',
              className: 'btn btn-primary btn-sm',
              text: meta ? 'Sobrescrever' : 'Salvar aqui',
              onClick: async () => {
                if (meta) {
                  const ok = await showConfirmModal({
                    title: 'Sobrescrever slot?',
                    message: `Deseja substituir "${meta.name}" pela liga atual "${save.meta.name}"?`,
                    confirmLabel: 'Sobrescrever',
                  });
                  if (!ok) return;
                }
                await onSaveToSlot(id);
              },
            })
          : null,
        meta
          ? el('button', {
              type: 'button',
              className: 'btn btn-sm',
              text: 'Carregar',
              onClick: () => onLoadSave(id),
            })
          : null,
        meta
          ? el('button', {
              type: 'button',
              className: 'btn btn-sm',
              text: 'Exportar .json',
              onClick: () => onExportSave(id),
            })
          : null,
        meta
          ? el('button', {
              type: 'button',
              className: 'btn btn-danger btn-sm',
              text: 'Excluir',
              onClick: async () => {
                const ok = await showConfirmModal({
                  title: 'Excluir save?',
                  message: `Tem certeza que deseja excluir "${meta.name}"? Esta ação não pode ser desfeita.`,
                  confirmLabel: 'Excluir',
                  danger: true,
                });
                if (ok) await onDeleteSave(id);
              },
            })
          : null,
      ]),
    ]);
  }

  return el('section', { className: 'stack-md' }, [
    fileInput,
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: 'Saves & Backup' }),
        el('p', {
          className: 'page-subtitle',
          text: `Armazenamento ativo: ${isUsingFallbackStorage() ? 'localStorage (fallback)' : 'IndexedDB local'}.`,
        }),
      ]),
      el('div', { className: 'row-wrap' }, [
        el('button', {
          type: 'button',
          className: 'btn',
          text: 'Importar .json',
          onClick: () => fileInput.click(),
        }),
        save
          ? el('button', {
              type: 'button',
              className: 'btn btn-primary',
              text: 'Exportar Liga Atual',
              onClick: () => onExportSave(AUTOSAVE_ID),
            })
          : null,
      ]),
    ]),

    el('div', { className: 'grid-2' }, [
      renderSlotCard(AUTOSAVE_ID, 'Autosave'),
      ...SAVE_SLOTS.map((slot, idx) => renderSlotCard(slot, `Slot Manual ${idx + 1}`)),
    ]),
  ]);
}
