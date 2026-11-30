// Fonction serveur : envoie une notification de test aux téléphones de l'artisan connecté, et dit ce qui manque si rien ne part.
import { admin, utilisateur, type Req, type Res } from './_serveur.js';
import { pousser, pushConfigure } from './_push.js';

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode non autorisée' });
  const u = await utilisateur(req);
  if (!u) return res.status(401).json({ erreur: 'Connectez-vous pour tester les notifications.' });
  if (!pushConfigure()) return res.status(200).json({ envoye: 0, erreur: 'Clés de notification absentes du serveur (VAPID_PUBLIC_KEY et VAPID_PRIVATE_KEY dans Vercel).' });
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(200).json({ envoye: 0, erreur: 'Clé SUPABASE_SERVICE_ROLE_KEY absente du serveur.' });
  const n = await pousser(admin(), u.id, { title: 'Notifications activées', body: 'Vous serez prévenu dès qu’un client ouvre ou signe un devis.', url: '/app/profil' });
  return res.status(200).json({ envoye: n, erreur: n ? undefined : 'Aucun téléphone abonné : activez les notifications sur ce téléphone, puis réessayez.' });
}
