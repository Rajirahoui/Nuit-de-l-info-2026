import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const faux = vi.hoisted(() => ({ joueur: 'id' as string | null, tables: {} as Record<string, unknown>, prendre: vi.fn(), refresh: vi.fn() }));
vi.mock('../../../lib/supabase/serveur', () => ({
  joueurConnecte: async () => faux.joueur,
  clientVisiteur: async () => ({
    from: (table: string) => ({
      select: () => Object.assign(Promise.resolve({ data: faux.tables[table] }), { single: async () => ({ data: faux.tables[table] }) }),
    }),
  }),
}));
vi.mock('../../../lib/cartes/gratuite/actions', () => ({ prendreCarteGratuite: faux.prendre }));
vi.mock('next/cache', () => ({ refresh: faux.refresh }));

import { tirer } from './actions';
import { attente, duree, trierCartes } from './cartes';
import { Espace } from './espace';

beforeEach(() => {
  vi.resetAllMocks();
  faux.joueur = 'id';
  faux.tables = { coins: { solde: 140, dernier_tirage_gratuit: null }, collection: [] };
});

it('trie les cartes du grade le plus fort au plus faible et ignore une invention disparue', () => {
  const cartes = trierCartes(['velo-libre-service', 'claude', 'disparue', 'vaccins-arnm'].map((invention_id) => ({ invention_id, quantite: 1 })));
  expect(cartes.map((c) => c.id)).toEqual(['claude', 'vaccins-arnm', 'velo-libre-service']);
});

it('calcule l’attente avant le prochain tirage', () => {
  const tirage = '2026-12-03T20:00:00Z';
  expect(attente(null, 60)).toBe(0);
  expect(attente(tirage, 60, Date.parse('2026-12-03T20:00:45Z'))).toBe(15);
  expect(attente(tirage, 60, Date.parse('2026-12-03T20:05:00Z'))).toBe(0);
});

it('écrit une durée lisible', () => {
  expect([duree(5), duree(75), duree(86_340)]).toEqual(['0:05', '1:15', '23 h 59']);
});

describe('écran', () => {
  it('invite un visiteur à se connecter', async () => {
    faux.joueur = null;
    expect(renderToStaticMarkup(await Espace())).toContain('href="/compte"');
  });

  it('montre les coins, les cartes et le bouton de tirage', async () => {
    faux.tables.collection = [{ invention_id: 'vaccins-arnm', quantite: 2 }];
    const html = renderToStaticMarkup(await Espace());
    for (const texte of ['140', 'Légendaire', '2 exemplaires', 'Tirer ma carte gratuite']) expect(html).toContain(texte);
  });

  it('montre le compte à rebours après un tirage récent', async () => {
    faux.tables.coins = { solde: 100, dernier_tirage_gratuit: new Date().toISOString() };
    const html = renderToStaticMarkup(await Espace());
    expect(html).toContain('Prochaine carte dans');
    expect(html).toContain('Ta collection est vide');
  });

  it('le dit quand la base ne répond pas', async () => {
    faux.tables = {};
    expect(renderToStaticMarkup(await Espace())).toContain('indisponible');
  });
});

describe('tirage', () => {
  it('annonce la carte gagnée et met la page à jour', async () => {
    faux.prendre.mockResolvedValue('vaccins-arnm');
    expect(await tirer()).toContain('Légendaire');
    expect(faux.refresh).toHaveBeenCalled();
  });

  it.each([['trop_tot', 'pas encore prête'], ['non_connecte', 'Connecte-toi'], ['panne', 'Réessaie']])('explique l’erreur %s', async (erreur, message) => {
    faux.prendre.mockRejectedValue(new Error(erreur));
    expect(await tirer()).toContain(message);
    expect(faux.refresh).not.toHaveBeenCalled();
  });
});
