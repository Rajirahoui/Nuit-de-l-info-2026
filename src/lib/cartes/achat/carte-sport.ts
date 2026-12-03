import { volet2046De } from '../../boutique/niveau2';
import { trouverInvention, type Grade } from '../../donnees/inventions';

/** Prix en coins. Un joueur commence avec 100 coins. */
const PRIX: Record<Grade, number> = { Commune: 20, Rare: 40, Épique: 80, Légendaire: 160, Mythique: 1000 };

export type CarteSport = { id: string; titre: string; grade: Grade; prix: number };

/** La carte sport d'un produit : celle de l'invention de son volet « en 2046 ». */
export function carteSportDe(produitId: string): CarteSport | undefined {
  const invention = trouverInvention(volet2046De(produitId)?.invention.id ?? '');
  return invention && { id: invention.id, titre: invention.titre, grade: invention.grade, prix: PRIX[invention.grade] };
}
