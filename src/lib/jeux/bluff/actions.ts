"use server";

import { randomInt } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { messageCarte } from "../../cartes/celebration";
import { cartesMisables, type CarteMisable } from "../../cartes/collection";
import { chercher } from "../../donnees/inventions";
import { BLUFFS, juger, tirerManche, type CarteBluff, type Pari } from "./bluff";
import { connexionIA, demanderAClaude } from "../../ia/claude";
import { identifierVisiteur, limiteurIA } from "../../ia/quota";
import { clientServeur, clientVisiteur, joueurConnecte } from "../../supabase/serveur";
import { MANCHE_TERMINEE, miseOuRefus, NON_CONNECTE, TROP_DE_MISES, type Accepte, type Refus } from "../refus";
import { creerReserve, fabriquerBluff } from "./ia";
import { limiteurMises } from "./limite";
import { manchesDuServeur } from "./manches";
import { miser, type ResultatBluff } from "./miser";

/** Ce que reçoit le navigateur : la carte à juger et le jeton de la manche. La vérité reste sur le serveur. */
export type MancheServie = { jeton: string; carte: CarteBluff };
/**
 * `celebration` : la phrase à afficher pour une carte mythique gagnée, sinon null.
 * `cartes` : les cartes misables du joueur après la mise ; null sans mise, ou si la collection n'a pas pu être relue.
 */
export type ReponseBluff = Accepte<ResultatBluff & { celebration: string | null; cartes: CarteMisable[] | null }> | Refus;

const VRAIES: CarteBluff[] = chercher({});
const PARIS = ["vrai", "bluff"];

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
      // Réserve pleine ou déjà en cours de remplissage : rien ne sera généré, on ne dépense pas le quota du visiteur.
      if (reserve.aBesoin() && limiteurIA.autoriser(visiteur).ok) await reserve.remplir();
    });
  } catch {
    // pas de requête en cours : pas de remplissage
  }
}

async function tirerCarte(): Promise<{ carte: CarteBluff; estVraie: boolean }> {
  const manche = tirerManche(VRAIES, BLUFFS, hasard);
  if (manche.estVraie) return manche;
  await planifierRemplissage();
  // Bluff de l'IA s'il y en a un de prêt, sinon bluff écrit à la main : la réponse est aussi rapide dans les deux cas.
  return { carte: reserve.prendre() ?? manche.carte, estVraie: false };
}

/** Distribue une carte à juger. Le serveur garde la manche (carte et vérité) ; le navigateur n'a que la carte et un jeton. */
export async function nouvelleManche(): Promise<MancheServie> {
  const { carte, estVraie } = await tirerCarte();
  return { jeton: manchesDuServeur().ouvrir(carte, estVraie), carte };
}

/** Les cartes misables du joueur, relues après la mise. null si la lecture échoue : l'écran rafraîchit alors la page. */
async function cartesDuJoueur(): Promise<CarteMisable[] | null> {
  try {
    const { data } = await (await clientVisiteur()).from("collection").select("invention_id, quantite");
    return data ? cartesMisables(data) : null;
  } catch {
    return null;
  }
}

/** Sans carte misée : la manche est jugée pour le score, rien ne bouge en base. */
function repondrePourLeScore(jeton: string, pari: Pari): ReponseBluff {
  const manches = manchesDuServeur();
  const manche = manches.prendre(jeton);
  if (!manche) return MANCHE_TERMINEE;
  manches.conclure(jeton);
  const etaitVraie = manche.estVraie;
  return { ok: true, etaitVraie, gagne: juger(pari, etaitVraie), carteGagnee: null, cartePerdue: null, celebration: null, cartes: null };
}

/** Avec une carte misée : joueur connecté, limite de mises, puis la mise est réglée en base (#95). */
async function repondreAvecMise(jeton: string, pari: Pari, carte: string): Promise<ReponseBluff> {
  const profilId = await joueurConnecte();
  if (!profilId) return NON_CONNECTE;
  const manches = manchesDuServeur();
  const manche = manches.prendre(jeton);
  if (!manche) return MANCHE_TERMINEE;
  // Tant que la mise n'est pas réglée, la manche est « en jeu » : ni rejouable, ni explicable. Refus ou panne : on la rend.
  let reglee = false;
  try {
    if (!limiteurMises.autoriser(profilId).ok) return TROP_DE_MISES;
    const resultat = await miseOuRefus(miser(clientServeur(), profilId, manche.estVraie, { carte, pari }, randomInt(2 ** 31)));
    if (!resultat.ok) return resultat;
    reglee = true;
    const celebration = resultat.carteGagnee ? messageCarte(resultat.carteGagnee) : null;
    return { ...resultat, celebration, cartes: await cartesDuJoueur() };
  } finally {
    if (reglee) manches.conclure(jeton);
    else manches.rendre(jeton);
  }
}

/**
 * Juge la réponse du visiteur à la manche que le serveur a distribuée (`jeton`) : une manche ne se joue qu'une fois.
 * Avec une carte misée (id d'invention de sa collection), la mise est réelle : le joueur doit être connecté,
 * la carte est perdue ou une carte du grade au-dessus est gagnée, en base (#95). Sans carte, la manche compte
 * seulement pour le score.
 * Les refus attendus (`non_connecte`, `carte_absente`, `manche_terminee`, `trop_de_mises`) reviennent comme des valeurs.
 * Une mise refusée ne consomme pas la manche : le joueur peut répondre à nouveau.
 */
export async function repondre(jeton: string, pari: Pari, carte?: string): Promise<ReponseBluff> {
  if (!PARIS.includes(pari)) throw new Error("Le pari doit être « vrai » ou « bluff »");
  if (carte === undefined) return repondrePourLeScore(jeton, pari);
  if (typeof carte !== "string" || carte === "") throw new Error("carte invalide");
  return repondreAvecMise(jeton, pari, carte);
}
