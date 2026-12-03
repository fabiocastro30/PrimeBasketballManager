import { AUTOSAVE_ID } from '../config/constants.js';
import { clear, el } from '../core/dom.js';
import {
  executeDraftPick,
  initDraftSession,
  simulateRemainingDraft,
  simulateUntilUserPick,
} from '../draft/draft.js';
import { createRandomSeed } from '../core/rng.js';
import { createGameSession } from '../engine/game.js';
import { applyGameResultToSeason, buildEngineTeamInput, simulateGame } from '../engine/simulate.js';
import { generateLeague } from '../generation/league.js';
import { runAiFreeAgencyDay, signFreeAgent, waivePlayer } from '../gm/freeagency.js';
import { validateTeamRotation } from '../gm/rotation.js';
import { executeTrade } from '../gm/trade.js';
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
import {
  applyFinalGameToLeague,
  ensureSeasonInitialized,
  simulateScheduledGame,
  startNextSeason,
} from '../season/state.js';
import { runWorkerAction } from '../season/worker/workerHelpers.js';
import { showProgressModal } from './components/progressModal.js';
import { showToast } from './components/toast.js';
import { openCommandPalette } from './commandPalette.js';
import { navigate, parseHash } from './router.js';
import { registerGlobalShortcuts } from './shortcuts.js';
import { renderAwardsScreen } from './screens/awards.js';
import { renderCalendarScreen } from './screens/calendar.js';
import { renderCareerScreen } from './screens/career.js';
import { renderDevelopmentScreen } from './screens/development.js';
import { renderDraftScreen } from './screens/draft.js';
import { renderExhibitionScreen } from './screens/exhibition.js';
import { renderFinancesScreen } from './screens/finances.js';
import { renderFreeAgencyScreen } from './screens/freeAgency.js';
import { renderGameLiveScreen } from './screens/gameLive.js';
import { renderGameResultScreen } from './screens/gameResult.js';
import { renderHelpScreen } from './screens/help.js';
import { renderHistoryScreen } from './screens/history.js';
import { renderHofScreen } from './screens/hof.js';
import { renderHomeScreen } from './screens/home.js';
import { renderHubScreen } from './screens/hub.js';
import { renderLeadersScreen } from './screens/leaders.js';
import { renderLotteryScreen } from './screens/lottery.js';
import { renderNewLeagueScreen } from './screens/newLeague.js';
import { renderPlayerScreen } from './screens/player.js';
import { renderPlayoffsScreen } from './screens/playoffs.js';
import { renderProspectScreen } from './screens/prospect.js';
import { renderRecordsScreen } from './screens/records.js';
import { renderRosterScreen } from './screens/roster.js';
import { renderSavesScreen } from './screens/saves.js';
import { renderSettingsScreen } from './screens/settings.js';
import { renderStandingsScreen } from './screens/standings.js';
import { renderTacticsScreen } from './screens/tactics.js';
import { renderTeamDetailScreen } from './screens/teamDetail.js';
import { renderTeamsScreen } from './screens/teams.js';
import { renderTradeScreen } from './screens/trade.js';
import { renderTransactionsScreen } from './screens/transactions.js';

