import type { Base } from "../../cartes/collection";
import { reglerEnBase, type MiseReglee } from "../mise";
import { coureursDe, tirer, verifierCourse } from "./course";

/** Le joueur mise une carte de sa collection (id d'invention) sur un coureur. */
export type Pari = { carte: string; pari: string };
export type Resultat = { gagnant: string } & MiseReglee;

/**
 * Course réelle, sur la collection du joueur : le gagnant est tiré avec la graine du serveur,
 * puis la mise est réglée en base (voir `reglerEnBase` : carte retirée d'abord, Mythique refusée).
 */
export async function parier(base: Base, profilId: string, ids: string[], { carte, pari }: Pari, graine: number): Promise<Resultat> {
  const coureurs = coureursDe(ids);
  verifierCourse(coureurs);
  if (!ids.includes(pari)) throw new Error("Le pari doit porter sur un coureur de la course");

  const gagnant = tirer(coureurs, graine);
  return { gagnant, ...(await reglerEnBase(base, profilId, carte, pari === gagnant, graine)) };
}
