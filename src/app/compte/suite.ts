// Après la connexion ou l'inscription, le joueur revient au jeu qui l'a envoyé ici (#132).
// Seules ces pages sont acceptées : jamais une adresse reprise telle quelle du navigateur (pas de redirection ouverte).

/** Les jeux du casino réservés aux joueurs connectés : sans compte, le proxy renvoie vers la connexion (#134). */
export const JEUX_RESERVES = ['/casino/course', '/casino/bluff', '/casino/blackjack', '/casino/jackpot', '/casino/roulette'] as const;

export const SUITES = [...JEUX_RESERVES, '/casino', '/casino/collection'] as const;

export type Suite = (typeof SUITES)[number];

/** La page où revenir si `valeur` est exactement l'une des SUITES, sinon undefined. */
export function suiteSure(valeur: unknown): Suite | undefined {
  return SUITES.find((suite) => suite === valeur);
}

/** Vrai si `chemin` est exactement un jeu réservé aux joueurs connectés. */
export function estJeuReserve(chemin: string): boolean {
  return JEUX_RESERVES.some((jeu) => jeu === chemin);
}
