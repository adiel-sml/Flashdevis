// Pages légales : mentions légales, conditions générales (utilisation et vente), confidentialité (RGPD)
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Logo } from '../components/Cadre';
import { EDITEUR } from '../lib/editeur';

const v = (x: string) => x || 'à compléter';
const Titre = ({ children }: { children: ReactNode }) => <h2 className="mb-2 mt-8 text-lg font-extrabold">{children}</h2>;
const MAJ = '5 décembre 2026';

function Mentions() {
  return <>
    <h1 className="titre-page">Mentions légales</h1>
    <Titre>Éditeur</Titre>
    <p>{EDITEUR.nom}, {v(EDITEUR.statut)}{EDITEUR.nomCommercial && <>, sous le nom commercial {EDITEUR.nomCommercial}</>}<br />Adresse : {v(EDITEUR.adresse)}<br />{EDITEUR.siret ? `SIRET : ${EDITEUR.siret}` : `SIREN : ${EDITEUR.siren}`}<br />TVA non applicable, article 293 B du Code général des impôts<br />Contact : {v(EDITEUR.email)}<br />Directeur de la publication : {EDITEUR.nom}</p>
    <Titre>Hébergement</Titre>
    <p>Site et fonctions serveur : Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis, contact : privacy@vercel.com.<br />Base de données et comptes : Supabase Inc., données hébergées dans la région {EDITEUR.regionDonnees}.</p>
    <Titre>Propriété intellectuelle</Titre>
    <p>Le service FlashDevis, son nom, son logo et son interface sont la propriété de l’éditeur. Les devis, factures et données saisis par les utilisateurs leur appartiennent.</p>
    <Titre>Accessibilité</Titre>
    <p>Le site est conçu pour être utilisable au clavier et avec un lecteur d’écran, avec des contrastes de couleurs lisibles. Si un élément vous pose problème, écrivez à {v(EDITEUR.email)} : nous vous répondrons et vous fournirons l’information sous une autre forme.</p>
  </>;
}

