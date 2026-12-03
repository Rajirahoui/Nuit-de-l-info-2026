import { describe, expect, it } from "vitest";
import { CHAUSSETTES, niveau2De, tailleConseillee, VELO, volet2046De } from "./niveau2";

describe("niveau2De", () => {
  it("connaît les 2 produits du défi par leur numéro Decathlon", () => {
    expect(niveau2De(CHAUSSETTES)?.nom).toBe("Chaussettes de sport hautes RS 100");
    expect(niveau2De(VELO)?.nom).toBe("Vélo gravel GRVL AF, SRAM Apex 1x12v");
    expect(niveau2De("000000")).toBeUndefined();
  });

  it("reprend les vraies informations Decathlon pour la seconde vie", () => {
    const velo = niveau2De(VELO)!;
    expect(velo.secondeVie.garantie).toContain("Garantie à vie pour le cadre");
    expect(velo.secondeVie.piecesDetachees).toBe(
      "https://www.decathlon.fr/p-a/velo-gravel-sram-apex-1x12v-grvl-af-beige/_/N-0?mc=8766974",
    );
    expect(niveau2De(CHAUSSETTES)!.secondeVie.entretien).toContain("programme délicat");
  });

  it("met chaque produit en situation, avec ses limites d'usage", () => {
    for (const id of [CHAUSSETTES, VELO]) expect(niveau2De(id)!.miseEnSituation.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(niveau2De(VELO)!.miseEnSituation)).toContain("110 kg");
  });

  it("propose au moins 3 accessoires, chacun avec sa raison", () => {
    for (const id of [CHAUSSETTES, VELO]) {
      const accessoires = niveau2De(id)!.accessoires;
      expect(accessoires.length).toBeGreaterThanOrEqual(3);
      for (const a of accessoires) expect(a.pourquoi.length).toBeGreaterThan(10);
    }
  });

  it("dit quand un guide des tailles est indicatif (absent des données Decathlon)", () => {
    expect(niveau2De(CHAUSSETTES)!.guideTailles.indicatif).toBe(false);
    expect(niveau2De(VELO)!.guideTailles.indicatif).toBe(true);
  });

  it("n'utilise pas de Markdown (textes affichés tels quels, lus par les lecteurs d'écran)", () => {
    expect(JSON.stringify([niveau2De(CHAUSSETTES), niveau2De(VELO)]).replace(/https:[^"]+/g, "")).not.toMatch(/[*#`]/);
  });
});

describe("tailleConseillee", () => {
  it("donne la taille de chaussettes selon la pointure", () => {
    expect(tailleConseillee(CHAUSSETTES, 35)).toBe("35/38");
    expect(tailleConseillee(CHAUSSETTES, 40)).toBe("39/42");
    expect(tailleConseillee(CHAUSSETTES, 46)).toBe("43/46");
    expect(tailleConseillee(CHAUSSETTES, 30)).toBeUndefined();
  });

  it("donne la taille de vélo selon la taille du cycliste en centimètres", () => {
    expect(tailleConseillee(VELO, 155)).toBe("XS");
    expect(tailleConseillee(VELO, 175)).toBe("M");
    expect(tailleConseillee(VELO, 177)).toBe("L");
    expect(tailleConseillee(VELO, 200)).toBe("XXL");
    expect(tailleConseillee(VELO, 140)).toBeUndefined();
  });

  it("ne répond rien pour un produit inconnu ou une mesure absurde", () => {
    expect(tailleConseillee("000000", 40)).toBeUndefined();
    expect(tailleConseillee(VELO, Number.NaN)).toBeUndefined();
  });
});

describe("volet2046De", () => {
  it("relie le vélo au vélo en libre-service, dans la salle Société", () => {
    const volet = volet2046De(VELO)!;
    expect(volet.invention).toEqual({ id: "velo-libre-service", titre: "Le vélo en libre-service", annee: 2007, lien: "/inventions/velo-libre-service" });
    expect(volet.salle).toEqual({ nom: "Société", lien: "/salles/societe" });
    expect(volet.texte.length).toBeGreaterThan(40);
  });

  it("relie les chaussettes aux Jeux zéro carbone, dans la salle Sport", () => {
    const volet = volet2046De(CHAUSSETTES)!;
    expect(volet.invention.titre).toBe("Les Jeux zéro carbone");
    expect(volet.salle.lien).toBe("/salles/sport");
  });

  it("ne renvoie rien pour un produit inconnu", () => {
    expect(volet2046De("000000")).toBeUndefined();
  });
});
