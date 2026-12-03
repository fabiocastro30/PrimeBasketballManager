import { AUTOSAVE_ID } from '../config/constants.js';
import { clear, el } from '../core/dom.js';
import { createRandomSeed } from '../core/rng.js';
import { createGameSession } from '../engine/game.js';
import { applyGameResultToSeason, buildEngineTeamInput, simulateGame } from '../engine/simulate.js';
import { generateLeague } from '../generation/league.js';
import {
  buildExportFilename,
  buildSaveObject,
  commitSave,
  listSaves,
  loadSave,
  parseImportedSave,
  removeSave,
  saveToSlot,
  serializeSaveForExport,
} from '../persistence/saves.js';
import { showToast } from './components/toast.js';
import { navigate, parseHash } from './router.js';
import { renderExhibitionScreen } from './screens/exhibition.js';
import { renderGameLiveScreen } from './screens/gameLive.js';
import { renderGameResultScreen } from './screens/gameResult.js';
import { renderHomeScreen } from './screens/home.js';
import { renderLeagueScreen } from './screens/league.js';
import { renderNewLeagueScreen } from './screens/newLeague.js';
import { renderPlayerScreen } from './screens/player.js';
import { renderSavesScreen } from './screens/saves.js';
import { renderTeamDetailScreen } from './screens/teamDetail.js';
import { renderTeamsScreen } from './screens/teams.js';

