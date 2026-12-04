import { describe, expect, it } from "vitest";
import {
  chercher,
  gradeDe,
  inventionsDeSalle,
  listerSalles,
  nomDeSalle,
  trouverInvention,
  type Invention,
} from "./inventions";
import inventionsJson from "./inventions.json";
import sallesJson from "./salles.json";

describe("gradeDe", () => {
  it("donne le grade selon l'impact", () => {
    expect(gradeDe({ impact: 1 })).toBe("Commune");
    expect(gradeDe({ impact: 2 })).toBe("Rare");
    expect(gradeDe({ impact: 3 })).toBe("Épique");
    expect(gradeDe({ impact: 4 })).toBe("Légendaire");
  });

  it("donne Mythique aux cartes mythiques, quel que soit l'impact", () => {
    expect(gradeDe({ impact: 4, mythique: true })).toBe("Mythique");
  });
});

describe("listerSalles", () => {
  it("renvoie les 6 salles dans l'ordre du JSON", () => {
    const salles = listerSalles();
    expect(salles).toHaveLength(6);
    expect(salles[0].id).toBe("sante");
  });
});

describe("nomDeSalle", () => {
  it("donne le nom affiché d'une salle", () => {
    expect(nomDeSalle("sante")).toBe("Santé");
    expect(nomDeSalle("societe")).toBe("Société");
  });

  it("donne l'identifiant, jamais un texte vide, pour une salle que les données ne connaissent pas", () => {
    expect(nomDeSalle("cuisine")).toBe("cuisine");
  });
});

describe("inventionsDeSalle", () => {
  it("renvoie les inventions d'une salle, triées par année", () => {
    const liste = inventionsDeSalle("espace");
    expect(liste.length).toBeGreaterThan(0);
    expect(liste.every((i) => i.salle === "espace")).toBe(true);
    const annees = liste.map((i) => i.annee);
    expect(annees).toEqual([...annees].sort((a, b) => a - b));
  });

  it("renvoie une liste vide pour une salle inconnue", () => {
    expect(inventionsDeSalle("cuisine")).toEqual([]);
  });
});

describe("trouverInvention", () => {
  it("trouve une invention par son id, avec son grade", () => {
    const inv = trouverInvention("vaccins-arnm");
    expect(inv?.annee).toBe(2020);
    expect(inv?.grade).toBe("Légendaire");
  });

  it("renvoie undefined pour un id inconnu", () => {
    expect(trouverInvention("machine-a-remonter-le-temps")).toBeUndefined();
  });
});

describe("chercher", () => {
  it("trouve par mot-clé dans le titre ou le texte, sans tenir compte des accents ni de la casse", () => {
    const ids = chercher({ motCle: "LUNE" }).map((i) => i.id);
    expect(ids).toContain("retour-lune");
    expect(ids).toContain("base-lunaire");
    expect(chercher({ motCle: "genetique" }).map((i) => i.id)).toContain("crispr-cas9");
  });

  it("filtre par année et par salle, et combine les filtres", () => {
    expect(chercher({ annee: 2007 }).map((i) => i.id).sort()).toEqual(
      ["paiement-mobile", "smartphone-tactile", "velo-libre-service"],
    );
    expect(chercher({ annee: 2007, salle: "societe" }).every((i) => i.salle === "societe")).toBe(true);
  });

  it("renvoie tout le musée sans critère", () => {
    expect(chercher({})).toHaveLength(inventionsJson.length);
  });
});

describe("contenu du musée", () => {
  const salles = new Set(sallesJson.map((s) => s.id));
  const inventions = inventionsJson as Invention[];

  it("a des inventions valides : salle connue, années 2006-2046, impact 1 à 4, texte présent", () => {
    for (const i of inventions) {
      expect(salles.has(i.salle), i.id).toBe(true);
      expect(i.annee, i.id).toBeGreaterThanOrEqual(2006);
      expect(i.annee, i.id).toBeLessThanOrEqual(2046);
      expect([1, 2, 3, 4], i.id).toContain(i.impact);
      expect(i.texte.length, i.id).toBeGreaterThan(20);
    }
  });

  it("a des id uniques", () => {
    const ids = inventions.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("a exactement 2 cartes Mythiques : Claude et CGI", () => {
    expect(inventions.filter((i) => i.mythique).map((i) => i.id).sort()).toEqual(["cgi", "claude"]);
  });

  it("a au moins une invention dans chaque salle", () => {
    for (const s of salles) expect(inventionsDeSalle(s).length, s).toBeGreaterThan(0);
  });
});
