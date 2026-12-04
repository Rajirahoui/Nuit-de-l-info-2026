import { describe, expect, it } from "vitest";
import { aPartirDe, euros, garantie, note, paragraphes, poids } from "./format";

describe("euros", () => {
  it("écrit un prix à la française : virgule, deux décimales, symbole après", () => {
    expect(euros(3.79)).toMatch(/^3,79\s€$/);
    expect(euros(3)).toMatch(/^3,00\s€$/);
    expect(euros(1149.99)).toMatch(/^1\s149,99\s€$/);
  });
});

describe("aPartirDe", () => {
  it("annonce le prix le plus bas, ou rien quand la fiche n'a pas de prix", () => {
    expect(aPartirDe(3.79)).toMatch(/^À partir de 3,79\s€$/);
    expect(aPartirDe(null)).toBe("");
  });
});

describe("note", () => {
  it("arrondit la note à une décimale, avec une virgule, sur 5", () => {
    expect(note(4.76)).toBe("4,8 / 5");
    expect(note(4.46)).toBe("4,5 / 5");
    expect(note(5)).toBe("5,0 / 5");
  });
});

describe("garantie", () => {
  it("accorde « an » avec le nombre d'années", () => {
    expect(garantie("1")).toBe("1 an.");
    expect(garantie("2")).toBe("2 ans.");
  });

  it("met le détail de Decathlon à la suite des années, en une seule phrase sans retour à la ligne", () => {
    expect(garantie("2\nGarantie à vie pour le cadre, 5 ans pour la fourche carbone.")).toBe(
      "2 ans. Garantie à vie pour le cadre, 5 ans pour la fourche carbone.",
    );
    expect(garantie("5\nCadre.\nPeinture : 2 ans.")).toBe("5 ans. Cadre. Peinture : 2 ans.");
  });
});

describe("poids", () => {
  it("écrit le poids avec la virgule décimale du français", () => {
    expect(poids("11.3 kg")).toBe("11,3 kg");
    expect(poids("12 kg")).toBe("12 kg");
  });

  it("ne donne rien quand la fiche n'a pas de poids", () => {
    expect(poids(undefined)).toBe("");
  });
});

describe("paragraphes", () => {
  it("coupe aux lignes vides, sans espaces autour ni paragraphe vide", () => {
    expect(paragraphes("  Un.  \n\n Deux. \n \n\n\nTrois.\n\n")).toEqual(["Un.", "Deux.", "Trois."]);
  });

  it("garde un retour simple à l'intérieur du paragraphe", () => {
    expect(paragraphes("Ligne 1\nLigne 2")).toEqual(["Ligne 1\nLigne 2"]);
  });

  it("ne donne aucun paragraphe pour un texte absent ou vide", () => {
    expect(paragraphes(undefined)).toEqual([]);
    expect(paragraphes("")).toEqual([]);
  });
});