export async function createApp(rootElement) {
  const state = {
    save: null,
    savesMeta: [],
    activeSession: null,
    lastGameResult: null,
    lastMatchConfig: null,
  };

  function applyTeamTheme(save) {
    const rootStyle = document.documentElement.style;
    if (!save) {
      rootStyle.setProperty('--accent', '#f97316');
      rootStyle.setProperty('--accent-secondary', '#fb923c');
      rootStyle.setProperty('--accent-glow', 'rgba(249, 115, 22, 0.22)');
      return;
    }
    const team = save.league.teams.find((t) => t.id === save.meta.userTeamId);
    if (team) {
      rootStyle.setProperty('--accent', team.colors.primary);
      rootStyle.setProperty('--accent-secondary', team.colors.secondary);
      rootStyle.setProperty('--accent-glow', `${team.colors.primary}38`);
    }
  }

  async function refreshMeta() {
    state.savesMeta = await listSaves();
  }

  async function initSession() {
    await refreshMeta();
    try {
      const auto = await loadSave(AUTOSAVE_ID);
      if (auto) {
        state.save = auto;
        applyTeamTheme(auto);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function downloadFile(filename, content) {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const actions = {
    async onCreateLeague({ name, seed, userTeamId }) {
      const league = generateLeague(seed);
      const saveObj = buildSaveObject({ name, seed, userTeamId, league });
      state.save = await commitSave(saveObj, AUTOSAVE_ID);
      applyTeamTheme(state.save);
      await refreshMeta();
      showToast(`Liga "${state.save.meta.name}" criada e salva!`, 'success');
      navigate('league');
    },

    async onContinue() {
      if (!state.save) {
        const auto = await loadSave(AUTOSAVE_ID);
        if (!auto) {
          showToast('Nenhum autosave encontrado.', 'error');
          return;
        }
        state.save = auto;
        applyTeamTheme(auto);
      }
      navigate('league');
    },

    async onSaveToSlot(slotId) {
      if (!state.save) return;
      await saveToSlot(slotId, state.save);
      await refreshMeta();
      showToast('Save gravado no slot com sucesso!', 'success');
      render();
    },

    async onLoadSave(id) {
      try {
        const loaded = await loadSave(id);
        if (!loaded) {
          showToast('Save não encontrado.', 'error');
          return;
        }
        state.save = await commitSave(loaded, AUTOSAVE_ID);
        applyTeamTheme(state.save);
        await refreshMeta();
        showToast(`Liga "${state.save.meta.name}" carregada!`, 'success');
        navigate('league');
      } catch (err) {
        showToast(err.message, 'error');
      }
    },

    async onDeleteSave(id) {
      await removeSave(id);
      if (id === AUTOSAVE_ID) {
        state.save = null;
        applyTeamTheme(null);
      }
      await refreshMeta();
      showToast('Save excluído.', 'info');
      render();
    },

    async onExportSave(id) {
      try {
        const target = id === AUTOSAVE_ID && state.save ? state.save : await loadSave(id);
        if (!target) {
          showToast('Nada para exportar.', 'error');
          return;
        }
        downloadFile(buildExportFilename(target), serializeSaveForExport(target));
        showToast('Arquivo .json exportado!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    },

    async onImportFile(file) {
      try {
        const text = await file.text();
        const imported = parseImportedSave(text);
        state.save = await commitSave(imported, AUTOSAVE_ID);
        applyTeamTheme(state.save);
        await refreshMeta();
        showToast(`Save "${state.save.meta.name}" importado!`, 'success');
        navigate('league');
      } catch (err) {
        showToast(err.message || 'Falha ao importar arquivo.', 'error', 4500);
      }
    },

    async onStartExhibition({ homeTeamId, awayTeamId, mode, seed, arcadeIntensity }) {
      const homeTeam = state.save.league.teams.find((t) => t.id === homeTeamId);
      const awayTeam = state.save.league.teams.find((t) => t.id === awayTeamId);
      const homeInput = buildEngineTeamInput(homeTeam, state.save.league.players);
      const awayInput = buildEngineTeamInput(awayTeam, state.save.league.players);

      state.lastMatchConfig = { homeTeamId, awayTeamId, mode, arcadeIntensity };

      if (mode === 'fast') {
        const result = simulateGame({
          home: homeInput,
          away: awayInput,
          seed,
          options: { arcadeIntensity },
        });
        state.lastGameResult = result;
        applyGameResultToSeason(state.save.league, result);
        state.save = await commitSave(state.save, AUTOSAVE_ID);
        navigate('game-result');
      } else {
        state.activeSession = createGameSession({
          home: homeInput,
          away: awayInput,
          seed,
          options: { arcadeIntensity },
        });
        navigate('game-live');
      }
    },

    async onFinishLiveGame(result) {
      state.lastGameResult = result;
      state.activeSession = null;
      applyGameResultToSeason(state.save.league, result);
      state.save = await commitSave(state.save, AUTOSAVE_ID);
      navigate('game-result');
    },

    async onRematch() {
      if (!state.lastMatchConfig) return navigate('exhibition');
      await actions.onStartExhibition({
        ...state.lastMatchConfig,
        seed: createRandomSeed(),
      });
    },

    onExportGameResult() {
      if (!state.lastGameResult) return;
      downloadFile(
        `pbm-boxscore-${state.lastGameResult.gameId}.json`,
        JSON.stringify(state.lastGameResult, null, 2)
      );
      showToast('Box score exportado em .json!', 'success');
    },
  };

  function renderTopbar(activeRoute) {
    const navItems = [
      { route: 'home', label: 'Início', always: true },
      { route: 'league', label: 'Hub', requiresSave: true },
      { route: 'exhibition', label: 'Amistoso', requiresSave: true },
      { route: 'teams', label: 'Times', requiresSave: true },
      { route: 'team', label: 'Meu Time', requiresSave: true, param: state.save?.meta.userTeamId },
      { route: 'saves', label: 'Saves', always: true },
    ];

    return el('header', { className: 'topbar' }, [
      el('div', { className: 'topbar-inner' }, [
        el('a', { href: '#/home', className: 'brand' }, [
          el('div', { className: 'brand-mark', text: 'PBM' }),
          el('span', { text: 'Prime Basketball Manager' }),
        ]),
        el(
          'nav',
          { className: 'nav-links' },
          navItems
            .filter((item) => item.always || (item.requiresSave && state.save))
            .map((item) =>
              el('a', {
                href: item.param ? `#/${item.route}/${item.param}` : `#/${item.route}`,
                className: `nav-link ${activeRoute === item.route ? 'active' : ''}`,
                text: item.label,
              })
            )
        ),
      ]),
    ]);
  }

  function render() {
    const { route, param } = parseHash();
    const autosaveMeta = state.savesMeta.find((m) => m.id === AUTOSAVE_ID) || null;

    const ctx = {
      save: state.save,
      savesMeta: state.savesMeta,
      autosaveMeta,
      activeSession: state.activeSession,
      lastGameResult: state.lastGameResult,
      ...actions,
    };

    const requiresSave = ['league', 'teams', 'team', 'player', 'exhibition', 'game-live', 'game-result'].includes(route);
    let view;
    if (requiresSave && !state.save) {
      view = renderHomeScreen(ctx);
    } else if (route === 'new-league') {
      view = renderNewLeagueScreen(ctx);
    } else if (route === 'league') {
      view = renderLeagueScreen(ctx);
    } else if (route === 'exhibition') {
      view = renderExhibitionScreen(ctx);
    } else if (route === 'game-live') {
      view = renderGameLiveScreen(ctx);
    } else if (route === 'game-result') {
      view = renderGameResultScreen(ctx);
    } else if (route === 'teams') {
      view = renderTeamsScreen(ctx);
    } else if (route === 'team') {
      view = renderTeamDetailScreen(ctx, param);
    } else if (route === 'player') {
      view = renderPlayerScreen(ctx, param);
    } else if (route === 'saves') {
      view = renderSavesScreen(ctx);
    } else {
      view = renderHomeScreen(ctx);
    }

    clear(rootElement);
    rootElement.appendChild(renderTopbar(route));
    rootElement.appendChild(el('main', { className: 'main-container' }, [view]));
  }

  window.addEventListener('hashchange', render);
  await initSession();
  render();
}
