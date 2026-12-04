import { describe, expect, it } from "vitest";
import { rubriqueDeFicheInconnue } from "./fiches";

describe("rubriqueDeFicheInconnue", () => {
  it.each([
    ["/salles/cuisine", "salles"],
    ["/inventions/inconnue", "inventions"],
    ["/defis/inconnu/", "defis"],
    ["/boutique/999", "boutique"],
    ["/salles/%E0%A4%A", "salles"],
  ])("%s : fiche inconnue de la rubrique « %s »", (chemin, rubrique) => {
    expect(rubriqueDeFicheInconnue(chemin)).toBe(rubrique);
  });

  it.each(["/salles/sante", "/inventions/crispr-cas9", "/defis/greenskill", "/boutique/342976", "/salles", "/casino/course", "/"])(
    "%s : rien à signaler",
    (chemin) => {
      expect(rubriqueDeFicheInconnue(chemin)).toBeUndefined();
    },
  );
});
