// Jackpot de parcours : trois rouleaux (salle, époque, thème) composent une visite surprise.
// Le « thème » est le grade de la carte (pas de champ thème dans les données).
// Le grade vient de cartes/grades, sans données : la machine (écran) n'embarque pas le JSON du musée (GreenSkill #30).
import { gradeDe } from "../../cartes/grades";
import type { Grade, IdSalle, Invention } from "../../donnees/inventions";

export const SALLES_ROULEAU: IdSalle[] = ["sante", "climat", "espace", "numerique", "sport", "societe"];
export const EPOQUES_ROULEAU: number[] = [2000, 2010, 2020, 2030, 2040];
// Pas de Mythique : c'est une carte hors échelle, jamais tirée au jackpot.
export const THEMES_ROULEAU: Grade[] = ["Commune", "Rare", "Épique", "Légendaire"];

/** Ce que le jackpot utilise d'une invention : le navigateur ne reçoit rien de plus (GreenSkill #30). */
export type CarteJackpot = Pick<Invention, "id" | "titre" | "annee" | "salle" | "impact" | "mythique">;

export function carteDeJackpot({ id, titre, annee, salle, impact, mythique }: CarteJackpot): CarteJackpot {
  return mythique ? { id, titre, annee, salle, impact, mythique } : { id, titre, annee, salle, impact };
}

export type Rouleaux = {
  salle: IdSalle;
  epoque: number;
  theme: Grade;
};

export type Resultat = {
  gagnant: boolean;
  visite: CarteJackpot[];
};

/** Arrondit l'année à la décennie inférieure : 2019 → 2010. */
export function decennie(annee: number): number {
  return Math.floor(annee / 10) * 10;
}

/** Choisit une valeur dans une liste à partir d'un nombre dans [0, 1). */
function choisir<T>(liste: readonly T[], hasard: number): T {
  return liste[Math.floor(hasard * liste.length)];
}

/** Tire les trois rouleaux. `hasard` renvoie un nombre dans [0, 1), passé en paramètre pour les tests. */
export function tirerRouleaux(hasard: () => number): Rouleaux {
  return {
    salle: choisir(SALLES_ROULEAU, hasard()),
    epoque: choisir(EPOQUES_ROULEAU, hasard()),
    theme: choisir(THEMES_ROULEAU, hasard()),
  };
}

/**
 * Le jackpot gagne si la combinaison touche au moins une invention du musée.
 * La visite est la liste de ces inventions, triée par année.
 */
export function jackpot(musee: CarteJackpot[], rouleaux: Rouleaux): Resultat {
  const visite = musee
    .filter(
      (i) =>
        i.salle === rouleaux.salle &&
        decennie(i.annee) === rouleaux.epoque &&
        gradeDe(i) === rouleaux.theme,
    )
    .sort((a, b) => a.annee - b.annee);

  return { gagnant: visite.length > 0, visite };
}
