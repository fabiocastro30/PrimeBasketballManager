import { el } from '../../core/dom.js';
import { navigate } from '../router.js';

export function renderCareerScreen(ctx, playerId) {
  const { save } = ctx;
  const active = save.league.players[playerId];
  const retired = (save.league.retiredPlayers || []).find((r) => r.playerId === playerId);
  const target = active || retired;

  if (!target) {
    return el('div', { className: 'card stack-sm' }, [
      el('p', { text: 'Jogador não encontrado.' }),
      el('button', { type: 'button', className: 'btn', text: 'Voltar', onClick: () => navigate('league') }),
    ]);
  }

  const c = target.career || { seasons: 0, gp: 0, pts: 0, reb: 0, ast: 0, championships: 0, awards: [], allNba: [], seasonLogs: [] };

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: `Carreira · ${target.name}` }),
        el('p', { className: 'page-subtitle', text: `${target.position} · ${c.seasons} temporada(s) · Títulos: ${c.championships}` }),
      ]),
      active
        ? el('button', { type: 'button', className: 'btn', text: '← Perfil Atual', onClick: () => navigate('player', playerId) })
        : null,
    ]),

    el('div', { className: 'grid-3' }, [
      el('div', { className: 'card kpi' }, [
        el('span', { className: 'kpi-label', text: 'Totais na Carreira' }),
        el('span', { className: 'kpi-value', text: `${c.pts} PTS` }),
        el('span', { className: 'text-muted mono', style: { fontSize: '0.82rem' }, text: `${c.gp} J · ${c.reb} REB · ${c.ast} AST` }),
      ]),
      el('div', { className: 'card kpi' }, [
        el('span', { className: 'kpi-label', text: 'Conquistas' }),
        el('span', { className: 'kpi-value', text: `${c.championships} Título(s)` }),
        el('span', { className: 'text-muted', style: { fontSize: '0.82rem' }, text: c.awards?.length ? c.awards.join(', ') : 'Sem prêmios individuais' }),
      ]),
      el('div', { className: 'card kpi' }, [
        el('span', { className: 'kpi-label', text: 'All-NBA' }),
        el('span', { className: 'kpi-value', text: `${c.allNba?.length || 0}x` }),
        el('span', { className: 'text-muted', style: { fontSize: '0.82rem' }, text: target.hofYear ? `Hall da Fama (${target.hofYear})` : 'Ativo / Elegível' }),
      ]),
    ]),

    el('div', { className: 'table-wrap' }, [
      el('table', { className: 'data-table' }, [
        el('thead', {}, [
          el('tr', {}, [
            el('th', { text: 'Ano' }),
            el('th', { text: 'Time' }),
            el('th', { text: 'J' }),
            el('th', { text: 'PPG' }),
            el('th', { text: 'RPG' }),
            el('th', { text: 'APG' }),
          ]),
        ]),
        el(
          'tbody',
          {},
          (c.seasonLogs || []).map((log) =>
            el('tr', {}, [
              el('td', { className: 'mono', text: log.year }),
              el('td', { className: 'mono', text: log.teamId }),
              el('td', { className: 'mono', text: log.gp }),
              el('td', { className: 'mono', text: log.ppg }),
              el('td', { className: 'mono', text: log.rpg }),
              el('td', { className: 'mono', text: log.apg }),
            ])
          )
        ),
      ]),
    ]),
  ]);
}
