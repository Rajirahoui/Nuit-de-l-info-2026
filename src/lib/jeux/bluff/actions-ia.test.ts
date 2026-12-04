import { beforeEach, describe, expect, it, vi } from "vitest";

// Le croupier du bluff explique une manche déjà jouée (#95), avec Claude quand il le peut. Claude et le quota sont simulés.
const ia = vi.hoisted(() => ({
  demandes: [] as { message: string; texteVisiteur?: string }[],
  resultat: { ok: true, texte: " Bien joué, c'était un bluff. " } as unknown,
  quotaOk: true,
  visiteurs: [] as string[],
}));
vi.mock("../../ia/claude", async (original) => ({
  ...(await original<typeof import("../../ia/claude")>()),
  demanderAClaude: async (demande: { message: string; texteVisiteur?: string }) => {
    ia.demandes.push(demande);
    return ia.resultat;
  },
}));
vi.mock("../../ia/quota", async (original) => ({
  ...(await original<typeof import("../../ia/quota")>()),
  limiteurIA: {
    autoriser: (visiteur: string) => {
      ia.visiteurs.push(visiteur);
      return ia.quotaOk ? { ok: true, restant: 5 } : { ok: false, reessayerDansMs: 1000 };
    },
  },
}));

import { BLUFFS, type CarteBluff } from "./bluff";
import { expliquerManche } from "./expliquer";
import { manchesDuServeur } from "./manches";

const entetes = new Headers({ "x-forwarded-for": "198.51.100.7" });
const vraie: CarteBluff = { titre: "Les ciseaux génétiques CRISPR-Cas9", annee: 2012, salle: "sante", texte: "Texte gardé par le serveur." };

/** Une manche distribuée par le serveur, puis jouée ou non. */
function manche(carte: CarteBluff, estVraie: boolean, jouee = true): string {
  const jeton = manchesDuServeur().ouvrir(carte, estVraie);
  if (jouee) {
    manchesDuServeur().prendre(jeton);
    manchesDuServeur().conclure(jeton);
  }
  return jeton;
}

beforeEach(() => {
  ia.demandes = [];
  ia.visiteurs = [];
  ia.resultat = { ok: true, texte: " Bien joué, c'était un bluff. " };
  ia.quotaOk = true;
});

describe("expliquerManche", () => {
  it("renvoie le texte de Claude, nettoyé, à partir de la carte gardée par le serveur, dans le quota du visiteur", async () => {
    expect(await expliquerManche(manche(BLUFFS[1], false), entetes)).toEqual({ texte: "Bien joué, c'était un bluff.", source: "ia" });
    expect(ia.demandes).toHaveLength(1);
    expect(ia.demandes[0].texteVisiteur).toContain(BLUFFS[1].titre);
    expect(ia.visiteurs).toEqual(["198.51.100.7"]);
  });

  it("pour une vraie invention, Claude reçoit le texte du musée", async () => {
    await expliquerManche(manche(vraie, true), entetes);
    expect(ia.demandes[0].message).toContain("Elle l'est bien.");
    expect(ia.demandes[0].texteVisiteur).toBeUndefined();
  });

  it.each([
    ["Claude échoue", () => (ia.resultat = { ok: false, raison: "indisponible" }), 1],
    ["Claude ne dit rien", () => (ia.resultat = { ok: true, texte: "   " }), 1],
    ["le quota du visiteur est dépassé", () => (ia.quotaOk = false), 0],
  ])("revient au texte de repli quand %s", async (_cas, preparer, appels) => {
    preparer();
    const reponse = await expliquerManche(manche(BLUFFS[1], false), entetes);
    expect(reponse).toEqual({ texte: expect.stringMatching(/^Bluff ! « /), source: "repli" });
    expect(ia.demandes).toHaveLength(appels);
  });

  it.each([
    ["un jeton inconnu", () => "jeton-pirate"],
    ["une manche pas encore jouée (pas de vérité avant la réponse)", () => manche(vraie, true, false)],
    ["rien", () => undefined],
  ])("ne dit rien, et n'appelle ni le quota ni Claude, pour %s", async (_cas, jeton) => {
    expect(await expliquerManche(jeton(), entetes)).toBeNull();
    expect(ia.visiteurs).toEqual([]);
    expect(ia.demandes).toEqual([]);
  });

  it("n'explique une manche qu'une fois", async () => {
    const jeton = manche(BLUFFS[0], false);
    expect(await expliquerManche(jeton, entetes)).not.toBeNull();
    expect(await expliquerManche(jeton, entetes)).toBeNull();
    expect(ia.demandes).toHaveLength(1);
  });
});
