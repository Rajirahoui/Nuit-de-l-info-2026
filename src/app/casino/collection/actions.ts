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
  try {
    const invention = trouverInvention(await prendreCarteGratuite());
    refresh();
    return `Nouvelle carte : ${invention?.titre} (${invention?.grade}).`;
  } catch (erreur) {
    return MESSAGES[(erreur as Error).message] ?? 'Le tirage n’a pas marché. Réessaie dans un instant.';
  }
}
