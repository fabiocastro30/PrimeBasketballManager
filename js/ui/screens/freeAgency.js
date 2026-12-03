import { el } from '../../core/dom.js';
import { formatMoney, getOvrClass } from '../../core/format.js';
import { computeAskingPrice, evaluateFreeAgentInterest } from '../../gm/freeagency.js';
import { getMaxSalaryForPlayer, getMinSalaryForPlayer } from '../../gm/salary.js';

export function renderFreeAgencyScreen(ctx) {
  const { save, onSignFreeAgent, onAdvanceFaDay } = ctx;
  const { league, meta } = save;
  const userTeam = league.teams.find((t) => t.id === meta.userTeamId);
  const faDay = league.freeAgency?.day || 1;

  let posFilter = 'All';
  let selectedPlayerId = null;
  let offerSalary = 5_000;
  let offerYears = 2;
  let offerRole = 'rotation';
  let feedback = null;

  const container = el('section', { className: 'stack-md' });

  function selectPlayer(p) {
    selectedPlayerId = p.id;
    offerSalary = computeAskingPrice(p, faDay);
    offerYears = 2;
    offerRole = p.overall >= 78 ? 'starter' : 'rotation';
    feedback = null;
    draw();
  }

  function draw() {
    const pool = (league.freeAgency?.pool || [])
      .map((id) => league.players[id])
      .filter(Boolean)
      .filter((p) => posFilter === 'All' || p.position === posFilter)
      .sort((a, b) => b.overall - a.overall);

    const selected = selectedPlayerId ? league.players[selectedPlayerId] : null;

    container.replaceChildren(
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { className: 'page-title', text: `Free Agency · Dia ${faDay}` }),
          el('p', {
            className: 'page-subtitle',
            text: `Cap disponível: ${formatMoney(userTeam.finance.capSpace)} · Elenco: ${userTeam.roster.length}/15 · Preços caem 3% por dia.`,
          }),
        ]),
        el('button', {
          type: 'button',
          className: 'btn',
          text: 'Avançar 1 Dia de FA (IA)',
          onClick: onAdvanceFaDay,
        }),
      ]),

      el('div', { className: 'tabs' }, [
        ['All', 'Todas'],
        ['PG', 'PG'],
        ['SG', 'SG'],
        ['SF', 'SF'],
        ['PF', 'PF'],
        ['C', 'C'],
      ].map(([key, label]) =>
        el('button', {
          type: 'button',
          className: `tab-btn ${posFilter === key ? 'active' : ''}`,
          text: label,
          onClick: () => {
            posFilter = key;
            draw();
          },
        })
      )),

      selected
        ? el('div', { className: 'card stack-sm', style: { borderColor: 'var(--accent)' } }, [
            el('div', { className: 'card-header' }, [
              el('h2', { className: 'card-title', text: `Negociar com ${selected.name} (${selected.position} · OVR ${selected.overall})` }),
              el('span', { className: 'mono text-muted', text: `Pedido: ${formatMoney(computeAskingPrice(selected, faDay))}` }),
            ]),
            el('div', { className: 'grid-3' }, [
              el('div', { className: 'field' }, [
                el('label', { text: `Salário Anual: ${formatMoney(offerSalary)}` }),
                el('input', {
                  type: 'range',
                  min: getMinSalaryForPlayer(selected),
                  max: getMaxSalaryForPlayer(selected),
                  step: 100,
                  value: offerSalary,
                  onInput: (e) => {
                    offerSalary = Number(e.target.value);
                    draw();
                  },
                }),
              ]),
              el('div', { className: 'field' }, [
                el('label', { text: 'Anos de Contrato' }),
                el(
                  'select',
                  {
                    className: 'select',
                    value: offerYears,
                    onChange: (e) => {
                      offerYears = Number(e.target.value);
                    },
                  },
                  [1, 2, 3, 4].map((y) => el('option', { value: y, text: `${y} ano(s)` }))
                ),
              ]),
              el('div', { className: 'field' }, [
                el('label', { text: 'Papel Prometido' }),
                el(
                  'select',
                  {
                    className: 'select',
                    value: offerRole,
                    onChange: (e) => {
                      offerRole = e.target.value;
                    },
                  },
                  [
                    el('option', { value: 'starter', text: 'Titular' }),
                    el('option', { value: 'rotation', text: 'Rotação' }),
                    el('option', { value: 'bench', text: 'Banco' }),
                  ]
                ),
              ]),
            ]),
            feedback ? el('div', { className: 'text-warning', style: { fontSize: '0.86rem' }, text: feedback }) : null,
            el('div', { className: 'row-wrap' }, [
              el('button', {
                type: 'button',
                className: 'btn btn-primary',
                text: 'Enviar Proposta',
                onClick: async () => {
                  const ev = evaluateFreeAgentInterest(
                    selected,
                    userTeam,
                    { salary: offerSalary, years: offerYears, rolePromise: offerRole },
                    { league, faDay }
                  );
                  if (ev.decision === 'accept') {
                    await onSignFreeAgent(selected.id, {
                      salary: offerSalary,
                      years: offerYears,
                      rolePromise: offerRole,
                    });
                    selectedPlayerId = null;
                  } else if (ev.decision === 'counter') {
                    offerSalary = ev.counterSalary;
                    feedback = `Contraproposta (${Math.round(ev.score * 100)}% interesse): ${ev.reason} Sugestão: ${formatMoney(ev.counterSalary)}.`;
                    draw();
                  } else {
                    feedback = `Recusada (${Math.round(ev.score * 100)}% interesse): ${ev.reason}`;
                    draw();
                  }
                },
              }),
              el('button', {
                type: 'button',
                className: 'btn',
                text: 'Fechar',
                onClick: () => {
                  selectedPlayerId = null;
                  draw();
                },
              }),
            ]),
          ])
        : null,

      el('div', { className: 'table-wrap' }, [
        el('table', { className: 'data-table' }, [
          el('thead', {}, [
            el('tr', {}, [
              el('th', { text: 'Pos' }),
              el('th', { text: 'Jogador' }),
              el('th', { text: 'Idade' }),
              el('th', { text: 'OVR' }),
              el('th', { text: 'POT' }),
              el('th', { text: 'Pedido Est.' }),
              el('th', { text: 'Ação' }),
            ]),
          ]),
          el(
            'tbody',
            {},
            pool.slice(0, 40).map((p) =>
              el('tr', {}, [
                el('td', {}, [el('span', { className: 'badge badge-pos', text: p.position })]),
                el('td', { style: { fontWeight: '700' }, text: p.name }),
                el('td', { className: 'mono', text: p.age }),
                el('td', {}, [el('span', { className: `ovr-pill ${getOvrClass(p.overall)}`, text: p.overall })]),
                el('td', { className: 'mono text-muted', text: p.potential }),
                el('td', { className: 'mono', text: formatMoney(computeAskingPrice(p, faDay)) }),
                el('td', {}, [
                  el('button', {
                    type: 'button',
                    className: 'btn btn-sm btn-primary',
                    text: 'Negociar',
                    onClick: () => selectPlayer(p),
                  }),
                ]),
              ])
            )
          ),
        ]),
      ])
    );
  }

  draw();
  return container;
}
