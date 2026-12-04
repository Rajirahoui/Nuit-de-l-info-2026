import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import PageDefi, { generateMetadata, generateStaticParams } from "./page";
import ListeDefis, { metadata } from "../page";

const rendre = async (id: string) =>
  renderToStaticMarkup((await PageDefi({ params: Promise.resolve({ id }) })) as ReactElement);

describe("page d'un défi", () => {
  it("prérend les 5 défis", () => {
    expect(generateStaticParams()).toHaveLength(5);
  });

  it("affiche le nom, le partenaire, l'objectif et le lien « où le voir »", async () => {
    const html = await rendre("ux");
    expect(html).toMatch(/<h1[^>]*>All in sur l(&#x27;|')expérience utilisateur<\/h1>/);
    expect(html).toContain("CGI");
    expect(html).toContain('href="/casino"');
  });

  it("ouvre un lien externe dans le même onglet, avec un texte clair", async () => {
    const html = await rendre("greenskill");
    expect(html).toContain('href="https://github.com/Rajirahoui/Nuit-de-l-info-2026/');
  });

  it("propose de voir le défi dans le musée 3D, et sa page sur le site", async () => {
    const html = await rendre("ux");
    expect(html).toContain('<a class="bouton bouton-nuit" href="/?voir=ux">Voir dans le musée</a>');
    expect(html).toContain('<a class="bouton bouton-clair" href="/casino">Le voir sur le site</a>');
    expect(html).not.toContain("Le voir dans le musée");
  });

  it("a le style de la maquette : sourcil du partenaire, grand titre, encadrés blancs", async () => {
    const html = await rendre("greenskill");
    expect(html).toMatch(/<p class="surtitre">Défi proposé par [^<]+<\/p><h1 class="titre-page">GreenSkill<\/h1>/);
    expect(html.match(/<section class="carte">/g)).toHaveLength(2);
    expect(html).toMatch(/<a class="bouton bouton-clair" href="https:\/\/github\.com\/[^"]+">Le voir dans le code \(GitHub\)<\/a>/);
    expect(html).toContain('href="/?voir=greenskill"');
  });

  it("renvoie une 404 pour un défi inconnu", async () => {
    await expect(rendre("inconnu")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("a le nom du défi en titre d'onglet", async () => {
    expect((await generateMetadata({ params: Promise.resolve({ id: "tps" }) })).title).toBe("Développez façon TPS");
  });

  it("décrit l'onglet par l'objectif du défi, et dit « introuvable » pour un défi inconnu", async () => {
    const connu = await generateMetadata({ params: Promise.resolve({ id: "tps" }) });
    expect(connu.description).toMatch(/^Produire du logiciel comme une usine Toyota/);
    const inconnu = await generateMetadata({ params: Promise.resolve({ id: "inconnu" }) });
    expect(inconnu).toEqual({ title: "Défi introuvable", description: undefined });
  });
});

describe("page des défis", () => {
  it("liste les 5 défis avec un lien vers chacun", () => {
    expect(metadata.title).toBe("Nos 5 défis");
    const html = renderToStaticMarkup(ListeDefis() as ReactElement);
    for (const id of ["greenskill", "mcp", "ux", "tps", "cameleon"]) expect(html).toContain(`href="/defis/${id}"`);
  });

  it("a le style des salles : sourcil, grand titre, chapeau, cartes blanches cliquables", () => {
    const html = renderToStaticMarkup(ListeDefis() as ReactElement);
    expect(html).toMatch(/<p class="surtitre">[^<]+<\/p><h1 class="titre-page">Nos 5 défis<\/h1><p class="chapeau">/);
    expect(html.match(/<a class="carte carte-lien" href="\/defis\/[a-z]+">/g)).toHaveLength(5);
  });
});
