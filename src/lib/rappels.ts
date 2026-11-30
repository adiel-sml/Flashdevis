// Notifications push programmées (chaque matin) : devis sans réponse, acompte en attente, facture impayée, et résumé du lundi.
// Mêmes règles que la carte « À faire » de l'accueil ; un rappel repart tous les 7 jours tant que rien ne bouge (pas tous les jours).
import { actions, dateEnvoi, etape, jours, RELANCE_DEVIS_J, RELANCE_FACTURE_J, resteDu, ttc } from './suivi.js';
import type { Devis, RegimeTva } from './types';

export interface Notif { title: string; body: string; url: string }
const euros = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
const qui = (d: Devis) => d.client.nom || 'votre client';
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;

/** Les rappels du jour pour un artisan ; « lundi » ajoute le résumé de la semaine */
export function rappelsDuJour(devis: Devis[], regime: RegimeTva, maintenant = Date.now(), lundi = false): Notif[] {
  // jour du seuil, puis tous les 7 jours : 7, 14, 21… pour un devis ; 15, 22, 29… pour une facture
  const cejour = (j: number, seuil: number) => j >= seuil && (j - seuil) % 7 === 0;
  const dus = actions(devis, regime, maintenant).filter(a =>
    a.type === 'relancer-devis' ? cejour(jours(dateEnvoi(a.devis), maintenant), RELANCE_DEVIS_J)
    : a.type === 'relancer-acompte' ? cejour(jours(a.devis.acompte!.date, maintenant), RELANCE_DEVIS_J)
    : a.type === 'relancer-facture' ? cejour(jours(a.devis.facture!.date, maintenant), RELANCE_FACTURE_J) : false);
  const notifs: Notif[] = [];
  const groupe = (type: string, un: (d: Devis) => Notif, plusieurs: (ds: Devis[]) => Notif) => {
    const ds = dus.filter(a => a.type === type).map(a => a.devis);
    if (ds.length === 1) notifs.push(un(ds[0])); else if (ds.length > 1) notifs.push(plusieurs(ds));
  };
  const noms = (ds: Devis[]) => ds.slice(0, 3).map(qui).join(', ') + (ds.length > 3 ? '…' : '');
  groupe('relancer-facture',
    d => ({ title: `Facture impayée : ${qui(d)}`, body: `${d.facture!.numero} · ${euros(resteDu(d, regime))} depuis ${jours(d.facture!.date, maintenant)} jours. Touchez pour relancer.`, url: `/app/devis/${d.id}` }),
    ds => ({ title: `${ds.length} factures impayées`, body: `${noms(ds)} · ${euros(ds.reduce((s, d) => s + resteDu(d, regime), 0))} à encaisser.`, url: '/app' }));
  groupe('relancer-acompte',
    d => ({ title: `Acompte en attente : ${qui(d)}`, body: `${d.acompte!.numero} · facturé il y a ${jours(d.acompte!.date, maintenant)} jours. Touchez pour relancer.`, url: `/app/devis/${d.id}` }),
    ds => ({ title: `${pluriel(ds.length, 'acompte')} en attente`, body: `${noms(ds)}.`, url: '/app' }));
  groupe('relancer-devis',
    d => ({ title: `Devis sans réponse : ${qui(d)}`, body: `${d.numero} · envoyé il y a ${jours(dateEnvoi(d), maintenant)} jours. Une relance ?`, url: `/app/devis/${d.id}` }),
    ds => ({ title: `${pluriel(ds.length, 'devis')} sans réponse`, body: `${noms(ds)}. Une relance ?`, url: '/app' }));
  if (lundi) {
    const aSigner = devis.filter(d => etape(d) === 'envoye'), aFacturer = devis.filter(d => etape(d) === 'signe');
    const aEncaisser = devis.reduce((s, d) => s + resteDu(d, regime), 0);
    const parts = [aSigner.length && `${pluriel(aSigner.length, 'devis')} à signer (${euros(aSigner.reduce((s, d) => s + ttc(d, regime), 0))})`,
      aFacturer.length && `${aFacturer.length} à facturer`, aEncaisser > 0 && `${euros(aEncaisser)} à encaisser`].filter(Boolean);
    if (parts.length) notifs.push({ title: 'Votre semaine', body: `${parts.join(' · ')}.`, url: '/app' });
  }
  return notifs;
}
