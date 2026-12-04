import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// La base est remplacée par un faux client Supabase : on suit la requête que la page lui envoie.
const supabase = vi.hoisted(() => {
  const maybeSingle = vi.fn();
  const eq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  return { maybeSingle, eq, select, from, clientServeur: vi.fn(() => ({ from })) };
});
vi.mock("../../../lib/supabase/serveur", () => ({ clientServeur: supabase.clientServeur }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import PageVisite from "./page";

const ID = "6f1c3a52-0000-4000-8000-000000000000";

type Props = { params: Promise<{ id: string }> };
type Arbre = ReactElement<{ children: ReactElement<{ children: ReactElement<Props> }> }>;

// La page rend <main><Suspense><ContenuVisite/></Suspense></main> : on appelle directement le contenu (composant async).
function contenu(id: string): Promise<ReactElement> {
  const enfant = (PageVisite({ params: Promise.resolve({ id }) }) as Arbre).props.children.props.children;
  return (enfant.type as (p: Props) => Promise<ReactElement>)(enfant.props);
}

const enBase = (ligne: Record<string, unknown> | null) => supabase.maybeSingle.mockResolvedValueOnce({ data: ligne, error: null });

beforeEach(() => {
  for (const faux of Object.values(supabase)) faux.mockClear();
  // Aucune réponse en attente d'un test précédent, et un client qui s'ouvre normalement.
  supabase.maybeSingle.mockReset();
  supabase.clientServeur.mockImplementation(() => ({ from: supabase.from }));
});

describe("page d'une visite guidée", () => {
  it("affiche le thème, la durée, le public et chaque étape dans l'ordre", async () => {
    enBase({ theme: "Les inventions du sport", duree_minutes: 20, public_vise: "familles", invention_ids: ["velo-libre-service", "jeux-zero-carbone"] });
    const html = renderToStaticMarkup(await contenu(ID));
    expect(html).toContain("Visite : Les inventions du sport");
    expect(html).toMatch(/20 minutes · pour familles · 2 étapes/);
    expect(html.indexOf("Le vélo en libre-service")).toBeLessThan(html.indexOf("Les Jeux zéro carbone"));
    expect(html).toMatch(/Étape 2 · 2036 · Rare/);
    expect(html).toContain('href="/"');
  });

  it("mène à la fiche de chaque étape et à son cadre dans le musée 3D, en commençant par la première (#122)", async () => {
    enBase({ theme: "Climat", duree_minutes: 10, public_vise: "collégiens", invention_ids: ["accord-de-paris", "capture-co2"] });
    const html = renderToStaticMarkup(await contenu(ID));
    expect([...html.matchAll(/href="([^"]+)"/g)].map(([, lien]) => lien)).toEqual([
      "/?voir=accord-de-paris",
      "/inventions/accord-de-paris",
      "/?voir=accord-de-paris",
      "/inventions/capture-co2",
      "/?voir=capture-co2",
      "/",
    ]);
  });

  it("une visite sans étape n'a pas de bouton pour commencer", async () => {
    enBase({ theme: "Climat", duree_minutes: 10, public_vise: "collégiens", invention_ids: [] });
    expect(renderToStaticMarkup(await contenu(ID))).not.toContain("?voir=");
  });

  it("demande à la base la visite de cet id, et seulement les colonnes affichées", async () => {
    enBase({ theme: "Climat", duree_minutes: 10, public_vise: "collégiens", invention_ids: ["accord-de-paris"] });
    await contenu(ID);
    expect(supabase.from).toHaveBeenCalledWith("visites");
    expect(supabase.select).toHaveBeenCalledWith("theme, duree_minutes, public_vise, invention_ids");
    expect(supabase.eq).toHaveBeenCalledWith("id", ID);
    expect(supabase.maybeSingle).toHaveBeenCalledTimes(1);
  });

  it("écrit « 1 étape » au singulier", async () => {
    enBase({ theme: "Climat", duree_minutes: 10, public_vise: "collégiens", invention_ids: ["accord-de-paris"] });
    expect(renderToStaticMarkup(await contenu(ID))).toMatch(/10 minutes · pour collégiens · 1 étape</);
  });

  it("répond 404 quand la visite n'existe pas", async () => {
    enBase(null);
    await expect(contenu(ID)).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("répond 404 sans ouvrir la base quand l'adresse n'est pas un identifiant de visite", async () => {
    await expect(contenu("pas-un-uuid")).rejects.toThrow("NEXT_NOT_FOUND");
    expect(supabase.clientServeur).not.toHaveBeenCalled();
  });

  it("répond 404, et non une erreur, quand la base n'est pas configurée (clés absentes)", async () => {
    supabase.clientServeur.mockImplementation(() => {
      throw new Error("supabaseUrl is required.");
    });
    await expect(contenu(ID)).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
