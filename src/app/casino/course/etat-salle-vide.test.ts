import { describe, expect, it, vi } from "vitest";

// Une salle sans invention à faire courir (ici Santé, la première tirée) : la course se fait avec les autres salles.
vi.mock("../../../lib/donnees/inventions", async (original) => {
  const musee = await original<typeof import("../../../lib/donnees/inventions")>();
  return { ...musee, chercher: (criteres: Parameters<typeof musee.chercher>[0]) => (criteres.salle === "sante" ? [] : musee.chercher(criteres)) };
});

import { trouverInvention } from "../../../lib/donnees/inventions";
import { choisirCoureurs } from "./coureurs";

describe("choisirCoureurs, avec une salle vide", () => {
  it("passe la salle vide et garde 4 coureurs de 4 autres salles", () => {
    const salles = choisirCoureurs(() => 0).map((id) => trouverInvention(id)!.salle);
    expect(salles).toHaveLength(4);
    expect(new Set(salles).size).toBe(4);
    expect(salles).not.toContain("sante");
  });
});
