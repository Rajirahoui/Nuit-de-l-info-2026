// Ce que les pages du casino lisent de la collection. Le tri et le filtre vivent dans lib/cartes/collection
// (les actions s'en servent aussi) ; le temps du tirage dans ./temps (sans données, pour le bouton).
export { cartesMisables, trierCartes, type Ligne } from '../../../lib/cartes/collection';
export { attente, duree } from './temps';

/** Ce que disent les pages quand la lecture de la collection échoue : jamais « tu n'as pas de carte ». */
export const COLLECTION_INDISPONIBLE = 'Ta collection est indisponible pour le moment. Réessaie dans un instant.';
