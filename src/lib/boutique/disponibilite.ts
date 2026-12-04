// Photos, stock par taille et délais (#98), lus dans les JSON Decathlon.
import { creditPhotoDe, estEpuise, lotDe, type CreditPhoto, type Modele, type ProduitDecathlon, type Sku } from "./produits";

export type TailleEnVente = { taille: string; texte: string };
export type Lot = {
  id: string;
  nom: string;
  /** Nombre de paires du lot ; 1 pour un article vendu à l'unité. */
  paires: number;
  /** Le plus bas des tailles ; `prixVariable` quand une autre taille coûte plus (tente 2, 3 ou 4 places). */
  prix: number;
  prixVariable: boolean;
  prixParPaire: number;
  couleurs: string[];
  photo: string;
  /** Auteur, licence et source d'une photo du musée (#121) ; absent pour une photo Decathlon. */
  credit?: CreditPhoto;
  epuise: boolean;
  tailles: TailleEnVente[];
};

/** Le serveur d'images de Decathlon réduit la photo : environ 10 Ko au lieu de 1,6 Mo. Une photo locale reste telle quelle. */
export function photoDe(modele: Modele): string {
  return /^https?:\/\//.test(modele.image) ? `${modele.image}?f=640x0&format=auto` : modele.image;
}

const EUROS = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

/** Vrai quand les tailles du modèle n'ont pas toutes le même prix. */
function prixVariable(modele: Pick<Modele, "skus">): boolean {
  return new Set(modele.skus.map((s) => s.price)).size > 1;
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

/** Le stock de chaque taille, précédé de son prix quand il change d'une taille à l'autre. */
export function taillesEnVente(modele: Modele): TailleEnVente[] {
  const avecPrix = prixVariable(modele);
  return modele.skus.map((sku) => ({
    taille: sku.size,
    texte: avecPrix ? `${EUROS.format(sku.price)} · ${stockDe(modele, sku)}` : stockDe(modele, sku),
  }));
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
      prixVariable: prixVariable(m),
      prixParPaire: prix / paires,
      couleurs: m.colors.map((c) => c.colorHexa),
      photo: photoDe(m),
      credit: creditPhotoDe(m),
      epuise: estEpuise(m),
      tailles: taillesEnVente(m),
    };
  });
}
