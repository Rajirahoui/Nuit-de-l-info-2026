import { beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { baseDeTest, enTantQue } from './base-de-test';

// Une seule base pour tout le fichier (la créer coûte plusieurs secondes). Pour que l'ordre des tests ne compte pas,
// chaque test laisse la base comme il l'a trouvée, et les comptes qui servent à un seul test ont leur identifiant à eux.
const A = 'aaaaaaaa-0000-4000-8000-000000000001';
const B = 'bbbbbbbb-0000-4000-8000-000000000002';
const SANS_PSEUDO = 'cccccccc-0000-4000-8000-000000000003';
const PSEUDO_TROP_LONG = 'dddddddd-0000-4000-8000-000000000004';
const PSEUDO_A_CHANGER = 'eeeeeeee-0000-4000-8000-000000000005';
let db: PGlite;

const proposer = (auteur: string, statut = '') =>
  `insert into propositions (auteur_id, titre, annee, salle_id, texte${statut && ', statut'}) values ('${auteur}', 'Titre', 2040, 'sante', 'Un texte assez long'${statut && `, '${statut}'`})`;
const visiter = (auteur: string) =>
  `insert into visites (auteur_id, theme, duree_minutes, public_vise, invention_ids) values ('${auteur}', 'Espace', 30, 'famille', '{x}')`;

const REFUS = /permission denied|row-level security/;

beforeAll(async () => {
  db = await baseDeTest();
  await db.query(`insert into auth.users values ($1, '{"pseudo":"Alice"}'), ($2, null), ($3, '{"pseudo":" "}'), ($4, $5), ($6, '{"pseudo":"Élise"}')`, [
    A,
    B,
    SANS_PSEUDO,
    PSEUDO_TROP_LONG,
    { pseudo: 'é'.repeat(80) },
    PSEUDO_A_CHANGER,
  ]);
  // Écrites ici avec les droits du propriétaire de la base, comme le fait le serveur : une visite et une proposition par joueur.
  await db.exec(
    `insert into collection (profil_id, invention_id) values ('${A}', 'x'), ('${B}', 'y');
     ${visiter(A)}; ${visiter(B)}; ${proposer(A)}; ${proposer(B)}`,
  );
});

it('crée le profil et 100 coins à l’inscription, même sans pseudo valable', async () => {
  const { rows } = await db.query<{ id: string; pseudo: string; solde: number }>('select id, pseudo, solde from profils join coins on profil_id = id');
  const pseudoDe = (id: string) => rows.find((r) => r.id === id)?.pseudo;

  expect(rows).toHaveLength(5);
  expect(rows.every((r) => r.solde === 100)).toBe(true);
  expect(pseudoDe(A)).toBe('Alice');
  expect(pseudoDe(SANS_PSEUDO)).toBe('visiteur-cccccccc');
  expect(pseudoDe(PSEUDO_TROP_LONG)).toBe('é'.repeat(30));
});

describe('un joueur connecté', () => {
  it.each(['profils', 'coins', 'collection'])('ne lit que ses lignes de %s', async (table) => {
    expect((await enTantQue(db, 'authenticated', A, `select * from ${table}`)).rows).toHaveLength(1);
  });

  it.each(['visites', 'propositions'])('lit ses %s, pas celles des autres tant qu’elles sont privées', async (table) => {
    const { rows } = await enTantQue(db, 'authenticated', A, `select auteur_id from ${table}`);
    expect(rows).toEqual([{ auteur_id: A }]);
  });

  it.each([
    ['se créditer', `update coins set solde = 9999`],
    ['s’ajouter une carte', `insert into collection (profil_id, invention_id) values ('${A}', 'z')`],
    ['vider la collection', `truncate collection`],
    ['publier sans modération', proposer(A, 'publiee')],
    ['proposer au nom d’un autre', proposer(B)],
    ['créer une visite au nom d’un autre', visiter(B)],
  ])('ne peut pas %s', async (_, sql) => {
    await expect(enTantQue(db, 'authenticated', A, sql)).rejects.toThrow(REFUS);
  });

  // Visites et propositions passent par le serveur (MCP), qui modère les textes : le navigateur ne les écrit plus.
  it.each([
    ['créer une visite, même à son nom', visiter(A)],
    ['changer sa visite', `update visites set theme = 'Un lien glissé sans modération' where auteur_id = '${A}'`],
    ['supprimer sa visite', `delete from visites where auteur_id = '${A}'`],
    ['proposer une invention, même à son nom', proposer(A)],
    ['changer sa proposition', `update propositions set texte = 'Un texte changé sans modération' where auteur_id = '${A}'`],
    ['supprimer sa proposition', `delete from propositions where auteur_id = '${A}'`],
  ])('ne peut pas %s sans passer par le serveur', async (_, sql) => {
    await expect(enTantQue(db, 'authenticated', A, sql)).rejects.toThrow('permission denied');
    const reste = await db.query<{ visites: number; propositions: number }>(
      `select (select count(*)::int from visites where auteur_id = $1 and theme = 'Espace') as visites,
              (select count(*)::int from propositions where auteur_id = $1 and texte = 'Un texte assez long') as propositions`,
      [A],
    );
    expect(reste.rows[0]).toEqual({ visites: 1, propositions: 1 });
  });

  it('change son pseudo, pas celui d’un autre', async () => {
    const changer = async (id: string) =>
      (await enTantQue(db, 'authenticated', PSEUDO_A_CHANGER, `update profils set pseudo = 'Élisa' where id = '${id}'`)).affectedRows;
    expect([await changer(PSEUDO_A_CHANGER), await changer(B)]).toEqual([1, 0]);
  });

  it('ne change dans son profil que son pseudo', async () => {
    await expect(enTantQue(db, 'authenticated', A, `update profils set cree_le = now() where id = '${A}'`)).rejects.toThrow('permission denied');
  });
});

describe('le serveur (clé secrète)', () => {
  it('écrit une visite et une proposition pour un joueur, puis les retire', async () => {
    const visite = await enTantQue(db, 'service_role', null, `${visiter(B)} returning id`);
    const proposition = await enTantQue(db, 'service_role', null, `${proposer(B)} returning id`);
    expect([visite.rows, proposition.rows].map((r) => r.length)).toEqual([1, 1]);

    await enTantQue(db, 'service_role', null, 'delete from visites where id = $1', [visite.rows[0].id]);
    await enTantQue(db, 'service_role', null, 'delete from propositions where id = $1', [proposition.rows[0].id]);
  });
});

it.each(['profils', 'coins', 'collection', 'visites'])('un visiteur sans compte ne lit pas %s', async (table) => {
  await expect(enTantQue(db, 'anon', null, `select * from ${table}`)).rejects.toThrow('permission denied');
});

it.each([
  ['proposer une invention', proposer(A)],
  ['créer une visite', visiter(A)],
])('un visiteur sans compte ne peut pas %s', async (_, sql) => {
  await expect(enTantQue(db, 'anon', null, sql)).rejects.toThrow('permission denied');
});

it('une proposition n’est visible de tous qu’une fois publiée par le serveur', async () => {
  const visibles = async (role: string, compte: string | null) =>
    (await enTantQue(db, role, compte, `select * from propositions where auteur_id = '${B}'`)).rows.length;
  expect([await visibles('anon', null), await visibles('authenticated', A)]).toEqual([0, 0]);

  await enTantQue(db, 'service_role', null, `update propositions set statut = 'publiee' where auteur_id = '${B}'`);
  try {
    expect([await visibles('anon', null), await visibles('authenticated', A)]).toEqual([1, 1]);
  } finally {
    // Remise en attente : les autres tests retrouvent la base comme au départ, quel que soit leur ordre.
    await enTantQue(db, 'service_role', null, `update propositions set statut = 'en_attente' where auteur_id = '${B}'`);
  }
});
