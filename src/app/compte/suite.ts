// Après la connexion ou l'inscription, le joueur revient au jeu qui l'a envoyé ici (#132).
// Seules ces pages sont acceptées : jamais une adresse reprise telle quelle du navigateur (pas de redirection ouverte).
export const SUITES = ['/casino/course', '/casino/bluff', '/casino/collection'] as const;

export type Suite = (typeof SUITES)[number];

/** La page où revenir si `valeur` est exactement l'une des SUITES, sinon undefined. */
export function suiteSure(valeur: unknown): Suite | undefined {
  return SUITES.find((suite) => suite === valeur);
}
