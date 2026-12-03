import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

// L'espace lit la collection du joueur (Supabase) : remplacé, on ne teste que la page.
vi.mock("./espace", () => ({ Espace: () => null }));

import Collection, { metadata } from "./page";

describe("page Ma collection", () => {
  it("a son titre d'onglet et un titre principal, l'espace chargé à part", () => {
    expect(metadata.title).toBe("Ma collection");
    const page = Collection() as ReactElement<{ children: ReactElement<{ children: string }>[] }>;
    expect(page.type).toBe("main");
    expect(page.props.children[0].props.children).toBe("Ma collection");
  });
});
