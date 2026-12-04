import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ratioContraste } from "../../../components/a11y/contraste";
import { COULEURS_MOULES, MOULE } from "../../../lib/boutique/niveau2";

const css = readFileSync(join(process.cwd(), "src/app/boutique/_niveau2/moules.css"), "utf8").toLowerCase();

describe("thèmes des deux gabarits de la boutique (#99)", () => {
  it("a une classe de thème par gabarit, définie dans moules.css", () => {
    expect(MOULE).toEqual({ simple: "moule-quotidien", technique: "moule-technique" });
    for (const classe of Object.values(MOULE)) expect(css).toContain(`.${classe}`);
  });

  it("utilise dans la feuille de styles les couleurs vérifiées ici", () => {
    for (const theme of Object.values(COULEURS_MOULES)) for (const couleur of Object.values(theme)) expect(css).toContain(couleur);
  });

  it("garde le texte, les liens et le texte atténué au moins au niveau AA (4,5 pour 1) dans les deux thèmes", () => {
    const { quotidien, technique } = COULEURS_MOULES;
    expect(ratioContraste(quotidien.texte, quotidien.fond)).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(quotidien.accent, quotidien.fond)).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(technique.texte, technique.fond)).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(technique.accent, technique.fond)).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(technique.attenue, technique.fond)).toBeGreaterThanOrEqual(4.5);
  });

  it("donne deux ambiances opposées : fond clair au quotidien, fond sombre pour l'équipement", () => {
    expect(ratioContraste(COULEURS_MOULES.quotidien.fond, COULEURS_MOULES.technique.fond)).toBeGreaterThanOrEqual(7);
  });
});
