// Outils communs aux tests qui montent un composant dans un vrai DOM (happy-dom) : un seul endroit
// pour monter, cliquer et retrouver un bouton, plutôt que les mêmes lignes recopiées dans chaque test.
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Monte le composant dans la page ; `rendre` le rend à nouveau (props ou contexte changés), `demonter` le retire. */
export async function monter(ui: ReactNode) {
  const conteneur = document.createElement("div");
  document.body.append(conteneur);
  const racine = createRoot(conteneur);
  await act(async () => racine.render(ui));
  return {
    conteneur,
    rendre: (suite: ReactNode) => act(async () => racine.render(suite)),
    demonter: () => act(async () => racine.unmount()),
  };
}

export const cliquer = (element: Element | null) => act(async () => (element as HTMLElement).click());

/** Le bouton qui porte exactement ce texte, ou null. */
export const bouton = (racine: Element, texte: string) =>
  [...racine.querySelectorAll("button")].find((b) => b.textContent === texte) ?? null;

/** Tape une valeur dans un champ contrôlé par React (le setter natif, puis l'événement que React écoute). */
export function saisir(champ: HTMLInputElement, valeur: string) {
  return act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(champ, valeur);
    champ.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

/** Envoie le formulaire comme le ferait la touche Entrée. */
export const envoyer = (formulaire: HTMLFormElement) =>
  act(async () => {
    formulaire.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });

/** Une touche du clavier, qui remonte jusqu'au document. */
export const taper = (cible: EventTarget, touche: string) =>
  act(async () => {
    cible.dispatchEvent(new KeyboardEvent("keydown", { key: touche, bubbles: true }));
  });
