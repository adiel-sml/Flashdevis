import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Avatar, EnTete, eurosRond, Feuille, Statut } from '../components/Elements';
import { IcCrayon, IcMail, IcMicro, IcPlus, IcRecherche, IcRetour, IcTel } from '../components/Icones';
import { ChampAdresse } from '../components/Saisie';
import { enregistrerClient, id, useEtat } from '../lib/store';
import { cleClient, clients, ttc, type FicheClient as Fiche } from '../lib/suivi';
import { toast } from '../lib/toast';

// Ajout ou modification d'un client (le nom relie le client à ses devis : il ne change plus une fois créé)
function FormClient({ depart, fermer }: { depart?: Fiche; fermer: (cle?: string) => void }) {
  const carnet = useEtat().clients;
  const [c, setC] = useState({ nom: depart?.nom ?? '', adresse: depart?.adresse ?? '', email: depart?.email ?? '', telephone: depart?.telephone ?? '' });
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  async function valider(ev: React.FormEvent) {
    ev.preventDefault(); if (!c.nom.trim()) return;
    setEnvoi(true); setErreur('');
    const cle = cleClient(c.nom);
    try { await enregistrerClient({ ...c, id: depart?.id ?? carnet.find(x => cleClient(x.nom) === cle)?.id ?? id() }); fermer(cle); }
    catch { toast('Enregistrement impossible. Réessayez.'); setEnvoi(false); }
  }
  return (
    <form onSubmit={valider} className="space-y-2.5">
      <h2 className="text-lg font-extrabold">{depart ? 'Modifier le client' : 'Nouveau client'}</h2>
      {depart ? <p className="font-semibold">{depart.nom}</p>
        : <input autoFocus required className="champ" placeholder="Nom du client" aria-label="Nom du client" value={c.nom} onChange={e => setC({ ...c, nom: e.target.value })} />}
      <ChampAdresse valeur={c.adresse} changer={adresse => setC({ ...c, adresse })} placeholder="Adresse" />
      <input className="champ" type="tel" inputMode="tel" autoComplete="off" placeholder="Téléphone" aria-label="Téléphone" value={c.telephone} onChange={e => setC({ ...c, telephone: e.target.value })} />
      <input className="champ" type="email" inputMode="email" autoComplete="off" placeholder="E-mail" aria-label="E-mail" value={c.email} onChange={e => setC({ ...c, email: e.target.value })} />
      {erreur && <p role="alert" className="text-sm text-alerte">{erreur}</p>}
      <button className="btn-primaire btn-grand w-full" disabled={envoi || !c.nom.trim()}>{envoi ? 'Enregistrement…' : 'Enregistrer'}</button>
      <button type="button" onClick={() => fermer()} className="btn-secondaire w-full">Annuler</button>
    </form>
  );
}

export function ListeClients() {
  const { devis, entreprise, clients: carnet } = useEtat();
  const [q, setQ] = useState('');
  const [ajout, setAjout] = useState(false);
  const nav = useNavigate();
  const tous = clients(devis, entreprise.regimeTva, carnet);
  const liste = tous.filter(c => !q || c.cle.includes(q.toLowerCase().trim()));
  return (
    <div>
      <EnTete titre="Clients" droite={<button onClick={() => setAjout(true)} className="btn-secondaire !px-3.5"><IcPlus className="h-[18px] w-[18px]" />Ajouter</button>} />
      <Feuille ouverte={ajout} fermer={() => setAjout(false)}><FormClient fermer={cle => { setAjout(false); if (cle) nav(`/app/clients/${encodeURIComponent(cle)}`); }} /></Feuille>
      {tous.length > 0 && (
        <label className="mb-2 flex items-center gap-2.5 rounded-[14px] border border-trait bg-white px-3.5 py-2.5 text-gris focus-within:border-encre-900">
          <IcRecherche className="h-[18px] w-[18px]" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Nom du client" className="w-full bg-transparent text-sm text-encre-900 outline-none placeholder:text-gris" />
        </label>
      )}
      {liste.length === 0 && <p className="py-16 text-center text-sm text-gris">{q ? 'Aucun client à ce nom.' : 'Ajoutez un client, ou faites votre premier devis.'}</p>}
      <ul>{liste.map(c => (
        <li key={c.cle}><Link to={`/app/clients/${encodeURIComponent(c.cle)}`} className="flex items-center gap-3 border-b border-trait py-3">
          <Avatar nom={c.nom} />
          <span className="min-w-0 flex-1"><b className="block truncate text-[14.5px] font-bold">{c.nom}</b><span className="block truncate text-[12.5px] text-gris">{c.devis.length ? `${c.devis.length} devis · dernier le ${new Date(c.dernier).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}` : [c.telephone, c.email].filter(Boolean).join(' · ') || 'Aucun devis'}</span></span>
          <span className="shrink-0 text-right">{c.du > 0 ? <><b className="block text-[14.5px] font-bold text-alerte">{eurosRond(c.du)}</b><span className="text-xs font-semibold text-alerte">à encaisser</span></> : c.total > 0 ? <><b className="block text-[14.5px] font-bold">{eurosRond(c.total)}</b><span className="text-xs text-gris">facturés</span></> : c.devis.length ? <span className="text-xs text-gris">en cours</span> : null}</span>
        </Link></li>
      ))}</ul>
    </div>
  );
}

