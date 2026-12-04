import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SCRIPT_PREFS_A11Y } from "../components/a11y/avant-affichage";
import RootLayout, { metadata } from "./layout";

// next/font/google ne tourne que dans le build de Next : on le remplace par un faux
// qui renvoie seulement le nom de la variable CSS.
vi.mock("next/font/google", () => ({
  Fraunces: (options: { variable: string }) => ({ variable: options.variable }),
  Inter: (options: { variable: string }) => ({ variable: options.variable }),
}));

describe("mise en page commune", () => {
  it("met le nom du musée dans chaque onglet : modèle de titre pour les pages, titre complet par défaut (#126)", () => {
    expect(metadata.title).toEqual({
      template: "%s · Musée des réussites",
      default: "Musée des réussites de l'Humanité",
    });
    // Next remplace %s par le titre de la page : « Boutique du musée · Musée des réussites ».
    const { template } = metadata.title as { template: string };
    expect(template.replace("%s", "Boutique du musée")).toBe("Boutique du musée · Musée des réussites");
  });

  it("la page est en français et porte les variables des polices de la maquette", () => {
    const html = renderToStaticMarkup(
      <RootLayout params={Promise.resolve({})}>
        <p>contenu</p>
      </RootLayout>,
    );
    expect(html).toContain('lang="fr"');
    expect(html).toContain("--font-fraunces");
    expect(html).toContain("--font-inter");
    expect(html).toContain("<p>contenu</p>");
  });

  it("applique les préférences d'accessibilité avant le premier affichage : script constant dans <head>, avant le contenu", () => {
    const html = renderToStaticMarkup(
      <RootLayout params={Promise.resolve({})}>
        <p>contenu</p>
      </RootLayout>,
    );
    expect(html).toContain(`<head><script>${SCRIPT_PREFS_A11Y}</script></head>`);
    expect(html.indexOf("<script>")).toBeLessThan(html.indexOf("<body"));
    expect(html).not.toContain("suppressHydrationWarning");
    // Le serveur ne connaît pas les choix du visiteur : <html> part sans attribut data-a11y-*.
    expect(html).toMatch(/^<html lang="fr" class="[^"]*"><head>/);
  });
});
