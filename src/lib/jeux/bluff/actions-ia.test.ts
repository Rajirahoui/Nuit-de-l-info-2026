import { beforeEach, describe, expect, it, vi } from "vitest";

// Une vraie requête et une IA simulée : le croupier du bluff passe par Claude quand il le peut (#95).
const ia = vi.hoisted(() => ({ demandes: [] as unknown[], resultat: { ok: true, texte: " Bien joué, c'était un bluff. " } as unknown }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "198.51.100.7" }) }));
vi.mock("../../supabase/serveur", () => ({ joueurConnecte: async () => null, clientServeur: () => ({}) }));
vi.mock("../../ia/claude", async (original) => ({
  ...(await original<typeof import("../../ia/claude")>()),
  demanderAClaude: async (demande: unknown) => {
    ia.demandes.push(demande);
    return ia.resultat;
  },
}));

import { BLUFFS } from "./bluff";
import { expliquer } from "./actions";

beforeEach(() => {
  ia.demandes = [];
});

describe("expliquer, avec l'IA", () => {
  it("renvoie le texte de Claude, nettoyé, et lui envoie la carte balisée", async () => {
    expect(await expliquer(BLUFFS[1])).toEqual({ texte: "Bien joué, c'était un bluff.", source: "ia" });
    expect(ia.demandes).toHaveLength(1);
  });

  it("revient au texte de repli si Claude échoue", async () => {
    ia.resultat = { ok: false, raison: "indisponible" };
    const r = await expliquer(BLUFFS[1]);
    expect(r.source).toBe("repli");
    expect(r.texte).toMatch(/^Bluff !/);
  });
});
