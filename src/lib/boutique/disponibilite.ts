// Photos, stock par taille et délais (#98), lus dans les JSON Decathlon.
import { estEpuise, lotDe, type Modele, type ProduitDecathlon, type Sku } from "./produits";

export type TailleEnVente = { taille: string; texte: string };
export type Lot = {
  id: string;
  nom: string;
  /** Nombre de paires du lot ; 1 pour un article vendu à l'unité. */
  paires: number;
  prix: number;
  prixParPaire: number;
  couleurs: string[];
  photo: string;
  epuise: boolean;
  tailles: TailleEnVente[];
};

/** Le serveur d'images de Decathlon réduit la photo : environ 10 Ko au lieu de 1,6 Mo. */
export function photoDe(modele: Modele): string {
  return `${modele.image}?f=640x0&format=auto`;
}

/** Le délai de la taille s'il est connu, sinon celui du modèle (« ud-0-48 » : de 0 à 48 h). */
function delaiDe(modele: Modele, sku: Sku): string {
  const heures = sku.leadTimeMinutes ? sku.leadTimeMinutes / 60 : Number(modele.leadTimes?.split("-").at(-1) ?? 0);
  if (!heures) return "";
  return `, livraison sous ${heures > 48 ? `${Math.round(heures / 24)} jours` : `${heures} h`}`;
}

function stockDe(modele: Modele, sku: Sku): string {
  const magasins = `${sku.availableInStores} magasin${sku.availableInStores > 1 ? "s" : ""}`;
  if (!sku.availability) return sku.availableInStores ? `Épuisé en ligne, reste dans ${magasins}.` : "Épuisé.";
  return `${sku.availableInStores ? `En stock dans ${magasins}` : "En ligne seulement"}${delaiDe(modele, sku)}.`;
}

export function taillesEnVente(modele: Modele): TailleEnVente[] {
  return modele.skus.map((sku) => ({ taille: sku.size, texte: stockDe(modele, sku) }));
}

export function lotsDe(produit: ProduitDecathlon): Lot[] {
  return produit.models.map((m) => {
    const paires = lotDe(m);
    // Sans aucune taille, le lot est épuisé et son prix n'est pas affiché : 0 plutôt qu'un minimum infini.
    const prix = m.skus.length > 0 ? Math.min(...m.skus.map((s) => s.price)) : 0;
    const couleurs = m.colors.map((c) => c.colorLabel).join(" et ");
    return {
      id: m.modelId,
      nom: paires > 1 ? `Lot de ${paires}, ${couleurs}` : `À l'unité, ${couleurs}`,
      paires,
      prix,
      prixParPaire: prix / paires,
      couleurs: m.colors.map((c) => c.colorHexa),
      photo: photoDe(m),
      epuise: estEpuise(m),
      tailles: taillesEnVente(m),
    };
  });
}
