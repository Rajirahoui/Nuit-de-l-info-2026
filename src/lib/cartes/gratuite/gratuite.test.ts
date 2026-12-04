import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { baseDeTest, clientServeur } from "../../supabase/base-de-test";
import { trouverInvention } from "../../donnees/inventions";
import type { Base } from "../collection";
import { carteGratuite, gradeGratuit, intervalleSecondes, tirerCarteGratuite } from "./gratuite";

describe("gradeGratuit", () => {
  it("suit les taux : Commune 60 %, Rare 25 %, Épique 10 %, Légendaire 5 %", () => {
    expect(gradeGratuit(0)).toBe("Commune");
    expect(gradeGratuit(0.59)).toBe("Commune");
    expect(gradeGratuit(0.6)).toBe("Rare");
    expect(gradeGratuit(0.84)).toBe("Rare");
    expect(gradeGratuit(0.85)).toBe("Épique");
    expect(gradeGratuit(0.94)).toBe("Épique");
    expect(gradeGratuit(0.95)).toBe("Légendaire");
    expect(gradeGratuit(0.9999)).toBe("Légendaire");
    expect(gradeGratuit(1)).toBe("Légendaire"); // hors de [0, 1) : jamais sans carte
  });
});

describe("carteGratuite", () => {
  it("donne une invention du grade tiré, jamais une Mythique", () => {
    for (let i = 0; i < 100; i++) {
      const hasard = i / 100;
      const grade = trouverInvention(carteGratuite(hasard, i))!.grade;
      expect(grade).toBe(gradeGratuit(hasard));
      expect(grade).not.toBe("Mythique");
    }
  });
});

describe("intervalleSecondes", () => {
  it("vaut 24 h par défaut, et se règle par la config", () => {
    expect(intervalleSecondes(undefined)).toBe(86_400);
    expect(intervalleSecondes("60")).toBe(60);
  });

  it("garde 24 h quand la variable est laissée vide, comme dans le .env.example", () => {
    expect(intervalleSecondes("")).toBe(86_400);
    expect(intervalleSecondes("  ")).toBe(86_400);
  });

  it("refuse une config invalide", () => {
    expect(() => intervalleSecondes("une minute")).toThrow("intervalle");
    expect(() => intervalleSecondes("0")).toThrow("intervalle");
  });
});

describe("tirerCarteGratuite", () => {
  const JOUEUR = "aaaaaaaa-0000-4000-8000-000000000001";
  const carte = "vaccins-arnm";
  let db: PGlite;
  let base: Base;

  beforeEach(async () => {
    db = await baseDeTest();
    base = clientServeur(db);
    await db.query("insert into auth.users values ($1, null)", [JOUEUR]);
  });

  const quantite = async () =>
    (await db.query<{ quantite: number }>("select quantite from collection where invention_id = $1", [carte])).rows[0]?.quantite ?? 0;

  it("le premier tirage donne la carte", async () => {
    await tirerCarteGratuite(base, JOUEUR, carte, 60);
    expect(await quantite()).toBe(1);
  });

  it("on ne peut pas tirer deux fois dans l'intervalle", async () => {
    await tirerCarteGratuite(base, JOUEUR, carte, 60);
    await expect(tirerCarteGratuite(base, JOUEUR, carte, 60)).rejects.toThrow("trop_tot");
    expect(await quantite()).toBe(1);
  });

  it("une fois l'intervalle écoulé, le tirage repasse", async () => {
    await tirerCarteGratuite(base, JOUEUR, carte, 60);
    await db.query("update coins set dernier_tirage_gratuit = now() - interval '61 seconds'");
    await tirerCarteGratuite(base, JOUEUR, carte, 60);
    expect(await quantite()).toBe(2);
  });

  it("refuse une carte inconnue, sans consommer le tirage", async () => {
    await expect(tirerCarteGratuite(base, JOUEUR, "carte-pirate", 60)).rejects.toThrow("invention_inconnue");
    await tirerCarteGratuite(base, JOUEUR, carte, 60);
    expect(await quantite()).toBe(1);
  });
});
