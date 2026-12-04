import { describe, expect, it } from "vitest";
import { lotsDe, photoDe, taillesEnVente } from "./disponibilite";
import { CHAUSSETTES, trouverProduit, VELO } from "./produits";

const velo = trouverProduit(VELO)!;
const chaussettes = trouverProduit(CHAUSSETTES)!;
const textes = (modele: Parameters<typeof taillesEnVente>[0]) =>
  Object.fromEntries(taillesEnVente(modele).map((t) => [t.taille, t.texte]));

describe("taillesEnVente", () => {
  it("donne pour chaque taille du vélo le nombre de magasins et le délai Decathlon", () => {
    expect(textes(velo.models[0])).toEqual({
      XS: "En stock dans 2 magasins, livraison sous 48 h.",
      S: "En stock dans 1 magasin, livraison sous 11 jours.",
      M: "En stock dans 6 magasins, livraison sous 48 h.",
      L: "En stock dans 18 magasins, livraison sous 11 jours.",
      XL: "En stock dans 6 magasins, livraison sous 48 h.",
      XXL: "En ligne seulement, livraison sous 48 h.",
    });
  });

  it("distingue une taille épuisée partout d'une taille qui reste en magasin", () => {
    expect(textes(chaussettes.models[0])["39/42"]).toBe("Épuisé.");
    expect(textes(chaussettes.models[1])["43/46"]).toBe("Épuisé en ligne, reste dans 1 magasin.");
  });

  it("n'annonce pas de délai quand Decathlon n'en donne pas", () => {
    expect(textes(chaussettes.models[1])["35/38"]).toBe("En stock dans 3 magasins.");
  });
});

describe("lotsDe", () => {
  it("donne les 4 lots de chaussettes, le noir à 3 € étant le seul épuisé", () => {
    const lots = lotsDe(chaussettes);
    expect(lots).toHaveLength(4);
    expect(lots.filter((l) => l.epuise)).toMatchObject([{ nom: "Lot de 3, noir", prix: 3 }]);
  });

  it("donne le nombre de paires et le prix à la paire de chaque lot", () => {
    expect(lotsDe(chaussettes)[2]).toMatchObject({ nom: "Lot de 3, blanc ultra", paires: 3, prix: 3.99, prixParPaire: 3.99 / 3 });
  });

  it("nomme « à l'unité » un article vendu seul, sans « lot de 1 »", () => {
    const [seul] = lotsDe({ ...chaussettes, models: [{ ...chaussettes.models[2], webLabel: "Chaussettes de sport hautes" }] });
    expect(seul).toMatchObject({ nom: "À l'unité, blanc ultra", paires: 1, prix: 3.99, prixParPaire: 3.99 });
  });

  it("marque épuisé un modèle sans aucune taille, avec un prix à 0 plutôt qu'infini", () => {
    const [vide] = lotsDe({ ...chaussettes, models: [{ ...chaussettes.models[2], skus: [] }] });
    expect(vide).toMatchObject({ epuise: true, prix: 0, prixParPaire: 0, tailles: [] });
  });
});

it("photoDe demande une image réduite au serveur de Decathlon", () => {
  expect(photoDe(velo.models[0])).toMatch(/^https:\/\/contents\.mediadecathlon\.com\/.+\?f=640x0&format=auto$/);
});
