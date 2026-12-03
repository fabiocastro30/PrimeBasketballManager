import { TEAMS_CATALOG } from '../../config/teams.js';
import { el } from '../../core/dom.js';
import { createRandomSeed } from '../../core/rng.js';
import { navigate } from '../router.js';

export function renderNewLeagueScreen(ctx) {
  let leagueName = 'Prime League 2026';
  let seed = createRandomSeed();
  let selectedTeamId = TEAMS_CATALOG[0].id;

  const seedInput = el('input', {
    id: 'nl-seed',
    type: 'text',
    className: 'input mono',
    value: seed,
    placeholder: 'Ex: PRIME2026',
    onInput: (e) => {
      seed = e.target.value;
    },
  });

  const nameInput = el('input', {
    id: 'nl-name',
    type: 'text',
    className: 'input',
    value: leagueName,
    maxLength: 40,
    onInput: (e) => {
      leagueName = e.target.value;
    },
  });

  const teamSelect = el(
    'select',
    {
      id: 'nl-team',
      className: 'select',
      onChange: (e) => {
        selectedTeamId = e.target.value;
        updateTeamPreview();
      },
    },
    TEAMS_CATALOG.map((t) =>
      el('option', {
        value: t.id,
        text: `${t.city} ${t.name} (${t.conference === 'East' ? 'Leste' : 'Oeste'} · Mercado ${t.market}/10)`,
      })
    )
  );

  const previewBox = el('div', { className: 'card' });

  function updateTeamPreview() {
    const t = TEAMS_CATALOG.find((item) => item.id === selectedTeamId) || TEAMS_CATALOG[0];
    previewBox.replaceChildren(
      el('div', { className: 'row-wrap' }, [
        el('div', {
          className: 'team-crest',
          text: t.abbr,
          style: { backgroundColor: t.colors.primary, color: '#090d16' },
        }),
        el('div', {}, [
          el('div', { className: 'card-title', text: `${t.city} ${t.name}` }),
          el('div', {
            className: 'text-muted',
            style: { fontSize: '0.84rem' },
            text: `Arena: ${t.arena} · Divisão ${t.division}`,
          }),
        ]),
      ])
    );
  }

  updateTeamPreview();

  const form = el(
    'form',
    {
      className: 'card stack-md',
      style: { maxWidth: '620px' },
      onSubmit: async (e) => {
        e.preventDefault();
        const cleanSeed = seed.trim() || createRandomSeed();
        await ctx.onCreateLeague({
          name: leagueName.trim() || 'Minha Liga',
          seed: cleanSeed,
          userTeamId: selectedTeamId,
        });
      },
    },
    [
      el('div', { className: 'field' }, [
        el('label', { for: 'nl-name', text: 'Nome da Liga' }),
        nameInput,
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'nl-seed', text: 'Seed Determinística (mesma seed = mesma liga)' }),
        el('div', { className: 'row-wrap' }, [
          el('div', { style: { flex: '1' } }, [seedInput]),
          el('button', {
            type: 'button',
            className: 'btn',
            text: 'Sortear Seed',
            onClick: () => {
              seed = createRandomSeed();
              seedInput.value = seed;
            },
          }),
        ]),
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'nl-team', text: 'Escolha sua Franquia' }),
        teamSelect,
      ]),
      previewBox,
      el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
        el('button', {
          type: 'button',
          className: 'btn',
          text: 'Voltar',
          onClick: () => navigate('home'),
        }),
        el('button', {
          type: 'submit',
          className: 'btn btn-primary',
          text: 'Gerar Liga (30 Times · 450 Jogadores)',
        }),
      ]),
    ]
  );

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: 'Nova Liga' }),
        el('p', { className: 'page-subtitle', text: 'Configure o universo procedural e escolha sua franquia.' }),
      ]),
    ]),
    form,
  ]);
}
