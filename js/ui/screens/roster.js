import { el } from '../../core/dom.js';
import { formatMoney } from '../../core/format.js';
import { renderCapBar } from '../components/capBar.js';
import { renderContractTable } from '../components/contractTable.js';
import { showConfirmModal } from '../components/modal.js';
import { navigate } from '../router.js';

export function renderRosterScreen(ctx) {
  const { save, onToggleTradeBlock, onWaivePlayer } = ctx;
  const { league, meta } = save;
  const team = league.teams.find((t) => t.id === meta.userTeamId);
  const players = team.roster.map((id) => league.players[id]).filter(Boolean).sort((a, b) => b.overall - a.overall);

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: `Elenco · ${team.city} ${team.name}` }),
        el('p', { className: 'page-subtitle', text: `${players.length} jogadores ativos (limite 12–15)` }),
      ]),
      el('div', { className: 'row-wrap' }, [
        el('button', { type: 'button', className: 'btn btn-primary', text: 'Táticas & Rotação', onClick: () => navigate('tactics') }),
        el('button', { type: 'button', className: 'btn', text: 'Finanças', onClick: () => navigate('finances') }),
        el('button', { type: 'button', className: 'btn', text: 'Trocas', onClick: () => navigate('trade') }),
      ]),
    ]),

    el('div', { className: 'card' }, [renderCapBar(team.finance)]),

    renderContractTable(players, {
      tradeBlock: team.tradeBlock || [],
      onToggleBlock: onToggleTradeBlock,
      onWaive: async (player) => {
        const ok = await showConfirmModal({
          title: `Dispensar ${player.name}?`,
          message: `Dispensar ${player.name} libera uma vaga no elenco, mas mantém ${formatMoney(player.contract.salary)} como dead money no cap desta temporada.`,
          confirmLabel: 'Confirmar Dispensa',
          danger: true,
        });
        if (ok) await onWaivePlayer(player.id);
      },
    }),
  ]);
}
