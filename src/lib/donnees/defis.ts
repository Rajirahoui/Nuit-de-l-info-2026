// Nos 5 défis de la Nuit de l'Info (#79), pour les pages /defis et la salle des défis du musée 3D.
// Textes d'après les fiches 06_CERVEAU_DEFIS/ de dark-brain.
import defisJson from "./defis.json";

export type IdDefi = "greenskill" | "mcp" | "ux" | "tps" | "cameleon";

export type Defi = {
  id: IdDefi;
  nom: string;
  /** Ce que le partenaire demande. */
  objectif: string;
  /** Ce que nous avons fait. */
  texte: string;
  /** Où le voir : une page du site (« /casino ») ou un fichier du repo (URL GitHub). */
  ou: string;
  partenaire: string;
};

const DEFIS = defisJson as Defi[];

export function listerDefis(): Defi[] {
  return DEFIS;
}

/** « Nos 5 défis » : le titre de la rubrique, compté dans les données (pied de page, liste, fil d'Ariane). */
export function titreDefis(): string {
  return `Nos ${DEFIS.length} défis`;
}

export function trouverDefi(id: string): Defi | undefined {
  return DEFIS.find((d) => d.id === id);
}
