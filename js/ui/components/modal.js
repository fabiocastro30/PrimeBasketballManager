import { clear, el } from '../../core/dom.js';

export function showConfirmModal({ title, message, confirmLabel = 'Confirmar', danger = false }) {
  const root = document.getElementById('modal-root');
  if (!root) return Promise.resolve(false);

  return new Promise((resolve) => {
    const close = (result) => {
      root.classList.remove('open');
      root.setAttribute('aria-hidden', 'true');
      clear(root);
      resolve(result);
    };

    const panel = el('div', { className: 'modal-panel', role: 'dialog', 'aria-modal': 'true' }, [
      el('h3', { className: 'card-title', text: title }),
      el('p', { className: 'text-muted', text: message }),
      el('div', { className: 'modal-actions' }, [
        el('button', {
          type: 'button',
          className: 'btn',
          text: 'Cancelar',
          onClick: () => close(false),
        }),
        el('button', {
          type: 'button',
          className: `btn ${danger ? 'btn-danger' : 'btn-primary'}`,
          text: confirmLabel,
          onClick: () => close(true),
        }),
      ]),
    ]);

    clear(root);
    root.appendChild(panel);
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');
  });
}
