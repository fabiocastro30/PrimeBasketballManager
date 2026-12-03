import { el } from '../../core/dom.js';
import { renderStandingsTable } from '../components/standingsTable.js';
import { navigate } from '../router.js';

export function renderStandingsScreen(ctx) {
  const { save } = ctx;
  const { league, meta } = save;
  let conf = 'East';

  const container = el('section', { className: 'stack-md' });

  function draw() {
    const rows = league.standings?.[conf] || [];
    container.replaceChildren(
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { className: 'page-title', text: 'Classificação' }),
          el('p', { className: 'page-subtitle', text: 'Top 6 vão direto aos Playoffs; 7º–10º disputam o Play-In.' }),
        ]),
      ]),
      el('div', { className: 'tabs' }, [
        ['East', 'Conferência Leste'],
        ['West', 'Conferência Oeste'],
      ].map(([key, label]) =>
        el('button', {
          type: 'button',
          className: `tab-btn ${conf === key ? 'active' : ''}`,
          text: label,
          onClick: () => {
            conf = key;
            draw();
          },
        })
      )),
      renderStandingsTable(rows, {
        userTeamId: meta.userTeamId,
        compact: false,
        onTeamClick: (id) => navigate('team', id),
      })
    );
  }

  draw();
  return container;
}
