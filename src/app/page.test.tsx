import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PlanMusee } from "../components/musee3d/plan/types";
import Accueil from "./page";

// Le musée 3D a besoin du navigateur et du routeur Next : ici on vérifie ce que l'accueil rend autour.
vi.mock("../components/musee3d/Musee3D", () => ({
  Musee3D: ({ plan }: { plan: PlanMusee }) => {
    const elements = Object.values(plan.zones).flatMap((z) => [...z.cadres, ...z.objets]);
    return <div data-testid="musee3d" data-inventions={elements.filter((e) => e.type === "invention").length} data-produits={elements.filter((e) => e.type === "produit").map((e) => e.id).join(",")} data-defis={elements.filter((e) => e.type === "defi").map((e) => e.id).join(",")} />;
  },
}));

describe("page d'accueil", () => {
  it("ouvre sur le musée 3D, avant la visite sans 3D", () => {
    const html = renderToStaticMarkup(<Accueil />);
    expect(html).toContain('data-testid="musee3d"');
    expect(html.indexOf('data-testid="musee3d"')).toBeLessThan(html.indexOf("Visiter sans 3D"));
  });

  it("donne au musée les 30 inventions de l'appli, chacune dans la zone de sa salle", () => {
    expect(renderToStaticMarkup(<Accueil />)).toContain('data-inventions="30"');
  });

  it("met les 6 produits de la boutique dans la boutique 3D (#121)", () => {
    expect(renderToStaticMarkup(<Accueil />)).toContain('data-produits="300219,342976,sac,tente,ballon,gourde"');
  });

  it("met nos 5 défis dans la salle des défis du musée", () => {
    expect(renderToStaticMarkup(<Accueil />)).toContain('data-defis="greenskill,mcp,ux,tps,cameleon"');
  });

  it("garde l'ancre de la visite sans 3D, que le musée propose dans sa barre", () => {
    expect(renderToStaticMarkup(<Accueil />)).toMatch(/<h2 id="sans-3d"/);
  });

  it("affiche le titre du musée en titre principal", () => {
    const html = renderToStaticMarkup(<Accueil />);
    expect(html).toMatch(/<h1[^>]*>Musée des réussites de l(&#x27;|')Humanité<\/h1>/);
  });

  it("mène aux salles", () => {
    const html = renderToStaticMarkup(<Accueil />);
    expect(html).toMatch(/<a [^>]*href="\/salles"[^>]*>Entrer dans le musée<\/a>/);
  });

  it("présente aussi le casino et la boutique (#15)", () => {
    const html = renderToStaticMarkup(<Accueil />);
    expect(html).toContain('href="/casino"');
    expect(html).toContain('href="/boutique"');
  });
});
