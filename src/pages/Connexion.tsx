// Connexion sans mot de passe : l'artisan reçoit un code (et un lien) par e-mail.
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Cadre';
import { supabase } from '../lib/supabase';

export default function Connexion() {
  const [email, setEmail] = useState('');
  const [etat, setEtat] = useState<'saisie' | 'envoi' | 'envoye'>('saisie');
  const [erreur, setErreur] = useState('');
  const [code, setCode] = useState('');
  const [verif, setVerif] = useState(false);
  const nav = useNavigate();
  if (!supabase) return <Navigate to="/app" replace />;

  // Le code de l'e-mail connecte l'appareil où il est tapé : indispensable pour l'appli installée sur iPhone,
  // car le lien, lui, s'ouvre dans Safari, dont la mémoire est séparée de l'appli
  async function verifier(ev?: React.FormEvent, valeur = code) {
    ev?.preventDefault(); setVerif(true); setErreur('');
    const { error } = await supabase!.auth.verifyOtp({ email: email.trim(), token: valeur.replace(/\D/g, ''), type: 'email' });
    if (error) { setErreur('Code incorrect ou expiré. Vérifiez-le, ou demandez un nouvel e-mail.'); setVerif(false); } else nav('/app', { replace: true });
  }
  // Code arrivé d'un coup (proposé par le clavier depuis Mail, ou collé) : on valide sans attendre
  function saisir(v: string) {
    const avant = code.replace(/\D/g, '').length, chiffres = v.replace(/\D/g, '');
    setCode(v);
    if (!verif && chiffres.length >= 6 && chiffres.length - avant >= 4) verifier(undefined, chiffres);
  }
  async function coller() {
    setErreur('');
    try {
      const m = (await navigator.clipboard.readText()).match(/\d[\d ]{4,10}\d/);
      if (m) { setCode(m[0]); verifier(undefined, m[0]); } else setErreur('Aucun code dans le presse-papiers. Copiez le code depuis l’e-mail, puis réessayez.');
    } catch { setErreur('Collage refusé : touchez la case du code, puis « Coller ».'); }
  }

  async function envoyer(ev: React.FormEvent) {
    ev.preventDefault(); setEtat('envoi'); setErreur('');
    const { error } = await supabase!.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${location.origin}/app` } });
    if (error) { setErreur('Envoi impossible. Vérifiez l’adresse ou réessayez dans une minute.'); setEtat('saisie'); } else setEtat('envoye');
  }

  return (
    <div className="min-h-screen bg-papier">
      <div className="mx-auto max-w-md px-5 pt-6">
        <Link to="/"><Logo /></Link>
        {etat === 'envoye' ? (
          <div className="mt-10">
            <h1 className="titre-page">Regardez vos e-mails</h1>
            <p className="mt-2 text-encre-600">Un e-mail vient de partir vers <b>{email}</b>. Touchez le code proposé au-dessus du clavier, ou copiez-le depuis l’e-mail : il se valide tout seul.</p>
            <form onSubmit={verifier} className="mt-6 space-y-3">
              <input autoFocus required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,12}" maxLength={12} placeholder="Code reçu" aria-label="Code reçu par e-mail"
                className="champ text-center text-2xl font-bold tracking-[.3em]" value={code} onChange={e => saisir(e.target.value)} />
              {'clipboard' in navigator && 'readText' in navigator.clipboard && <button type="button" onClick={coller} disabled={verif} className="btn-secondaire w-full">Coller le code</button>}
              <button className="btn-primaire btn-grand w-full" disabled={verif || code.replace(/\D/g, '').length < 6}>{verif ? 'Vérification…' : 'Me connecter'}</button>
              {erreur && <p role="alert" className="text-sm text-alerte">{erreur}</p>}
            </form>
            <button onClick={() => { setEtat('saisie'); setCode(''); setErreur(''); }} className="btn-secondaire mt-3 w-full">Changer d’adresse ou renvoyer</button>
          </div>
        ) : (
          <form onSubmit={envoyer} className="mt-10 space-y-4">
            <h1 className="titre-page">Connexion</h1>
            <p className="text-encre-600">Pas de mot de passe : vous recevez un code par e-mail.</p>
            <input type="email" required autoComplete="email" inputMode="email" placeholder="votre@email.fr" aria-label="E-mail" className="champ" value={email} onChange={e => setEmail(e.target.value)} />
            <button className="btn-primaire btn-grand w-full" disabled={etat === 'envoi'}>{etat === 'envoi' ? 'Envoi…' : 'Recevoir mon code'}</button>
            {erreur && <p role="alert" className="text-sm text-alerte">{erreur}</p>}
            <p className="text-xs text-gris">En continuant, vous acceptez les <Link to="/conditions" className="underline">conditions générales</Link> et la <Link to="/confidentialite" className="underline">politique de confidentialité</Link>.</p>
          </form>
        )}
      </div>
    </div>
  );
}
