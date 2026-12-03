import type { Grade } from '../donnees/inventions';

/** Les grades, du plus faible au plus fort. Le grade d'une invention vient de `gradeDe` (donnees). */
export const GRADES: readonly Grade[] = ['Commune', 'Rare', 'Épique', 'Légendaire', 'Mythique'];

/** Le grade gagné en misant une carte de ce grade. Le mythique est le plafond. */
export function gradeSuperieur(grade: Grade): Grade {
  return GRADES[Math.min(GRADES.indexOf(grade) + 1, GRADES.length - 1)];
}

/** Couleur de bordure d'une carte, en plus du grade écrit. */
export const BORDURE: Record<Grade, string> = {
  Commune: 'border-zinc-400',
  Rare: 'border-sky-500',
  Épique: 'border-violet-500',
  Légendaire: 'border-amber-500',
  Mythique: 'border-rose-500',
};
