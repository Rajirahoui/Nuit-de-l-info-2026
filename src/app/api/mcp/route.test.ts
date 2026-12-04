import { afterEach, describe, expect, it, vi } from "vitest";
import { DELETE, GET, POST } from "./route";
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

  it.each([
    ["GET (pas de flux SSE en mode sans session)", GET],
    ["DELETE (pas de session à fermer)", DELETE],
  ])("refuse %s et rappelle la méthode acceptée", async (_nom, methode) => {
    const reponse = await methode();
    expect(reponse.status).toBe(405);
    expect(reponse.headers.get("allow")).toBe("POST");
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

    it("laisse la lecture ouverte sans jeton", async () => {
      const reponse = await POST(requeteMcp(LISTE));
      expect(reponse.status).toBe(200);
    });
  });
});

describe("origineDe (lien des visites)", () => {
  it("prend l'adresse publique donnée par le proxy du VPS (Apache)", async () => {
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

  it("reste en https quand le proxy annonce « http » pour un vrai domaine", async () => {
    const { origineDe } = await import("./route");
    const requete = new Request("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "x-forwarded-host": "ndli.maxdevtech.fr", "x-forwarded-proto": "http" },
    });
    expect(origineDe(requete)).toBe("https://ndli.maxdevtech.fr");
  });

  it("suit le protocole transmis en local", async () => {
    const { origineDe } = await import("./route");
    const requete = new Request("http://localhost:3000/api/mcp", { headers: { "x-forwarded-proto": "https" } });
    expect(origineDe(requete)).toBe("https://localhost:3000");
  });
});