export async function createApp(rootElement) {
  const state = {
    save: null,
    savesMeta: [],
    activeSession: null,
    activeScheduledGame: null,
    lastGameResult: null,
    lastMatchConfig: null,
    isBusy: false,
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
        ensureSeasonInitialized(auto.league, auto.meta.seed);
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
      ensureSeasonInitialized(league, seed);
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
        ensureSeasonInitialized(loaded.league, loaded.meta.seed);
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
        ensureSeasonInitialized(imported.league, imported.meta.seed);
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
      if (state.activeScheduledGame) {
        applyFinalGameToLeague(state.save.league, state.activeScheduledGame, result, {
          userTeamId: state.save.meta.userTeamId,
          seed: state.save.meta.seed,
        });
        state.activeScheduledGame = null;
      } else {
        applyGameResultToSeason(state.save.league, result);
      }
      state.save = await commitSave(state.save, AUTOSAVE_ID);
      navigate('game-result');
    },

    async onSeasonAction(action, extra = {}) {
      if (!state.save || state.isBusy) return;
      state.isBusy = true;

      const payload = {
        userTeamId: state.save.meta.userTeamId,
        seed: state.save.meta.seed,
        pauseOnUserGame: extra.pauseOnUserGame ?? true,
        ...extra,
      };

      const isLongBatch = action === 'simulateToEndOfRegular' || action === 'simulateWeek' || action === 'simulateNextUserGame';

      try {
        let batchResult;
        if (isLongBatch && typeof Worker !== 'undefined') {
          batchResult = await runSeasonBatchInWorker(action, state.save.league, payload);
          if (batchResult.league) {
            state.save.league = batchResult.league;
          }
        } else {
          batchResult = { result: runWorkerAction(action, state.save.league, payload) };
        }

        state.save = await commitSave(state.save, AUTOSAVE_ID);
        await refreshMeta();

        if (batchResult?.result?.status === 'paused_user_game') {
          showToast('Jogo da sua franquia hoje! Escolha "Ao Vivo" ou "Simular".', 'info');
        } else if (state.save.league.phase === 'offseason') {
          showToast('Temporada encerrada! Confira o campeão e os prêmios.', 'success');
        }
        render();
      } catch (err) {
        showToast(err?.message || 'Erro ao simular temporada.', 'error');
      } finally {
        state.isBusy = false;
      }
    },

    async onSimSeries(seriesId) {
      await actions.onSeasonAction('simulateSeries', { seriesId });
    },

    onPlayScheduledGame(game) {
      const homeTeam = state.save.league.teams.find((t) => t.id === game.homeTeamId);
      const awayTeam = state.save.league.teams.find((t) => t.id === game.awayTeamId);
      state.activeScheduledGame = game;
      state.activeSession = createGameSession({
        home: buildEngineTeamInput(homeTeam, state.save.league.players),
        away: buildEngineTeamInput(awayTeam, state.save.league.players),
        seed: `${state.save.meta.seed}::${state.save.league.seasonYear}::${game.id}`,
        options: { gameId: game.id },
      });
      navigate('game-live');
    },

    async onSimScheduledGame(game) {
      if (state.isBusy) return;
      state.isBusy = true;
      try {
        const res = simulateScheduledGame(state.save.league, game, state.save.meta.seed);
        applyFinalGameToLeague(state.save.league, game, res, {
          userTeamId: state.save.meta.userTeamId,
          seed: state.save.meta.seed,
        });
        state.lastGameResult = res;
        state.save = await commitSave(state.save, AUTOSAVE_ID);
        showToast(`Placar final: ${res.finalScore.home} x ${res.finalScore.away}`, 'success');
        render();
      } finally {
        state.isBusy = false;
      }
    },

    async onStartNextSeason() {
      if (!state.save || state.isBusy) return;
      state.isBusy = true;
      try {
        startNextSeason(state.save.league, { seed: state.save.meta.seed });
        state.save = await commitSave(state.save, AUTOSAVE_ID);
        await refreshMeta();
        showToast(`Temporada ${state.save.league.seasonYear} iniciada!`, 'success');
        render();
      } finally {
        state.isBusy = false;
      }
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

    async onToggleTradeBlock(playerId) {
      if (!state.save) return;
      const team = state.save.league.teams.find((t) => t.id === state.save.meta.userTeamId);
      team.tradeBlock = team.tradeBlock || [];
      if (team.tradeBlock.includes(playerId)) {
        team.tradeBlock = team.tradeBlock.filter((id) => id !== playerId);
      } else {
        team.tradeBlock.push(playerId);
      }
      state.save = await commitSave(state.save, AUTOSAVE_ID);
      render();
    },

    async onWaivePlayer(playerId) {
      try {
        waivePlayer(state.save.league, state.save.meta.userTeamId, playerId);
        state.save = await commitSave(state.save, AUTOSAVE_ID);
        showToast('Jogador dispensado.', 'info');
        render();
      } catch (err) {
        showToast(err.message, 'error');
      }
    },

    async onSaveTacticsAndRotation(tactics, rotation) {
      const team = state.save.league.teams.find((t) => t.id === state.save.meta.userTeamId);
      const check = validateTeamRotation({ ...team, rotation }, state.save.league.players);
      if (!check.valid) {
        showToast(check.errors[0], 'error');
        return;
      }
      team.tactics = tactics;
      team.rotation = rotation;
      state.save = await commitSave(state.save, AUTOSAVE_ID);
      showToast('Táticas e rotação salvas!', 'success');
      render();
    },

    async onExecuteTrade(offer) {
      try {
        executeTrade(state.save.league, offer);
        state.save = await commitSave(state.save, AUTOSAVE_ID);
        showToast('Troca concluída com sucesso!', 'success');
        render();
      } catch (err) {
        showToast(err.message, 'error');
      }
    },

    async onSignFreeAgent(playerId, contractOpts) {
      try {
        const signed = signFreeAgent(state.save.league, state.save.meta.userTeamId, playerId, contractOpts);
        state.save = await commitSave(state.save, AUTOSAVE_ID);
        showToast(`${signed.name} contratado!`, 'success');
        render();
      } catch (err) {
        showToast(err.message, 'error');
      }
    },

    async onAdvanceFaDay() {
      if (!state.save) return;
      runAiFreeAgencyDay(state.save.league, {
        userTeamId: state.save.meta.userTeamId,
        seed: state.save.meta.seed,
      });
      state.save = await commitSave(state.save, AUTOSAVE_ID);
      showToast(`Dia ${state.save.league.freeAgency.day} da Free Agency.`, 'info');
      render();
    },

    async onRunLottery() {
      initDraftSession(state.save.league, state.save.meta.seed);
      state.save = await commitSave(state.save, AUTOSAVE_ID);
      showToast('Loteria do Draft sorteada!', 'success');
      render();
    },

    async onInitDraft() {
      initDraftSession(state.save.league, state.save.meta.seed);
      state.save = await commitSave(state.save, AUTOSAVE_ID);
      render();
    },

    async onDraftPick(prospectId) {
      try {
        const picked = executeDraftPick(state.save.league, prospectId);
        state.save = await commitSave(state.save, AUTOSAVE_ID);
        showToast(`Selecionado: ${picked.name} (${picked.position})!`, 'success');
        render();
      } catch (err) {
        showToast(err.message, 'error');
      }
    },

    async onSimUntilUserPick() {
      simulateUntilUserPick(state.save.league, state.save.meta.userTeamId, state.save.meta.seed);
      state.save = await commitSave(state.save, AUTOSAVE_ID);
      render();
    },

    async onSimRemainingDraft() {
      simulateRemainingDraft(state.save.league, state.save.meta.seed);
      state.save = await commitSave(state.save, AUTOSAVE_ID);
      showToast('Draft concluído!', 'success');
      render();
    },
  };

  function runSeasonBatchInWorker(action, league, payload) {
    return new Promise((resolve, reject) => {
      let worker;
      try {
        worker = new Worker('./js/season/worker/seasonWorker.js', { type: 'module' });
      } catch {
        const result = runWorkerAction(action, league, payload);
        resolve({ league, result });
        return;
      }

      const modal = showProgressModal({
        title: 'Simulando Temporada...',
        onCancel: () => {
          worker.postMessage({ type: 'CANCEL' });
        },
      });

      worker.onmessage = (e) => {
        const msg = e.data || {};
        if (msg.type === 'PROGRESS') {
          modal.update(msg.completed, msg.total, msg.currentDate);
        } else if (msg.type === 'DONE') {
          modal.close();
          worker.terminate();
          resolve({ league: msg.league, result: msg.result });
        } else if (msg.type === 'ERROR') {
          modal.close();
          worker.terminate();
          reject(new Error(msg.message));
        }
      };

      worker.onerror = () => {
        modal.close();
        worker.terminate();
        const result = runWorkerAction(action, league, payload);
        resolve({ league, result });
      };

      worker.postMessage({ type: 'RUN_BATCH', action, league, payload });
    });
  }

  function renderTopbar(activeRoute) {
    const navItems = [
      { route: 'home', label: 'Início', always: true },
      { route: 'league', label: 'Hub', requiresSave: true },
      { route: 'roster', label: 'Elenco', requiresSave: true },
      { route: 'tactics', label: 'Táticas', requiresSave: true },
      { route: 'finances', label: 'Finanças', requiresSave: true },
      { route: 'trade', label: 'Trocas', requiresSave: true },
      { route: 'free-agency', label: 'Free Agency', requiresSave: true },
      { route: 'transactions', label: 'Transações', requiresSave: true },
      { route: 'calendar', label: 'Calendário', requiresSave: true },
      { route: 'standings', label: 'Tabela', requiresSave: true },
      { route: 'leaders', label: 'Líderes', requiresSave: true },
      { route: 'playoffs', label: 'Playoffs', requiresSave: true },
      { route: 'lottery', label: 'Loteria', requiresSave: true },
      { route: 'draft', label: 'Draft', requiresSave: true },
      { route: 'development', label: 'Evolução', requiresSave: true },
      { route: 'awards', label: 'Prêmios', requiresSave: true },
      { route: 'records', label: 'Recordes', requiresSave: true },
      { route: 'hof', label: 'HOF', requiresSave: true },
      { route: 'history', label: 'Histórico', requiresSave: true },
      { route: 'exhibition', label: 'Amistoso', requiresSave: true },
      { route: 'teams', label: 'Times', requiresSave: true },
      { route: 'saves', label: 'Saves', always: true },
      { route: 'settings', label: 'Config', always: true },
      { route: 'help', label: 'Ajuda', always: true },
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
          [
            ...navItems
              .filter((item) => item.always || (item.requiresSave && state.save))
              .map((item) =>
                el('a', {
                  href: item.param ? `#/${item.route}/${item.param}` : `#/${item.route}`,
                  className: `nav-link ${activeRoute === item.route ? 'active' : ''}`,
                  text: item.label,
                })
              ),
            el('button', {
              type: 'button',
              className: 'btn btn-sm',
              text: '⌘K',
              title: 'Busca Rápida (Ctrl+K)',
              onClick: () => openCommandPalette({ save: state.save, actions }),
            }),
          ]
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

    const requiresSave = [
      'league', 'roster', 'tactics', 'finances', 'trade', 'free-agency', 'transactions',
      'calendar', 'standings', 'leaders', 'playoffs', 'awards', 'history',
      'lottery', 'draft', 'prospect', 'development', 'records', 'hof', 'career',
      'teams', 'team', 'player', 'exhibition', 'game-live', 'game-result',
    ].includes(route);
    let view;
    if (requiresSave && !state.save) {
      view = renderHomeScreen(ctx);
    } else if (route === 'new-league') {
      view = renderNewLeagueScreen(ctx);
    } else if (route === 'league') {
      view = renderHubScreen(ctx);
    } else if (route === 'roster') {
      view = renderRosterScreen(ctx);
    } else if (route === 'tactics') {
      view = renderTacticsScreen(ctx);
    } else if (route === 'finances') {
      view = renderFinancesScreen(ctx);
    } else if (route === 'trade') {
      view = renderTradeScreen(ctx);
    } else if (route === 'free-agency') {
      view = renderFreeAgencyScreen(ctx);
    } else if (route === 'transactions') {
      view = renderTransactionsScreen(ctx);
    } else if (route === 'calendar') {
      view = renderCalendarScreen(ctx);
    } else if (route === 'standings') {
      view = renderStandingsScreen(ctx);
    } else if (route === 'leaders') {
      view = renderLeadersScreen(ctx);
    } else if (route === 'playoffs') {
      view = renderPlayoffsScreen(ctx);
    } else if (route === 'lottery') {
      view = renderLotteryScreen(ctx);
    } else if (route === 'draft') {
      view = renderDraftScreen(ctx);
    } else if (route === 'prospect') {
      view = renderProspectScreen(ctx, param);
    } else if (route === 'development') {
      view = renderDevelopmentScreen(ctx);
    } else if (route === 'records') {
      view = renderRecordsScreen(ctx);
    } else if (route === 'hof') {
      view = renderHofScreen(ctx);
    } else if (route === 'career') {
      view = renderCareerScreen(ctx, param);
    } else if (route === 'awards') {
      view = renderAwardsScreen(ctx);
    } else if (route === 'history') {
      view = renderHistoryScreen(ctx);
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
    } else if (route === 'settings') {
      view = renderSettingsScreen(ctx);
    } else if (route === 'help') {
      view = renderHelpScreen(ctx);
    } else {
      view = renderHomeScreen(ctx);
    }

    clear(rootElement);
    rootElement.appendChild(renderTopbar(route));
    rootElement.appendChild(el('main', { id: 'main-content', className: 'main-container' }, [view]));
  }

  window.addEventListener('hashchange', render);
  registerGlobalShortcuts({ getSave: () => state.save, actions });
  await initSession();
  render();
}
