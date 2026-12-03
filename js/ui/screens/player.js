import { RATING_KEYS, RATING_LABELS } from '../../config/constants.js';
import { el } from '../../core/dom.js';
import { formatHeight, formatMoney, formatWeight, getOvrClass } from '../../core/format.js';
import { POSITION_LABELS } from '../../data/positions.js';
import { navigate } from '../router.js';

export function renderPlayerScreen(ctx, playerId) {
  const { save } = ctx;
  const { league } = save;
  const player = league.players[playerId];

  if (!player) {
    return el('div', { className: 'card stack-sm' }, [
      el('h2', { className: 'card-title', text: 'Jogador não encontrado' }),
      el('button', { type: 'button', className: 'btn', text: 'Voltar', onClick: () => navigate('teams') }),
    ]);
  }

  const team = league.teams.find((t) => t.id === player.teamId);

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', { className: 'row-wrap' }, [
        el('span', {
          className: `ovr-pill ${getOvrClass(player.overall)}`,
          style: { fontSize: '1.35rem', padding: '0.4rem 0.75rem' },
          text: player.overall,
        }),
        el('div', {}, [
          el('h1', { className: 'page-title', text: player.name }),
          el('p', {
            className: 'page-subtitle',
            text: `${player.position} (${POSITION_LABELS[player.position]}) · ${team ? `${team.city} ${team.name}` : 'Free Agent'} · ${player.country}`,
          }),
        ]),
      ]),
      el('div', { className: 'row-wrap' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: 'Carreira',
          onClick: () => navigate('career', player.id),
        }),
        el('button', {
          type: 'button',
          className: 'btn',
          text: team ? `← ${team.abbr} Elenco` : '← Voltar',
          onClick: () => navigate('team', player.teamId),
        }),
      ]),
    ]),

    el('div', { className: 'grid-3' }, [
      el('div', { className: 'card kpi' }, [
        el('span', { className: 'kpi-label', text: 'Idade / Potencial' }),
        el('span', { className: 'kpi-value', text: `${player.age} anos · POT ${player.potential}` }),
      ]),
      el('div', { className: 'card kpi' }, [
        el('span', { className: 'kpi-label', text: 'Biotipo / Durabilidade' }),
        el('span', { className: 'kpi-value', text: `${formatHeight(player.heightCm)} · ${formatWeight(player.weightKg)}` }),
        el('span', { className: 'text-muted', style: { fontSize: '0.82rem' }, text: `Durabilidade: ${player.durability}/99` }),
      ]),
      el('div', { className: 'card kpi' }, [
        el('span', { className: 'kpi-label', text: 'Contrato' }),
        el('span', { className: 'kpi-value', text: `${formatMoney(player.contract.salary)} / ano` }),
        el('span', { className: 'text-muted', style: { fontSize: '0.82rem' }, text: `${player.contract.years} temporada(s) restante(s)` }),
      ]),
    ]),

    el('div', { className: 'card stack-sm', style: { maxWidth: '640px' } }, [
      el('h2', { className: 'card-title', text: 'Atributos (25–99)' }),
      ...RATING_KEYS.map((key) => {
        const val = player.ratings[key];
        return el('div', { className: 'stat-row' }, [
          el('span', { className: 'text-muted', text: RATING_LABELS[key] }),
          el('div', { className: 'stat-bar-track' }, [
            el('div', { className: 'stat-bar-fill', style: { width: `${val}%` } }),
          ]),
          el('strong', { className: 'mono', style: { textAlign: 'right' }, text: val }),
        ]);
      }),
    ]),
  ]);
}
