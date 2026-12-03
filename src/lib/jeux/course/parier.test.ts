import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { baseDeTest, clientServeur } from "../../supabase/base-de-test";
import { gagnerCarte, type Base } from "../../cartes/collection";
import { gradeSuperieur } from "../../cartes/grades";
import { trouverInvention } from "../../donnees/inventions";
import { carteGagnee, tirer, coureursDe } from "./course";
import { parier } from "./parier";

const JOUEUR = "aaaaaaaa-0000-4000-8000-000000000001";
const course = ["crispr-cas9", "pancreas-artificiel", "vaccins-arnm"];
const misee = "vaccins-arnm";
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

/** Une graine qui fait gagner (ou perdre) le coureur `pari`. */
const graineOu = (pari: string, gagne: boolean) => {
  let g = 0;
  while ((tirer(coureursDe(course), g) === pari) !== gagne) g++;
  return g;
};

describe("parier", () => {
  it("refuse de miser une carte que le joueur n'a pas, sans lancer la course", async () => {
    await expect(parier(base, JOUEUR, course, { carte: misee, pari: course[0] }, 1)).rejects.toThrow("carte_absente");
    expect(await cartes()).toEqual({});
  });

  it("pari perdu : la carte misée disparaît", async () => {
    await gagnerCarte(base, JOUEUR, misee);
    const r = await parier(base, JOUEUR, course, { carte: misee, pari: course[0] }, graineOu(course[0], false));
    expect(r).toMatchObject({ gagne: false, carteGagnee: null, cartePerdue: misee });
    expect(await cartes()).toEqual({});
  });

  it("pari gagné : la carte misée est gardée et une carte du grade au-dessus est gagnée", async () => {
    await gagnerCarte(base, JOUEUR, misee);
    const graine = graineOu(course[0], true);
    const r = await parier(base, JOUEUR, course, { carte: misee, pari: course[0] }, graine);
    expect(r).toMatchObject({ gagnant: course[0], gagne: true, cartePerdue: null });
    expect(r.carteGagnee).toBe(carteGagnee(gradeSuperieur(trouverInvention(misee)!.grade), graine));
    expect(trouverInvention(r.carteGagnee!)!.grade).toBe("Mythique"); // vaccins ARNm est Légendaire
    expect(await cartes()).toEqual({ [misee]: 1, [r.carteGagnee!]: 1 });
    expect((await db.query<{ solde: number }>("select solde from coins")).rows[0].solde).toBe(1100); // 100 de départ + bonus Mythique
  });

  it("refuse un pari sur une invention hors de la course, sans toucher la collection", async () => {
    await gagnerCarte(base, JOUEUR, misee);
    await expect(parier(base, JOUEUR, course.slice(0, 2), { carte: misee, pari: course[2] }, 1)).rejects.toThrow("pari");
    expect(await cartes()).toEqual({ [misee]: 1 });
  });

  it("refuse une carte misée inconnue", async () => {
    await expect(parier(base, JOUEUR, course, { carte: "carte-pirate", pari: course[0] }, 1)).rejects.toThrow("invention_inconnue");
  });
});

describe("carteGagnee", () => {
  it("donne une invention du grade demandé, toujours la même pour une graine", () => {
    for (const grade of ["Rare", "Épique", "Légendaire", "Mythique"] as const) {
      const id = carteGagnee(grade, 7);
      expect(trouverInvention(id)!.grade).toBe(grade);
      expect(carteGagnee(grade, 7)).toBe(id);
    }
  });
});
