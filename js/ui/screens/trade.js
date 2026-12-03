import { el } from '../../core/dom.js';
import { formatMoney } from '../../core/format.js';
import { evaluateTradeAi, generateAiTradeProposals, validateTrade } from '../../gm/trade.js';
import { computePickValue, computePlayerValue } from '../../gm/value.js';

export function renderTradeScreen(ctx) {
  const { save, onExecuteTrade } = ctx;
  const { league, meta } = save;
  const userTeam = league.teams.find((t) => t.id === meta.userTeamId);
  const partners = league.teams.filter((t) => t.id !== userTeam.id);

  let partnerId = partners[0].id;
  const selPlayersA = new Set();
  const selPlayersB = new Set();
  const selPicksA = new Set();
  const selPicksB = new Set();
  let lastAiFeedback = null;

  const aiProposals = generateAiTradeProposals(league, userTeam.id, meta.seed);

  const container = el('section', { className: 'stack-md' });

  function toggleSet(set, id) {
    if (set.has(id)) set.delete(id);
    else set.add(id);
    lastAiFeedback = null;
    draw();
  }

  function renderTeamAssets(team, selPlayers, selPicks) {
    const players = team.roster.map((id) => league.players[id]).filter(Boolean).sort((a, b) => b.overall - a.overall);
    const picks = (league.picks || []).filter((p) => p.ownerTeamId === team.id).sort((a, b) => a.year - b.year || a.round - b.round);

    return el('div', { className: 'stack-sm' }, [
      el('div', { className: 'kpi-label', text: 'Jogadores' }),
      ...players.map((p) => {
        const selected = selPlayers.has(p.id);
        return el(
          'div',
          {
            className: `asset-row clickable ${selected ? 'selected' : ''}`,
            onClick: () => toggleSet(selPlayers, p.id),
          },
          [
            el('span', { text: `${p.position} · ${p.name} (OVR ${p.overall})` }),
            el('span', { className: 'mono', text: `${formatMoney(p.contract.salary)} · Val ${computePlayerValue(p)}` }),
          ]
        );
      }),
      el('div', { className: 'kpi-label', style: { marginTop: '0.5rem' }, text: 'Escolhas de Draft' }),
      ...picks.map((pk) => {
        const selected = selPicks.has(pk.id);
        return el(
          'div',
          {
            className: `asset-row clickable ${selected ? 'selected' : ''}`,
            onClick: () => toggleSet(selPicks, pk.id),
          },
          [
            el('span', { text: `${pk.year} · ${pk.round}ª Rodada (${pk.originalTeamId})` }),
            el('span', { className: 'mono text-muted', text: `Val ${computePickValue(pk, league.seasonYear)}` }),
          ]
        );
      }),
    ]);
  }

  function draw() {
    const partner = league.teams.find((t) => t.id === partnerId) || partners[0];
    const offer = {
      teamAId: userTeam.id,
      teamBId: partner.id,
      playersFromA: Array.from(selPlayersA),
      playersFromB: Array.from(selPlayersB),
      picksFromA: Array.from(selPicksA),
      picksFromB: Array.from(selPicksB),
    };

    const check = validateTrade(league, offer);
    const salOutA = offer.playersFromA.reduce((s, id) => s + (league.players[id]?.contract.salary || 0), 0);
    const salOutB = offer.playersFromB.reduce((s, id) => s + (league.players[id]?.contract.salary || 0), 0);

    container.replaceChildren(
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { className: 'page-title', text: 'Trade Machine' }),
          el('p', { className: 'page-subtitle', text: 'Negocie jogadores e picks com validação de cap, Stepien e prazo (5 de fev).' }),
        ]),
        el('button', {
          type: 'button',
          className: 'btn btn-primary',
          disabled: !check.valid,
          text: 'Propor Troca',
          onClick: async () => {
            const res = evaluateTradeAi(league, offer, meta.seed);
            if (res.accepted) {
              await onExecuteTrade(offer);
            } else {
              lastAiFeedback = res.reason;
              draw();
            }
          },
        }),
      ]),

      aiProposals.length > 0
        ? el('div', { className: 'card stack-sm' }, [
            el('h2', { className: 'card-title', text: 'Propostas Ativas da IA (Trade Block)' }),
            ...aiProposals.map((prop) =>
              el('div', { className: 'asset-row' }, [
                el('div', {}, [
                  el('strong', { text: `${prop.fromTeamId}: ` }),
                  el('span', { text: prop.reason }),
                  el('div', {
                    className: 'text-muted',
                    style: { fontSize: '0.78rem' },
                    text: `Envia: ${prop.offer.playersFromB.map((id) => league.players[id]?.name).join(', ')} ↔ Recebe: ${prop.offer.playersFromA.map((id) => league.players[id]?.name).join(', ')}`,
                  }),
                ]),
                el('button', {
                  type: 'button',
                  className: 'btn btn-primary btn-sm',
                  text: 'Aceitar',
                  onClick: () => onExecuteTrade(prop.offer),
                }),
              ])
            ),
          ])
        : null,

      el('div', { className: 'card stack-sm' }, [
        el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
          el('span', { className: 'mono', text: `${userTeam.abbr} envia: ${formatMoney(salOutA)}` }),
          el('span', { className: 'mono', text: `${partner.abbr} envia: ${formatMoney(salOutB)}` }),
        ]),
        check.valid
          ? el('div', { className: 'text-success', style: { fontSize: '0.85rem' }, text: 'Troca legal perante as regras de cap e elenco.' })
          : el('div', { className: 'text-danger', style: { fontSize: '0.85rem' }, text: check.errors.join(' · ') }),
        lastAiFeedback ? el('div', { className: 'text-warning', style: { fontSize: '0.88rem', fontWeight: '700' }, text: `Resposta da IA: ${lastAiFeedback}` }) : null,
      ]),

      el('div', { className: 'trade-columns' }, [
        el('div', { className: 'card stack-sm' }, [
          el('h2', { className: 'card-title', text: `${userTeam.city} ${userTeam.name} (Cap: ${formatMoney(userTeam.finance.capSpace)})` }),
          renderTeamAssets(userTeam, selPlayersA, selPicksA),
        ]),
        el('div', { className: 'card stack-sm' }, [
          el('div', { className: 'field' }, [
            el('label', { text: 'Parceiro de Troca' }),
            el(
              'select',
              {
                className: 'select',
                value: partnerId,
                onChange: (e) => {
                  partnerId = e.target.value;
                  selPlayersB.clear();
                  selPicksB.clear();
                  lastAiFeedback = null;
                  draw();
                },
              },
              partners.map((t) =>
                el('option', { value: t.id, text: `${t.city} ${t.name} (Cap ${formatMoney(t.finance.capSpace)})` })
              )
            ),
          ]),
          renderTeamAssets(partner, selPlayersB, selPicksB),
        ]),
      ])
    );
  }

  draw();
  return container;
}
