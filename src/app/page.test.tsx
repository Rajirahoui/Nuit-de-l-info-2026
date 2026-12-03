import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Accueil from "./page";

describe("page d'accueil", () => {
  it("affiche le titre du musée en titre principal", () => {
    const html = renderToStaticMarkup(<Accueil />);
    expect(html).toMatch(/<h1[^>]*>Musée des réussites de l(&#x27;|')Humanité<\/h1>/);
  });
});
