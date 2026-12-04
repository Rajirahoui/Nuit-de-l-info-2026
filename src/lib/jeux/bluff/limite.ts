// Limite de manches misées par joueur. Le bluff se juge sur les inventions du musée, qui sont publiques :
// un joueur qui les connaît gagne à tous les coups, et un script pourrait enchaîner les mises sans fin.
// 40 manches misées par 10 minutes : une toutes les 15 secondes, bien plus qu'un joueur qui lit ses cartes.
import { creerLimiteur } from "../../ia/quota";

export const LIMITE_MISES = { max: 40, fenetreMs: 10 * 60_000 };

/** Compteur en mémoire du serveur, par joueur connecté (même limite que le quota IA : un seul serveur). */
export const limiteurMises = creerLimiteur({ ...LIMITE_MISES, maintenant: () => Date.now() });
