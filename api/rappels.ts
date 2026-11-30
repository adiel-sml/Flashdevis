// Tâche programmée (Vercel Cron, chaque matin) :
// 1. notifications push à chaque artisan abonné : devis sans réponse, acompte en attente, facture impayée, et le lundi le résumé de sa semaine ;
// 2. relances automatiques par e-mail au client (artisans qui ont activé l'option) : avant et après l'échéance des factures.
// Vercel l'appelle avec l'en-tête Authorization: Bearer <CRON_SECRET> ; tout autre appel est refusé.
import { admin, origine, type Req, type Res } from './_serveur.js';
import { pousser, pushConfigure } from './_push.js';
import { rappelsDuJour } from '../src/lib/rappels.js';
import { mailRelance, relanceDue } from '../src/lib/relances.js';
import { cleClient, resteDu } from '../src/lib/suivi.js';
import type { Devis, Entreprise, RegimeTva } from '../src/lib/types.js';

type Ligne = Record<string, unknown>;
const versDevis = (r: Ligne): Devis => ({
  id: r.id as string, numero: r.numero as string, titre: r.titre as string, client: r.client as Devis['client'], lignes: (r.lignes ?? []) as Devis['lignes'],
  remarques: (r.remarques as string) ?? '', dateCreation: r.cree_le as string, statut: r.statut as Devis['statut'], jeton: r.jeton_signature as string,
  signature: (r.signature as Devis['signature']) ?? undefined, facture: (r.facture as Devis['facture']) ?? undefined, acompte: (r.acompte as Devis['acompte']) ?? undefined,
  envoyeLe: (r.envoye_le as string) ?? undefined, payeeLe: (r.payee_le as string) ?? undefined,
  relanceAutoEtape: Number(r.relance_auto_etape ?? 0), relancesStop: !!r.relances_stop,
});
const echapper = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

async function envoyerMail(a: string, de: string, repondreA: string, sujet: string, paragraphes: string[], lienStop: string) {
  const html = `<div style="font-family:Arial,sans-serif;color:#111827;max-width:520px;font-size:15px;line-height:1.5">${paragraphes.map(p => `<p style="margin:0 0 14px">${echapper(p).replace(/\n/g, '<br>')}</p>`).join('')}
    <p style="color:#7a808c;font-size:12px;margin-top:24px">Rappel automatique envoyé de la part de ${echapper(de)} avec FlashDevis. Pour toute question, répondez simplement à cet e-mail.<br><a href="${lienStop}" style="color:#7a808c">Ne plus recevoir de rappel pour cette facture</a></p></div>`;
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST', headers: { 'api-key': process.env.BREVO_API_KEY!, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: { name: de || 'FlashDevis', email: process.env.BREVO_EXPEDITEUR }, to: [{ email: a }], ...(repondreA ? { replyTo: { email: repondreA } } : {}), subject: sujet, htmlContent: html, textContent: paragraphes.join('\n\n') }),
  }).catch(() => null);
  if (!r?.ok) console.error('Brevo (relance) :', r?.status, await r?.text().catch(() => ''));
  return !!r?.ok;
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store');
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ erreur: 'Non autorisé' });
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) { console.error('Rappels : SUPABASE_SERVICE_ROLE_KEY manquante'); return res.status(503).json({ envoye: 0 }); }
  const mail = !!(process.env.BREVO_API_KEY && process.env.BREVO_EXPEDITEUR), push = pushConfigure();
  const db = admin();
  const [abos, auto] = await Promise.all([
    push ? db.from('push_abonnements').select('user_id') : Promise.resolve({ data: [], error: null }),
    mail ? db.from('entreprises').select('user_id').eq('relances_auto', true) : Promise.resolve({ data: [], error: null }),   // sans la migration 0009 : erreur, pas de relances
  ]);
  if (abos.error) { console.error('Rappels : abonnements illisibles', abos.error.message); return res.status(500).json({ envoye: 0 }); }
  if (auto.error) console.error('Rappels : relances automatiques indisponibles', auto.error.message);
  const abonnes = new Set((abos.data ?? []).map(a => a.user_id as string)), relances = new Set((auto.error ? [] : auto.data ?? []).map(a => a.user_id as string));
  const users = [...new Set([...abonnes, ...relances])];
  if (!users.length) return res.status(200).json({ envoye: 0, relances: 0 });
  const [d, e, c] = await Promise.all([
    db.from('devis').select('*').in('user_id', users),
    db.from('entreprises').select('*').in('user_id', users),
    relances.size ? db.from('clients').select('user_id, nom, email').in('user_id', [...relances]) : Promise.resolve({ data: [], error: null }),
  ]);
  if (d.error || e.error) { console.error('Rappels : lecture impossible', d.error?.message ?? e.error?.message); return res.status(500).json({ envoye: 0 }); }
  const ent = new Map((e.data ?? []).map(x => [x.user_id as string, x as Ligne]));
  const lundi = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long' }).format(new Date()) === 'lundi';
  let envoye = 0, relancees = 0;
  for (const u of users) {
    const lignes = (d.data ?? []).filter(x => x.user_id === u), devis = lignes.map(versDevis);
    const x = ent.get(u) ?? {}, regime = (x.regime_tva as RegimeTva) ?? 'normal';
    if (abonnes.has(u)) for (const n of rappelsDuJour(devis, regime, Date.now(), lundi)) envoye += await pousser(db, u, n);
    if (!relances.has(u)) continue;
    const e2: Pick<Entreprise, 'nom' | 'telephone' | 'email' | 'conditionsPaiement' | 'regimeTva'> = { nom: (x.nom as string) ?? '', telephone: (x.telephone as string) ?? '', email: (x.email as string) ?? '', conditionsPaiement: (x.conditions_paiement as string) ?? '', regimeTva: regime };
    for (const dv of devis) {
      const k = relanceDue(dv);
      const a = dv.client.email?.trim() || (c.data ?? []).find(y => y.user_id === u && cleClient(y.nom as string) === cleClient(dv.client.nom) && (y.email as string)?.trim())?.email?.trim();
      if (!k || !a) continue;
      // réserve l'envoi (une seule relance par étape, même si la tâche tourne deux fois), puis envoie ; en cas d'échec, on rend la main
      const { data: pris } = await db.from('devis').update({ relance_auto_etape: k, relance_auto_le: new Date().toISOString() }).eq('id', dv.id).lt('relance_auto_etape', k).select('id');
      if (!pris?.length) continue;
      const m = mailRelance(dv, e2, k);
      if (!(await envoyerMail(a, e2.nom, e2.email, m.sujet, m.paragraphes, `${origine(req)}/api/relances-stop?j=${dv.jeton}`))) {
        await db.from('devis').update({ relance_auto_etape: dv.relanceAutoEtape ?? 0, relance_auto_le: null }).eq('id', dv.id);
        continue;
      }
      relancees++;
      if (push) await pousser(db, u, { title: `Relance envoyée à ${dv.client.nom || 'votre client'}`, body: `Facture ${dv.facture!.numero} · ${new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(resteDu(dv, regime))}`, url: `/app/devis/${dv.id}` });
    }
  }
  return res.status(200).json({ envoye, relances: relancees });
}
