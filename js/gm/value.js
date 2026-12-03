import { clamp } from '../core/math.js';
import { computeSalary } from '../generation/player.js';

/**
 * Calcula valor de mercado de um jogador para avaliação de trocas.
 * Monotônico em overall, inverso em idade (após auge) e salário excessivo.
 */
export function computePlayerValue(player, { gmProfile = null } = {}) {
  const ovr = player.overall ?? 65;
  const pot = player.potential ?? ovr;
  const age = player.age ?? 25;

  const talent = Math.pow(Math.max(0, ovr - 45) / 55, 2) * 120;
  const ageCurve = age <= 25 ? 1.10 : age <= 29 ? 1.00 : age <= 32 ? 0.85 : 0.65;
  const potWeight = age <= 22 ? 1.4 : age <= 25 ? 0.9 : 0.35;
  const potentialBonus = Math.max(0, pot - ovr) * potWeight;

  const expectedSalary = computeSalary(ovr, age, pot, null);
  const actualSalary = player.contract?.salary ?? expectedSalary;
  const contractDelta = ((expectedSalary - actualSalary) / 1000) * 0.6;

  let optionAdjust = 0;
  if (player.contract?.option === 'team') optionAdjust = 2.5;
  if (player.contract?.option === 'player') optionAdjust = -2.0;

  let mult = 1.0;
  if (gmProfile) {
    if (gmProfile.needs?.includes(player.position)) mult *= 1.10;
    if (gmProfile.timeline === 'rebuild' && age <= 24) mult *= 1.12;
    if (gmProfile.timeline === 'winNow' && ovr >= 82) mult *= 1.12;
  }

  const raw = (talent * ageCurve + potentialBonus + contractDelta + optionAdjust) * mult;
  return Number(Math.max(1, raw).toFixed(2));
}

/**
 * Calcula valor de uma escolha de Draft (1ª ou 2ª rodada, até 4 anos à frente).
 */
export function computePickValue(pick, currentYear = 2026) {
  const base = pick.round === 1 ? 32 : 8;
  const yearsAhead = Math.max(0, (pick.year ?? currentYear) - currentYear);

  let protFactor = 1.0;
  if (pick.protection?.type === 'lottery') {
    protFactor = 0.78;
  } else if (pick.protection?.type === 'top') {
    protFactor = clamp(1 - (pick.protection.n || 4) * 0.025, 0.55, 0.95);
  }

  return Number((base * Math.pow(0.90, yearsAhead) * protFactor).toFixed(2));
}
