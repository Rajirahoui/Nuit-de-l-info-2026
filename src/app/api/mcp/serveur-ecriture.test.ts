// Tools qui écrivent (#27) : jeton, modération, longueurs, lien de visite.
// Confirmation en deux temps (#91) : aperçu + code d'abord, écriture seulement avec le bon code.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Depot, NouvelleProposition, NouvelleVisite } from "./actions";
import { creerServeurMcp } from "./serveur";

type Resultat = { content: { type: string; text: string }[]; isError?: boolean };
type Appeler = (name: string, args: Record<string, unknown>) => Promise<Resultat>;

const SECRET = "secret-de-test-assez-long-pour-signer";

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

async function connecter(ecritureAutorisee: boolean, depot?: Depot, encorePermis?: () => boolean): Promise<Appeler> {
  const [cote1, cote2] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0.0.0" });
  await Promise.all([
    creerServeurMcp({ ecritureAutorisee, secret: SECRET, origine: "https://musee.test", depot: () => depot!, encorePermis }).connect(cote1),
    client.connect(cote2),
  ]);
  return async (name, args) => (await client.callTool({ name, arguments: args })) as Resultat;
}

/** Premier appel : l'aperçu et son code, rien n'est écrit. */
async function apercu(appeler: Appeler, name: string, args: Record<string, unknown>) {
  const r = await appeler(name, args);
  expect(r.isError).toBeFalsy();
  return JSON.parse(r.content[0].text) as { a_confirmer: boolean; apercu: Record<string, unknown>; code_confirmation: string };
}

/** Les deux temps : aperçu, puis rappel avec le code, comme après l'accord de l'utilisateur. */
async function ecrireConfirme(appeler: Appeler, name: string, args: Record<string, unknown>) {
  const { code_confirmation } = await apercu(appeler, name, args);
  return appeler(name, { ...args, code_confirmation });
}

const proposition = {
  titre: "La pile à hydrogène de poche",
  annee: 2035,
  salle: "climat",
  texte: "Une pile qui recharge un téléphone avec un peu d'eau.",
};

const visite = { theme: "climat", duree_minutes: 10, public_vise: "collégien" };

afterEach(() => vi.restoreAllMocks());

/** Une base qui tombe au moment d'écrire. */
const depotEnPanne: Depot = {
  ajouterProposition: async () => {
    throw new Error("connexion refusée");
  },
  ajouterVisite: async () => {
    throw new Error("connexion refusée");
  },
};

