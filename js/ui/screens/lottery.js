import { el } from '../../core/dom.js';
import { LOTTERY_ODDS, getLotteryTeams } from '../../draft/lottery.js';
import { navigate } from '../router.js';

export function renderLotteryScreen(ctx) {
  const { save, onRunLottery } = ctx;
  const { league, meta } = save;
  const teamsById = Object.fromEntries(league.teams.map((t) => [t.id, t]));
  const candidates = getLotteryTeams(league, meta.seed);
  const results = league.draft?.lotteryResults || null;

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: `Loteria do Draft · ${league.seasonYear}` }),
        el('p', { className: 'page-subtitle', text: '14 times fora dos playoffs; sorteio das 4 primeiras escolhas (odds NBA).' }),
      ]),
      el('div', { className: 'row-wrap' }, [
        !results
          ? el('button', { type: 'button', className: 'btn btn-primary', text: 'Sortear Loteria', onClick: onRunLottery })
          : el('button', { type: 'button', className: 'btn btn-primary', text: 'Ir para o Draft →', onClick: () => navigate('draft') }),
      ]),
    ]),

    results
      ? el('div', { className: 'card stack-sm' }, [
          el('h2', { className: 'card-title', text: 'Ordem Sorteada (Picks 1–14)' }),
          el('div', { className: 'grid-2' }, results.map((r) => {
            const t = teamsById[r.teamId];
            const jump = r.preLotteryRank - r.pick;
            return el('div', { className: `pick-row ${r.teamId === meta.userTeamId ? 'is-user' : ''}` }, [
              el('span', { text: `#${r.pick} · ${t ? `${t.city} ${t.name}` : r.teamId} (${r.record})` }),
              el('span', {
                className: `mono ${jump > 0 ? 'delta-up' : jump < 0 ? 'delta-down' : 'text-muted'}`,
                text: jump > 0 ? `▲ +${jump}` : jump < 0 ? `▼ ${jump}` : `${r.odds}%`,
              }),
            ]);
          })),
        ])
      : el('div', { className: 'card stack-sm' }, [
          el('h2', { className: 'card-title', text: 'Probabilidades Pré-Loteria' }),
          el('div', { className: 'table-wrap' }, [
            el('table', { className: 'data-table' }, [
              el('thead', {}, [el('tr', {}, [el('th', { text: 'Pos' }), el('th', { text: 'Time' }), el('th', { text: 'Campanha' }), el('th', { text: 'Chance #1' })])]),
              el(
                'tbody',
                {},
                candidates.map((row, idx) =>
                  el('tr', {}, [
                    el('td', { className: 'mono', text: idx + 1 }),
                    el('td', { style: { fontWeight: row.teamId === meta.userTeamId ? '800' : '600' }, text: `${row.city} ${row.name}` }),
                    el('td', { className: 'mono', text: `${row.w}-${row.l}` }),
                    el('td', { className: 'mono', text: `${LOTTERY_ODDS[idx] ?? 0.5}%` }),
                  ])
                )
              ),
            ]),
          ]),
        ]),
  ]);
}
