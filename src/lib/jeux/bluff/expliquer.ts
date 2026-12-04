// Après la révélation (#95) : le croupier explique la manche, avec Claude si possible, sinon avec le texte de repli.
// Ce n'est pas une action serveur : la route /casino/bluff/explication l'appelle, pour que l'attente de Claude
// (3 à 30 s) ne retienne pas les actions du joueur, que Next envoie une par une.
import { demanderAClaude } from "../../ia/claude";
import { identifierVisiteur, limiteurIA } from "../../ia/quota";
import type { ReponseCroupier } from "../croupier/actions";
import { demandeExplicationBluff, explicationBluffDeRepli } from "./explication";
import { manchesDuServeur } from "./manches";

/**
 * L'explication de la manche `jeton`, à partir de la carte que le serveur a gardée (rien ne revient du navigateur).
 * null si la manche est inconnue, pas encore répondue, ou déjà expliquée : pas de vérité donnée avant la réponse.
 */
export async function expliquerManche(jeton: unknown, entetes: Headers): Promise<ReponseCroupier | null> {
  const manche = manchesDuServeur().aExpliquer(jeton);
  if (!manche) return null;
  const repli = explicationBluffDeRepli(manche.carte, manche.estVraie);
  if (!limiteurIA.autoriser(identifierVisiteur(entetes)).ok) return { texte: repli, source: "repli" };
  const resultat = await demanderAClaude(demandeExplicationBluff(manche.carte, manche.estVraie));
  return resultat.ok && resultat.texte.trim() ? { texte: resultat.texte.trim(), source: "ia" } : { texte: repli, source: "repli" };
}
