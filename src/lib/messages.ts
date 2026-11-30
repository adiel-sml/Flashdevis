// Messages au client (envoi, relances). Client avec e-mail : un vrai e-mail (destinataire, sujet, message aéré) ;
// sans e-mail : le partage du téléphone (SMS, WhatsApp…), qui ne sait transmettre ni destinataire ni sujet.
import { euros } from './calcul';
import { ttc, ttcAcompte } from './suivi';
import { getEtat } from './store';
import type { Devis, Entreprise } from './types';

export const lienSignature = (d: Devis) => `${location.origin}/s/${d.jeton ?? d.id}`;

// Lien mailto : retours à la ligne en CRLF pour que toutes les messageries (Mail, Gmail, Outlook) les gardent
export const lienMail = (a: string, sujet: string, texte: string) =>
  `mailto:${encodeURIComponent(a.trim()).replace(/%40/g, '@')}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(texte.replace(/\r?\n/g, '\r\n'))}`;

// E-mail du client : celui du devis, sinon celui de sa fiche dans le carnet (même nom)
export const emailClient = (d: Devis) => d.client.email?.trim() || (getEtat().clients ?? []).find(c => c.nom.trim().toLowerCase() === d.client.nom.trim().toLowerCase() && c.email?.trim())?.email.trim() || '';

async function partager(d: Devis, sujet: string, texte: string) {
  const a = emailClient(d);
  if (a) { location.href = lienMail(a, sujet, texte); return true; }
  if (navigator.share) { try { await navigator.share({ title: sujet, text: texte }); return true; } catch { return false; } }
  location.href = lienMail('', sujet, texte);
  return true;
}

const bonjour = (d: Devis) => `Bonjour${d.client.nom ? ` ${d.client.nom}` : ''},`;
const montant = (n: number, e: Entreprise) => e.regimeTva === 'franchise' ? `${euros(n)} (TVA non applicable, art. 293 B du CGI)` : `${euros(n)} TTC`;
// Signature : nom, métier, puis les coordonnées renseignées dans le profil
export const signature = (e: Entreprise) => ['Cordialement,', '', e.nom, e.metier, [e.telephone, e.email].filter(Boolean).join(' · ')].filter((l, i) => l || i === 1).join('\n');

export const texteEnvoi = (d: Devis, e: Entreprise) => [
  bonjour(d), '',
  'Comme convenu, voici votre devis :', '',
  `   Devis n° ${d.numero}`,
  `   Objet : ${d.titre}`,
  `   Montant : ${montant(ttc(d, e.regimeTva), e)}`, '',
  'Vous pouvez le consulter et le signer en ligne, en quelques secondes et sans créer de compte :',
  lienSignature(d), '',
  'Je reste à votre disposition pour toute question ou modification.', '',
  signature(e),
].join('\n');

export const envoyerDevis = (d: Devis, e: Entreprise) => partager(d, `Votre devis ${d.numero} · ${d.titre}`, texteEnvoi(d, e));

export const relancerDevis = (d: Devis, e: Entreprise) =>
  partager(d, `Votre devis ${d.numero} · ${d.titre}`, [
    bonjour(d), '',
    `Je reviens vers vous au sujet du devis n° ${d.numero} « ${d.titre} » (${montant(ttc(d, e.regimeTva), e)}).`,
    'Avez-vous pu le consulter ? Je reste disponible pour en parler ou l’ajuster.', '',
    'Le devis est consultable et signable ici :',
    lienSignature(d), '',
    signature(e),
  ].join('\n'));

export const relancerFacture = (d: Devis, e: Entreprise) =>
  partager(d, `Rappel : facture ${d.facture!.numero}`, [
    bonjour(d), '',
    `Sauf erreur de ma part, la facture n° ${d.facture!.numero} d’un montant de ${montant(ttc(d, e.regimeTva), e)} reste à régler.`,
    'Pourriez-vous procéder au paiement dès que possible ? Si c’est déjà fait, merci de ne pas tenir compte de ce message.', '',
    'Merci d’avance,', '',
    signature(e).replace(/^Cordialement,\n\n/, ''),
  ].join('\n'));

export const relancerAcompte = (d: Devis, e: Entreprise) =>
  partager(d, `Rappel : acompte ${d.acompte!.numero}`, [
    bonjour(d), '',
    `Pour lancer les travaux « ${d.titre} », je reste dans l’attente du règlement de l’acompte :`, '',
    `   Facture d’acompte n° ${d.acompte!.numero}`,
    `   Montant : ${montant(ttcAcompte(d, e.regimeTva), e)}`, '',
    'Merci d’avance,', '',
    signature(e).replace(/^Cordialement,\n\n/, ''),
  ].join('\n'));
