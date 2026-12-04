import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COULEURS_CONTRASTE, COULEURS_FOCUS, ratioContraste } from "./contraste";

const lire = (fichier: string) => readFileSync(new URL(fichier, import.meta.url), "utf8");
const css = lire("./a11y.css");

/** La couleur d'une variable de la maquette, lue dans globals.css (« --ink: #1C1917; »). */
function couleurDuTheme(variable: string): string {
  const trouvee = new RegExp(`${variable}: (#[0-9a-fA-F]{6});`).exec(lire("../../app/globals.css"));
  if (!trouvee) throw new Error(`Variable absente de globals.css : ${variable}`);
  return trouvee[1];
}

/** Les déclarations de la règle de a11y.css dont le sélecteur finit par ce texte. */
function regle(selecteur: string): string {
  const debut = css.indexOf(`${selecteur} {`);
  if (debut === -1) throw new Error(`Règle absente de a11y.css : ${selecteur}`);
  return css.slice(debut, css.indexOf("}", debut));
}

describe("ratioContraste", () => {
  it("calcule le ratio WCAG entre deux couleurs", () => {
    expect(ratioContraste("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(ratioContraste("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    expect(ratioContraste("#767676", "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("accepte la notation courte et refuse une couleur illisible", () => {
    expect(ratioContraste("#000", "#fff")).toBeCloseTo(21, 1);
    expect(() => ratioContraste("rouge", "#fff")).toThrow();
  });
});

describe("couleurs du site", () => {
  it("l'encre et le gris de globals.css passent le niveau AA (4,5 pour 1) sur le papier et sur le blanc des fiches", () => {
    for (const texte of [couleurDuTheme("--ink"), couleurDuTheme("--muted")]) {
      expect(ratioContraste(texte, couleurDuTheme("--paper"))).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(texte, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("signale une variable de couleur ou une règle que les fichiers CSS n'ont pas", () => {
    expect(() => couleurDuTheme("--inconnue")).toThrow(/--inconnue/);
    expect(() => regle(".inconnue")).toThrow(/\.inconnue/);
  });

  it("le mode contraste renforcé dépasse le niveau AAA (7 pour 1) pour le texte, les liens et le focus", () => {
    const { fond, texte, lien, focus } = COULEURS_CONTRASTE;
    expect(ratioContraste(texte, fond)).toBeGreaterThanOrEqual(7);
    expect(ratioContraste(lien, fond)).toBeGreaterThanOrEqual(7);
    expect(ratioContraste(focus, fond)).toBeGreaterThanOrEqual(7);
  });
});

describe("anneau de focus", () => {
  const { contour, anneau } = COULEURS_FOCUS;
  const papier = couleurDuTheme("--paper");
  const tapis = couleurDuTheme("--tapis");

  it("reprend l'encre et le papier de la maquette, sans dépendre de la couleur du texte de l'élément", () => {
    expect(contour).toBe(couleurDuTheme("--ink").toLowerCase());
    expect(anneau).toBe(papier.toLowerCase());
    const pourTous = regle("\n:focus-visible");
    expect(pourTous).toContain(`outline: 3px solid var(--foreground, ${contour})`);
    expect(pourTous).toContain(`box-shadow: 0 0 0 3px var(--background, ${anneau})`);
    expect(pourTous).not.toContain("currentColor");
  });

  it("se voit (3 pour 1 au moins) sur le papier clair comme sur le tapis sombre du casino", () => {
    expect(ratioContraste(contour, papier)).toBeGreaterThanOrEqual(3);
    expect(ratioContraste(anneau, tapis)).toBeGreaterThanOrEqual(3);
  });

  it("garde ses deux tons distincts : un bouton plein, sombre ou clair, reste cerné", () => {
    expect(ratioContraste(contour, anneau)).toBeGreaterThanOrEqual(3);
  });

  it("n'encadre pas toute la page quand le lien d'évitement donne le focus au contenu", () => {
    expect(regle("#contenu:focus-visible")).toContain("outline: none");
  });
});

describe("a11y.css", () => {
  it("a un style pour chaque préférence", () => {
    for (const selecteur of [
      'data-a11y-taille="grande"',
      'data-a11y-taille="tres-grande"',
      'data-a11y-espacement="oui"',
      'data-a11y-contraste="oui"',
      'data-a11y-epure="oui"',
    ]) {
      expect(css).toContain(selecteur);
    }
  });

  it("utilise les couleurs vérifiées du mode contraste", () => {
    for (const couleur of Object.values(COULEURS_CONTRASTE)) expect(css.toLowerCase()).toContain(couleur);
  });

  it("espace le texte de chaque élément, pas seulement celui hérité de <body> (WCAG 1.4.12)", () => {
    const espacement = regle('html[data-a11y-espacement="oui"] body,\nhtml[data-a11y-espacement="oui"] body *');
    expect(espacement).toContain("line-height: 1.6 !important");
    expect(espacement).toContain("letter-spacing: 0.12em !important");
    expect(espacement).toContain("word-spacing: 0.16em !important");
  });

  it("garde un bord aux boutons et aux champs en contraste renforcé, sans toucher aux cases et aux boutons radio", () => {
    const bord = regle(
      [
        'html[data-a11y-contraste="oui"] button,',
        'html[data-a11y-contraste="oui"] select,',
        'html[data-a11y-contraste="oui"] textarea,',
        'html[data-a11y-contraste="oui"] input:not([type="checkbox"]):not([type="radio"])',
      ].join("\n"),
    );
    expect(bord).toContain(`border: 2px solid ${COULEURS_CONTRASTE.texte} !important`);
  });

  it("en lecture épurée, retire ce qui est marqué comme décor et le fond à pois du casino", () => {
    expect(regle('html[data-a11y-epure="oui"] [data-decoratif]')).toContain("display: none !important");
    expect(regle('html[data-a11y-epure="oui"] .casino')).toContain("background-image: none !important");
  });

  it("garde un focus toujours visible et respecte la réduction des animations", () => {
    expect(css).toContain(":focus-visible");
    expect(css).toContain("prefers-reduced-motion");
  });
});
