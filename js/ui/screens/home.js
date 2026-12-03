import { el } from '../../core/dom.js';
import { formatDate } from '../../core/format.js';
import { navigate } from '../router.js';

export function renderHomeScreen(ctx) {
  const { autosaveMeta, onImportFile, onContinue } = ctx;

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

  const actions = [
    el('button', {
      type: 'button',
      className: 'btn btn-primary',
      text: 'Nova Liga',
      onClick: () => navigate('new-league'),
    }),
  ];

  if (autosaveMeta) {
    actions.push(
      el('button', {
        type: 'button',
        className: 'btn',
        text: `Continuar (${autosaveMeta.name})`,
        onClick: onContinue,
      })
    );
  }

  actions.push(
    el('button', {
      type: 'button',
      className: 'btn',
      text: 'Importar Save (.json)',
      onClick: () => fileInput.click(),
    }),
    el('button', {
      type: 'button',
      className: 'btn',
      text: 'Gerenciar Saves',
      onClick: () => navigate('saves'),
    })
  );

  return el('section', { className: 'hero-center' }, [
    fileInput,
    el('span', { className: 'hero-badge', text: 'Fase 1 · Universo & Persistência' }),
    el('h1', { className: 'hero-title', text: 'Prime Basketball Manager' }),
    el('p', {
      className: 'text-muted',
      style: { maxWidth: '560px' },
      text: 'Simulador arcade de gestão de basquete 100% no navegador. Gere uma liga procedural com 30 franquias, 450 jogadores e gerencie múltiplos saves locais.',
    }),
    el('div', { className: 'row-wrap', style: { justifyContent: 'center' } }, actions),
    autosaveMeta
      ? el('div', { className: 'card', style: { width: '100%', maxWidth: '460px', textAlign: 'left' } }, [
          el('div', { className: 'kpi-label', text: 'Último Autosave' }),
          el('div', { className: 'card-title', text: autosaveMeta.name, style: { marginTop: '0.25rem' } }),
          el('div', {
            className: 'text-muted',
            style: { fontSize: '0.82rem', marginTop: '0.25rem' },
            text: `Seed: ${autosaveMeta.seed} · Atualizado em ${formatDate(autosaveMeta.updatedAt)}`,
          }),
        ])
      : null,
  ]);
}
