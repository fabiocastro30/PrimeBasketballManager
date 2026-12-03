import { el } from '../../core/dom.js';
import { getCurrentDraftSlot } from '../../draft/draft.js';
import { renderDraftBoard } from '../components/draftBoard.js';
import { navigate } from '../router.js';

export function renderDraftScreen(ctx) {
  const { save, onInitDraft, onDraftPick, onSimUntilUserPick, onSimRemainingDraft } = ctx;
  const { league, meta } = save;
  const userTeam = league.teams.find((t) => t.id === meta.userTeamId);
  const draft = league.draft;

  if (!draft) {
    return el('section', { className: 'stack-md' }, [
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { className: 'page-title', text: 'Rookie Draft' }),
          el('p', { className: 'page-subtitle', text: '2 rodadas (60 escolhas) + não draftados para a Free Agency.' }),
        ]),
        el('div', { className: 'row-wrap' }, [
          el('button', { type: 'button', className: 'btn', text: 'Loteria', onClick: () => navigate('lottery') }),
          el('button', { type: 'button', className: 'btn btn-primary', text: 'Iniciar Draft', onClick: onInitDraft }),
        ]),
      ]),
      el('div', { className: 'card text-muted', text: 'Clique em "Iniciar Draft" ou execute a Loteria primeiro.' }),
    ]);
  }

  const slot = getCurrentDraftSlot(league);
  const onClockTeam = slot ? league.teams.find((t) => t.id === slot.ownerTeamId) : null;

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: `Rookie Draft ${draft.seasonYear} (Classe: ${draft.classStrength})` }),
        el('p', {
          className: 'page-subtitle',
          text: draft.completed
            ? 'Draft concluído! Todos os não draftados entraram na Free Agency.'
            : `No relógio: Pick #${slot.pickNumber} (${slot.round}ª R) · ${onClockTeam?.city || ''} ${onClockTeam?.name || slot.ownerTeamId}`,
        }),
      ]),
      !draft.completed
        ? el('div', { className: 'row-wrap' }, [
            el('button', { type: 'button', className: 'btn', text: 'Simular até Minha Escolha', onClick: onSimUntilUserPick }),
            el('button', { type: 'button', className: 'btn btn-primary', text: 'Simular Restante', onClick: onSimRemainingDraft }),
          ])
        : el('button', { type: 'button', className: 'btn btn-primary', text: 'Ir para Free Agency', onClick: () => navigate('free-agency') }),
    ]),

    el('div', { className: 'draft-layout' }, [
      renderDraftBoard(draft, {
        userTeamId: meta.userTeamId,
        teamScouting: userTeam?.scouting ?? 6,
        seed: meta.seed,
        onPick: onDraftPick,
      }),
      el('div', { className: 'card stack-sm' }, [
        el('h2', { className: 'card-title', text: `Escolhas Realizadas (${draft.picksMade.length}/60)` }),
        el(
          'div',
          { className: 'pick-ticker' },
          draft.picksMade.slice().reverse().map((pk) =>
            el('div', { className: `pick-row ${pk.teamId === meta.userTeamId ? 'is-user' : ''}` }, [
              el('span', { text: `#${pk.pickNumber} ${pk.teamId} · ${pk.playerName} (${pk.position})` }),
              el('span', { className: 'mono text-muted', text: `OVR ${pk.overall}${pk.stashed ? ' [Stash]' : ''}` }),
            ])
          )
        ),
      ]),
    ]),
  ]);
}
