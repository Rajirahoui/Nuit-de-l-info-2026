import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import RootLayout from "./layout";

// next/font/google ne tourne que dans le build de Next : on le remplace par un faux
// qui renvoie seulement le nom de la variable CSS.
vi.mock("next/font/google", () => ({
  Fraunces: (options: { variable: string }) => ({ variable: options.variable }),
  Inter: (options: { variable: string }) => ({ variable: options.variable }),
}));

describe("mise en page commune", () => {
  it("la page est en français et porte les variables des polices de la maquette", () => {
    const html = renderToStaticMarkup(
      <RootLayout params={Promise.resolve({})}>
        <p>contenu</p>
      </RootLayout>,
    );
    expect(html).toContain('lang="fr"');
    expect(html).toContain("--font-fraunces");
    expect(html).toContain("--font-inter");
    expect(html).toContain("<p>contenu</p>");
  });
});
