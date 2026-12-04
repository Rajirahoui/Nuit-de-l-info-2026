import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CHAUSSETTES, VELO, listerProduits, trouverProduit } from "../../lib/boutique/produits";
import { FicheSimple } from "./[id]/fiche-simple";
import { FicheTechnique } from "./[id]/fiche-technique";
import Boutique from "./page";

const chaussettes = trouverProduit(CHAUSSETTES)!;
const velo = trouverProduit(VELO)!;

describe("page boutique", () => {
  it("liste les 6 produits avec leur gabarit et un lien vers leur fiche", () => {
    const html = renderToStaticMarkup(<Boutique />);
    for (const id of [CHAUSSETTES, VELO, "sac", "tente", "ballon", "gourde"]) expect(html).toContain(`href="/boutique/${id}"`);
    expect(html.match(/href="\/boutique\/[^"]+"/g)).toHaveLength(6);
    expect(html).toContain("Produit simple");
    expect(html).toContain("Équipement technique");
  });

  it("donne le prix « à partir de » et la note de chaque produit", () => {
    const html = renderToStaticMarkup(<Boutique />);
    expect(html).toMatch(/<p[^>]*>À partir de 3,79\s€ · 4,8 \/ 5<\/p>/);
    expect(html).toMatch(/<p[^>]*>À partir de 1\s149,99\s€ · 4,5 \/ 5<\/p>/);
  });

  it("n'affiche pas de note pour une fiche d'exemple sans avis, seulement son prix (#121)", () => {
    const html = renderToStaticMarkup(<Boutique />);
    expect(html).not.toContain("0,0 / 5");
    expect(html).toMatch(/<p[^>]*>À partir de 34,99\s€<\/p>/);
  });

  it("crédite sur la carte la photo du musée d'une fiche d'exemple (#121)", () => {
    const html = renderToStaticMarkup(<Boutique />);
    expect(html).toContain("Photo : Hannah Duerr, CC BY-SA 4.0");
    expect(html).toContain("Photo : Hnhogan, CC BY-SA 3.0");
    expect(html.match(/Photo : /g)).toHaveLength(4);
  });

  it("montre la photo de chaque produit, décorative : le nom suit dans la carte", () => {
    const html = renderToStaticMarkup(<Boutique />);
    const photos = html.match(/<img [^>]*>/g) ?? [];
    // Une photo par produit qui en a une : la liste suit le catalogue, quel que soit le nombre de produits.
    expect(photos).toHaveLength(listerProduits().filter((p) => p.models.some((m) => m.image)).length);
    expect(photos.length).toBeGreaterThanOrEqual(2);
    for (const photo of photos) {
      expect(photo).toContain('alt=""');
      // Photo Decathlon du jeu de données, ou photo créditée du musée pour une fiche d'exemple (#121).
      expect(photo).toMatch(/src="(https:\/\/contents\.mediadecathlon\.com\/|\/musee3d\/img\/photos\/(sac|tente|ballon|gourde)\.jpg")/);
    }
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

  it("fiche simple : accorde « an » avec la durée de garantie", () => {
    expect(renderToStaticMarkup(<FicheSimple produit={chaussettes} />)).toContain("Garantie : 1 an.");
    expect(renderToStaticMarkup(<FicheSimple produit={{ ...chaussettes, guarantee: "2" }} />)).toContain("Garantie : 2 ans.");
  });

  it("fiche simple : composition et impact climat seulement quand la fiche Decathlon les donne", () => {
    const complet = renderToStaticMarkup(<FicheSimple produit={chaussettes} />);
    expect(complet).toContain("79.0% Coton");
    expect(complet).toMatch(/Impact climat : 1,453 kg CO₂e par lot/);

    const sansDetail = {
      ...chaussettes,
      climateImpactKgCO2e: null,
      models: chaussettes.models.map((m) => ({ ...m, composition: null })),
    };
    const reduit = renderToStaticMarkup(<FicheSimple produit={sansDetail} />);
    expect(reduit).not.toContain("Coton");
    expect(reduit).not.toContain("Impact climat");
  });

  it("fiche technique : caractéristiques, composants, géométrie, atelier", () => {
    const html = renderToStaticMarkup(<FicheTechnique produit={velo} />);
    expect(html).toContain('data-gabarit="technique"');
    for (const titre of ["Caractéristiques", "Composants", "Géométrie et taille", "Atelier"]) expect(html).toContain(titre);
    // Le guide des tailles est un seul tableau, dans les blocs niveau 2 (#97) : la géométrie y renvoie.
    expect(html).toMatch(/Guide des tailles Decathlon et taille conseillée/);
    expect(html).not.toMatch(/Lot de/);
  });

  it("fiche technique : garantie en une phrase, poids et nombre d'avis écrits à la française", () => {
    const html = renderToStaticMarkup(<FicheTechnique produit={{ ...velo, reviews: { notation: 4.46, count: 1370 } }} />);
    expect(html).toContain(
      "<p>Garantie : 2 ans. Garantie à vie pour le cadre, 5 ans pour la fourche carbone, 2 ans pour la peinture et composants.</p>",
    );
    expect(html).toContain("<dd>11,3 kg</dd>");
    expect(html).toMatch(/4,5 \/ 5 \(1\s370\)/);
    expect(html).toMatch(/<dt[^>]*>Prix<\/dt><dd[^>]*>1\s149,99\s€<\/dd>/);
  });

  it("fiche technique : les titres gardent la casse de Decathlon, c'est le style qui les met en minuscules", () => {
    const html = renderToStaticMarkup(<FicheTechnique produit={velo} />);
    expect(html).toContain('<summary class="cursor-pointer font-medium lowercase">TRANSMISSION SRAM APEX 1x12 VITESSES</summary>');
    expect(html).toContain('<summary class="cursor-pointer font-medium lowercase">PROTECTION DU CADRE</summary>');
    expect(html).toContain('<h3 class="font-medium lowercase">POSITION</h3>');
    expect(html.match(/<details/g)).toHaveLength(12);
  });

  it("fiche technique : ne renvoie au guide des tailles que si la fiche a son tableau (blocs du niveau 2)", () => {
    expect(renderToStaticMarkup(<FicheTechnique produit={velo} />)).toContain(`href="#niveau2-${VELO}-tailles"`);
    const sansNiveau2 = renderToStaticMarkup(<FicheTechnique produit={{ ...velo, supermodelId: "999999" }} />);
    expect(sansNiveau2).not.toContain("#niveau2-");
    expect(sansNiveau2).not.toContain("Guide des tailles Decathlon");
  });

  it("sans aucune taille au catalogue : pas de prix (ni « ∞ € »), le reste de la fiche s'affiche", () => {
    const sansTaille = (produit: typeof velo) => ({ ...produit, models: produit.models.map((m) => ({ ...m, skus: [] })) });
    const simple = renderToStaticMarkup(<FicheSimple produit={sansTaille(chaussettes)} />);
    expect(simple).not.toContain("∞");
    expect(simple).not.toContain("À partir de");
    expect(simple).toMatch(/4,8 \/ 5 sur 6\s927 avis/);
    expect(simple).toContain("Épuisé");

    const technique = renderToStaticMarkup(<FicheTechnique produit={sansTaille(velo)} />);
    expect(technique).not.toContain("∞");
    expect(technique).not.toMatch(/<dt[^>]*>Prix<\/dt>/);
    expect(technique).toContain("<dd>11,3 kg</dd>");
  });

  it("fiche simple : un article vendu seul n'est ni un « lot de 1 » ni compté « la paire »", () => {
    const seul = { ...chaussettes, models: [{ ...chaussettes.models[2], webLabel: "Chaussettes de sport hautes" }] };
    const html = renderToStaticMarkup(<FicheSimple produit={seul} />);
    expect(html).toContain("À l&#x27;unité, blanc ultra");
    expect(html).not.toMatch(/Lot de|la paire/);
    expect(html).toMatch(/<span class="text-sm">3,99\s€<\/span>/);
  });

  it("les deux fiches n'ont pas la même structure", () => {
    const titres = (html: string) => [...html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]);
    const simple = titres(renderToStaticMarkup(<FicheSimple produit={chaussettes} />));
    const technique = titres(renderToStaticMarkup(<FicheTechnique produit={velo} />));
    expect(simple).not.toEqual(technique);
  });
});
