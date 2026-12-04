// Boutique niveau 2 (#31) : tailles, accessoires, seconde vie, mise en situation.
// Repérés par le numéro Decathlon (supermodelId) des JSON du défi, importés par la #24.
// Les faits (garantie, entretien, usage, tailles) viennent des JSON Decathlon, le guide des tailles
// du vélo compris (lu dans la fiche, pas recopié) ; seuls les accessoires sont choisis par nous.
// #121 : les 4 fiches d'exemple reprennent les textes de la maquette de la boutique 3D, sans guide
// des tailles chiffré ni lien vers des pièces détachées Decathlon.

import { listerSalles, trouverInvention } from "../donnees/inventions";
import {
  BALLON,
  CHAUSSETTES,
  DECATHLON,
  GOURDE,
  guideTaillesDe,
  lienDecathlon,
  SAC,
  taillesDe,
  TENTE,
  trouverProduit,
  VELO,
  type ProduitDecathlon,
} from "./produits";
import { tailleDans, type LigneTaille } from "./tailles";

export { CHAUSSETTES, VELO } from "./produits";
export type { LigneTaille } from "./tailles";

export type Niveau2 = {
  /** Sans aucune ligne (fiches d'exemple, sans repères chiffrés) : pas de bloc « Trouver sa taille ». */
  guideTailles: {
    mesure: string;
    unite: string;
    lignes: LigneTaille[];
    /** Conseil de Decathlon, tel qu'écrit dans le JSON. */
    conseil?: string;
    /** Ce que le guide ne couvre pas (une taille en vente sans repère). */
    remarque?: string;
  };
  accessoires: { nom: string; pourquoi: string }[];
  /** `piecesDetachees` : lien de la fiche Decathlon ; absent pour une fiche d'exemple. */
  secondeVie: { garantie: string; entretien: string; piecesDetachees?: string; finDeVie: string };
  miseEnSituation: { titre: string; texte: string }[];
};

/** L'identifiant HTML d'un bloc du niveau 2 sur la fiche : la cible des liens « guide des tailles ». */
export function ancreNiveau2(supermodelId: string, bloc: string): string {
  return `niveau2-${supermodelId}-${bloc}`;
}

/** Les pièces détachées du produit, lien lu dans sa fiche Decathlon ; à défaut, l'accueil du site. */
export function piecesDetacheesDe(produit: ProduitDecathlon | undefined): string {
  return lienDecathlon(produit?.models[0]?.sparePartsUrl) ?? DECATHLON;
}

/** Guide des tailles du vélo, lu dans sa fiche Decathlon ; signale une taille en vente sans repère. */
export function guideDuVelo(produit: ProduitDecathlon | undefined): Niveau2["guideTailles"] {
  const mesure = { mesure: "Votre taille en cm", unite: "cm" };
  const guide = produit && guideTaillesDe(produit);
  // Fiche absente ou sans guide lisible : un tableau vide, le chercheur de taille répond « pas de taille ».
  if (!produit || !guide) return { ...mesure, lignes: [] };
  const sansRepere = taillesDe(produit).filter((t) => !guide.lignes.some((l) => l.taille === t));
  return {
    ...mesure,
    lignes: guide.lignes,
    conseil: guide.conseil,
    remarque:
      sansRepere.length > 0
        ? `La taille ${sansRepere.join(", ")} est en vente, mais le guide Decathlon ne lui donne pas de repère : demandez conseil en magasin.`
        : undefined,
  };
}

/** Fiche d'exemple : aucun repère chiffré à proposer, plutôt qu'un guide inventé. */
const SANS_GUIDE: Niveau2["guideTailles"] = { mesure: "", unite: "", lignes: [] };

