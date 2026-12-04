import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const faux = vi.hoisted(() => ({ joueur: null as string | null }));
vi.mock("../../lib/supabase/serveur", () => ({ joueurConnecte: async () => faux.joueur }));

import Casino, { JEUX, Jeux, ListeJeux, metadata } from "./page";

const pageExiste = (id: string) => existsSync(join(process.cwd(), "src/app/casino", id, "page.tsx"));
const liensDeJeux = (html: string) => JEUX.filter((jeu) => html.includes(`href="${jeu.href}"`));

describe("page du casino", () => {
  it("présente des jeux qui existent tous, la course en premier", () => {
    expect(metadata.title).toBe("Casino des inventions");
    expect(JEUX[0].id).toBe("course");
    for (const jeu of JEUX) expect(pageExiste(jeu.id), jeu.id).toBe(true);
  });

  it("au style de la boutique : surtitre, grand titre, chapeau, et mène à la collection (#134)", () => {
    const html = renderToStaticMarkup(Casino() as ReactElement);
    expect(html).toMatch(/aucun argent réel/i);
    expect(html).toContain('<h1 class="titre-page">Casino des inventions</h1>');
    expect(html).toContain('class="chapeau"');
    expect(html).toMatch(/<a class="bouton bouton-clair" href="\/casino\/collection">/);
  });

  it("pendant le chargement, les jeux sont visibles mais sans lien ni invitation", () => {
    const html = renderToStaticMarkup(Casino() as ReactElement);
    expect(liensDeJeux(html)).toEqual([]);
    expect(html.match(/aria-disabled="true"/g)).toHaveLength(JEUX.length);
    expect(html).not.toContain("Connecte-toi pour jouer");
  });
});

describe("jeux réservés aux joueurs connectés (#134)", () => {
  it("sans compte : aucun jeu cliquable, une invitation à se connecter qui ramène au casino", async () => {
    faux.joueur = null;
    const html = renderToStaticMarkup(await Jeux());
    expect(liensDeJeux(html)).toEqual([]);
    expect(html).toContain('href="/compte?suite=/casino"');
    expect(html.match(/Connexion requise/g)).toHaveLength(JEUX.length);
  });

  it("connecté : chaque jeu est une carte cliquable, sans invitation", async () => {
    faux.joueur = "joueur-1";
    const html = renderToStaticMarkup(await Jeux());
    expect(liensDeJeux(html)).toEqual([...JEUX]);
    expect(html).toContain('class="carte carte-lien"');
    expect(html).not.toContain("Connecte-toi pour jouer");
    expect(html).not.toContain("aria-disabled");
  });

  it("chaque carte donne le genre, le nom et la règle du jeu", () => {
    const html = renderToStaticMarkup(<ListeJeux connecte />);
    for (const jeu of JEUX) {
      expect(html).toContain(`<p class="surtitre">${jeu.genre}</p>`);
      expect(html).toContain(jeu.texte.replaceAll("'", "&#x27;"));
    }
  });
});

it("chaque jeu, roulette comprise, mène à sa table dans la salle de jeu du musée 3D, jamais directement au jeu", () => {
  expect(JEUX.map((jeu) => jeu.href)).toEqual(["course", "bluff", "blackjack", "jackpot", "roulette"].map((id) => `/?voir=${id}`));
});
