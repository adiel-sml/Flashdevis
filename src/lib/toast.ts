// Notifications en haut de l'écran (erreurs et confirmations) : bien visibles, elles disparaissent seules après quelques secondes.
let pile: HTMLDivElement | null = null;

export function toast(message: string, type: 'erreur' | 'ok' = 'erreur') {
  if (!message) return;
  if (!pile || !document.body.contains(pile)) {
    pile = document.createElement('div');
    pile.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:max(14px,env(safe-area-inset-top));z-index:9998;display:grid;gap:8px;width:min(440px,calc(100% - 32px));pointer-events:none';
    document.body.appendChild(pile);
  }
  const el = document.createElement('div');
  el.setAttribute('role', type === 'erreur' ? 'alert' : 'status');
  el.style.cssText = `pointer-events:auto;display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border-radius:16px;font:600 14.5px/1.35 Inter,system-ui,sans-serif;box-shadow:0 10px 30px rgba(17,24,39,.18);transition:opacity .25s,transform .25s;opacity:0;transform:translateY(-8px);${type === 'erreur' ? 'background:#fdecea;color:#9b2c1f;border:1px solid #f5c2bb' : 'background:#e9f6ee;color:#1f6b3a;border:1px solid #bfe3cb'}`;
  el.innerHTML = `<span aria-hidden="true" style="font-size:16px;line-height:1.2">${type === 'erreur' ? '⚠️' : '✓'}</span><span style="flex:1"></span>`;
  el.lastElementChild!.textContent = message;
  el.onclick = () => fermer();
  pile.appendChild(el);
  requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'none'; });
  const fermer = () => { el.style.opacity = '0'; setTimeout(() => el.remove(), 250); };
  setTimeout(fermer, type === 'erreur' ? 6000 : 3500);
}
