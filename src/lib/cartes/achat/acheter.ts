import { appeler, inventionDe, verifierMontant, type Base } from '../collection';

/**
 * Achète la carte sport d'un produit et renvoie le nouveau solde.
 * Le prix vient du serveur, jamais du navigateur. Erreur `coins_insuffisants` : ni débit, ni carte.
 */
export async function acheterCarte(base: Base, profilId: string, inventionId: string, prix: number) {
  verifierMontant(prix);
  inventionDe(inventionId);
  return appeler(base, 'acheter_carte', { p_profil: profilId, p_invention: inventionId, p_prix: prix });
}
