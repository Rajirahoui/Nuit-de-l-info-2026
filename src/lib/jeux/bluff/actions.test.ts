import { beforeEach, describe, expect, it, vi } from "vitest";

// Rien ne dépend du vrai hasard, de la base ni de l'horloge :
// `tirage` : ce que le serveur « tire au sort », sur 2^31 ; `erreur` : ce que la base répond à la place d'un succès ;
// `appels` : les fonctions SQL appelées ; `lignes` : la collection relue après la mise ("panne" : la lecture plante) ;
// `limiteOk` : la limite de manches misées laisse passer ou non.
const session = vi.hoisted(() => ({
  joueur: null as string | null,
  tirage: 0,
  erreur: null as string | null,
  appels: [] as string[],
  lignes: [] as { invention_id: string; quantite: number }[] | null | "panne",
  limiteOk: true,
}));
vi.mock("node:crypto", async (original) => ({ ...(await original<typeof import("node:crypto")>()), randomInt: () => session.tirage }));
vi.mock("../../supabase/serveur", () => ({
  joueurConnecte: async () => session.joueur,
  clientServeur: () => ({
    rpc: async (fonction: string) => {
      session.appels.push(fonction);
      return session.erreur ? { data: null, error: { message: session.erreur } } : { data: 0, error: null };
    },
  }),
  clientVisiteur: async () => {
    if (session.lignes === "panne") throw new Error("base injoignable");
    return { from: () => ({ select: async () => ({ data: session.lignes }) }) };
  },
}));
vi.mock("./limite", () => ({
  limiteurMises: { autoriser: () => (session.limiteOk ? { ok: true, restant: 1 } : { ok: false, reessayerDansMs: 1000 }) },
}));

import { messageCarte } from "../../cartes/celebration";
import { carteGagnee } from "../course/course";
import { estAuMusee } from "./bluff";
import { nouvelleManche, repondre } from "./actions";

const JOUEUR = "aaaaaaaa-0000-4000-8000-000000000003";
const MOITIE = 2 ** 30; // randomInt(2 ** 31) / 2 ** 31 = 0,5
const TERMINEE = { ok: false, code: "manche_terminee" };
const POUR_LE_SCORE = { carteGagnee: null, cartePerdue: null, celebration: null, cartes: null };

/** Le serveur distribue une vraie invention (tirage sous la moitié) ou un bluff, et le test garde son jeton. */
async function distribuer(vraie: boolean) {
  session.tirage = vraie ? 0 : MOITIE;
  return nouvelleManche();
}

beforeEach(() => {
  session.joueur = null;
  session.tirage = 0;
  session.erreur = null;
  session.appels = [];
  session.lignes = [];
  session.limiteOk = true;
});

describe("nouvelleManche", () => {
  // Une chance sur deux : un tirage sous la moitié donne une vraie invention, à partir de la moitié un bluff.
  it.each([
    ["une vraie invention", true],
    ["un bluff", false],
  ])("distribue %s selon le hasard du serveur : une carte et un jeton, rien qui dise si elle est vraie", async (_cas, vraie) => {
    const manche = await distribuer(vraie);
    expect(Object.keys(manche).sort()).toEqual(["carte", "jeton"]);
    expect(Object.keys(manche.carte).sort()).toEqual(["annee", "salle", "texte", "titre"]);
    expect(manche.jeton).toMatch(/^[0-9a-f-]{36}$/);
    expect(estAuMusee(manche.carte.titre)).toBe(vraie);
  });

  it("donne un jeton différent à chaque manche, même pour la même carte", async () => {
    const [a, b] = [await distribuer(true), await distribuer(true)];
    expect(a.carte).toEqual(b.carte);
    expect(a.jeton).not.toBe(b.jeton);
  });
});

describe("repondre, pour le score", () => {
  it.each([
    ["vraie invention, « vrai »", true, "vrai", true],
    ["vraie invention, « bluff »", true, "bluff", false],
    ["bluff, « vrai »", false, "vrai", false],
    ["bluff, « bluff »", false, "bluff", true],
  ] as const)("juge la carte que le serveur a distribuée : %s", async (_cas, vraie, pari, gagne) => {
    const { jeton } = await distribuer(vraie);
    expect(await repondre(jeton, pari)).toEqual({ ok: true, etaitVraie: vraie, gagne, ...POUR_LE_SCORE });
    expect(session.appels).toEqual([]);
  });

  it("refuse un jeton que le serveur n'a pas distribué (un titre envoyé par le navigateur ne juge plus rien)", async () => {
    expect(await repondre("Un titre inventé", "bluff")).toEqual(TERMINEE);
    expect(await repondre("Les ciseaux génétiques CRISPR-Cas9", "vrai", "crispr-cas9")).toEqual({ ok: false, code: "non_connecte" });
  });

  it("une manche ne se joue qu'une fois : connaître la réponse ne permet pas de la rejouer avec une mise", async () => {
    const { jeton } = await distribuer(true);
    await repondre(jeton, "bluff");
    session.joueur = JOUEUR;
    expect(await repondre(jeton, "vrai")).toEqual(TERMINEE);
    expect(await repondre(jeton, "vrai", "crispr-cas9")).toEqual(TERMINEE);
    expect(session.appels).toEqual([]);
  });

  it.each([
    ["un pari inconnu", "peut-être", undefined, "pari"],
    ["une carte misée vide", "vrai", "", "carte"],
  ])("refuse %s, sans consommer la manche", async (_cas, pari, carte, message) => {
    const { jeton } = await distribuer(true);
    // @ts-expect-error : un client peut envoyer n'importe quoi
    await expect(repondre(jeton, pari, carte)).rejects.toThrow(message);
    expect(await repondre(jeton, "vrai")).toMatchObject({ ok: true, gagne: true });
  });
});

