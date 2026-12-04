import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// next/font ne tourne que dans le build Next : on simule la police.
vi.mock("next/font/google", () => ({ Bungee: () => ({ variable: "police-bungee", className: "bungee" }) }));

import LayoutCasino from "./layout";

describe("habillage du casino (#96)", () => {
  const html = renderToStaticMarkup(
    <LayoutCasino>
      <main>Course</main>
    </LayoutCasino>,
  );

  it("pose le tapis casino et la police de la 404 autour de chaque jeu", () => {
    expect(html.startsWith('<div class="police-bungee casino flex flex-1 flex-col">')).toBe(true);
    expect(html.endsWith("<main>Course</main></div>")).toBe(true);
  });

  it("propose le bouton « Son » avant le jeu, coupé par défaut (le serveur ne connaît pas le réglage du navigateur)", () => {
    const [avantLeJeu] = html.split("<main>");
    expect(avantLeJeu).toMatch(/<button type="button" aria-pressed="false"[^>]*>.*Son<\/button>/);
  });
});
