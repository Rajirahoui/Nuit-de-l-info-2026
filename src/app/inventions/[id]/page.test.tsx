import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import FicheInvention from "./page";

const fiche = async (id: string) => renderToStaticMarkup(await FicheInvention({ params: Promise.resolve({ id }) }));

describe("fiche invention au style de la maquette", () => {
  it("avec photo : l'image en tête et une légende avec l'auteur, la licence et la source", async () => {
    const html = await fiche("crispr-cas9");
    expect(html).toMatch(/<img[^>]*src="\/musee3d\/photos\/crispr-cas9\.jpg"/);
    expect(html).toMatch(/<img[^>]*alt="[^"]*CRISPR-Cas9"/);
    expect(html).toMatch(/<figcaption[^>]*>[\s\S]*Nishimasu[\s\S]*CC BY-SA 3\.0[\s\S]*<\/figcaption>/);
    expect(html).toContain('href="https://commons.wikimedia.org/wiki/File:Crystal_Structure_of_Cas9_in_Complex_with_Guide_RNA_and_Target_DNA.jpg"');
  });

  it("sans photo : aucune image ni légende", async () => {
    const html = await fiche("claude");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<figcaption");
  });

  it("propose de voir l'invention dans le musée 3D", async () => {
    const html = await fiche("crispr-cas9");
    expect(html).toMatch(/<a[^>]*href="\/\?voir=crispr-cas9"[^>]*>Voir dans le musée<\/a>/);
  });
});
