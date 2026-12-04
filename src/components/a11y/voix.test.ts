import { describe, expect, it } from "vitest";
import { choisirVoixFrancaise, decouperEnMorceaux, peutParler } from "./voix";

describe("decouperEnMorceaux", () => {
  it("garde un texte court en un seul morceau, sans espaces en trop", () => {
    expect(decouperEnMorceaux("  Bienvenue   au musée.  ")).toEqual(["Bienvenue au musée."]);
    expect(decouperEnMorceaux("   ")).toEqual([]);
  });

  it("coupe un long texte entre les phrases, sans dépasser la taille maximale", () => {
    const phrase = "La salle Santé raconte vingt ans de soins.";
    const morceaux = decouperEnMorceaux(Array(20).fill(phrase).join(" "), 120);
    expect(morceaux.length).toBeGreaterThan(1);
    for (const m of morceaux) {
      expect(m.length).toBeLessThanOrEqual(120);
      expect(m.endsWith(".")).toBe(true);
    }
    expect(morceaux.join(" ")).toBe(Array(20).fill(phrase).join(" "));
  });

  it("coupe une phrase trop longue entre deux mots", () => {
    const morceaux = decouperEnMorceaux(Array(60).fill("mot").join(" "), 50);
    for (const m of morceaux) expect(m.length).toBeLessThanOrEqual(50);
    expect(morceaux.join(" ").split(" ")).toHaveLength(60);
  });

  it("ne coupe pas un nombre à virgule ni une adresse : le texte lu reste celui de la page", () => {
    const texte = "Poids 11.3 kg. Prix 3.99 €. Voir decathlon.fr pour la suite.";
    expect(decouperEnMorceaux(texte)).toEqual([texte]);
    expect(decouperEnMorceaux(texte, 20).join(" ")).toBe(texte);
  });

  it("garde un texte fait seulement de ponctuation, et la ponctuation en tête de texte", () => {
    expect(decouperEnMorceaux("...")).toEqual(["..."]);
    expect(decouperEnMorceaux("?! Bonjour")).toEqual(["?! Bonjour"]);
  });

  it("garde entier un mot plus long que la taille maximale", () => {
    expect(decouperEnMorceaux("anticonstitutionnellement oui", 10)).toEqual(["anticonstitutionnellement", "oui"]);
  });
});

describe("choisirVoixFrancaise", () => {
  it("préfère le français de France, puis tout français", () => {
    const voix = [
      { lang: "en-US", name: "Samantha" },
      { lang: "fr-CA", name: "Amélie" },
      { lang: "fr-FR", name: "Thomas" },
    ];
    expect(choisirVoixFrancaise(voix)?.name).toBe("Thomas");
    expect(choisirVoixFrancaise(voix.slice(0, 2))?.name).toBe("Amélie");
    expect(choisirVoixFrancaise([{ lang: "fr_FR", name: "Android" }])?.name).toBe("Android");
  });

  it("ne choisit rien sans voix française (le navigateur prendra sa voix par défaut)", () => {
    expect(choisirVoixFrancaise([{ lang: "en-US", name: "Samantha" }])).toBeUndefined();
    expect(choisirVoixFrancaise([])).toBeUndefined();
  });
});

describe("peutParler", () => {
  it("détecte la synthèse vocale du navigateur", () => {
    expect(peutParler({ speechSynthesis: {}, SpeechSynthesisUtterance: function () {} })).toBe(true);
    expect(peutParler({})).toBe(false);
    expect(peutParler(undefined)).toBe(false);
  });
});
