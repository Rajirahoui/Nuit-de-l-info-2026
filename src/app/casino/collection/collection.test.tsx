import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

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
    expect(renderToStaticMarkup(await Espace())).toContain('href="/compte?suite=/casino/collection"');
  });

  it('montre chaque carte en carte blanche de la boutique, liseré et pastille du grade (#134)', async () => {
    faux.tables.collection = [{ invention_id: 'vaccins-arnm', quantite: 1 }];
    const html = renderToStaticMarkup(await Espace());
    expect(html).toContain('class="carte carte-lien border-2 border-amber-500" href="/inventions/vaccins-arnm"');
    expect(html).toContain('<span class="puce bg-[#FEF3C7] text-[#92400E]">Légendaire</span>');
    expect(html).toContain('<button class="bouton bouton-nuit">Tirer ma carte gratuite</button>');
  });

  it('montre les coins, les cartes et le bouton de tirage', async () => {
    faux.tables.collection = [{ invention_id: 'vaccins-arnm', quantite: 2 }];
    const html = renderToStaticMarkup(await Espace());
    for (const texte of ['140', 'Légendaire', '2 exemplaires', 'Tirer ma carte gratuite']) expect(html).toContain(texte);
  });

  it('compte les cartes différentes, et range par titre celles du même grade', async () => {
    faux.tables.collection = [
      { invention_id: 'james-webb', quantite: 1 },
      { invention_id: 'alphafold', quantite: 1 },
    ];
    const html = renderToStaticMarkup(await Espace());
    expect(html).toContain('<strong>2</strong> cartes différentes');
    expect(html.indexOf('AlphaFold')).toBeLessThan(html.indexOf('James Webb'));
  });

  it('montre le compte à rebours après un tirage récent', async () => {
    // Heure et intervalle fixés par le test : le tirage date de 15 s, la prochaine carte vient dans 45 s.
    vi.useFakeTimers({ now: new Date('2026-12-04T00:00:15Z') });
    vi.stubEnv('INTERVALLE_CARTE_GRATUITE', '60');
    faux.tables.coins = { solde: 100, dernier_tirage_gratuit: '2026-12-04T00:00:00Z' };
    const html = renderToStaticMarkup(await Espace());
    expect(html).toContain('Prochaine carte dans 0:45');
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
