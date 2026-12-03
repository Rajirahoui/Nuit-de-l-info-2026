import { beforeEach, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { baseDeTest, clientServeur, enTantQue } from '../supabase/base-de-test';
import { crediterCoins, debiterCoins, gagnerCarte, perdreCarte, type Base } from './collection';
import { acheterCarte } from './achat/acheter';

const JOUEUR = 'aaaaaaaa-0000-4000-8000-000000000001';
const vaccin = 'vaccins-arnm';
let db: PGlite;
let base: Base;

beforeEach(async () => {
  db = await baseDeTest();
  base = clientServeur(db);
  await db.query('insert into auth.users values ($1, null)', [JOUEUR]);
});

const solde = async () => (await db.query<{ solde: number }>('select solde from coins')).rows[0].solde;
const cartes = async () =>
  Object.fromEntries((await db.query<{ invention_id: string; quantite: number }>('select * from collection')).rows.map((c) => [c.invention_id, c.quantite]));

describe('cartes', () => {
  it('gagner deux fois la même carte en donne deux exemplaires', async () => {
    expect(await gagnerCarte(base, JOUEUR, vaccin)).toBe(1);
    expect(await gagnerCarte(base, JOUEUR, vaccin)).toBe(2);
    expect(await cartes()).toEqual({ [vaccin]: 2 });
    expect(await solde()).toBe(100);
  });

  it('gagner une mythique rapporte 1 000 coins', async () => {
    await gagnerCarte(base, JOUEUR, 'claude');
    expect(await solde()).toBe(1100);
  });

  it('refuse une invention qui n’est pas au musée', async () => {
    await expect(gagnerCarte(base, JOUEUR, 'inconnue')).rejects.toThrow('invention_inconnue');
    await expect(acheterCarte(base, JOUEUR, 'inconnue', 10)).rejects.toThrow('invention_inconnue');
    expect([await solde(), await cartes()]).toEqual([100, {}]);
  });

  it('perdre une carte retire un exemplaire, puis la carte', async () => {
    await gagnerCarte(base, JOUEUR, vaccin);
    await gagnerCarte(base, JOUEUR, vaccin);
    expect(await perdreCarte(base, JOUEUR, vaccin)).toBe(1);
    expect(await perdreCarte(base, JOUEUR, vaccin)).toBe(0);
    expect(await cartes()).toEqual({});
    await expect(perdreCarte(base, JOUEUR, vaccin)).rejects.toThrow('carte_absente');
  });
});

describe('coins', () => {
  it('crédite et débite', async () => {
    expect(await crediterCoins(base, JOUEUR, 50)).toBe(150);
    expect(await debiterCoins(base, JOUEUR, 150)).toBe(0);
  });

  it('refuse un débit sans les coins, et le solde ne bouge pas', async () => {
    await expect(debiterCoins(base, JOUEUR, 101)).rejects.toThrow('coins_insuffisants');
    expect(await solde()).toBe(100);
  });

  it.each([0, -5, 1.5, NaN])('refuse le montant %s', async (montant) => {
    await expect(crediterCoins(base, JOUEUR, montant)).rejects.toThrow('montant_invalide');
    await expect(debiterCoins(base, JOUEUR, montant)).rejects.toThrow('montant_invalide');
  });
});

describe('achat avec des coins', () => {
  it('débite le prix et ajoute la carte', async () => {
    expect(await acheterCarte(base, JOUEUR, 'velo-libre-service', 60)).toBe(40);
    expect(await cartes()).toEqual({ 'velo-libre-service': 1 });
  });

  it('sans assez de coins, ni débit ni carte', async () => {
    await expect(acheterCarte(base, JOUEUR, 'velo-libre-service', 101)).rejects.toThrow('coins_insuffisants');
    expect([await solde(), await cartes()]).toEqual([100, {}]);
  });

  it('refuse un prix nul ou négatif', async () => {
    await expect(acheterCarte(base, JOUEUR, 'velo-libre-service', -10)).rejects.toThrow('montant_invalide');
  });
});

it.each(['anon', 'authenticated'])('le navigateur (%s) ne peut appeler aucune de ces fonctions', async (role) => {
  for (const appel of [`ajouter_carte('${JOUEUR}', 'x', 0)`, `retirer_carte('${JOUEUR}', 'x')`, `bouger_coins('${JOUEUR}', 9)`, `acheter_carte('${JOUEUR}', 'x', 1)`]) {
    await expect(enTantQue(db, role, JOUEUR, `select public.${appel}`)).rejects.toThrow('permission denied');
  }
});
