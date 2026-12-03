// Point d'entrée HTTP du serveur MCP (transport Streamable HTTP, sans session) : /api/mcp
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { jetonValide } from "./securite";
import { creerServeurMcp } from "./serveur";

export async function POST(requete: Request): Promise<Response> {
  // Sans session : un serveur et un transport neufs par requête, rien n'est partagé entre clients.
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  // La lecture est ouverte à tous ; l'écriture demande `Authorization: Bearer <MCP_JETON>`.
  await creerServeurMcp({ ecritureAutorisee: jetonValide(requete) }).connect(transport);
  return transport.handleRequest(requete);
}

function nonAutorise(): Response {
  return Response.json(
    { jsonrpc: "2.0", error: { code: -32000, message: "Méthode non autorisée : utilise POST." }, id: null },
    { status: 405, headers: { allow: "POST" } },
  );
}

export async function GET(): Promise<Response> {
  return nonAutorise();
}

export async function DELETE(): Promise<Response> {
  return nonAutorise();
}
