/** Machine à sous de la page 404 : elle tombe toujours sur 4 · 0 · 4. */

export const ROULEAUX = [
  { chiffre: "4", rouge: false, duree: "0.32s" },
  { chiffre: "0", rouge: true, duree: "0.28s" },
  { chiffre: "4", rouge: false, duree: "0.36s" },
] as const;

/** Symboles qui défilent pendant que les rouleaux tournent. */
export const BANDE = ["7", "★", "4", "♦", "0", "7", "♣", "4"] as const;

/** Moment où chaque colonne s'arrête après le lancer, de gauche à droite, comme une vraie machine. */
export const ARRETS_MS = [1000, 1600, 2200] as const;

const REPLIQUES = [
  "La maison gagne toujours.",
  "Encore 404. La machine est têtue.",
  "Le croupier vous conseille de rentrer.",
  "Statistiquement, c’est remarquable.",
  "Vous avez perdu 0 coin. C’est déjà ça.",
];

/** Ce que dit la machine : `tours` = lancers terminés, le premier étant automatique. */
export function messageMachine(tours: number, enCours: boolean): string {
  if (enCours) return "Les jeux sont faits…";
  if (tours <= 1) return "Résultat : 4 · 0 · 4. Cette page n’existe pas.";
  return REPLIQUES[Math.min(tours - 1, REPLIQUES.length) - 1];
}
