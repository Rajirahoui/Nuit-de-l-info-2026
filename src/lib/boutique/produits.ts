// Boutique du musée (#24) : les 2 produits du défi Decathlon « Description Produit Caméléon ».
// Source : les JSON du dépôt d'exemple du défi (Weamix/nuit_info_2026_decathlon_smart_description),
// réduits aux champs affichés, noms de champs Decathlon conservés. Balises <p> retirées à l'import,
// chiffres d'impact climat arrondis au gramme près.
// #121 : 4 fiches d'exemple (exemples/*.json), rédigées par l'équipe au même format pour la boutique 3D.
// Elles ne viennent pas de Decathlon : marque « Boutique du musée », ni lien decathlon.fr ni impact climat.
import creditsJson from "../../../public/musee3d/img/photos/credits.json";
import type { Avis } from "../ia/boutique/boutique";
import avisJson from "./avis.json";
import chaussettesJson from "./decathlon/chaussettes.json";
import veloJson from "./decathlon/velo.json";
import ballonJson from "./exemples/ballon.json";
import gourdeJson from "./exemples/gourde.json";
import sacJson from "./exemples/sac.json";
import tenteJson from "./exemples/tente.json";

/** Numéros Decathlon (supermodelId), les mêmes que la boutique niveau 2 (#31). */
export const CHAUSSETTES = "300219";
export const VELO = "342976";

/** Identifiants des fiches d'exemple : ceux des objets de la boutique 3D (`?voir=sac`). */
export const SAC = "sac";
export const TENTE = "tente";
export const BALLON = "ballon";
export const GOURDE = "gourde";

// Un seul type d'avis dans l'appli : celui que l'IA trie (lib/ia/boutique), réexporté pour qui lit les avis ici.
export type { Avis } from "../ia/boutique/boutique";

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
  /** Fiche rédigée par l'équipe pour la démo, au format Decathlon, mais absente du jeu de données du défi. */
  exemple?: boolean;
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

const PRODUITS = [chaussettesJson, veloJson, sacJson, tenteJson, ballonJson, gourdeJson] as ProduitDecathlon[];

/** Au-delà, la fiche Decathlon décrit des composants : on la traite en équipement technique. */
const FONCTIONNALITES_TECHNIQUE = 5;

export function listerProduits(): ProduitDecathlon[] {
  return PRODUITS;
}

export function trouverProduit(id: string): ProduitDecathlon | undefined {
  return PRODUITS.find((p) => p.supermodelId === id);
}

/** Vrai pour une fiche rédigée par l'équipe : la page le dit au visiteur. */
export function estFicheExemple(produit: Pick<ProduitDecathlon, "exemple">): boolean {
  return produit.exemple === true;
}

export type CreditPhoto = { title: string; author: string; license: string; source: string };

const CREDITS = creditsJson as Record<string, CreditPhoto>;

/** Le crédit d'une photo du musée (« /musee3d/img/photos/sac.jpg »), lu dans son credits.json ; rien pour une photo Decathlon. */
export function creditPhotoDe(modele: Pick<Modele, "image">): CreditPhoto | undefined {
  const nom = /^\/musee3d\/img\/photos\/([\w-]+)\.\w+$/.exec(modele.image)?.[1];
  return nom && Object.hasOwn(CREDITS, nom) ? CREDITS[nom] : undefined;
}

/** Le gabarit se lit dans les données, pas dans un numéro écrit en dur : un 3e produit se classe seul. */
export function gabaritDe(produit: ProduitDecathlon): Gabarit {
  if (produit.parentProductNatureLabel === "MATERIEL") return "technique";
  return produit.functionalities.length >= FONCTIONNALITES_TECHNIQUE ? "technique" : "simple";
}

export function taillesDe(produit: ProduitDecathlon): string[] {
  return [...new Set(produit.models.flatMap((m) => m.skus.map((s) => s.size)))];
}

/** Un modèle est épuisé quand aucune de ses tailles n'est disponible (ex. le lot noir à 3 €). */
export function estEpuise(modele: Pick<Modele, "skus">): boolean {
  return modele.skus.every((s) => !s.availability);
}

/**
 * Le prix « à partir de » : le plus bas des tailles disponibles (un lot épuisé ne compte pas), ou de toutes
 * les tailles si tout est épuisé. null quand la fiche n'a aucune taille : pas de prix à afficher.
 */
export function prixDe(produit: ProduitDecathlon): number | null {
  const skus = produit.models.flatMap((m) => m.skus);
  if (skus.length === 0) return null;
  const disponibles = skus.filter((s) => s.availability);
  return Math.min(...(disponibles.length > 0 ? disponibles : skus).map((s) => s.price));
}

/** Le site d'où viennent les fiches : les liens relatifs du JSON s'y rattachent. */
export const DECATHLON = "https://www.decathlon.fr/";

/** Les liens du JSON (pièces détachées, fiche) sont relatifs au site Decathlon : on les complète. */
export function lienDecathlon(chemin: string | null | undefined): string | undefined {
  if (!chemin) return undefined;
  if (/^https?:\/\//.test(chemin)) return chemin;
  return DECATHLON + chemin.replace(/^\/+/, "");
}

export type GuideTailles = { conseil: string; lignes: { taille: string; min: number; max: number }[] };

/** Guide des tailles écrit par Decathlon dans la fiche (« XS : 154 - 165 cm »…), lu tel quel. */
export function guideTaillesDe(produit: ProduitDecathlon): GuideTailles | undefined {
  const bloc = produit.functionalities.find((f) => /choisir la taille/i.test(f.functionalityTitle));
  if (!bloc) return undefined;
  const lignes = [...bloc.functionalityValue.matchAll(/^[ \t]*([A-Z0-9]+)[ \t]*:[ \t]*(\d+)[ \t]*-[ \t]*(\d+)[ \t]*cm/gm)].map((m) => ({
    taille: m[1],
    min: Number(m[2]),
    max: Number(m[3]),
  }));
  if (lignes.length === 0) return undefined;
  const conseil = bloc.functionalityValue
    .split("\n")
    .filter((l) => l.trim() && !/^\s*[A-Z0-9]+\s*:\s*\d/.test(l))
    .join(" ")
    .trim();
  return { conseil, lignes };
}

/** « /boutique/999 » : une fiche qui ne correspond à aucun produit (le proxy répond 404 avant l'affichage). */
export function produitInconnu(chemin: string): boolean {
  const fiche = /^\/boutique\/([^/]+)\/?$/.exec(chemin);
  if (!fiche) return false;
  try {
    return !trouverProduit(decodeURIComponent(fiche[1]));
  } catch {
    return true; // encodage invalide (« /boutique/% ») : aucune fiche ne correspond, 404 plutôt qu'une erreur 500
  }
}

/** « … lot de 3 » → 3 paires ; 1 sans lot (ou pour un « lot de 0 » : jamais zéro, on divise un prix par ce nombre). */
export function lotDe(modele: Pick<Modele, "webLabel">): number {
  const lot = /lot de (\d+)/i.exec(modele.webLabel);
  return Math.max(1, Number(lot?.[1] ?? 1));
}

/**
 * Avis d'exemple, rédigés par l'équipe pour la démo du tri par l'IA (#32) : le JSON Decathlon
 * ne donne que la note moyenne et le nombre d'avis. La page le dit au visiteur.
 */
export function avisDe(id: string): Avis[] {
  return (avisJson as Record<string, Avis[]>)[id] ?? [];
}
