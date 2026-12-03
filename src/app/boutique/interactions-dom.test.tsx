// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CHAUSSETTES, tailleConseillee } from "../../lib/boutique/niveau2";

const texteSelonNiveau = vi.hoisted(() => vi.fn());
vi.mock("../../lib/ia/boutique/actions", () => ({ texteSelonNiveau }));

import { TexteSelonNiveau } from "./[id]/niveau";
import { ChercheurTaille } from "./_niveau2/chercheur-taille";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

async function monter(ui: ReactNode) {
  const conteneur = document.createElement("div");
  document.body.append(conteneur);
  await act(async () => createRoot(conteneur).render(ui));
  return conteneur;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("fiche à mon niveau, au clic", () => {
  it("affiche le texte réécrit pour le niveau choisi", async () => {
    texteSelonNiveau.mockResolvedValueOnce({ texte: "Un vélo simple à prendre en main.", source: "ia" });
    const page = await monter(<TexteSelonNiveau id="342976" />);
    const debutant = [...page.querySelectorAll("button")].find((b) => b.textContent === "Je débute")!;
    await act(async () => debutant.click());
    expect(texteSelonNiveau).toHaveBeenCalledWith("342976", "debutant");
    expect(debutant.getAttribute("aria-pressed")).toBe("true");
    expect(page.textContent).toContain("Un vélo simple à prendre en main.");
  });

  it("le dit, sans planter, quand la réécriture échoue", async () => {
    texteSelonNiveau.mockRejectedValueOnce(new Error("IA indisponible"));
    const page = await monter(<TexteSelonNiveau id="342976" />);
    await act(async () => [...page.querySelectorAll("button")].at(-1)!.click());
    expect(page.querySelector('[role="alert"]')?.textContent).toMatch(/Impossible d.adapter la fiche/);
  });
});

describe("chercheur de taille, au clavier", () => {
  async function chercher(valeur: string) {
    const page = await monter(<ChercheurTaille supermodelId={CHAUSSETTES} mesure="Votre pointure" />);
    const champ = page.querySelector("input")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(champ, valeur);
      champ.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => page.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    return page.querySelector('[role="status"]')!.textContent;
  }

  it("annonce la taille conseillée pour la mesure tapée", async () => {
    expect(await chercher("42")).toBe(`Taille conseillée : ${tailleConseillee(CHAUSSETTES, 42)}.`);
  });

  it("dit quand aucune taille ne correspond", async () => {
    expect(await chercher("3")).toMatch(/^Pas de taille pour cette mesure/);
  });
});
