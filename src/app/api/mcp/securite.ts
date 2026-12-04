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
 * Vrai si la requête porte `Authorization: Bearer <jeton>`, avec un des jetons de `MCP_JETON`.
 * Un jeton par personne, séparés par des virgules (#122) : en retirer un ne coupe pas les autres.
 * Sans jeton (ou trop court) côté serveur, l'écriture est fermée pour tout le monde.
 * Comparaison à temps constant sur les empreintes : pas d'indice sur la longueur ni le contenu.
 */
export function jetonValide(requete: Request, env: Env = process.env): boolean {
  return jetonReconnu(requete, env) !== null;
}

/**
 * Le jeton configuré que porte la requête, ou null. C'est lui (et pas l'en-tête brut) qui sert de clé à la limite
 * d'écritures et au code de confirmation : « Bearer <jeton> 1 », « bearer <jeton> »… ne donnent pas d'autre clé.
 */
export function jetonReconnu(requete: Request, env: Env = process.env): string | null {
  const attendus = (env.MCP_JETON ?? "").split(",").map((j) => j.trim()).filter((j) => j.length >= JETON_MIN);
  // Le schéma s'écrit en toute casse (RFC 9110) : « bearer » vaut « Bearer ». Rien d'autre après le jeton.
  const mots = (requete.headers.get("authorization") ?? "").trim().split(/\s+/);
  const [schema, recu] = mots;
  if (mots.length !== 2 || schema.toLowerCase() !== "bearer" || !recu) return null;
  const trouves = attendus.map((attendu) => timingSafeEqual(empreinte(recu), empreinte(attendu)));
  return trouves.includes(true) ? attendus[trouves.indexOf(true)] : null;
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
// Un seul caractère avant « @ » suffit à reconnaître une adresse : sans « + », la recherche reste en temps linéaire.
const COURRIEL = /[\w.%+-]@(?:[\w-]+\.)+[a-z]{2,}/i;
const TELEPHONE = /(\+\d{1,3}[ .]?)?\d([ .-]?\d{2}){4}/;

// Lien écrit sans « http » ni « www » (« exemple.com », « bit.ly/x ») : un nom collé à une extension courante.
// Courte liste, en minuscules seulement : « fin.Net progrès » (point sans espace) ou « ASP.NET » ne sont pas des liens,
// et les mots français qui sont aussi des extensions (la, de, me, es, il…) n'y figurent pas.
const EXTENSION = /\.(com|net|org|fr|io|info|biz|xyz|app|dev|eu|be|ch|uk|ru|cn|ly|gg|tv|co)(?![\w-])/g;
const DANS_UN_NOM = /[\p{L}\p{N}-]/u;
/** Longueur maximale d'un nom de domaine entre deux points : inutile de remonter plus loin. */
const NOM_MAX = 63;
/** Abréviations courantes suivies d'un point : « etc.fr » n'est pas un site. */
const ABREVIATIONS = new Set(["etc", "cf", "ex", "env", "vs", "nb"]);

function contientDomaine(texte: string): boolean {
  for (const trouve of texte.matchAll(EXTENSION)) {
    let debut = trouve.index;
    while (debut > 0 && trouve.index - debut < NOM_MAX && DANS_UN_NOM.test(texte[debut - 1])) debut--;
    const nom = texte.slice(debut, trouve.index);
    // Un nom d'au moins 2 caractères : « p.com » ou « 3.5 » n'en sont pas (les sigles « R.U. » non plus).
    if (nom.length >= 2 && !ABREVIATIONS.has(nom.toLowerCase())) return true;
  }
  return false;
}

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
  // Avant les liens sans « http » : une adresse e-mail contient aussi un nom de site, mais sa raison est plus précise.
  if (COURRIEL.test(propre) || TELEPHONE.test(propre)) {
    return { ok: false, raison: "Pas de coordonnées personnelles (e-mail, téléphone) : le musée est public." };
  }
  if (contientDomaine(propre)) return { ok: false, raison: "Les liens ne sont pas acceptés dans une proposition." };
  const lettres = propre.replace(/[^\p{L}]/gu, "");
  // Une écriture sans casse (chinois, arabe…) est égale à sa version en majuscules : elle ne crie pas.
  if (lettres.length >= 10 && lettres === lettres.toUpperCase() && lettres !== lettres.toLowerCase()) {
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
