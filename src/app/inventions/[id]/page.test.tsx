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

  it("réserve la place de la photo (largeur et hauteur du fichier) et dit que la source s'ouvre dans un nouvel onglet", async () => {
    const html = await fiche("alphafold");
    expect(html).toMatch(/<img[^>]*src="\/musee3d\/photos\/alphafold\.jpg"[^>]*width="850"[^>]*height="1280"/);
    expect(html).toMatch(/<a[^>]*target="_blank"[^>]*rel="noopener noreferrer"[^>]*>source \(Wikimedia Commons, nouvel onglet\)<\/a>/);
  });

  it("situe la fiche : fil d'Ariane vers les salles puis vers sa salle, nommée", async () => {
    const html = await fiche("crispr-cas9");
    expect(html).toContain(
      '<nav aria-label="Fil d&#x27;Ariane" class="text-sm"><a class="underline" href="/salles">Salles</a> / <a class="underline" href="/salles/sante">Santé</a></nav>',
    );
    expect(html).toContain("Retour à la salle Santé");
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

  it("présente l'invention comme la maquette : sourcil année · salle, grand titre, texte en chapeau", async () => {
    const html = await fiche("crispr-cas9");
    expect(html).toContain('<p class="surtitre">2012 · Santé</p>');
    expect(html).toMatch(/<h1 class="titre-page">[^<]*CRISPR-Cas9<\/h1>/);
    expect(html).toMatch(/<p class="chapeau">[^<]+<\/p>/);
  });

  it("montre le grade en pastille de couleur, dans l'encadré blanc des repères", async () => {
    const html = await fiche("vaccins-arnm");
    expect(html).toMatch(/<dl class="carte[^"]*">[\s\S]*<dt[^>]*>Carte<\/dt>[\s\S]*<\/dl>/);
    expect(html).toContain('<span class="inline-block rounded-full px-3 py-0.5 text-xs font-bold bg-[#FEF3C7] text-[#92400E]">Légendaire</span>');
    expect(await fiche("claude")).toContain("bg-night text-gold\">Mythique</span>");
  });

  it("encadre la photo d'un cadre doré et met le crédit en légende discrète dessous", async () => {
    const html = await fiche("crispr-cas9");
    expect(html).toMatch(/<figure[^>]*><img[^>]*class="[^"]*border-\[16px\] border-\[#8A6A1C\][^"]*\[outline:3px_solid_#C9A227\][^"]*"[^>]*\/><figcaption class="[^"]*text-muted"/);
  });

  it("met « Voir dans le musée » en bouton principal, les autres liens en boutons clairs", async () => {
    const html = await fiche("crispr-cas9");
    expect(html).toMatch(/<a class="bouton bouton-nuit" href="\/\?voir=crispr-cas9">Voir dans le musée<\/a>/);
    expect(html).toMatch(/<a class="bouton bouton-clair" href="\/casino\/course">Jouer cette carte<\/a>/);
    expect(html).toMatch(/<a class="bouton bouton-clair" href="\/salles\/sante">Retour à la salle Santé<\/a>/);
  });
});
