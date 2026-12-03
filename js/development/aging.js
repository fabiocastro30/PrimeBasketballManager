/**
 * Tendência base de evolução/regressão por faixa etária.
 */
export function getAgeTrend(age) {
  if (age <= 21) return 3.2;
  if (age <= 24) return 2.0;
  if (age <= 27) return 0.5;
  if (age <= 30) return -0.3;
  if (age <= 33) return -1.8;
  return -3.6;
}
