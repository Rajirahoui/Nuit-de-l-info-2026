import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

// Un produit ajouté sans modèle (donc sans photo) : la liste l'affiche quand même, en texte seul.
vi.mock("../../lib/boutique/produits", async (importOriginal) => {
  const vrai = await importOriginal<typeof import("../../lib/boutique/produits")>();
  return { ...vrai, listerProduits: () => [{ ...vrai.trouverProduit(vrai.VELO)!, models: [] }] };
});

import Boutique from "./page";

it("une fiche sans photo reste une carte cliquable, sans image cassée", () => {
  const html = renderToStaticMarkup(<Boutique />);
  expect(html).not.toContain("<img");
  expect(html).toContain('href="/boutique/342976"');
  expect(html).toContain("Équipement technique");
});
