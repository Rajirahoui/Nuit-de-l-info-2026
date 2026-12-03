import { beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { baseDeTest, enTantQue } from './base-de-test';

const A = 'aaaaaaaa-0000-4000-8000-000000000001';
const B = 'bbbbbbbb-0000-4000-8000-000000000002';
let db: PGlite;

const proposer = (auteur: string, statut = '') =>
  `insert into propositions (auteur_id, titre, annee, salle_id, texte${statut && ', statut'}) values ('${auteur}', 'Titre', 2040, 'sante', 'Un texte assez long'${statut && `, '${statut}'`})`;
const visiter = (auteur: string) =>
  `insert into visites (auteur_id, theme, duree_minutes, public_vise, invention_ids) values ('${auteur}', 'Espace', 30, 'famille', '{x}')`;

beforeAll(async () => {
  db = await baseDeTest();
  await db.query(`insert into auth.users values ($1, '{"pseudo":"Alice"}'), ($2, null)`, [A, B]);
  await db.exec(`insert into collection (profil_id, invention_id) values ('${A}', 'x'), ('${B}', 'y'); ${visiter(B)}; ${proposer(B)}`);
});

it('crée le profil et 100 coins à l’inscription, même sans pseudo valable', async () => {
  await db.query(`insert into auth.users values (gen_random_uuid(), '{"pseudo":" "}'), (gen_random_uuid(), $1)`, [{ pseudo: 'é'.repeat(80) }]);
  const { rows } = await db.query<{ pseudo: string; solde: number }>('select pseudo, solde from profils join coins on profil_id = id');
  expect(rows).toHaveLength(4);
  expect(rows.map((r) => r.pseudo)).toContain('Alice');
  expect(rows.every((r) => r.solde === 100)).toBe(true);
});

describe('un joueur connecté', () => {
  it.each(['profils', 'coins', 'collection'])('ne lit que ses lignes de %s', async (table) => {
    expect((await enTantQue(db, 'authenticated', A, `select * from ${table}`)).rows).toHaveLength(1);
  });

  it.each(['visites', 'propositions'])('ne voit pas les %s privées des autres', async (table) => {
    expect((await enTantQue(db, 'authenticated', A, `select * from ${table}`)).rows).toHaveLength(0);
  });

  it.each([
    ['se créditer', `update coins set solde = 9999`],
    ['s’ajouter une carte', `insert into collection (profil_id, invention_id) values ('${A}', 'z')`],
    ['vider la collection', `truncate collection`],
    ['publier sans modération', proposer(A, 'publiee')],
    ['proposer au nom d’un autre', proposer(B)],
    ['créer une visite au nom d’un autre', visiter(B)],
  ])('ne peut pas %s', async (_, sql) => {
    await expect(enTantQue(db, 'authenticated', A, sql)).rejects.toThrow(/permission denied|row-level security/);
  });

  it('change son pseudo, pas celui d’un autre', async () => {
    const changer = async (id: string) => (await enTantQue(db, 'authenticated', A, `update profils set pseudo = 'Alicia' where id = '${id}'`)).affectedRows;
    expect([await changer(A), await changer(B)]).toEqual([1, 0]);
  });
});

it.each(['profils', 'coins', 'collection', 'visites'])('un visiteur sans compte ne lit pas %s', async (table) => {
  await expect(enTantQue(db, 'anon', null, `select * from ${table}`)).rejects.toThrow('permission denied');
});

it('une proposition n’est visible de tous qu’une fois publiée par le serveur', async () => {
  const visibles = async () => (await enTantQue(db, 'anon', null, 'select * from propositions')).rows.length;
  expect(await visibles()).toBe(0);
  await enTantQue(db, 'service_role', null, `update propositions set statut = 'publiee'`);
  expect(await visibles()).toBe(1);
});
