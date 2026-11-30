// Messages d'erreur : en production, l'utilisateur ne voit que des messages simples, jamais de détail technique
// (base de données, clés, code). En développement, le détail s'ajoute au message et part dans la console.

/** Erreur dont le message est écrit pour l'utilisateur : on peut l'afficher tel quel */
export class ErreurAffichable extends Error {}

/** Le message à montrer : celui d'une ErreurAffichable, sinon le message générique (avec le détail en développement) */
export function messageUtilisateur(x: unknown, generique: string) {
  if (x instanceof ErreurAffichable) return x.message;
  const detail = x instanceof Error ? x.message : String(x ?? '');
  if (import.meta.env.DEV) { console.error(x); return detail ? `${generique} [dev : ${detail}]` : generique; }
  if (/Failed to fetch|NetworkError|Load failed/i.test(detail)) return 'Pas de connexion. Vérifiez le réseau et réessayez.';
  return generique;
}
