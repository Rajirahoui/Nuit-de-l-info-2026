"use server";

import { randomInt } from "node:crypto";
import { clientServeur, joueurConnecte } from "../../supabase/serveur";
import { miseOuRefus, NON_CONNECTE, type Accepte, type Refus } from "../refus";
import { CASES, type PariRoulette } from "./roulette";
import { tourner, type ResultatRoulette } from "./tourner";

/**
 * Lance la bille pour le joueur connecté : la case et la graine des cartes sont tirées ici, sur le serveur.
 * Les refus attendus (`non_connecte`, `carte_absente`) reviennent comme des valeurs, comme à la course.
 */
export async function lancerBille(pari: PariRoulette): Promise<Accepte<ResultatRoulette> | Refus> {
  const profilId = await joueurConnecte();
  if (!profilId) return NON_CONNECTE;
  return miseOuRefus(tourner(clientServeur(), profilId, pari, randomInt(CASES), randomInt(2 ** 31)));
}
