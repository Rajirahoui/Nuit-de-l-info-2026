import { expect, it } from 'vitest';
import { BORDURE, GRADES, PASTILLE, gradeSuperieur } from './grades';

it('monte d’un grade, et plafonne au mythique', () => {
  expect(GRADES.map(gradeSuperieur)).toEqual(['Rare', 'Épique', 'Légendaire', 'Mythique', 'Mythique']);
});

it('donne à chaque grade sa pastille aux couleurs de la maquette : un fond et un texte', () => {
  expect(Object.keys(PASTILLE)).toEqual([...GRADES]);
  expect(PASTILLE).toEqual({
    Commune: 'bg-[#F5F5F4] text-[#44403C]',
    Rare: 'bg-[#DBEAFE] text-[#1E40AF]',
    Épique: 'bg-[#EDE9FE] text-[#5B21B6]',
    Légendaire: 'bg-[#FEF3C7] text-[#92400E]',
    Mythique: 'bg-night text-gold',
  });
  for (const grade of GRADES) expect(PASTILLE[grade]).toMatch(/^bg-\S+ text-\S+$/);
});

it('borde chaque grade d’une couleur différente, le mythique à la couleur nuit de la maquette', () => {
  expect(Object.keys(BORDURE)).toEqual([...GRADES]);
  expect(new Set(Object.values(BORDURE)).size).toBe(GRADES.length);
  expect(BORDURE.Mythique).toBe('border-night');
});
