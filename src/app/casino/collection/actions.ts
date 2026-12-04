'use server';

import { refresh } from 'next/cache';
import { prendreCarteGratuite } from '../../../lib/cartes/gratuite/actions';
import { trouverInvention } from '../../../lib/donnees/inventions';

const MESSAGES: Record<string, string> = {
  trop_tot: 'Ta prochaine carte n’est pas encore prête.',
  non_connecte: 'Connecte-toi pour tirer une carte.',
};

/** Tire la carte gratuite, met la page à jour et annonce la carte gagnée. */
export async function tirer(): Promise<string> {
  let carte: string;
  try {
    carte = await prendreCarteGratuite();
  } catch (erreur) {
    return MESSAGES[(erreur as Error).message] ?? 'Le tirage n’a pas marché. Réessaie dans un instant.';
  }
  // Hors du tirage : la carte est déjà donnée. Si la mise à jour de la page échoue, on l'annonce quand même
  // (dire « le tirage n'a pas marché » serait faux), et la page se remettra à jour à la prochaine visite.
  try {
    refresh();
  } catch (erreur) {
    console.error(`[collection] page non mise à jour après le tirage : ${(erreur as Error)?.name}`);
  }
  const invention = trouverInvention(carte);
  return `Nouvelle carte : ${invention?.titre} (${invention?.grade}).`;
}
