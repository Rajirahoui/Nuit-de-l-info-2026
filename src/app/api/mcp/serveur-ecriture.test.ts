// Tools qui écrivent (#27) : jeton, modération, longueurs, lien de visite.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import type { Depot, NouvelleProposition, NouvelleVisite } from "./actions";
import { creerServeurMcp } from "./serveur";

type Resultat = { content: { type: string; text: string }[]; isError?: boolean };

function depotEspion() {
  const propositions: NouvelleProposition[] = [];
  const visites: NouvelleVisite[] = [];
  const depot: Depot = {
    async ajouterProposition(p) {
      propositions.push(p);
      return "prop-1";
    },
    async ajouterVisite(v) {
      visites.push(v);
      return "visite-1";
    },
  };
  return { depot, propositions, visites };
}

async function connecter(ecritureAutorisee: boolean, depot?: Depot) {
  const [cote1, cote2] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0.0.0" });
  await Promise.all([
    creerServeurMcp({ ecritureAutorisee, origine: "https://musee.test", depot: () => depot! }).connect(cote1),
    client.connect(cote2),
  ]);
  return async (name: string, args: Record<string, unknown>) =>
    (await client.callTool({ name, arguments: args })) as Resultat;
}

const proposition = {
  titre: "La pile à hydrogène de poche",
  annee: 2035,
  salle: "climat",
  texte: "Une pile qui recharge un téléphone avec un peu d'eau.",
};

describe("proposer_invention", () => {
  it("enregistre la proposition en attente et le dit", async () => {
    const { depot, propositions } = depotEspion();
    const r = await (await connecter(true, depot))("proposer_invention", proposition);
    expect(r.isError).toBeFalsy();
    expect(r.content[0].text).toMatch(/en attente/i);
    expect(propositions).toEqual([{ titre: proposition.titre, annee: 2035, salle_id: "climat", texte: proposition.texte }]);
  });

  it("refuse sans jeton, sans rien écrire", async () => {
    const { depot, propositions } = depotEspion();
    const r = await (await connecter(false, depot))("proposer_invention", proposition);
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toMatch(/jeton/i);
    expect(propositions).toEqual([]);
  });

  it("refuse un texte que la modération rejette, sans rien écrire", async () => {
    const { depot, propositions } = depotEspion();
    const r = await (await connecter(true, depot))("proposer_invention", { ...proposition, texte: "Voir https://exemple.test pour la suite" });
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toMatch(/lien/i);
    expect(propositions).toEqual([]);
  });

  it("refuse une année hors 2006-2046 (schéma)", async () => {
    const { depot, propositions } = depotEspion();
    const r = await (await connecter(true, depot))("proposer_invention", { ...proposition, annee: 2050 });
    expect(r.isError).toBe(true);
    expect(propositions).toEqual([]);
  });
});

describe("composer_visite", () => {
  it("crée la visite et renvoie son lien et son parcours", async () => {
    const { depot, visites } = depotEspion();
    const r = await (await connecter(true, depot))("composer_visite", { theme: "climat", duree_minutes: 10, public_vise: "collégien" });
    expect(r.isError).toBeFalsy();
    const corps = JSON.parse(r.content[0].text);
    expect(corps.lien).toBe("https://musee.test/visites/visite-1");
    expect(corps.inventions).toHaveLength(5);
    expect(visites[0]).toMatchObject({ theme: "climat", duree_minutes: 10, public_vise: "collégien" });
    expect(visites[0].invention_ids).toHaveLength(5);
  });

  it("refuse sans jeton, sans rien écrire", async () => {
    const { depot, visites } = depotEspion();
    const r = await (await connecter(false, depot))("composer_visite", { theme: "climat", duree_minutes: 10, public_vise: "collégien" });
    expect(r.isError).toBe(true);
    expect(visites).toEqual([]);
  });

  it("explique quand aucun parcours ne correspond au thème", async () => {
    const { depot, visites } = depotEspion();
    const r = await (await connecter(true, depot))("composer_visite", { theme: "cuisine moléculaire", duree_minutes: 10, public_vise: "tous" });
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toMatch(/salle/i);
    expect(visites).toEqual([]);
  });

  it("signale proprement une base indisponible", async () => {
    const depot: Depot = {
      ajouterProposition: async () => "x",
      ajouterVisite: async () => {
        throw new Error("connexion refusée");
      },
    };
    const r = await (await connecter(true, depot))("composer_visite", { theme: "espace", duree_minutes: 10, public_vise: "tous" });
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toMatch(/réessaie/i);
  });
});
