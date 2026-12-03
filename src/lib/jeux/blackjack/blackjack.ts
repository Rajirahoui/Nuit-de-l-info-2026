// Blackjack des dates : on pioche des inventions, la valeur d'une carte est l'écart
// d'années avec la carte précédente, et la partie est perdue au-delà de 21.
import type { Invention } from "@/lib/donnees/inventions";

export const SEUIL = 21;

/** Ce que le jeu utilise d'une invention : le navigateur ne reçoit rien de plus (GreenSkill #30). */
export type CarteBlackjack = Pick<Invention, "id" | "titre" | "annee">;

export function carteDeBlackjack({ id, titre, annee }: CarteBlackjack): CarteBlackjack {
  return { id, titre, annee };
}

export type EtatPartie = "en-cours" | "perdu" | "termine";

export type Partie = {
  /** Cartes posées, dans l'ordre de pioche. */
  cartes: CarteBlackjack[];
  /** Cartes restantes à piocher. */
  pioche: CarteBlackjack[];
  /** Somme des écarts d'années entre cartes successives. */
  total: number;
  etat: EtatPartie;
};

/** Démarre une partie : la première carte pose le départ, le total est à 0. */
export function nouvellePartie(cartes: CarteBlackjack[]): Partie {
  if (cartes.length === 0) {
    throw new Error("Une partie a besoin d'au moins une carte.");
  }
  const [premiere, ...pioche] = cartes;
  return { cartes: [premiere], pioche, total: 0, etat: "en-cours" };
}

/** Pioche la carte suivante. Une partie qui n'est plus en cours ne bouge pas. */
export function tirer(partie: Partie): Partie {
  if (partie.etat !== "en-cours") return partie;
  if (partie.pioche.length === 0) return { ...partie, etat: "termine" };

  const [suivante, ...restantes] = partie.pioche;
  const derniere = partie.cartes[partie.cartes.length - 1];
  const total = partie.total + Math.abs(suivante.annee - derniere.annee);

  return {
    cartes: [...partie.cartes, suivante],
    pioche: restantes,
    total,
    etat: total > SEUIL ? "perdu" : "en-cours",
  };
}

/** Arrête la partie avec le total courant. */
export function rester(partie: Partie): Partie {
  if (partie.etat !== "en-cours") return partie;
  return { ...partie, etat: "termine" };
}

/**
 * Mélange une copie du tableau (Fisher-Yates). `hasard` renvoie un nombre dans [0, 1) :
 * on le passe en paramètre pour que le résultat soit reproductible dans les tests.
 */
export function melanger<T>(cartes: T[], hasard: () => number): T[] {
  const copie = [...cartes];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}
