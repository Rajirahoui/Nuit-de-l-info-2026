import { gagnerCarte, inventionDe, perdreCarte, rendreCarte, type Base } from "../../cartes/collection";
import { carteGagnee } from "../course/course";
import { couleurDe, gagne, gainDe, verifierPari, type Couleur, type PariRoulette } from "./roulette";

/** `cartePerdue` : la carte misée qui a quitté la collection (perdue, ou échangée contre une meilleure). */
export type ResultatRoulette = { tombee: number; couleur: Couleur; gagne: boolean; cartesGagnees: string[]; cartePerdue: string | null };

/**
 * Règle en base une mise sur la case `tombee` (tirée par le serveur). Comme pour la course, la carte misée est retirée d'abord :
 * `carte_absente` si le joueur ne l'a pas, donc impossible de la miser deux fois en même temps.
 */
export async function tourner(base: Base, profilId: string, pari: PariRoulette, tombee: number, graine: number): Promise<ResultatRoulette> {
  verifierPari(pari);
  const grade = inventionDe(pari.carte).grade;
  if (grade === "Mythique") throw new Error("mise_mythique");

  await perdreCarte(base, profilId, pari.carte);
  const resultat = { tombee, couleur: couleurDe(tombee) };
  if (!gagne(pari, tombee)) return { ...resultat, gagne: false, cartesGagnees: [], cartePerdue: pari.carte };

  const gain = gainDe(pari, grade);
  const cartesGagnees = Array.from({ length: gain.nombre }, (_, i) => carteGagnee(gain.grade, graine + i));
  // shortcut: écritures non atomiques, comme `reglerEnBase` ; une fonction SQL unique si une panne en plein règlement arrive.
  if (gain.garde) await rendreCarte(base, profilId, pari.carte);
  for (const carte of cartesGagnees) await gagnerCarte(base, profilId, carte);
  return { ...resultat, gagne: true, cartesGagnees, cartePerdue: gain.garde ? null : pari.carte };
}
