import { el } from '../../core/dom.js';
import { createRandomSeed } from '../../core/rng.js';
import { GAME_RULES } from '../../engine/constants.js';
import { navigate } from '../router.js';

export function renderExhibitionScreen(ctx) {
  const { save, onStartExhibition } = ctx;
  const { league, meta } = save;
  const userTeam = league.teams.find((t) => t.id === meta.userTeamId);
  const opponents = league.teams.filter((t) => t.id !== userTeam.id);

  let opponentId = opponents[0].id;
  let venue = 'home';
  let mode = 'live';
  let seed = createRandomSeed();
  let arcadeIntensity = GAME_RULES.DEFAULT_ARCADE_INTENSITY;

  const oppSelect = el(
    'select',
    {
      id: 'ex-opp',
      className: 'select',
      onChange: (e) => {
        opponentId = e.target.value;
      },
    },
    opponents.map((t) =>
      el('option', {
        value: t.id,
        text: `${t.city} ${t.name} (${t.conference === 'East' ? 'Leste' : 'Oeste'})`,
      })
    )
  );

  const seedInput = el('input', {
    id: 'ex-seed',
    type: 'text',
    className: 'input mono',
    value: seed,
    onInput: (e) => {
      seed = e.target.value;
    },
  });

  const intensityLabel = el('span', { className: 'mono', text: `${arcadeIntensity}/100` });

  const form = el(
    'form',
    {
      className: 'card stack-md',
      style: { maxWidth: '640px' },
      onSubmit: (e) => {
        e.preventDefault();
        const homeTeamId = venue === 'home' ? userTeam.id : opponentId;
        const awayTeamId = venue === 'home' ? opponentId : userTeam.id;
        onStartExhibition({
          homeTeamId,
          awayTeamId,
          mode,
          seed: seed.trim() || createRandomSeed(),
          arcadeIntensity,
        });
      },
    },
    [
      el('div', { className: 'field' }, [
        el('label', { text: 'Seu Time' }),
        el('div', { className: 'input', text: `${userTeam.city} ${userTeam.name} (${userTeam.abbr})` }),
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'ex-opp', text: 'Adversário' }),
        el('div', { className: 'row-wrap' }, [
          el('div', { style: { flex: '1' } }, [oppSelect]),
          el('button', {
            type: 'button',
            className: 'btn',
            text: 'Aleatório',
            onClick: () => {
              const pick = opponents[Math.floor(Math.random() * opponents.length)];
              opponentId = pick.id;
              oppSelect.value = pick.id;
            },
          }),
        ]),
      ]),
      el('div', { className: 'grid-2' }, [
        el('div', { className: 'field' }, [
          el('label', { for: 'ex-venue', text: 'Mando de Quadra' }),
          el(
            'select',
            {
              id: 'ex-venue',
              className: 'select',
              onChange: (e) => {
                venue = e.target.value;
              },
            },
            [
              el('option', { value: 'home', text: `Em Casa (${userTeam.arena})` }),
              el('option', { value: 'away', text: 'Visitante' }),
            ]
          ),
        ]),
        el('div', { className: 'field' }, [
          el('label', { for: 'ex-mode', text: 'Modo de Simulação' }),
          el(
            'select',
            {
              id: 'ex-mode',
              className: 'select',
              onChange: (e) => {
                mode = e.target.value;
              },
            },
            [
              el('option', { value: 'live', text: 'Ao Vivo (Play-by-Play)' }),
              el('option', { value: 'fast', text: 'Instantâneo (Resultado)' }),
            ]
          ),
        ]),
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'ex-arcade', text: 'Intensidade Arcade (Momentum / Hot Hand / Clutch)' }),
        el('div', { className: 'row-wrap' }, [
          el('input', {
            id: 'ex-arcade',
            type: 'range',
            min: 0,
            max: 100,
            value: arcadeIntensity,
            style: { flex: '1' },
            onInput: (e) => {
              arcadeIntensity = Number(e.target.value);
              intensityLabel.textContent = `${arcadeIntensity}/100`;
            },
          }),
          intensityLabel,
        ]),
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'ex-seed', text: 'Seed da Partida (opcional)' }),
        el('div', { className: 'row-wrap' }, [
          el('div', { style: { flex: '1' } }, [seedInput]),
          el('button', {
            type: 'button',
            className: 'btn',
            text: 'Sortear',
            onClick: () => {
              seed = createRandomSeed();
              seedInput.value = seed;
            },
          }),
        ]),
      ]),
      el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
        el('button', { type: 'button', className: 'btn', text: 'Voltar ao Hub', onClick: () => navigate('league') }),
        el('button', { type: 'submit', className: 'btn btn-primary', text: 'Iniciar Partida' }),
      ]),
    ]
  );

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: 'Amistoso / Exibição' }),
        el('p', { className: 'page-subtitle', text: 'Teste o motor da Fase 2 ao vivo ou em modo instantâneo.' }),
      ]),
    ]),
    form,
  ]);
}
