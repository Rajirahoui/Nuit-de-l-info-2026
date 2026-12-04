// Règles de la roulette des inventions (#117). Aucune donnée du musée ici : l'écran peut importer ce fichier.
import type { Grade } from "../../donnees/inventions";
import { gradeSuperieur } from "../../cartes/grades";

/** Les cases 0 à 36 du cylindre de la salle de jeu 3D (`musee3d/zones/cylindre.js`) : 0 vert, impairs rouges, pairs noirs. */
export const CASES = 37;

export type Couleur = "rouge" | "noir" | "vert";
/** Une carte de la collection (id d'invention), misée sur une couleur ou sur un numéro exact. */
export type PariRoulette = { carte: string } & ({ couleur: "rouge" | "noir"; numero?: never } | { numero: number; couleur?: never });

export function couleurDe(n: number): Couleur {
  if (n === 0) return "vert";
  return n % 2 ? "rouge" : "noir";
}

export function gagne(pari: PariRoulette, tombee: number): boolean {
  return pari.numero === undefined ? couleurDe(tombee) === pari.couleur : pari.numero === tombee;
}

/**
 * Le gain d'une mise gagnante. Couleur : la carte monte d'un grade (échangée). Numéro : on la garde, plus 5 cartes.
 * Plafond Légendaire : la roulette ne donne jamais de Mythique, donc une Légendaire misée reste toujours.
 */
export function gainDe(pari: PariRoulette, grade: Grade): { grade: Grade; nombre: number; garde: boolean } {
  const superieur = gradeSuperieur(grade);
  const plafonne = superieur === "Mythique" ? "Légendaire" : superieur;
  const numero = pari.numero !== undefined;
  return { grade: plafonne, nombre: numero ? 5 : 1, garde: numero || plafonne === grade };
}

/** Le pari vient du navigateur : on le vérifie avant de toucher à la collection. */
export function verifierPari(pari: unknown): asserts pari is PariRoulette {
  const p = (pari ?? {}) as Record<string, unknown>;
  const carte = typeof p.carte === "string" && p.carte !== "";
  const couleur = p.couleur === "rouge" || p.couleur === "noir";
  const numero = Number.isInteger(p.numero) && (p.numero as number) >= 0 && (p.numero as number) < CASES;
  const lesDeux = p.couleur !== undefined && p.numero !== undefined;
  if (!carte || couleur === numero || lesDeux) throw new Error("pari_invalide");
}
