import type { PGlite } from '@electric-sql/pglite';
import { beforeEach, expect, it, vi } from 'vitest';
import { CHAUSSETTES, VELO } from '../../boutique/niveau2';
import { baseDeTest, clientServeur } from '../../supabase/base-de-test';
import type { Base } from '../collection';

const JOUEUR = 'aaaaaaaa-0000-4000-8000-000000000001';
const session = vi.hoisted(() => ({ joueur: null as string | null, base: undefined as unknown }));
vi.mock('../../supabase/serveur', () => ({ joueurConnecte: async () => session.joueur, clientServeur: () => session.base }));

import { acheterCarteSport } from './actions';
import { carteSportDe } from './carte-sport';

let db: PGlite;
beforeEach(async () => {
  db = await baseDeTest();
  await db.query('insert into auth.users values ($1, null)', [JOUEUR]);
  session.base = clientServeur(db) satisfies Base;
  session.joueur = JOUEUR;
});
const cartes = async () => (await db.query<{ invention_id: string }>('select invention_id from collection')).rows.map((c) => c.invention_id);

it('chaque produit a sa carte et son prix selon le grade', () => {
  expect(carteSportDe(CHAUSSETTES)).toMatchObject({ id: 'jeux-zero-carbone', grade: 'Rare', prix: 40 });
  expect(carteSportDe(VELO)?.id).toBe('velo-libre-service');
  expect(carteSportDe('inconnu')).toBeUndefined();
});

it('débite les coins et ajoute la carte', async () => {
  expect(await acheterCarteSport(CHAUSSETTES)).toMatchObject({ message: 'Carte achetée. Il te reste 60 coins.', lien: { href: '/casino/collection' } });
  expect(await cartes()).toEqual(['jeux-zero-carbone']);
});

it('sans assez de coins, annonce le prix et ne donne rien', async () => {
  await db.exec('update coins set solde = 39');
  expect((await acheterCarteSport(CHAUSSETTES)).message).toContain('40 coins');
  expect(await cartes()).toEqual([]);
});

it('sans compte, propose de se connecter', async () => {
  session.joueur = null;
  expect((await acheterCarteSport(CHAUSSETTES)).lien?.href).toBe('/compte');
});

it('refuse un produit inconnu et reste clair en cas de panne', async () => {
  expect((await acheterCarteSport('inconnu')).message).toContain('pas de carte');
  session.base = { rpc: async () => ({ data: null, error: { message: 'panne' } }) };
  expect((await acheterCarteSport(CHAUSSETTES)).message).toContain('Aucun coin');
});
