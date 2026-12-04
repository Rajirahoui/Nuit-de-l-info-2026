// La règle commune aux jeux où l'on mise une carte (course, bluff) :
// gagné, on garde la carte misée et on gagne une carte du grade au-dessus ; perdu, la carte misée est perdue.
import { gagnerCarte, inventionDe, perdreCarte, rendreCarte, type Base } from "../cartes/collection";
import { gradeSuperieur } from "../cartes/grades";
import { carteGagnee } from "./course/course";

export type MiseReglee =
  | { gagne: true; carteGagnee: string; cartePerdue: null }
  | { gagne: false; carteGagnee: null; cartePerdue: string };

/**
 * Règle en base une mise dont on connaît l'issue. La carte misée est retirée d'abord :
 * `carte_absente` si le joueur ne l'a pas, et impossible de la miser deux fois en même temps.
 * Une Mythique ne se mise pas (`mise_mythique`) : l'écran ne la propose pas, mais l'action est publique.
 */
export async function reglerEnBase(base: Base, profilId: string, carte: string, gagne: boolean, graine: number): Promise<MiseReglee> {
  const grade = inventionDe(carte).grade;
  if (grade === "Mythique") throw new Error("mise_mythique");

  await perdreCarte(base, profilId, carte);
  if (!gagne) return { gagne, carteGagnee: null, cartePerdue: carte };

  const nouvelle = carteGagnee(gradeSuperieur(grade), graine);
  // shortcut: deux écritures non atomiques ; si la base tombe entre les deux, la carte misée peut être perdue. Une fonction SQL unique si ça arrive.
  await rendreCarte(base, profilId, carte);
  await gagnerCarte(base, profilId, nouvelle);
  return { gagne, carteGagnee: nouvelle, cartePerdue: null };
}
