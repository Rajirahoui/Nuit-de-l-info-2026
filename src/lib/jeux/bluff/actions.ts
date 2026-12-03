"use server";

import { randomInt } from "node:crypto";
import { GRADES } from "../../cartes/grades";
import { chercher } from "../../donnees/inventions";
import type { Reglement } from "../course/course";
import { BLUFFS, estAuMusee, regler, tirerManche, type CarteBluff, type MiseBluff } from "./bluff";
import { fabriquerBluff, type Demandeur } from "./ia";

const VRAIES: CarteBluff[] = chercher({});
const PARIS = ["vrai", "bluff"];
const TITRE_MAX = 80;

// shortcut: pas encore d'IA, les bluffs viennent du repli ; quand #14 est sur main,
// brancher `demanderAClaude` de lib/ia/claude ici (même forme que `Demandeur`).
const DEMANDEUR: Demandeur | null = null;

/** Hasard du serveur, jamais du client. */
function hasard(): number {
  return randomInt(2 ** 31) / 2 ** 31;
}

/** Une carte à juger. La vérité reste ici : seul le titre permet de la retrouver au moment de répondre. */
export async function nouvelleManche(): Promise<CarteBluff> {
  const manche = tirerManche(VRAIES, BLUFFS, hasard);
  if (manche.estVraie || !DEMANDEUR) return manche.carte;
  return (await fabriquerBluff(DEMANDEUR, hasard)).carte;
}

/** Juge la réponse du visiteur et règle sa mise. */
export async function repondre(titre: string, mise: MiseBluff): Promise<Reglement & { etaitVraie: boolean }> {
  if (typeof titre !== "string" || titre.trim() === "" || titre.length > TITRE_MAX) throw new Error("titre invalide");
  if (!PARIS.includes(mise.pari)) throw new Error("Le pari doit être « vrai » ou « bluff »");
  if (!GRADES.includes(mise.carte)) throw new Error("La carte misée n'est pas un grade connu");
  // shortcut: comme la course, ne vérifie pas que le joueur possède la carte misée et n'écrit rien en base
  const etaitVraie = estAuMusee(titre);
  return { ...regler(mise, etaitVraie), etaitVraie };
}
