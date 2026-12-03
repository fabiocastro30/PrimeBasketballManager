import { el } from '../../core/dom.js';
import { loadAudioPrefs, playGameSound, saveAudioPrefs } from '../../visual/audio.js';
import { shouldAnimateEffects } from '../../visual/effects.js';
import { mapEngineEventToVisual } from '../../visual/visualEvents.js';
import { navigate } from '../router.js';

function formatClock(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatPeriod(period) {
  return period <= 4 ? `Q${period}` : `OT${period - 4}`;
}

export function renderGameLiveScreen(ctx) {
  const { activeSession, onFinishLiveGame } = ctx;
  if (!activeSession) {
    return el('div', { className: 'card stack-sm' }, [
      el('p', { text: 'Nenhuma partida ao vivo em andamento.' }),
      el('button', { type: 'button', className: 'btn btn-primary', text: 'Configurar Amistoso', onClick: () => navigate('exhibition') }),
    ]);
  }

  let paused = false;
  let speed = 1;
  let activeTab = 'feed';
  let timerId = null;
  let lastProcessedEventCount = activeSession.state.events.length;
  let activeBanner = null;
  let buzzerFlash = false;

  const container = el('section', { className: 'stack-md' });

  function getIntervalMs() {
    if (speed === 4) return 110;
    if (speed === 2) return 260;
    return 520;
  }

  function stopLoop() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function processNewVisualEvents(events) {
    if (events.length <= lastProcessedEventCount) return;
    const slice = events.slice(lastProcessedEventCount);
    lastProcessedEventCount = events.length;

    const animOk = shouldAnimateEffects();
    for (const ev of slice) {
      const vis = mapEngineEventToVisual(ev);
      if (!vis) continue;
      if (vis.sound && speed <= 2) {
        playGameSound(vis.sound);
      }
      if (vis.bannerText) {
        activeBanner = vis.bannerText;
      }
      if (vis.isBuzzer && animOk) {
        buzzerFlash = true;
      }
    }

    const s = activeSession.state;
    if (s.home.currentRun >= 8) {
      activeBanner = `🔥 SEQUÊNCIA DE ${s.home.currentRun}–0 PARA ${s.home.abbr}!`;
    } else if (s.away.currentRun >= 8) {
      activeBanner = `🔥 SEQUÊNCIA DE ${s.away.currentRun}–0 PARA ${s.away.abbr}!`;
    }
  }

  function startLoop() {
    stopLoop();
    if (paused || activeSession.state.status === 'final') return;
    timerId = setInterval(() => {
      if (!document.body.contains(container)) {
        stopLoop();
        return;
      }
      activeSession.advance();
      processNewVisualEvents(activeSession.state.events);
      draw();
      if (activeSession.state.status === 'final') {
        stopLoop();
        onFinishLiveGame(activeSession.result);
      }
    }, getIntervalMs());
  }

  function skipCurrentPeriod() {
    const startPeriod = activeSession.state.clock.period;
    while (activeSession.state.status === 'live' && activeSession.state.clock.period === startPeriod) {
      activeSession.advance();
    }
    lastProcessedEventCount = activeSession.state.events.length;
    draw();
    if (activeSession.state.status === 'final') {
      stopLoop();
      onFinishLiveGame(activeSession.result);
    }
  }

  function simulateRest() {
    stopLoop();
    const res = activeSession.simulateToEnd();
    onFinishLiveGame(res);
  }

  function renderTeamBlock(team, isHome, hasBall) {
    const momPct = Math.min(100, Math.max(0, ((team.momentum + 10) / 20) * 100));
    return el('div', { className: `scoreboard-team ${isHome ? 'home' : 'away'}` }, [
      isHome ? el('div', { className: 'team-crest', text: team.abbr, style: { backgroundColor: team.colors.primary, color: '#090d16' } }) : null,
      el('div', { style: { flex: '1' } }, [
        el('div', { style: { fontWeight: '800', fontSize: '0.95rem' }, text: `${hasBall ? '🏀 ' : ''}${team.name}` }),
        el('div', { className: 'text-muted', style: { fontSize: '0.78rem' }, text: `Faltas: ${team.teamFouls} · Tempos: ${team.timeouts}` }),
        el('div', { className: 'momentum-track', title: `Momentum: ${team.momentum}` }, [
          el('div', { className: 'momentum-fill', style: { width: `${momPct}%`, backgroundColor: team.colors.primary } }),
        ]),
      ]),
      el('div', { className: 'scoreboard-score', text: team.score }),
      !isHome ? el('div', { className: 'team-crest', text: team.abbr, style: { backgroundColor: team.colors.primary, color: '#090d16' } }) : null,
    ]);
  }

  function renderFeed(events) {
    const visible = events
      .filter((e) => e.type !== 'possession_start' && e.text)
      .slice(-60)
      .reverse();

    if (!visible.length) {
      return el('div', { className: 'card text-muted', text: 'Bola ao alto! Aguardando primeiro lance...' });
    }

    return el(
      'div',
      { className: 'card pbp-feed', 'aria-live': 'polite' },
      visible.map((ev) => {
        const cls = ev.becameHot || ev.buzzerBeater
          ? 'is-highlight'
          : ev.pointsDelta > 0
          ? 'is-score'
          : ev.type === 'turnover'
          ? 'is-turnover'
          : '';
        return el('div', { className: `pbp-item ${cls}` }, [
          el('span', { className: 'pbp-time', text: `${formatPeriod(ev.period)} ${formatClock(ev.clockSecondsLeft)}` }),
          el('span', { className: 'pbp-score', text: `${ev.homeScore}-${ev.awayScore}` }),
          el('span', { text: ev.text }),
        ]);
      })
    );
  }

  function renderLineups(s) {
    const renderSide = (team) =>
      el('div', { className: 'card stack-sm' }, [
        el('h3', { className: 'card-title', text: `${team.name} — Em Quadra` }),
        ...team.lineup.map((p) =>
          el('div', { className: 'row-wrap', style: { justifyContent: 'space-between', fontSize: '0.86rem' } }, [
            el('span', { text: `${p.position} · ${p.name}${p.hot ? ' 🔥' : ''}` }),
            el('span', { className: 'mono text-muted', text: `Fad: ${p.stamina}% · PF: ${p.fouls}` }),
          ])
        ),
      ]);

    return el('div', { className: 'grid-2' }, [renderSide(s.home), renderSide(s.away)]);
  }

  function draw() {
    const s = activeSession.state;
    const isClutch =
      (s.clock.period === 4 && s.clock.secondsLeft <= 300 && Math.abs(s.home.score - s.away.score) <= 5) ||
      s.clock.period > 4;
    const animOk = shouldAnimateEffects();
    const audioPrefs = loadAudioPrefs();

    const sbClasses = ['scoreboard'];
    if (isClutch && animOk) sbClasses.push('clutch-active');
    if (buzzerFlash && animOk) sbClasses.push('buzzer-flash');
    buzzerFlash = false;

    container.replaceChildren(
      el('div', { className: sbClasses.join(' '), 'aria-live': 'polite' }, [
        renderTeamBlock(s.home, true, s.clock.possession === 'home'),
        el('div', { className: 'scoreboard-clock' }, [
          el('span', { className: 'badge', text: isClutch ? `${formatPeriod(s.clock.period)} · CLUTCH` : formatPeriod(s.clock.period) }),
          el('span', { className: 'clock-time', text: formatClock(s.clock.secondsLeft) }),
          el('span', { className: 'text-muted mono', style: { fontSize: '0.75rem' }, text: `Posse #${s.possessionIndex}` }),
        ]),
        renderTeamBlock(s.away, false, s.clock.possession === 'away'),
      ]),

      activeBanner && animOk ? el('div', { className: 'run-banner', text: activeBanner }) : null,

      el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
        el('div', { className: 'row-wrap' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            text: paused ? 'Retomar' : 'Pausar',
            onClick: () => {
              paused = !paused;
              if (paused) stopLoop();
              else startLoop();
              draw();
            },
          }),
          ...[1, 2, 4].map((spd) =>
            el('button', {
              type: 'button',
              className: `btn btn-sm ${speed === spd ? 'btn-primary' : ''}`,
              text: `${spd}x`,
              onClick: () => {
                speed = spd;
                if (!paused) startLoop();
                draw();
              },
            })
          ),
          el('button', {
            type: 'button',
            className: 'btn btn-sm',
            text: audioPrefs.muted ? '🔇 Som' : '🔊 Som',
            onClick: () => {
              audioPrefs.muted = !audioPrefs.muted;
              saveAudioPrefs(audioPrefs);
              if (!audioPrefs.muted) playGameSound('swish');
              draw();
            },
          }),
        ]),
        el('div', { className: 'row-wrap' }, [
          el('button', { type: 'button', className: 'btn btn-sm', text: 'Pular Período', onClick: skipCurrentPeriod }),
          el('button', { type: 'button', className: 'btn btn-sm', text: 'Simular até o Fim', onClick: simulateRest }),
        ]),
      ]),

      el('div', { className: 'tabs' }, [
        ['feed', 'Lances (Play-by-Play)'],
        ['lineups', 'Quintetos em Quadra'],
      ].map(([key, label]) =>
        el('button', {
          type: 'button',
          className: `tab-btn ${activeTab === key ? 'active' : ''}`,
          text: label,
          onClick: () => {
            activeTab = key;
            draw();
          },
        })
      )),

      activeTab === 'feed' ? renderFeed(s.events) : renderLineups(s)
    );
  }

  draw();
  startLoop();
  return container;
}
