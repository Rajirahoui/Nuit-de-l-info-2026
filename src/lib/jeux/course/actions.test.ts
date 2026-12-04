import { beforeEach, describe, expect, it, vi } from "vitest";

// `graine` : ce que le serveur « tire au sort » (fixé par le test, jamais de vrai hasard) ;
// `erreur` : ce que la base répond à la place d'un succès ; `appels` : les fonctions SQL appelées.
const session = vi.hoisted(() => ({ joueur: null as string | null, graine: 0, erreur: null as string | null, appels: [] as string[] }));
vi.mock("node:crypto", () => ({ randomInt: () => session.graine }));
vi.mock("../../supabase/serveur", () => ({
  joueurConnecte: async () => session.joueur,
  clientServeur: () => ({
    rpc: async (fonction: string) => {
      session.appels.push(fonction);
      return session.erreur ? { data: null, error: { message: session.erreur } } : { data: 1, error: null };
    },
  }),
}));

import { courir } from "./actions";
import { messageCarte } from "../../cartes/celebration";
import { carteGagnee, coureursDe, tirer } from "./course";

const JOUEUR = "aaaaaaaa-0000-4000-8000-000000000001";
// Une course comme la page en tire : 4 inventions de 4 salles différentes, sans Mythique.
const course = ["crispr-cas9", "accord-de-paris", "fusee-reutilisable", "arbitrage-video"];
const [a, b] = course;
const mise = { carte: "dart", pari: a }; // DART est Rare : gagné, la carte gagnée est Épique

/** La première graine qui fait gagner (ou perdre) le coureur `a`. */
const graineOu = (gagne: boolean) => {
  let g = 0;
  while ((tirer(coureursDe(course), g) === a) !== gagne) g++;
  return g;
};

beforeEach(() => {
  session.joueur = null;
  session.graine = 0;
  session.erreur = null;
  session.appels = [];
});

describe("courir", () => {
  it("refuse un visiteur non connecté, par une valeur et sans toucher la base", async () => {
    expect(await courir(course, mise)).toEqual({ ok: false, code: "non_connecte" });
    expect(session.appels).toEqual([]);
  });

  it("joueur connecté, pari gagné : la mise est retirée puis rendue, et une carte est gagnée", async () => {
    session.joueur = JOUEUR;
    session.graine = graineOu(true);
    expect(await courir(course, mise)).toEqual({
      ok: true,
      gagnant: a,
      gagne: true,
      carteGagnee: carteGagnee("Épique", session.graine),
      cartePerdue: null,
      celebration: null,
    });
    expect(session.appels).toEqual(["retirer_carte", "ajouter_carte", "ajouter_carte"]);
  });

  it("pari gagné avec une Légendaire : la carte gagnée est Mythique, et la réponse porte la phrase de fête", async () => {
    session.joueur = JOUEUR;
    session.graine = graineOu(true);
    const gagnee = carteGagnee("Mythique", session.graine);
    const r = await courir(course, { carte: "vaccins-arnm", pari: a });
    expect(r).toMatchObject({ ok: true, gagne: true, carteGagnee: gagnee, celebration: messageCarte(gagnee) });
    expect(messageCarte(gagnee)).toMatch(/^Jackpot ! Carte .+ : \+1 000 coins$/);
  });

  it("joueur connecté, pari perdu : la mise est retirée, rien n'est rendu", async () => {
    session.joueur = JOUEUR;
    session.graine = graineOu(false);
    const gagnant = tirer(coureursDe(course), session.graine);
    expect(await courir(course, mise)).toEqual({ ok: true, gagnant, gagne: false, carteGagnee: null, cartePerdue: "dart", celebration: null });
    expect(session.appels).toEqual(["retirer_carte"]);
  });

  it("carte que le joueur n'a plus : refus `carte_absente`, par une valeur", async () => {
    session.joueur = JOUEUR;
    session.erreur = "carte_absente";
    expect(await courir(course, mise)).toEqual({ ok: false, code: "carte_absente" });
  });

  it.each([
    ["une panne de la base", course, "connexion perdue", "connexion perdue"],
    ["une course fabriquée par le client", [a, b], null, "4 coureurs"],
  ])("%s reste une erreur, pas un refus", async (_cas, ids, erreur, message) => {
    session.joueur = JOUEUR;
    session.erreur = erreur;
    await expect(courir(ids, { carte: "dart", pari: a })).rejects.toThrow(message);
  });
});
