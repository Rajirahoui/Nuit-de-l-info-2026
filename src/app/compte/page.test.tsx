import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// L'espace lit le compte du joueur (Supabase) : remplacé, on ne teste que la page et sa page d'erreur.
vi.mock("./espace", () => ({ Espace: () => null }));

import Erreur from "./error";
import Compte, { metadata } from "./page";

describe("page Mon compte", () => {
  it("a son titre d'onglet, l'espace chargé à part dans le contenu principal", () => {
    expect(metadata.title).toBe("Mon compte");
    const searchParams = Promise.resolve({});
    expect((Compte({ searchParams }) as ReactElement).type).toBe("main");
    expect(renderToStaticMarkup(<Compte searchParams={searchParams} />)).toContain("<main");
  });

  it("annonce une panne des comptes sans fermer le musée", () => {
    const html = renderToStaticMarkup(<Erreur />);
    expect(html).toContain('role="alert"');
    expect(html).toContain("indisponibles");
    expect(html).toContain("<h1");
  });
});
