import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
// Module pas encore écrit : ces tests doivent échouer (rouge) avant l'implémentation.
import { analyser } from "../src/analyse";

const exemple = (nom: string) =>
  readFileSync(join(__dirname, "fixtures", nom), "utf8");

const fichier = (chemin: string, contenu: string) => ({ chemin, contenu });

describe("GreenSkill : détections", () => {
  it("détecte un appel réseau dans une boucle, en critique", () => {
    const rapport = analyser([fichier("produits.ts", exemple("gourmand.txt"))]);
    const boucle = rapport.detections.find(
      (d) => d.categorie === "réseau" && d.titre.includes("boucle"),
    );
    expect(boucle).toBeDefined();
    expect(boucle!.severite).toBe("critique");
    expect(boucle!.fichier).toBe("produits.ts");
    expect(boucle!.ligne).toBeGreaterThan(0);
  });

  it("détecte un setState appelé pendant le rendu (re-rendus React)", () => {
    const rapport = analyser([fichier("liste.tsx", exemple("gourmand.txt"))]);
    const rendu = rapport.detections.find((d) => d.categorie === "re-rendus");
    expect(rendu).toBeDefined();
    expect(rendu!.occurrences).toBeGreaterThanOrEqual(1);
  });

  it("chaque détection porte une sévérité connue et un gain estimé", () => {
    const rapport = analyser([fichier("liste.tsx", exemple("gourmand.txt"))]);
    expect(rapport.detections.length).toBeGreaterThan(0);
    for (const d of rapport.detections) {
      expect(["critique", "majeure", "mineure"]).toContain(d.severite);
      expect(d.gain).toEqual(
        expect.objectContaining({ ko: expect.any(Number), requetes: expect.any(Number), rendus: expect.any(Number) }),
      );
    }
  });

  it("la requête en boucle compte pour un gain de requêtes", () => {
    const rapport = analyser([fichier("produits.ts", exemple("gourmand.txt"))]);
    const boucle = rapport.detections.find((d) => d.categorie === "réseau");
    expect(boucle!.gain.requetes).toBeGreaterThan(0);
  });
});

describe("GreenSkill : score et note", () => {
  it("un fichier sans défaut donne 100/100 et la note A", () => {
    const rapport = analyser([fichier("propre.ts", "export const x = 1;\n")]);
    expect(rapport.score).toBe(100);
    expect(rapport.note).toBe("A");
  });

  it("un dossier gourmand descend sous la note A", () => {
    const rapport = analyser([fichier("produits.ts", exemple("gourmand.txt"))]);
    expect(rapport.score).toBeLessThan(100);
    expect(rapport.score).toBeGreaterThanOrEqual(0);
    expect(rapport.score).toBeLessThanOrEqual(100);
    expect(["B", "C", "D", "E"]).toContain(rapport.note);
  });

  it("est reproductible : même entrée, même score et même note", () => {
    const entree = [fichier("produits.ts", exemple("gourmand.txt"))];
    const a = analyser(entree);
    const b = analyser(entree);
    expect(a.score).toBe(b.score);
    expect(a.note).toBe(b.note);
    expect(a.detections).toEqual(b.detections);
  });
});

describe("GreenSkill : les 4 familles", () => {
  it("couvre réseau, re-rendus, poids et algorithmes/chaînes", () => {
    const rapport = analyser([fichier("produits.ts", exemple("gourmand.txt"))]);
    const familles = new Set(rapport.detections.map((d) => d.categorie));
    expect(familles).toEqual(new Set(["réseau", "re-rendus", "poids", "algorithmes"]));
  });
});

describe("GreenSkill : détections ignorées", () => {
  it("les détections ignorées restent listées mais sortent du score", () => {
    const entree = [fichier("produits.ts", exemple("gourmand.txt"))];
    const complet = analyser(entree);
    const reseauIgnore = analyser(entree, (d) => d.categorie === "réseau");
    expect(reseauIgnore.detections).toEqual(complet.detections);
    expect(reseauIgnore.score).toBe(complet.score + 30);
    expect(analyser(entree, () => true)).toMatchObject({ score: 100, note: "A" });
  });
});
