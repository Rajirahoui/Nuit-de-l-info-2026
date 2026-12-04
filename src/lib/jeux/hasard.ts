/**
 * Un nombre dans [0, 1), tiré par le générateur du système (le même dans le navigateur et sur le serveur).
 * C'est le seul hasard des jeux sans mise (mélange du blackjack, rouleaux du jackpot, coureurs de la course) :
 * pas de `Math.random`, prévisible. Les jeux avec mise tirent leur graine sur le serveur (`node:crypto`).
 */
export function hasard(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
}
