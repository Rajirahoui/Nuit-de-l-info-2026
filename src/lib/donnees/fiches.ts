// Fiches prérendues du musée (« /salles/sante », « /inventions/crispr-cas9 »…) : savoir, avant l'affichage,
// si l'adresse demandée correspond à une vraie fiche. Sert au proxy pour répondre un vrai 404 (#97).
import { produitInconnu } from "../boutique/produits";
import { trouverDefi } from "./defis";
import { listerSalles, trouverInvention } from "./inventions";

const FICHE_CONNUE: Record<string, (id: string) => boolean> = {
  salles: (id) => listerSalles().some((salle) => salle.id === id),
  inventions: (id) => trouverInvention(id) !== undefined,
  defis: (id) => trouverDefi(id) !== undefined,
};

const FICHE = /^\/(salles|inventions|defis)\/([^/]+)\/?$/;

/**
 * La rubrique (« salles », « boutique »…) d'une adresse de fiche qui n'existe pas, sinon `undefined`.
 * Un encodage invalide (« /salles/% ») ne correspond à aucune fiche.
 */
export function rubriqueDeFicheInconnue(chemin: string): string | undefined {
  if (produitInconnu(chemin)) return "boutique";
  const fiche = FICHE.exec(chemin);
  if (!fiche) return undefined;
  const [, rubrique, brut] = fiche;
  try {
    return FICHE_CONNUE[rubrique](decodeURIComponent(brut)) ? undefined : rubrique;
  } catch {
    return rubrique;
  }
}
