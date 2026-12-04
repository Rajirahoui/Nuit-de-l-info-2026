// POST /casino/bluff/explication : le croupier explique une manche déjà jouée.
// Corps : { "jeton": "..." }. Réponse : { texte, source } ou 404 si la manche est inconnue, pas encore répondue ou déjà expliquée.
// Une route plutôt qu'une action serveur : Next envoie les actions d'un joueur une par une, et Claude met 3 à 30 s
// à répondre ; ici l'explication arrive quand elle peut, sans retenir « Carte suivante » ni la mise suivante.
// Le navigateur n'envoie que le jeton : la carte et la vérité sont celles que le serveur a gardées.
import { expliquerManche } from "../../../../lib/jeux/bluff/expliquer";

async function lireJeton(requete: Request): Promise<unknown> {
  try {
    return ((await requete.json()) as { jeton?: unknown } | null)?.jeton;
  } catch {
    return undefined;
  }
}

export async function POST(requete: Request) {
  const reponse = await expliquerManche(await lireJeton(requete), requete.headers);
  if (!reponse) return Response.json({ erreur: "Cette manche ne peut pas être expliquée." }, { status: 404 });
  return Response.json(reponse);
}
