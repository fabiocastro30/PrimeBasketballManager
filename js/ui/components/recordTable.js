import { el } from '../../core/dom.js';

export function renderRecordTable(rows, { label = 'Marca' } = {}) {
  if (!rows || rows.length === 0) {
    return el('div', { className: 'card text-muted', text: 'Nenhum recorde registrado ainda.' });
  }

  return el('div', { className: 'table-wrap' }, [
    el('table', { className: 'data-table' }, [
      el('thead', {}, [
        el('tr', {}, [
          el('th', { text: '#' }),
          el('th', { text: 'Nome' }),
          el('th', { text: 'Time' }),
          el('th', { text: 'Ano' }),
          el('th', { text: label }),
        ]),
      ]),
      el(
        'tbody',
        {},
        rows.map((r, idx) =>
          el('tr', {}, [
            el('td', { className: 'mono text-muted', text: idx + 1 }),
            el('td', { style: { fontWeight: '700' }, text: r.name }),
            el('td', { className: 'mono', text: r.teamId }),
            el('td', { className: 'mono', text: r.year }),
            el('td', { className: 'mono', style: { fontWeight: '800', color: 'var(--accent-secondary)' }, text: r.value }),
          ])
        )
      ),
    ]),
  ]);
}
