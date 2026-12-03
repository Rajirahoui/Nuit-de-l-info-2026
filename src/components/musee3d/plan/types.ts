// Types partagés du musée 3D (gelés par le plan front, tâche 2) : le plan (#73), l'interface (#74) et les zones les utilisent.
import type { Grade, IdSalle } from "../../../lib/donnees/inventions";

export type IdZone = "atrium" | "sante" | "espace" | "numerique" | "climat" | "defis" | "jeu" | "boutique";
export type IdJeu = "course" | "blackjack" | "jackpot" | "bluff" | "collection" | "roue";

export type ElementMusee =
  | { type: "invention"; id: string; titre: string; annee: number; grade: Grade; image: string | null; credit: string | null }
  | { type: "salle"; id: IdSalle; nom: string; accroche: string }
  | { type: "defi"; id: string; nom: string; objectif: string }
  | { type: "produit"; id: string; nom: string }
  | { type: "jeu"; id: IdJeu; nom: string };

/** `cadres` : accrochés dans l'ordre des places de la zone. `objets` : cliquables hors cadres (produits, jeux). */
export type ZonePlan = { nom: string; cadres: ElementMusee[]; objets: ElementMusee[] };
export type PlanMusee = { zones: Record<IdZone, ZonePlan> };

export type Photo = { fichier: string; auteur: string; licence: string; source: string };
