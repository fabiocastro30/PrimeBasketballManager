/**
 * Formata valores em milhares ($ mil) para exibição amigável, ex: 140000 -> "$140.0M".
 */
export function formatMoney(thousands) {
  const abs = Math.abs(thousands);
  const sign = thousands < 0 ? '-' : '';
  if (abs >= 1000) {
    return `${sign}$${(abs / 1000).toFixed(1)}M`;
  }
  return `${sign}$${abs}K`;
}

export function formatHeight(cm) {
  return `${(cm / 100).toFixed(2)}m`;
}

export function formatWeight(kg) {
  return `${kg} kg`;
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getOvrClass(ovr) {
  if (ovr >= 90) return 'ovr-elite';
  if (ovr >= 85) return 'ovr-star';
  if (ovr >= 78) return 'ovr-starter';
  if (ovr >= 70) return 'ovr-rotation';
  return 'ovr-bench';
}
