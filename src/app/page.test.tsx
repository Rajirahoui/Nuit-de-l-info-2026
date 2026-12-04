import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Accueil from "./page";

// Le musée 3D a besoin du navigateur et du routeur Next : ici on vérifie ce que l'accueil rend autour.
vi.mock("../components/musee3d/Musee3D", () => ({ Musee3D: () => <div data-testid="musee3d" /> }));

describe("page d'accueil", () => {
  it("ouvre sur le musée 3D, avant la visite sans 3D", () => {
    const html = renderToStaticMarkup(<Accueil />);
    expect(html).toContain('data-testid="musee3d"');
    expect(html.indexOf('data-testid="musee3d"')).toBeLessThan(html.indexOf("Visiter sans 3D"));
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
