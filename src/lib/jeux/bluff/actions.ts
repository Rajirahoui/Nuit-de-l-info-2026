"use server";

import { randomInt } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { chercher } from "../../donnees/inventions";
import { BLUFFS, estAuMusee, juger, tirerManche, type CarteBluff, type Pari } from "./bluff";
import { connexionIA, demanderAClaude } from "../../ia/claude";
import { identifierVisiteur, limiteurIA } from "../../ia/quota";
import { clientServeur, joueurConnecte } from "../../supabase/serveur";
import type { ReponseCroupier } from "../croupier/actions";
import { demandeExplicationBluff, explicationBluffDeRepli } from "./explication";
import { creerReserve, fabriquerBluff } from "./ia";
import { miser, type ResultatBluff } from "./miser";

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

function verifierTitre(titre: unknown): asserts titre is string {
  if (typeof titre !== "string" || titre.trim() === "" || titre.length > TITRE_MAX) throw new Error("titre invalide");
}

/**
 * Juge la réponse du visiteur. Avec une carte misée (id d'invention de sa collection), la mise est réelle :
 * le joueur doit être connecté, la carte est perdue ou une carte du grade au-dessus est gagnée, en base (#95).
 * Sans carte, la manche compte seulement pour le score.
 */
export async function repondre(titre: string, pari: Pari, carte?: string): Promise<ResultatBluff> {
  verifierTitre(titre);
  if (!PARIS.includes(pari)) throw new Error("Le pari doit être « vrai » ou « bluff »");
  if (carte === undefined) {
    const etaitVraie = estAuMusee(titre);
    return { etaitVraie, gagne: juger(pari, etaitVraie), carteGagnee: null, cartePerdue: null };
  }
  if (typeof carte !== "string" || carte === "") throw new Error("carte invalide");
  const profilId = await joueurConnecte();
  if (!profilId) throw new Error("non_connecte");
  return miser(clientServeur(), profilId, titre, { carte, pari }, randomInt(2 ** 31));
}

/** Après la révélation : le croupier explique, avec Claude si possible, sinon avec le texte de repli. */
export async function expliquer(carte: CarteBluff): Promise<ReponseCroupier> {
  verifierTitre(carte?.titre);
  const etaitVraie = estAuMusee(carte.titre);
  const propre: CarteBluff = { titre: carte.titre, annee: Number(carte.annee) || 0, salle: carte.salle, texte: String(carte.texte ?? "") };
  const repli = explicationBluffDeRepli(propre, etaitVraie);
  try {
    if (!limiteurIA.autoriser(identifierVisiteur(await headers())).ok) return { texte: repli, source: "repli" };
  } catch {
    return { texte: repli, source: "repli" }; // hors requête (tests)
  }
  const resultat = await demanderAClaude(demandeExplicationBluff(propre, etaitVraie));
  return resultat.ok && resultat.texte.trim() ? { texte: resultat.texte.trim(), source: "ia" } : { texte: repli, source: "repli" };
}
