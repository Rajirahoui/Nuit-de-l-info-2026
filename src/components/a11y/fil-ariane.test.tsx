import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FilAriane } from "./fil-ariane";

describe("FilAriane", () => {
  it("est un repère de navigation nommé, avec un lien par page au-dessus et la page en cours en clair", () => {
    const html = renderToStaticMarkup(<FilAriane etapes={[{ href: "/boutique", libelle: "Boutique" }]} ici="chaussettes" />);
    expect(html).toBe(
      '<nav aria-label="Fil d&#x27;Ariane" class="text-sm"><a class="underline" href="/boutique">Boutique</a> / <span aria-current="page">chaussettes</span></nav>',
    );
  });

  it("sépare plusieurs pages par une barre oblique, dans l'ordre donné", () => {
    const html = renderToStaticMarkup(
      <FilAriane
        etapes={[
          { href: "/salles", libelle: "Salles" },
          { href: "/salles/sante", libelle: "Santé" },
        ]}
      />,
    );
    expect(html).toContain('<a class="underline" href="/salles">Salles</a> / <a class="underline" href="/salles/sante">Santé</a></nav>');
    expect(html).not.toContain("aria-current");
  });
});
