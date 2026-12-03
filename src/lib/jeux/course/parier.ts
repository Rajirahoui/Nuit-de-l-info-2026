import { gagnerCarte, inventionDe, perdreCarte, type Base } from "../../cartes/collection";
import { carteGagnee, coureursDe, regler, tirer } from "./course";

/** Le joueur mise une carte de sa collection (id d'invention) sur un coureur. */
export type Pari = { carte: string; pari: string };
export type Resultat = { gagnant: string; gagne: boolean; carteGagnee: string | null; cartePerdue: string | null };

/**
 * Course réelle, sur la collection du joueur. La carte misée est retirée avant le tirage :
 * `carte_absente` si le joueur ne l'a pas, et impossible de la miser deux fois en même temps.
 */
export async function parier(base: Base, profilId: string, ids: string[], { carte, pari }: Pari, graine: number): Promise<Resultat> {
  const coureurs = coureursDe(ids);
  if (!ids.includes(pari)) throw new Error("Le pari doit porter sur un coureur de la course");
  const grade = inventionDe(carte).grade;

  await perdreCarte(base, profilId, carte);
  const gagnant = tirer(coureurs, graine);
  const { gagne, gain } = regler({ carte: grade, pari }, gagnant);
  if (!gagne) return { gagnant, gagne, carteGagnee: null, cartePerdue: carte };

  const nouvelle = carteGagnee(gain!, graine);
  // shortcut: deux écritures non atomiques ; si la base tombe entre les deux, la carte misée peut être perdue. Une fonction SQL unique si ça arrive.
  await gagnerCarte(base, profilId, carte);
  await gagnerCarte(base, profilId, nouvelle);
  return { gagnant, gagne, carteGagnee: nouvelle, cartePerdue: null };
}
