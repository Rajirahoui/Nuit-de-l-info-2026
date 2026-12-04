import { describe, expect, it } from "vitest";
import { idVoir, lienDe, urlVoir } from "./liens";

describe("lienDe", () => {
  it("mène chaque élément à sa page", () => {
    const invention = { titre: "CRISPR", annee: 2012, grade: "Rare", image: null, credit: null } as const;
    expect(lienDe({ type: "invention", id: "crispr-cas9", ...invention })).toBe("/inventions/crispr-cas9");
    expect(lienDe({ type: "salle", id: "sante", nom: "Santé", accroche: "" })).toBe("/salles/sante");
    expect(lienDe({ type: "defi", id: "greenskill", nom: "GreenSkill", objectif: "" })).toBe("/defis/greenskill");
    expect(lienDe({ type: "produit", id: "342976", nom: "Vélo" })).toBe("/boutique/342976");
    expect(lienDe({ type: "jeu", id: "course", nom: "Course" })).toBe("/casino/course");
    // un identifiant inattendu reste un seul segment d'adresse
    expect(lienDe({ type: "produit", id: "a/b ?c#d", nom: "Produit" })).toBe("/boutique/a%2Fb%20%3Fc%23d");
  });
});

describe("?voir=", () => {
  it("fait l'aller-retour entre un élément et son adresse dans le musée", () => {
    expect(urlVoir("crispr-cas9")).toBe("/?voir=crispr-cas9");
    expect(idVoir("?voir=crispr-cas9")).toBe("crispr-cas9");
  });

  it("ignore un voir absent ou vide", () => {
    expect(idVoir("")).toBeNull();
    expect(idVoir("?voir=")).toBeNull();
  });
});
