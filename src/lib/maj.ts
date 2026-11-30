/// <reference types="vite-plugin-pwa/client" />
// Mise à jour de l'appli installée : on cherche une nouvelle version au lancement et à chaque retour sur l'appli,
// puis on la charge tout de suite, sauf pendant une saisie (formulaire ouvert ou champ rempli) pour ne rien perdre.
import { registerSW } from 'virtual:pwa-register';

const SAISIE = /^\/(connexion|s\/|app\/nouveau|app\/devis\/[^/]+\/modifier|app\/profil\/|app\/bienvenue)/;
let prete = false;
const ouverture = Date.now();   // dans les premières secondes, rien n'est saisi : on charge la nouvelle version même sur une page de formulaire

const enSaisie = () => SAISIE.test(location.pathname) || document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement
  || [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea')].some(e => !e.readOnly && !e.disabled && e.value.trim() !== '');

const charger = registerSW({
  immediate: true,
  onNeedRefresh() { prete = true; appliquer(); },
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  },
});

function appliquer() { if (prete && (Date.now() - ouverture < 5000 || !enSaisie())) charger(true); }
setInterval(appliquer, 3000);   // dès que la saisie est finie (changement de page, champ quitté)
