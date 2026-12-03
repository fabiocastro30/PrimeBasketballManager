import { el } from '../../core/dom.js';

export function renderHelpScreen() {
  const shortcuts = [
    ['Ctrl + K / Cmd + K', 'Abrir Command Palette (busca global de telas, times e ações)'],
    ['S', 'Simular / Avançar 1 dia da temporada'],
    ['L', 'Abrir tela de Amistoso / Modo TV'],
    ['?', 'Abrir esta tela de Ajuda e Atalhos'],
    ['Esc', 'Fechar modais ou Command Palette'],
  ];

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: 'Ajuda & Atalhos' }),
        el('p', { className: 'page-subtitle', text: 'Navegação por teclado e recursos do Prime Basketball Manager.' }),
      ]),
    ]),

    el('div', { className: 'card stack-sm', style: { maxWidth: '640px' } }, [
      el('h2', { className: 'card-title', text: 'Atalhos de Teclado' }),
      ...shortcuts.map(([key, desc]) =>
        el('div', { className: 'asset-row' }, [
          el('kbd', { className: 'badge mono', text: key }),
          el('span', { className: 'text-muted', text: desc }),
        ])
      ),
    ]),
  ]);
}
