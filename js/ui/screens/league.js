import { ECONOMY } from '../../config/constants.js';
import { el } from '../../core/dom.js';
import { formatMoney, getOvrClass } from '../../core/format.js';
import { computeTeamAvgOvr } from '../components/teamCard.js';
import { navigate } from '../router.js';

export function renderLeagueScreen(ctx) {
  const { save } = ctx;
  const { league, meta } = save;
  const userTeam = league.teams.find((t) => t.id === meta.userTeamId);
  const avgOvr = userTeam ? computeTeamAvgOvr(userTeam, league.players) : 0;

  const topPlayers = Object.values(league.players)
    .sort((a, b) => b.overall - a.overall)
    .slice(0, 5);

  const teamLookup = Object.fromEntries(league.teams.map((t) => [t.id, t]));

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: meta.name }),
        el('p', {
          className: 'page-subtitle',
          text: `Temporada ${league.season} · Pré-temporada · Seed ${meta.seed}`,
        }),
      ]),
      el('div', { className: 'row-wrap' }, [
        el('button', {
          type: 'button',
          className: 'btn',
          disabled: true,
          title: 'Motor de simulação será implementado na Fase 2',
          text: 'Simular Partida (Fase 2)',
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: 'Ver Meu Elenco',
          onClick: () => navigate('team', userTeam.id),
        }),
      ]),
    ]),

    el('div', { className: 'grid-3' }, [
      el('div', { className: 'card' }, [
        el('div', { className: 'kpi' }, [
          el('span', { className: 'kpi-label', text: 'Sua Franquia' }),
          el('span', { className: 'kpi-value', text: `${userTeam.city} ${userTeam.name}` }),
          el('span', { className: 'text-muted', style: { fontSize: '0.84rem' }, text: `OVR Médio: ${avgOvr} · ${userTeam.arena}` }),
        ]),
      ]),
      el('div', { className: 'card' }, [
        el('div', { className: 'kpi' }, [
          el('span', { className: 'kpi-label', text: 'Folha Salarial' }),
          el('span', { className: 'kpi-value', text: formatMoney(userTeam.finance.payroll) }),
          el('span', {
            className: userTeam.finance.payroll > ECONOMY.LUXURY_TAX ? 'text-danger' : 'text-muted',
            style: { fontSize: '0.84rem' },
            text: `Cap: ${formatMoney(ECONOMY.SALARY_CAP)} · Luxo: ${formatMoney(ECONOMY.LUXURY_TAX)}`,
          }),
        ]),
      ]),
      el('div', { className: 'card' }, [
        el('div', { className: 'kpi' }, [
          el('span', { className: 'kpi-label', text: 'Espaço no Cap' }),
          el('span', {
            className: `kpi-value ${userTeam.finance.capSpace < 0 ? 'text-danger' : 'text-success'}`,
            text: formatMoney(userTeam.finance.capSpace),
          }),
          el('span', { className: 'text-muted', style: { fontSize: '0.84rem' }, text: '15 jogadores sob contrato' }),
        ]),
      ]),
    ]),

    el('div', { className: 'grid-2' }, [
      el('div', { className: 'card stack-sm' }, [
        el('div', { className: 'card-header' }, [
          el('h2', { className: 'card-title', text: 'Top 5 Jogadores da Liga' }),
          el('button', {
            type: 'button',
            className: 'btn btn-sm',
            text: 'Explorar Times',
            onClick: () => navigate('teams'),
          }),
        ]),
        ...topPlayers.map((p) => {
          const t = teamLookup[p.teamId];
          return el(
            'div',
            {
              className: 'row-wrap card-interactive',
              style: {
                justifyContent: 'space-between',
                padding: '0.5rem 0.65rem',
                borderRadius: '8px',
                border: '1px solid var(--border-subtle)',
              },
              onClick: () => navigate('player', p.id),
            },
            [
              el('div', { className: 'row-wrap' }, [
                el('span', { className: 'badge badge-pos', text: p.position }),
                el('div', {}, [
                  el('div', { style: { fontWeight: '700', fontSize: '0.9rem' }, text: p.name }),
                  el('div', { className: 'text-muted', style: { fontSize: '0.78rem' }, text: `${t.city} ${t.name} · ${p.age} anos` }),
                ]),
              ]),
              el('span', { className: `ovr-pill ${getOvrClass(p.overall)}`, text: p.overall }),
            ]
          );
        }),
      ]),

      el('div', { className: 'card stack-sm' }, [
        el('h2', { className: 'card-title', text: 'Atalhos Rápidos' }),
        el('p', {
          className: 'text-muted',
          style: { fontSize: '0.88rem' },
          text: 'O universo da Fase 1 está ativo e salvo automaticamente no navegador.',
        }),
        el('div', { className: 'row-wrap', style: { marginTop: '0.4rem' } }, [
          el('button', { type: 'button', className: 'btn', text: 'Todos os 30 Times', onClick: () => navigate('teams') }),
          el('button', { type: 'button', className: 'btn', text: 'Saves & Exportar', onClick: () => navigate('saves') }),
          el('button', { type: 'button', className: 'btn', text: 'Criar Nova Liga', onClick: () => navigate('new-league') }),
        ]),
      ]),
    ]),
  ]);
}
