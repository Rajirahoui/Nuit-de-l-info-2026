import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";
import { creerServeurMcp } from "./serveur";

vi.mock("./serveur", async (importOriginal) => {
  const vrai = await importOriginal<typeof import("./serveur")>();
  return { ...vrai, creerServeurMcp: vi.fn(vrai.creerServeurMcp) };
});

function requeteMcp(corps: unknown, entetes: Record<string, string> = {}) {
  return new Request("http://localhost/api/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...entetes },
    body: JSON.stringify(corps),
  });
}

const LISTE = { jsonrpc: "2.0", id: 9, method: "tools/list" };

describe("route /api/mcp (HTTP sans session)", () => {
  it("répond à initialize avec le nom du serveur", async () => {
    const reponse = await POST(
      requeteMcp({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } },
      }),
    );
    expect(reponse.status).toBe(200);
    const corps = await reponse.json();
    expect(corps.result.serverInfo.name).toBe("musee-2046");
  });

  it("exécute un tool sans initialisation préalable (chaque requête est indépendante)", async () => {
    const reponse = await POST(
      requeteMcp({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "consulter_fiche", arguments: { id: "crispr-cas9" } },
      }),
    );
    expect(reponse.status).toBe(200);
    const corps = await reponse.json();
    expect(corps.result.content[0].text).toContain("CRISPR");
  });

  it("refuse GET (pas de flux SSE en mode sans session)", async () => {
    const reponse = await GET();
    expect(reponse.status).toBe(405);
  });

  describe("jeton d'écriture", () => {
    const JETON = "jeton-de-test-assez-long-pour-le-musee";

    afterEach(() => {
      vi.unstubAllEnvs();
      vi.mocked(creerServeurMcp).mockClear();
    });

    it("ouvre l'écriture avec le bon jeton", async () => {
      vi.stubEnv("MCP_JETON", JETON);
      await POST(requeteMcp(LISTE, { authorization: `Bearer ${JETON}` }));
      expect(creerServeurMcp).toHaveBeenCalledWith(expect.objectContaining({ ecritureAutorisee: true }));
    });

    it("garde l'écriture fermée sans jeton ou avec un mauvais jeton", async () => {
      vi.stubEnv("MCP_JETON", JETON);
      await POST(requeteMcp(LISTE));
      await POST(requeteMcp(LISTE, { authorization: "Bearer mauvais" }));
      expect(vi.mocked(creerServeurMcp).mock.calls.map(([o]) => o?.ecritureAutorisee)).toEqual([false, false]);
    });

    it("limite les écritures de chaque jeton, sans toucher aux autres (#122)", async () => {
      const AUTRE = "un-autre-jeton-assez-long-pour-le-jury";
      vi.stubEnv("MCP_JETON", `${JETON},${AUTRE}`);
      await POST(requeteMcp(LISTE, { authorization: `Bearer ${JETON}` }));
      await POST(requeteMcp(LISTE, { authorization: `Bearer ${AUTRE}` }));
      const [un, deux] = vi.mocked(creerServeurMcp).mock.calls.map(([o]) => o!);
      expect(un.secret).not.toBe(deux.secret);
      expect(Array.from({ length: 21 }, () => un.encorePermis!())).toEqual([...Array(20).fill(true), false]);
      expect(deux.encorePermis!()).toBe(true);
    });

    it("une variante de l'en-tête ne donne ni une autre limite ni un autre code de confirmation", async () => {
      // Un jeton à part : la limite est gardée par le module, les autres tests en ont déjà consommé une partie.
      const PROPRE = "jeton-propre-a-ce-test-assez-long-ok";
      vi.stubEnv("MCP_JETON", PROPRE);
      for (const entete of [`Bearer ${PROPRE}`, `bearer ${PROPRE}`, `  Bearer   ${PROPRE} `]) {
        await POST(requeteMcp(LISTE, { authorization: entete }));
      }
      await POST(requeteMcp(LISTE, { authorization: `Bearer ${PROPRE} 1` }));
      const options = vi.mocked(creerServeurMcp).mock.calls.map(([o]) => o!);
      expect(options.map((o) => o.ecritureAutorisee)).toEqual([true, true, true, false]);
      expect(new Set(options.slice(0, 3).map((o) => o.secret)).size).toBe(1);
      // Les trois variantes puisent dans la même limite de 20
      const essais = options.slice(0, 3).flatMap((o) => Array.from({ length: 7 }, () => o.encorePermis!()));
      expect(essais.filter(Boolean)).toHaveLength(20);
    });

    it("laisse la lecture ouverte sans jeton", async () => {
      const reponse = await POST(requeteMcp(LISTE));
      expect(reponse.status).toBe(200);
    });
  });
});

describe("origineDe (lien des visites)", () => {
  it("prend l'adresse publique donnée par Apache", async () => {
    const { origineDe } = await import("./route");
    const requete = new Request("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "x-forwarded-host": "ndli.maxdevtech.fr", "x-forwarded-proto": "https" },
    });
    expect(origineDe(requete)).toBe("https://ndli.maxdevtech.fr");
  });

  it("retombe sur l'adresse de la requête sans proxy", async () => {
    const { origineDe } = await import("./route");
    expect(origineDe(new Request("http://localhost:3000/api/mcp"))).toBe("http://localhost:3000");
  });
});

describe("origineDe derrière un proxy qui ne transmet pas le protocole", () => {
  it("passe en https pour un vrai domaine", async () => {
    const { origineDe } = await import("./route");
    const requete = new Request("http://preprod.ndli.maxdevtech.fr/api/mcp", { method: "POST" });
    expect(origineDe(requete)).toBe("https://preprod.ndli.maxdevtech.fr");
  });

  it("ignore le « http » que Next met lui-même dans X-Forwarded-Proto (vu en préprod, #93)", async () => {
    const { origineDe } = await import("./route");
    const requete = new Request("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "x-forwarded-host": "preprod.ndli.maxdevtech.fr", "x-forwarded-proto": "http" },
    });
    expect(origineDe(requete)).toBe("https://preprod.ndli.maxdevtech.fr");
  });
});
