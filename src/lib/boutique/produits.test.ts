import { describe, expect, it } from "vitest";
import chaussettesJson from "./decathlon/chaussettes.json";
import {
  BALLON,
  CHAUSSETTES,
  GOURDE,
  SAC,
  TENTE,
  avisDe,
  creditPhotoDe,
  estFicheExemple,
  estEpuise,
  guideTaillesDe,
  lienDecathlon,
  produitInconnu,
  VELO,
  gabaritDe,
  listerProduits,
  lotDe,
  prixDe,
  taillesDe,
  trouverProduit,
  type ProduitDecathlon,
} from "./produits";

const chaussettes = chaussettesJson as ProduitDecathlon;

describe("listerProduits / trouverProduit", () => {
  it("liste les 2 produits du défi, puis les 4 fiches d'exemple, avec les identifiants de la boutique 3D", () => {
    expect(listerProduits().map((p) => p.supermodelId)).toEqual([CHAUSSETTES, VELO, SAC, TENTE, BALLON, GOURDE]);
    expect([SAC, TENTE, BALLON, GOURDE]).toEqual(["sac", "tente", "ballon", "gourde"]);
  });

  it("trouve un produit par son numéro, et rien pour un numéro inconnu", () => {
    expect(trouverProduit(VELO)?.natureLabel).toBe("vélo gravel");
    expect(trouverProduit("tente")?.webLabel).toBe("Tente de camping 2 places");
    expect(trouverProduit("000000")).toBeUndefined();
  });

  it("ne garde aucune balise HTML dans les textes", () => {
    for (const p of listerProduits()) {
      const textes = [p.description, p.designedFor, p.catchline, ...p.functionalities.map((f) => f.functionalityValue)];
      for (const t of textes) expect(t ?? "").not.toMatch(/<[a-z/]/i);
    }
  });
});

describe("estFicheExemple", () => {
  it("repère les 4 fiches rédigées par l'équipe, pas les 2 fiches du jeu de données Decathlon", () => {
    expect(listerProduits().filter(estFicheExemple).map((p) => p.supermodelId)).toEqual([SAC, TENTE, BALLON, GOURDE]);
  });

  it("ne les attribue pas à Decathlon : autre marque, aucun lien decathlon.fr, aucun impact climat inventé", () => {
    for (const p of listerProduits().filter(estFicheExemple)) {
      expect(p.brandLabel).toBe("Boutique du musée");
      expect(p.url).toBeUndefined();
      expect(p.climateImpactKgCO2e).toBeNull();
      expect(p.labTests).toBeUndefined();
      expect(p.reviews).toEqual({ notation: 0, count: 0 });
      for (const m of p.models) {
        expect(m.url ?? null).toBeNull();
        expect(m.sparePartsUrl ?? null).toBeNull();
        expect(m.image).toBe(`/musee3d/img/photos/${p.supermodelId}.jpg`);
      }
    }
  });
});

describe("creditPhotoDe", () => {
  it("donne l'auteur, la licence et la source Wikimedia Commons d'une photo du musée", () => {
    expect(creditPhotoDe(trouverProduit(SAC)!.models[0])).toEqual({
      title: "Trekking-Rucksack",
      author: "Hannah Duerr",
      license: "CC BY-SA 4.0",
      source: "https://commons.wikimedia.org/wiki/File:Trekking-Rucksack.jpg",
    });
    expect(creditPhotoDe(trouverProduit(TENTE)!.models[0])).toMatchObject({ author: "Hnhogan", license: "CC BY-SA 3.0" });
    expect(creditPhotoDe(trouverProduit(BALLON)!.models[0])).toMatchObject({ author: "Speedrunz", license: "CC BY 4.0" });
    expect(creditPhotoDe(trouverProduit(GOURDE)!.models[0])).toMatchObject({ author: "Amraepowell", license: "CC0" });
  });

  it("ne donne rien pour une photo Decathlon, ni pour une photo du musée sans crédit connu", () => {
    expect(creditPhotoDe(chaussettes.models[0])).toBeUndefined();
    expect(creditPhotoDe({ image: "/musee3d/img/photos/inconnue.jpg" })).toBeUndefined();
    expect(creditPhotoDe({ image: "/musee3d/img/photos/constructor.jpg" })).toBeUndefined();
  });
});

