"use server";

import { randomInt } from "node:crypto";
import { clientServeur, joueurConnecte } from "../../supabase/serveur";
import { cotes, coureursDe, type Cote } from "./course";
import { parier, type Pari, type Resultat } from "./parier";

/** Cotes à afficher avant la mise. */
export async function preparerCourse(ids: string[]): Promise<Cote[]> {
  return cotes(coureursDe(ids));
}

/** Refus prévus pour le joueur : renvoyés, pas levés, car Next.js masque en production le texte des erreurs levées. */
const REFUS = ["non_connecte", "carte_absente"];
export type RefusCourse = { erreur: string };

/** Lance la course pour le joueur connecté : la graine est tirée ici, sur le serveur, jamais par le client. */
export async function courir(ids: string[], pari: Pari): Promise<Resultat | RefusCourse> {
  const profilId = await joueurConnecte();
  if (!profilId) return { erreur: "non_connecte" };
  try {
    return await parier(clientServeur(), profilId, ids, pari, randomInt(2 ** 31));
  } catch (e) {
    const code = e instanceof Error ? e.message : "";
    if (REFUS.includes(code)) return { erreur: code };
    throw e;
  }
}
