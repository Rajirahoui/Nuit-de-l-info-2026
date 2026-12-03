import { describe, expect, it } from "vitest";
import chaussettesJson from "./decathlon/chaussettes.json";
import {
  CHAUSSETTES,
  avisDe,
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
  it("liste les 2 produits du défi, repérés par leur numéro Decathlon", () => {
    expect(listerProduits().map((p) => p.supermodelId)).toEqual([CHAUSSETTES, VELO]);
  });

  it("trouve un produit par son numéro, et rien pour un numéro inconnu", () => {
    expect(trouverProduit(VELO)?.natureLabel).toBe("vélo gravel");
    expect(trouverProduit("000000")).toBeUndefined();
  });

  it("ne garde aucune balise HTML dans les textes", () => {
    for (const p of listerProduits()) {
      const textes = [p.description, p.designedFor, p.catchline, ...p.functionalities.map((f) => f.functionalityValue)];
      for (const t of textes) expect(t ?? "").not.toMatch(/<[a-z/]/i);
    }
  });
});

describe("gabaritDe", () => {
  it("classe les chaussettes en produit simple et le vélo en équipement technique", () => {
    expect(gabaritDe(trouverProduit(CHAUSSETTES)!)).toBe("simple");
    expect(gabaritDe(trouverProduit(VELO)!)).toBe("technique");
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
  });
});

describe("prixDe", () => {
  it("donne le prix le plus bas et le plus haut de tous les modèles", () => {
    expect(prixDe(trouverProduit(CHAUSSETTES)!)).toEqual({ min: 3, max: 3.99 });
    expect(prixDe(trouverProduit(VELO)!)).toEqual({ min: 1149.99, max: 1149.99 });
  });
});

describe("lotDe", () => {
  it("lit le nombre de paires du lot dans le libellé du modèle", () => {
    expect(lotDe(chaussettes.models[0])).toBe(3);
  });

  it("vaut 1 quand le libellé ne parle pas de lot", () => {
    expect(lotDe(trouverProduit(VELO)!.models[0])).toBe(1);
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

  it("ne donne rien pour un produit inconnu", () => {
    expect(avisDe("000000")).toEqual([]);
  });
});
