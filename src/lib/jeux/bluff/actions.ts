"use server";

import { randomInt } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { GRADES } from "../../cartes/grades";
import { chercher } from "../../donnees/inventions";
import type { Reglement } from "../course/course";
import { BLUFFS, idAuMusee, regler, tirerManche, type CarteBluff, type MiseBluff } from "./bluff";
import { connexionIA, demanderAClaude } from "../../ia/claude";
import { identifierVisiteur, limiteurIA } from "../../ia/quota";
import { creerReserve, fabriquerBluff } from "./ia";

const VRAIES: CarteBluff[] = chercher({});
const PARIS = ["vrai", "bluff"];
const TITRE_MAX = 80;

/** Hasard du serveur, jamais du client. */
function hasard(): number {
  return randomInt(2 ** 31) / 2 ** 31;
}

/** Bluffs écrits par Claude (lib/ia, #14), prêts à servir sans attente. Une réserve par instance du serveur. */
const reserve = creerReserve(() => fabriquerBluff(demanderAClaude, hasard), 5);

/**
 * Remplit la réserve après la réponse (after), dans le quota IA du visiteur.
 * Hors requête (tests) ou sans IA configurée : rien, le repli suffit.
 */
async function planifierRemplissage() {
  if (connexionIA().mode === "absente") return;
  try {
    const visiteur = identifierVisiteur(await headers());
    after(async () => {
      if (limiteurIA.autoriser(visiteur).ok) await reserve.remplir();
    });
  } catch {
    // pas de requête en cours : pas de remplissage
  }
}

/** Une carte à juger. La vérité reste ici : seul le titre permet de la retrouver au moment de répondre. */
export async function nouvelleManche(): Promise<CarteBluff> {
  const manche = tirerManche(VRAIES, BLUFFS, hasard);
  if (manche.estVraie) return manche.carte;
  await planifierRemplissage();
  // Bluff de l'IA s'il y en a un de prêt, sinon bluff écrit à la main : la réponse est aussi rapide dans les deux cas.
  return reserve.prendre() ?? manche.carte;
}

/** Juge la réponse du visiteur et règle sa mise. `invention` : la fiche à montrer, si la carte était vraie. */
export async function repondre(
  titre: string,
  mise: MiseBluff,
): Promise<Reglement & { etaitVraie: boolean; invention?: string }> {
  if (typeof titre !== "string" || titre.trim() === "" || titre.length > TITRE_MAX) throw new Error("titre invalide");
  if (!PARIS.includes(mise.pari)) throw new Error("Le pari doit être « vrai » ou « bluff »");
  if (!GRADES.includes(mise.carte)) throw new Error("La carte misée n'est pas un grade connu");
  // shortcut: comme la course, ne vérifie pas que le joueur possède la carte misée et n'écrit rien en base
  const invention = idAuMusee(titre);
  const etaitVraie = invention !== undefined;
  return { ...regler(mise, etaitVraie), etaitVraie, invention };
}
