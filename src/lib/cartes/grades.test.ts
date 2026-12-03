import { describe, expect, it } from 'vitest';
import { GRADES, gradeDe, gradeSuperieur } from './grades';

describe('grades', () => {
  it.each([[1, 'commune'], [2, 'rare'], [3, 'epique'], [4, 'legendaire']] as const)('impact %i → %s', (impact, grade) => {
    expect(gradeDe({ impact })).toBe(grade);
  });

  it('une carte mythique le reste quel que soit son impact', () => {
    expect(gradeDe({ impact: 1, mythique: true })).toBe('mythique');
  });

  it('refuse un impact hors de 1 à 4', () => {
    expect(() => gradeDe({ impact: 5 })).toThrow('impact');
    expect(() => gradeDe({ impact: 0 })).toThrow('impact');
    expect(() => gradeDe({ impact: 2.5 })).toThrow('impact');
  });

  it('monte d’un grade, et plafonne au mythique', () => {
    expect(GRADES.map(gradeSuperieur)).toEqual(['rare', 'epique', 'legendaire', 'mythique', 'mythique']);
  });
});