function Conditions() {
  return <>
    <h1 className="titre-page">Conditions générales d’utilisation et de vente</h1>
    <p className="mt-1 text-sm text-gris">En vigueur au {MAJ}</p>
    <Titre>1. Le service</Titre>
    <p>FlashDevis permet aux artisans et indépendants de rédiger des devis (à la voix, au clavier ou à partir d’un document importé, avec l’aide d’un assistant), de les faire signer en ligne par leurs clients, de les transformer en factures, d’en suivre le paiement et d’envoyer des relances. Le service est réservé aux professionnels : il est souscrit pour les besoins d’une activité professionnelle.</p>
    <Titre>2. Compte</Titre>
    <p>L’accès se fait par un lien de connexion envoyé par e-mail. L’utilisateur est responsable de l’accès à sa boîte e-mail et des informations qu’il renseigne (entreprise, SIRET, TVA, assurance). Il peut supprimer son compte à tout moment depuis Profil, puis Mes données.</p>
    <Titre>3. Offres et prix</Titre>
    <p><b>Découverte</b> : gratuite, 3 devis par mois.<br /><b>Pro</b> : 12 € par mois, devis et factures illimités. TVA non applicable, article 293 B du Code général des impôts : le prix affiché est le prix payé. Le premier abonnement Pro commence par 14 jours d’essai gratuit : aucun prélèvement n’a lieu avant la fin de l’essai, et une résiliation pendant l’essai n’entraîne aucun paiement.</p>
    <p className="mt-2">Le paiement est mensuel, par carte, via Stripe. L’abonnement est sans engagement : il se résilie à tout moment depuis Profil, puis Gérer. La résiliation prend effet à la fin de la période déjà payée, sans remboursement au prorata. Une facture est émise pour chaque paiement.</p>
    <Titre>4. Remboursement et rétractation</Titre>
    <p>Le service étant souscrit pour une activité professionnelle, le droit de rétractation prévu pour les consommateurs ne s’applique pas, sauf dans le cas prévu à l’article L221-3 du Code de la consommation (professionnel employant au plus cinq salariés, contrat hors de son activité principale). L’essai gratuit de 14 jours permet de tester le service sans payer. Un prélèvement effectué par erreur (double paiement, prélèvement après résiliation) est remboursé sur simple demande à {v(EDITEUR.email)}.</p>
    <Titre>5. Responsabilité de l’utilisateur</Titre>
    <p>FlashDevis est un outil d’aide à la rédaction. L’utilisateur reste seul responsable du contenu de ses devis et factures : prestations, quantités, prix, taux de TVA et mentions. Les prix proposés par l’assistant sont des estimations signalées comme telles, à vérifier avant tout envoi. L’utilisateur reste tenu de conserver ses factures pendant la durée légale (10 ans) : il peut les exporter à tout moment. Il s’engage à n’envoyer de relances qu’à ses propres clients, pour des devis ou factures réels.</p>
    <Titre>6. Disponibilité</Titre>
    <p>L’éditeur s’efforce de rendre le service accessible en permanence, sans garantie d’absence d’interruption (maintenance, panne d’un prestataire). Sa responsabilité est limitée aux sommes versées par l’utilisateur au cours des 12 derniers mois.</p>
    <Titre>7. Données personnelles</Titre>
    <p>Le traitement des données personnelles de l’utilisateur est décrit dans la <Link to="/confidentialite" className="underline">politique de confidentialité</Link>.</p>
    <Titre>8. Données des clients de l’utilisateur (sous-traitance)</Titre>
    <p>Pour les données de ses propres clients (nom, adresse, e-mail, téléphone, contenu des devis, signature), l’utilisateur est responsable de traitement et l’éditeur agit comme sous-traitant au sens de l’article 28 du RGPD. À ce titre, l’éditeur :</p>
    <ul className="mt-2 list-disc space-y-1 pl-5">
      <li>ne traite ces données que pour fournir le service (rédaction, signature, envoi des liens, relances, notifications), sur instruction de l’utilisateur ;</li>
      <li>ne les vend pas, ne les utilise pas pour son propre compte et ne les transmet qu’aux prestataires listés dans la politique de confidentialité, liés par des engagements équivalents ;</li>
      <li>veille à leur sécurité (connexion chiffrée, accès limité au seul compte de l’utilisateur) et soumet ses prestataires à la confidentialité ;</li>
      <li>prévient l’utilisateur sans délai de toute violation de données dont il a connaissance, et l’aide à répondre aux demandes de ses clients qui exercent leurs droits ;</li>
      <li>informe l’utilisateur avant tout ajout ou remplacement de prestataire, pour qu’il puisse s’y opposer en résiliant ;</li>
      <li>efface ces données à la suppression du compte, l’utilisateur pouvant les exporter avant ;</li>
      <li>met à disposition les informations nécessaires pour démontrer le respect de ces obligations, sur demande à {v(EDITEUR.email)}.</li>
    </ul>
    <Titre>9. Modification et droit applicable</Titre>
    <p>Ces conditions peuvent évoluer ; l’utilisateur est informé de tout changement important avant son entrée en vigueur. Elles sont soumises au droit français. En cas de litige, une solution amiable est recherchée avant toute action devant les tribunaux compétents.</p>
  </>;
}

