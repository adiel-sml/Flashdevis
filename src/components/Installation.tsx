// Carte « Installer l'appli » de l'accueil, masquable ; sur iPhone, les étapes du menu Partager
import { useState } from 'react';
import { Feuille } from './Elements';
import { IcFermer } from './Icones';
import { estIos, installer, useInstallable } from '../lib/installation';

const CLE = 'flashdevis:installation-masquee';
const lireMasquee = () => { try { return localStorage.getItem(CLE) === '1'; } catch { return false; } };

export function CarteInstallation() {
  const installable = useInstallable();
  const [masquee, setMasquee] = useState(lireMasquee);
  const [etapes, setEtapes] = useState(false);
  if (!installable || masquee) return null;
  const masquer = () => { try { localStorage.setItem(CLE, '1'); } catch { /* stockage indisponible */ } setMasquee(true); };
  return (
    <>
      <section className="carte mb-4 flex items-center gap-3 !p-3.5">
        <img src="/apple-touch-icon.png" alt="" className="h-11 w-11 shrink-0 rounded-xl" />
        <span className="min-w-0 flex-1"><b className="block text-[14.5px]">Installer FlashDevis</b><span className="block text-[12.5px] text-gris">Sur votre écran d’accueil, en plein écran.</span></span>
        <button onClick={async () => { if (!(await installer())) setEtapes(true); }} className="btn-primaire shrink-0 !px-4">Installer</button>
        <button onClick={masquer} aria-label="Ne plus proposer" className="grid h-9 w-9 shrink-0 place-items-center text-gris"><IcFermer className="h-[18px] w-[18px]" /></button>
      </section>
      <Feuille ouverte={etapes} fermer={() => setEtapes(false)}>
        <h2 className="text-lg font-extrabold">{estIos() ? 'Installer sur iPhone' : 'Installer sur Android'}</h2>
        <ol className="mt-3 space-y-3 text-[15px]">
          {(estIos()
            ? ['Ouvrez cette page dans Safari.', 'Touchez le bouton Partager, en bas de l’écran (le carré avec une flèche).', 'Choisissez « Sur l’écran d’accueil », puis « Ajouter ».']
            : ['Ouvrez cette page dans Chrome.', 'Touchez le menu ⋮ en haut à droite.', 'Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».']
          ).map((t, i) => <li key={i} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-encre-900 text-sm font-bold text-flash-500">{i + 1}</span><span className="pt-0.5">{t}</span></li>)}
        </ol>
        <button onClick={() => setEtapes(false)} className="btn-secondaire mt-5 w-full">J’ai compris</button>
      </Feuille>
    </>
  );
}
