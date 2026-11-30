import { describe, expect, it } from 'vitest';
import { mailRelance, relanceDue } from './relances';
import type { Devis } from './types';

const J = 86_400_000, t0 = Date.parse('2026-11-01T10:00:00Z');
const facture = (o: Partial<Devis> = {}): Devis => ({
  id: 'a', numero: 'D-2026-0001', titre: 'Fuite', client: { nom: 'Mme Roux', adresse: '', email: 'r@x.fr', telephone: '' },
  lignes: [{ id: 'l', designation: 'x', quantite: 1, prixUnitaireHt: 100, tauxTva: 20, unite: 'u', estimation: false }],
  remarques: '', dateCreation: '2026-10-01', statut: 'facture',
  facture: { numero: 'F-2026-0003', date: new Date(t0).toISOString(), payee: false, echeance: new Date(t0 + 30 * J).toISOString() }, ...o,
});

describe('relances automatiques', () => {
  it('suit le calendrier J-3, J+3, J+7, J+15 sans renvoyer deux fois', () => {
    expect(relanceDue(facture(), t0 + 26 * J)).toBe(0);
    expect(relanceDue(facture(), t0 + 27 * J)).toBe(1);
    expect(relanceDue(facture({ relanceAutoEtape: 1 }), t0 + 28 * J)).toBe(0);
    expect(relanceDue(facture({ relanceAutoEtape: 1 }), t0 + 33 * J)).toBe(2);
    expect(relanceDue(facture({ relanceAutoEtape: 2 }), t0 + 37 * J)).toBe(3);
    expect(relanceDue(facture({ relanceAutoEtape: 3 }), t0 + 45 * J)).toBe(4);
    expect(relanceDue(facture({ relanceAutoEtape: 4 }), t0 + 90 * J)).toBe(0);
  });
  it("s'arrête au paiement, sur demande du client, et ignore les factures sans échéance", () => {
    const f = facture();
    expect(relanceDue({ ...f, facture: { ...f.facture!, payee: true } }, t0 + 33 * J)).toBe(0);
    expect(relanceDue(facture({ relancesStop: true }), t0 + 33 * J)).toBe(0);
    expect(relanceDue({ ...f, facture: { ...f.facture!, echeance: undefined } }, t0 + 33 * J)).toBe(0);
  });
  it('pas de rappel préventif pour une facture payable à réception', () => {
    const f = facture(); const r = { ...f, facture: { ...f.facture!, echeance: f.facture!.date } };
    expect(relanceDue(r, t0)).toBe(0);
    expect(relanceDue(r, t0 + 3 * J)).toBe(2);
  });
  it("rédige l'e-mail avec montant et échéance", () => {
    const m = mailRelance(facture(), { nom: 'Plomberie Durand', telephone: '06', email: 'p@d.fr', conditionsPaiement: '', regimeTva: 'normal' }, 2);
    expect(m.sujet).toContain('F-2026-0003');
    expect(m.paragraphes[1]).toContain('120,00');
    expect(m.paragraphes[1]).toContain('1 décembre 2026');
    expect(m.paragraphes.at(-1)).toContain('Plomberie Durand');
  });
});
