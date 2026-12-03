import { el } from '../../core/dom.js';
import { getLeaders } from '../../season/stats.js';
import { navigate } from '../router.js';

const CATEGORIES = [
  ['ppg', 'Pontos (PPG)'],
  ['rpg', 'Rebotes (RPG)'],
  ['apg', 'Assistências (APG)'],
  ['spg', 'Roubos (SPG)'],
  ['bpg', 'Tocos (BPG)'],
  ['fgPct', 'FG%'],
  ['tpPct', '3P%'],
  ['ftPct', 'FT%'],
  ['tsPct', 'TS%'],
];

export function renderLeadersScreen(ctx) {
  const { save } = ctx;
  const { league } = save;

  let category = 'ppg';
  let scope = 'regular';
  let conference = 'All';
  let position = 'All';
  let page = 1;

  const container = el('section', { className: 'stack-md' });

  function formatVal(row) {
    if (['fgPct', 'tpPct', 'ftPct', 'tsPct'].includes(category)) {
      return `${(row[category] * 100).toFixed(1)}%`;
    }
    return row[category].toFixed(1);
  }

  function draw() {
    const res = getLeaders(league, { category, scope, conference, position, page, pageSize: 20 });

    container.replaceChildren(
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { className: 'page-title', text: 'Líderes da Liga' }),
          el('p', { className: 'page-subtitle', text: `Qualificador mínimo: ${res.minGp} jogos · Total elegível: ${res.total}` }),
        ]),
      ]),

      el(
        'div',
        { className: 'tabs' },
        CATEGORIES.map(([key, label]) =>
          el('button', {
            type: 'button',
            className: `tab-btn ${category === key ? 'active' : ''}`,
            text: label,
            onClick: () => {
              category = key;
              page = 1;
              draw();
            },
          })
        )
      ),

      el('div', { className: 'row-wrap' }, [
        el(
          'select',
          {
            className: 'select',
            style: { width: 'auto' },
            value: scope,
            onChange: (e) => {
              scope = e.target.value;
              page = 1;
              draw();
            },
          },
          [
            el('option', { value: 'regular', text: 'Temporada Regular' }),
            el('option', { value: 'playoffs', text: 'Playoffs / Play-In' }),
          ]
        ),
        el(
          'select',
          {
            className: 'select',
            style: { width: 'auto' },
            value: conference,
            onChange: (e) => {
              conference = e.target.value;
              page = 1;
              draw();
            },
          },
          [
            el('option', { value: 'All', text: 'Todas Conferências' }),
            el('option', { value: 'East', text: 'Leste' }),
            el('option', { value: 'West', text: 'Oeste' }),
          ]
        ),
        el(
          'select',
          {
            className: 'select',
            style: { width: 'auto' },
            value: position,
            onChange: (e) => {
              position = e.target.value;
              page = 1;
              draw();
            },
          },
          [
            el('option', { value: 'All', text: 'Todas Posições' }),
            ...['PG', 'SG', 'SF', 'PF', 'C'].map((p) => el('option', { value: p, text: p })),
          ]
        ),
      ]),

      el('div', { className: 'table-wrap' }, [
        el('table', { className: 'data-table' }, [
          el('thead', {}, [
            el('tr', {}, [
              el('th', { text: '#' }),
              el('th', { text: 'Jogador' }),
              el('th', { text: 'Time' }),
              el('th', { text: 'Pos' }),
              el('th', { text: 'J' }),
              el('th', { text: 'MIN' }),
              el('th', { text: 'PPG' }),
              el('th', { text: 'RPG' }),
              el('th', { text: 'APG' }),
              el('th', { text: 'Destaque' }),
            ]),
          ]),
          el(
            'tbody',
            {},
            res.items.map((r, idx) =>
              el(
                'tr',
                { className: 'clickable', onClick: () => navigate('player', r.playerId) },
                [
                  el('td', { className: 'mono text-muted', text: (res.page - 1) * 20 + idx + 1 }),
                  el('td', { style: { fontWeight: '700' }, text: r.name }),
                  el('td', { className: 'mono', text: r.teamId }),
                  el('td', { className: 'mono', text: r.position }),
                  el('td', { className: 'mono', text: r.gp }),
                  el('td', { className: 'mono', text: r.mpg.toFixed(1) }),
                  el('td', { className: 'mono', text: r.ppg.toFixed(1) }),
                  el('td', { className: 'mono', text: r.rpg.toFixed(1) }),
                  el('td', { className: 'mono', text: r.apg.toFixed(1) }),
                  el('td', { className: 'mono', style: { fontWeight: '800', color: 'var(--accent-secondary)' }, text: formatVal(r) }),
                ]
              )
            )
          ),
        ]),
      ]),

      el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
        el('span', { className: 'text-muted', text: `Página ${res.page} de ${res.totalPages}` }),
        el('div', { className: 'row-wrap' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-sm',
            disabled: res.page <= 1,
            text: 'Anterior',
            onClick: () => {
              page -= 1;
              draw();
            },
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-sm',
            disabled: res.page >= res.totalPages,
            text: 'Próxima',
            onClick: () => {
              page += 1;
              draw();
            },
          }),
        ]),
      ])
    );
  }

  draw();
  return container;
}
