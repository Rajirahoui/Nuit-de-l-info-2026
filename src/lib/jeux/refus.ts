// Refus attendus d'une mise (course, bluff). Ils reviennent au navigateur comme des valeurs :
// en production, le message d'une erreur levée par une action serveur est remplacé par un texte générique,
// l'écran ne pourrait donc pas dire « tu n'as plus cette carte ».
// Ce fichier ne contient que des types et du texte : un écran peut l'importer sans rien embarquer d'autre.

/**
 * Communs aux jeux à mise ; `manche_terminee` et `trop_de_mises` sont propres au bluff (manche déjà jouée ou expirée,
 * joueur trop rapide) ; `mise_refusee` couvre une mise que l'écran ne propose jamais (pari incomplet, carte Mythique).
 */
export type CodeRefus = "non_connecte" | "carte_absente" | "manche_terminee" | "trop_de_mises" | "mise_refusee";
export type Refus = { ok: false; code: CodeRefus };
export type Accepte<T> = T & { ok: true };

export const NON_CONNECTE: Refus = { ok: false, code: "non_connecte" };
export const MANCHE_TERMINEE: Refus = { ok: false, code: "manche_terminee" };
export const TROP_DE_MISES: Refus = { ok: false, code: "trop_de_mises" };
export const MISE_REFUSEE: Refus = { ok: false, code: "mise_refusee" };

/** Ce que l'écran dit pour chaque refus : une seule table pour la course et le bluff. */
export const MESSAGES_REFUS: Record<CodeRefus, string> = {
  non_connecte: "Connecte-toi pour miser une carte de ta collection.",
  carte_absente: "Tu n'as plus cette carte : choisis-en une autre.",
  manche_terminee: "Cette carte n'est plus en jeu : le croupier t'en distribue une autre.",
  trop_de_mises: "Tu mises très vite : le croupier fait une pause. Reviens dans quelques minutes.",
  mise_refusee: "Cette mise n'est pas possible : choisis une autre carte ou un autre pari.",
};

/** Le résultat de la mise, ou le refus `carte_absente` si le joueur n'a pas la carte. Toute autre erreur reste une panne. */
export async function miseOuRefus<T extends object>(mise: Promise<T>): Promise<Accepte<T> | Refus> {
  try {
    return { ...(await mise), ok: true };
  } catch (erreur) {
    if (erreur instanceof Error && erreur.message === "carte_absente") return { ok: false, code: "carte_absente" };
    throw erreur;
  }
}
