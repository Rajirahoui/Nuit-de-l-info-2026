import { describe, expect, it, vi } from "vitest";
import type { ElementMusee, PlanMusee, ZonePlan } from "../plan/types";
import { accrocherCadres } from "./accrocher.js";

const crispr: ElementMusee = { type: "invention", id: "crispr-cas9", titre: "CRISPR", annee: 2012, grade: "Légendaire", image: null, credit: null };
const salle: ElementMusee = { type: "salle", id: "sante", nom: "Santé", accroche: "Soigner mieux" };

function atelier(sante: Partial<ZonePlan> | undefined) {
  const plan = { zones: sante ? { sante: { nom: "Santé", cadres: [], objets: [], ...sante } } : {} } as unknown as PlanMusee;
  return { plan, hang: vi.fn() };
}

describe("accrocher les cadres du plan dans une galerie (#75)", () => {
  it("accroche chaque cadre du plan à sa place, dans l'ordre", () => {
    const a = atelier({ cadres: [crispr, salle] });
    accrocherCadres(a, "sante", [
      ["W", -9, -20, 2.75, 1.9, 1.9, { style: "ornate" }],
      ["E", 9, -20, 2.7, 2.3, 1.72],
    ]);
    expect(a.hang.mock.calls).toEqual([
      [crispr, "W", -9, -20, 2.75, 1.9, 1.9, { style: "ornate" }],
      [salle, "E", 9, -20, 2.7, 2.3, 1.72, {}],
    ]);
  });

  it("laisse les places en trop vides quand la salle a moins de cadres", () => {
    const a = atelier({ cadres: [crispr] });
    accrocherCadres(a, "sante", [
      ["W", -9, -20, 2.75, 1.9, 1.9],
      ["E", 9, -20, 2.7, 2.3, 1.72],
    ]);
    expect(a.hang).toHaveBeenCalledTimes(1);
    expect(a.hang).toHaveBeenCalledWith(crispr, "W", -9, -20, 2.75, 1.9, 1.9, {});
  });

  it("n'accroche rien si la zone n'est pas dans le plan", () => {
    const a = atelier(undefined);
    accrocherCadres(a, "sante", [["W", -9, -20, 2.75, 1.9, 1.9]]);
    expect(a.hang).not.toHaveBeenCalled();
  });

  it("rend le nom de la salle de l'appli, ou le nom de secours", () => {
    expect(accrocherCadres(atelier({ nom: "Santé" }), "sante", [], "Aile Santé")).toBe("Santé");
    expect(accrocherCadres(atelier({ nom: "" }), "sante", [], "Aile Santé")).toBe("Aile Santé");
    expect(accrocherCadres(atelier(undefined), "sante", [], "Aile Santé")).toBe("Aile Santé");
  });
});
