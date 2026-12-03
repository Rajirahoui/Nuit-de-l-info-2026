import { describe, expect, it } from "vitest";
import { CONSIGNE_CROUPIER, demandeExplication, demandeIndice, demandeSalle } from "./demandes";

const cotes = [
  { id: "crispr-cas9", probabilite: 0.5 },
  { id: "pancreas-artificiel", probabilite: 0.2 },
  { id: "fusee-reutilisable", probabilite: 0.3 },
];

describe("CONSIGNE_CROUPIER", () => {
  it("cadre le croupier : français simple, court, sans Markdown, sans argent réel ni promesse de gain", () => {
    expect(CONSIGNE_CROUPIER).toMatch(/croupier/i);
    expect(CONSIGNE_CROUPIER).toMatch(/français/i);
    expect(CONSIGNE_CROUPIER).toMatch(/Markdown/);
    expect(CONSIGNE_CROUPIER).toMatch(/argent réel/i);
    expect(CONSIGNE_CROUPIER).toMatch(/jamais.*gagner|promet/i);
  });
});

describe("demandeIndice", () => {
  it("donne à Claude chaque coureur avec son titre, son année et ses chances", () => {
    const { consigne, message, texteVisiteur } = demandeIndice(cotes, "debutant");
    expect(consigne).toBe(CONSIGNE_CROUPIER);
    expect(message).toContain("Les ciseaux génétiques CRISPR-Cas9 (2012) : 50 %");
    expect(message).toContain("Le pancréas artificiel (2016) : 20 %");
    expect(message).toContain("La fusée qui revient se poser (2015) : 30 %");
    expect(texteVisiteur).toBeUndefined();
  });

  it("adapte la demande au niveau du joueur", () => {
    expect(demandeIndice(cotes, "debutant").message).toMatch(/débute/i);
    expect(demandeIndice(cotes, "habitue").message).toMatch(/habitué/i);
    expect(demandeIndice(cotes, "expert").message).toMatch(/expert/i);
    expect(demandeIndice(cotes, "debutant").message).not.toBe(demandeIndice(cotes, "expert").message);
  });
});

describe("demandeExplication", () => {
  it("donne le gagnant, son texte, ses chances et celles des autres", () => {
    const { message } = demandeExplication("pancreas-artificiel", cotes);
    expect(message).toContain("Gagnant : Le pancréas artificiel (2016), 20 % de chances");
    expect(message).toMatch(/pancréas/i);
    expect(message).toContain("Les ciseaux génétiques CRISPR-Cas9 (2012) : 50 %");
    expect(message).toMatch(/probabilit/i);
  });
});

describe("demandeSalle", () => {
  it("donne l'invention gagnante et sa salle du musée", () => {
    const { message } = demandeSalle("fusee-reutilisable");
    expect(message).toContain("La fusée qui revient se poser");
    expect(message).toContain("Espace");
    expect(message).toMatch(/salle/i);
  });
});
