import { ECONOMY } from '../../config/constants.js';
import { el } from '../../core/dom.js';
import { formatMoney } from '../../core/format.js';

export function renderCapBar(finance) {
  const payroll = finance?.payroll || 0;
  const pct = Math.min(100, Math.round((payroll / (ECONOMY.LUXURY_TAX * 1.15)) * 100));
  const cls =
    payroll > ECONOMY.LUXURY_TAX
      ? 'over-tax'
      : payroll > ECONOMY.SALARY_CAP
      ? 'over-cap'
      : '';

  return el('div', { className: 'cap-bar-wrap' }, [
    el('div', { className: 'row-wrap', style: { justifyContent: 'space-between', fontSize: '0.82rem' } }, [
      el('span', { text: `Folha: ${formatMoney(payroll)}` }),
      el('span', {
        className: 'text-muted',
        text: `Piso ${formatMoney(ECONOMY.SALARY_FLOOR)} · Cap ${formatMoney(ECONOMY.SALARY_CAP)} · Luxo ${formatMoney(ECONOMY.LUXURY_TAX)}`,
      }),
    ]),
    el('div', { className: 'cap-bar-track' }, [
      el('div', { className: `cap-bar-fill ${cls}`, style: { width: `${pct}%` } }),
    ]),
  ]);
}
