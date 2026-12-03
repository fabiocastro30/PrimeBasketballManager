import { ECONOMY } from '../../config/constants.js';
import { el } from '../../core/dom.js';
import { formatMoney } from '../../core/format.js';
import { renderPlayerRow } from '../components/playerRow.js';
import { computeTeamAvgOvr } from '../components/teamCard.js';
import { navigate } from '../router.js';

export function renderTeamDetailScreen(ctx, teamId) {
  const { save } = ctx;
  const { league, meta } = save;
  const team = league.teams.find((t) => t.id === teamId) || league.teams.find((t) => t.id === meta.userTeamId);

  if (!team) {
    return el('div', { className: 'card', text: 'Time não encontrado.' });
  }

  let sortKey = 'depth';
  let sortAsc = true;

  const container = el('section', { className: 'stack-md' });
  const rosterPlayers = team.roster.map((pid) => league.players[pid]).filter(Boolean);

  function sortPlayers(list) {
    const dir = sortAsc ? 1 : -1;
    return list.slice().sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortKey === 'position') return a.position.localeCompare(b.position) * dir;
      if (sortKey === 'salary') return (a.contract.salary - b.contract.salary) * dir;
      if (sortKey === 'years') return (a.contract.years - b.contract.years) * dir;
      return ((a[sortKey] ?? 0) - (b[sortKey] ?? 0)) * dir;
    });
  }

  function toggleSort(key) {
    if (sortKey === key) {
      sortAsc = !sortAsc;
    } else {
      sortKey = key;
      sortAsc = key === 'depth' || key === 'name' || key === 'position';
    }
    draw();
  }

  function th(label, key) {
    const arrow = sortKey === key ? (sortAsc ? ' ▲' : ' ▼') : '';
    return el('th', {
      className: 'sortable',
      text: `${label}${arrow}`,
      onClick: () => toggleSort(key),
    });
  }

  function draw() {
    const sorted = sortPlayers(rosterPlayers);
    const avgOvr = computeTeamAvgOvr(team, league.players);

    container.replaceChildren(
      el('div', { className: 'page-header' }, [
        el('div', { className: 'row-wrap' }, [
          el('div', {
            className: 'team-crest',
            text: team.abbr,
            style: {
              width: '52px',
              height: '52px',
              fontSize: '1rem',
              backgroundColor: team.colors.primary,
              color: '#090d16',
            },
          }),
          el('div', {}, [
            el('h1', { className: 'page-title', text: `${team.city} ${team.name}` }),
            el('p', {
              className: 'page-subtitle',
              text: `${team.conference === 'East' ? 'Leste' : 'Oeste'} · ${team.division} · ${team.arena} · Mercado ${team.market}/10`,
            }),
          ]),
        ]),
        el('button', {
          type: 'button',
          className: 'btn',
          text: '← Todos os Times',
          onClick: () => navigate('teams'),
        }),
      ]),

      el('div', { className: 'grid-3' }, [
        el('div', { className: 'card kpi' }, [
          el('span', { className: 'kpi-label', text: 'OVR Médio' }),
          el('span', { className: 'kpi-value', text: avgOvr }),
        ]),
        el('div', { className: 'card kpi' }, [
          el('span', { className: 'kpi-label', text: 'Folha Salarial' }),
          el('span', { className: 'kpi-value', text: formatMoney(team.finance.payroll) }),
          el('span', {
            className: team.finance.payroll > ECONOMY.LUXURY_TAX ? 'text-danger' : 'text-muted',
            style: { fontSize: '0.8rem' },
            text: team.finance.payroll > ECONOMY.LUXURY_TAX ? 'Acima da Luxury Tax' : 'Dentro do limite de luxo',
          }),
        ]),
        el('div', { className: 'card kpi' }, [
          el('span', { className: 'kpi-label', text: 'Espaço no Cap' }),
          el('span', {
            className: `kpi-value ${team.finance.capSpace < 0 ? 'text-danger' : 'text-success'}`,
            text: formatMoney(team.finance.capSpace),
          }),
        ]),
      ]),

      el('div', { className: 'table-wrap' }, [
        el('table', { className: 'data-table' }, [
          el('thead', {}, [
            el('tr', {}, [
              th('Rot', 'depth'),
              th('Pos', 'position'),
              th('Jogador', 'name'),
              th('Idade', 'age'),
              th('OVR', 'overall'),
              th('POT', 'potential'),
              th('Salário', 'salary'),
              th('Anos', 'years'),
            ]),
          ]),
          el(
            'tbody',
            {},
            sorted.map((p) =>
              renderPlayerRow(p, {
                onClick: () => navigate('player', p.id),
              })
            )
          ),
        ]),
      ])
    );
  }

  draw();
  return container;
}
