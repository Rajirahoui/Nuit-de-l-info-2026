// Les manches du bluff vivent sur le serveur : le navigateur ne reçoit qu'un jeton et la carte à juger.
// La vérité (vraie invention ou bluff) reste ici, et chaque manche ne se joue qu'une fois : le serveur juge
// la carte qu'il a distribuée, jamais un titre renvoyé par le navigateur.
import { randomUUID } from "node:crypto";
import type { CarteBluff } from "./bluff";

export type MancheDistribuee = { carte: CarteBluff; estVraie: boolean };
/** ouverte → en jeu (réponse en cours) → répondue → expliquée. Une mise refusée la rend « ouverte ». */
type Etat = "ouverte" | "en-jeu" | "repondue" | "expliquee";
type Manche = MancheDistribuee & { etat: Etat; expire: number };

/** Une manche distribuée reste jouable 30 minutes (une page laissée ouverte), puis elle est oubliée. */
export const DUREE_MANCHE_MS = 30 * 60_000;
/** Au-delà, les plus anciennes manches sont oubliées : la mémoire du serveur reste bornée. */
export const MANCHES_MAX = 5000;

type Options = { dureeMs?: number; max?: number; maintenant?: () => number; nouveauJeton?: () => string };

export function creerManches({ dureeMs = DUREE_MANCHE_MS, max = MANCHES_MAX, maintenant = Date.now, nouveauJeton = randomUUID }: Options = {}) {
  // Ordre d'insertion = ordre d'expiration (durée fixe) : les plus anciennes sont en tête.
  const manches = new Map<string, Manche>();

  function vivante(jeton: unknown): Manche | undefined {
    const manche = typeof jeton === "string" ? manches.get(jeton) : undefined;
    return manche && manche.expire > maintenant() ? manche : undefined;
  }

  /** Fait passer la manche d'un état à l'autre, si elle existe encore et se trouve bien dans l'état attendu. */
  function passer(jeton: unknown, de: Etat, vers: Etat): MancheDistribuee | undefined {
    const manche = vivante(jeton);
    if (manche?.etat !== de) return undefined;
    manche.etat = vers;
    return { carte: manche.carte, estVraie: manche.estVraie };
  }

  return {
    /** Distribue une manche et renvoie son jeton. */
    ouvrir(carte: CarteBluff, estVraie: boolean): string {
      const t = maintenant();
      for (const [jeton, manche] of manches) {
        if (manche.expire > t && manches.size < max) break;
        manches.delete(jeton);
      }
      const jeton = nouveauJeton();
      manches.set(jeton, { carte, estVraie, etat: "ouverte", expire: t + dureeMs });
      return jeton;
    },
    /** Prend la manche pour y répondre. `undefined` : inconnue, expirée, ou déjà jouée. */
    prendre: (jeton: unknown) => passer(jeton, "ouverte", "en-jeu"),
    /** La réponse est jugée : la manche ne se rejoue plus, et le croupier peut l'expliquer. */
    conclure(jeton: unknown): void {
      passer(jeton, "en-jeu", "repondue");
    },
    /** La mise a été refusée, rien n'a été joué : la manche redevient jouable. */
    rendre(jeton: unknown): void {
      passer(jeton, "en-jeu", "ouverte");
    },
    /** La manche à expliquer : seulement après la réponse, et une seule fois. */
    aExpliquer: (jeton: unknown) => passer(jeton, "repondue", "expliquee"),
    taille: (): number => manches.size,
  };
}

const CLE = Symbol.for("musee.bluff.manches");
type Global = { [CLE]?: ReturnType<typeof creerManches> };

/**
 * Les manches du serveur. Rangées sur `globalThis` : la page (qui distribue la première carte), les actions
 * et la route d'explication peuvent être chargées dans des copies différentes de ce module, elles doivent
 * voir les mêmes manches. Une instance par serveur, comme le quota IA (un seul VPS).
 */
export function manchesDuServeur() {
  const global = globalThis as Global;
  global[CLE] ??= creerManches();
  return global[CLE];
}
