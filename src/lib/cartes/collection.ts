import { trouverInvention, type Grade } from '../donnees/inventions';
import { GRADES } from './grades';

/** Le client Supabase du serveur (clé secrète). Le navigateur n'a pas le droit d'appeler ces fonctions. */
export type Base = {
  rpc(fonction: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

export const BONUS_MYTHIQUE = 1000;

/** Une ligne de la table `collection` : une invention et le nombre d'exemplaires du joueur. */
export type Ligne = { invention_id: string; quantite: number };
/** Une carte qu'on peut miser (course, bluff) : seulement ce que l'écran affiche. */
export type CarteMisable = { id: string; titre: string; grade: Grade; quantite: number };

/** Les cartes possédées, du grade le plus fort au plus faible, puis par titre. */
export function trierCartes(lignes: Ligne[]) {
  return lignes
    .flatMap(({ invention_id, quantite }) => {
      const invention = trouverInvention(invention_id);
      return invention ? [{ ...invention, quantite }] : [];
    })
    .sort((a, b) => GRADES.indexOf(b.grade) - GRADES.indexOf(a.grade) || a.titre.localeCompare(b.titre, 'fr'));
}

/** Les cartes qu'on peut miser. Une Mythique est le plafond : la miser ne peut rien rapporter. */
export function cartesMisables(lignes: Ligne[]): CarteMisable[] {
  return trierCartes(lignes)
    .filter((c) => c.grade !== 'Mythique')
    .map(({ id, titre, grade, quantite }) => ({ id, titre, grade, quantite }));
}

export async function appeler(base: Base, fonction: string, args: Record<string, unknown>): Promise<number> {
  const { data, error } = await base.rpc(fonction, args);
  if (error) throw new Error(error.message);
  return data as number;
}

export function verifierMontant(montant: number) {
  if (!Number.isInteger(montant) || montant <= 0) throw new Error('montant_invalide');
}

/** L'invention de cette carte. Erreur `invention_inconnue` si elle n'est pas au musée. */
export function inventionDe(inventionId: string) {
  const invention = trouverInvention(inventionId);
  if (!invention) throw new Error('invention_inconnue');
  return invention;
}

/** Ajoute une carte et renvoie le nombre d'exemplaires. Une mythique rapporte aussi 1 000 coins. */
export async function gagnerCarte(base: Base, profilId: string, inventionId: string) {
  const bonus = inventionDe(inventionId).grade === 'Mythique' ? BONUS_MYTHIQUE : 0;
  return appeler(base, 'ajouter_carte', { p_profil: profilId, p_invention: inventionId, p_bonus: bonus });
}

/** Rend au joueur la carte qu'il avait misée. Jamais de bonus : elle était déjà à lui (une mythique ne se « regagne » pas). */
export async function rendreCarte(base: Base, profilId: string, inventionId: string) {
  inventionDe(inventionId);
  return appeler(base, 'ajouter_carte', { p_profil: profilId, p_invention: inventionId, p_bonus: 0 });
}

/** Retire un exemplaire et renvoie ce qu'il en reste. Erreur `carte_absente` si le joueur ne l'a pas. */
export async function perdreCarte(base: Base, profilId: string, inventionId: string) {
  return appeler(base, 'retirer_carte', { p_profil: profilId, p_invention: inventionId });
}

/** Renvoie le nouveau solde. */
export async function crediterCoins(base: Base, profilId: string, montant: number) {
  verifierMontant(montant);
  return appeler(base, 'bouger_coins', { p_profil: profilId, p_montant: montant });
}

/** Renvoie le nouveau solde. Erreur `coins_insuffisants` si le joueur n'a pas assez. */
export async function debiterCoins(base: Base, profilId: string, montant: number) {
  verifierMontant(montant);
  return appeler(base, 'bouger_coins', { p_profil: profilId, p_montant: -montant });
}
