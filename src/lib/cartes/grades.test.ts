import { expect, it } from 'vitest';
import { GRADES, gradeSuperieur } from './grades';

it('monte d’un grade, et plafonne au mythique', () => {
  expect(GRADES.map(gradeSuperieur)).toEqual(['Rare', 'Épique', 'Légendaire', 'Mythique', 'Mythique']);
});
