import { describe, expect, it } from "vitest";
import { CHAUSSETTES, conseilsTerrain, niveau2De, ordreDesBlocs, tailleConseillee, terrainsDe, VELO, volet2046De } from "./niveau2";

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

  it("reprend le guide des tailles du vélo dans le JSON Decathlon, avec son conseil", () => {
    const guide = niveau2De(VELO)!.guideTailles;
    expect(guide.indicatif).toBe(false);
    expect(guide.lignes.map((l) => `${l.taille} ${l.min}-${l.max}`)).toEqual([
      "XS 154-165",
      "S 165-173",
      "M 173-180",
      "L 180-188",
      "XL 188-200",
    ]);
    expect(guide.conseil).toMatch(/plus petite/);
    expect(guide.remarque).toMatch(/XXL/);
  });

  it("ne propose pas un accessoire déjà livré avec le vélo, et suit les conseils du JSON", () => {
    const noms = niveau2De(VELO)!.accessoires.map((a) => a.nom);
    expect(noms.join(" ")).not.toMatch(/clairage/i);
    expect(noms).toContain("Pédales automatiques");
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

  it("donne la taille de vélo selon la taille du cycliste, d'après le guide Decathlon", () => {
    expect(tailleConseillee(VELO, 155)).toBe("XS");
    expect(tailleConseillee(VELO, 175)).toBe("M");
    expect(tailleConseillee(VELO, 185)).toBe("L");
    expect(tailleConseillee(VELO, 200)).toBe("XL");
    expect(tailleConseillee(VELO, 140)).toBeUndefined();
    expect(tailleConseillee(VELO, 205)).toBeUndefined();
  });

  it("entre deux tailles, conseille la plus petite, comme Decathlon", () => {
    expect(tailleConseillee(VELO, 165)).toBe("XS");
    expect(tailleConseillee(VELO, 173)).toBe("S");
    expect(tailleConseillee(VELO, 180)).toBe("M");
    expect(tailleConseillee(VELO, 188)).toBe("L");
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

describe("conseilsTerrain (#99)", () => {
  it("propose route, gravier et boue pour le vélo, et rien pour les chaussettes", () => {
    expect(terrainsDe(VELO).map((t) => t.id)).toEqual(["route", "gravier", "boue"]);
    expect(terrainsDe(CHAUSSETTES)).toEqual([]);
  });

  it("donne des pressions dans la plage du pneu indiquée par Decathlon (2,5 à 3,5 bar)", () => {
    expect(conseilsTerrain(VELO, "route")!.pression).toMatch(/3,5 bar/);
    expect(conseilsTerrain(VELO, "boue")!.pression).toMatch(/2,5 bar/);
    expect(conseilsTerrain(VELO, "gravier")!.pression).toMatch(/3 bar/);
  });

  it("change vraiment les conseils d'un terrain à l'autre (pneus et accessoires)", () => {
    const [route, gravier, boue] = (["route", "gravier", "boue"] as const).map((t) => conseilsTerrain(VELO, t)!);
    expect(new Set([route.pneus, gravier.pneus, boue.pneus]).size).toBe(3);
    expect(new Set([route.accessoires, gravier.accessoires, boue.accessoires]).size).toBe(3);
    expect(gravier.pneus).toMatch(/tubeless/i);
    expect(boue.accessoires).toMatch(/garde-boue/i);
    expect(boue.apres).toMatch(/haute pression/i);
  });

  it("ne répond rien pour un terrain ou un produit inconnu", () => {
    expect(conseilsTerrain(VELO, "neige" as never)).toBeUndefined();
    expect(conseilsTerrain(CHAUSSETTES, "route")).toBeUndefined();
  });
});

describe("ordreDesBlocs (#99)", () => {
  it("donne un ordre propre à chaque gabarit : l'usage d'abord au quotidien, la technique d'abord pour l'équipement", () => {
    expect(ordreDesBlocs("simple")).toEqual(["situation", "tailles", "accessoires", "secondeVie", "en2046"]);
    expect(ordreDesBlocs("technique")).toEqual(["tailles", "terrain", "accessoires", "secondeVie", "en2046"]);
  });
});
