import { GRADES } from '../../../lib/cartes/grades';
import { trouverInvention } from '../../../lib/donnees/inventions';

export type Ligne = { invention_id: string; quantite: number };

/** Les cartes possédées, du grade le plus fort au plus faible, puis par titre. */
export function trierCartes(lignes: Ligne[]) {
  return lignes
    .flatMap(({ invention_id, quantite }) => {
      const invention = trouverInvention(invention_id);
      return invention ? [{ ...invention, quantite }] : [];
    })
    .sort((a, b) => GRADES.indexOf(b.grade) - GRADES.indexOf(a.grade) || a.titre.localeCompare(b.titre, 'fr'));
}

/** Secondes à attendre avant le prochain tirage gratuit. */
export function attente(dernierTirage: string | null, intervalle: number, maintenant = Date.now()) {
  if (!dernierTirage) return 0;
  return Math.max(0, Math.ceil((Date.parse(dernierTirage) + intervalle * 1000 - maintenant) / 1000));
}

/** 75 → « 1:15 », 86 340 → « 23 h 59 ». */
export function duree(secondes: number) {
  const deux = (n: number) => String(n).padStart(2, '0');
  if (secondes >= 3600) return `${Math.floor(secondes / 3600)} h ${deux(Math.floor((secondes % 3600) / 60))}`;
  return `${Math.floor(secondes / 60)}:${deux(secondes % 60)}`;
}
