import { el } from '../../core/dom.js';
import { renderGameCard } from '../components/gameCard.js';

export function renderCalendarScreen(ctx) {
  const { save, onSeasonAction, onPlayScheduledGame, onSimScheduledGame } = ctx;
  const { league, meta } = save;
  const teamsById = Object.fromEntries(league.teams.map((t) => [t.id, t]));

  let onlyUser = true;
  let statusFilter = 'all';

  const container = el('section', { className: 'stack-md' });

  function draw() {
    let games = league.schedule.slice();
    if (onlyUser) {
      games = games.filter((g) => g.homeTeamId === meta.userTeamId || g.awayTeamId === meta.userTeamId);
    } else {
      const cur = league.calendar?.currentDate;
      if (cur) {
        games = games.filter((g) => g.date >= cur).slice(0, 60);
      }
    }
    if (statusFilter !== 'all') {
      games = games.filter((g) => g.status === statusFilter);
    }

    container.replaceChildren(
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { className: 'page-title', text: 'Calendário da Temporada' }),
          el('p', { className: 'page-subtitle', text: `Data atual: ${league.calendar?.currentDate || '—'} · Total de jogos: ${league.schedule.length}` }),
        ]),
        el('div', { className: 'season-controls' }, [
          el('button', { type: 'button', className: 'btn btn-primary btn-sm', text: 'Avançar 1 Dia', onClick: () => onSeasonAction('advanceDay') }),
          el('button', { type: 'button', className: 'btn btn-sm', text: 'Simular Semana', onClick: () => onSeasonAction('simulateWeek') }),
        ]),
      ]),

      el('div', { className: 'row-wrap' }, [
        el('button', {
          type: 'button',
          className: `tab-btn ${onlyUser ? 'active' : ''}`,
          text: 'Só Meu Time',
          onClick: () => {
            onlyUser = true;
            draw();
          },
        }),
        el('button', {
          type: 'button',
          className: `tab-btn ${!onlyUser ? 'active' : ''}`,
          text: 'Todos (Próximos)',
          onClick: () => {
            onlyUser = false;
            draw();
          },
        }),
        el(
          'select',
          {
            className: 'select',
            style: { width: 'auto' },
            value: statusFilter,
            onChange: (e) => {
              statusFilter = e.target.value;
              draw();
            },
          },
          [
            el('option', { value: 'all', text: 'Todos os Status' }),
            el('option', { value: 'scheduled', text: 'Agendados' }),
            el('option', { value: 'final', text: 'Finalizados' }),
          ]
        ),
      ]),

      el(
        'div',
        { className: 'grid-3' },
        games.slice(0, 90).map((g) =>
          renderGameCard(g, teamsById, {
            userTeamId: meta.userTeamId,
            onPlayLive: onPlayScheduledGame,
            onSimGame: onSimScheduledGame,
          })
        )
      )
    );
  }

  draw();
  return container;
}
