// POST /api/ia : le guide du musée répond à la question d'un visiteur.
// Corps : { "question": "..." }. Réponse : { texte, restant } ou { erreur } (phrase lisible).
// La consigne est fixée ici, côté serveur : le navigateur n'envoie que la question,
// qui part balisée comme donnée. Les autres fonctions IA (croupier, boutique…) appellent
// demanderAClaude directement depuis leur code serveur, avec le même limiteurIA.
import { demanderAClaude, messagePourLeVisiteur, type RaisonEchec } from "../../../lib/ia/claude";
import { identifierVisiteur, limiteurIA } from "../../../lib/ia/quota";
import { listerSalles } from "../../../lib/donnees/inventions";

const salles = listerSalles()
  .map((salle) => `- ${salle.nom} : ${salle.accroche}`)
  .join("\n");

export const CONSIGNE_GUIDE = `Tu es le guide du Musée des réussites de l'Humanité, de 2006 à 2046, un musée en ligne ouvert à toutes et tous.
Le musée a 6 salles :
${salles}

Réponds en français, avec des mots simples, en 120 mots au plus, en texte simple sans Markdown (ni astérisques, ni dièses, ni listes à puces) : la réponse est affichée telle quelle et lue par les lecteurs d'écran.
Reste sur le musée, ses salles et ses inventions ; si la question sort de ce cadre, ramène gentiment le visiteur vers une salle.
N'invente pas de chiffres précis ; si tu ne sais pas, dis-le.`;

const STATUT: Record<RaisonEchec, number> = {
  "trop-long": 400,
  refus: 422,
  indisponible: 503,
  erreur: 503,
  "non-configure": 503,
};

function erreur(message: string, status: number, headers?: HeadersInit) {
  return Response.json({ erreur: message }, { status, headers });
}

async function lireQuestion(request: Request): Promise<string | undefined> {
  try {
    const corps: unknown = await request.json();
    const question = (corps as { question?: unknown })?.question;
    return typeof question === "string" && question.trim() ? question.trim() : undefined;
  } catch {
    return undefined;
  }
}

export async function POST(request: Request) {
  const question = await lireQuestion(request);
  if (!question) return erreur("Posez une question au guide.", 400);

  const quota = limiteurIA.autoriser(identifierVisiteur(request.headers));
  if (!quota.ok) {
    const secondes = Math.ceil(quota.reessayerDansMs / 1000);
    return erreur(messagePourLeVisiteur("quota"), 429, { "Retry-After": String(secondes) });
  }

  const resultat = await demanderAClaude({
    consigne: CONSIGNE_GUIDE,
    message: "Réponds à la question du visiteur sur le musée.",
    texteVisiteur: question,
  });

  if (!resultat.ok) return erreur(messagePourLeVisiteur(resultat.raison), STATUT[resultat.raison]);
  return Response.json({ texte: resultat.texte, restant: quota.restant });
}
