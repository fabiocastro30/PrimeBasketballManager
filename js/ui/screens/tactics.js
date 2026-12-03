import { el } from '../../core/dom.js';
import { POSITIONS } from '../../data/positions.js';
import { buildAutoRotation, normalizeMinutes, validateTeamRotation } from '../../gm/rotation.js';
import { TACTICS_PRESETS, createDefaultTactics } from '../../gm/tactics.js';

export function renderTacticsScreen(ctx) {
  const { save, onSaveTacticsAndRotation } = ctx;
  const { league, meta } = save;
  const team = league.teams.find((t) => t.id === meta.userTeamId);
  const players = team.roster.map((id) => league.players[id]).filter(Boolean).sort((a, b) => b.overall - a.overall);

  let tactics = structuredClone(team.tactics || createDefaultTactics());
  let rotation = structuredClone(team.rotation || buildAutoRotation(team, league.players));

  const container = el('section', { className: 'stack-md' });

  function draw() {
    const totalMin = Object.values(rotation.minutes || {}).reduce((a, b) => a + (b || 0), 0);
    const valCheck = validateTeamRotation({ ...team, rotation }, league.players);

    container.replaceChildren(
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { className: 'page-title', text: `Táticas & Rotação · ${team.abbr}` }),
          el('p', { className: 'page-subtitle', text: 'Defina quinteto titular, distribuição de 240 minutos e plano de jogo.' }),
        ]),
        el('div', { className: 'row-wrap' }, [
          el('button', {
            type: 'button',
            className: 'btn',
            text: 'Auto-Rotar',
            onClick: () => {
              rotation = buildAutoRotation(team, league.players);
              draw();
            },
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-primary',
            text: 'Salvar Plano',
            onClick: async () => {
              rotation.minutes = normalizeMinutes(rotation.minutes, team.roster);
              await onSaveTacticsAndRotation(tactics, rotation);
            },
          }),
        ]),
      ]),

      el('div', { className: 'card stack-sm' }, [
        el('div', { className: 'kpi-label', text: 'Presets Táticos' }),
        el(
          'div',
          { className: 'row-wrap' },
          Object.entries(TACTICS_PRESETS).map(([key, p]) =>
            el('button', {
              type: 'button',
              className: 'btn btn-sm',
              text: p.label,
              onClick: () => {
                tactics = { ...tactics, ...p, autoTactics: false };
                draw();
              },
            })
          )
        ),
      ]),

      el('div', { className: 'grid-2' }, [
        el('div', { className: 'card stack-sm' }, [
          el('h2', { className: 'card-title', text: 'Estilo de Jogo' }),
          el('div', { className: 'slider-row' }, [
            el('span', { text: 'Ritmo (Pace)' }),
            el('input', {
              type: 'range',
              min: 1,
              max: 10,
              value: tactics.pace,
              onInput: (e) => {
                tactics.pace = Number(e.target.value);
                draw();
              },
            }),
            el('strong', { className: 'mono', text: `${tactics.pace}/10` }),
          ]),
          el('div', { className: 'field' }, [
            el('label', { text: 'Foco Ofensivo' }),
            el(
              'select',
              {
                className: 'select',
                value: tactics.offenseFocus,
                onChange: (e) => {
                  tactics.offenseFocus = e.target.value;
                },
              },
              [
                el('option', { value: 'balanced', text: 'Equilibrado' }),
                el('option', { value: 'three', text: 'Bola de 3 (+8% 3PA)' }),
                el('option', { value: 'paint', text: 'Garrafão / Post (+10%)' }),
                el('option', { value: 'transition', text: 'Transição Rápida' }),
                el('option', { value: 'star', text: 'Isolamento na Estrela' }),
              ]
            ),
          ]),
          el('div', { className: 'field' }, [
            el('label', { text: 'Esquema Defensivo' }),
            el(
              'select',
              {
                className: 'select',
                value: tactics.defenseScheme,
                onChange: (e) => {
                  tactics.defenseScheme = e.target.value;
                },
              },
              [
                el('option', { value: 'man', text: 'Individual (Man-to-Man)' }),
                el('option', { value: 'zone', text: 'Zona (-3P% adv, +OREB adv)' }),
                el('option', { value: 'switch', text: 'Troca (Switch: -FG%, +faltas)' }),
              ]
            ),
          ]),
          el('div', { className: 'slider-row' }, [
            el('span', { text: 'Agressividade Def.' }),
            el('input', {
              type: 'range',
              min: 1,
              max: 10,
              value: tactics.defenseAggression,
              onInput: (e) => {
                tactics.defenseAggression = Number(e.target.value);
                draw();
              },
            }),
            el('strong', { className: 'mono', text: `${tactics.defenseAggression}/10` }),
          ]),
          el('div', { className: 'slider-row' }, [
            el('span', { text: 'Rebote Ofensivo' }),
            el('input', {
              type: 'range',
              min: 1,
              max: 10,
              value: tactics.crashBoards,
              onInput: (e) => {
                tactics.crashBoards = Number(e.target.value);
                draw();
              },
            }),
            el('strong', { className: 'mono', text: `${tactics.crashBoards}/10` }),
          ]),
          el('div', { className: 'field' }, [
            el('label', { text: 'Opção Clutch (Últimos 5 min)' }),
            el(
              'select',
              {
                className: 'select',
                value: tactics.clutchOption || 'auto',
                onChange: (e) => {
                  tactics.clutchOption = e.target.value;
                },
              },
              [
                el('option', { value: 'auto', text: 'Automático (Melhor em quadra)' }),
                ...players.slice(0, 6).map((p) => el('option', { value: p.id, text: `${p.name} (OVR ${p.overall})` })),
              ]
            ),
          ]),
        ]),

        el('div', { className: 'card stack-sm' }, [
          el('h2', { className: 'card-title', text: 'Quinteto Titular' }),
          ...POSITIONS.map((pos) =>
            el('div', { className: 'field' }, [
              el('label', { text: pos }),
              el(
                'select',
                {
                  className: 'select',
                  value: rotation.starters[pos] || '',
                  onChange: (e) => {
                    rotation.starters[pos] = e.target.value;
                    rotation.autoRotate = false;
                    draw();
                  },
                },
                players.map((p) =>
                  el('option', {
                    value: p.id,
                    text: `${p.name} (${p.position} · OVR ${p.overall})`,
                  })
                )
              ),
            ])
          ),
          !valCheck.valid
            ? el('div', { className: 'text-danger', style: { fontSize: '0.84rem' }, text: valCheck.errors.join(' ') })
            : el('div', { className: 'text-success', style: { fontSize: '0.84rem' }, text: 'Rotação válida!' }),
        ]),
      ]),

      el('div', { className: 'card stack-sm' }, [
        el('div', { className: 'card-header' }, [
          el('h2', { className: 'card-title', text: `Distribuição de Minutos (Total: ${totalMin}/240)` }),
          el('button', {
            type: 'button',
            className: 'btn btn-sm',
            text: 'Normalizar para 240',
            onClick: () => {
              rotation.minutes = normalizeMinutes(rotation.minutes, team.roster);
              draw();
            },
          }),
        ]),
        ...players.map((p) => {
          const mins = rotation.minutes[p.id] ?? 0;
          return el('div', { className: 'slider-row' }, [
            el('span', { text: `${p.position} · ${p.name} (${p.overall})` }),
            el('input', {
              type: 'range',
              min: 0,
              max: 40,
              value: mins,
              onInput: (e) => {
                rotation.minutes[p.id] = Number(e.target.value);
                rotation.autoRotate = false;
                draw();
              },
            }),
            el('strong', { className: 'mono', text: `${mins}m` }),
          ]);
        }),
      ])
    );
  }

  draw();
  return container;
}
