import { el } from '../../core/dom.js';
import { getScoutedProspectView } from '../../draft/prospects.js';
import { renderProspectCard } from '../components/prospectCard.js';
import { navigate } from '../router.js';

export function renderProspectScreen(ctx, prospectId) {
  const { save } = ctx;
  const { league, meta } = save;
  const userTeam = league.teams.find((t) => t.id === meta.userTeamId);
  const prospect = league.draft?.prospects?.find((p) => p.id === prospectId);

  if (!prospect) {
    return el('div', { className: 'card stack-sm' }, [
      el('p', { text: 'Prospecto não encontrado.' }),
      el('button', { type: 'button', className: 'btn', text: 'Voltar ao Draft', onClick: () => navigate('draft') }),
    ]);
  }

  const scouted = getScoutedProspectView(prospect, userTeam?.scouting ?? 6, meta.seed);

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: 'Relatório de Scouting' }),
        el('p', { className: 'page-subtitle', text: `Nível do departamento de scouting: ${userTeam?.scouting ?? 6}/10` }),
      ]),
      el('button', { type: 'button', className: 'btn', text: '← Voltar ao Draft', onClick: () => navigate('draft') }),
    ]),
    renderProspectCard(scouted),
  ]);
}