function Confidentialite() {
  return <>
    <h1 className="titre-page">Politique de confidentialité</h1>
    <p className="mt-1 text-sm text-gris">En vigueur au {MAJ}</p>
    <Titre>Responsable du traitement</Titre>
    <p>{EDITEUR.nom}{EDITEUR.nomCommercial && ` (${EDITEUR.nomCommercial})`}, {v(EDITEUR.adresse)}, contact : {v(EDITEUR.email)}.</p>
    <p className="mt-2">Pour les données des clients que l’utilisateur saisit (coordonnées, devis, signature), le responsable est l’artisan qui a émis le devis ; FlashDevis agit pour son compte. Si vous êtes client d’un artisan, adressez vos demandes à cet artisan ; vous pouvez aussi nous écrire et nous lui transmettrons.</p>
    <Titre>Données traitées et pourquoi</Titre>
    <p>Nous ne collectons que ce qui sert au service. Pas de publicité, pas de revente, pas de profilage.</p>
    <ul className="mt-2 list-disc space-y-1 pl-5">
      <li><b>Compte</b> : adresse e-mail, pour la connexion. Base : exécution du contrat.</li>
      <li><b>Entreprise</b> : nom, métier, SIRET, adresse, téléphone, TVA, assurance, logo, tarifs. Pour produire des documents conformes. Base : exécution du contrat.</li>
      <li><b>Devis et factures</b>, y compris les coordonnées des clients de l’utilisateur. Traités pour le compte de l’utilisateur, uniquement pour fournir le service.</li>
      <li><b>Dictée</b> : la reconnaissance vocale est celle de votre navigateur (Google sur Chrome et Android, Apple sur Safari et iPhone), qui reçoit le son selon ses propres conditions. FlashDevis ne reçoit que le texte obtenu et n’enregistre jamais votre voix.</li>
      <li><b>Document importé</b> (PDF ou photo d’un devis ou d’une facture) : envoyé à l’assistant pour en extraire les lignes et le client, puis non conservé par FlashDevis.</li>
      <li><b>Signature des clients</b> : nom, image de la signature, date, et nombre d’ouvertures du lien de signature (sans adresse IP).</li>
      <li><b>Relances</b> : si l’utilisateur les active, des e-mails de rappel sont envoyés à ses clients au nom de son entreprise, avec un lien pour ne plus les recevoir.</li>
      <li><b>Abonnement</b> : identifiant client et statut d’abonnement chez Stripe. Les données de carte bancaire sont traitées par Stripe et ne passent jamais par FlashDevis.</li>
      <li><b>Notifications</b> : si vous les activez, l’adresse technique de votre téléphone pour les notifications, transmises par le service de votre navigateur (Apple, Google ou Mozilla). Désactivables à tout moment dans Profil.</li>
      <li><b>Usage de l’assistant</b> : la date de chaque génération, pour appliquer les limites d’usage et éviter les abus. Base : intérêt légitime.</li>
      <li><b>Mesure d’audience</b> : nombre de visites par page, sans cookie ni stockage sur votre appareil et sans identifiant persistant (Vercel Web Analytics). Base : intérêt légitime.</li>
    </ul>
    <Titre>Prestataires</Titre>
    <ul className="list-disc space-y-1 pl-5">
      <li>Supabase : base de données et connexion (région {EDITEUR.regionDonnees}).</li>
      <li>Vercel : hébergement du site, des fonctions serveur et mesure d’audience.</li>
      <li>Anthropic : rédaction des lignes de devis à partir de la description dictée ou tapée (avec le métier et les tarifs), et lecture des documents importés. Anthropic n’utilise pas ces données pour entraîner ses modèles.</li>
      <li>Stripe : paiement de l’abonnement.</li>
      <li>Brevo : envoi des e-mails de connexion, de notification et de relance.</li>
      <li>Services publics français (api-adresse.data.gouv.fr, data.geopf.fr, recherche-entreprises.api.gouv.fr) : complétion des adresses et des informations d’entreprise à partir de ce que vous tapez.</li>
    </ul>
    <p className="mt-2">Certains de ces prestataires sont établis aux États-Unis ; les transferts sont encadrés par les clauses contractuelles types de la Commission européenne ou le cadre de protection des données UE et États-Unis.</p>
    <Titre>Durée de conservation</Titre>
    <ul className="list-disc space-y-1 pl-5">
      <li>Données du compte, devis, factures et clients : tant que le compte existe. À la suppression du compte, elles sont effacées sans délai (pensez à exporter vos factures, que vous devez garder 10 ans).</li>
      <li>Journal d’usage de l’assistant : supprimé avec le compte.</li>
      <li>Factures d’abonnement : conservées chez Stripe pendant la durée imposée par la loi (10 ans).</li>
    </ul>
    <Titre>Sécurité</Titre>
    <p>Connexions chiffrées (HTTPS), accès à la base limité au seul compte de chaque utilisateur, liens de signature impossibles à deviner, connexion sans mot de passe.</p>
    <Titre>Vos droits</Titre>
    <p>Vous pouvez accéder à vos données, les exporter et supprimer votre compte vous-même depuis Profil, puis Mes données. Pour toute autre demande (rectification, opposition, limitation, portabilité) : {v(EDITEUR.email)}, réponse sous un mois. Vous pouvez aussi adresser une réclamation à la CNIL (cnil.fr).</p>
    <Titre>Cookies</Titre>
    <p>Aucun cookie publicitaire ni de suivi. Le détail du stockage utilisé est dans la <Link to="/cookies" className="underline">politique des cookies</Link>.</p>
  </>;
}

