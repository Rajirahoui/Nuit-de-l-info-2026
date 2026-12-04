import { describe, expect, it } from "vitest";
import { explicationDeRepli, indiceDeRepli, salleDeRepli } from "./repli";

// Trois vraies inventions du JSON : CRISPR (santé, 2012), pancréas artificiel (santé, 2016), fusée réutilisable (espace, 2015).
const cotes = [
  { id: "crispr-cas9", probabilite: 0.5 },
  { id: "pancreas-artificiel", probabilite: 0.2 },
  { id: "fusee-reutilisable", probabilite: 0.3 },
];

describe("indiceDeRepli", () => {
  it("explique le favori simplement à un débutant", () => {
    const indice = indiceDeRepli(cotes, "debutant");
    expect(indice).toContain("Les ciseaux génétiques CRISPR-Cas9");
    expect(indice).toContain("50 %");
    expect(indice).toMatch(/plus le pourcentage est haut/i);
  });

  it("donne le favori et l'outsider à un habitué", () => {
    const indice = indiceDeRepli(cotes, "habitue");
    expect(indice).toContain("Les ciseaux génétiques CRISPR-Cas9 (50 %)");
    expect(indice).toContain("Le pancréas artificiel (20 %)");
  });

  it("donne seulement l'écart des chances à un expert", () => {
    const indice = indiceDeRepli(cotes, "expert");
    expect(indice).toContain("20 %");
    expect(indice).toContain("50 %");
    expect(indice).not.toMatch(/plus le pourcentage est haut/i);
  });

  it("reste lisible même sans coureur connu", () => {
    expect(indiceDeRepli([], "debutant").length).toBeGreaterThan(10);
  });
});

describe("explicationDeRepli", () => {
  it("présente le gagnant, son année et ses chances", () => {
    const texte = explicationDeRepli("fusee-reutilisable", cotes);
    expect(texte).toContain("La fusée qui revient se poser");
    expect(texte).toContain("2015");
    expect(texte).toContain("30 %");
  });

  it("parle de surprise quand un outsider gagne, de logique quand c'est le favori", () => {
    expect(explicationDeRepli("pancreas-artificiel", cotes)).toMatch(/surprise/i);
    expect(explicationDeRepli("crispr-cas9", cotes)).toMatch(/logique/i);
  });
});

// Les actions valident les ids avant d'arriver ici ; si une invention quittait le musée, le croupier parlerait quand même.
describe("invention ou cote inconnue", () => {
  it.each([
    ["indice sur un coureur inconnu", () => indiceDeRepli([{ id: "inconnue", probabilite: 1 }], "debutant"), /^Le favori est Cette invention, avec 100 %/],
    ["gagnant inconnu", () => explicationDeRepli("inconnue", cotes), /^Cette invention a gagné la course\.$/],
    ["gagnant sans cote", () => explicationDeRepli("crispr-cas9", []), /^Les ciseaux génétiques CRISPR-Cas9 \(2012\) a gagné la course\.$/],
  ])("%s", (_cas, dire, attendu) => {
    expect(dire()).toMatch(attendu);
  });
});

describe("salleDeRepli", () => {
  it("recommande la salle de l'invention gagnante", () => {
    expect(salleDeRepli("fusee-reutilisable")).toContain("salle Espace");
    expect(salleDeRepli("crispr-cas9")).toContain("salle Santé");
  });

  it("propose l'accueil du musée pour une invention inconnue", () => {
    expect(salleDeRepli("inconnue")).toMatch(/musée/i);
  });
});

describe("textes de repli", () => {
  it("n'utilisent jamais de Markdown (affichés tels quels, lus par les lecteurs d'écran)", () => {
    const textes = [
      indiceDeRepli(cotes, "debutant"),
      indiceDeRepli(cotes, "habitue"),
      indiceDeRepli(cotes, "expert"),
      explicationDeRepli("crispr-cas9", cotes),
      salleDeRepli("crispr-cas9"),
    ];
    for (const texte of textes) expect(texte).not.toMatch(/[*#_`]/);
  });

  it("tutoient le joueur, comme le reste du casino", () => {
    const textes = [
      indiceDeRepli([], "debutant"),
      indiceDeRepli(cotes, "debutant"),
      indiceDeRepli(cotes, "habitue"),
      indiceDeRepli(cotes, "expert"),
      explicationDeRepli("crispr-cas9", cotes),
      salleDeRepli("crispr-cas9"),
      salleDeRepli("inconnue"),
    ];
    for (const texte of textes) expect(texte).not.toMatch(/\b(vous|votre|vos)\b|ez\b/i);
    expect(indiceDeRepli([], "debutant")).toContain("te souhaite bonne chance");
    expect(indiceDeRepli(cotes, "expert")).toContain("À toi de jouer.");
    expect(salleDeRepli("crispr-cas9")).toContain("visite la salle Santé");
  });
});
