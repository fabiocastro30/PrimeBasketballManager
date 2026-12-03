import { el } from '../../core/dom.js';

export function renderGameCard(game, teamsById, { userTeamId, onPlayLive, onSimGame } = {}) {
  const home = teamsById[game.homeTeamId];
  const away = teamsById[game.awayTeamId];
  const isUser = userTeamId && (game.homeTeamId === userTeamId || game.awayTeamId === userTeamId);
  const isFinal = game.status === 'final' && game.result;

  return el('div', { className: `game-chip ${isUser ? 'is-user' : ''}` }, [
    el('div', {}, [
      el('div', { style: { fontWeight: '700' }, text: `${away?.abbr || game.awayTeamId} @ ${home?.abbr || game.homeTeamId}` }),
      el('div', { className: 'text-muted mono', style: { fontSize: '0.75rem' }, text: game.date }),
    ]),
    isFinal
      ? el('div', {
          className: 'mono',
          style: { fontWeight: '800' },
          text: `${game.result.awayScore} - ${game.result.homeScore}`,
        })
      : isUser && (onPlayLive || onSimGame)
      ? el('div', { className: 'row-wrap' }, [
          onPlayLive
            ? el('button', { type: 'button', className: 'btn btn-primary btn-sm', text: 'Ao Vivo', onClick: () => onPlayLive(game) })
            : null,
          onSimGame
            ? el('button', { type: 'button', className: 'btn btn-sm', text: 'Simular', onClick: () => onSimGame(game) })
            : null,
        ])
      : el('span', { className: 'badge', text: 'Agendado' }),
  ]);
}
