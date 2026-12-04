/** Machine à sous de la page 404 : elle tombe toujours sur 4 · 0 · 4. */

export const ROULEAUX = [
  { id: "gauche", chiffre: "4", rouge: false, duree: "0.32s" },
  { id: "milieu", chiffre: "0", rouge: true, duree: "0.28s" },
  { id: "droite", chiffre: "4", rouge: false, duree: "0.36s" },
] as const;

/** Symboles qui défilent pendant que les rouleaux tournent. Certains reviennent deux fois : chacun a son identifiant. */
export const BANDE = [
  { id: "sept-1", symbole: "7" },
  { id: "etoile", symbole: "★" },
  { id: "quatre-1", symbole: "4" },
  { id: "carreau", symbole: "♦" },
  { id: "zero", symbole: "0" },
  { id: "sept-2", symbole: "7" },
  { id: "trefle", symbole: "♣" },
  { id: "quatre-2", symbole: "4" },
] as const;

/** Les lumières du fronton : une sur deux clignote en décalé. */
export const LUMIERES = [
  { id: "lumiere-1", decalee: false },
  { id: "lumiere-2", decalee: true },
  { id: "lumiere-3", decalee: false },
  { id: "lumiere-4", decalee: true },
  { id: "lumiere-5", decalee: false },
  { id: "lumiere-6", decalee: true },
  { id: "lumiere-7", decalee: false },
] as const;

/** Moment où chaque colonne s'arrête après le lancer, de gauche à droite, comme une vraie machine. */
export const ARRETS_MS = [1000, 1600, 2200] as const;

const REPLIQUES = [
  "La maison gagne toujours.",
  "Encore 404. La machine est têtue.",
  "Le croupier vous conseille de rentrer.",
  "Statistiquement, c’est remarquable.",
  "Vous avez perdu 0 coin. C’est déjà ça.",
];

/** Lancers terminés, à partir des lancers commencés (le premier est automatique) : celui qui tourne ne compte pas encore. */
export function toursTermines(lancers: number, enCours: boolean): number {
  return enCours ? lancers - 1 : lancers;
}

/** Ce que dit la machine : `tours` = lancers terminés, le premier étant automatique. */
export function messageMachine(tours: number, enCours: boolean): string {
  if (enCours) return "Les jeux sont faits…";
  if (tours <= 1) return "Résultat : 4 · 0 · 4. Cette page n’existe pas.";
  return REPLIQUES[Math.min(tours - 1, REPLIQUES.length) - 1];
}
