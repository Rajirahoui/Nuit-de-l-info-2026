import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Hors requête Next : pas de connection() réelle. Le tri (IA ou repli) est remplacé pour choisir ce qu'il renvoie.
vi.mock("next/server", () => ({ connection: async () => {} }));
const avisTries = vi.hoisted(() => vi.fn());
vi.mock("../../../lib/ia/boutique/actions", () => ({ avisTries }));

import { AvisTries } from "./avis";

const rendre = async () => {
  const section = await AvisTries({ id: "342976" });
  return section ? renderToStaticMarkup(section) : "";
};

// Un tri par niveau (#100) : la même réponse pour les deux, c'est l'affichage qu'on regarde ici (débutant par défaut).
beforeEach(() => avisTries.mockReset());

describe("avis triés (affichage)", () => {
  it("n'affiche pas la section quand le produit n'a aucun avis, après avoir demandé le tri des deux niveaux", async () => {
    avisTries.mockResolvedValue({ avis: [], resume: "Pas encore d'avis.", source: "repli" });
    expect(await rendre()).toBe("");
    expect(avisTries.mock.calls).toEqual([
      ["342976", "debutant"],
      ["342976", "confirme"],
    ]);
  });

  it("dit que le tri vient de l'IA, montre le résumé puis les avis dans l'ordre reçu", async () => {
    avisTries.mockResolvedValue({
      avis: [
        { note: 2, texte: "Le dérailleur s'est déréglé après 300 km." },
        { note: 5, texte: "Très beau vélo." },
      ],
      resume: "Solide, mais un réglage à prévoir.",
      source: "ia",
    });
    const html = await rendre();
    expect(html).toContain("Triés par l’IA, du plus utile au moins utile pour ton niveau.");
    expect(html).not.toContain("IA indisponible");
    expect(html).toContain("Solide, mais un réglage à prévoir.");
    expect(html.indexOf("Le dérailleur")).toBeLessThan(html.indexOf("Très beau vélo."));
  });

  it("donne la note en étoiles pour les yeux et en chiffres pour les lecteurs d'écran", async () => {
    avisTries.mockResolvedValue({ avis: [{ note: 2, texte: "Moyen." }], resume: "Un avis.", source: "repli" });
    const html = await rendre();
    expect(html).toContain('<span aria-hidden="true">★★☆☆☆</span>');
    expect(html).toContain('<span class="sr-only">2 sur 5</span>');
    expect(html).toContain("IA indisponible");
  });

  it("montre toujours cinq étoiles, même pour une note hors de 0 à 5 ou à virgule", async () => {
    avisTries.mockResolvedValue({
      avis: [
        { note: 7, texte: "Note trop haute." },
        { note: -2, texte: "Note négative." },
        { note: 3.6, texte: "Note à virgule." },
      ],
      resume: "Trois avis.",
      source: "repli",
    });
    const etoiles = [...(await rendre()).matchAll(/<span aria-hidden="true">([★☆]*)<\/span>/g)].map((m) => m[1]);
    expect(etoiles).toEqual(["★★★★★", "☆☆☆☆☆", "★★★★☆"]);
  });
});
