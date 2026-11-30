// Relances automatiques des factures par e-mail (option du profil) : un rappel 3 jours avant l'échéance,
// puis 3, 7 et 15 jours après si la facture n'est toujours pas payée. Logique pure, appelée chaque matin par api/rappels.ts.
import { etape, JOUR, jours, resteDu } from './suivi.js';
import type { Devis, Entreprise } from './types';

export const ETAPES = [-3, 3, 7, 15] as const;   // jours par rapport à l'échéance

/** Numéro de la relance à envoyer aujourd'hui (1 à 4), ou 0. Après une journée manquée, la suivante part le lendemain. */
export function relanceDue(d: Devis, maintenant = Date.now()): number {
  if (etape(d) !== 'facture' || !d.facture?.echeance || d.relancesStop) return 0;   // factures émises avec une échéance seulement
  const j = Math.floor((maintenant - new Date(d.facture.echeance).getTime()) / JOUR);
  const k = ETAPES.filter(o => j >= o).length;
  if (k <= (d.relanceAutoEtape ?? 0)) return 0;
  if (k === 1 && jours(d.facture.date, maintenant) < 4) return 0;   // échéance trop proche de l'émission : pas de rappel préventif
  return k;
}

const date = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
const euros = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);

/** Sujet et paragraphes de l'e-mail de relance n° k, au nom de l'artisan. */
export function mailRelance(d: Devis, e: Pick<Entreprise, 'nom' | 'telephone' | 'email' | 'conditionsPaiement' | 'regimeTva'>, k: number) {
  const f = d.facture!, ech = date(f.echeance!), m = euros(resteDu(d, e.regimeTva));
  const corps = [
    `Petit rappel : la facture n° ${f.numero} (${d.titre}), d’un montant de ${m}, arrive à échéance le ${ech}. Si le règlement est déjà parti, merci de ne pas tenir compte de ce message.`,
    `Sauf erreur de ma part, la facture n° ${f.numero} (${d.titre}) d’un montant de ${m}, arrivée à échéance le ${ech}, n’a pas encore été réglée. Pourriez-vous procéder au paiement dès que possible ? Si c’est déjà fait, merci de ne pas tenir compte de ce message.`,
    `Je reviens vers vous au sujet de la facture n° ${f.numero} (${d.titre}) d’un montant de ${m}, toujours en attente de règlement depuis le ${ech}. Pourriez-vous m’indiquer la date à laquelle le paiement est prévu ?`,
    `Malgré mes précédents rappels, la facture n° ${f.numero} (${d.titre}) d’un montant de ${m}, échue le ${ech}, reste impayée. Je vous remercie de procéder au règlement sous huit jours. Pour les clients professionnels, des pénalités de retard et une indemnité forfaitaire de 40 € pour frais de recouvrement sont exigibles.`,
  ][k - 1];
  return {
    sujet: k === 1 ? `Rappel : facture ${f.numero} à régler avant le ${ech}` : `${k === 4 ? 'Dernier rappel' : 'Rappel'} : facture ${f.numero} en attente de règlement`,
    paragraphes: [
      `Bonjour${d.client.nom ? ` ${d.client.nom}` : ''},`, corps,
      ...(e.conditionsPaiement ? [`Conditions de paiement : ${e.conditionsPaiement}`] : []),
      ['Cordialement,', e.nom, [e.telephone, e.email].filter(Boolean).join(' · ')].filter(Boolean).join('\n'),
    ],
  };
}
