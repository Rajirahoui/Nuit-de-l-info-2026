import { describe, expect, it, vi } from "vitest";

// Le musée a aujourd'hui 30 inventions, pile la limite de la base : pour prouver le plafond, on lui en donne 40.
const CATALOGUE = vi.hoisted(() =>
  Array.from({ length: 40 }, (_, i) => ({
    id: `invention-${i}`,
    titre: `Invention ${i}`,
    annee: 2006 + i,
    salle: "climat",
    impact: 1 + (i % 4),
    texte: "Une invention du futur.",
    grade: "Commune",
  })),
);

vi.mock("../../../lib/donnees/inventions", () => ({
  chercher: () => [...CATALOGUE],
  listerSalles: () => [],
}));

import { composerParcours, INVENTIONS_PAR_VISITE_MAX, MINUTES_PAR_INVENTION } from "./actions";

describe("composerParcours avec un catalogue plus grand que la limite de la base", () => {
  it("ne dépasse jamais 30 inventions, la limite de la colonne visites.invention_ids", () => {
    expect(INVENTIONS_PAR_VISITE_MAX).toBe(30);
    expect(composerParcours("futur", 240)).toHaveLength(30);
  });

  it("suit la durée demandée tant qu'elle reste sous le plafond", () => {
    expect(composerParcours("futur", 20)).toHaveLength(20 / MINUTES_PAR_INVENTION);
    expect(composerParcours("futur", 30 * MINUTES_PAR_INVENTION)).toHaveLength(30);
    expect(composerParcours("futur", 31 * MINUTES_PAR_INVENTION)).toHaveLength(30);
  });

  it("garde les inventions les plus marquantes, rangées par année", () => {
    const parcours = composerParcours("futur", 240);
    const annees = parcours.map((i) => i.annee);
    expect(annees).toEqual([...annees].sort((a, b) => a - b));
    // 10 inventions par niveau d'impact : les 10 d'impact 1 sont celles qui restent à la porte.
    expect(parcours.every((i) => i.impact >= 2)).toBe(true);
  });
});
