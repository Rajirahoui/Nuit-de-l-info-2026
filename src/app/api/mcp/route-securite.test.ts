import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST } from "./route";

function appel(nom: string, jeton?: string, corps?: unknown) {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  };
  if (jeton) headers.authorization = `Bearer ${jeton}`;
  return new Request("http://localhost/api/mcp", {
    method: "POST",
    headers,
    body: JSON.stringify(corps ?? { jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: nom, arguments: {} } }),
  });
}

describe("route /api/mcp : jeton pour les tools qui écrivent (#28)", () => {
  beforeEach(() => {
    process.env.MCP_JETON = "jeton-de-test";
  });
  afterEach(() => {
    delete process.env.MCP_JETON;
  });

  it("refuse un appel d'écriture sans jeton : 401, erreur JSON-RPC, même id", async () => {
    const reponse = await POST(appel("proposer_invention"));
    expect(reponse.status).toBe(401);
    expect(reponse.headers.get("www-authenticate")).toBe("Bearer");
    const corps = await reponse.json();
    expect(corps).toMatchObject({ jsonrpc: "2.0", id: 7, error: { code: -32001 } });
    expect(corps.error.message).toContain("jeton");
  });

  it("refuse un mauvais jeton", async () => {
    expect((await POST(appel("composer_visite", "faux"))).status).toBe(401);
  });

  it("refuse aussi l'écriture cachée dans un lot de messages", async () => {
    const lot = [
      { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "consulter_fiche", arguments: { id: "claude" } } },
      { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "proposer_invention", arguments: {} } },
    ];
    expect((await POST(appel("", undefined, lot))).status).toBe(401);
  });

  it("refuse toute écriture si le serveur n'a pas de jeton configuré", async () => {
    delete process.env.MCP_JETON;
    expect((await POST(appel("proposer_invention", "jeton-de-test"))).status).toBe(401);
  });

  it("laisse passer un appel d'écriture avec le bon jeton", async () => {
    expect((await POST(appel("proposer_invention", "jeton-de-test"))).status).not.toBe(401);
  });

  it("laisse passer la lecture sans jeton", async () => {
    const reponse = await POST(appel("consulter_fiche", undefined, {
      jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "consulter_fiche", arguments: { id: "claude" } },
    }));
    expect(reponse.status).toBe(200);
  });
});
