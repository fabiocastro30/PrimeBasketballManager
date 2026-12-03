import { el } from '../../core/dom.js';

export function renderTrophyTimeline(history, teamsById) {
  if (!history || history.length === 0) {
    return el('div', { className: 'card text-muted', text: 'Nenhuma temporada arquivada ainda.' });
  }

  return el(
    'div',
    { className: 'row-wrap' },
    history.slice().reverse().map((h) => {
      const champ = teamsById[h.championId];
      return el('div', { className: 'card', style: { minWidth: '180px' } }, [
        el('div', { className: 'kpi-label', text: `Temporada ${h.seasonYear}` }),
        el('div', { className: 'card-title', text: `🏆 ${champ ? `${champ.abbr}` : h.championId}` }),
        el('div', { className: 'text-muted', style: { fontSize: '0.78rem' }, text: `FMVP: ${h.awards?.finalsMvp?.name || '—'}` }),
      ]);
    })
  );
}
