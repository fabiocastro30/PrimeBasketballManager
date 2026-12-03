/**
 * Roteador simples baseado em hash (#/rota/param) compatível com GitHub Pages.
 */
export function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw) return { route: 'home', param: null };
  const parts = raw.split('/');
  return {
    route: parts[0] || 'home',
    param: parts[1] ? decodeURIComponent(parts[1]) : null,
  };
}

export function navigate(route, param = null) {
  const target = param ? `#/${route}/${encodeURIComponent(param)}` : `#/${route}`;
  if (window.location.hash === target) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = target;
  }
}
