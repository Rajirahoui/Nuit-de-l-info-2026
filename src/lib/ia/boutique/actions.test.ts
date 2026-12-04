import { describe, expect, it } from "vitest";
import { CHAUSSETTES, VELO, trouverProduit } from "../../boutique/produits";
import { avisTries, texteSelonNiveau } from "./actions";
import { ficheDe } from "./boutique";

describe("ficheDe", () => {
  it("assemble la fiche à réécrire à partir des textes Decathlon du produit", () => {
    const fiche = ficheDe(trouverProduit(VELO)!);
    expect(fiche.nom).toMatch(/Vélo gravel/);
    expect(fiche.texte).toMatch(/gravel/i);
    expect(fiche.texte).toMatch(/SRAM APEX/);
  });
});

describe("texteSelonNiveau", () => {
  it("renvoie un texte différent selon le niveau (repli sans IA hors requête)", async () => {
    const debutant = await texteSelonNiveau(VELO, "debutant");
    const confirme = await texteSelonNiveau(VELO, "confirme");
    expect(debutant.source).toBe("repli");
    expect(debutant.texte).not.toBe(confirme.texte);
    expect(debutant.texte.length).toBeLessThan(confirme.texte.length);
  });

  it("marche aussi pour un produit simple", async () => {
    expect((await texteSelonNiveau(CHAUSSETTES, "debutant")).texte.length).toBeGreaterThan(0);
  });

  it("refuse un produit inconnu ou un niveau inconnu", async () => {
    await expect(texteSelonNiveau("000000", "debutant")).rejects.toThrow("produit");
    // @ts-expect-error : un client peut envoyer n'importe quoi
    await expect(texteSelonNiveau(VELO, "expert")).rejects.toThrow("niveau");
  });
});

describe("avisTries", () => {
  it("trie tous les avis du produit et les résume (repli sans IA hors requête)", async () => {
    const resultat = await avisTries(VELO);
    expect(resultat.source).toBe("repli");
    expect(resultat.avis).toHaveLength(8);
    expect(resultat.avis[0].texte.length).toBeGreaterThanOrEqual(resultat.avis[7].texte.length);
    expect(resultat.resume).toMatch(/sur 8 avis/);
  });

  it("refuse un produit inconnu", async () => {
    await expect(avisTries("000000")).rejects.toThrow("produit");
  });
});
