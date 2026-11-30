// Lien « Ne plus recevoir de rappel pour cette facture » des relances automatiques.
// GET affiche un bouton de confirmation (les antivirus de messagerie ouvrent les liens tout seuls), POST arrête les relances.
import { admin, type Req, type Res } from './_serveur.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const page = (corps: string) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FlashDevis</title></head>
<body style="font-family:Arial,sans-serif;color:#111827;background:#f7f6f3;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px"><div style="max-width:420px;background:#fff;border-radius:18px;padding:28px;text-align:center">${corps}</div></body></html>`;

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  const q = new URLSearchParams(String(req.url ?? '').split('?')[1] ?? '');
  const corps = (typeof req.body === 'string' ? Object.fromEntries(new URLSearchParams(req.body)) : req.body ?? {}) as { j?: string };
  const j = req.method === 'POST' ? corps.j : q.get('j');
  if (!j || !UUID.test(j)) return res.status(400).end!(page('<p>Lien invalide.</p>'));
  if (req.method !== 'POST') return res.status(200).end!(page(`<p style="font-size:17px;font-weight:bold;margin:0 0 16px">Ne plus recevoir de rappel automatique pour cette facture ?</p>
    <form method="post"><input type="hidden" name="j" value="${j}"><button style="border:0;border-radius:12px;padding:12px 20px;background:#f5a800;color:#111827;font-weight:bold;font-size:15px">Confirmer</button></form>`));
  const { error } = await admin().from('devis').update({ relances_stop: true }).eq('jeton_signature', j);
  if (error) { console.error('Arrêt des relances :', error.message); return res.status(500).end!(page('<p>Une erreur est survenue. Réessayez plus tard.</p>')); }
  return res.status(200).end!(page('<p style="font-size:17px;font-weight:bold;margin:0">C’est noté : vous ne recevrez plus de rappel pour cette facture.</p>'));
}
