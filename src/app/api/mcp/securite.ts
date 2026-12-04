// Sécurité du serveur MCP (issue #28) : jeton pour les tools qui écrivent, modération des textes
// proposés, longueurs maximales, texte des visiteurs balisé comme donnée pour l'IA (#92),
// et code de confirmation signé avant toute écriture (#91).
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

type Env = Record<string, string | undefined>;

/** Longueurs maximales des champs libres, à utiliser dans les schémas zod des tools (#27). */
export const LIMITES = { titre: 80, texte: 600, theme: 80, motCle: 80 } as const;

/** Un jeton plus court serait devinable : le serveur le traite comme absent. */
const JETON_MIN = 24;

function empreinte(texte: string): Buffer {
  return createHash("sha256").update(texte).digest();
}

/**
 * Vrai si la requête porte `Authorization: Bearer <MCP_JETON>`.
 * Sans `MCP_JETON` (ou trop court) côté serveur, l'écriture est fermée pour tout le monde.
 * Comparaison à temps constant sur les empreintes : pas d'indice sur la longueur ni le contenu.
 */
export function jetonValide(requete: Request, env: Env = process.env): boolean {
  const attendu = env.MCP_JETON?.trim();
  if (!attendu || attendu.length < JETON_MIN) return false;
  const [schema, recu] = (requete.headers.get("authorization") ?? "").split(" ");
  if (schema !== "Bearer" || !recu) return false;
  return timingSafeEqual(empreinte(recu), empreinte(attendu));
}

type ResultatOutil = { content: { type: "text"; text: string }[]; isError?: boolean };

/**
 * Garde d'un tool qui écrit : sans jeton valide, l'action n'est jamais exécutée.
 * Usage (#27) : `registerTool("proposer_invention", config, ecriture(options.ecritureAutorisee, async (args) => …))`.
 */
export function ecriture<A>(autorise: boolean, action: (args: A) => Promise<ResultatOutil>) {
  return async (args: A): Promise<ResultatOutil> => {
    if (!autorise) {
      return {
        content: [
          {
            type: "text",
            text: "Cet outil écrit dans le musée : il demande un jeton (en-tête Authorization: Bearer). Les outils de lecture restent ouverts.",
          },
        ],
        isError: true,
      };
    }
    return action(args);
  };
}

export type Moderation = { ok: true } | { ok: false; raison: string };

const LIEN = /(https?:\/\/|www\.)\S+/i;
const BALISE_HTML = /<\/?[a-z][^>]*>/i;
const COURRIEL = /[\w.%+-]+@(?:[\w-]+\.)+[a-z]{2,}/i;
const TELEPHONE = /(\+\d{1,3}[ .]?)?\d([ .-]?\d{2}){4}/;

/**
 * Modération avant enregistrement d'un texte proposé : il reste « en attente » ensuite (#27),
 * jamais publié seul. Les raisons sont écrites pour être renvoyées telles quelles à l'IA.
 */
export function moderer(texte: string, max: number): Moderation {
  const propre = texte.trim();
  if (propre.length === 0) return { ok: false, raison: "Le texte est vide." };
  if (propre.length > max) return { ok: false, raison: `Le texte dépasse ${max} caractères.` };
  if (LIEN.test(propre)) return { ok: false, raison: "Les liens ne sont pas acceptés dans une proposition." };
  if (BALISE_HTML.test(propre)) return { ok: false, raison: "Les balises HTML ne sont pas acceptées." };
  if (COURRIEL.test(propre) || TELEPHONE.test(propre)) {
    return { ok: false, raison: "Pas de coordonnées personnelles (e-mail, téléphone) : le musée est public." };
  }
  const lettres = propre.replace(/[^\p{L}]/gu, "");
  if (lettres.length >= 10 && lettres === lettres.toUpperCase()) {
    return { ok: false, raison: "Le texte est tout en majuscules : réécris-le normalement." };
  }
  return { ok: true };
}

const BALISE_VISITEUR = /<\s*(?:\/\s*)?texte_visiteur\s*>/gi;

/**
 * Texte écrit par un visiteur, renvoyé à l'IA par un tool : balisé comme donnée, jamais comme instruction.
 * Même balise que `baliserTexteVisiteur` de lib/ia (#14).
 */
export function commeDonnee(texte: string): string {
  return `<texte_visiteur>\n${texte.replace(BALISE_VISITEUR, "[balise retirée]")}\n</texte_visiteur>`;
}

/** Durée de validité d'un code de confirmation : le temps de montrer l'aperçu et d'obtenir l'accord. */
const VALIDITE_CODE_MS = 10 * 60 * 1000;

function signer(secret: string, outil: string, args: Record<string, unknown>, expire: number): string {
  const canon = JSON.stringify([outil, expire, Object.keys(args).sort((a, b) => a.localeCompare(b)).map((cle) => [cle, args[cle]])]);
  return createHmac("sha256", secret).update(canon).digest("hex").slice(0, 32);
}

/**
 * Code qui confirme exactement ces arguments pour ce tool, valable 10 minutes (#91).
 * Signé (HMAC) avec le secret du serveur : rien à garder en mémoire, le serveur MCP est sans session.
 */
export function codeConfirmation(secret: string, outil: string, args: Record<string, unknown>, maintenant = Date.now()): string {
  const expire = maintenant + VALIDITE_CODE_MS;
  return `${expire.toString(36)}.${signer(secret, outil, args, expire)}`;
}

/** Vrai seulement pour un code intact, pas périmé, signé pour ce tool et ces arguments. */
export function codeValide(code: string, secret: string, outil: string, args: Record<string, unknown>, maintenant = Date.now()): boolean {
  const [expire36, signature] = code.split(".");
  const expire = Number.parseInt(expire36, 36);
  if (!signature || !Number.isFinite(expire) || expire < maintenant || expire > maintenant + VALIDITE_CODE_MS) return false;
  const attendue = signer(secret, outil, args, expire);
  return signature.length === attendue.length && timingSafeEqual(Buffer.from(signature), Buffer.from(attendue));
}
