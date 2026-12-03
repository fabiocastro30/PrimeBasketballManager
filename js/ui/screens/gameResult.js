import { el } from '../../core/dom.js';
import { navigate } from '../router.js';

export function renderGameResultScreen(ctx) {
  const { lastGameResult, save, onRematch, onExportGameResult } = ctx;
  if (!lastGameResult) {
    return el('div', { className: 'card stack-sm' }, [
      el('p', { text: 'Nenhum resultado de partida disponível.' }),
      el('button', { type: 'button', className: 'btn btn-primary', text: 'Jogar Amistoso', onClick: () => navigate('exhibition') }),
    ]);
  }

  const homeTeam = save.league.teams.find((t) => t.id === lastGameResult.homeTeamId);
  const awayTeam = save.league.teams.find((t) => t.id === lastGameResult.awayTeamId);
  let selectedSide = 'home';

  const container = el('section', { className: 'stack-md' });

  function renderBoxTable(rows) {
    const sorted = rows.slice().sort((a, b) => b.secondsPlayed - a.secondsPlayed);
    return el('div', { className: 'table-wrap' }, [
      el('table', { className: 'data-table' }, [
        el('thead', {}, [
          el('tr', {}, [
            el('th', { text: 'Jogador' }),
            el('th', { text: 'POS' }),
            el('th', { text: 'MIN' }),
            el('th', { text: 'PTS' }),
            el('th', { text: 'REB' }),
            el('th', { text: 'AST' }),
            el('th', { text: 'FG' }),
            el('th', { text: '3PT' }),
            el('th', { text: 'FT' }),
            el('th', { text: 'STL' }),
            el('th', { text: 'BLK' }),
            el('th', { text: 'TO' }),
            el('th', { text: 'PF' }),
            el('th', { text: '+/-' }),
          ]),
        ]),
        el(
          'tbody',
          {},
          sorted.map((p) =>
            el('tr', {}, [
              el('td', { style: { fontWeight: '600' }, text: p.name }),
              el('td', {}, [el('span', { className: 'badge badge-pos', text: p.position })]),
              el('td', { className: 'mono', text: p.dnp ? 'DNP' : p.min.toFixed(1) }),
              el('td', { className: 'mono', style: { fontWeight: '800' }, text: p.pts }),
              el('td', { className: 'mono', text: p.reb }),
              el('td', { className: 'mono', text: p.ast }),
              el('td', { className: 'mono', text: `${p.fgm}-${p.fga}` }),
              el('td', { className: 'mono', text: `${p.tpm}-${p.tpa}` }),
              el('td', { className: 'mono', text: `${p.ftm}-${p.fta}` }),
              el('td', { className: 'mono', text: p.stl }),
              el('td', { className: 'mono', text: p.blk }),
              el('td', { className: 'mono', text: p.to }),
              el('td', { className: 'mono', text: p.pf }),
              el('td', {
                className: `mono ${p.plusMinus > 0 ? 'text-success' : p.plusMinus < 0 ? 'text-danger' : ''}`,
                text: p.plusMinus > 0 ? `+${p.plusMinus}` : String(p.plusMinus),
              }),
            ])
          )
        ),
      ]),
    ]);
  }

  function draw() {
    const hs = lastGameResult.teamStats.home;
    const as = lastGameResult.teamStats.away;
    const { leaders } = lastGameResult;

    container.replaceChildren(
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', {
            className: 'page-title',
            text: `${homeTeam.abbr} ${lastGameResult.finalScore.home} × ${lastGameResult.finalScore.away} ${awayTeam.abbr}${lastGameResult.meta.overtime ? ` (${lastGameResult.meta.overtime}OT)` : ''}`,
          }),
          el('p', {
            className: 'page-subtitle',
            text: `${homeTeam.city} ${homeTeam.name} vs ${awayTeam.city} ${awayTeam.name} · Seed ${lastGameResult.seed} · ${lastGameResult.meta.pace} pace`,
          }),
        ]),
        el('div', { className: 'row-wrap' }, [
          el('button', { type: 'button', className: 'btn btn-primary', text: 'Revanche', onClick: onRematch }),
          el('button', { type: 'button', className: 'btn', text: 'Exportar Box (.json)', onClick: onExportGameResult }),
          el('button', { type: 'button', className: 'btn', text: 'Voltar ao Hub', onClick: () => navigate('league') }),
        ]),
      ]),

      el('div', { className: 'grid-2' }, [
        el('div', { className: 'card stack-sm' }, [
          el('h2', { className: 'card-title', text: 'Placar por Período' }),
          el('div', { className: 'table-wrap' }, [
            el('table', { className: 'data-table' }, [
              el('thead', {}, [
                el('tr', {}, [
                  el('th', { text: 'Time' }),
                  ...lastGameResult.quarters.map((_, idx) =>
                    el('th', { text: idx < 4 ? `Q${idx + 1}` : `OT${idx - 3}` })
                  ),
                  el('th', { text: 'Total' }),
                ]),
              ]),
              el('tbody', {}, [
                el('tr', {}, [
                  el('td', { style: { fontWeight: '700' }, text: homeTeam.abbr }),
                  ...lastGameResult.quarters.map(([h]) => el('td', { className: 'mono', text: h })),
                  el('td', { className: 'mono', style: { fontWeight: '800' }, text: lastGameResult.finalScore.home }),
                ]),
                el('tr', {}, [
                  el('td', { style: { fontWeight: '700' }, text: awayTeam.abbr }),
                  ...lastGameResult.quarters.map(([, a]) => el('td', { className: 'mono', text: a })),
                  el('td', { className: 'mono', style: { fontWeight: '800' }, text: lastGameResult.finalScore.away }),
                ]),
              ]),
            ]),
          ]),
        ]),

        el('div', { className: 'card stack-sm' }, [
          el('h2', { className: 'card-title', text: 'Destaques & Eficiência' }),
          el('div', { className: 'text-muted', style: { fontSize: '0.86rem' } }, [
            el('div', { text: `Pontos: ${leaders.points?.name} (${leaders.points?.value})` }),
            el('div', { text: `Rebotes: ${leaders.rebounds?.name} (${leaders.rebounds?.value})` }),
            el('div', { text: `Assistências: ${leaders.assists?.name} (${leaders.assists?.value})` }),
          ]),
          el('div', { className: 'text-muted mono', style: { fontSize: '0.8rem', marginTop: '0.4rem' } }, [
            el('div', { text: `${homeTeam.abbr}: FG ${(hs.fgPct * 100).toFixed(1)}% · 3P ${(hs.tpPct * 100).toFixed(1)}% · TS ${(hs.tsPct * 100).toFixed(1)}% · ORtg ${hs.ortg}` }),
            el('div', { text: `${awayTeam.abbr}: FG ${(as.fgPct * 100).toFixed(1)}% · 3P ${(as.tpPct * 100).toFixed(1)}% · TS ${(as.tsPct * 100).toFixed(1)}% · ORtg ${as.ortg}` }),
          ]),
        ]),
      ]),

      el('div', { className: 'tabs' }, [
        ['home', `${homeTeam.city} ${homeTeam.name} (${lastGameResult.finalScore.home})`],
        ['away', `${awayTeam.city} ${awayTeam.name} (${lastGameResult.finalScore.away})`],
      ].map(([side, label]) =>
        el('button', {
          type: 'button',
          className: `tab-btn ${selectedSide === side ? 'active' : ''}`,
          text: label,
          onClick: () => {
            selectedSide = side;
            draw();
          },
        })
      )),

      renderBoxTable(lastGameResult.boxScore[selectedSide])
    );
  }

  draw();
  return container;
}
