import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// L'espace lit la collection du joueur (Supabase) : remplacé, on ne teste que la page.
vi.mock("./espace", () => ({ Espace: () => null }));

import Collection, { metadata } from "./page";

describe("page Ma collection", () => {
  it("a son titre d'onglet et un titre principal, l'espace chargé à part", () => {
    expect(metadata.title).toBe("Ma collection");
    const page = Collection() as ReactElement;
    expect(page.type).toBe("main");
    // Au style de la boutique (#134) : surtitre, grand titre, chapeau.
    const html = renderToStaticMarkup(page);
    expect(html).toContain('<h1 class="titre-page">Ma collection</h1>');
    expect(html).toContain('class="surtitre"');
    expect(html).toContain('class="chapeau"');
  });
});
