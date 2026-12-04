import { beforeEach, describe, expect, it, vi } from "vitest";

// Une vraie requête, `after` rejoué à la main, Claude, le quota et le hasard simulés :
// on teste le remplissage de la réserve de bluffs, sans rien qui dépende du temps ou du vrai hasard.
const ia = vi.hoisted(() => ({
  configuree: true,
  quotaOk: true,
  autorisations: 0,
  /** Les appels à Claude en attente : on y répond quand le test le décide (Claude met plusieurs secondes). */
  reponses: [] as ((texte: string) => void)[],
  /** Les tâches confiées à `after`, à lancer après la réponse. */
  apres: [] as (() => Promise<void>)[],
}));
// Le serveur « tire » toujours la moitié de 2^31, soit 0,5 : chaque manche est un bluff (les vraies sont sous 0,5).
vi.mock("node:crypto", async (original) => ({ ...(await original<typeof import("node:crypto")>()), randomInt: () => 2 ** 30 }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "198.51.100.7" }) }));
vi.mock("next/server", () => ({ after: (tache: () => Promise<void>) => void ia.apres.push(tache) }));
vi.mock("../../supabase/serveur", () => ({ joueurConnecte: async () => null, clientServeur: () => ({}) }));
vi.mock("../../ia/claude", () => ({
  connexionIA: () => (ia.configuree ? { mode: "anthropic", cle: "cle-de-test", modele: "modele-de-test" } : { mode: "absente" }),
  demanderAClaude: () => new Promise((repondre) => ia.reponses.push((texte) => repondre({ ok: true, texte }))),
}));
vi.mock("../../ia/quota", async (original) => ({
  ...(await original<typeof import("../../ia/quota")>()),
  identifierVisiteur: () => "198.51.100.7",
  limiteurIA: {
    autoriser: () => {
      ia.autorisations++;
      return ia.quotaOk ? { ok: true, restant: 1 } : { ok: false, reessayerDansMs: 1000 };
    },
  },
}));

import { BLUFFS, type CarteBluff } from "./bluff";
import { nouvelleManche } from "./actions";

const inventee: CarteBluff = {
  titre: "La montre qui traduit les aboiements",
  annee: 2037,
  salle: "numerique",
  texte: "Un collier et une montre reliés traduisent en phrases simples ce que le chien veut dire. Les refuges l'adoptent en premier.",
};
/** Le bluff écrit à la main que donne le tirage fixé, quand la réserve est vide. */
const repli = BLUFFS[BLUFFS.length / 2];

/** Joue une manche (un bluff, vu le tirage fixé) puis lance ce qui a été confié à `after`. */
async function mancheBluff(): Promise<{ carte: CarteBluff; taches: Promise<void>[] }> {
  const { carte } = await nouvelleManche();
  return { carte, taches: ia.apres.splice(0).map((tache) => tache()) };
}

beforeEach(() => {
  ia.configuree = true;
  ia.quotaOk = true;
  ia.autorisations = 0;
});

// Chaque test laisse la réserve vide et sans remplissage en cours : ils ne dépendent pas de leur ordre.
describe("réserve de bluffs écrits par l'IA", () => {
  it("sans IA configurée : aucun remplissage n'est planifié, la manche sert le bluff écrit à la main", async () => {
    ia.configuree = false;
    const { carte, taches } = await mancheBluff();
    expect(carte).toEqual(repli);
    expect(taches).toHaveLength(0);
    expect(ia.autorisations).toBe(0);
    expect(ia.reponses).toHaveLength(0);
  });

  it("quota dépassé : Claude n'est pas appelé", async () => {
    ia.quotaOk = false;
    await Promise.all((await mancheBluff()).taches);
    expect(ia.autorisations).toBe(1);
    expect(ia.reponses).toHaveLength(0);
  });

  it("pendant que Claude écrit, les manches suivantes ne dépensent pas le quota du visiteur", async () => {
    const { taches } = await mancheBluff();
    for (let i = 0; i < 5; i++) await Promise.all((await mancheBluff()).taches);
    expect(ia.reponses).toHaveLength(1); // un seul appel à Claude en cours
    expect(ia.autorisations).toBe(1); // et une seule unité de quota, pas une par manche

    // Claude répond : le bluff entre dans la réserve, et la manche suivante le sert à la place du bluff écrit à la main.
    ia.reponses.shift()!(JSON.stringify(inventee));
    await Promise.all(taches);
    ia.quotaOk = false; // pas de nouveau remplissage : le test rend la réserve vide et au repos
    const suivante = await mancheBluff();
    await Promise.all(suivante.taches);
    expect(suivante.carte).toEqual(inventee);
    expect(ia.reponses).toHaveLength(0);
    expect(ia.autorisations).toBe(2); // la réserve est de nouveau vide : cette fois le quota est consulté
    expect((await mancheBluff()).carte).toEqual(repli);
  });
});