describe("gabaritDe", () => {
  it("classe les chaussettes en produit simple et le vélo en équipement technique", () => {
    expect(gabaritDe(trouverProduit(CHAUSSETTES)!)).toBe("simple");
    expect(gabaritDe(trouverProduit(VELO)!)).toBe("technique");
  });

  it("classe les 4 fiches d'exemple en produit simple", () => {
    for (const id of [SAC, TENTE, BALLON, GOURDE]) expect(gabaritDe(trouverProduit(id)!)).toBe("simple");
  });

  it("classe en technique un produit de matériel, même peu décrit", () => {
    expect(gabaritDe({ ...chaussettes, parentProductNatureLabel: "MATERIEL" })).toBe("technique");
  });

  it("classe en technique un produit décrit en détail (5 fonctionnalités ou plus)", () => {
    const detaille = Array.from({ length: 5 }, (_, i) => ({ functionalityTitle: `F${i}`, functionalityValue: "…" }));
    expect(gabaritDe({ ...chaussettes, functionalities: detaille })).toBe("technique");
  });
});

describe("taillesDe", () => {
  it("donne les tailles sans doublon, dans l'ordre du JSON", () => {
    expect(taillesDe(trouverProduit(CHAUSSETTES)!)).toEqual(["35/38", "39/42", "43/46"]);
    expect(taillesDe(trouverProduit(VELO)!)).toEqual(["XS", "S", "M", "L", "XL", "XXL"]);
    expect(taillesDe(trouverProduit(SAC)!)).toEqual(["S", "M", "L"]);
    expect(taillesDe(trouverProduit(TENTE)!)).toEqual(["2 places", "3 places", "4 places"]);
    expect(taillesDe(trouverProduit(BALLON)!)).toEqual(["3", "4", "5"]);
    expect(taillesDe(trouverProduit(GOURDE)!)).toEqual(["0,5 L", "1 L"]);
  });
});

describe("prixDe", () => {
  it("donne le prix le plus bas des tailles disponibles", () => {
    expect(prixDe(trouverProduit(VELO)!)).toBe(1149.99);
  });

  it("donne les prix du ticket de caisse de la boutique 3D pour les fiches d'exemple", () => {
    expect(prixDe(trouverProduit(SAC)!)).toBe(34.99);
    expect(prixDe(trouverProduit(TENTE)!)).toBe(49.99);
    expect(prixDe(trouverProduit(BALLON)!)).toBe(12.99);
    expect(prixDe(trouverProduit(GOURDE)!)).toBe(9.99);
  });

  it("ignore le lot noir à 3 € : toutes ses tailles sont épuisées", () => {
    expect(prixDe(trouverProduit(CHAUSSETTES)!)).toBe(3.79);
  });

  it("garde tous les prix si plus rien n'est disponible", () => {
    const toutEpuise = { ...chaussettes, models: [chaussettes.models[0]] };
    expect(prixDe(toutEpuise)).toBe(3);
  });

  it("ne donne aucun prix, plutôt qu'un prix infini, quand la fiche n'a aucune taille", () => {
    expect(prixDe({ ...chaussettes, models: chaussettes.models.map((m) => ({ ...m, skus: [] })) })).toBeNull();
    expect(prixDe({ ...chaussettes, models: [] })).toBeNull();
  });
});

describe("estEpuise", () => {
  it("dit qu'un modèle est épuisé quand aucune de ses tailles n'est disponible", () => {
    expect(chaussettes.models.map(estEpuise)).toEqual([true, false, false, false]);
  });
});

describe("lienDecathlon", () => {
  it("complète une adresse relative du JSON avec decathlon.fr", () => {
    expect(lienDecathlon("p-a/chaussettes-de-sport-hautes-rs-100/_/N-0?mc=962376")).toBe(
      "https://www.decathlon.fr/p-a/chaussettes-de-sport-hautes-rs-100/_/N-0?mc=962376",
    );
    expect(lienDecathlon("/p/x")).toBe("https://www.decathlon.fr/p/x");
  });

  it("laisse une adresse complète telle quelle, et ne donne rien sans adresse", () => {
    expect(lienDecathlon("https://cdn.decathlon-share.com/notice.pdf")).toBe("https://cdn.decathlon-share.com/notice.pdf");
    expect(lienDecathlon(null)).toBeUndefined();
    expect(lienDecathlon("")).toBeUndefined();
  });
});

