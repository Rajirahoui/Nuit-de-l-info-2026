import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COULEURS_CONTRASTE, ratioContraste } from "./contraste";

describe("ratioContraste", () => {
  it("calcule le ratio WCAG entre deux couleurs", () => {
    expect(ratioContraste("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(ratioContraste("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    expect(ratioContraste("#767676", "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("accepte la notation courte et refuse une couleur illisible", () => {
    expect(ratioContraste("#000", "#fff")).toBeCloseTo(21, 1);
    expect(() => ratioContraste("rouge", "#fff")).toThrow();
  });
});

describe("couleurs du site", () => {
  it("le thème clair et le thème sombre de globals.css passent le niveau AA (4,5 pour 1)", () => {
    expect(ratioContraste("#171717", "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste("#ededed", "#0a0a0a")).toBeGreaterThanOrEqual(4.5);
  });

  it("le mode contraste renforcé dépasse le niveau AAA (7 pour 1) pour le texte, les liens et le focus", () => {
    const { fond, texte, lien, focus } = COULEURS_CONTRASTE;
    expect(ratioContraste(texte, fond)).toBeGreaterThanOrEqual(7);
    expect(ratioContraste(lien, fond)).toBeGreaterThanOrEqual(7);
    expect(ratioContraste(focus, fond)).toBeGreaterThanOrEqual(7);
  });
});

describe("a11y.css", () => {
  const css = readFileSync(new URL("./a11y.css", import.meta.url), "utf8");

  it("a un style pour chaque préférence", () => {
    for (const selecteur of [
      'data-a11y-taille="grande"',
      'data-a11y-taille="tres-grande"',
      'data-a11y-espacement="oui"',
      'data-a11y-contraste="oui"',
      'data-a11y-epure="oui"',
    ]) {
      expect(css).toContain(selecteur);
    }
  });

  it("utilise les couleurs vérifiées du mode contraste", () => {
    for (const couleur of Object.values(COULEURS_CONTRASTE)) expect(css.toLowerCase()).toContain(couleur);
  });

  it("garde un focus toujours visible et respecte la réduction des animations", () => {
    expect(css).toContain(":focus-visible");
    expect(css).toContain("prefers-reduced-motion");
  });
});
