// Plan du musée 3D (#73) : quoi accrocher dans quelle zone. Le moteur 3D et la vue liste le lisent.
import type { IdSalle, InventionAvecGrade, Salle } from "@/lib/donnees/inventions";
import type { ElementMusee, IdJeu, IdZone, Photo, PlanMusee, ZonePlan } from "./types";

export type EntreePlan = {
  salles: Salle[];
  inventions: InventionAvecGrade[];
  defis: { id: string; nom: string; objectif: string }[];
  produits: { id: string; nom: string }[];
  /** Par identifiant d'invention. `fichier` est l'adresse de l'image : `/musee3d/photos/<id>.jpg`. */
  photos: Record<string, Photo>;
};

export const ZONE_DE_SALLE: Record<IdSalle, IdZone> = {
  sante: "sante",
  espace: "espace",
  numerique: "numerique",
  climat: "climat",
  societe: "atrium",
  sport: "boutique",
};

/** Nombre de cadres accrochables dans chaque zone. */
export const PLACES: Record<IdZone, number> = {
  atrium: 5,
  sante: 6,
  espace: 6,
  numerique: 7,
  climat: 7,
  boutique: 5,
  defis: 5,
  jeu: 0,
};

const JEUX: { id: IdJeu; nom: string }[] = [
  { id: "course", nom: "Course d'inventions" },
  { id: "roulette", nom: "Roulette des inventions" },
  { id: "bluff", nom: "Bluff : vrai ou faux futur" },
  { id: "blackjack", nom: "Blackjack des dates" },
  { id: "jackpot", nom: "Jackpot de parcours" },
  { id: "collection", nom: "Ma collection" },
];

export function planDuMusee({ salles, inventions, defis, produits, photos }: EntreePlan): PlanMusee {
  /** Ce qui n'a pas de place au mur passe dans les objets : la vue liste le montre quand même. */
  function zone(id: IdZone, nom: string, auMur: ElementMusee[], objets: ElementMusee[] = []): ZonePlan {
    return { nom, cadres: auMur.slice(0, PLACES[id]), objets: [...objets, ...auMur.slice(PLACES[id])] };
  }

  function accrocher({ id, titre, annee, grade }: InventionAvecGrade): ElementMusee {
    const photo = photos[id];
    return {
      type: "invention",
      id,
      titre,
      annee,
      grade,
      image: photo?.fichier ?? null,
      credit: photo ? `${photo.auteur} (${photo.licence})` : null,
    };
  }

  /** Les inventions de la salle par année, puis son cartel. */
  function galerie(id: IdZone, objets: ElementMusee[] = []): ZonePlan {
    const salle = salles.find((s) => ZONE_DE_SALLE[s.id] === id);
    if (!salle) return zone(id, "", [], objets);
    const auMur = inventions
      .filter((i) => i.salle === salle.id)
      .sort((a, b) => a.annee - b.annee)
      .map(accrocher);
    return zone(id, salle.nom, [...auMur, { type: "salle", id: salle.id, nom: salle.nom, accroche: salle.accroche }], objets);
  }

  return {
    zones: {
      atrium: galerie("atrium"),
      sante: galerie("sante"),
      espace: galerie("espace"),
      numerique: galerie("numerique"),
      climat: galerie("climat"),
      boutique: galerie(
        "boutique",
        produits.map(({ id, nom }) => ({ type: "produit", id, nom })),
      ),
      defis: zone(
        "defis",
        "Salle des défis",
        defis.map(({ id, nom, objectif }) => ({ type: "defi", id, nom, objectif })),
      ),
      jeu: zone(
        "jeu",
        "Salle de jeu",
        [],
        JEUX.map((j) => ({ type: "jeu", ...j })),
      ),
    },
  };
}
