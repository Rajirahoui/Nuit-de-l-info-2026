'use server';

import { clientServeur, joueurConnecte } from '../../supabase/serveur';
import { acheterCarte } from './acheter';
import { carteSportDe } from './carte-sport';

export type EtatAchat = { message: string; lien?: { href: '/compte' | '/casino/collection'; texte: string } };

/** Achète la carte sport du produit pour le joueur connecté. Le prix est fixé ici, jamais par le navigateur. */
export async function acheterCarteSport(produitId: string): Promise<EtatAchat> {
  const carte = carteSportDe(produitId);
  if (!carte) return { message: 'Ce produit n’a pas de carte.' };
  try {
    // Dans le même bloc que l'achat : si les comptes sont en panne, le joueur lit une phrase, pas une page d'erreur.
    const joueur = await joueurConnecte();
    if (!joueur) return { message: 'Il te faut un compte pour garder tes cartes.', lien: { href: '/compte', texte: 'Me connecter' } };
    const solde = await acheterCarte(clientServeur(), joueur, carte.id, carte.prix);
    return { message: `Carte achetée. Il te reste ${solde} coins.`, lien: { href: '/casino/collection', texte: 'Voir ma collection' } };
  } catch (erreur) {
    const pauvre = (erreur as Error).message === 'coins_insuffisants';
    return { message: pauvre ? `Il te faut ${carte.prix} coins pour cette carte.` : 'L’achat n’a pas marché. Aucun coin n’a été débité.' };
  }
}
