// Mise réelle au bluff (#95), sur la collection du joueur, sur le modèle de la course (course/parier.ts).
import { gagnerCarte, inventionDe, perdreCarte, type Base } from "../../cartes/collection";
import { carteGagnee } from "../course/course";
import { estAuMusee, regler, type Pari } from "./bluff";

/** Le joueur mise une carte de sa collection (id d'invention) sur « vrai » ou « bluff ». */
export type MiseReelle = { carte: string; pari: Pari };
export type ResultatBluff = { etaitVraie: boolean; gagne: boolean; carteGagnee: string | null; cartePerdue: string | null };

/**
 * Juge la manche et règle la mise en base. La carte misée est retirée avant de juger :
 * `carte_absente` si le joueur ne l'a pas, et impossible de la miser deux fois en même temps.
 * Gagné : il garde sa carte et en gagne une du grade au-dessus. Perdu : la carte misée reste sur la table.
 */
export async function miser(base: Base, profilId: string, titre: string, { carte, pari }: MiseReelle, graine: number): Promise<ResultatBluff> {
  const grade = inventionDe(carte).grade;
  if (grade === "Mythique") throw new Error("mise_mythique");

  await perdreCarte(base, profilId, carte);
  const etaitVraie = estAuMusee(titre);
  const { gagne, gain } = regler({ carte: grade, pari }, etaitVraie);
  if (!gagne) return { etaitVraie, gagne, carteGagnee: null, cartePerdue: carte };

  const nouvelle = carteGagnee(gain!, graine);
  // shortcut: deux écritures non atomiques, comme la course ; une fonction SQL unique si la base tombe entre les deux.
  await gagnerCarte(base, profilId, carte);
  await gagnerCarte(base, profilId, nouvelle);
  return { etaitVraie, gagne, carteGagnee: nouvelle, cartePerdue: null };
}
