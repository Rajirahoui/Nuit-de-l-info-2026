import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import PageIntrouvable from "./not-found";

// next/font a besoin du compilateur de Next : en test, une police factice suffit.
vi.mock("next/font/google", () => ({ Bungee: () => ({ className: "bungee" }) }));

describe("page 404", () => {
  const html = renderToStaticMarkup(<PageIntrouvable />);

  it("annonce « Rien ne va plus » en titre principal", () => {
    expect(html).toMatch(/<h1[^>]*>Rien ne va plus<\/h1>/);
  });

  it("propose un retour à la table, vers l'accueil", () => {
    expect(html).toMatch(/<a[^>]*href="\/"[^>]*>.*Retour à la table<\/a>/);
  });

  it("arrive avec la machine qui tourne : bouton bloqué, 404 pas encore affiché", () => {
    expect(html).toMatch(/<button[^>]*aria-disabled="true"[^>]*>Ça tourne…<\/button>/);
    expect(html).toContain("Les jeux sont faits…");
    expect(html).not.toContain("Résultat : 4 · 0 · 4");
  });

  it("annonce le résultat aux lecteurs d'écran sans lire les rouleaux qui défilent", () => {
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Les rouleaux affichent 4, 0, 4.");
  });
});
