import { el } from '../../core/dom.js';

export function renderHofScreen(ctx) {
  const { save } = ctx;
  const hof = (save.league.hof || []).slice().reverse();

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: 'Hall da Fama' }),
        el('p', { className: 'page-subtitle', text: 'Lendas induzidas após 3 anos de aposentadoria (0–3 por ano).' }),
      ]),
    ]),

    hof.length === 0
      ? el('div', { className: 'card text-muted', text: 'Nenhum jogador induzido ao Hall da Fama ainda. Avance algumas temporadas para ver as primeiras classes.' })
      : el(
          'div',
          { className: 'grid-2' },
          hof.map((h) =>
            el('div', { className: 'card stack-sm', style: { borderColor: 'var(--tier-elite)' } }, [
              el('div', { className: 'card-header' }, [
                el('div', {}, [
                  el('h2', { className: 'card-title', text: `${h.name} (${h.position})` }),
                  el('div', { className: 'text-muted', style: { fontSize: '0.82rem' }, text: `Classe ${h.hofYear} · Aposentado em ${h.retiredYear} · ${h.primaryTeamId || '—'}` }),
                ]),
                el('span', { className: 'badge', text: `Score ${h.score}` }),
              ]),
              el('div', { className: 'text-muted mono', style: { fontSize: '0.82rem' } }, [
                el('div', { text: `${h.career?.gp || 0} J · ${h.career?.pts || 0} PTS · ${h.career?.reb || 0} REB · ${h.career?.ast || 0} AST` }),
                el('div', { text: `Títulos: ${h.career?.championships || 0} · Prêmios: ${h.career?.awards?.length || 0} · All-NBA: ${h.career?.allNba?.length || 0}` }),
              ]),
            ])
          )
        ),
  ]);
}
