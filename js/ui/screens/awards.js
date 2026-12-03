import { el } from '../../core/dom.js';
import { computeAwardsRace } from '../../season/awards.js';
import { navigate } from '../router.js';

export function renderAwardsScreen(ctx) {
  const { save } = ctx;
  const { league } = save;
  const official = league.awards?.regularSeason;
  const race = official?.race || computeAwardsRace(league);

  const labels = [
    ['mvp', 'MVP (Jogador Mais Valioso)'],
    ['dpoy', 'DPOY (Defensor do Ano)'],
    ['roy', 'ROY (Calouro do Ano)'],
    ['sixthMan', '6º Homem do Ano'],
    ['mip', 'MIP (Maior Evolução)'],
  ];

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: `Prêmios · Temporada ${league.seasonYear}` }),
        el('p', {
          className: 'page-subtitle',
          text: official ? 'Vencedores oficiais consolidados ao fim da temporada regular.' : 'Corrida em tempo real (Top 5 por categoria).',
        }),
      ]),
    ]),

    league.awards?.finalsMvp
      ? el('div', { className: 'card', style: { borderColor: 'var(--tier-elite)' } }, [
          el('span', { className: 'kpi-label', text: 'Finals MVP' }),
          el('div', { className: 'card-title', text: `${league.awards.finalsMvp.name} (${league.awards.finalsMvp.teamId})` }),
          el('div', {
            className: 'text-muted',
            text: `${league.awards.finalsMvp.ppg} PPG · ${league.awards.finalsMvp.rpg} RPG · ${league.awards.finalsMvp.apg} APG`,
          }),
        ])
      : null,

    el(
      'div',
      { className: 'grid-2' },
      labels.map(([key, title]) => {
        const list = race[key] || [];
        return el('div', { className: 'card stack-sm' }, [
          el('h2', { className: 'card-title', text: title }),
          ...(list.length
            ? list.map((c, idx) =>
                el(
                  'div',
                  {
                    className: 'game-chip clickable',
                    style: idx === 0 && official ? { borderColor: 'var(--tier-elite)' } : {},
                    onClick: () => navigate('player', c.playerId),
                  },
                  [
                    el('span', { text: `${idx + 1}. ${c.name} (${c.teamId} · ${c.position})` }),
                    el('span', { className: 'mono text-muted', text: `${c.ppg}p / ${c.rpg}r / ${c.apg}a` }),
                  ]
                )
              )
            : [el('p', { className: 'text-muted', text: 'Sem candidatos elegíveis ainda.' })]),
        ]);
      })
    ),

    league.awards?.allNba
      ? el('div', { className: 'card stack-sm' }, [
          el('h2', { className: 'card-title', text: 'Times All-NBA' }),
          el(
            'div',
            { className: 'grid-3' },
            league.awards.allNba.map((teamList, idx) =>
              el('div', { className: 'stack-sm' }, [
                el('div', { className: 'kpi-label', text: `${idx + 1}º Time All-NBA` }),
                ...teamList.map((p) =>
                  el('div', { className: 'game-chip clickable', onClick: () => navigate('player', p.playerId) }, [
                    el('span', { text: `${p.position} · ${p.name}` }),
                    el('span', { className: 'mono text-muted', text: `${p.teamId}` }),
                  ])
                ),
              ])
            )
          ),
        ])
      : null,
  ]);
}
