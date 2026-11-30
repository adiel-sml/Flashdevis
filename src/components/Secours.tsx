// Filet de sécurité : si un écran plante, l'utilisateur voit un message simple et un bouton pour recharger, jamais une page blanche ni un détail technique
import { Component, type ReactNode } from 'react';

export default class Secours extends Component<{ children: ReactNode }, { plante: boolean }> {
  state = { plante: false };
  static getDerivedStateFromError() { return { plante: true }; }
  componentDidCatch(e: unknown) { if (import.meta.env.DEV) console.error(e); }
  render() {
    if (!this.state.plante) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center bg-papier px-6 text-center">
        <div className="max-w-sm">
          <p className="text-lg font-bold">Un problème est survenu</p>
          <p className="mt-1 text-sm text-gris">Rechargez l’appli : vos devis et factures sont bien enregistrés.</p>
          <button onClick={() => location.reload()} className="btn-primaire btn-grand mt-5 w-full">Recharger</button>
        </div>
      </div>
    );
  }
}
