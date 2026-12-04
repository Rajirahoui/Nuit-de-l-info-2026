import { beforeEach, describe, expect, it, vi } from "vitest";

// Le croupier lui-même (manches, quota, Claude) est testé dans lib/jeux/bluff : ici, ce que la route lit et répond.
const croupier = vi.hoisted(() => ({ appels: [] as { jeton: unknown; visiteur: string | null }[], reponse: null as unknown }));
vi.mock("../../../../lib/jeux/bluff/expliquer", () => ({
  expliquerManche: async (jeton: unknown, entetes: Headers) => {
    croupier.appels.push({ jeton, visiteur: entetes.get("x-forwarded-for") });
    return croupier.reponse;
  },
}));

import { POST } from "./route";

function requete(corps: unknown) {
  return new Request("http://localhost/casino/bluff/explication", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.7" },
    body: typeof corps === "string" ? corps : JSON.stringify(corps),
  });
}

beforeEach(() => {
  croupier.appels = [];
  croupier.reponse = { texte: "Une date trop précise.", source: "ia" };
});

describe("POST /casino/bluff/explication", () => {
  it("renvoie ce que dit le croupier pour le jeton reçu, avec les en-têtes du visiteur (quota IA)", async () => {
    const reponse = await POST(requete({ jeton: "manche-1", titre: "ignoré : seul le jeton compte" }));
    expect(reponse.status).toBe(200);
    expect(await reponse.json()).toEqual({ texte: "Une date trop précise.", source: "ia" });
    expect(croupier.appels).toEqual([{ jeton: "manche-1", visiteur: "203.0.113.7" }]);
  });

  it("répond 404 quand la manche ne peut pas être expliquée (inconnue, pas encore jouée, déjà expliquée)", async () => {
    croupier.reponse = null;
    const reponse = await POST(requete({ jeton: "manche-inconnue" }));
    expect(reponse.status).toBe(404);
    expect(await reponse.json()).toEqual({ erreur: "Cette manche ne peut pas être expliquée." });
  });

  it.each([
    ["un corps illisible", "pas du JSON"],
    ["un corps vide de sens", "null"],
    ["un corps sans jeton", {}],
  ])("ne plante pas sur %s : aucun jeton n'est transmis au croupier", async (_cas, corps) => {
    croupier.reponse = null;
    expect((await POST(requete(corps))).status).toBe(404);
    expect(croupier.appels).toEqual([{ jeton: undefined, visiteur: "203.0.113.7" }]);
  });
});