describe("guideTaillesDe", () => {
  it("lit les tranches et le conseil du guide des tailles du JSON Decathlon", () => {
    const guide = guideTaillesDe(trouverProduit(VELO)!)!;
    expect(guide.lignes).toEqual([
      { taille: "XS", min: 154, max: 165 },
      { taille: "S", min: 165, max: 173 },
      { taille: "M", min: 173, max: 180 },
      { taille: "L", min: 180, max: 188 },
      { taille: "XL", min: 188, max: 200 },
    ]);
    expect(guide.conseil).toMatch(/entre 2 tailles, en prenant la plus petite/);
  });

  it("ne donne rien quand le JSON n'a pas de guide des tailles", () => {
    expect(guideTaillesDe(trouverProduit(CHAUSSETTES)!)).toBeUndefined();
  });

  const avecGuide = (texte: string): ProduitDecathlon => ({
    ...chaussettes,
    functionalities: [{ functionalityTitle: "CHOISIR LA TAILLE DE MON VELO", functionalityValue: texte }],
  });

  it("ne donne rien quand le bloc du guide n'a aucune tranche lisible", () => {
    expect(guideTaillesDe(avecGuide("Demandez conseil en magasin.\nXL : 10,98 Kg\nM - 80 mm"))).toBeUndefined();
  });

  it("lit les tranches malgré des lignes vides, des retraits et des espaces en moins", () => {
    const guide = guideTaillesDe(avecGuide("Le conseil.\n\n\n  XS:154-165cm\n\tS :165 -173 cm\n2XL : 200 - 210 cm et plus"))!;
    expect(guide.lignes).toEqual([
      { taille: "XS", min: 154, max: 165 },
      { taille: "S", min: 165, max: 173 },
      { taille: "2XL", min: 200, max: 210 },
    ]);
    expect(guide.conseil).toBe("Le conseil.");
  });
});

describe("produitInconnu", () => {
  it("repère une adresse de fiche qui ne correspond à aucun produit", () => {
    expect(produitInconnu("/boutique/999")).toBe(true);
    expect(produitInconnu("/boutique/999/")).toBe(true);
  });

  it("tient pour inconnue, sans erreur, une adresse au codage invalide", () => {
    expect(produitInconnu("/boutique/%E0%A4%A")).toBe(true);
    expect(produitInconnu("/boutique/%")).toBe(true);
  });

  it("reconnaît un vrai produit même écrit en codage pour cent", () => {
    expect(produitInconnu("/boutique/%33%30%30%32%31%39")).toBe(false);
  });

  it("laisse passer les vrais produits et les autres pages", () => {
    expect(produitInconnu(`/boutique/${VELO}`)).toBe(false);
    expect(produitInconnu(`/boutique/${CHAUSSETTES}/`)).toBe(false);
    expect(produitInconnu("/boutique/gourde")).toBe(false);
    expect(produitInconnu("/boutique/inconnu")).toBe(true);
    expect(produitInconnu("/boutique")).toBe(false);
    expect(produitInconnu("/salles/sport")).toBe(false);
  });
});

describe("lotDe", () => {
  it("lit le nombre de paires du lot dans le libellé du modèle", () => {
    expect(lotDe(chaussettes.models[0])).toBe(3);
  });

  it("vaut 1 quand le libellé ne parle pas de lot", () => {
    expect(lotDe(trouverProduit(VELO)!.models[0])).toBe(1);
  });

  it("ne vaut jamais 0 : un « lot de 0 » compte pour 1, le prix à la paire se divise par ce nombre", () => {
    expect(lotDe({ webLabel: "Chaussettes lot de 0" })).toBe(1);
    expect(lotDe({ webLabel: "Chaussettes LOT DE 12" })).toBe(12);
  });
});

describe("avisDe", () => {
  it("donne les avis d'exemple de chaque produit, notés de 1 à 5", () => {
    for (const id of [CHAUSSETTES, VELO]) {
      const avis = avisDe(id);
      expect(avis.length).toBeGreaterThanOrEqual(8);
      for (const a of avis) {
        expect(a.note).toBeGreaterThanOrEqual(1);
        expect(a.note).toBeLessThanOrEqual(5);
        expect(a.texte.length).toBeGreaterThan(0);
      }
    }
  });

  it("ne donne rien pour un produit inconnu, ni pour les fiches d'exemple (pas d'avis inventés)", () => {
    expect(avisDe("000000")).toEqual([]);
    for (const id of [SAC, TENTE, BALLON, GOURDE]) expect(avisDe(id)).toEqual([]);
  });
});
