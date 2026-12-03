// Boutique niveau 2 (#31) : tailles, accessoires, seconde vie, mise en situation.
// Repérés par le numéro Decathlon (supermodelId) des JSON du défi, importés par la #24.
// Les faits (garantie, entretien, usage, tailles) viennent des JSON Decathlon ; les accessoires
// et les mesures du vélo sont ajoutés par nous, et le guide le dit quand il est indicatif.

import { listerSalles, trouverInvention } from "../donnees/inventions";

export const CHAUSSETTES = "300219";
export const VELO = "342976";

export type LigneTaille = { taille: string; min: number; max: number };

export type Niveau2 = {
  nom: string;
  guideTailles: { mesure: string; unite: string; indicatif: boolean; lignes: LigneTaille[] };
  accessoires: { nom: string; pourquoi: string }[];
  secondeVie: { garantie: string; entretien: string; piecesDetachees: string; finDeVie: string };
  miseEnSituation: { titre: string; texte: string }[];
};

const DECATHLON = "https://www.decathlon.fr/";

const PRODUITS: Record<string, Niveau2> = {
  [CHAUSSETTES]: {
    nom: "Chaussettes de sport hautes RS 100",
    guideTailles: {
      mesure: "Votre pointure",
      unite: "pointure",
      indicatif: false,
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
      piecesDetachees: `${DECATHLON}p-a/chaussettes-de-sport-hautes-rs-100/_/N-0?mc=962376`,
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
    nom: "Vélo gravel GRVL AF, SRAM Apex 1x12v",
    guideTailles: {
      mesure: "Votre taille en cm",
      unite: "cm",
      indicatif: true,
      lignes: [
        { taille: "XS", min: 153, max: 162 },
        { taille: "S", min: 162, max: 169 },
        { taille: "M", min: 169, max: 177 },
        { taille: "L", min: 177, max: 185 },
        { taille: "XL", min: 185, max: 193 },
        { taille: "XXL", min: 193, max: 201 },
      ],
    },
    accessoires: [
      { nom: "Casque de vélo", pourquoi: "Indispensable sur les chemins, où une chute arrive vite sur le gravier." },
      { nom: "Éclairage avant et arrière", pourquoi: "Pour être vu au retour d'une sortie qui finit à la tombée de la nuit." },
      { nom: "Kit de réparation tubeless et mini-pompe", pourquoi: "Les pneus sont prêts pour le tubeless : on répare une crevaison sur place." },
      { nom: "Sacoche de cadre", pourquoi: "Pour partir à la journée avec de quoi manger et se couvrir." },
    ],
    secondeVie: {
      garantie: "Garantie à vie pour le cadre, 5 ans pour la fourche carbone, 2 ans pour la peinture et composants.",
      entretien:
        "Après le lavage, frotter avec un chiffon sec, lubrifier la transmission et ranger le vélo dans un endroit frais et sec, à l'abri de l'air salin.",
      piecesDetachees: `${DECATHLON}p-a/velo-gravel-sram-apex-1x12v-grvl-af-beige/_/N-0?mc=8766974`,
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
};

export function niveau2De(supermodelId: string): Niveau2 | undefined {
  return PRODUITS[supermodelId];
}

/**
 * Taille conseillée d'après la pointure (chaussettes) ou la taille en cm (vélo).
 * Une mesure pile sur une limite partagée (177 cm entre M et L) va à la taille du dessus ;
 * sinon les bornes sont incluses (pointure 38, 201 cm).
 */
export function tailleConseillee(supermodelId: string, mesure: number): string | undefined {
  const lignes = niveau2De(supermodelId)?.guideTailles.lignes;
  if (!lignes || !Number.isFinite(mesure)) return undefined;
  const auDessus = lignes.find((l) => mesure >= l.min && mesure < l.max);
  const bornesIncluses = lignes.find((l) => mesure >= l.min && mesure <= l.max);
  return (auDessus ?? bornesIncluses)?.taille;
}

/** Volet « en 2046 » : l'invention du musée qui a transformé le produit, et sa salle. */
const EN_2046: Record<string, { invention: string; texte: string }> = {
  [CHAUSSETTES]: {
    invention: "jeux-zero-carbone",
    texte:
      "Souvenir de 2046 : pour les Jeux zéro carbone, chaque tenue de sport devait pouvoir être recyclée. Depuis, une chaussette usée redevient du fil, et le coton de vos échanges de tennis repart pour un nouveau match.",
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
