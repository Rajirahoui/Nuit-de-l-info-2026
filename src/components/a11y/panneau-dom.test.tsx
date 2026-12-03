// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LectureVoix } from "./lecture-voix";
import { PanneauA11y } from "./panneau";
import { CLE_STOCKAGE, PREFS_PAR_DEFAUT } from "./preferences";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

async function monter(ui: ReactNode) {
  const conteneur = document.createElement("div");
  document.body.append(conteneur);
  const racine = createRoot(conteneur);
  await act(async () => racine.render(ui));
  return { conteneur, demonter: () => act(() => racine.unmount()) };
}

const cliquer = (el: Element | null) => act(async () => (el as HTMLElement).click());
const bouton = (racine: Element, texte: string) =>
  [...racine.querySelectorAll("button")].find((b) => b.textContent === texte) ?? null;
const stocke = () => JSON.parse(localStorage.getItem(CLE_STOCKAGE) ?? "null");

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("panneau d'accessibilité, au clic", () => {
  it("s'ouvre, enregistre chaque choix, se réinitialise et se ferme avec Échap", async () => {
    const { conteneur, demonter } = await monter(<PanneauA11y />);
    const ouvrir = bouton(conteneur, "Accessibilité")!;
    const panneau = conteneur.querySelector(`#${CSS.escape(ouvrir.getAttribute("aria-controls")!)}`)!;

    await cliquer(ouvrir);
    expect(ouvrir.getAttribute("aria-expanded")).toBe("true");
    expect(panneau.hasAttribute("hidden")).toBe(false);

    await cliquer(conteneur.querySelector('input[type="radio"][value="grande"]'));
    expect(stocke().taille).toBe("grande");
    await cliquer(conteneur.querySelectorAll('input[type="checkbox"]')[1]);
    expect(stocke().contraste).toBe(true);

    await cliquer(bouton(conteneur, "Réinitialiser"));
    expect(stocke()).toEqual(PREFS_PAR_DEFAUT);

    await act(async () => {
      window.dispatchEvent(new Event("storage"));
      panneau.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(ouvrir.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(ouvrir);
    await demonter();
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
  function voixDuNavigateur() {
    const enonces: { text: string; lang?: string; onend?: () => void; onerror?: () => void }[] = [];
    const synthese = {
      cancel: vi.fn(),
      speak: vi.fn((e: (typeof enonces)[number]) => enonces.push(e)),
      getVoices: () => [{ lang: "fr-FR", name: "Amélie" }],
    };
    class Enonce {
      constructor(public text: string) {}
    }
    vi.stubGlobal("speechSynthesis", synthese);
    vi.stubGlobal("SpeechSynthesisUtterance", Enonce);
    Object.assign(window, { speechSynthesis: synthese, SpeechSynthesisUtterance: Enonce });
    return { synthese, enonces };
  }

  it("oriente vers le lecteur d'écran quand le navigateur ne sait pas lire", async () => {
    const { conteneur } = await monter(<LectureVoix />);
    expect(conteneur.textContent).toMatch(/lecteur d.écran/);
  });

  it("lit le contenu principal en français, puis s'arrête à la fin ou à la demande", async () => {
    const { synthese, enonces } = voixDuNavigateur();
    const contenu = document.createElement("div");
    contenu.id = "contenu";
    contenu.textContent = "Bienvenue au musée. Voici la première salle.";
    document.body.append(contenu);
    const { conteneur, demonter } = await monter(<LectureVoix />);

    await cliquer(bouton(conteneur, "Lire la page"));
    expect(synthese.speak).toHaveBeenCalled();
    expect(enonces[0].lang).toBe("fr-FR");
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
    const contenu = document.createElement("div");
    contenu.id = "contenu";
    document.body.append(contenu);
    const { conteneur } = await monter(<LectureVoix />);
    await cliquer(bouton(conteneur, "Lire la page"));
    expect(synthese.speak).not.toHaveBeenCalled();
  });
});