describe("repondre, avec une carte misée", () => {
  it("refuse un joueur non connecté, par une valeur, sans toucher la base ni consommer la manche", async () => {
    const { jeton } = await distribuer(true);
    expect(await repondre(jeton, "vrai", "crispr-cas9")).toEqual({ ok: false, code: "non_connecte" });
    expect(session.appels).toEqual([]);
    expect(await repondre(jeton, "vrai")).toMatchObject({ ok: true });
  });

  it("perdu : la carte misée est retirée, et la collection relue revient avec la réponse (sans les Mythiques)", async () => {
    session.joueur = JOUEUR;
    session.lignes = [
      { invention_id: "claude", quantite: 1 },
      { invention_id: "dart", quantite: 2 },
    ];
    const { jeton } = await distribuer(false);
    expect(await repondre(jeton, "vrai", "crispr-cas9")).toEqual({
      ok: true,
      etaitVraie: false,
      gagne: false,
      carteGagnee: null,
      cartePerdue: "crispr-cas9",
      celebration: null,
      cartes: [{ id: "dart", titre: "DART dévie un astéroïde", grade: "Rare", quantite: 2 }],
    });
    expect(session.appels).toEqual(["retirer_carte"]);
  });

  it.each([
    ["une Légendaire : la carte gagnée est Mythique, la réponse porte la phrase de fête", "crispr-cas9", "Mythique"],
    ["une Rare : la carte gagnée est Épique, pas de fête", "dart", "Épique"],
  ] as const)("gagné en misant %s", async (_cas, misee, gradeGagne) => {
    session.joueur = JOUEUR;
    const { jeton } = await distribuer(true); // tirage 0 : c'est aussi la graine de la carte gagnée
    const gagnee = carteGagnee(gradeGagne, 0);
    expect(await repondre(jeton, "vrai", misee)).toEqual({
      ok: true,
      etaitVraie: true,
      gagne: true,
      carteGagnee: gagnee,
      cartePerdue: null,
      celebration: messageCarte(gagnee),
      cartes: [],
    });
    expect(messageCarte(gagnee) === null).toBe(gradeGagne !== "Mythique");
    expect(session.appels).toEqual(["retirer_carte", "ajouter_carte", "ajouter_carte"]);
  });

  it.each([
    ["la lecture ne renvoie rien", null],
    ["la lecture plante", "panne"],
  ] as const)("collection illisible après la mise (%s) : la mise est réglée, `cartes` vaut null", async (_cas, lignes) => {
    session.joueur = JOUEUR;
    session.lignes = lignes;
    const { jeton } = await distribuer(false);
    expect(await repondre(jeton, "bluff", "dart")).toMatchObject({ ok: true, gagne: true, cartes: null });
  });

  it.each([
    ["carte que le joueur n'a plus", () => (session.erreur = "carte_absente"), { ok: false, code: "carte_absente" }, ["retirer_carte"]],
    ["trop de manches misées", () => (session.limiteOk = false), { ok: false, code: "trop_de_mises" }, []],
  ])("%s : refus par une valeur, et la manche reste jouable", async (_cas, preparer, refus, appels) => {
    session.joueur = JOUEUR;
    const { jeton } = await distribuer(true);
    preparer();
    expect(await repondre(jeton, "vrai", "dart")).toEqual(refus);
    expect(session.appels).toEqual(appels);

    session.erreur = null;
    session.limiteOk = true;
    expect(await repondre(jeton, "vrai", "dart")).toMatchObject({ ok: true, gagne: true });
  });

  it.each([
    ["une panne de la base", "dart", () => (session.erreur = "connexion perdue"), "connexion perdue"],
    ["une Mythique misée", "claude", () => undefined, "mise_mythique"],
  ])("%s reste une erreur, pas un refus, et rend la manche", async (_cas, misee, preparer, message) => {
    session.joueur = JOUEUR;
    const { jeton } = await distribuer(true);
    preparer();
    await expect(repondre(jeton, "vrai", misee)).rejects.toThrow(message);

    session.erreur = null;
    expect(await repondre(jeton, "vrai", "dart")).toMatchObject({ ok: true, gagne: true });
  });
});
