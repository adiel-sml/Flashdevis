// Tâche programmée (Vercel Cron, chaque matin) : envoie à chaque artisan abonné aux notifications ses rappels du jour
// (devis sans réponse, acompte en attente, facture impayée) et, le lundi, le résumé de sa semaine.
// Vercel l'appelle avec l'en-tête Authorization: Bearer <CRON_SECRET> ; tout autre appel est refusé.
import { admin, type Req, type Res } from './_serveur.js';
import { pousser, pushConfigure } from './_push.js';
import { rappelsDuJour } from '../src/lib/rappels.js';
import type { Devis, RegimeTva } from '../src/lib/types.js';

type Ligne = Record<string, unknown>;
const versDevis = (r: Ligne): Devis => ({
  id: r.id as string, numero: r.numero as string, titre: r.titre as string, client: r.client as Devis['client'], lignes: (r.lignes ?? []) as Devis['lignes'],
  remarques: (r.remarques as string) ?? '', dateCreation: r.cree_le as string, statut: r.statut as Devis['statut'], jeton: r.jeton_signature as string,
  signature: (r.signature as Devis['signature']) ?? undefined, facture: (r.facture as Devis['facture']) ?? undefined, acompte: (r.acompte as Devis['acompte']) ?? undefined,
  envoyeLe: (r.envoye_le as string) ?? undefined, payeeLe: (r.payee_le as string) ?? undefined,
});

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store');
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ erreur: 'Non autorisé' });
  if (!pushConfigure() || !process.env.SUPABASE_SERVICE_ROLE_KEY) { console.error('Rappels : clés VAPID ou SUPABASE_SERVICE_ROLE_KEY manquantes'); return res.status(503).json({ envoye: 0 }); }
  const db = admin();
  const { data: abos, error } = await db.from('push_abonnements').select('user_id');
  if (error) { console.error('Rappels : abonnements illisibles', error.message); return res.status(500).json({ envoye: 0 }); }
  const users = [...new Set((abos ?? []).map(a => a.user_id as string))];
  if (!users.length) return res.status(200).json({ envoye: 0 });
  const [d, e] = await Promise.all([
    db.from('devis').select('id, numero, titre, client, lignes, remarques, cree_le, statut, jeton_signature, signature, facture, acompte, envoye_le, payee_le, user_id').in('user_id', users),
    db.from('entreprises').select('user_id, regime_tva').in('user_id', users),
  ]);
  if (d.error || e.error) { console.error('Rappels : lecture impossible', d.error?.message ?? e.error?.message); return res.status(500).json({ envoye: 0 }); }
  const regime = new Map((e.data ?? []).map(x => [x.user_id as string, (x.regime_tva as RegimeTva) ?? 'normal']));
  const lundi = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long' }).format(new Date()) === 'lundi';
  let envoye = 0;
  for (const u of users) {
    const devis = (d.data ?? []).filter(x => x.user_id === u).map(versDevis);
    for (const n of rappelsDuJour(devis, regime.get(u) ?? 'normal', Date.now(), lundi)) envoye += await pousser(db, u, n);
  }
  return res.status(200).json({ envoye });
}
