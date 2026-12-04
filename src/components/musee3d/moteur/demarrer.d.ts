// Interface du moteur (demarrer.js) : la seule porte d'entrée vers le rendu 3D.
import type { IdZone, PlanMusee } from "../plan/types";

export type RappelsMusee = {
  /** Ouvre une page de l'appli (fiche invention, produit, jeu, défi). */
  ouvrir(lien: string): void;
  /** Le visiteur entre dans une zone. */
  zone(id: IdZone): void;
  /** Part des modèles 3D chargés (ou en échec), de 0 à 1 : appelé à chaque modèle, puis avec 1 à la fin. Plus rien après `arreter()`. */
  progression(part: number): void;
};

export type Musee = {
  /**
   * Va devant l'élément quand il est accroché sous cet identifiant, sinon à l'entrée de la zone
   * où le plan le range ; `false` si l'identifiant est inconnu du musée et du plan (ou si la 3D n'a pas démarré).
   */
  allerA(id: string): boolean;
  allerZone(id: IdZone): void;
  /** Réapplique les images des tableaux ; une seule image par tableau pour l'instant, les deux modes donnent le même rendu. */
  mode(m: "photo" | "illustration"): void;
  /**
   * Arrête la boucle, retire tous les écouteurs et les étiquettes de porte, rend la mémoire GPU de la scène
   * (géométries, matériaux, textures, passes). Le contexte WebGL du canvas est gardé : le même canvas peut redémarrer.
   * Sans effet au deuxième appel.
   */
  arreter(): void;
};

/**
 * Ne rejette pas quand la 3D est indisponible (pas de WebGL, démarrage interrompu) : la vue liste est alors ouverte,
 * `allerA` répond `false` et `arreter()` retire quand même les écouteurs de la vue liste.
 */
export function demarrerMusee(canvas: HTMLCanvasElement, plan: PlanMusee, rappels: Partial<RappelsMusee>): Promise<Musee>;
