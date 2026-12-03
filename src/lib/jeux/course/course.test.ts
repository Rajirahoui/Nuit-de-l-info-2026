import { describe, expect, it } from "vitest";
import { cotes, gradeSuperieur, poids, regler, tirer, type Coureur } from "./course";

const commune2010: Coureur = { id: "a", impact: 1, annee: 2010 };
const legendaire2010: Coureur = { id: "b", impact: 4, annee: 2010 };
const legendaire2040: Coureur = { id: "c", impact: 4, annee: 2040 };
const mythique: Coureur = { id: "d", impact: 1, annee: 2025, mythique: true };

describe("poids", () => {
  it("un grade plus haut court plus vite", () => {
    expect(poids(legendaire2010)).toBeGreaterThan(poids(commune2010));
  });

  it("à grade égal, l'invention la plus récente court plus vite", () => {
    expect(poids(legendaire2040)).toBeGreaterThan(poids(legendaire2010));
  });

  it("une mythique bat une légendaire, quelle que soit son année", () => {
    expect(poids(mythique)).toBeGreaterThan(poids(legendaire2040));
  });

  it("le grade compte plus que l'année", () => {
    const rare2006: Coureur = { id: "e", impact: 2, annee: 2006 };
    const commune2046: Coureur = { id: "f", impact: 1, annee: 2046 };
    expect(poids(rare2006)).toBeGreaterThan(poids(commune2046));
  });
});

describe("cotes", () => {
  const course = [commune2010, legendaire2010, mythique];

  it("donne une probabilité par coureur, dont la somme vaut 1", () => {
    const c = cotes(course);
    expect(c.map((x) => x.id)).toEqual(["a", "b", "d"]);
    expect(c.reduce((s, x) => s + x.probabilite, 0)).toBeCloseTo(1);
  });

  it("proportionnelles aux poids", () => {
    const [a, b] = cotes(course);
    expect(b.probabilite / a.probabilite).toBeCloseTo(poids(legendaire2010) / poids(commune2010));
  });

  it("refuse une course à moins de 2 coureurs", () => {
    expect(() => cotes([commune2010])).toThrow("2 coureurs");
  });
});

describe("tirer", () => {
  const course = [commune2010, legendaire2010, mythique];

  it("même graine, même gagnant", () => {
    for (const graine of [1, 42, 2046]) {
      expect(tirer(course, graine)).toBe(tirer(course, graine));
    }
  });

  it("renvoie toujours un coureur de la course", () => {
    for (let graine = 0; graine < 100; graine++) {
      expect(["a", "b", "d"]).toContain(tirer(course, graine));
    }
  });

  it("chaque coureur gagne à peu près selon sa cote", () => {
    const victoires: Record<string, number> = { a: 0, b: 0, d: 0 };
    const n = 10_000;
    for (let graine = 0; graine < n; graine++) victoires[tirer(course, graine)]++;
    for (const { id, probabilite } of cotes(course)) {
      expect(victoires[id] / n).toBeCloseTo(probabilite, 1);
    }
  });
});

describe("gradeSuperieur", () => {
  it("monte d'un grade, et plafonne à Mythique", () => {
    expect((["Commune", "Rare", "Épique", "Légendaire", "Mythique"] as const).map(gradeSuperieur)).toEqual([
      "Rare",
      "Épique",
      "Légendaire",
      "Mythique",
      "Mythique",
    ]);
  });
});

describe("regler", () => {
  it("pari gagné : la carte misée est gardée et une carte du grade au-dessus est gagnée", () => {
    expect(regler({ carte: "Rare", pari: "b" }, "b")).toEqual({ gagne: true, gain: "Épique", perte: null });
  });

  it("pari perdu : la carte misée est perdue, rien n'est gagné", () => {
    expect(regler({ carte: "Rare", pari: "b" }, "a")).toEqual({ gagne: false, gain: null, perte: "Rare" });
  });

  it("une Mythique misée et gagnée rapporte une Mythique", () => {
    expect(regler({ carte: "Mythique", pari: "d" }, "d").gain).toBe("Mythique");
  });
});
