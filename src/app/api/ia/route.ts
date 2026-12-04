// POST /api/ia : le guide du musée répond à la question d'un visiteur.
// Corps : { "question": "..." }, envoyé avec Content-Type: application/json, 10 000 octets au plus.
// Réponse : { texte, restant } ou { erreur } (phrase lisible).
// La consigne est fixée ici, côté serveur : le navigateur n'envoie que la question,
// qui part balisée comme donnée. Les autres fonctions IA (croupier, boutique…) appellent
// demanderAClaude directement depuis leur code serveur, avec le même limiteurIA.
import { demanderAClaude, MAX_TEXTE_VISITEUR, messagePourLeVisiteur, type RaisonEchec } from "../../../lib/ia/claude";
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

/** Une question fait 2 000 caractères au plus : au-delà de cette taille, le corps n'est même pas lu en entier. */
const CORPS_MAX_OCTETS = 10_000;

/**
 * Seul le JSON déclaré est accepté. Une page d'un autre site ne peut pas l'envoyer sans l'accord du musée
 * (le navigateur demande d'abord, et le musée ne répond pas oui) : elle ne peut donc pas faire payer
 * des appels à l'IA par ses propres visiteurs.
 */
function estDuJson(request: Request): boolean {
  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  return type === "application/json";
}

/** Le corps en texte, ou undefined s'il dépasse la taille permise : la lecture s'arrête dès le dépassement. */
async function lireCorps(request: Request): Promise<string | undefined> {
  if (Number(request.headers.get("content-length")) > CORPS_MAX_OCTETS) return undefined;
  if (!request.body) return "";
  const lecteur = request.body.getReader();
  const decodeur = new TextDecoder();
  let texte = "";
  let octets = 0;
  let morceau = await lecteur.read();
  while (!morceau.done) {
    octets += morceau.value.byteLength;
    if (octets > CORPS_MAX_OCTETS) {
      await lecteur.cancel();
      return undefined;
    }
    texte += decodeur.decode(morceau.value, { stream: true });
    morceau = await lecteur.read();
  }
  return texte + decodeur.decode();
}

function lireQuestion(corps: string): string | undefined {
  try {
    const question = (JSON.parse(corps) as { question?: unknown } | null)?.question;
    return typeof question === "string" && question.trim() ? question.trim() : undefined;
  } catch {
    return undefined;
  }
}

export async function POST(request: Request) {
  if (!estDuJson(request)) return erreur("Le guide attend une question envoyée en JSON (Content-Type: application/json).", 415);
  const corps = await lireCorps(request);
  if (corps === undefined) return erreur(messagePourLeVisiteur("trop-long"), 413);

  const question = lireQuestion(corps);
  if (!question) return erreur("Posez une question au guide.", 400);
  // Avant le quota : une question trop longue n'appelle pas Claude, elle ne doit pas coûter un essai au visiteur.
  if (question.length > MAX_TEXTE_VISITEUR) return erreur(messagePourLeVisiteur("trop-long"), STATUT["trop-long"]);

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
