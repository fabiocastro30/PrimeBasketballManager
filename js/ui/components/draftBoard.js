import { el } from '../../core/dom.js';
import { getScoutedProspectView } from '../../draft/prospects.js';
import { navigate } from '../router.js';

export function renderDraftBoard(draft, { userTeamId, teamScouting = 6, seed = 'SCOUT', onPick } = {}) {
  const currentSlot = !draft.completed ? draft.order[draft.currentPickIndex] : null;
  const isUserOnClock = Boolean(currentSlot && currentSlot.ownerTeamId === userTeamId);
  const available = draft.prospects
    .filter((p) => !p.draftedBy)
    .slice(0, 45)
    .map((p) => getScoutedProspectView(p, teamScouting, seed));

  return el('div', { className: 'table-wrap' }, [
    el('table', { className: 'data-table' }, [
      el('thead', {}, [
        el('tr', {}, [
          el('th', { text: 'Mock' }),
          el('th', { text: 'Pos' }),
          el('th', { text: 'Prospecto' }),
          el('th', { text: 'Idade' }),
          el('th', { text: 'OVR (Scout)' }),
          el('th', { text: 'POT (Scout)' }),
          el('th', { text: 'Origem' }),
          el('th', { text: 'Ação' }),
        ]),
      ]),
      el(
        'tbody',
        {},
        available.map((p) =>
          el('tr', {}, [
            el('td', { className: 'mono text-muted', text: `#${p.mockRank}` }),
            el('td', {}, [el('span', { className: 'badge badge-pos', text: p.position })]),
            el('td', {
              className: 'clickable',
              style: { fontWeight: '700' },
              text: p.name,
              onClick: () => navigate('prospect', p.id),
            }),
            el('td', { className: 'mono', text: p.age }),
            el('td', { className: 'mono', text: `${p.overallRange[0]}–${p.overallRange[1]}` }),
            el('td', { className: 'mono text-muted', text: `${p.potentialRange[0]}–${p.potentialRange[1]}` }),
            el('td', { className: 'text-muted', text: p.origin }),
            el('td', {}, [
              onPick
                ? el('button', {
                    type: 'button',
                    className: 'btn btn-primary btn-sm',
                    disabled: !isUserOnClock,
                    text: 'Selecionar',
                    onClick: () => onPick(p.id),
                  })
                : null,
            ]),
          ])
        )
      ),
    ]),
  ]);
}
