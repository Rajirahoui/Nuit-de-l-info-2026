// Outils partagés des tests d'écran du casino (happy-dom) : afficher un composant, lire son texte, appuyer sur un bouton.
// Un seul endroit pour ce code : les fichiers de test sont comptés comme du code par l'analyse de duplication.
import { act, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, vi } from "vitest";
import { ARRETS_MS } from "../../../lib/jeux/machine-404/machine-404";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

/** Laisse les rouleaux d'une machine à sous s'arrêter. Le test doit avoir appelé `vi.useFakeTimers()`. */
export const laisserTourner = () => act(async () => void vi.advanceTimersByTime(ARRETS_MS.at(-1)!));

export type Ecran = {
  conteneur: HTMLDivElement;
  texte: () => string;
  /** Le bouton qui porte exactement ce libellé. */
  bouton: (libelle: string) => HTMLButtonElement;
  appuyer: (libelle: string) => Promise<void>;
};

export async function afficher(element: ReactElement): Promise<Ecran> {
  const conteneur = document.createElement("div");
  document.body.append(conteneur);
  await act(async () => createRoot(conteneur).render(element));
  // Un libellé absent donne `undefined` : le test échoue alors sur `.click()` ou `.disabled`, avec le libellé dans la pile.
  const bouton = (libelle: string) => [...conteneur.querySelectorAll("button")].find((b) => b.textContent === libelle) as HTMLButtonElement;
  return {
    conteneur,
    texte: () => String(conteneur.textContent),
    bouton,
    appuyer: async (libelle) => act(async () => bouton(libelle).click()),
  };
}
