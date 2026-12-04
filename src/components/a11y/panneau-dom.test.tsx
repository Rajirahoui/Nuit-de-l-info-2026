// @vitest-environment happy-dom
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

// Le lecteur lit le chemin de la page pour couper la voix quand on en change.
const chemin = vi.hoisted(() => ({ actuel: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => chemin.actuel }));

import { LectureVoix } from "./lecture-voix";
import { PanneauA11y } from "./panneau";
import { attributsA11y, CLE_STOCKAGE, PREFS_PAR_DEFAUT } from "./preferences";
import { bouton, cliquer, monter, taper } from "./test/dom";
import { TAILLE_MORCEAU } from "./voix";

const stocke = () => JSON.parse(localStorage.getItem(CLE_STOCKAGE) ?? "null");

const surHtml = (attribut: string) => document.documentElement.getAttribute(attribut);

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
  vi.unstubAllGlobals();
  chemin.actuel = "/";
  for (const attribut of Object.keys(attributsA11y(PREFS_PAR_DEFAUT))) document.documentElement.removeAttribute(attribut);
});

describe("panneau d'accessibilité, au clic", () => {
  async function ouvrirLePanneau() {
    const { conteneur, demonter } = await monter(<PanneauA11y />);
    const ouvrir = bouton(conteneur, "Accessibilité")!;
    const panneau = conteneur.querySelector(`#${CSS.escape(ouvrir.getAttribute("aria-controls")!)}`)!;
    await cliquer(ouvrir);
    return { conteneur, demonter, ouvrir, panneau };
  }

  it("s'ouvre, enregistre chaque choix, se réinitialise et se ferme avec Échap", async () => {
    const { conteneur, demonter, ouvrir, panneau } = await ouvrirLePanneau();
    expect(ouvrir.getAttribute("aria-expanded")).toBe("true");
    expect(panneau.hasAttribute("hidden")).toBe(false);

    await cliquer(conteneur.querySelector('input[type="radio"][value="grande"]'));
    expect(stocke().taille).toBe("grande");
    await cliquer(conteneur.querySelectorAll('input[type="checkbox"]')[1]);
    expect(stocke().contraste).toBe(true);
    expect(surHtml("data-a11y-taille")).toBe("grande");
    expect(surHtml("data-a11y-contraste")).toBe("oui");

    await cliquer(bouton(conteneur, "Réinitialiser"));
    expect(stocke()).toEqual(PREFS_PAR_DEFAUT);
    expect(surHtml("data-a11y-taille")).toBeNull();
    expect(surHtml("data-a11y-contraste")).toBeNull();

    await act(async () => {
      window.dispatchEvent(new Event("storage"));
    });
    await taper(panneau, "Escape");
    expect(ouvrir.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(ouvrir);
    await demonter();
  });

  it("se ferme avec Échap quand le focus est resté sur le bouton qui l'a ouvert", async () => {
    const { demonter, ouvrir, panneau } = await ouvrirLePanneau();
    ouvrir.focus();
    await taper(ouvrir, "Escape");
    expect(ouvrir.getAttribute("aria-expanded")).toBe("false");
    expect(panneau.hasAttribute("hidden")).toBe(true);
    expect(document.activeElement).toBe(ouvrir);
    await demonter();
  });

  it("reste ouvert pour toute autre touche, et n'écoute plus le clavier une fois fermé", async () => {
    const { demonter, ouvrir, panneau } = await ouvrirLePanneau();
    await taper(panneau, "Tab");
    await taper(ouvrir, "a");
    expect(ouvrir.getAttribute("aria-expanded")).toBe("true");

    await cliquer(ouvrir);
    expect(ouvrir.getAttribute("aria-expanded")).toBe("false");
    const ailleurs = document.createElement("button");
    document.body.append(ailleurs);
    ailleurs.focus();
    await taper(ailleurs, "Escape");
    expect(document.activeElement).toBe(ailleurs);
    await demonter();
  });

  it("à l'hydratation, garde les attributs posés par le script de <head>, puis coche les choix enregistrés", async () => {
    // L'état de la page à l'arrivée de React : HTML du serveur (réglages par défaut), choix dans le navigateur,
    // attributs déjà posés sur <html> par le script en ligne.
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify({ ...PREFS_PAR_DEFAUT, taille: "grande", contraste: true }));
    document.documentElement.setAttribute("data-a11y-taille", "grande");
    document.documentElement.setAttribute("data-a11y-contraste", "oui");
    const retirer = vi.spyOn(document.documentElement, "removeAttribute");
    const conteneur = document.createElement("div");
    conteneur.innerHTML = renderToString(<PanneauA11y />);
    document.body.append(conteneur);
    const grande = () => conteneur.querySelector<HTMLInputElement>('input[type="radio"][value="grande"]')!;
    expect(grande().checked).toBe(false);

    const racine = await act(async () => hydrateRoot(conteneur, <PanneauA11y />));
    expect(retirer).not.toHaveBeenCalledWith("data-a11y-taille");
    expect(retirer).not.toHaveBeenCalledWith("data-a11y-contraste");
    expect(surHtml("data-a11y-taille")).toBe("grande");
    expect(surHtml("data-a11y-contraste")).toBe("oui");
    expect(grande().checked).toBe(true);

    await act(async () => racine.unmount());
    retirer.mockRestore();
  });

  it("garde les choix en mémoire de la page quand le stockage du navigateur est bloqué", async () => {
    const bloque = () => {
      throw new Error("stockage bloqué");
    };
    vi.spyOn(window, "localStorage", "get").mockImplementation(bloque);
    const { conteneur, demonter } = await monter(<PanneauA11y />);
    await cliquer(bouton(conteneur, "Accessibilité"));
    const case_ = conteneur.querySelectorAll('input[type="checkbox"]')[0] as HTMLInputElement;
    await cliquer(case_);
    expect(case_.checked).toBe(true);
    await demonter();
    vi.restoreAllMocks();
  });
});

