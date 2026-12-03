import { el } from '../../core/dom.js';
import { formatMoney, getOvrClass } from '../../core/format.js';
import { navigate } from '../router.js';

export function renderContractTable(players, { tradeBlock = [], onToggleBlock, onWaive } = {}) {
  const blockSet = new Set(tradeBlock);

  return el('div', { className: 'table-wrap' }, [
    el('table', { className: 'data-table' }, [
      el('thead', {}, [
        el('tr', {}, [
          el('th', { text: 'Pos' }),
          el('th', { text: 'Jogador' }),
          el('th', { text: 'Idade' }),
          el('th', { text: 'OVR' }),
          el('th', { text: 'POT' }),
          el('th', { text: 'Salário' }),
          el('th', { text: 'Anos' }),
          el('th', { text: 'Opção' }),
          el('th', { text: 'Ações' }),
        ]),
      ]),
      el(
        'tbody',
        {},
        players.map((p) => {
          const inBlock = blockSet.has(p.id);
          const optLabel = p.contract?.option === 'team' ? 'Time' : p.contract?.option === 'player' ? 'Jogador' : '—';

          return el('tr', {}, [
            el('td', {}, [el('span', { className: 'badge badge-pos', text: p.position })]),
            el('td', { className: 'clickable', style: { fontWeight: '700' }, text: p.name, onClick: () => navigate('player', p.id) }),
            el('td', { className: 'mono', text: p.age }),
            el('td', {}, [el('span', { className: `ovr-pill ${getOvrClass(p.overall)}`, text: p.overall })]),
            el('td', { className: 'mono text-muted', text: p.potential }),
            el('td', { className: 'mono', text: formatMoney(p.contract?.salary || 0) }),
            el('td', { className: 'mono', text: `${p.contract?.years || 1}a` }),
            el('td', { className: 'text-muted', text: optLabel }),
            el('td', {}, [
              el('div', { className: 'row-wrap' }, [
                onToggleBlock
                  ? el('button', {
                      type: 'button',
                      className: `btn btn-sm ${inBlock ? 'btn-primary' : ''}`,
                      text: inBlock ? 'No Block' : 'Trade Block',
                      onClick: () => onToggleBlock(p.id),
                    })
                  : null,
                onWaive
                  ? el('button', {
                      type: 'button',
                      className: 'btn btn-danger btn-sm',
                      text: 'Dispensar',
                      onClick: () => onWaive(p),
                    })
                  : null,
              ]),
            ]),
          ]);
        })
      ),
    ]),
  ]);
}
