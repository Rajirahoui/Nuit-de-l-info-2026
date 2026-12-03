import type { Grade } from '../donnees/inventions';

/** Les grades, du plus faible au plus fort. Le grade d'une invention vient de `gradeDe` (donnees). */
export const GRADES: readonly Grade[] = ['Commune', 'Rare', 'Épique', 'Légendaire', 'Mythique'];

/** Le grade gagné en misant une carte de ce grade. Le mythique est le plafond. */
export function gradeSuperieur(grade: Grade): Grade {
  return GRADES[Math.min(GRADES.indexOf(grade) + 1, GRADES.length - 1)];
}
