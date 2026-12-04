import { describe, expect, it } from "vitest";
import { CASES, couleurDe, gagne, gainDe, verifierPari } from "./roulette";

describe("couleurDe", () => {
  it("suit le cylindre de la salle de jeu : 18 rouges (impairs), 18 noirs (pairs), le 0 vert", () => {
    const couleurs = Array.from({ length: CASES }, (_, n) => couleurDe(n));
    expect(couleurs.filter((c) => c === "rouge")).toHaveLength(18);
    expect(couleurs.filter((c) => c === "noir")).toHaveLength(18);
    expect([couleurDe(0), couleurDe(1), couleurDe(2), couleurDe(36)]).toEqual(["vert", "rouge", "noir", "noir"]);
  });
});

describe("gagne", () => {
  it("une couleur gagne sur ses cases, jamais sur le 0", () => {
    expect(gagne({ carte: "x", couleur: "rouge" }, 1)).toBe(true);
    expect(gagne({ carte: "x", couleur: "rouge" }, 2)).toBe(false);
    expect(gagne({ carte: "x", couleur: "noir" }, 0)).toBe(false);
  });
  it("un numéro gagne seulement sur sa case, 0 compris", () => {
    expect(gagne({ carte: "x", numero: 0 }, 0)).toBe(true);
    expect(gagne({ carte: "x", numero: 17 }, 18)).toBe(false);
  });
});

describe("gainDe", () => {
  it("couleur : la carte misée est échangée contre une carte du grade au-dessus", () => {
    expect(gainDe({ carte: "x", couleur: "noir" }, "Rare")).toEqual({ grade: "Épique", nombre: 1, garde: false });
  });
  it("numéro : on garde sa carte et on gagne 5 cartes du grade au-dessus", () => {
    expect(gainDe({ carte: "x", numero: 7 }, "Commune")).toEqual({ grade: "Rare", nombre: 5, garde: true });
  });
  it("plafond Légendaire : la Légendaire reste, et la roulette ne donne jamais de Mythique", () => {
    expect(gainDe({ carte: "x", couleur: "rouge" }, "Légendaire")).toEqual({ grade: "Légendaire", nombre: 1, garde: true });
    expect(gainDe({ carte: "x", numero: 3 }, "Légendaire")).toEqual({ grade: "Légendaire", nombre: 5, garde: true });
  });
});

describe("verifierPari", () => {
  it("accepte une couleur ou un numéro de 0 à 36", () => {
    expect(() => verifierPari({ carte: "x", couleur: "rouge" })).not.toThrow();
    expect(() => verifierPari({ carte: "x", numero: 36 })).not.toThrow();
  });
  it.each([
    ["vert", { carte: "x", couleur: "vert" }],
    ["numéro trop grand", { carte: "x", numero: 37 }],
    ["numéro décimal", { carte: "x", numero: 1.5 }],
    ["sans carte", { carte: "", couleur: "noir" }],
    ["couleur et numéro", { carte: "x", couleur: "noir", numero: 2 }],
    ["rien", null],
  ])("refuse un pari invalide : %s", (_, pari) => {
    expect(() => verifierPari(pari)).toThrow("pari_invalide");
  });
});
