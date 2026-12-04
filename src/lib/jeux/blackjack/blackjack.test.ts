import { describe, it, expect } from "vitest";
// Module pas encore écrit : ces tests doivent échouer (rouge) avant l'implémentation.
import { nouvellePartie, tirer, rester, melanger } from "./blackjack";
import type { Invention } from "@/lib/donnees/inventions";

// Cartes factices : seule l'année compte pour le blackjack.
const carte = (id: string, annee: number): Invention => ({
  id,
  titre: id,
  annee,
  salle: "sante",
  impact: 1,
  texte: "",
});

describe("Blackjack des dates : démarrage", () => {
  it("la première carte pose le départ : total 0, partie en cours", () => {
    const partie = nouvellePartie([carte("a", 1900), carte("b", 1950)]);
    expect(partie.cartes.map((c) => c.id)).toEqual(["a"]);
    expect(partie.total).toBe(0);
    expect(partie.etat).toBe("en-cours");
    expect(partie.pioche.map((c) => c.id)).toEqual(["b"]);
  });

  it("refuse une partie sans carte", () => {
    expect(() => nouvellePartie([])).toThrow();
  });
});

describe("Blackjack des dates : tirer", () => {
  it("ajoute l'écart d'années avec la carte précédente, en valeur absolue", () => {
    const partie = nouvellePartie([carte("a", 1900), carte("b", 1910), carte("c", 1895)]);
    const suite = tirer(partie);
    expect(suite.total).toBe(10);
    expect(suite.cartes.map((c) => c.id)).toEqual(["a", "b"]);

    const encore = tirer(suite);
    expect(encore.total).toBe(25); // 10 + |1895 - 1910|
  });

  it("un total exactement égal à 21 reste en jeu", () => {
    const partie = nouvellePartie([carte("a", 1900), carte("b", 1921)]);
    const suite = tirer(partie);
    expect(suite.total).toBe(21);
    expect(suite.etat).toBe("en-cours");
  });

  it("dépasser 21 fait perdre la partie", () => {
    const partie = nouvellePartie([carte("a", 1900), carte("b", 1922)]);
    const suite = tirer(partie);
    expect(suite.total).toBe(22);
    expect(suite.etat).toBe("perdu");
  });

  it("ne pioche jamais deux fois la même carte", () => {
    const partie = nouvellePartie([carte("a", 1900), carte("b", 1901), carte("c", 1902)]);
    const suite = tirer(tirer(partie));
    const ids = suite.cartes.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(suite.pioche).toEqual([]);
  });

  it("sans carte restante, la partie se termine au lieu de planter", () => {
    const partie = nouvellePartie([carte("a", 1900)]);
    const suite = tirer(partie);
    expect(suite.etat).toBe("termine");
    expect(suite.total).toBe(0);
  });

  it("une partie perdue ou terminée ne bouge plus", () => {
    const perdue = tirer(nouvellePartie([carte("a", 1900), carte("b", 1950)]));
    expect(perdue.etat).toBe("perdu");
    expect(tirer(perdue)).toEqual(perdue);
  });
});

describe("Blackjack des dates : rester", () => {
  it("arrête la partie avec le total courant", () => {
    const partie = tirer(nouvellePartie([carte("a", 1900), carte("b", 1910)]));
    const fin = rester(partie);
    expect(fin.etat).toBe("termine");
    expect(fin.total).toBe(10);
  });

  it("une partie perdue ou déjà terminée ne bouge plus", () => {
    const perdue = tirer(nouvellePartie([carte("a", 1900), carte("b", 1950)]));
    const terminee = rester(nouvellePartie([carte("a", 1900), carte("b", 1910)]));
    for (const partie of [perdue, terminee]) expect(rester(partie)).toBe(partie);
  });
});

describe("Blackjack des dates : mélange", () => {
  it("renvoie les mêmes cartes, dans un ordre reproductible avec un générateur donné", () => {
    const cartes = [carte("a", 1), carte("b", 2), carte("c", 3), carte("d", 4)];
    const hasard = () => 0.5;
    const m1 = melanger(cartes, hasard).map((c) => c.id);
    const m2 = melanger(cartes, hasard).map((c) => c.id);
    expect(m1).toEqual(m2);
    expect([...m1].sort()).toEqual(["a", "b", "c", "d"]);
  });

  it("ne modifie pas le tableau d'origine", () => {
    const cartes = [carte("a", 1), carte("b", 2)];
    melanger(cartes, () => 0);
    expect(cartes.map((c) => c.id)).toEqual(["a", "b"]);
  });
});
