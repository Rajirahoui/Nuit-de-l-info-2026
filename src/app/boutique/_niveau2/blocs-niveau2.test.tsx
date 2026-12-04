import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CHAUSSETTES, VELO } from "../../../lib/boutique/niveau2";
import { BlocsNiveau2 } from "./blocs-niveau2";

const html = (id: string) => renderToStaticMarkup(<BlocsNiveau2 supermodelId={id} />);

describe("BlocsNiveau2", () => {
  it("affiche les 5 blocs du niveau 2, chacun dans une section titrée", () => {
    const rendu = html(VELO);
    for (const titre of ["Trouver sa taille", "Accessoires utiles", "Seconde vie", "Sur le terrain", "En 2046"]) {
      expect(rendu).toMatch(new RegExp(`<h2[^>]*>${titre}</h2>`));
    }
    expect(rendu.match(/<section[^>]*aria-labelledby="[^"]+"/g)).toHaveLength(5);
  });

  it("range les blocs selon le gabarit : l'usage d'abord au quotidien, les mesures et le terrain d'abord pour le vélo (#99)", () => {
    const titres = (rendu: string) => [...rendu.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]);
    expect(titres(html(CHAUSSETTES))).toEqual(["En situation", "Trouver sa taille", "Accessoires utiles", "Seconde vie", "En 2046"]);
    expect(titres(html(VELO))).toEqual(["Trouver sa taille", "Sur le terrain", "Accessoires utiles", "Seconde vie", "En 2046"]);
  });

  it("propose le choix route / gravier / boue pour le vélo, gravier au départ, conseils annoncés (#99)", () => {
    const rendu = html(VELO);
    expect(rendu).toMatch(/<legend[^>]*>Votre terrain<\/legend>/);
    expect(rendu.match(/type="radio"/g)).toHaveLength(3);
    const coche = [...rendu.matchAll(/<input[^>]*type="radio"[^>]*>/g)].map((m) => m[0]).filter((i) => /checked/.test(i));
    expect(coche).toHaveLength(1);
    expect(coche[0]).toContain('value="gravier"');
    expect(rendu).toMatch(/<dl aria-live="polite"/);
    expect(rendu).toContain("tubeless");
    expect(html(CHAUSSETTES)).not.toContain("Votre terrain");
  });

  it("donne un tableau des tailles lisible par les lecteurs d'écran, avec les chiffres et le conseil de Decathlon", () => {
    const rendu = html(VELO);
    expect(rendu).toMatch(/<caption[^>]*>Guide des tailles<\/caption>/);
    expect(rendu).toMatch(/<th[^>]*scope="col"/);
    expect(rendu).toMatch(/<th[^>]*scope="row"[^>]*>M<\/th><td[^>]*>173 à 180<\/td>/);
    expect(rendu).toMatch(/plus petite/);
    expect(rendu).toMatch(/XXL est en vente/);
    expect(rendu).not.toMatch(/indicati/i);
    expect(rendu.match(/<table/g)).toHaveLength(1);
  });

  it("propose un chercheur de taille utilisable au clavier, avec une réponse annoncée", () => {
    const rendu = html(CHAUSSETTES);
    expect(rendu).toMatch(/<label[^>]*for="([^"]+)"[^>]*>Votre pointure/);
    expect(rendu).toMatch(/<input[^>]*type="number"/);
    expect(rendu).toMatch(/<button[^>]*type="submit"/);
    expect(rendu).toMatch(/role="status"/);
  });

  it("donne les liens vers les pièces détachées, l'invention et la salle du musée", () => {
    const rendu = html(VELO);
    expect(rendu).toContain('href="https://www.decathlon.fr/p-a/velo-gravel-sram-apex-1x12v-grvl-af-beige/_/N-0?mc=8766974"');
    expect(rendu).toContain('href="/inventions/velo-libre-service"');
    expect(rendu).toContain('href="/salles/societe"');
    expect(rendu).toContain("Le vélo en libre-service");
  });

  it("fiche d'exemple : ni tableau des tailles ni lien decathlon.fr, mais situation, accessoires et seconde vie (#121)", () => {
    const titres = (rendu: string) => [...rendu.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]);
    expect(titres(html("sac"))).toEqual(["En situation", "Accessoires utiles", "Seconde vie"]);
    expect(titres(html("ballon"))).toEqual(["En situation", "Accessoires utiles", "Seconde vie", "En 2046"]);
    expect(html("tente")).not.toMatch(/<table|decathlon\.fr|Pointure/);
    expect(html("ballon")).toContain('href="/inventions/arbitrage-video"');
  });

  it("n'affiche rien pour un produit sans niveau 2", () => {
    expect(html("000000")).toBe("");
  });
});
