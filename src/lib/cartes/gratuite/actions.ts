"use server";

import { randomInt } from "node:crypto";
import { clientServeur, joueurConnecte } from "../../supabase/serveur";
import { carteGratuite, intervalleSecondes, tirerCarteGratuite } from "./gratuite";

/** Tire la carte gratuite du joueur connecté et renvoie son id d'invention. Erreurs : `non_connecte`, `trop_tot`. */
export async function prendreCarteGratuite(): Promise<string> {
  const profilId = await joueurConnecte();
  if (!profilId) throw new Error("non_connecte");
  const carte = carteGratuite(randomInt(1_000_000) / 1_000_000, randomInt(2 ** 31));
  await tirerCarteGratuite(clientServeur(), profilId, carte, intervalleSecondes(process.env.INTERVALLE_CARTE_GRATUITE));
  return carte;
}
