import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Casino, { JEUX, metadata } from "./page";

const pageExiste = (href: string) => existsSync(join(process.cwd(), "src/app", href, "page.tsx"));

describe("page du casino", () => {
  it("présente des jeux qui existent tous, la course en premier", () => {
    expect(metadata.title).toBe("Casino des inventions");
    expect(JEUX[0].href).toBe("/casino/course");
    for (const jeu of JEUX) expect(pageExiste(jeu.href), jeu.href).toBe(true);
  });

  it("dit qu'il n'y a aucun argent réel et mène à la collection", () => {
    const html = renderToStaticMarkup(Casino() as ReactElement);
    expect(html).toMatch(/aucun argent réel/i);
    expect(html).toContain('href="/casino/collection"');
    for (const jeu of JEUX) expect(html).toContain(`href="${jeu.href}"`);
  });
});

it("ne liste pas la roulette : on la trouve dans la salle de jeu du musée 3D (#117)", () => {
  expect(JEUX.map((jeu) => jeu.href)).not.toContain("/casino/roulette");
});
