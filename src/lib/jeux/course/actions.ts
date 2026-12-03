"use server";

import { randomInt } from "node:crypto";
import { GRADES } from "../../cartes/grades";
import { trouverInvention } from "../../donnees/inventions";
import { cotes, regler, tirer, type Cote, type Coureur, type Mise, type Reglement } from "./course";

/** Les coureurs sont relus côté serveur : le client n'envoie que des ids, jamais de stats. */
function coureursDe(ids: string[]): Coureur[] {
  if (new Set(ids).size !== ids.length) throw new Error("Coureur en double");
  return ids.map((id) => {
    const invention = trouverInvention(id);
    if (!invention) throw new Error(`Invention inconnue : ${id}`);
    return invention;
  });
}

/** Cotes à afficher avant la mise. */
export async function preparerCourse(ids: string[]): Promise<Cote[]> {
  return cotes(coureursDe(ids));
}

/** Lance la course : la graine est tirée ici, sur le serveur, jamais par le client. */
export async function courir(ids: string[], mise: Mise): Promise<Reglement & { gagnant: string }> {
  const coureurs = coureursDe(ids);
  if (!ids.includes(mise.pari)) throw new Error("Le pari doit porter sur un coureur de la course");
  if (!GRADES.includes(mise.carte)) throw new Error("La carte misée n'est pas un grade connu");
  // shortcut: ne vérifie pas que le joueur possède la carte misée et n'écrit rien en base, à brancher sur la collection de la #18
  const gagnant = tirer(coureurs, randomInt(2 ** 31));
  return { gagnant, ...regler(mise, gagnant) };
}
