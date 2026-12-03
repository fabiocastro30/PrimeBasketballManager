import { el } from '../../core/dom.js';
import { formatMoney, getOvrClass } from '../../core/format.js';

export function renderPlayerRow(player, { onClick } = {}) {
  const isStarter = player.depth < 5;

  return el('tr', { className: onClick ? 'clickable' : '', onClick }, [
    el('td', { className: 'mono text-muted', text: isStarter ? `T${player.depth + 1}` : `R${player.depth - 4}` }),
    el('td', {}, [
      el('span', { className: 'badge badge-pos', text: player.position }),
    ]),
    el('td', {}, [
      el('strong', { text: player.name }),
      el('span', { className: 'text-muted', style: { fontSize: '0.78rem', marginLeft: '0.4rem' }, text: player.country }),
    ]),
    el('td', { className: 'mono', text: player.age }),
    el('td', {}, [
      el('span', { className: `ovr-pill ${getOvrClass(player.overall)}`, text: player.overall }),
    ]),
    el('td', { className: 'mono text-muted', text: player.potential }),
    el('td', { className: 'mono', text: formatMoney(player.contract.salary) }),
    el('td', { className: 'mono text-muted', text: `${player.contract.years}a` }),
  ]);
}
