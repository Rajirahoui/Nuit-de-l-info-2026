// GreenSkill #30 : les pages de jeu n'envoient au navigateur que les champs qu'elles affichent.
import { describe, expect, it } from "vitest";
import { chercher, trouverInvention } from "../donnees/inventions";
import { carteDeBlackjack, nouvellePartie, tirer } from "./blackjack/blackjack";
import { carteDeJackpot, jackpot } from "./jackpot/jackpot";

const crispr = trouverInvention("crispr-cas9")!;

describe("carteDeBlackjack", () => {
  it("garde id, titre et année, et retire le texte", () => {
    expect(carteDeBlackjack(crispr)).toEqual({ id: "crispr-cas9", titre: crispr.titre, annee: 2012 });
  });

  it("joue la même partie qu'avec les inventions complètes", () => {
    const completes = chercher({}).slice(0, 5);
    const allegees = completes.map(carteDeBlackjack);
    expect(tirer(tirer(nouvellePartie(allegees))).total).toBe(tirer(tirer(nouvellePartie(completes))).total);
  });
});

describe("carteDeJackpot", () => {
  it("garde de quoi calculer salle, décennie et grade, et retire le texte", () => {
    const carte = carteDeJackpot(crispr);
    expect(carte).toEqual({ id: "crispr-cas9", titre: crispr.titre, annee: 2012, salle: "sante", impact: 4 });
    expect("texte" in carte).toBe(false);
  });

  it("garde le drapeau mythique quand il existe", () => {
    expect(carteDeJackpot(trouverInvention("claude")!).mythique).toBe(true);
  });

  it("donne le même jackpot qu'avec les inventions complètes", () => {
    const musee = chercher({});
    const rouleaux = { salle: "sante" as const, epoque: 2010, theme: "Légendaire" as const };
    expect(jackpot(musee.map(carteDeJackpot), rouleaux).visite.map((i) => i.id)).toEqual(
      jackpot(musee, rouleaux).visite.map((i) => i.id),
    );
  });
});
