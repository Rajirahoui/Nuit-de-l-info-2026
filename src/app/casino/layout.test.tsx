import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// next/font ne tourne que dans le build Next : on simule la police.
vi.mock("next/font/google", () => ({ Bungee: () => ({ variable: "police-bungee", className: "bungee" }) }));

import LayoutCasino from "./layout";

describe("habillage du casino (#96)", () => {
  it("pose le tapis casino et la police de la 404 autour de chaque jeu", () => {
    const html = renderToStaticMarkup(
      <LayoutCasino>
        <main>Course</main>
      </LayoutCasino>,
    );
    expect(html).toBe('<div class="police-bungee casino flex flex-1 flex-col"><main>Course</main></div>');
  });
});
