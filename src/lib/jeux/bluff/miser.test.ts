import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { baseDeTest, clientServeur } from "../../supabase/base-de-test";
import { gagnerCarte, type Base } from "../../cartes/collection";
import { gradeSuperieur } from "../../cartes/grades";
import { chercher, trouverInvention } from "../../donnees/inventions";
import { carteGagnee } from "../course/course";
import { BLUFFS } from "./bluff";
import { miser } from "./miser";

const JOUEUR = "aaaaaaaa-0000-4000-8000-000000000002";
const vraie = "Les ciseaux génétiques CRISPR-Cas9";
const fausse = BLUFFS[0].titre;
const misee = "crispr-cas9";
let db: PGlite;
let base: Base;

beforeEach(async () => {
  db = await baseDeTest();
  base = clientServeur(db);
  await db.query("insert into auth.users values ($1, null)", [JOUEUR]);
});

const cartes = async () =>
  Object.fromEntries(
    (await db.query<{ invention_id: string; quantite: number }>("select * from collection where quantite > 0")).rows.map((c) => [
      c.invention_id,
      c.quantite,
    ]),
  );

describe("miser au bluff", () => {
  it("refuse de miser une carte que le joueur n'a pas", async () => {
    await expect(miser(base, JOUEUR, vraie, { carte: misee, pari: "vrai" }, 1)).rejects.toThrow("carte_absente");
    expect(await cartes()).toEqual({});
  });

  it("refuse une carte qui n'est pas au musée", async () => {
    await expect(miser(base, JOUEUR, vraie, { carte: "machine-a-voyager", pari: "vrai" }, 1)).rejects.toThrow("invention_inconnue");
  });

  it("refuse de miser une Mythique, qui ne peut plus rien gagner", async () => {
    const mythique = chercher({}).find((i) => i.grade === "Mythique")!;
    await gagnerCarte(base, JOUEUR, mythique.id);
    await expect(miser(base, JOUEUR, vraie, { carte: mythique.id, pari: "vrai" }, 1)).rejects.toThrow("mise_mythique");
    expect(await cartes()).toEqual({ [mythique.id]: 1 });
  });

  it("perdu : la carte misée disparaît de la collection", async () => {
    await gagnerCarte(base, JOUEUR, misee);
    const r = await miser(base, JOUEUR, fausse, { carte: misee, pari: "vrai" }, 7);
    expect(r).toEqual({ etaitVraie: false, gagne: false, carteGagnee: null, cartePerdue: misee });
    expect(await cartes()).toEqual({});
  });

  it("gagné : la carte misée est gardée et une carte du grade au-dessus s'ajoute", async () => {
    await gagnerCarte(base, JOUEUR, misee);
    const r = await miser(base, JOUEUR, vraie, { carte: misee, pari: "vrai" }, 7);
    const attendue = carteGagnee(gradeSuperieur(trouverInvention(misee)!.grade), 7);
    expect(r).toEqual({ etaitVraie: true, gagne: true, carteGagnee: attendue, cartePerdue: null });
    expect(await cartes()).toEqual(attendue === misee ? { [misee]: 2 } : { [misee]: 1, [attendue]: 1 });
  });

  it("voir le bluff fait gagner aussi", async () => {
    await gagnerCarte(base, JOUEUR, misee);
    const r = await miser(base, JOUEUR, fausse, { carte: misee, pari: "bluff" }, 3);
    expect(r).toMatchObject({ etaitVraie: false, gagne: true, cartePerdue: null });
  });
});
