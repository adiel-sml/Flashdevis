// Notifications push vers les téléphones d'un artisan (abonnements enregistrés dans push_abonnements). Sans clés VAPID : rien n'est envoyé.
import webpush from 'web-push';
import type { SupabaseClient } from '@supabase/supabase-js';

export const pushConfigure = () => !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

/** Envoie la notification à chaque téléphone abonné ; supprime les abonnements expirés. Renvoie le nombre de téléphones atteints. */
export async function pousser(db: SupabaseClient, userId: string, notif: { title: string; body: string; url: string }) {
  if (!pushConfigure()) return 0;
  webpush.setVapidDetails('mailto:contact@opsvera.fr', process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  const { data: subs, error } = await db.from('push_abonnements').select('endpoint, p256dh, auth').eq('user_id', userId);
  if (error) { console.error('Push : abonnements illisibles', error.message); return 0; }
  const payload = JSON.stringify(notif);
  const res = await Promise.all((subs ?? []).map(s => webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400 })
    .then(() => 1, async (e: { statusCode?: number; body?: string }) => {
      if (e.statusCode === 404 || e.statusCode === 410) await db.from('push_abonnements').delete().eq('endpoint', s.endpoint);
      else console.error('Push refusé :', e.statusCode, e.body);
      return 0;
    })));
  return res.reduce((a: number, b) => a + b, 0);
}
