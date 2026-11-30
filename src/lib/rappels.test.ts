import { describe, expect, it } from 'vitest';
import { rappelsDuJour } from './rappels';
import type { Devis } from './types';

const J = 86_400_000, maintenant = Date.parse('2026-12-07T07:00:00Z');
const il = (j: number) => new Date(maintenant - j * J - 3600_000).toISOString();
const ligne = [{ id: 'l', designation: 'x', quantite: 1, unite: 'u', prixUnitaireHt: 1000, tauxTva: 20, estimation: false }];
const devis = (p: Partial<Devis>) => ({ id: Math.random().toString(36), numero: 'D-2026-0001', titre: 'Salle de bain', client: { nom: 'Durand', adresse: '', email: '', telephone: '' }, lignes: ligne, remarques: '', dateCreation: il(30), statut: 'envoye', ...p }) as Devis;

describe('rappels du matin', () => {
  it('rappelle un devis sans réponse le 7e jour, puis tous les 7 jours, pas entre deux', () => {
    expect(rappelsDuJour([devis({ envoyeLe: il(7) })], 'normal', maintenant)[0].title).toBe('Devis sans réponse : Durand');
    expect(rappelsDuJour([devis({ envoyeLe: il(8) })], 'normal', maintenant)).toHaveLength(0);
    expect(rappelsDuJour([devis({ envoyeLe: il(14) })], 'normal', maintenant)).toHaveLength(1);
  });
  it('facture impayée au 15e jour, regroupée quand il y en a plusieurs', () => {
    const f = (nom: string) => devis({ statut: 'signe', client: { nom, adresse: '', email: '', telephone: '' }, facture: { numero: 'F-2026-0003', date: il(15), payee: false } });
    expect(rappelsDuJour([f('Durand')], 'normal', maintenant)[0].body).toContain('F-2026-0003');
    const g = rappelsDuJour([f('Durand'), f('Martin')], 'normal', maintenant);
    expect(g).toHaveLength(1); expect(g[0].title).toBe('2 factures impayées'); expect(g[0].body).toContain('Durand, Martin');
  });
  it('acompte en attente au 7e jour', () => {
    const d = devis({ statut: 'signe', acompte: { numero: 'F-2026-0002', date: il(7), pct: 30, payee: false, payeeLe: null } });
    expect(rappelsDuJour([d], 'normal', maintenant).map(n => n.title)).toContain('Acompte en attente : Durand');
  });
  it('le lundi, un résumé de la semaine seulement s’il y a quelque chose', () => {
    const r = rappelsDuJour([devis({ envoyeLe: il(2) }), devis({ statut: 'signe' })], 'normal', maintenant, true);
    expect(r.at(-1)!.title).toBe('Votre semaine'); expect(r.at(-1)!.body).toMatch(/1 devis à signer.*1 à facturer/);
    expect(rappelsDuJour([], 'normal', maintenant, true)).toHaveLength(0);
  });
});
