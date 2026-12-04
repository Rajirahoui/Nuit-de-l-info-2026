import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { baseDeTest, clientServeur } from "../../supabase/base-de-test";
import { gagnerCarte, type Base } from "../../cartes/collection";
import { trouverInvention } from "../../donnees/inventions";
import { tourner } from "./tourner";

const JOUEUR = "aaaaaaaa-0000-4000-8000-000000000001";
const RARE = "dart"; // Rare
const LEGENDAIRE = "smartphone-tactile"; // Légendaire
let db: PGlite;
let base: Base;

// Une base pour le fichier ; chaque test repart d'un joueur neuf (100 coins, aucune carte), comme pour la course.
beforeAll(async () => {
  db = await baseDeTest();
  base = clientServeur(db);
});
beforeEach(async () => {
  await db.query("delete from auth.users");
  await db.query("insert into auth.users values ($1, null)", [JOUEUR]);
});

const cartes = async () =>
  Object.fromEntries(
    (await db.query<{ invention_id: string; quantite: number }>("select * from collection where quantite > 0")).rows.map((c) => [
      c.invention_id,
      c.quantite,
    ]),
  );
const solde = async () => (await db.query<{ solde: number }>("select solde from coins")).rows[0].solde;
const grade = (id: string) => trouverInvention(id)!.grade;

describe("tourner", () => {
  it("couleur gagnée : la carte misée monte d'un grade", async () => {
    await gagnerCarte(base, JOUEUR, RARE);
    const r = await tourner(base, JOUEUR, { carte: RARE, couleur: "rouge" }, 1, 7);
    expect(r).toMatchObject({ tombee: 1, couleur: "rouge", gagne: true, cartePerdue: RARE });
    expect(r.cartesGagnees).toHaveLength(1);
    expect(grade(r.cartesGagnees[0])).toBe("Épique");
    expect(await cartes()).toEqual({ [r.cartesGagnees[0]]: 1 });
  });

  it("numéro gagné : on garde sa carte et on gagne 5 cartes du grade au-dessus", async () => {
    await gagnerCarte(base, JOUEUR, RARE);
    const r = await tourner(base, JOUEUR, { carte: RARE, numero: 17 }, 17, 7);
    expect(r).toMatchObject({ gagne: true, cartePerdue: null });
    expect(r.cartesGagnees.map(grade)).toEqual(Array(5).fill("Épique"));
    const total = Object.values(await cartes()).reduce((a, b) => a + b, 0);
    expect(total).toBe(6);
    expect((await cartes())[RARE]).toBe(1);
  });

  it("Légendaire gagnante : elle reste, on gagne des Légendaires, jamais de Mythique ni de coins", async () => {
    await gagnerCarte(base, JOUEUR, LEGENDAIRE);
    const r = await tourner(base, JOUEUR, { carte: LEGENDAIRE, numero: 0 }, 0, 3);
    expect(r.cartesGagnees.map(grade)).toEqual(Array(5).fill("Légendaire"));
    expect((await cartes())[LEGENDAIRE]).toBeGreaterThanOrEqual(1);
    expect(await solde()).toBe(100);
  });

  it("perdu (le 0 fait perdre la couleur) : la carte reste sur la table", async () => {
    await gagnerCarte(base, JOUEUR, RARE);
    const r = await tourner(base, JOUEUR, { carte: RARE, couleur: "noir" }, 0, 7);
    expect(r).toEqual({ tombee: 0, couleur: "vert", gagne: false, cartesGagnees: [], cartePerdue: RARE });
    expect(await cartes()).toEqual({});
  });

  it("refuse une carte absente (double mise), sans rien changer", async () => {
    await expect(tourner(base, JOUEUR, { carte: RARE, couleur: "rouge" }, 1, 7)).rejects.toThrow("carte_absente");
    expect(await cartes()).toEqual({});
  });

  it("refuse une Mythique et un pari invalide, avant de toucher à la collection", async () => {
    await gagnerCarte(base, JOUEUR, "claude");
    await expect(tourner(base, JOUEUR, { carte: "claude", couleur: "rouge" }, 1, 7)).rejects.toThrow("mise_mythique");
    await expect(tourner(base, JOUEUR, { carte: "claude", numero: 99 } as never, 1, 7)).rejects.toThrow("pari_invalide");
    expect(await cartes()).toEqual({ claude: 1 });
  });
});
