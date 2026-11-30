import { describe, expect, it, vi } from 'vitest';
import { lienMail, texteEnvoi } from './messages';
import type { Devis, Entreprise } from './types';

vi.stubGlobal('location', { origin: 'https://flashdevis.opsvera.fr' });
const e = { nom: 'Adiel Sanga', metier: 'Développeur', telephone: '06 00 00 00 00', email: 'contact@opsvera.fr', regimeTva: 'franchise' } as Entreprise;
const d = { id: 'x', jeton: 'abc', numero: 'D-2026-0002', titre: 'Construction d’un site web', client: { nom: 'IA dev', email: 'client@exemple.fr', adresse: '', telephone: '' },
  lignes: [{ id: 'a', designation: 'Site', quantite: 1, unite: 'u', prixUnitaireHt: 2532, tauxTva: 20, estimation: false }] } as unknown as Devis;

describe('e-mail d’envoi du devis', () => {
  it('est aéré, donne le montant, le lien et la signature', () => {
    const t = texteEnvoi(d, e);
    expect(t.startsWith('Bonjour IA dev,\n\n')).toBe(true);
    expect(t).toMatch(/Devis n° D-2026-0002\n.*Objet : Construction d’un site web\n.*Montant : 2\s?532,00\s?€ \(TVA non applicable/);
    expect(t).toContain('https://flashdevis.opsvera.fr/s/abc');
    expect(t.endsWith('Cordialement,\n\nAdiel Sanga\nDéveloppeur\n06 00 00 00 00 · contact@opsvera.fr')).toBe(true);
  });
  it('le lien mailto remplit le destinataire et garde les retours à la ligne', () => {
    const l = lienMail('client@exemple.fr', 'Sujet', 'a\nb');
    expect(l.startsWith('mailto:client@exemple.fr?subject=Sujet&body=a%0D%0Ab')).toBe(true);
  });
});
