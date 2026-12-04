import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CHAUSSETTES, VELO, trouverProduit } from "../../lib/boutique/produits";
import { FicheSimple } from "./[id]/fiche-simple";
import { FicheTechnique } from "./[id]/fiche-technique";
import Boutique from "./page";

const chaussettes = trouverProduit(CHAUSSETTES)!;
const velo = trouverProduit(VELO)!;

describe("page boutique", () => {
  it("liste les 2 produits avec leur gabarit et un lien vers leur fiche", () => {
    const html = renderToStaticMarkup(<Boutique />);
    expect(html).toContain(`href="/boutique/${CHAUSSETTES}"`);
    expect(html).toContain(`href="/boutique/${VELO}"`);
    expect(html).toContain("Produit simple");
    expect(html).toContain("Équipement technique");
  });
});

describe("fiche caméléon", () => {
  it("fiche simple : lots avec prix à la paire, résistance, entretien", () => {
    const html = renderToStaticMarkup(<FicheSimple produit={chaussettes} />);
    expect(html).toContain('data-gabarit="simple"');
    expect(html).toMatch(/Lot de 3/);
    expect(html).toMatch(/la paire/);
    expect(html).toMatch(/Ça tient \?/);
    expect(html).toMatch(/Entretien/);
    expect(html).not.toMatch(/Géométrie|Composants|Atelier/);
  });

  it("fiche technique : caractéristiques, composants, géométrie, atelier", () => {
    const html = renderToStaticMarkup(<FicheTechnique produit={velo} />);
    expect(html).toContain('data-gabarit="technique"');
    for (const titre of ["Caractéristiques", "Composants", "Géométrie et taille", "Atelier"]) expect(html).toContain(titre);
    // Le guide des tailles est un seul tableau, dans les blocs niveau 2 (#97) : la géométrie y renvoie.
    expect(html).toMatch(/Guide des tailles Decathlon et taille conseillée/);
    expect(html).not.toMatch(/Lot de/);
  });

  it("les deux fiches n'ont pas la même structure", () => {
    const titres = (html: string) => [...html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]);
    const simple = titres(renderToStaticMarkup(<FicheSimple produit={chaussettes} />));
    const technique = titres(renderToStaticMarkup(<FicheTechnique produit={velo} />));
    expect(simple).not.toEqual(technique);
  });
});
