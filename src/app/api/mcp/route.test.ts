import { describe, expect, it } from "vitest";
import { GET, POST } from "./route";

function requeteMcp(corps: unknown) {
  return new Request("http://localhost/api/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify(corps),
  });
}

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
});