const PRODUITS: Record<string, Niveau2> = {
  [CHAUSSETTES]: {
    guideTailles: {
      mesure: "Votre pointure",
      unite: "pointure",
      lignes: [
        { taille: "35/38", min: 35, max: 38 },
        { taille: "39/42", min: 39, max: 42 },
        { taille: "43/46", min: 43, max: 46 },
      ],
    },
    accessoires: [
      { nom: "Chaussures de tennis", pourquoi: "La chaussette et la chaussure travaillent ensemble contre les ampoules." },
      { nom: "Bandeau éponge", pourquoi: "Garde la sueur loin des yeux pendant les longs échanges." },
      { nom: "Sac de sport avec poche à chaussures", pourquoi: "Sépare les affaires sales des propres après le match." },
    ],
    secondeVie: {
      garantie: "Garantie 1 an.",
      entretien: "Laver avec un programme délicat. Laver avant la première utilisation.",
      piecesDetachees: piecesDetacheesDe(trouverProduit(CHAUSSETTES)),
      finDeVie:
        "Talon et pointe sont renforcés pour durer. Une fois usées, elles se déposent au point de collecte textile : 79 % de coton, 18 % de polyester, 2 % de polyamide et 1 % d'élasthanne.",
    },
    miseEnSituation: [
      {
        titre: "Premier cours de tennis",
        texte: "Pensée pour le joueur débutant : les bouclettes amortissent les appuis là où le pied frotte le plus.",
      },
      {
        titre: "Toutes les raquettes",
        texte: "Badminton, padel, squash ou pickleball : le même confort pour tous les sports de raquette.",
      },
    ],
  },
  [VELO]: {
    guideTailles: guideDuVelo(trouverProduit(VELO)),
    accessoires: [
      { nom: "Casque de vélo", pourquoi: "Indispensable sur les chemins, où une chute arrive vite sur le gravier." },
      {
        nom: "Pédales automatiques",
        pourquoi: "Le vélo est livré avec des pédales plates : Decathlon conseille des pédales automatiques pour exploiter pleinement ses qualités.",
      },
      { nom: "Kit de réparation tubeless et mini-pompe", pourquoi: "Les pneus sont prêts pour le tubeless : on répare une crevaison sur place." },
      { nom: "Sacoche de cadre", pourquoi: "Pour partir à la journée avec de quoi manger et se couvrir." },
    ],
    secondeVie: {
      garantie: "Garantie à vie pour le cadre, 5 ans pour la fourche carbone, 2 ans pour la peinture et composants.",
      entretien:
        "Après le lavage, frotter avec un chiffon sec, lubrifier la transmission et ranger le vélo dans un endroit frais et sec, à l'abri de l'air salin.",
      piecesDetachees: piecesDetacheesDe(trouverProduit(VELO)),
      finDeVie:
        "Cadre en aluminium garanti à vie et pièces détachées disponibles : ce vélo se répare plutôt qu'il ne se remplace, et l'aluminium se recycle.",
    },
    miseEnSituation: [
      {
        titre: "Sortie du week-end",
        texte: "Route, gravier, chemin de terre ou sous-bois : 12 vitesses et des pneus de 45 mm pour enchaîner les terrains.",
      },
      {
        titre: "Voyage à vélo",
        texte: "Il accepte une charge, dans la limite de 110 kg pour le cycliste et son équipement réunis.",
      },
    ],
  },
  [SAC]: {
    guideTailles: SANS_GUIDE,
    accessoires: [
      { nom: "Gourde 1 L", pourquoi: "Une réserve d'eau en plus de la poche à eau pour les longues étapes." },
      { nom: "Bâtons de marche", pourquoi: "Ils soulagent les genoux dans les descentes, sac chargé." },
    ],
    secondeVie: {
      garantie: "Garantie 2 ans.",
      entretien: "Vider le sac et le laisser sécher ouvert après chaque sortie. Laver à la main, à l'eau tiède.",
      finDeVie: "Réparable en magasin, reprise possible.",
    },
    miseEnSituation: [
      { titre: "Randonnée à la journée", texte: "L'eau, le pique-nique et une veste : 20 L suffisent pour une sortie sans nuit dehors." },
      { titre: "Averse en chemin", texte: "La housse de pluie intégrée se déplie et protège le sac et son contenu." },
    ],
  },
  [TENTE]: {
    guideTailles: SANS_GUIDE,
    accessoires: [
      { nom: "Matelas gonflable", pourquoi: "Il isole du sol froid et humide : la nuit est plus confortable." },
      { nom: "Lampe frontale", pourquoi: "Les mains libres pour monter le camp à la nuit tombée." },
    ],
    secondeVie: {
      garantie: "Garantie 2 ans.",
      entretien: "Toujours faire sécher la tente avant de la ranger dans sa housse.",
      finDeVie: "Arceaux remplaçables à l'unité : un arceau cassé ne condamne pas la tente.",
    },
    miseEnSituation: [
      { titre: "Week-end au camping", texte: "Les arceaux reliés entre eux se montent sans notice : la tente est debout avant la nuit." },
      { titre: "Lever du soleil", texte: "La chambre au tissu sombre garde l'ombre quand le jour se lève tôt." },
    ],
  },
  [BALLON]: {
    guideTailles: SANS_GUIDE,
    accessoires: [
      { nom: "Pompe", pourquoi: "Un ballon bien gonflé garde un rebond régulier." },
      { nom: "Sac à ballons", pourquoi: "Pour emporter les ballons de l'équipe à l'entraînement." },
    ],
    secondeVie: {
      garantie: "Garantie 2 ans.",
      entretien: "Nettoyer à l'eau claire et à l'éponge, puis laisser sécher à l'air libre.",
      finDeVie: "En fin de vie, il peut être recyclé en revêtement de terrain.",
    },
    miseEnSituation: [
      { titre: "Match du dimanche", texte: "La taille 5 est celle des matchs adultes." },
      { titre: "Entraînement", texte: "Cousu machine, il encaisse les frappes répétées d'une séance à l'autre." },
    ],
  },
  [GOURDE]: {
    guideTailles: SANS_GUIDE,
    accessoires: [
      { nom: "Housse", pourquoi: "Elle protège la gourde des chocs dans le sac." },
      { nom: "Bouchon sport", pourquoi: "Pour boire d'une main, sans s'arrêter." },
    ],
    secondeVie: {
      garantie: "Garantie 2 ans.",
      entretien: "Rincer après chaque usage et laisser sécher bouchon ouvert.",
      finDeVie: "Bouchon et joint vendus séparément : on remplace la pièce usée, pas la gourde.",
    },
    miseEnSituation: [
      { titre: "Randonnée", texte: "La double paroi garde l'eau fraîche pendant la marche." },
      { titre: "Au quotidien", texte: "Une gourde réutilisable remplace les bouteilles en plastique jetables." },
    ],
  },
};

