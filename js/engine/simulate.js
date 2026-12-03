import { createGameSession } from './game.js';

/**
 * Converte um time da estrutura da Fase 1 (com mapa league.players) para o contrato da engine.
 */
export function buildEngineTeamInput(team, playersMap, tactics = null) {
  return {
    teamId: team.id,
    name: `${team.city} ${team.name}`,
    abbr: team.abbr,
    colors: team.colors,
    tactics: tactics || team.tactics || {
      pace: 5,
      offenseFocus: 'balanced',
      threeRate: 0.42,
      defenseScheme: 'man',
      defenseAggression: 5,
      crashBoards: 5,
      clutchOption: 'auto',
    },
    rotation: team.rotation || null,
    roster: team.roster.map((pid) => playersMap[pid]).filter(Boolean),
  };
}

/**
 * Simula uma partida completa de forma instantânea e determinística.
 */
export function simulateGame({ home, away, seed = 'GAME_DEFAULT', options = {} }) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const session = createGameSession({ home, away, seed, options });
  const result = session.simulateToEnd();
  if (typeof performance !== 'undefined') {
    result.meta.durationMs = Number((performance.now() - t0).toFixed(2));
  }
  return result;
}

/**
 * Hook reservado para a Fase 3 (aplicar resultado da partida à tabela/calendário da temporada).
 */
export function applyGameResultToSeason(league, gameResult) {
  if (!league || !gameResult) return league;
  if (!Array.isArray(league.recentGames)) {
    league.recentGames = [];
  }
  league.recentGames.unshift({
    gameId: gameResult.gameId,
    homeTeamId: gameResult.homeTeamId,
    awayTeamId: gameResult.awayTeamId,
    finalScore: gameResult.finalScore,
  });
  if (league.recentGames.length > 20) {
    league.recentGames.length = 20;
  }
  return league;
}
