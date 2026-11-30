// Fonction serveur : envoie une notification de test aux téléphones de l'artisan connecté, et dit ce qui manque si rien ne part.
import { admin, utilisateur, type Req, type Res } from './_serveur.js';
import { pousser, pushConfigure } from './_push.js';

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode non autorisée' });
  const u = await utilisateur(req);
  if (!u) return res.status(401).json({ erreur: 'Connectez-vous pour tester les notifications.' });
  // détail de configuration seulement hors production (aperçus Vercel, développement) ; en production, un message simple
  const indispo = (detail: string) => { console.error('Test de notification :', detail); return res.status(200).json({ envoye: 0, erreur: process.env.VERCEL_ENV === 'production' ? 'Les notifications sont indisponibles pour le moment. Réessayez plus tard.' : detail }); };
  if (!pushConfigure()) return indispo('VAPID_PUBLIC_KEY et VAPID_PRIVATE_KEY absentes du serveur');
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return indispo('SUPABASE_SERVICE_ROLE_KEY absente du serveur');
  const n = await pousser(admin(), u.id, { title: 'Notifications activées', body: 'Vous serez prévenu dès qu’un client ouvre ou signe un devis.', url: '/app/profil' });
  return res.status(200).json({ envoye: n, erreur: n ? undefined : 'Aucun téléphone abonné : activez les notifications sur ce téléphone, puis réessayez.' });
}