describe("lecture à voix haute", () => {
  type Enonce = { text: string; lang?: string; voice?: unknown; onend?: () => void; onerror?: () => void };

  function voixDuNavigateur(voix = [{ lang: "fr-FR", name: "Amélie" }]) {
    const enonces: Enonce[] = [];
    const synthese = {
      cancel: vi.fn(),
      speak: vi.fn((e: Enonce) => enonces.push(e)),
      getVoices: () => voix,
    };
    class EnonceDuNavigateur {
      constructor(public text: string) {}
    }
    vi.stubGlobal("speechSynthesis", synthese);
    vi.stubGlobal("SpeechSynthesisUtterance", EnonceDuNavigateur);
    Object.assign(window, { speechSynthesis: synthese, SpeechSynthesisUtterance: EnonceDuNavigateur });
    return { synthese, enonces };
  }

  /** Pose le texte de la page dans la balise voulue (#contenu par défaut), puis monte le lecteur. */
  async function lecteurSur(texte: string, balise: "div" | "main" | "p" = "div") {
    const contenu = document.createElement(balise);
    if (balise === "div") contenu.id = "contenu";
    contenu.textContent = texte;
    document.body.append(contenu);
    return monter(<LectureVoix />);
  }

  it("oriente vers le lecteur d'écran quand le navigateur ne sait pas lire", async () => {
    const { conteneur } = await monter(<LectureVoix />);
    expect(conteneur.textContent).toMatch(/lecteur d.écran/);
  });

  it("lit le contenu principal en français, puis s'arrête à la fin ou à la demande", async () => {
    const { synthese, enonces } = voixDuNavigateur();
    const { conteneur, demonter } = await lecteurSur("Bienvenue au musée. Voici la première salle.");

    await cliquer(bouton(conteneur, "Lire la page"));
    expect(synthese.speak).toHaveBeenCalled();
    expect(enonces[0].lang).toBe("fr-FR");
    expect(enonces[0].voice).toEqual({ lang: "fr-FR", name: "Amélie" });
    expect(bouton(conteneur, "Arrêter la lecture")).not.toBeNull();

    await act(async () => enonces.at(-1)!.onend!());
    expect(bouton(conteneur, "Lire la page")).not.toBeNull();

    await cliquer(bouton(conteneur, "Lire la page"));
    await act(async () => enonces.at(-1)!.onerror!());
    await cliquer(bouton(conteneur, "Lire la page"));
    await cliquer(bouton(conteneur, "Arrêter la lecture"));
    expect(bouton(conteneur, "Lire la page")).not.toBeNull();

    await demonter();
    expect(synthese.cancel).toHaveBeenCalled();
  });

  it("ne lit rien quand la page est vide", async () => {
    const { synthese } = voixDuNavigateur();
    const { conteneur } = await lecteurSur("");
    await cliquer(bouton(conteneur, "Lire la page"));
    expect(synthese.speak).not.toHaveBeenCalled();
  });

  it("coupe la voix et revient à « Lire la page » quand on change de page", async () => {
    const { synthese } = voixDuNavigateur();
    const { conteneur, rendre } = await lecteurSur("La salle Santé raconte vingt ans de soins.");
    await cliquer(bouton(conteneur, "Lire la page"));
    expect(bouton(conteneur, "Arrêter la lecture")).not.toBeNull();
    synthese.cancel.mockClear();

    chemin.actuel = "/boutique";
    await rendre(<LectureVoix />);
    expect(synthese.cancel).toHaveBeenCalledTimes(1);
    expect(bouton(conteneur, "Arrêter la lecture")).toBeNull();
    expect(bouton(conteneur, "Lire la page")).not.toBeNull();
  });

  it("sans voix française, garde la langue française et laisse le navigateur choisir sa voix", async () => {
    const { enonces } = voixDuNavigateur([]);
    const { conteneur } = await lecteurSur("Bienvenue au musée.");
    await cliquer(bouton(conteneur, "Lire la page"));
    expect(enonces[0].lang).toBe("fr-FR");
    expect(enonces[0].voice).toBeUndefined();
  });

  it("lit <main> quand la page n'a pas de #contenu, et toute la page à défaut", async () => {
    const { enonces } = voixDuNavigateur();
    const dansMain = await lecteurSur("Le texte de la salle.", "main");
    await cliquer(bouton(dansMain.conteneur, "Lire la page"));
    expect(enonces.at(-1)!.text).toBe("Le texte de la salle.");
    await dansMain.demonter();
    document.body.innerHTML = "";

    const dansLaPage = await lecteurSur("Un texte sans repère.", "p");
    await cliquer(bouton(dansLaPage.conteneur, "Lire la page"));
    expect(enonces.at(-1)!.text).toContain("Un texte sans repère.");
  });

  it("lit un long texte en plusieurs énoncés, et ne repasse à « Lire la page » qu'à la fin du dernier", async () => {
    const { enonces } = voixDuNavigateur();
    const phrase = "La salle Santé raconte vingt ans de soins.";
    const { conteneur } = await lecteurSur(Array(12).fill(phrase).join(" "));
    await cliquer(bouton(conteneur, "Lire la page"));

    expect(enonces.length).toBeGreaterThan(1);
    for (const e of enonces) expect(e.text.length).toBeLessThanOrEqual(TAILLE_MORCEAU);
    expect(enonces.map((e) => e.text).join(" ")).toBe(Array(12).fill(phrase).join(" "));
    expect(enonces.slice(0, -1).every((e) => e.onend === undefined && e.onerror === undefined)).toBe(true);
    expect(enonces.at(-1)!.onend).toBeTypeOf("function");
  });
});
