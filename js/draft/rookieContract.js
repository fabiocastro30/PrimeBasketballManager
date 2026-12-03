import { ECONOMY } from '../config/constants.js';
import { clamp } from '../core/math.js';

/**
 * Escala salarial de rookie (em $ mil): pick 1 ~$10.5M, pick 30 ~$2.4M, 2ª rodada ~$1.2M-$1.6M.
 */
export function computeRookieSalary(pickNumber, round) {
  if (round === 2 || pickNumber > 30) {
    return ECONOMY.MIN_SALARY + (pickNumber <= 40 ? 300 : 0);
  }
  const t = clamp((pickNumber - 1) / 29, 0, 1);
  const salary = 10_500 - Math.pow(t, 0.78) * (10_500 - 2_400);
  return Math.round(salary / 50) * 50;
}

/**
 * Gera o contrato padrão de calouro conforme a rodada do Draft:
 * - 1ª rodada: 4 anos (2 garantidos + opções de time nos anos 3 e 4)
 * - 2ª rodada: 2 anos (1 garantido + opção de time no ano 2)
 */
export function buildRookieContract(pickNumber, round, seasonYear) {
  const salary = computeRookieSalary(pickNumber, round);
  if (round === 1) {
    return {
      salary,
      years: 4,
      signedYear: seasonYear,
      guaranteed: true,
      option: 'team',
      optionYears: [3, 4],
      optionType: 'team',
      rolePromise: pickNumber <= 14 ? 'starter' : 'rotation',
    };
  }
  return {
    salary,
    years: 2,
    signedYear: seasonYear,
    guaranteed: true,
    option: 'team',
    optionYears: [2],
    optionType: 'team',
    rolePromise: 'bench',
  };
}
