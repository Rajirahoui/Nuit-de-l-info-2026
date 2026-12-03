"use server";

import { randomInt } from "node:crypto";
import { clientServeur, joueurConnecte } from "../../supabase/serveur";
import { cotes, coureursDe, type Cote } from "./course";
import { parier, type Pari, type Resultat } from "./parier";

/** Cotes à afficher avant la mise. */
export async function preparerCourse(ids: string[]): Promise<Cote[]> {
  return cotes(coureursDe(ids));
}

/** Lance la course pour le joueur connecté : la graine est tirée ici, sur le serveur, jamais par le client. */
export async function courir(ids: string[], pari: Pari): Promise<Resultat> {
  const profilId = await joueurConnecte();
  if (!profilId) throw new Error("non_connecte");
  return parier(clientServeur(), profilId, ids, pari, randomInt(2 ** 31));
}
