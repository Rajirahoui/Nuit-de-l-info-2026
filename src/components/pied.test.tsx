import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { listerDefis } from "../lib/donnees/defis";
import { Pied } from "./entete";

describe("pied de page", () => {
  it("mène à la page des défis (#79)", () => {
    expect(renderToStaticMarkup(<Pied />)).toContain('href="/defis"');
  });

  it("nomme la rubrique d'après le nombre de défis des données", () => {
    expect(renderToStaticMarkup(<Pied />)).toMatch(new RegExp(`<a[^>]*href="/defis"[^>]*>Nos ${listerDefis().length} défis</a>`));
  });
});
