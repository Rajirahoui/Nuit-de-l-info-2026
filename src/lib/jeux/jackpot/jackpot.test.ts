import { describe, it, expect } from "vitest";
// Module pas encore écrit : ces tests doivent échouer (rouge) avant l'implémentation.
import { decennie, tirerRouleaux, jackpot } from "./jackpot";
import type { Invention } from "@/lib/donnees/inventions";

const invention = (id: string, annee: number, salle: Invention["salle"], impact: Invention["impact"]): Invention => ({
  id,
  titre: id,
  annee,
  salle,
  impact,
  texte: "",
});

const musee: Invention[] = [
  invention("a", 2012, "sante", 4), // Légendaire, décennie 2010
  invention("b", 2019, "sante", 4), // Légendaire, décennie 2010
  invention("c", 2015, "climat", 4), // Légendaire, décennie 2010
  invention("d", 2025, "sante", 4), // Légendaire, décennie 2020
  invention("e", 2013, "sante", 1), // Commune, décennie 2010
];

describe("Jackpot de parcours : rouleaux", () => {
  it("la décennie d'une année, arrondie à la dizaine inférieure", () => {
    expect(decennie(2007)).toBe(2000);
    expect(decennie(2019)).toBe(2010);
    expect(decennie(2045)).toBe(2040);
  });

  it("tire un rouleau de salle, d'époque et de thème (grade) avec un générateur donné", () => {
    const premier = tirerRouleaux(() => 0);
    expect(premier.salle).toBe("sante");
    expect(premier.epoque).toBe(2000);
    expect(premier.theme).toBe("Commune");
  });

  it("ne tire que des valeurs connues des rouleaux", () => {
    const tirages = [0, 0.3, 0.6, 0.99].map((h) => tirerRouleaux(() => h));
    for (const t of tirages) {
      expect(["sante", "climat", "espace", "numerique", "sport", "societe"]).toContain(t.salle);
      expect([2000, 2010, 2020, 2030, 2040]).toContain(t.epoque);
      expect(["Commune", "Rare", "Épique", "Légendaire"]).toContain(t.theme);
    }
  });
});

describe("Jackpot de parcours : visite", () => {
  it("une combinaison qui touche des inventions ouvre une visite réelle, dans l'ordre des années", () => {
    const resultat = jackpot(musee, { salle: "sante", epoque: 2010, theme: "Légendaire" });
    expect(resultat.gagnant).toBe(true);
    expect(resultat.visite.map((i) => i.id)).toEqual(["a", "b"]);
  });

  it("chaque invention de la visite respecte les trois rouleaux", () => {
    const resultat = jackpot(musee, { salle: "sante", epoque: 2010, theme: "Légendaire" });
    for (const i of resultat.visite) {
      expect(i.salle).toBe("sante");
      expect(decennie(i.annee)).toBe(2010);
      expect(i.impact).toBe(4);
    }
  });

  it("une combinaison sans invention ne gagne pas et ne renvoie aucune visite", () => {
    const resultat = jackpot(musee, { salle: "espace", epoque: 2040, theme: "Rare" });
    expect(resultat.gagnant).toBe(false);
    expect(resultat.visite).toEqual([]);
  });
});
