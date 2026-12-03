/** Les grades, du plus faible au plus fort. */
export const GRADES = ['commune', 'rare', 'epique', 'legendaire', 'mythique'] as const;
export type Grade = (typeof GRADES)[number];

export type InventionNotee = { impact: number; mythique?: boolean };

/** L'impact (1 à 4) fixe le grade. Les mythiques sont hors échelle. */
export function gradeDe({ impact, mythique }: InventionNotee): Grade {
  if (mythique) return 'mythique';
  if (![1, 2, 3, 4].includes(impact)) throw new Error(`impact invalide : ${impact}`);
  return GRADES[impact - 1];
}

/** Le grade gagné en misant une carte de ce grade. Le mythique est le plafond. */
export function gradeSuperieur(grade: Grade): Grade {
  return GRADES[Math.min(GRADES.indexOf(grade) + 1, GRADES.length - 1)];
}
