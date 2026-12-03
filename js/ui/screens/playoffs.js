import { el } from '../../core/dom.js';
import { renderBracket } from '../components/bracket.js';
import { renderGameCard } from '../components/gameCard.js';

export function renderPlayoffsScreen(ctx) {
  const { save, onSeasonAction, onSimSeries, onPlayScheduledGame, onSimScheduledGame, onStartNextSeason } = ctx;
  const { league, meta } = save;
  const teamsById = Object.fromEntries(league.teams.map((t) => [t.id, t]));
  const po = league.playoffs || {};

  const champion = po.championId ? teamsById[po.championId] : null;
  const runnerUp = po.runnerUpId ? teamsById[po.runnerUpId] : null;

  const playinGames = league.schedule.filter((g) => g.phase === 'playin');

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: `Pós-Temporada ${league.seasonYear}` }),
        el('p', { className: 'page-subtitle', text: 'Play-In (7–10) e Playoffs em Melhor de 7 (2-2-1-1-1).' }),
      ]),
      el('div', { className: 'season-controls' }, [
        league.phase === 'playin'
          ? el('button', { type: 'button', className: 'btn btn-primary', text: 'Avançar Play-In (1 Dia)', onClick: () => onSeasonAction('advanceDay') })
          : null,
        league.phase === 'playoffs' || league.phase === 'finals'
          ? el('button', {
              type: 'button',
              className: 'btn btn-primary',
              text: 'Simular Rodada Atual',
              onClick: () => onSeasonAction('simulatePlayoffRound', { round: po.bracket?.currentRound || 1 }),
            })
          : null,
        league.phase === 'offseason'
          ? el('button', {
              type: 'button',
              className: 'btn btn-primary',
              text: `Iniciar Temporada ${league.seasonYear + 1}`,
              onClick: onStartNextSeason,
            })
          : null,
      ]),
    ]),

    champion
      ? el('div', { className: 'card stack-sm', style: { borderColor: 'var(--tier-elite)' } }, [
          el('span', { className: 'hero-badge', text: `🏆 Campeão ${league.seasonYear}` }),
          el('h2', { className: 'page-title', text: `${champion.city} ${champion.name}` }),
          el('p', {
            className: 'text-muted',
            text: `Vice: ${runnerUp?.city || ''} ${runnerUp?.name || ''} · Finals MVP: ${league.awards?.finalsMvp?.name || '—'} (${league.awards?.finalsMvp?.ppg || 0} PPG)`,
          }),
        ])
      : null,

    playinGames.length > 0
      ? el('div', { className: 'card stack-sm' }, [
          el('h2', { className: 'card-title', text: 'Torneio Play-In' }),
          el(
            'div',
            { className: 'grid-3' },
            playinGames.map((g) =>
              renderGameCard(g, teamsById, {
                userTeamId: meta.userTeamId,
                onPlayLive: onPlayScheduledGame,
                onSimGame: onSimScheduledGame,
              })
            )
          ),
        ])
      : null,

    renderBracket(po.bracket, teamsById, {
      userTeamId: meta.userTeamId,
      onSimSeries: (seriesId) => onSimSeries(seriesId),
    }),
  ]);
}
