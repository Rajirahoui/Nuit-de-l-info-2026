import { describe, expect, it } from "vitest";
import { ancreNiveau2, CHAUSSETTES, conseilsTerrain, guideDuVelo, niveau2De, ordreDesBlocs, piecesDetacheesDe, tailleConseillee, terrainsDe, VELO, volet2046De } from "./niveau2";
import { BALLON, DECATHLON, GOURDE, SAC, TENTE, trouverProduit } from "./produits";

describe("niveau2De", () => {
  it("connaît les 2 produits du défi par leur numéro Decathlon", () => {
    expect(niveau2De(CHAUSSETTES)?.guideTailles.mesure).toBe("Votre pointure");
    expect(niveau2De(VELO)?.guideTailles.mesure).toBe("Votre taille en cm");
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

  it("prend le lien des pièces détachées dans la fiche Decathlon du produit, pas dans une adresse recopiée", () => {
    for (const id of [CHAUSSETTES, VELO]) {
      const fiche = trouverProduit(id)!;
      expect(niveau2De(id)!.secondeVie.piecesDetachees).toBe(DECATHLON + fiche.models[0].sparePartsUrl);
    }
    expect(niveau2De(CHAUSSETTES)!.secondeVie.piecesDetachees).toBe(
      "https://www.decathlon.fr/p-a/chaussettes-de-sport-hautes-rs-100/_/N-0?mc=962376",
    );
  });

  it("renvoie vers l'accueil de Decathlon quand la fiche manque ou ne donne pas de lien", () => {
    const velo = trouverProduit(VELO)!;
    expect(piecesDetacheesDe(undefined)).toBe("https://www.decathlon.fr/");
    expect(piecesDetacheesDe({ ...velo, models: [] })).toBe("https://www.decathlon.fr/");
    expect(piecesDetacheesDe({ ...velo, models: [{ ...velo.models[0], sparePartsUrl: null }] })).toBe("https://www.decathlon.fr/");
  });

  it("nomme l'ancre d'un bloc d'après le produit, pour que la fiche y renvoie", () => {
    expect(ancreNiveau2(VELO, "tailles")).toBe("niveau2-342976-tailles");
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

describe("fiches d'exemple (#121)", () => {
  const EXEMPLES = [SAC, TENTE, BALLON, GOURDE];

  it("met en situation et donne les accessoires de la maquette, chacun avec sa raison", () => {
    for (const id of EXEMPLES) {
      const n2 = niveau2De(id)!;
      expect(n2.miseEnSituation.length).toBeGreaterThanOrEqual(2);
      expect(n2.accessoires.length).toBeGreaterThanOrEqual(2);
      for (const a of n2.accessoires) expect(a.pourquoi.length).toBeGreaterThan(10);
    }
    expect(niveau2De(SAC)!.accessoires.map((a) => a.nom)).toEqual(["Gourde 1 L", "Bâtons de marche"]);
    expect(niveau2De(TENTE)!.secondeVie.finDeVie).toMatch(/Arceaux remplaçables à l'unité/);
  });

  it("n'invente ni guide des tailles chiffré ni lien vers les pièces détachées Decathlon", () => {
    for (const id of EXEMPLES) {
      expect(niveau2De(id)!.guideTailles.lignes).toEqual([]);
      expect(niveau2De(id)!.secondeVie.piecesDetachees).toBeUndefined();
      expect(tailleConseillee(id, 40)).toBeUndefined();
    }
    expect(JSON.stringify(EXEMPLES.map(niveau2De))).not.toMatch(/[*#`]|decathlon/i);
  });

  it("relie le ballon à l'arbitrage vidéo et la gourde aux Jeux zéro carbone, dans la salle Sport", () => {
    expect(volet2046De(BALLON)).toMatchObject({ invention: { id: "arbitrage-video" }, salle: { lien: "/salles/sport" } });
    expect(volet2046De(GOURDE)).toMatchObject({ invention: { id: "jeux-zero-carbone" }, salle: { lien: "/salles/sport" } });
  });

  it("ne relie le sac et la tente à aucune invention : pas de correspondance évidente en salle Sport", () => {
    expect(volet2046De(SAC)).toBeUndefined();
    expect(volet2046De(TENTE)).toBeUndefined();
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

  it("donne la taille du dessus pour une demi-pointure entre deux tailles de chaussettes", () => {
    expect(tailleConseillee(CHAUSSETTES, 38.5)).toBe("39/42");
    expect(tailleConseillee(CHAUSSETTES, 42.5)).toBe("43/46");
    expect(tailleConseillee(CHAUSSETTES, 46.5)).toBeUndefined();
  });
});

describe("guideDuVelo", () => {
  const velo = trouverProduit(VELO)!;

  it("signale chaque taille en vente que le guide Decathlon ne couvre pas", () => {
    expect(guideDuVelo(velo).remarque).toMatch(/^La taille XXL est en vente/);
  });

  it("ne fait aucune remarque quand toutes les tailles en vente ont un repère", () => {
    const sansXxl = { ...velo, models: velo.models.map((m) => ({ ...m, skus: m.skus.filter((s) => s.size !== "XXL") })) };
    const guide = guideDuVelo(sansXxl);
    expect(guide.lignes).toHaveLength(5);
    expect(guide.conseil).toMatch(/plus petite/);
    expect(guide.remarque).toBeUndefined();
  });

  it("donne un guide vide, en centimètres, quand la fiche manque ou n'a pas de guide des tailles", () => {
    const vide = { mesure: "Votre taille en cm", unite: "cm", lignes: [] };
    expect(guideDuVelo(undefined)).toEqual(vide);
    expect(guideDuVelo({ ...velo, functionalities: [] })).toEqual(vide);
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
