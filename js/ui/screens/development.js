import { el } from '../../core/dom.js';
import { navigate } from '../router.js';

export function renderDevelopmentScreen(ctx) {
  const { save } = ctx;
  const report = save.league.lastDevelopmentReport;

  if (!report) {
    return el('section', { className: 'stack-md' }, [
      el('div', { className: 'page-header' }, [
        el('h1', { className: 'page-title', text: 'Evolução & Regressão' }),
      ]),
      el('div', { className: 'card text-muted', text: 'Nenhum relatório de evolução gerado ainda. Conclua uma temporada para ver a evolução anual dos elencos.' }),
    ]);
  }

  const renderList = (title, items) =>
    el('div', { className: 'card stack-sm' }, [
      el('h2', { className: 'card-title', text: title }),
      ...items.map((c) =>
        el('div', { className: 'game-chip clickable', onClick: () => navigate('player', c.playerId) }, [
          el('span', { text: `${c.position} · ${c.name} (${c.teamId || 'FA'}, ${c.age}a)` }),
          el('span', {
            className: `mono ${c.delta > 0 ? 'delta-up' : c.delta < 0 ? 'delta-down' : 'text-muted'}`,
            text: `${c.prevOvr} → ${c.newOvr} (${c.delta >= 0 ? '+' : ''}${c.delta})`,
          }),
        ])
      ),
    ]);

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: `Relatório de Offseason · ${report.seasonYear}` }),
        el('p', { className: 'page-subtitle', text: 'Evolução e regressão baseadas em idade, minutos, potencial e desenvolvimento do time.' }),
      ]),
    ]),
    renderList('Seu Elenco', report.userChanges),
    el('div', { className: 'grid-2' }, [
      renderList('Maiores Evoluções da Liga', report.risers),
      renderList('Maiores Regressões da Liga', report.fallers),
    ]),
  ]);
}
