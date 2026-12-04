import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BALLON, CHAUSSETTES, GOURDE, SAC, TENTE, trouverProduit, VELO } from "../../../lib/boutique/produits";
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
  it("prérend les 6 fiches : les 2 du défi Decathlon, puis les 4 d'exemple", () => {
    expect(generateStaticParams()).toEqual([CHAUSSETTES, VELO, SAC, TENTE, BALLON, GOURDE].map((id) => ({ id })));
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

describe("fiches d'exemple (#121)", () => {
  type Noeud = { props?: { role?: string; children?: unknown } };
  function chercherNote(noeud: unknown): Noeud["props"] | undefined {
    if (!noeud || typeof noeud !== "object") return undefined;
    if (Array.isArray(noeud)) return noeud.map(chercherNote).find(Boolean);
    const props = (noeud as Noeud).props;
    if (props?.role === "note") return props;
    return chercherNote(props?.children);
  }

  it("dit au visiteur qu'une fiche d'exemple est rédigée par l'équipe, et rien de tel sur une fiche Decathlon", async () => {
    for (const id of [SAC, TENTE, BALLON, GOURDE]) {
      const note = chercherNote(await FicheProduit(params(id)));
      expect(renderToStaticMarkup(<>{note?.children as ReactNode}</>).replaceAll("&#x27;", "'")).toContain(
        "Fiche d'exemple rédigée par l'équipe pour la démo : seuls les chaussettes et le vélo viennent du jeu de données Decathlon du défi.",
      );
    }
    expect(chercherNote(await FicheProduit(params(CHAUSSETTES)))).toBeUndefined();
    expect(chercherNote(await FicheProduit(params(VELO)))).toBeUndefined();
  });

  it("fiche simple d'un sac : un modèle, pas de lot ni de prix à la paire, pas de note sans avis", () => {
    const html = renderToStaticMarkup(<FicheSimple produit={trouverProduit(SAC)!} />);
    expect(html).toMatch(/Boutique du musée · sac à dos/);
    expect(html).toMatch(/À partir de <strong[^>]*>34,99/);
    expect(html).toContain("Pas encore d’avis");
    expect(html).not.toMatch(/\/ 5|sur 0 avis/);
    expect(html).toContain("Choisir son modèle");
    expect(html).not.toMatch(/Choisir son lot|la paire|Lot de|Impact climat|DECATHLON/);
    expect(html).toContain("2 ans.");
  });

  it("affiche la photo locale du musée avec son crédit : auteur, licence et lien vers la source", () => {
    const html = renderToStaticMarkup(<FicheSimple produit={trouverProduit(SAC)!} />);
    expect(html).toContain('src="/musee3d/img/photos/sac.jpg"');
    expect(html).toMatch(/<figcaption[^>]*>Photo : Hannah Duerr, CC BY-SA 4.0,/);
    expect(html).toContain('href="https://commons.wikimedia.org/wiki/File:Trekking-Rucksack.jpg"');
    expect(renderToStaticMarkup(<FicheSimple produit={trouverProduit(CHAUSSETTES)!} />)).not.toContain("<figcaption");
  });

  it("donne un prix « dès » quand il dépend de la taille (tente 2, 3 ou 4 places)", () => {
    const html = renderToStaticMarkup(<FicheSimple produit={trouverProduit(TENTE)!} />);
    expect(html).toMatch(/Dès 49,99/);
    expect(html).toMatch(/49,99\s€ · En stock dans 1 magasin\./);
  });

  it("n'affiche aucun bloc d'avis, sans erreur, pour une fiche sans avis", async () => {
    expect(await AvisTries({ id: GOURDE })).toBeNull();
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