function Cookies() {
  return <>
    <h1 className="titre-page">Politique des cookies</h1>
    <p className="mt-1 text-sm text-gris">En vigueur au {MAJ}</p>
    <p className="mt-4">FlashDevis ne dépose aucun cookie publicitaire, de réseau social ni de suivi. Il n’utilise que le stockage strictement nécessaire au fonctionnement du service, que la loi dispense de consentement (article 82 de la loi Informatique et Libertés, lignes directrices de la CNIL). C’est pourquoi aucun bandeau ne vous est demandé.</p>
    <Titre>Ce qui est stocké dans votre navigateur</Titre>
    <ul className="list-disc space-y-1 pl-5">
      <li><b>Session de connexion</b> (Supabase) : vous garde connecté. Effacée à la déconnexion.</li>
      <li><b>Vos choix d’affichage</b> : bannière d’installation masquée, configuration remise à plus tard, mise à jour de l’application déjà proposée.</li>
      <li><b>Mode démonstration</b> : sans compte, vos devis d’essai restent uniquement dans votre navigateur.</li>
    </ul>
    <Titre>Mesure d’audience</Titre>
    <p>Le nombre de visites est compté par Vercel Web Analytics, sans cookie ni stockage sur votre appareil et sans suivi d’un site à l’autre.</p>
    <Titre>Polices et contenus tiers</Titre>
    <p>Les polices de caractères sont hébergées par FlashDevis : aucune requête n’est envoyée à un service de polices tiers.</p>
    <Titre>Effacer ces données</Titre>
    <p>Vous pouvez les effacer à tout moment depuis les réglages de votre navigateur (données de site). Vous serez alors déconnecté.</p>
  </>;
}

export default function Legal() {
  const { pathname } = useLocation();
  const page = pathname === '/mentions-legales' ? <Mentions /> : pathname === '/confidentialite' ? <Confidentialite /> : pathname === '/cookies' ? <Cookies /> : <Conditions />;
  return (
    <div className="min-h-screen bg-papier">
      <header className="mx-auto max-w-2xl px-5 py-4"><Link to="/"><Logo /></Link></header>
      <main className="mx-auto max-w-2xl px-5 pb-16 text-[15px] leading-relaxed text-encre-800">{page}</main>
      <PiedLegal />
    </div>
  );
}

export const PiedLegal = () => (
  <footer className="mx-auto flex max-w-5xl flex-wrap gap-x-4 gap-y-1 px-5 py-8 text-sm text-gris">
    <span>© {new Date().getFullYear()} FlashDevis</span>
    <Link to="/mentions-legales" className="hover:underline">Mentions légales</Link>
    <Link to="/conditions" className="hover:underline">Conditions générales</Link>
    <Link to="/confidentialite" className="hover:underline">Confidentialité</Link>
    <Link to="/cookies" className="hover:underline">Cookies</Link>
  </footer>
);
