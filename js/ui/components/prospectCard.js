import { RATING_KEYS, RATING_LABELS } from '../../config/constants.js';
import { el } from '../../core/dom.js';

export function renderProspectCard(scouted) {
  return el('div', { className: 'card stack-sm' }, [
    el('div', { className: 'card-header' }, [
      el('div', {}, [
        el('h2', { className: 'card-title', text: `${scouted.name} (${scouted.position})` }),
        el('div', { className: 'text-muted', style: { fontSize: '0.84rem' }, text: `${scouted.age} anos · ${scouted.origin} · Mock #${scouted.mockRank}` }),
      ]),
      el('span', { className: 'badge', text: `OVR ${scouted.overallRange[0]}–${scouted.overallRange[1]} · POT ${scouted.potentialRange[0]}–${scouted.potentialRange[1]}` }),
    ]),
    el('p', { className: 'text-muted', style: { fontSize: '0.85rem' }, text: `Risco de Scouting: ${scouted.risk}` }),
    ...RATING_KEYS.map((key) => {
      const [lo, hi] = scouted.ratingsRange[key];
      const mid = (lo + hi) / 2;
      return el('div', { className: 'stat-row' }, [
        el('span', { className: 'text-muted', text: RATING_LABELS[key] }),
        el('div', { className: 'stat-bar-track' }, [
          el('div', { className: 'stat-bar-fill', style: { width: `${mid}%` } }),
        ]),
        el('strong', { className: 'mono', style: { textAlign: 'right', fontSize: '0.8rem' }, text: `${lo}–${hi}` }),
      ]);
    }),
  ]);
}
