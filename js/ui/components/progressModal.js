import { clear, el } from '../../core/dom.js';

export function showProgressModal({ title = 'Simulando temporada...', onCancel } = {}) {
  const root = document.getElementById('modal-root');
  if (!root) return { update: () => {}, close: () => {} };

  const statusText = el('p', { className: 'text-muted', text: 'Iniciando simulação...' });
  const fill = el('div', { className: 'progress-bar-fill', style: { width: '0%' } });

  const panel = el('div', { className: 'modal-panel', role: 'dialog', 'aria-modal': 'true' }, [
    el('h3', { className: 'card-title', text: title }),
    statusText,
    el('div', { className: 'progress-bar-track' }, [fill]),
    el('div', { className: 'modal-actions' }, [
      el('button', {
        type: 'button',
        className: 'btn btn-danger btn-sm',
        text: 'Cancelar',
        onClick: () => {
          if (onCancel) onCancel();
        },
      }),
    ]),
  ]);

  clear(root);
  root.appendChild(panel);
  root.classList.add('open');
  root.setAttribute('aria-hidden', 'false');

  return {
    update(completed, total, dateStr) {
      const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
      fill.style.width = `${pct}%`;
      statusText.textContent = `${completed}/${total} jogos (${pct}%)${dateStr ? ` · Data: ${dateStr}` : ''}`;
    },
    close() {
      root.classList.remove('open');
      root.setAttribute('aria-hidden', 'true');
      clear(root);
    },
  };
}
