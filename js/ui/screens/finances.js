import { ECONOMY } from '../../config/constants.js';
import { el } from '../../core/dom.js';
import { formatMoney } from '../../core/format.js';
import { projectMultiYearPayroll } from '../../gm/salary.js';
import { renderCapBar } from '../components/capBar.js';

export function renderFinancesScreen(ctx) {
  const { save } = ctx;
  const { league, meta } = save;
  const team = league.teams.find((t) => t.id === meta.userTeamId);
  const f = team.finance;
  const projection = projectMultiYearPayroll(team, league.players, league.seasonYear || 2026);

  const alerts = [];
  if (f.payroll > ECONOMY.LUXURY_TAX) alerts.push(`Acima da Luxury Tax: multa estimada de ${formatMoney(f.taxBill)}.`);
  else if (f.payroll > ECONOMY.SALARY_CAP) alerts.push('Acima do Salary Cap: contratações apenas via exceções (MLE/BAE/Mínimo).');
  if (f.payroll < ECONOMY.SALARY_FLOOR) alerts.push(`Abaixo do piso salarial (${formatMoney(ECONOMY.SALARY_FLOOR)}).`);
  if (team.roster.length < ECONOMY.MIN_ROSTER) alerts.push(`Elenco com ${team.roster.length} jogadores (mínimo ${ECONOMY.MIN_ROSTER}).`);

  return el('section', { className: 'stack-md' }, [
    el('div', { className: 'page-header' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: `Finanças & Cap · ${team.city} ${team.name}` }),
        el('p', { className: 'page-subtitle', text: 'Folha salarial, espaço no cap, multa de luxo e projeção plurianual.' }),
      ]),
    ]),

    el('div', { className: 'card stack-sm' }, [
      renderCapBar(f),
      alerts.length
        ? el('div', { className: 'text-warning', style: { fontSize: '0.85rem' }, text: alerts.join(' · ') })
        : el('div', { className: 'text-success', style: { fontSize: '0.85rem' }, text: 'Situação salarial saudável.' }),
    ]),

    el('div', { className: 'grid-3' }, [
      el('div', { className: 'card kpi' }, [
        el('span', { className: 'kpi-label', text: 'Espaço no Cap' }),
        el('span', { className: `kpi-value ${f.capSpace < 0 ? 'text-danger' : 'text-success'}`, text: formatMoney(f.capSpace) }),
        el('span', { className: 'text-muted', style: { fontSize: '0.8rem' }, text: `Dead Money: ${formatMoney(f.deadMoney || 0)}` }),
      ]),
      el('div', { className: 'card kpi' }, [
        el('span', { className: 'kpi-label', text: 'Multa de Luxo (Tax Bill)' }),
        el('span', { className: `kpi-value ${f.taxBill > 0 ? 'text-danger' : ''}`, text: formatMoney(f.taxBill || 0) }),
        el('span', { className: 'text-muted', style: { fontSize: '0.8rem' }, text: `Linha de luxo: ${formatMoney(ECONOMY.LUXURY_TAX)}` }),
      ]),
      el('div', { className: 'card kpi' }, [
        el('span', { className: 'kpi-label', text: 'Exceções Disponíveis' }),
        el('span', { className: 'kpi-value', text: `${f.mleUsed ? 'MLE Usada' : 'MLE $12.9M'}` }),
        el('span', { className: 'text-muted', style: { fontSize: '0.8rem' }, text: `${f.biAnnualUsed ? 'Bi-Annual Usada' : 'Bi-Annual $4.7M'}` }),
      ]),
    ]),

    el('div', { className: 'card stack-sm' }, [
      el('h2', { className: 'card-title', text: 'Projeção Plurianual (Ano Atual + 3)' }),
      el('div', { className: 'table-wrap' }, [
        el('table', { className: 'data-table' }, [
          el('thead', {}, [
            el('tr', {}, [
              el('th', { text: 'Temporada' }),
              el('th', { text: 'Comprometido' }),
              el('th', { text: 'Cap Space Proj.' }),
              el('th', { text: 'Luxury Tax Proj.' }),
              el('th', { text: 'Opções' }),
            ]),
          ]),
          el(
            'tbody',
            {},
            projection.map((y) =>
              el('tr', {}, [
                el('td', { className: 'mono', style: { fontWeight: '700' }, text: y.year }),
                el('td', { className: 'mono', text: formatMoney(y.committed) }),
                el('td', { className: `mono ${y.capSpace < 0 ? 'text-danger' : 'text-success'}`, text: formatMoney(y.capSpace) }),
                el('td', { className: 'mono', text: formatMoney(y.taxBill) }),
                el('td', { className: 'mono text-muted', text: y.optionCount > 0 ? `${y.optionCount} opção(ões)` : '—' }),
              ])
            )
          ),
        ]),
      ]),
    ]),
  ]);
}
