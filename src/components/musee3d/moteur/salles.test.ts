import { describe, expect, it } from "vitest";
import type { ZonePlan } from "../plan/types";
import { APPROCHE, HALL, conseilsAudioguide, nomDeSalle, prochaineSalle, sallesVisibles, type Porte } from "./salles";

// Les portes du musée : une par salle, toutes sur l'atrium (positions de demarrer.js).
const portes = (ouvertes: Record<string, number> = {}): Porte[] => [
  { room: "defis", x: -10, z: -4, open: ouvertes.defis ?? 0 },
  { room: "boutique", x: 10, z: -4, open: ouvertes.boutique ?? 0, vitree: true },
  { room: "sante", x: 0, z: -14, open: ouvertes.sante ?? 0, vitree: true },
  { room: "espace", x: 0, z: 8, open: ouvertes.espace ?? 0 },
  { room: "jeu", x: -10, z: -12, open: ouvertes.jeu ?? 0 },
  { room: "comm", x: 10, z: -12, open: ouvertes.comm ?? 0 },
  { room: "climat", x: -10, z: 5, open: ouvertes.climat ?? 0, vitree: true },
];
// Comme demarrer.js : à l'ouest de x = -10, au nord de z = -14, etc. ; l'atrium sinon.
const salleDe = (x: number, z: number) => {
  if (x < -10) return z < -10.2 ? "jeu" : z > 2.2 ? "climat" : "defis";
  if (x > 10) return z < -10.2 ? "comm" : "boutique";
  if (z < -14) return "sante";
  return z > 8 ? "espace" : HALL;
};
const trie = (salles: Set<string>) => [...salles].sort((a, b) => a.localeCompare(b));

describe("salles visibles (#83, ?zones=1)", () => {
  it("dans l'atrium, portes fermées : l'atrium et les salles aux portes vitrées", () => {
    expect(trie(sallesVisibles(HALL, portes()))).toEqual(["boutique", "climat", "hall", "sante"]);
  });

  it("une porte qui s'ouvre montre sa salle", () => {
    expect(trie(sallesVisibles(HALL, portes({ jeu: 0.1 })))).toEqual(["boutique", "climat", "hall", "jeu", "sante"]);
  });

  it("dans une salle à la porte pleine et fermée : rien qu'elle", () => {
    expect(trie(sallesVisibles("espace", portes()))).toEqual(["espace"]);
    expect(trie(sallesVisibles("jeu", portes({ espace: 1 })))).toEqual(["jeu"]);
  });

  it("dans une salle à la porte ouverte ou vitrée : l'atrium, et à travers lui les salles qu'on voit depuis l'atrium", () => {
    expect(trie(sallesVisibles("defis", portes({ defis: 0.5 })))).toEqual(["boutique", "climat", "defis", "hall", "sante"]);
    expect(trie(sallesVisibles("sante", portes()))).toEqual(["boutique", "climat", "hall", "sante"]);
  });

  it("une salle sans porte connue (hors plan) ne voit qu'elle-même", () => {
    expect(trie(sallesVisibles("reserve", portes({ jeu: 1 })))).toEqual(["reserve"]);
  });
});

describe("prochaine salle à construire (#83, ?zones=1)", () => {
  const toutes = new Set(["defis", "boutique", "sante", "espace", "jeu", "comm", "climat"]);

  it("près d'une porte : sa salle ; au milieu de l'atrium, loin de toutes : aucune", () => {
    expect(prochaineSalle(toutes, portes(), salleDe, { x: 0, z: 6.5 })).toBe("espace");
    expect(prochaineSalle(toutes, portes(), salleDe, { x: 8, z: -4 })).toBe("boutique");
    expect(prochaineSalle(toutes, portes(), salleDe, { x: 0, z: -3 })).toBe("defis");
    expect(prochaineSalle(new Set(["jeu", "comm"]), portes(), salleDe, { x: 0, z: 2 })).toBeNull();
  });

  it("la porte la plus proche d'abord, et seulement parmi les salles qui restent", () => {
    expect(prochaineSalle(toutes, portes(), salleDe, { x: -6, z: -10 })).toBe("jeu");
    expect(prochaineSalle(new Set(["defis", "climat"]), portes(), salleDe, { x: -6, z: -10 })).toBe("defis");
  });

  it("au-delà de la distance d'approche, rien ; juste en deçà, la salle", () => {
    expect(prochaineSalle(toutes, portes(), salleDe, { x: 0, z: -14 + APPROCHE + 0.01 })).not.toBe("sante");
    expect(prochaineSalle(new Set(["sante"]), portes(), salleDe, { x: 0, z: -14 + APPROCHE - 0.01 })).toBe("sante");
    expect(prochaineSalle(new Set(["sante"]), portes(), salleDe, { x: 0, z: -14 + APPROCHE })).toBeNull();
  });

  it("la salle où l'on est passe avant tout, puis celle vers laquelle on glisse", () => {
    expect(prochaineSalle(toutes, portes(), salleDe, { x: 20, z: -20 }, { x: 0, z: 20 })).toBe("comm");
    expect(prochaineSalle(toutes, portes(), salleDe, { x: 8, z: -4 }, { x: -20, z: -20 })).toBe("jeu");
    expect(prochaineSalle(toutes, portes(), salleDe, { x: 0, z: 6.5 }, null)).toBe("espace");
  });

  it("plus rien à construire : aucune", () => {
    expect(prochaineSalle(new Set(), portes(), salleDe, { x: 0, z: 6.5 }, { x: 0, z: 20 })).toBeNull();
  });
});

