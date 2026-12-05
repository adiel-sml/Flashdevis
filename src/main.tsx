import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './index.css';
import '@fontsource-variable/inter';
import './lib/maj';
import Accueil from './pages/Accueil';
import Cadre from './components/Cadre';
import TableauDeBord from './pages/TableauDeBord';
import EditeurDevis from './pages/EditeurDevis';
import DetailDevis from './pages/DetailDevis';
import ListeDevis from './pages/ListeDevis';
import { FicheClient, ListeClients } from './pages/Clients';
import Profil, { RubriqueProfil } from './pages/Profil';
import Signature from './pages/Signature';
import Connexion from './pages/Connexion';
import Legal from './pages/Legal';
import Bienvenue from './pages/Bienvenue';
import Secours from './components/Secours';

// Pas de zoom au pincement (trop facile à déclencher par erreur) ; le double appui, lui, zoome et dézoome
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Secours>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Accueil />} />
        <Route path="/s/:jeton" element={<Signature />} />
        <Route path="/connexion" element={<Connexion />} />
        {['/mentions-legales', '/conditions', '/confidentialite', '/cookies'].map(p => <Route key={p} path={p} element={<Legal />} />)}
        <Route path="/app" element={<Cadre />}>
          <Route index element={<TableauDeBord />} />
          <Route path="bienvenue" element={<Bienvenue />} />
          <Route path="nouveau" element={<EditeurDevis />} />
          <Route path="devis/:id" element={<DetailDevis />} />
          <Route path="devis/:id/modifier" element={<EditeurDevis />} />
          <Route path="devis" element={<ListeDevis />} />
          <Route path="clients" element={<ListeClients />} />
          <Route path="clients/:cle" element={<FicheClient />} />
          <Route path="profil" element={<Profil />} />
          <Route path="profil/:section" element={<RubriqueProfil />} />
          <Route path="parametres" element={<Navigate to="/app/profil" replace />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </Secours>
  </StrictMode>,
);
