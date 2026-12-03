import { ECONOMY } from '../config/constants.js';
import { clamp } from '../core/math.js';

/**
 * Calcula multa progressiva de Luxury Tax (valores em $ mil).
 */
export function computeLuxuryTaxBill(payroll, taxLine = ECONOMY.LUXURY_TAX) {
  const excess = Math.max(0, payroll - taxLine);
  if (excess === 0) return 0;

  const brackets = [
    [5_000, 1.5],
    [5_000, 1.75],
    [5_000, 2.5],
    [5_000, 3.25],
    [Infinity, 4.25],
  ];

  let remaining = excess;
  let bill = 0;
  for (const [size, rate] of brackets) {
    const chunk = Math.min(remaining, size);
    bill += chunk * rate;
    remaining -= chunk;
    if (remaining <= 0) break;
  }
  return Math.round(bill);
}

/**
 * Salário máximo permitido por experiência aproximada (idade).
 */
export function getMaxSalaryForPlayer(player) {
  const exp = Math.max(0, (player.age ?? 24) - 19);
  const pct = exp >= 10 ? 0.35 : exp >= 7 ? 0.30 : 0.25;
  return Math.round(ECONOMY.SALARY_CAP * pct);
}

export function getMinSalaryForPlayer(player) {
  const exp = Math.max(0, (player.age ?? 22) - 19);
  return clamp(Math.round(ECONOMY.MIN_SALARY + Math.min(exp, 10) * 220), ECONOMY.MIN_SALARY, 3_400);
}

/**
 * Recalcula finanças completas do time (folha, deadMoney, capSpace, taxBill).
 */
export function recalculateTeamFinance(team, playersMap) {
  let activePayroll = 0;
  for (const pid of team.roster || []) {
    const p = playersMap[pid];
    if (p?.contract) {
      activePayroll += p.contract.salary || 0;
    }
  }
  const deadMoney = team.finance?.deadMoney || 0;
  const payroll = activePayroll + deadMoney;
  const capSpace = ECONOMY.SALARY_CAP - payroll;
  const taxBill = computeLuxuryTaxBill(payroll);

  team.finance = {
    ...(team.finance || {}),
    activePayroll,
    deadMoney,
    payroll,
    capSpace,
    taxBill,
    mleUsed: Boolean(team.finance?.mleUsed),
    biAnnualUsed: Boolean(team.finance?.biAnnualUsed),
  };

  return team.finance;
}

/**
 * Projeção plurianual (ano atual + 3) de compromissos salariais.
 */
export function projectMultiYearPayroll(team, playersMap, currentYear) {
  const years = [0, 1, 2, 3].map((offset) => ({
    year: currentYear + offset,
    committed: offset === 0 ? team.finance?.deadMoney || 0 : 0,
    expiringCount: 0,
    optionCount: 0,
  }));

  for (const pid of team.roster || []) {
    const p = playersMap[pid];
    if (!p?.contract) continue;
    const remYears = Math.max(1, p.contract.years || 1);
    for (let i = 0; i < Math.min(remYears, 4); i++) {
      years[i].committed += p.contract.salary;
      if (i === remYears - 1 && p.contract.option) {
        years[i].optionCount += 1;
      }
    }
    if (remYears === 1) {
      years[0].expiringCount += 1;
    }
  }

  return years.map((y) => ({
    ...y,
    capSpace: ECONOMY.SALARY_CAP - y.committed,
    taxBill: computeLuxuryTaxBill(y.committed),
  }));
}

/**
 * Valida se o time pode assinar um contrato com salário dado (cap, MLE, Bi-Annual ou Mínimo).
 */
export function validateContractSigning(team, salary, player, { useBird = false } = {}) {
  const minSal = getMinSalaryForPlayer(player);
  if ((team.roster?.length || 0) >= ECONOMY.MAX_ROSTER) {
    return { valid: false, reason: 'Elenco cheio (15 jogadores). Dispense alguém antes.' };
  }

  const capSpace = team.finance?.capSpace ?? 0;
  if (salary <= minSal) {
    return { valid: true, exception: 'minimum' };
  }
  if (capSpace >= salary) {
    return { valid: true, exception: 'cap_space' };
  }
  if (useBird) {
    const prev = player.contract?.salary || minSal;
    const maxBird = Math.min(getMaxSalaryForPlayer(player), Math.round(prev * 1.2));
    if (salary <= maxBird) {
      return { valid: true, exception: 'bird' };
    }
  }
  if (!team.finance?.mleUsed && salary <= ECONOMY.MLE_SALARY) {
    return { valid: true, exception: 'mle' };
  }
  if (!team.finance?.biAnnualUsed && salary <= ECONOMY.BAE_SALARY) {
    return { valid: true, exception: 'bae' };
  }

  return {
    valid: false,
    reason: `Sem espaço no cap (${capSpace}) nem exceção disponível para $${(salary / 1000).toFixed(1)}M.`,
  };
}