export function FicheClient() {
  const { cle = '' } = useParams();
  const { devis, entreprise, clients: carnet } = useEtat();
  const [edition, setEdition] = useState(false);
  const c = clients(devis, entreprise.regimeTva, carnet).find(x => x.cle === cle);
  if (!c) return <div className="mt-10 text-center text-gris">Client introuvable. <Link to="/app/clients" className="underline">Retour</Link></div>;
  return (
    <div>
      <div className="mb-4 mt-1 flex items-center justify-between">
        <Link to="/app/clients" className="inline-flex items-center gap-1.5 text-sm font-semibold text-gris"><IcRetour className="h-5 w-5" />Clients</Link>
        <button onClick={() => setEdition(true)} className="inline-flex items-center gap-1.5 text-sm font-semibold"><IcCrayon className="h-[18px] w-[18px]" />Modifier</button>
      </div>
      <Feuille ouverte={edition} fermer={() => setEdition(false)}><FormClient depart={c} fermer={() => setEdition(false)} /></Feuille>
      <div className="flex items-center gap-3.5"><Avatar nom={c.nom} taille="h-14 w-14 text-lg" sombre /><div className="min-w-0"><h1 className="truncate text-2xl font-extrabold tracking-tight">{c.nom}</h1>{c.adresse && <p className="truncate text-sm text-encre-600">{c.adresse}</p>}</div></div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <a href={c.telephone ? `tel:${c.telephone.replace(/\s/g, '')}` : undefined} onClick={c.telephone ? undefined : () => setEdition(true)} role={c.telephone ? undefined : 'button'} className={`carte flex flex-col items-center gap-1 !p-3 text-[13px] font-semibold ${c.telephone ? '' : 'opacity-40'}`}><IcTel className="h-5 w-5" />Appeler</a>
        <a href={c.email ? `mailto:${c.email}` : undefined} onClick={c.email ? undefined : () => setEdition(true)} role={c.email ? undefined : 'button'} className={`carte flex flex-col items-center gap-1 !p-3 text-[13px] font-semibold ${c.email ? '' : 'opacity-40'}`}><IcMail className="h-5 w-5" />E-mail</a>
        <Link to={`/app/nouveau?client=${encodeURIComponent(c.cle)}`} className="flex flex-col items-center gap-1 rounded-2xl bg-encre-900 p-3 text-[13px] font-semibold text-flash-500"><IcMicro className="h-5 w-5" />Devis</Link>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="carte !p-3.5"><p className="lab">Facturé</p><p className="mt-1 text-xl font-extrabold">{eurosRond(c.total)}</p></div>
        <div className="carte !p-3.5"><p className="lab">À encaisser</p><p className={`mt-1 text-xl font-extrabold ${c.du ? 'text-alerte' : ''}`}>{eurosRond(c.du)}</p></div>
      </div>
      <h2 className="lab mb-1 mt-6">Historique</h2>
      <ul>{c.devis.map(d => (
        <li key={d.id}><Link to={`/app/devis/${d.id}`} className="flex items-center gap-3 border-b border-trait py-3">
          <span className="min-w-0 flex-1"><b className="block truncate text-[14.5px] font-bold">{d.titre}</b><span className="text-[12.5px] text-gris">{d.facture?.numero ?? d.numero} · {new Date(d.dateCreation).toLocaleDateString('fr-FR')}</span></span>
          <span className="text-right"><b className="block text-[14.5px] font-bold">{eurosRond(ttc(d, entreprise.regimeTva))}</b><Statut d={d} /></span>
        </Link></li>
      ))}</ul>
    </div>
  );
}
