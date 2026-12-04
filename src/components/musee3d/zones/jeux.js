// Les jeux du casino que la salle de jeu 3D ouvre au clic (#77).

const NOMS = {
  course: "Course d'inventions",
  roulette: "Roulette des inventions",
  blackjack: "Blackjack des dates",
  jackpot: "Jackpot de parcours",
  bluff: "Bluff : vrai ou faux futur",
  collection: "Ma collection",
};

/** Le jeu du plan (zone `jeu`), ou le même jeu reconstruit : l'objet reste cliquable même si le plan l'oublie. */
export function cibleJeu(a, id) {
  return a.plan?.zones?.jeu?.objets?.find((e) => e.type === "jeu" && e.id === id) ?? { type: "jeu", id, nom: NOMS[id] ?? id };
}
