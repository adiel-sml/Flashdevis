// Installation sur l'écran d'accueil : Android et ordinateur proposent leur fenêtre d'installation, l'iPhone passe par le menu Partager
import { useSyncExternalStore } from 'react';

type Invite = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> };
let invite: Invite | null = null;
const abonnes = new Set<() => void>();
const prevenir = () => abonnes.forEach(f => f());
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e as Invite; prevenir(); });
  window.addEventListener('appinstalled', () => { invite = null; prevenir(); });
}

export const estInstallee = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
export const estIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const estAndroid = () => /android/i.test(navigator.userAgent);

// true si l'appli peut être proposée à l'installation sur cet appareil
export const useInstallable = () => useSyncExternalStore(f => { abonnes.add(f); return () => abonnes.delete(f); },
  () => !estInstallee() && (!!invite || estIos() || estAndroid()));

// Ouvre la fenêtre d'installation du navigateur ; false s'il faut montrer les étapes à la main
export async function installer() {
  if (!invite) return false;
  const e = invite; invite = null; await e.prompt(); await e.userChoice.catch(() => undefined); prevenir();
  return true;
}
