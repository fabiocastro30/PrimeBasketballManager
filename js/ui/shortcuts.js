import { openCommandPalette } from './commandPalette.js';
import { navigate } from './router.js';

/**
 * Registra atalhos globais de teclado (Ctrl+K, ?, S, L, Esc).
 */
export function registerGlobalShortcuts({ getSave, actions }) {
  window.addEventListener('keydown', (e) => {
    const tag = (e.target?.tagName || '').toLowerCase();
    const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette({ save: getSave(), actions });
      return;
    }

    if (e.key === 'Escape') {
      const palette = document.getElementById('cmd-palette-root');
      if (palette) palette.remove();
      return;
    }

    if (isTyping) return;

    if (e.key === '?') {
      e.preventDefault();
      navigate('help');
    } else if (e.key.toLowerCase() === 's' && getSave()) {
      e.preventDefault();
      actions.onSeasonAction?.('advanceDay');
    } else if (e.key.toLowerCase() === 'l' && getSave()) {
      e.preventDefault();
      navigate('exhibition');
    }
  });
}
