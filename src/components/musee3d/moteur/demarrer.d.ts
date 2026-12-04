// Interface du moteur (demarrer.js) : la seule porte d'entrée vers le rendu 3D.
import type { IdZone, PlanMusee } from "../plan/types";

export type RappelsMusee = {
  /** Ouvre une page de l'appli (fiche invention, produit, jeu, défi). */
  ouvrir(lien: string): void;
  /** Le visiteur entre dans une zone. */
  zone(id: IdZone): void;
  /** Part des modèles chargés, de 0 à 1. */
  progression(part: number): void;
};

export type Musee = {
  /** Va devant l'élément ; `false` si l'identifiant est inconnu. */
  allerA(id: string): boolean;
  allerZone(id: IdZone): void;
  mode(m: "photo" | "illustration"): void;
  /** Arrête la boucle, retire les écouteurs et libère le contexte WebGL. */
  arreter(): void;
};

/** Rejette si WebGL est indisponible : la vue liste reste alors accessible. */
export function demarrerMusee(canvas: HTMLCanvasElement, plan: PlanMusee, rappels: Partial<RappelsMusee>): Promise<Musee>;
