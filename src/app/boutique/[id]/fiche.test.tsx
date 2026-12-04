import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CHAUSSETTES, VELO } from "../../../lib/boutique/produits";
import { AchatCarte } from "./achat-carte";
import { AvisTries } from "./avis";
import { FicheAuNiveau } from "./contexte-niveau";
import { FicheSimple } from "./fiche-simple";
import { FicheTechnique } from "./fiche-technique";
import { TexteSelonNiveau } from "./niveau";
import FicheProduit, { generateMetadata, generateStaticParams } from "./page";

// Hors requête Next : pas de connection() réelle, et pas d'IA (le repli doit suffire).
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../../../lib/ia/claude", async (original) => ({
  ...(await original<typeof import("../../../lib/ia/claude")>()),
  connexionIA: () => ({ mode: "absente" }),
}));

const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe("fiche produit (page)", () => {
  it("prérend les 2 fiches", () => {
    expect(generateStaticParams()).toEqual(expect.arrayContaining([{ id: CHAUSSETTES }, { id: VELO }]));
  });

  it("titre la page avec le nom du produit, ou « Boutique » s'il est inconnu", async () => {
    expect((await generateMetadata(params(VELO))).title).toMatch(/ · Boutique$/);
    expect((await generateMetadata(params("inconnu"))).title).toBe("Boutique");
  });

  it("répond 404 pour un produit inconnu, sinon rend la fiche", async () => {
    await expect(FicheProduit(params("inconnu"))).rejects.toThrow();
    expect((await FicheProduit(params(VELO))).type).toBe("main");
  });

  it("caméléon : choisit le gabarit d'après le produit, et propose sa carte sport", async () => {
    // Les blocs de la fiche sont rangés dans <FicheAuNiveau> (#100), lui-même dans le moule du gabarit (#99).
    type Bloc = ReactElement<{ children?: ReactNode }>;
    const enfants = (bloc: Bloc) => Children.toArray(bloc.props.children).filter((e): e is Bloc => isValidElement(e));
    const trouver = (bloc: Bloc): Bloc | undefined =>
      bloc.type === FicheAuNiveau ? bloc : enfants(bloc).map(trouver).find((trouve) => trouve !== undefined);
    const blocs = async (id: string) => enfants(trouver(await FicheProduit(params(id)))!).map((bloc) => bloc.type);
    const chaussettes = await blocs(CHAUSSETTES);
    expect(chaussettes).toContain(FicheSimple);
    expect(chaussettes).not.toContain(FicheTechnique);
    expect(chaussettes).toContain(AchatCarte);

    const velo = await blocs(VELO);
    expect(velo).toContain(FicheTechnique);
    expect(velo).not.toContain(FicheSimple);
    expect(velo).toContain(AchatCarte);
  });

  it("propose de voir le produit dans le musée 3D (#78)", async () => {
    const [navigation] = (await FicheProduit(params(VELO))).props.children;
    expect(renderToStaticMarkup(navigation)).toMatch(/href="\/\?voir=342976"[^>]*>Voir dans le musée</);
  });
});

describe("avis triés", () => {
  it("affiche les avis avec leurs étoiles et dit que le tri est un repli sans IA", async () => {
    const html = renderToStaticMarkup((await AvisTries({ id: VELO }))!);
    expect(html).toMatch(/<h2[^>]*>Avis<\/h2>/);
    expect(html).toMatch(/IA indisponible/);
    expect(html).toMatch(/[★☆]{5}/);
    expect(html).toMatch(/\d sur 5/);
  });
});

describe("texte selon le niveau", () => {
  it("propose 2 niveaux en boutons, aucun choisi au départ", () => {
    const html = renderToStaticMarkup(<TexteSelonNiveau id={VELO} />);
    expect(html).toContain("Ce produit, à mon niveau");
    expect(html.match(/<button[^>]*type="button"[^>]*aria-pressed="false"/g)).toHaveLength(2);
    expect(html).toContain("Je débute");
    expect(html).toContain("Je pratique déjà");
  });
});

describe("données Decathlon fidèles (#97)", () => {
  it("fiche technique : un seul guide des tailles (celui du niveau 2) et un lien complet vers les pièces détachées", async () => {
    const { FicheTechnique } = await import("./fiche-technique");
    const { trouverProduit } = await import("../../../lib/boutique/produits");
    const html = renderToStaticMarkup(<FicheTechnique produit={trouverProduit(VELO)!} />);
    expect(html).not.toContain("XS : 154");
    expect(html).toContain(`href="#niveau2-${VELO}-tailles"`);
    expect(html).toContain('href="https://www.decathlon.fr/p-a/velo-gravel-sram-apex-1x12v-grvl-af-beige/_/N-0?mc=8766974"');
  });

  it("fiche simple : le lot noir à 3 € est marqué épuisé et ne sert pas de prix « à partir de »", async () => {
    const { FicheSimple } = await import("./fiche-simple");
    const { trouverProduit } = await import("../../../lib/boutique/produits");
    const html = renderToStaticMarkup(<FicheSimple produit={trouverProduit(CHAUSSETTES)!} />);
    expect(html).toMatch(/À partir de <strong[^>]*>3,79/);
    expect(html).toMatch(/Épuisé/);
  });
});

describe("un thème par gabarit (#99)", () => {
  type Noeud = { props?: { "data-moule"?: string; className?: string; children?: unknown } };
  function chercherMoule(noeud: unknown): Noeud["props"] | undefined {
    if (!noeud || typeof noeud !== "object") return undefined;
    if (Array.isArray(noeud)) return noeud.map(chercherMoule).find(Boolean);
    const props = (noeud as Noeud).props;
    if (props?.["data-moule"]) return props;
    return chercherMoule(props?.children);
  }

  it("habille les chaussettes en quotidien et le vélo en technique", async () => {
    const simple = chercherMoule(await FicheProduit(params(CHAUSSETTES)));
    const technique = chercherMoule(await FicheProduit(params(VELO)));
    expect(simple?.["data-moule"]).toBe("simple");
    expect(simple?.className).toContain("moule-quotidien");
    expect(technique?.["data-moule"]).toBe("technique");
    expect(technique?.className).toContain("moule-technique");
  });
});