export function niveau2De(supermodelId: string): Niveau2 | undefined {
  return Object.hasOwn(PRODUITS, supermodelId) ? PRODUITS[supermodelId] : undefined;
}

/**
 * Taille conseillée d'après la pointure (chaussettes) ou la taille en cm (vélo).
 * Entre deux tailles (mesure pile sur la limite), la plus petite, comme le conseille Decathlon ;
 * une demi-pointure entre deux tranches (38,5) prend la tranche du dessus. Voir `tailleDans`.
 */
export function tailleConseillee(supermodelId: string, mesure: number): string | undefined {
  return tailleDans(niveau2De(supermodelId)?.guideTailles.lignes ?? [], mesure);
}

/** Volet « en 2046 » : l'invention du musée qui a transformé le produit, et sa salle. */
const EN_2046: Record<string, { invention: string; texte: string }> = {
  [CHAUSSETTES]: {
    invention: "jeux-zero-carbone",
    texte:
      "Souvenir de 2046 : pour les Jeux zéro carbone, chaque tenue de sport devait pouvoir être recyclée. Depuis, une chaussette usée redevient du fil, et le coton de vos échanges de tennis repart pour un nouveau match.",
  },
  [BALLON]: {
    invention: "arbitrage-video",
    texte:
      "En 2018, l'arbitrage vidéo arrive à la Coupe du monde : on revoit les actions litigieuses. En 2046, le ballon lui-même porte un capteur qui mesure chaque frappe et conseille le joueur.",
  },
  [GOURDE]: {
    invention: "jeux-zero-carbone",
    texte:
      "Souvenir de 2046 : aux Jeux zéro carbone, plus aucune bouteille jetable dans les tribunes, chacun venait avec sa gourde. Celle-ci mesure aussi ton hydratation et te prévient avant le coup de chaud.",
  },
  [VELO]: {
    invention: "velo-libre-service",
    texte:
      "Tout a commencé en 2007 avec les vélos en libre-service : on a redécouvert la ville à vélo. En 2046, les pistes cyclables relient les villes aux chemins de campagne, le terrain de jeu rêvé d'un vélo gravel.",
  },
};

export type Volet2046 = {
  texte: string;
  invention: { id: string; titre: string; annee: number; lien: string };
  salle: { nom: string; lien: string };
};

