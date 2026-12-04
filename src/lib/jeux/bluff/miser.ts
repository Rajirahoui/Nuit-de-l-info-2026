// Mise réelle au bluff (#95), sur la collection du joueur : même règle que la course (lib/jeux/mise.ts).
import type { Base } from "../../cartes/collection";
import { reglerEnBase, type MiseReglee } from "../mise";
import { juger, type Pari } from "./bluff";

/** Le joueur mise une carte de sa collection (id d'invention) sur « vrai » ou « bluff ». */
export type MiseReelle = { carte: string; pari: Pari };
/** Sans carte misée, la manche compte pour le score : ni carte gagnée, ni carte perdue. */
export type ResultatBluff = { etaitVraie: boolean } & (MiseReglee | { gagne: boolean; carteGagnee: null; cartePerdue: null });

/**
 * Juge la manche et règle la mise en base. `etaitVraie` vient du serveur (la manche qu'il a distribuée),
 * jamais du navigateur.
 */
export async function miser(base: Base, profilId: string, etaitVraie: boolean, { carte, pari }: MiseReelle, graine: number): Promise<ResultatBluff> {
  return { etaitVraie, ...(await reglerEnBase(base, profilId, carte, juger(pari, etaitVraie), graine)) };
}
