// Aucune donnée ici (seulement des types du musée) : un écran peut importer ce fichier sans embarquer le JSON des inventions.
import type { Grade, Impact, Invention } from '../donnees/inventions';

/** Les grades, du plus faible au plus fort. Le grade d'une invention vient de `gradeDe`. */
export const GRADES: readonly Grade[] = ['Commune', 'Rare', 'Épique', 'Légendaire', 'Mythique'];

const GRADE_PAR_IMPACT: Record<Impact, Grade> = {
  1: 'Commune',
  2: 'Rare',
  3: 'Épique',
  4: 'Légendaire',
};

/** Le grade d'une invention : son impact (1 à 4), sauf les Mythiques, hors échelle. */
export function gradeDe(invention: Pick<Invention, 'impact' | 'mythique'>): Grade {
  return invention.mythique ? 'Mythique' : GRADE_PAR_IMPACT[invention.impact];
}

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
  Mythique: 'border-night',
};

/** Pastille du grade, aux couleurs de la maquette : fond et texte (classes Tailwind). */
export const PASTILLE: Record<Grade, string> = {
  Commune: 'bg-[#F5F5F4] text-[#44403C]',
  Rare: 'bg-[#DBEAFE] text-[#1E40AF]',
  Épique: 'bg-[#EDE9FE] text-[#5B21B6]',
  Légendaire: 'bg-[#FEF3C7] text-[#92400E]',
  Mythique: 'bg-night text-gold',
};
