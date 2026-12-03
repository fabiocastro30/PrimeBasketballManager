import { el } from '../../core/dom.js';
import { computeTeamAvgOvr, renderTeamCard } from '../components/teamCard.js';
import { navigate } from '../router.js';

export function renderTeamsScreen(ctx) {
  const { save } = ctx;
  const { league, meta } = save;
  let filter = 'All';

  const container = el('section', { className: 'stack-md' });

  function draw() {
    const filtered = league.teams
      .filter((t) => filter === 'All' || t.conference === filter)
      .slice()
      .sort((a, b) => computeTeamAvgOvr(b, league.players) - computeTeamAvgOvr(a, league.players));

    container.replaceChildren(
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { className: 'page-title', text: 'Franquias da Liga' }),
          el('p', { className: 'page-subtitle', text: '30 times divididos em Leste e Oeste, ordenados por OVR médio.' }),
        ]),
      ]),
      el('div', { className: 'tabs' }, [
        ['All', 'Todos (30)'],
        ['East', 'Conferência Leste (15)'],
        ['West', 'Conferência Oeste (15)'],
      ].map(([key, label]) =>
        el('button', {
          type: 'button',
          className: `tab-btn ${filter === key ? 'active' : ''}`,
          text: label,
          onClick: () => {
            filter = key;
            draw();
          },
        })
      )),
      el(
        'div',
        { className: 'grid-teams' },
        filtered.map((team) =>
          renderTeamCard(team, league.players, {
            isUserTeam: team.id === meta.userTeamId,
            onClick: () => navigate('team', team.id),
          })
        )
      )
    );
  }

  draw();
  return container;
}
