import { describe, expect, it } from "vitest";
import { cotes, coureursDe, poids, tirer, verifierCourse, type Coureur } from "./course";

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

describe("verifierCourse", () => {
  const honnete = ["crispr-cas9", "accord-de-paris", "fusee-reutilisable", "arbitrage-video"];

  it("accepte 4 inventions de 4 salles différentes, sans Mythique", () => {
    expect(() => verifierCourse(coureursDe(honnete))).not.toThrow();
  });

  it.each([
    ["à 2 coureurs", ["fusion-reseau", "velo-libre-service"], "4 coureurs"],
    ["à 5 coureurs", [...honnete, "paiement-mobile"], "4 coureurs"],
    ["avec une Mythique", ["cgi", ...honnete.slice(0, 3)], "Mythique"],
    ["avec deux inventions de la même salle", ["pancreas-artificiel", ...honnete.slice(0, 3)], "salles différentes"],
  ])("refuse une course %s", (_cas, ids, message) => {
    expect(() => verifierCourse(coureursDe(ids))).toThrow(message);
  });
});

describe("coureursDe", () => {
  it("relit les coureurs dans le musée, dans l'ordre demandé", () => {
    const coureurs = coureursDe(["dart", "crispr-cas9"]);
    expect(coureurs.map((c) => [c.id, c.salle, c.annee])).toEqual([
      ["dart", "espace", 2022],
      ["crispr-cas9", "sante", 2012],
    ]);
  });

  it.each([
    ["une invention inconnue", ["dart", "invention-pirate"], "inconnue"],
    ["un coureur en double", ["dart", "dart"], "double"],
  ])("refuse %s", (_cas, ids, message) => {
    expect(() => coureursDe(ids)).toThrow(message);
  });
});
