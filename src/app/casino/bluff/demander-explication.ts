import type { ReponseCroupier } from "../../../lib/jeux/croupier/actions";

/** L'adresse de la route (le dossier ./explication). */
export const ADRESSE_EXPLICATION = "/casino/bluff/explication";

/**
 * Demande au croupier d'expliquer la manche `jeton`, déjà jouée. Passe par une route, pas par une action serveur :
 * la réponse de Claude (3 à 30 s) ne retient ni « Carte suivante » ni la mise suivante.
 * null si le croupier n'a rien à dire (manche inconnue, réponse illisible) : le jeu continue sans explication.
 */
export async function demanderExplication(jeton: string): Promise<ReponseCroupier | null> {
  const reponse = await fetch(ADRESSE_EXPLICATION, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jeton }),
  });
  if (!reponse.ok) return null;
  const corps = (await reponse.json()) as Partial<ReponseCroupier> | null;
  if (typeof corps?.texte !== "string") return null;
  // Le badge « Croupier IA » ne s'affiche que si le serveur dit que c'est l'IA qui parle.
  return { texte: corps.texte, source: corps.source === "ia" ? "ia" : "repli" };
}
