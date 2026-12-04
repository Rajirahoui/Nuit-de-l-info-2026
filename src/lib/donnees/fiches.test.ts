import { describe, expect, it } from "vitest";
import { rubriqueDeFicheInconnue } from "./fiches";

describe("rubriqueDeFicheInconnue", () => {
  it.each([
    ["/salles/cuisine", "salles"],
    ["/inventions/inconnue", "inventions"],
    ["/defis/inconnu/", "defis"],
    ["/boutique/999", "boutique"],
    ["/salles/%E0%A4%A", "salles"],
    ["/visites/x", "visites"],
    // le proxy voit aussi les adresses qui finissent comme un fichier : aucune fiche ne porte ce nom
    ["/boutique/x.json", "boutique"],
    ["/salles/x.txt", "salles"],
    ["/inventions/a.png", "inventions"],
  ])("%s : fiche inconnue de la rubrique « %s »", (chemin, rubrique) => {
    expect(rubriqueDeFicheInconnue(chemin)).toBe(rubrique);
  });

  it.each(["/salles/sante", "/visites/0f8fad5b-d9cb-469f-a165-70867728950e", "/inventions/crispr-cas9", "/defis/greenskill", "/boutique/342976", "/salles", "/casino/course", "/"])(
    "%s : rien à signaler",
    (chemin) => {
      expect(rubriqueDeFicheInconnue(chemin)).toBeUndefined();
    },
  );
});