describe("noms des salles (#127)", () => {
  const zones = { atrium: { nom: "Société", cadres: [], objets: [] }, sante: { nom: "Santé", cadres: [], objets: [] }, numerique: { nom: "", cadres: [], objets: [] }, boutique: { nom: "Sport", cadres: [], objets: [] }, jeu: { nom: "Salle de jeu", cadres: [], objets: [] } };

  it("prend le nom de la salle de l'appli que le plan range dans la salle du moteur", () => {
    expect(nomDeSalle("sante", zones, "Aile Santé")).toBe("Santé");
    expect(nomDeSalle(HALL, zones, "Atrium d’entrée")).toBe("Atrium · salle Société");
    expect(nomDeSalle("boutique", zones, "Boutique Decathlon")).toBe("Boutique · salle Sport");
  });

  it("garde un nom clair pour le casino et les défis, qui n'ont pas de salle dans l'appli", () => {
    expect(nomDeSalle("jeu", zones, "Salle de jeu")).toBe("Casino des inventions");
    expect(nomDeSalle("defis", {}, "Défis")).toBe("Salle des défis");
  });

  it("sans nom dans le plan, ou pour une salle inconnue, garde le nom de secours", () => {
    expect(nomDeSalle("comm", zones, "Communication")).toBe("Communication");
    expect(nomDeSalle("espace", zones, "Aile Espace")).toBe("Aile Espace");
    expect(nomDeSalle("constructor", zones, "Ailleurs")).toBe("Ailleurs");
  });
});

describe("audioguide (#127)", () => {
  const invention = (id: string, titre: string) => ({ type: "invention" as const, id, titre, annee: 2020, grade: "Rare" as const, image: null, credit: null });
  const sante: ZonePlan = {
    nom: "Santé",
    cadres: [invention("a", "A"), invention("b", "B"), invention("c", "C"), invention("d", "D"), invention("e", "E"), { type: "salle", id: "sante", nom: "Santé", accroche: "" }],
    objets: [invention("hors-mur", "Hors du mur")],
  };
  const conseils = conseilsAudioguide(
    {
      sante,
      atrium: { nom: "Société", cadres: [invention("p", "Paiement mobile"), { type: "salle", id: "societe", nom: "Société", accroche: "" }], objets: [] },
      jeu: { nom: "Salle de jeu", cadres: [], objets: [{ type: "jeu", id: "course", nom: "Course" }, { type: "jeu", id: "bluff", nom: "Bluff" }] },
      defis: { nom: "Salle des défis", cadres: [{ type: "defi", id: "ux", nom: "UX", objectif: "Podium" }], objets: [] },
    },
    (salle) => `[${salle}]`,
  );

  it("un conseil par salle, dans l'ordre du tour, avec la salle où aller", () => {
    expect(conseils.map(([, salle]) => salle)).toEqual(["jeu", "comm", "climat", "sante", "espace", "defis", "boutique", HALL]);
  });

  it("cite au plus quatre œuvres accrochées, sans le cartel ni ce qui reste hors du mur", () => {
    expect(conseils[3][0]).toBe("[sante], au nord, sous l’horloge : A, B, C et D.");
    expect(conseils[7][0]).toBe("[hall], ici même : Paiement mobile.");
    expect(conseils[5][0]).toBe("[defis], à l’ouest : UX.");
  });

  it("cite les jeux du casino, et seulement la direction d'une salle vide", () => {
    expect(conseils[0][0]).toBe("[jeu], au nord-ouest : Course et Bluff.");
    expect(conseils[1][0]).toBe("[comm], au nord-est.");
  });
});
