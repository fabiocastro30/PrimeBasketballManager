import { el } from '../../core/dom.js';
import { createEmptyRecords } from '../../history/records.js';
import { renderRecordTable } from '../components/recordTable.js';

export function renderRecordsScreen(ctx) {
  const { save } = ctx;
  const records = save.league.records || createEmptyRecords();
  let scope = 'game';
  let stat = 'pts';

  const container = el('section', { className: 'stack-md' });

  const statOptions = {
    game: [['pts', 'Pontos'], ['reb', 'Rebotes'], ['ast', 'Assistências'], ['stl', 'Roubos'], ['blk', 'Tocos'], ['tpm', '3PT']],
    season: [['pts', 'Total Pontos'], ['ppg', 'PPG'], ['rpg', 'RPG'], ['apg', 'APG'], ['tpm', 'Total 3PT']],
    career: [['pts', 'Pontos'], ['reb', 'Rebotes'], ['ast', 'Assistências'], ['gp', 'Jogos'], ['championships', 'Títulos']],
    team: [['wins', 'Vitórias na Temporada']],
  };

  function draw() {
    const opts = statOptions[scope];
    if (!opts.some(([k]) => k === stat)) stat = opts[0][0];

    container.replaceChildren(
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { className: 'page-title', text: 'Livro de Recordes' }),
          el('p', { className: 'page-subtitle', text: 'Top 10 marcas históricas por jogo, temporada, carreira e time.' }),
        ]),
      ]),
      el('div', { className: 'tabs' }, [
        ['game', 'Jogo Único'],
        ['season', 'Temporada'],
        ['career', 'Carreira'],
        ['team', 'Time'],
      ].map(([k, label]) =>
        el('button', {
          type: 'button',
          className: `tab-btn ${scope === k ? 'active' : ''}`,
          text: label,
          onClick: () => {
            scope = k;
            draw();
          },
        })
      )),
      el('div', { className: 'tabs' }, opts.map(([k, label]) =>
        el('button', {
          type: 'button',
          className: `tab-btn ${stat === k ? 'active' : ''}`,
          text: label,
          onClick: () => {
            stat = k;
            draw();
          },
        })
      )),
      renderRecordTable(records[scope]?.[stat] || [], {
        label: opts.find(([k]) => k === stat)?.[1] || 'Marca',
      })
    );
  }

  draw();
  return container;
}
