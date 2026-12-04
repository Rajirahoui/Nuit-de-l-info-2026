// Boutique du musée (#24) : les 2 produits du défi Decathlon « Description Produit Caméléon ».
// Source : les JSON du dépôt d'exemple du défi (Weamix/nuit_info_2026_decathlon_smart_description),
// réduits aux champs affichés, noms de champs Decathlon conservés. Balises <p> retirées à l'import,
// chiffres d'impact climat arrondis au gramme près.
import avisJson from "./avis.json";
import chaussettesJson from "./decathlon/chaussettes.json";
import veloJson from "./decathlon/velo.json";

/** Numéros Decathlon (supermodelId), les mêmes que la boutique niveau 2 (#31). */
export const CHAUSSETTES = "300219";
export const VELO = "342976";

export type Avis = { note: number; texte: string };

export type Sku = {
  size: string;
  price: number;
  availability: boolean;
  /** Nombre de magasins qui ont cette taille. */
  availableInStores: number;
  leadTimeMinutes: number | null;
};
export type Modele = {
  modelId: string;
  webLabel: string;
  composition?: string | null;
  sparePartsUrl?: string | null;
  url?: string | null;
  colors: { colorLabel: string; colorHexa: string }[];
  image: string;
  leadTimes: string | null;
  skus: Sku[];
};

export type ProduitDecathlon = {
  supermodelId: string;
  webLabel: string;
  brandLabel: string;
  natureLabel: string;
  /** « HABILLEMENT », « MATERIEL »… : le premier indice du gabarit. */
  parentProductNatureLabel: string;
  productNatureGroupLevel1: string;
  catchline?: string;
  designedFor?: string;
  description?: string;
  labTests?: string;
  maintenanceAdv?: string;
  storageAdv?: string;
  usageRestriction?: string;
  notice?: string;
  guarantee: string;
  communicationWeight?: string;
  climateImpactKgCO2e?: Record<string, number> | null;
  reviews: { notation: number; count: number };
  url?: string;
  sports: string[];
  careInstructions: string[];
  productBenefits: { productBenefitLabel: string; productBenefitValue: string }[];
  functionalities: { functionalityTitle: string; functionalityValue: string }[];
  models: Modele[];
};

/** Produit simple (lots, résistance) ou équipement technique (géométrie, composants, atelier). */
export type Gabarit = "simple" | "technique";

const PRODUITS = [chaussettesJson, veloJson] as ProduitDecathlon[];

/** Au-delà, la fiche Decathlon décrit des composants : on la traite en équipement technique. */
const FONCTIONNALITES_TECHNIQUE = 5;

export function listerProduits(): ProduitDecathlon[] {
  return PRODUITS;
}

export function trouverProduit(id: string): ProduitDecathlon | undefined {
  return PRODUITS.find((p) => p.supermodelId === id);
}

/** Le gabarit se lit dans les données, pas dans un numéro écrit en dur : un 3e produit se classe seul. */
export function gabaritDe(produit: ProduitDecathlon): Gabarit {
  if (produit.parentProductNatureLabel === "MATERIEL") return "technique";
  return produit.functionalities.length >= FONCTIONNALITES_TECHNIQUE ? "technique" : "simple";
}

export function taillesDe(produit: ProduitDecathlon): string[] {
  return [...new Set(produit.models.flatMap((m) => m.skus.map((s) => s.size)))];
}

export function prixDe(produit: ProduitDecathlon): { min: number; max: number } {
  const prix = produit.models.flatMap((m) => m.skus.map((s) => s.price));
  return { min: Math.min(...prix), max: Math.max(...prix) };
}

/** « … lot de 3 » → 3 paires ; 1 sans lot. */
export function lotDe(modele: Pick<Modele, "webLabel">): number {
  const lot = /lot de (\d+)/i.exec(modele.webLabel);
  return lot ? Number(lot[1]) : 1;
}

/**
 * Avis d'exemple, rédigés par l'équipe pour la démo du tri par l'IA (#32) : le JSON Decathlon
 * ne donne que la note moyenne et le nombre d'avis. La page le dit au visiteur.
 */
export function avisDe(id: string): Avis[] {
  return (avisJson as Record<string, Avis[]>)[id] ?? [];
}
