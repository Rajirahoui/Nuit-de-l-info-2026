import type { Grade } from "../../donnees/inventions";
import { carteGagnee } from "../../jeux/course/course";
import { appeler, inventionDe, type Base } from "../collection";

/** Taux de la carte gratuite, en %. Pas de Mythique : réservée aux cartes Claude et CGI. */
const TAUX: [Grade, number][] = [
  ["Commune", 60],
  ["Rare", 25],
  ["Épique", 10],
  ["Légendaire", 5],
];

/** Le grade tiré, pour un hasard dans [0, 1). */
export function gradeGratuit(hasard: number): Grade {
  let seuil = 0; // en entiers : 0,95 - 0,6 - 0,25 - 0,1 n'est pas exact en flottant
  for (const [grade, taux] of TAUX) {
    seuil += taux;
    if (hasard * 100 < seuil) return grade;
  }
  return "Légendaire";
}

/** La carte tirée : un grade selon les taux, puis une invention de ce grade. */
export function carteGratuite(hasard: number, graine: number): string {
  return carteGagnee(gradeGratuit(hasard), graine);
}

/** Intervalle entre deux tirages, lu dans la config (`INTERVALLE_CARTE_GRATUITE` en secondes, 60 pour la démo). 24 h par défaut. */
export function intervalleSecondes(config: string | undefined): number {
  const brut = config?.trim();
  if (!brut) return 86_400; // absente ou vide (`INTERVALLE_CARTE_GRATUITE=` du .env.example) : le défaut
  const secondes = Number(brut);
  if (!Number.isInteger(secondes) || secondes <= 0) throw new Error("intervalle de la carte gratuite invalide");
  return secondes;
}

/** Donne la carte si l'intervalle est écoulé. Erreur `trop_tot` sinon : ni carte, ni tirage consommé. */
export async function tirerCarteGratuite(base: Base, profilId: string, inventionId: string, intervalle: number) {
  inventionDe(inventionId);
  return appeler(base, "tirer_carte_gratuite", { p_profil: profilId, p_invention: inventionId, p_intervalle: intervalle });
}