export function volet2046De(supermodelId: string): Volet2046 | undefined {
  const lien = EN_2046[supermodelId];
  const invention = lien && trouverInvention(lien.invention);
  const salle = invention && listerSalles().find((s) => s.id === invention.salle);
  if (!lien || !invention || !salle) return undefined;
  return {
    texte: lien.texte,
    invention: { id: invention.id, titre: invention.titre, annee: invention.annee, lien: `/inventions/${invention.id}` },
    salle: { nom: salle.nom, lien: `/salles/${salle.id}` },
  };
}

/* ===== #99 : mise en situation terrain interactive et ordre des blocs par gabarit ===== */

export type IdTerrain = "route" | "gravier" | "boue";
export type ConseilsTerrain = { pression: string; pneus: string; accessoires: string; apres: string };
export type Terrain = { id: IdTerrain; nom: string; conseils: ConseilsTerrain };

/**
 * Conseils par terrain pour le vélo, appuyés sur la fiche Decathlon : pneus Touareg 45 mm, pression en chambre
 * à air de 2,5 bar (38 psi) à 3,5 bar (51 psi), pneus de 35 à 50 mm, tubeless possible (valves 8551979, liquide
 * 8363393), cadre et fourche compatibles garde-boue et porte-bagage, pas de jet haute pression au lavage.
 */
const TERRAINS: Record<string, Terrain[]> = {
  [VELO]: [
    {
      id: "route",
      nom: "Route",
      conseils: {
        pression: "3,5 bar (51 psi), le maximum du pneu : il roule plus vite et use moins.",
        pneus: "Les Touareg 45 mm d'origine conviennent ; le cadre accepte jusqu'à 35 mm pour gagner en vitesse.",
        accessoires: "Un porte-bagage (cadre compatible) pour aller au travail ou partir en voyage.",
        apres: "Vérifier la pression et les freins avant chaque sortie.",
      },
    },
    {
      id: "gravier",
      nom: "Gravier",
      conseils: {
        pression: "Autour de 3 bar (44 psi), au milieu de la plage du pneu : confort et rendement.",
        pneus: "Passer en tubeless (valves 8551979 et liquide 8363393) : les petites crevaisons se referment seules.",
        accessoires: "Un kit de réparation tubeless et une mini-pompe pour repartir sur place.",
        apres: "Un coup de chiffon sec sur la transmission, puis la lubrifier.",
      },
    },
    {
      id: "boue",
      nom: "Boue",
      conseils: {
        pression: "2,5 bar (38 psi), le minimum en chambre à air : plus d'adhérence quand ça glisse.",
        pneus: "Le cadre et la fourche acceptent des pneus jusqu'à 50 mm : plus larges, ils accrochent mieux.",
        accessoires: "Des garde-boue (cadre et fourche compatibles) pour rester au sec.",
        apres: "Nettoyer après la sortie, sans jet haute pression, puis sécher et lubrifier la transmission.",
      },
    },
  ],
};

export function terrainsDe(supermodelId: string): Terrain[] {
  return TERRAINS[supermodelId] ?? [];
}

export function conseilsTerrain(supermodelId: string, terrain: IdTerrain): ConseilsTerrain | undefined {
  return terrainsDe(supermodelId).find((t) => t.id === terrain)?.conseils;
}

export type IdBloc = "situation" | "terrain" | "tailles" | "accessoires" | "secondeVie" | "en2046";

/** Au quotidien, on part de l'usage ; pour l'équipement technique, des mesures et du terrain. */
export function ordreDesBlocs(gabarit: "simple" | "technique"): IdBloc[] {
  return gabarit === "technique"
    ? ["tailles", "terrain", "accessoires", "secondeVie", "en2046"]
    : ["situation", "tailles", "accessoires", "secondeVie", "en2046"];
}

/** Classe du thème de la fiche (styles dans src/app/boutique/_niveau2/moules.css). */
export const MOULE = { simple: "moule-quotidien", technique: "moule-technique" } as const;

/** Couleurs des deux thèmes, reprises telles quelles dans moules.css et vérifiées par les tests. */
export const COULEURS_MOULES = {
  quotidien: { fond: "#fff8ec", texte: "#1c1917", accent: "#9a3412", trait: "#e7d8c3" },
  technique: { fond: "#0f172a", texte: "#e2e8f0", accent: "#7dd3fc", attenue: "#94a3b8", etiquette: "#cbd5e1", trait: "#334155" },
} as const;
