import { el } from '../../core/dom.js';

export function renderTransactionsScreen(ctx) {
  const { save } = ctx;
  const list = save.league.transactions || [];

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: 'Transações & Notícias' }),
        el('p', { className: 'page-subtitle', text: 'Registro completo de trocas, contratações, dispensas e opções.' }),
      ]),
    ]),

    list.length === 0
      ? el('div', { className: 'card text-muted', text: 'Nenhuma transação registrada ainda.' })
      : el(
          'div',
          { className: 'card stack-sm' },
          list.map((tx) =>
            el('div', { className: 'asset-row' }, [
              el('div', {}, [
                el('span', { className: 'badge', style: { marginRight: '0.5rem' }, text: tx.type.toUpperCase() }),
                el('span', { text: tx.summary }),
              ]),
              el('span', { className: 'mono text-muted', style: { fontSize: '0.78rem' }, text: tx.date }),
            ])
          )
        ),
  ]);
}
