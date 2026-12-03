import { el } from '../core/dom.js';
import { navigate } from './router.js';

/**
 * Constrói lista de comandos pesquisáveis para o Command Palette (Ctrl+K).
 */
export function buildCommandItems(save, actions = {}) {
  const items = [
    { label: 'Ir para Início', group: 'Navegação', run: () => navigate('home') },
    { label: 'Ir para Saves & Backup', group: 'Navegação', run: () => navigate('saves') },
    { label: 'Configurações (Áudio & Efeitos)', group: 'Sistema', run: () => navigate('settings') },
    { label: 'Ajuda & Atalhos de Teclado', group: 'Sistema', run: () => navigate('help') },
  ];

  if (save?.league) {
    items.push(
      { label: 'Hub da Temporada', group: 'Liga', run: () => navigate('league') },
      { label: 'Elenco & Contratos', group: 'GM', run: () => navigate('roster') },
      { label: 'Táticas & Rotação', group: 'GM', run: () => navigate('tactics') },
      { label: 'Finanças & Cap', group: 'GM', run: () => navigate('finances') },
      { label: 'Trade Machine', group: 'GM', run: () => navigate('trade') },
      { label: 'Free Agency', group: 'GM', run: () => navigate('free-agency') },
      { label: 'Classificação', group: 'Liga', run: () => navigate('standings') },
      { label: 'Líderes Estatísticos', group: 'Liga', run: () => navigate('leaders') },
      { label: 'Playoffs & Play-In', group: 'Liga', run: () => navigate('playoffs') },
      { label: 'Loteria do Draft', group: 'Dynasty', run: () => navigate('lottery') },
      { label: 'Rookie Draft', group: 'Dynasty', run: () => navigate('draft') },
      { label: 'Livro de Recordes', group: 'Dynasty', run: () => navigate('records') },
      { label: 'Hall da Fama', group: 'Dynasty', run: () => navigate('hof') },
      { label: 'Amistoso / Exibição', group: 'Jogo', run: () => navigate('exhibition') }
    );

    if (actions.onSeasonAction) {
      items.push({
        label: 'Simular: Avançar 1 Dia',
        group: 'Ação',
        run: () => actions.onSeasonAction('advanceDay'),
      });
    }

    for (const t of save.league.teams) {
      items.push({
        label: `${t.city} ${t.name} (${t.abbr})`,
        group: 'Times',
        run: () => navigate('team', t.id),
      });
    }
  }

  return items;
}

export function filterCommandItems(items, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return items.slice(0, 14);
  return items
    .filter((i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q))
    .slice(0, 16);
}

export function openCommandPalette({ save, actions }) {
  const existing = document.getElementById('cmd-palette-root');
  if (existing) {
    existing.remove();
    return;
  }

  const allItems = buildCommandItems(save, actions);
  let query = '';

  const backdrop = el('div', { id: 'cmd-palette-root', className: 'cmd-palette-backdrop', role: 'dialog', 'aria-modal': 'true' });
  const listEl = el('div', { className: 'cmd-list' });
  const inputEl = el('input', {
    type: 'text',
    className: 'input',
    placeholder: 'Buscar tela, time ou ação... (Esc para fechar)',
    onInput: (e) => {
      query = e.target.value;
      drawList();
    },
  });

  function close() {
    backdrop.remove();
  }

  function drawList() {
    const matched = filterCommandItems(allItems, query);
    listEl.replaceChildren(
      ...matched.map((item) =>
        el(
          'button',
          {
            type: 'button',
            className: 'cmd-item',
            onClick: () => {
              close();
              item.run();
            },
          },
          [
            el('span', { text: item.label }),
            el('span', { className: 'badge', text: item.group }),
          ]
        )
      )
    );
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });

  const panel = el('div', { className: 'cmd-palette-panel' }, [inputEl, listEl]);
  backdrop.appendChild(panel);
  document.body.appendChild(backdrop);
  drawList();
  inputEl.focus();
}
