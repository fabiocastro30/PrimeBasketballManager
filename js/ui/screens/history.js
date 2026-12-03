import { el } from '../../core/dom.js';
import { renderTrophyTimeline } from '../components/trophyTimeline.js';

export function renderHistoryScreen(ctx) {
  const { save } = ctx;
  const { league } = save;
  const teamsById = Object.fromEntries(league.teams.map((t) => [t.id, t]));
  const history = (league.history || []).slice().reverse();

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: 'Histórico da Liga' }),
        el('p', { className: 'page-subtitle', text: 'Linha do tempo de campeões, MVPs e recordes por temporada.' }),
      ]),
    ]),

    renderTrophyTimeline(league.history || [], teamsById),

    history.length === 0
      ? el('div', { className: 'card text-muted', text: 'Nenhuma temporada arquivada ainda. Conclua as Finais e inicie a próxima temporada para registrar aqui.' })
      : el(
          'div',
          { className: 'stack-md' },
          history.map((h) => {
            const champ = teamsById[h.championId];
            const runner = teamsById[h.runnerUpId];
            const mvp = h.awards?.regularSeason?.mvp;
            const fmvp = h.awards?.finalsMvp;
            const best = h.records?.bestRecord;

            return el('div', { className: 'card stack-sm' }, [
              el('div', { className: 'card-header' }, [
                el('h2', { className: 'card-title', text: `Temporada ${h.seasonYear}` }),
                el('span', { className: 'badge badge-clinch', text: `🏆 ${champ ? `${champ.city} ${champ.name}` : h.championId}` }),
              ]),
              el('div', { className: 'text-muted', style: { fontSize: '0.88rem' } }, [
                el('div', { text: `Vice-campeão: ${runner ? `${runner.city} ${runner.name}` : h.runnerUpId || '—'}` }),
                el('div', { text: `Finals MVP: ${fmvp ? `${fmvp.name} (${fmvp.ppg} PPG)` : '—'}` }),
                el('div', { text: `MVP da Temporada: ${mvp ? `${mvp.name} (${mvp.teamId} · ${mvp.ppg} PPG)` : '—'}` }),
                best ? el('div', { text: `Melhor Campanha: ${best.teamId} (${best.w}-${best.l})` }) : null,
              ]),
            ]);
          })
        ),
  ]);
}
