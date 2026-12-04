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

  it("ne contredit pas l'écran sur le verdict, et tutoie le joueur", () => {
    expect(CONSIGNE_CROUPIER).toContain("Ne dis jamais au joueur s'il a gagné ou perdu : l'écran le lui dit déjà.");
    expect(CONSIGNE_CROUPIER).toContain("Tutoie le joueur.");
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

// Les actions valident les ids avant d'arriver ici ; si une invention quittait le musée, la demande resterait lisible.
describe("invention inconnue du musée", () => {
  it.each([
    ["l'indice nomme le coureur par son identifiant", () => demandeIndice([{ id: "inconnue", probabilite: 1 }], "debutant"), "- inconnue : 100 %"],
    ["l'explication nomme le gagnant par son identifiant, sans chances", () => demandeExplication("inconnue", cotes), "Gagnant : inconnue.\nChances de tous les coureurs"],
    ["la salle à visiter est choisie parmi toutes les salles", () => demandeSalle("inconnue"), "Salles du musée : Santé, Climat, Espace, Numérique, Sport, Société."],
  ])("%s", (_cas, demande, attendu) => {
    const { message } = demande();
    expect(message).toContain(attendu);
    expect(message).not.toContain("Ce que le musée en dit");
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
