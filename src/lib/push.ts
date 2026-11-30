// Notifications push sur ce téléphone ou ce navigateur. Sur iPhone, elles ne marchent que dans l'appli installée sur l'écran d'accueil (iOS 16.4 et plus).
import { jetonAcces, supabase } from './supabase';
import { ErreurAffichable } from './erreurs';

const CLE = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
export const pushPossible = () => !!(CLE && supabase && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window);
export const iosHorsAppli = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !(navigator as { standalone?: boolean }).standalone && !matchMedia('(display-mode: standalone)').matches;

const versOctets = (b64: string) => { const s = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };

export async function pushActif() {
  if (!pushPossible()) return false;
  const reg = await navigator.serviceWorker.getRegistration();
  return !!(await reg?.pushManager.getSubscription()) && Notification.permission === 'granted';
}

export async function activerPush() {
  if (await Notification.requestPermission() !== 'granted') throw new ErreurAffichable('Notifications refusées. Autorisez-les dans les réglages du téléphone pour FlashDevis.');
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription() ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: versOctets(CLE!) });
  const j = sub.toJSON(), { data } = await supabase!.auth.getUser();
  const { error } = await supabase!.from('push_abonnements').upsert({ endpoint: sub.endpoint, user_id: data.user!.id, p256dh: j.keys!.p256dh, auth: j.keys!.auth });
  if (error) throw new ErreurAffichable('Activation impossible. Vérifiez votre connexion et réessayez.');
}

export async function couperPush() {
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  if (!sub) return;
  await supabase!.from('push_abonnements').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}

/** Notification de test envoyée par le serveur : renvoie un message d'erreur si rien n'est parti, sinon null */
export async function testerPush() {
  const r = await fetch('/api/tester-notification', { method: 'POST', headers: { Authorization: `Bearer ${await jetonAcces()}` } }).catch(() => null);
  const j = await r?.json().catch(() => null) as { envoye?: number; erreur?: string } | null;
  return j?.envoye ? null : (j?.erreur ?? 'Le serveur ne répond pas. Vérifiez votre connexion.');
}
