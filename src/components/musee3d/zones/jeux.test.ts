import { describe, expect, it } from "vitest";
import { lienDe } from "../plan/liens";
import type { ElementMusee, PlanMusee } from "../plan/types";
import { cibleJeu } from "./jeux.js";

const bluff: ElementMusee = { type: "jeu", id: "bluff", nom: "Bluff : vrai ou faux futur" };
const atelier = (objets: ElementMusee[] | null) =>
  ({ plan: { zones: objets ? { jeu: { nom: "Salle de jeu", cadres: [], objets } } : {} } as unknown as PlanMusee });

describe("chaque objet de la salle de jeu ouvre son jeu du casino (#77)", () => {
  it("reprend le jeu du plan", () => {
    expect(cibleJeu(atelier([bluff]), "bluff")).toBe(bluff);
  });

  it("garde un jeu cliquable même absent du plan", () => {
    const jackpot = cibleJeu(atelier(null), "jackpot");
    expect(jackpot).toEqual({ type: "jeu", id: "jackpot", nom: "Jackpot de parcours" });
    expect(lienDe(jackpot)).toBe("/casino/jackpot");
  });

  it("ouvre les quatre jeux et la collection aux bonnes routes", () => {
    const a = atelier([]);
    expect(["course", "blackjack", "jackpot", "bluff", "collection"].map((id) => lienDe(cibleJeu(a, id)))).toEqual([
      "/casino/course",
      "/casino/blackjack",
      "/casino/jackpot",
      "/casino/bluff",
      "/casino/collection",
    ]);
  });
});
