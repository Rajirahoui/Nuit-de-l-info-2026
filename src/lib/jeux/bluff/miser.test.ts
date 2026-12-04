import { describe, expect, it, beforeAll, beforeEach } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { chercher, trouverInvention } from "../../donnees/inventions";
import { gradeSuperieur } from "../../cartes/grades";
import { gagnerCarte, type Base } from "../../cartes/collection";
import { baseDeTest, clientServeur } from "../../supabase/base-de-test";
import { carteGagnee } from "../course/course";
import { miser } from "./miser";

const JOUEUR = "aaaaaaaa-0000-4000-8000-000000000002";
const misee = "crispr-cas9";

/**
 * Une seule base pour le fichier (les migrations coûtent plusieurs secondes), et un joueur neuf à chaque test :
 * supprimer le compte vide son profil, ses coins et sa collection (on delete cascade).
 */
const table = { db: undefined as unknown as PGlite, base: undefined as unknown as Base };
beforeAll(async () => {
  table.db = await baseDeTest();
  table.base = clientServeur(table.db);
});
beforeEach(async () => {
  await table.db.query("delete from auth.users");
  await table.db.query("insert into auth.users values ($1, null)", [JOUEUR]);
});

/** Ce que le joueur a en main, carte par carte. */
async function enMain(): Promise<Record<string, number>> {
  const { rows } = await table.db.query<{ carte: string; n: number }>(
    "select invention_id as carte, quantite as n from collection where quantite > 0 order by invention_id",
  );
  const main: Record<string, number> = {};
  for (const { carte, n } of rows) main[carte] = n;
  return main;
}

describe("miser au bluff", () => {
  it("refuse de miser une carte que le joueur n'a pas", async () => {
    await expect(miser(table.base, JOUEUR, true, { carte: misee, pari: "vrai" }, 1)).rejects.toThrow("carte_absente");
    expect(await enMain()).toEqual({});
  });

  it("refuse une carte qui n'est pas au musée", async () => {
    await expect(miser(table.base, JOUEUR, true, { carte: "machine-a-voyager", pari: "vrai" }, 1)).rejects.toThrow("invention_inconnue");
  });

  it("refuse de miser une Mythique, qui ne peut plus rien gagner", async () => {
    const mythique = chercher({}).find((i) => i.grade === "Mythique")!;
    await gagnerCarte(table.base, JOUEUR, mythique.id);
    await expect(miser(table.base, JOUEUR, true, { carte: mythique.id, pari: "vrai" }, 1)).rejects.toThrow("mise_mythique");
    expect(await enMain()).toEqual({ [mythique.id]: 1 });
  });

  it("perdu : la carte misée disparaît de la collection", async () => {
    await gagnerCarte(table.base, JOUEUR, misee);
    const r = await miser(table.base, JOUEUR, false, { carte: misee, pari: "vrai" }, 7);
    expect(r).toEqual({ etaitVraie: false, gagne: false, carteGagnee: null, cartePerdue: misee });
    expect(await enMain()).toEqual({});
  });

  it("gagné : la carte misée est gardée et une carte du grade au-dessus s'ajoute", async () => {
    await gagnerCarte(table.base, JOUEUR, misee);
    const r = await miser(table.base, JOUEUR, true, { carte: misee, pari: "vrai" }, 7);
    const attendue = carteGagnee(gradeSuperieur(trouverInvention(misee)!.grade), 7);
    expect(r).toEqual({ etaitVraie: true, gagne: true, carteGagnee: attendue, cartePerdue: null });
    expect(await enMain()).toEqual(attendue === misee ? { [misee]: 2 } : { [misee]: 1, [attendue]: 1 });
  });

  it("voir le bluff fait gagner aussi", async () => {
    expect(await enMain()).toEqual({}); // joueur neuf : rien ne reste des mises du test précédent
    await gagnerCarte(table.base, JOUEUR, misee);
    const r = await miser(table.base, JOUEUR, false, { carte: misee, pari: "bluff" }, 3);
    expect(r).toMatchObject({ etaitVraie: false, gagne: true, cartePerdue: null });
  });
});
