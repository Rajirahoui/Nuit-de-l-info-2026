import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const base = vi.hoisted(() => ({ visite: null as unknown }));
vi.mock("../../../lib/supabase/serveur", () => ({ clientServeur: () => ({}) }));
vi.mock("../lire", () => ({ lireVisite: async () => base.visite }));

import PageVisite from "./page";

type Props = { params: Promise<{ id: string }> };
type Arbre = ReactElement<{ children: ReactElement<{ children: ReactElement<Props> }> }>;

// La page rend <main><Suspense><ContenuVisite/></Suspense></main> : on appelle directement le contenu (composant async).
function contenu(id: string): Promise<ReactElement> {
  const enfant = (PageVisite({ params: Promise.resolve({ id }) }) as Arbre).props.children.props.children;
  return (enfant.type as (p: Props) => Promise<ReactElement>)(enfant.props);
}

describe("page d'une visite guidée", () => {
  it("affiche le thème, la durée, le public et chaque étape dans l'ordre", async () => {
    base.visite = {
      theme: "Les inventions du sport",
      duree_minutes: 20,
      public_vise: "familles",
      inventions: [
        { id: "a", annee: 2010, grade: "Rare", titre: "Le vélo en libre-service", texte: "Un vélo partout." },
        { id: "b", annee: 2030, grade: "Légendaire", titre: "La chaussette éternelle", texte: "Elle ne s'use plus." },
      ],
    };
    const html = renderToStaticMarkup(await contenu("v1"));
    expect(html).toContain("Visite : Les inventions du sport");
    expect(html).toMatch(/20 minutes · pour familles · 2 étapes/);
    expect(html.indexOf("Le vélo en libre-service")).toBeLessThan(html.indexOf("La chaussette éternelle"));
    expect(html).toMatch(/Étape 2 · 2030 · Légendaire/);
    expect(html).toContain('href="/"');
  });

  it("répond 404 quand la visite n'existe pas", async () => {
    base.visite = null;
    await expect(contenu("inconnue")).rejects.toThrow();
  });
});
