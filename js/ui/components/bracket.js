import { el } from '../../core/dom.js';

export function renderBracket(bracket, teamsById, { userTeamId, onSimSeries } = {}) {
  if (!bracket || !Array.isArray(bracket.series)) {
    return el('div', { className: 'card text-muted', text: 'Bracket dos playoffs ainda não iniciado.' });
  }

  const roundNames = {
    1: '1ª Rodada',
    2: 'Semis de Conferência',
    3: 'Finais de Conferência',
    4: 'Finais da Liga',
  };

  return el('div', { className: 'bracket-grid' }, [
    ...[1, 2, 3, 4].map((r) => {
      const seriesList = bracket.series.filter((s) => s.round === r);
      return el('div', { className: 'bracket-round' }, [
        el('h3', { className: 'kpi-label', text: roundNames[r] }),
        ...seriesList.map((s) => {
          const top = teamsById[s.topTeamId];
          const bot = teamsById[s.bottomTeamId];
          const isUser = userTeamId && (s.topTeamId === userTeamId || s.bottomTeamId === userTeamId);

          return el('div', { className: `series-card ${isUser ? 'is-user' : ''}` }, [
            el('div', { className: `series-row ${s.winnerId === s.topTeamId ? 'is-winner' : ''}` }, [
              el('span', { text: `(${s.topSeed}) ${top?.abbr || s.topTeamId}` }),
              el('span', { className: 'mono', text: s.topWins }),
            ]),
            el('div', { className: `series-row ${s.winnerId === s.bottomTeamId ? 'is-winner' : ''}` }, [
              el('span', { text: `(${s.bottomSeed}) ${bot?.abbr || s.bottomTeamId}` }),
              el('span', { className: 'mono', text: s.bottomWins }),
            ]),
            !s.winnerId && onSimSeries
              ? el('button', {
                  type: 'button',
                  className: 'btn btn-sm',
                  style: { marginTop: '0.25rem' },
                  text: 'Simular Série',
                  onClick: () => onSimSeries(s.id),
                })
              : null,
          ]);
        }),
      ]);
    }),
  ]);
}
