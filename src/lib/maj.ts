/// <reference types="vite-plugin-pwa/client" />
// Mise à jour automatique de l'appli installée, sans jamais avoir à la fermer :
// 1. le service worker cherche une nouvelle version au lancement, à chaque retour sur l'appli et toutes les minutes ;
// 2. en plus, l'appli compare son numéro de construction à /version.json (jamais mis en cache) : si elle est en retard
//    et que le service worker ne suit pas (état bloqué), elle vide ses caches et se recharge d'elle-même ;
// 3. pendant une saisie (formulaire ouvert, champ rempli), rien ne se recharge : un bandeau propose la mise à jour,
//    et elle se fait toute seule dès que la saisie est finie.
import { registerSW } from 'virtual:pwa-register';

const SAISIE = /^\/(connexion|s\/|app\/nouveau|app\/devis\/[^/]+\/modifier|app\/profil\/|app\/bienvenue)/;
const ouverture = Date.now();   // dans les premières secondes, rien n'est saisi : on charge la nouvelle version même sur un formulaire
let prete = false, enRetard = 0, cible = '', reg: ServiceWorkerRegistration | undefined;

const enSaisie = () => SAISIE.test(location.pathname) || document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement
  || [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea')].some(e => !e.readOnly && !e.disabled && e.value.trim() !== '');

const charger = registerSW({
  immediate: true,
  onNeedRefresh() { prete = true; appliquer(); },
  onRegisteredSW(_url, r) { reg = r; },
});

async function verifier() {
  if (document.visibilityState !== 'visible') return;
  reg?.update().catch(() => {});
  try {
    const { build } = await (await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' })).json() as { build?: string };
    if (build && build !== __BUILD__) { enRetard ||= Date.now(); cible = build; appliquer(); }
  } catch { /* hors ligne : on réessaiera */ }
}

// Dernier recours : le service worker n'a pas suivi 20 s après la détection d'une nouvelle version
async function forcer() {
  // une seule fois par version : jamais de boucle de rechargements si le serveur sert un version.json incohérent
  try { if (sessionStorage.getItem('maj-forcee') === cible) return bandeau(true); sessionStorage.setItem('maj-forcee', cible); } catch { /* stockage indisponible */ }
  try {
    for (const r of await navigator.serviceWorker?.getRegistrations() ?? []) await r.unregister();
    for (const k of await caches?.keys() ?? []) await caches.delete(k);
  } finally { location.reload(); }
}

function appliquer() {
  if (!prete && !enRetard) return;
  if (Date.now() - ouverture > 5000 && enSaisie()) return bandeau(true);
  bandeau(false);
  if (prete) charger(true);
  else if (Date.now() - enRetard > 20000) forcer();
}

// Bandeau discret pendant une saisie : « Nouvelle version · Mettre à jour »
let el: HTMLDivElement | null = null;
function bandeau(voir: boolean) {
  if (!voir) { el?.remove(); el = null; return; }
  if (el) return;
  el = document.createElement('div');
  el.setAttribute('role', 'status');
  el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:max(12px,env(safe-area-inset-top));z-index:9999;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 14px;border-radius:999px;background:#111827;color:#fff;font:600 14px/1.2 Inter,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.25)';
  el.innerHTML = '<span>Nouvelle version disponible</span><button style="border:0;border-radius:999px;padding:7px 12px;background:#f5a800;color:#111827;font:inherit;font-weight:800">Mettre à jour</button>';
  el.querySelector('button')!.onclick = () => (prete ? charger(true) : forcer());
  document.body.appendChild(el);
}

document.addEventListener('visibilitychange', verifier);
setInterval(verifier, 60000);
setInterval(appliquer, 3000);   // dès que la saisie est finie (changement de page, champ quitté)
setTimeout(verifier, 1500);
