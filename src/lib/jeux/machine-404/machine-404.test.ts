import { describe, expect, it } from "vitest";
import { ARRETS_MS, BANDE, LUMIERES, ROULEAUX, messageMachine, toursTermines } from "./machine-404";

describe("machine à sous de la 404", () => {
  it("affiche toujours 4 · 0 · 4", () => {
    expect(ROULEAUX.map((r) => r.chiffre).join("")).toBe("404");
  });

  it("arrête les colonnes une par une, de gauche à droite", () => {
    expect(ARRETS_MS).toHaveLength(3);
    expect([...ARRETS_MS].sort((a, b) => a - b)).toEqual([...ARRETS_MS]);
    expect(new Set(ARRETS_MS).size).toBe(3);
  });
});

describe("pièces de la machine", () => {
  it.each([
    ["rouleaux", ROULEAUX, 3],
    ["symboles de la bande", BANDE, 8],
    ["lumières", LUMIERES, 7],
  ])("les %s ont chacun leur identifiant (clé d'affichage stable)", (_cas, pieces, nombre) => {
    expect(pieces).toHaveLength(nombre);
    expect(new Set(pieces.map((piece) => piece.id)).size).toBe(nombre);
  });

  it("une lumière sur deux clignote en décalé", () => {
    expect(LUMIERES.map((lumiere) => lumiere.decalee)).toEqual([false, true, false, true, false, true, false]);
  });
});

describe("toursTermines", () => {
  it("le lancer qui tourne ne compte pas encore", () => {
    expect([toursTermines(1, true), toursTermines(1, false), toursTermines(3, true), toursTermines(3, false)]).toEqual([0, 1, 2, 3]);
  });
});

describe("messageMachine", () => {
  it("annonce que ça tourne tant que les rouleaux défilent", () => {
    expect(messageMachine(0, true)).toBe("Les jeux sont faits…");
    expect(messageMachine(3, true)).toBe("Les jeux sont faits…");
  });

  it("donne le résultat au premier arrêt", () => {
    expect(messageMachine(1, false)).toBe("Résultat : 4 · 0 · 4. Cette page n’existe pas.");
  });

  it("enchaîne les répliques du croupier à chaque relance, puis garde la dernière", () => {
    expect(messageMachine(2, false)).toBe("La maison gagne toujours.");
    expect(messageMachine(3, false)).toBe("Encore 404. La machine est têtue.");
    expect(messageMachine(6, false)).toBe("Vous avez perdu 0 coin. C’est déjà ça.");
    expect(messageMachine(50, false)).toBe("Vous avez perdu 0 coin. C’est déjà ça.");
  });
});
