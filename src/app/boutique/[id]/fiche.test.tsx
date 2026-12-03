import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CHAUSSETTES, VELO } from "../../../lib/boutique/produits";
import { AvisTries } from "./avis";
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
