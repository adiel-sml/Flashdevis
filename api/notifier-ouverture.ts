// Fonction serveur : prévient l'artisan par notification push quand son client consulte le devis.
// Appelée par la page de signature ; la base limite à une notification par heure et par devis.
import { admin, type Req, type Res } from './_serveur.js';
import { pousser, pushConfigure } from './_push.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode non autorisée' });
  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as { jeton?: string } | undefined;
  if (!body?.jeton || !UUID.test(body.jeton)) return res.status(400).json({ erreur: 'Lien invalide' });
  if (!pushConfigure() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(200).json({ envoye: false });
  const db = admin();
  const { data: d, error } = await db.rpc('reserver_notification_ouverture', { p_jeton: body.jeton });
  if (error) { console.error('Notification d’ouverture :', error.message); return res.status(200).json({ envoye: false }); }
  if (!d?.user_id) return res.status(200).json({ envoye: false });   // déjà prévenu, pas encore ouvert, ou déjà signé
  const fois = Number(d.ouvertures ?? 1);
  const n = await pousser(db, d.user_id, { title: `${d.client || 'Votre client'} ${fois > 1 ? 'consulte à nouveau' : 'a ouvert'} votre devis`, body: `${d.titre} · ${d.numero}${fois > 1 ? ` · ${fois} consultations` : ''}`, url: `/app/devis/${d.id}` });
  return res.status(200).json({ envoye: n > 0 });
}
