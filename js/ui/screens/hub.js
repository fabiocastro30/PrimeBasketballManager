import { ECONOMY } from '../../config/constants.js';
import { el } from '../../core/dom.js';
import { formatMoney } from '../../core/format.js';
import { computeAwardsRace } from '../../season/awards.js';
import { getLeaders } from '../../season/stats.js';
import { renderGameCard } from '../components/gameCard.js';
import { renderStandingsTable } from '../components/standingsTable.js';
import { renderOnboardingBanner } from '../onboarding.js';
import { navigate } from '../router.js';

const PHASE_LABELS = {
  preseason: 'Pré-Temporada',
  regular: 'Temporada Regular',
  playin: 'Play-In',
  playoffs: 'Playoffs',
  finals: 'Finais da Liga',
  offseason: 'Offseason (Fim de Temporada)',
};

export function renderHubScreen(ctx) {
  const { save, onSeasonAction, onPlayScheduledGame, onSimScheduledGame, onStartNextSeason } = ctx;
  const { league, meta } = save;
  const teamsById = Object.fromEntries(league.teams.map((t) => [t.id, t]));
  const userTeam = teamsById[meta.userTeamId];

  const allStandings = [...(league.standings?.East || []), ...(league.standings?.West || [])];
  const userRow = allStandings.find((r) => r.teamId === userTeam.id);

  const nextUserGame = league.schedule.find(
    (g) => g.status === 'scheduled' && (g.homeTeamId === userTeam.id || g.awayTeamId === userTeam.id)
  );
  const recentUserGames = league.schedule
    .filter((g) => g.status === 'final' && (g.homeTeamId === userTeam.id || g.awayTeamId === userTeam.id))
    .slice(-5)
    .reverse();

  const leadersPpg = getLeaders(league, { category: 'ppg', pageSize: 5 }).items;
  const race = computeAwardsRace(league);

  const controls = [];
  if (league.phase === 'offseason') {
    controls.push(
      el('button', {
        type: 'button',
        className: 'btn btn-primary',
        text: `Iniciar Temporada ${league.seasonYear + 1}`,
        onClick: onStartNextSeason,
      })
    );
  } else {
    controls.push(
      el('button', { type: 'button', className: 'btn btn-primary', text: 'Avançar 1 Dia', onClick: () => onSeasonAction('advanceDay') }),
      el('button', { type: 'button', className: 'btn', text: 'Simular Semana', onClick: () => onSeasonAction('simulateWeek') }),
      el('button', { type: 'button', className: 'btn', text: 'Próx. Meu Jogo', onClick: () => onSeasonAction('simulateNextUserGame') }),
      league.phase === 'regular'
        ? el('button', {
            type: 'button',
            className: 'btn',
            text: 'Simular Fim da Regular',
            onClick: () => onSeasonAction('simulateToEndOfRegular', { pauseOnUserGame: false }),
          })
        : null
    );
  }

  return el('section', { className: 'stack-md' }, [
    renderOnboardingBanner(() => navigate('league')),
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: `${meta.name} · ${league.seasonYear}` }),
        el('p', {
          className: 'page-subtitle',
          text: `${PHASE_LABELS[league.phase] || league.phase} · Data: ${league.calendar?.currentDate || '—'}`,
        }),
      ]),
      el('div', { className: 'season-controls' }, controls),
    ]),

    el('div', { className: 'grid-3' }, [
      el('div', { className: 'card kpi' }, [
        el('span', { className: 'kpi-label', text: 'Sua Campanha' }),
        el('span', {
          className: 'kpi-value',
          text: userRow ? `${userRow.w}-${userRow.l} (#${userRow.seed} ${userTeam.conference === 'East' ? 'Leste' : 'Oeste'})` : '0-0',
        }),
        el('span', { className: 'text-muted', style: { fontSize: '0.82rem' }, text: `${userTeam.city} ${userTeam.name}` }),
      ]),
      el('div', { className: 'card kpi' }, [
        el('span', { className: 'kpi-label', text: 'Folha / Cap Space' }),
        el('span', { className: 'kpi-value', text: formatMoney(userTeam.finance.payroll) }),
        el('span', {
          className: userTeam.finance.capSpace < 0 ? 'text-danger' : 'text-success',
          style: { fontSize: '0.82rem' },
          text: `Cap: ${formatMoney(userTeam.finance.capSpace)} (Limite ${formatMoney(ECONOMY.SALARY_CAP)})`,
        }),
      ]),
      el('div', { className: 'card kpi' }, [
        el('span', { className: 'kpi-label', text: 'Corrida MVP' }),
        el('span', { className: 'kpi-value', text: race.mvp[0]?.name || '—' }),
        el('span', {
          className: 'text-muted',
          style: { fontSize: '0.82rem' },
          text: race.mvp[0] ? `${race.mvp[0].ppg} PPG · ${race.mvp[0].rpg} REB · ${race.mvp[0].apg} AST` : 'Aguardando jogos',
        }),
      ]),
    ]),

    el('div', { className: 'grid-2' }, [
      el('div', { className: 'card stack-sm' }, [
        el('div', { className: 'card-header' }, [
          el('h2', { className: 'card-title', text: 'Próximo Jogo' }),
          el('button', { type: 'button', className: 'btn btn-sm', text: 'Calendário', onClick: () => navigate('calendar') }),
        ]),
        nextUserGame
          ? renderGameCard(nextUserGame, teamsById, {
              userTeamId: userTeam.id,
              onPlayLive: onPlayScheduledGame,
              onSimGame: onSimScheduledGame,
            })
          : el('p', { className: 'text-muted', text: 'Nenhum jogo pendente para sua franquia nesta fase.' }),
        el('h3', { className: 'kpi-label', style: { marginTop: '0.6rem' }, text: 'Últimos Resultados' }),
        ...(recentUserGames.length
          ? recentUserGames.map((g) => renderGameCard(g, teamsById, { userTeamId: userTeam.id }))
          : [el('p', { className: 'text-muted', style: { fontSize: '0.84rem' }, text: 'Nenhuma partida disputada ainda.' })]),
      ]),

      el('div', { className: 'card stack-sm' }, [
        el('div', { className: 'card-header' }, [
          el('h2', { className: 'card-title', text: 'Líderes de Pontos (PPG)' }),
          el('button', { type: 'button', className: 'btn btn-sm', text: 'Ver Todos', onClick: () => navigate('leaders') }),
        ]),
        ...(leadersPpg.length
          ? leadersPpg.map((p, idx) =>
              el(
                'div',
                {
                  className: 'game-chip clickable',
                  onClick: () => navigate('player', p.playerId),
                },
                [
                  el('span', { text: `${idx + 1}. ${p.name} (${p.teamId})` }),
                  el('strong', { className: 'mono', text: `${p.ppg.toFixed(1)} PPG` }),
                ]
              )
            )
          : [el('p', { className: 'text-muted', style: { fontSize: '0.84rem' }, text: 'Estatísticas aparecerão após os primeiros jogos.' })]),
      ]),
    ]),

    el('div', { className: 'grid-2' }, [
      el('div', { className: 'stack-sm' }, [
        el('div', { className: 'card-header' }, [
          el('h2', { className: 'card-title', text: 'Conferência Leste (Top 8)' }),
          el('button', { type: 'button', className: 'btn btn-sm', text: 'Tabela Completa', onClick: () => navigate('standings') }),
        ]),
        renderStandingsTable((league.standings?.East || []).slice(0, 8), {
          userTeamId: userTeam.id,
          compact: true,
          onTeamClick: (id) => navigate('team', id),
        }),
      ]),
      el('div', { className: 'stack-sm' }, [
        el('div', { className: 'card-header' }, [
          el('h2', { className: 'card-title', text: 'Conferência Oeste (Top 8)' }),
          el('button', { type: 'button', className: 'btn btn-sm', text: 'Playoffs', onClick: () => navigate('playoffs') }),
        ]),
        renderStandingsTable((league.standings?.West || []).slice(0, 8), {
          userTeamId: userTeam.id,
          compact: true,
          onTeamClick: (id) => navigate('team', id),
        }),
      ]),
    ]),
  ]);
}
