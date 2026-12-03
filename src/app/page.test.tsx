import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Accueil from "./page";

describe("page d'accueil", () => {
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
