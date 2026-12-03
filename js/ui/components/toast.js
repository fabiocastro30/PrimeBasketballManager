import { el } from '../../core/dom.js';

export function showToast(message, type = 'info', durationMs = 3200) {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = el('div', { className: `toast toast-${type}`, text: message });
  root.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, durationMs);
}
