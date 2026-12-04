import { describe, expect, it } from "vitest";
import { listerProduits } from "../../../lib/boutique/produits";
import { chercher, listerSalles } from "../../../lib/donnees/inventions";
import { PLACES, planDuMusee, ZONE_DE_SALLE, type EntreePlan } from "./plan";

const defis = ["greenskill", "mcp", "ux", "tps", "cameleon"].map((id) => ({ id, nom: id, objectif: "" }));
const entree: EntreePlan = {
  salles: listerSalles(),
  inventions: chercher({}),
  defis,
  produits: listerProduits().map((p) => ({ id: p.supermodelId, nom: p.webLabel })),
  photos: {
    "crispr-cas9": {
      fichier: "/musee3d/photos/crispr-cas9.jpg",
      auteur: "Ada Photographe",
      licence: "CC BY 4.0",
      source: "https://commons.wikimedia.org/",
    },
  },
};
const { zones } = planDuMusee(entree);
const ids = (elements: { id: string }[]) => elements.map((e) => e.id);

/** 8 inventions en santé, de 2030 à 2037, données dans le désordre. */
const santePleine = planDuMusee({
  ...entree,
  inventions: [2037, 2030, 2036, 2031, 2035, 2032, 2034, 2033].map((annee) => ({
    ...entree.inventions[0],
    salle: "sante",
    id: `i${annee}`,
    annee,
  })),
}).zones.sante;

describe("planDuMusee", () => {
  it("place chaque invention dans la zone de sa salle", () => {
    expect(entree.inventions).toHaveLength(30);
    for (const { id, salle } of entree.inventions) {
      expect(zones[ZONE_DE_SALLE[salle]].cadres).toContainEqual(expect.objectContaining({ type: "invention", id }));
    }
  });

  it("donne à la zone le nom de sa salle", () => {
    expect(zones.atrium.nom).toBe("Société");
    expect(zones.boutique.nom).toBe("Sport");
  });

  it("remplit par année puis ajoute le cartel", () => {
    const { cadres } = zones.sante;
    expect(cadres).toHaveLength(6);
    const annees = cadres.flatMap((e) => (e.type === "invention" ? [e.annee] : []));
    expect(annees).toEqual(annees.toSorted((a, b) => a - b));
    expect(cadres.at(-1)).toMatchObject({ type: "salle", id: "sante" });
  });

  it("ne dépasse jamais le nombre de places", () => {
    expect(ids(santePleine.cadres)).toEqual(["i2030", "i2031", "i2032", "i2033", "i2034", "i2035"]);
    for (const [zone, { cadres }] of Object.entries(zones)) {
      expect(cadres.length).toBeLessThanOrEqual(PLACES[zone as keyof typeof PLACES]);
    }
  });

  it("garde dans les objets, donc dans la vue liste, ce qui n'a pas de place au mur", () => {
    expect(ids(santePleine.objets)).toEqual(["i2036", "i2037", "sante"]);
    expect(ids(zones.atrium.objets)).toEqual(["societe"]);
  });

  it("accroche la photo et son crédit, ou rien", () => {
    const inventions = zones.sante.cadres.filter((e) => e.type === "invention");
    const avec = inventions.find((e) => e.id === "crispr-cas9");
    expect(avec?.image).toBe("/musee3d/photos/crispr-cas9.jpg");
    expect(avec?.credit).toContain("Ada Photographe");
    expect(avec?.credit).toContain("CC BY 4.0");
    const sans = inventions.find((e) => e.id !== "crispr-cas9");
    expect(sans).toMatchObject({ image: null, credit: null });
  });

  it("place les défis, les produits et les jeux", () => {
    expect(ids(zones.defis.cadres)).toEqual(ids(defis));
    expect(ids(zones.boutique.objets).slice(0, 2)).toEqual(["300219", "342976"]);
    expect(ids(zones.jeu.objets).toSorted()).toEqual(["blackjack", "bluff", "collection", "course", "jackpot", "roulette"]);
  });

  it("donne un identifiant unique à chaque élément, pour ?voir=", () => {
    const tous = Object.values(zones).flatMap((z) => ids([...z.cadres, ...z.objets]));
    expect(new Set(tous).size).toBe(tous.length);
  });

  it("donne un musée sans cadre quand il n'y a pas de contenu", () => {
    const vide = planDuMusee({ salles: [], inventions: [], defis: [], produits: [], photos: {} });
    expect(Object.values(vide.zones).flatMap((z) => z.cadres)).toEqual([]);
  });
});
