"use server";

import { randomInt } from "node:crypto";
import { messageCarte } from "../../cartes/celebration";
import { clientServeur, joueurConnecte } from "../../supabase/serveur";
import { miseOuRefus, NON_CONNECTE, type Accepte, type Refus } from "../refus";
import { parier, type Pari, type Resultat } from "./parier";

/** `celebration` : la phrase à afficher pour une carte mythique gagnée, sinon null (l'écran n'embarque pas le musée). */
export type ResultatCourse = Accepte<Resultat & { celebration: string | null }> | Refus;

/**
 * Lance la course pour le joueur connecté : la graine est tirée ici, sur le serveur, jamais par le client.
 * Les refus attendus (`non_connecte`, `carte_absente`) reviennent comme des valeurs, pas comme des erreurs.
 */
export async function courir(ids: string[], pari: Pari): Promise<ResultatCourse> {
  const profilId = await joueurConnecte();
  if (!profilId) return NON_CONNECTE;
  const resultat = await miseOuRefus(parier(clientServeur(), profilId, ids, pari, randomInt(2 ** 31)));
  if (!resultat.ok) return resultat;
  return { ...resultat, celebration: resultat.carteGagnee ? messageCarte(resultat.carteGagnee) : null };
}
