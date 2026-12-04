// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CHAUSSETTES, niveau2De, VELO } from "../../lib/boutique/niveau2";
import { bouton, cliquer, envoyer, monter, saisir } from "../../components/a11y/test/dom";

const texteSelonNiveau = vi.hoisted(() => vi.fn());
vi.mock("../../lib/ia/boutique/actions", () => ({ texteSelonNiveau }));

import { TexteSelonNiveau } from "./[id]/niveau";
import { ChercheurTaille } from "./_niveau2/chercheur-taille";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("fiche à mon niveau, au clic", () => {
  it("affiche le texte réécrit pour le niveau choisi", async () => {
    texteSelonNiveau.mockResolvedValueOnce({ texte: "Un vélo simple à prendre en main.", source: "ia" });
    const { conteneur } = await monter(<TexteSelonNiveau id="342976" />);
    const debutant = bouton(conteneur, "Je débute")!;
    await cliquer(debutant);
    expect(texteSelonNiveau).toHaveBeenCalledWith("342976", "debutant");
    expect(debutant.getAttribute("aria-pressed")).toBe("true");
    expect(conteneur.textContent).toContain("Un vélo simple à prendre en main.");
    expect(conteneur.textContent).toContain("Réécrit par l’IA");
    expect(conteneur.textContent).not.toContain("IA indisponible");
  });

  it("annonce le texte de la fiche quand l'IA n'a pas pu réécrire", async () => {
    texteSelonNiveau.mockResolvedValueOnce({ texte: "Le texte de la fiche.", source: "repli" });
    const { conteneur } = await monter(<TexteSelonNiveau id="342976" />);
    await cliquer(bouton(conteneur, "Je débute"));
    expect(conteneur.textContent).toContain("Le texte de la fiche.");
    expect(conteneur.textContent).toContain("Texte de la fiche (IA indisponible)");
    expect(conteneur.textContent).not.toContain("Réécrit par l’IA");
  });

  it("le dit, sans planter, quand la réécriture échoue", async () => {
    texteSelonNiveau.mockRejectedValueOnce(new Error("IA indisponible"));
    const { conteneur } = await monter(<TexteSelonNiveau id="342976" />);
    await cliquer(bouton(conteneur, "Je pratique déjà"));
    expect(conteneur.querySelector('[role="alert"]')?.textContent).toMatch(/Impossible d.adapter la fiche/);
  });

  it("ne laisse pas le texte de l'autre niveau sous le niveau choisi quand la réécriture échoue, puis se rétablit", async () => {
    texteSelonNiveau.mockResolvedValueOnce({ texte: "Texte pour débuter.", source: "ia" });
    const { conteneur } = await monter(<TexteSelonNiveau id="342976" />);
    await cliquer(bouton(conteneur, "Je débute"));

    texteSelonNiveau.mockRejectedValueOnce(new Error("IA indisponible"));
    const confirme = bouton(conteneur, "Je pratique déjà")!;
    await cliquer(confirme);
    expect(confirme.getAttribute("aria-pressed")).toBe("true");
    expect(conteneur.textContent).not.toContain("Texte pour débuter.");
    expect(conteneur.textContent).not.toContain("Réécrit par l’IA");
    expect(conteneur.querySelector('[role="alert"]')).not.toBeNull();

    texteSelonNiveau.mockResolvedValueOnce({ texte: "Texte pour confirmé.", source: "ia" });
    await cliquer(confirme);
    expect(conteneur.textContent).toContain("Texte pour confirmé.");
    expect(conteneur.querySelector('[role="alert"]')).toBeNull();
  });

  it("pendant la réécriture, les boutons gardent le focus (aria-disabled) et un second clic ne relance rien", async () => {
    const reecriture = Promise.withResolvers<{ texte: string; source: string }>();
    texteSelonNiveau.mockClear();
    texteSelonNiveau.mockReturnValueOnce(reecriture.promise);
    const { conteneur } = await monter(<TexteSelonNiveau id="342976" />);
    const debutant = bouton(conteneur, "Je débute")!;
    const confirme = bouton(conteneur, "Je pratique déjà")!;
    expect(debutant.getAttribute("aria-disabled")).toBe("false");

    debutant.focus();
    await cliquer(debutant);
    expect(conteneur.textContent).toContain("L’IA réécrit la fiche pour ton niveau…");
    for (const b of [debutant, confirme]) {
      expect(b.getAttribute("aria-disabled")).toBe("true");
      expect(b.hasAttribute("disabled")).toBe(false);
    }
    expect(document.activeElement).toBe(debutant);

    await cliquer(confirme);
    expect(texteSelonNiveau).toHaveBeenCalledTimes(1);
    expect(confirme.getAttribute("aria-pressed")).toBe("false");

    await act(async () => reecriture.resolve({ texte: "Texte pour débuter.", source: "ia" }));
    expect(conteneur.textContent).toContain("Texte pour débuter.");
    expect(debutant.getAttribute("aria-disabled")).toBe("false");
  });
});

describe("chercheur de taille, au clavier", () => {
  async function chercher(valeur: string, produit = CHAUSSETTES) {
    const { lignes, mesure } = niveau2De(produit)!.guideTailles;
    const { conteneur } = await monter(<ChercheurTaille lignes={lignes} mesure={mesure} />);
    await saisir(conteneur.querySelector("input")!, valeur);
    await envoyer(conteneur.querySelector("form")!);
    return conteneur.querySelector('[role="status"]')!.textContent;
  }

  it("annonce la taille conseillée pour la mesure tapée", async () => {
    expect(await chercher("42")).toBe("Taille conseillée : 39/42.");
    expect(await chercher("175", VELO)).toBe("Taille conseillée : M.");
  });

  it("dit quand aucune taille ne correspond", async () => {
    expect(await chercher("3")).toMatch(/^Pas de taille pour cette mesure/);
  });

  it("accepte une demi-pointure et conseille la taille du dessus", async () => {
    expect(await chercher("42.5")).toBe("Taille conseillée : 43/46.");
    const { lignes, mesure } = niveau2De(CHAUSSETTES)!.guideTailles;
    const { conteneur } = await monter(<ChercheurTaille lignes={lignes} mesure={mesure} />);
    const champ = conteneur.querySelector("input")!;
    expect(champ.getAttribute("step")).toBe("any");
    expect(champ.getAttribute("inputmode")).toBe("decimal");
  });

  it("réannonce la réponse quand la même mesure est envoyée deux fois : un nouvel élément dans la zone annoncée", async () => {
    const { lignes, mesure } = niveau2De(CHAUSSETTES)!.guideTailles;
    const { conteneur } = await monter(<ChercheurTaille lignes={lignes} mesure={mesure} />);
    const formulaire = conteneur.querySelector("form")!;
    const zone = conteneur.querySelector('[role="status"]')!;
    await saisir(conteneur.querySelector("input")!, "42");

    await envoyer(formulaire);
    const premiere = zone.firstElementChild;
    expect(zone.textContent).toBe("Taille conseillée : 39/42.");

    await envoyer(formulaire);
    expect(zone.textContent).toBe("Taille conseillée : 39/42.");
    expect(zone.children).toHaveLength(1);
    expect(zone.firstElementChild).not.toBe(premiere);
    expect(premiere?.isConnected).toBe(false);
  });
});
