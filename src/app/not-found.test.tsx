import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PageIntrouvable from "./not-found";

describe("page 404", () => {
  const html = renderToStaticMarkup(<PageIntrouvable />);

  it("annonce « Rien ne va plus » en titre principal", () => {
    expect(html).toMatch(/<h1[^>]*>Rien ne va plus<\/h1>/);
  });

  it("propose un retour à la table, vers l'accueil", () => {
    expect(html).toMatch(/<a[^>]*href="\/"[^>]*>Retour à la table<\/a>/);
  });
});
