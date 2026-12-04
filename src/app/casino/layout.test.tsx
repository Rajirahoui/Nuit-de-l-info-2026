import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// next/font ne tourne que dans le build Next : on simule la police. Le chemin de la page est fixé par chaque test.
vi.mock("next/font/google", () => ({ Bungee: () => ({ variable: "police-bungee", className: "bungee" }) }));
const chemin = vi.hoisted(() => ({ actuel: "/casino/course" }));
vi.mock("next/navigation", () => ({ usePathname: () => chemin.actuel }));

import LayoutCasino from "./layout";

const rendu = (page: string) => {
  chemin.actuel = page;
  return renderToStaticMarkup(
    <LayoutCasino>
      <main>Course</main>
    </LayoutCasino>,
  );
};

describe("habillage du casino (#96)", () => {
  it("pose le tapis casino et la police de la 404 autour de chaque jeu", () => {
    const html = rendu("/casino/course");
    expect(html.startsWith('<div class="police-bungee casino flex flex-1 flex-col">')).toBe(true);
    expect(html.endsWith("<main>Course</main></div>")).toBe(true);
  });

  it("garde le tapis sur une page inconnue du casino : la 404 « Rien ne va plus »", () => {
    expect(rendu("/casino/inconnue").startsWith('<div class="police-bungee casino ')).toBe(true);
  });

  it.each(["/casino", "/casino/collection"])("met %s sur papier, comme la boutique (#134)", (page) => {
    expect(rendu(page).startsWith('<div class="police-bungee flex flex-1 flex-col">')).toBe(true);
  });

  it("propose le bouton « Son » avant le jeu, coupé par défaut (le serveur ne connaît pas le réglage du navigateur)", () => {
    const [avantLeJeu] = rendu("/casino/course").split("<main>");
    expect(avantLeJeu).toMatch(/<button type="button" aria-pressed="false"[^>]*>.*Son<\/button>/);
  });
});
