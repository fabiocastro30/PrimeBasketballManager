import { el } from '../../core/dom.js';

export function renderStandingsTable(rows, { userTeamId, compact = false, onTeamClick } = {}) {
  const badgeClass = (b) => {
    if (b === 'Playoffs' || b === 'Top 6') return 'badge-clinch';
    if (b === 'Play-In' || b === 'Zona Play-In') return 'badge-playin';
    if (b === 'Eliminado') return 'badge-elim';
    return '';
  };

  return el('div', { className: 'table-wrap' }, [
    el('table', { className: 'data-table' }, [
      el('thead', {}, [
        el('tr', {}, [
          el('th', { text: '#' }),
          el('th', { text: 'Time' }),
          el('th', { text: 'V' }),
          el('th', { text: 'D' }),
          el('th', { text: 'PCT' }),
          el('th', { text: 'GB' }),
          !compact ? el('th', { text: 'Casa' }) : null,
          !compact ? el('th', { text: 'Fora' }) : null,
          !compact ? el('th', { text: 'Conf' }) : null,
          !compact ? el('th', { text: 'U10' }) : null,
          !compact ? el('th', { text: 'Seq' }) : null,
          !compact ? el('th', { text: 'Saldo' }) : null,
          el('th', { text: 'Status' }),
        ]),
      ]),
      el(
        'tbody',
        {},
        rows.map((r) => {
          const isUser = r.teamId === userTeamId;
          const u10W = r.last10.filter((x) => x === 'W').length;
          const u10L = r.last10.length - u10W;
          const streakTxt = r.streak > 0 ? `V${r.streak}` : r.streak < 0 ? `D${Math.abs(r.streak)}` : '—';

          return el(
            'tr',
            {
              className: onTeamClick ? 'clickable' : '',
              style: isUser ? { background: 'var(--accent-glow)' } : {},
              onClick: onTeamClick ? () => onTeamClick(r.teamId) : null,
            },
            [
              el('td', { className: 'mono text-muted', text: r.seed }),
              el('td', { style: { fontWeight: isUser ? '800' : '600' }, text: `${r.city} ${r.name}` }),
              el('td', { className: 'mono', text: r.w }),
              el('td', { className: 'mono', text: r.l }),
              el('td', { className: 'mono', text: `${(r.pct * 100).toFixed(1)}%` }),
              el('td', { className: 'mono text-muted', text: r.gb === 0 ? '—' : r.gb.toFixed(1) }),
              !compact ? el('td', { className: 'mono', text: `${r.homeW}-${r.homeL}` }) : null,
              !compact ? el('td', { className: 'mono', text: `${r.awayW}-${r.awayL}` }) : null,
              !compact ? el('td', { className: 'mono', text: `${r.confW}-${r.confL}` }) : null,
              !compact ? el('td', { className: 'mono', text: `${u10W}-${u10L}` }) : null,
              !compact ? el('td', { className: 'mono', text: streakTxt }) : null,
              !compact
                ? el('td', {
                    className: `mono ${r.diff > 0 ? 'text-success' : r.diff < 0 ? 'text-danger' : ''}`,
                    text: `${r.diff > 0 ? '+' : ''}${r.diff.toFixed(1)}`,
                  })
                : null,
              el('td', {}, [
                r.statusBadge ? el('span', { className: `badge ${badgeClass(r.statusBadge)}`, text: r.statusBadge }) : null,
              ]),
            ]
          );
        })
      ),
    ]),
  ]);
}
