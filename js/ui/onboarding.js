import { el } from '../core/dom.js';

const ONBOARDING_KEY = 'pbm_onboarding_done';

export function shouldShowOnboarding() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(ONBOARDING_KEY) !== '1';
  } catch {
    return false;
  }
}

export function dismissOnboarding() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ONBOARDING_KEY, '1');
    }
  } catch {
    // ignore
  }
}

export function renderOnboardingBanner(onDismiss) {
  if (!shouldShowOnboarding()) return null;

  return el('div', { className: 'card stack-sm', style: { borderColor: 'var(--accent)', marginBottom: '1rem' } }, [
    el('div', { className: 'card-header' }, [
      el('h2', { className: 'card-title', text: 'Bem-vindo ao Prime Basketball Manager!' }),
      el('button', {
        type: 'button',
        className: 'btn btn-sm',
        text: 'Entendi',
        onClick: () => {
          dismissOnboarding();
          if (onDismiss) onDismiss();
        },
      }),
    ]),
    el('div', { className: 'grid-3', style: { fontSize: '0.84rem' } }, [
      el('div', { text: '1. Explore o Hub e ajuste suas Táticas e Rotação (240 min).' }),
      el('div', { text: '2. Avance a temporada (atalho S) ou jogue ao vivo no Modo TV.' }),
      el('div', { text: '3. Use Ctrl+K para buscar times, telas e ações rapidamente.' }),
    ]),
  ]);
}