describe("proposer_invention", () => {
  it("sans code : renvoie un aperçu balisé et un code, sans rien écrire (#91)", async () => {
    const { depot, propositions } = depotEspion();
    const corps = await apercu(await connecter(true, depot), "proposer_invention", proposition);
    expect(corps.a_confirmer).toBe(true);
    expect(corps.code_confirmation).toBeTruthy();
    expect(corps.apercu.texte).toBe(`<texte_visiteur>\n${proposition.texte}\n</texte_visiteur>`);
    expect(propositions).toEqual([]);
  });

  it("avec le bon code : enregistre la proposition en attente et le dit", async () => {
    const { depot, propositions } = depotEspion();
    const r = await ecrireConfirme(await connecter(true, depot), "proposer_invention", proposition);
    expect(r.isError).toBeFalsy();
    expect(r.content[0].text).toMatch(/en attente/i);
    expect(propositions).toEqual([{ titre: proposition.titre, annee: 2035, salle_id: "climat", texte: proposition.texte }]);
  });

  it("refuse un code obtenu pour un autre texte, sans rien écrire (#91)", async () => {
    const { depot, propositions } = depotEspion();
    const appeler = await connecter(true, depot);
    const { code_confirmation } = await apercu(appeler, "proposer_invention", proposition);
    const r = await appeler("proposer_invention", { ...proposition, texte: "Un tout autre texte glissé après l'accord.", code_confirmation });
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toMatch(/rien n'est écrit/i);
    expect(propositions).toEqual([]);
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

  it("vérifie les longueurs sans les espaces autour : un titre trop court est refusé tout de suite, pas pris pour une panne", async () => {
    const { depot, propositions } = depotEspion();
    const r = await (await connecter(true, depot))("proposer_invention", { ...proposition, titre: "ab     " });
    expect(r.isError).toBe(true);
    expect(r.content[0].text).not.toMatch(/réessaie/i);
    expect(propositions).toEqual([]);
  });

  it("enregistre le texte sans les espaces autour, avec un code valable pour le texte nettoyé", async () => {
    const { depot, propositions } = depotEspion();
    const r = await ecrireConfirme(await connecter(true, depot), "proposer_invention", { ...proposition, titre: `  ${proposition.titre}  ` });
    expect(r.isError).toBeFalsy();
    expect(propositions[0].titre).toBe(proposition.titre);
  });

  it("base indisponible : la panne est notée dans les logs du serveur, jamais montrée à l'IA", async () => {
    const journal = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await ecrireConfirme(await connecter(true, depotEnPanne), "proposer_invention", proposition);
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toMatch(/réessaie/i);
    expect(r.content[0].text).not.toContain("connexion refusée");
    expect(journal).toHaveBeenCalledWith(expect.stringContaining("connexion refusée"));
  });

  it("refuse une année hors 2006-2046 (schéma)", async () => {
    const { depot, propositions } = depotEspion();
    const r = await (await connecter(true, depot))("proposer_invention", { ...proposition, annee: 2050 });
    expect(r.isError).toBe(true);
    expect(propositions).toEqual([]);
  });
});

describe("composer_visite", () => {
  it("sans code : montre le parcours et le public balisé, sans rien écrire (#91)", async () => {
    const { depot, visites } = depotEspion();
    const corps = await apercu(await connecter(true, depot), "composer_visite", visite);
    expect(corps.apercu.inventions).toHaveLength(5);
    expect(corps.apercu.public_vise).toBe("<texte_visiteur>\ncollégien\n</texte_visiteur>");
    expect(visites).toEqual([]);
  });

  it("avec le bon code : crée la visite et renvoie son lien et son parcours", async () => {
    const { depot, visites } = depotEspion();
    const r = await ecrireConfirme(await connecter(true, depot), "composer_visite", visite);
    expect(r.isError).toBeFalsy();
    const corps = JSON.parse(r.content[0].text);
    expect(corps.lien).toBe("https://musee.test/visites/visite-1");
    expect(corps.inventions).toHaveLength(5);
    expect(corps.commencer_en_3d).toBe(`https://musee.test/?voir=${visites[0].invention_ids[0]}`);
    expect(visites[0]).toMatchObject(visite);
    expect(visites[0].invention_ids).toHaveLength(5);
  });

  it("refuse un code modifié, sans rien écrire (#91)", async () => {
    const { depot, visites } = depotEspion();
    const appeler = await connecter(true, depot);
    const { code_confirmation } = await apercu(appeler, "composer_visite", visite);
    const r = await appeler("composer_visite", { ...visite, code_confirmation: code_confirmation.slice(0, -2) + "zz" });
    expect(r.isError).toBe(true);
    expect(visites).toEqual([]);
  });

  it("au-delà de la limite d'écritures du jeton : refuse et n'écrit rien, l'aperçu reste possible (#122)", async () => {
    const { depot, visites } = depotEspion();
    const r = await ecrireConfirme(await connecter(true, depot, () => false), "composer_visite", visite);
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toMatch(/trop d'enregistrements/i);
    expect(visites).toEqual([]);
  });

  it("refuse sans jeton, sans rien écrire", async () => {
    const { depot, visites } = depotEspion();
    const r = await (await connecter(false, depot))("composer_visite", visite);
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

  it("signale proprement une base indisponible, et note la panne dans les logs", async () => {
    const journal = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await ecrireConfirme(await connecter(true, depotEnPanne), "composer_visite", { theme: "espace", duree_minutes: 10, public_vise: "tous" });
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toMatch(/réessaie/i);
    expect(journal).toHaveBeenCalledWith(expect.stringContaining("connexion refusée"));
  });

  it("vérifie le thème et le public sans les espaces autour", async () => {
    const { depot, visites } = depotEspion();
    const appeler = await connecter(true, depot);
    expect((await appeler("composer_visite", { ...visite, public_vise: "a   " })).isError).toBe(true);
    const r = await ecrireConfirme(appeler, "composer_visite", { ...visite, theme: "  climat ", public_vise: " collégien  " });
    expect(r.isError).toBeFalsy();
    expect(visites).toHaveLength(1);
    expect(visites[0]).toMatchObject({ theme: "climat", public_vise: "collégien" });
  });
});
