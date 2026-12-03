import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { Pied } from "./entete";

describe("pied de page", () => {
  it("mène à la page des défis (#79)", () => {
    expect(renderToStaticMarkup(<Pied />)).toContain('href="/defis"');
  });
});
