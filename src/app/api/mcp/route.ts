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
  await creerServeurMcp({ ecritureAutorisee: jetonValide(requete), origine: origineDe(requete) }).connect(transport);
  return transport.handleRequest(requete);
}

/** Adresse publique du site (derrière Apache, le proxy du VPS : en-têtes X-Forwarded-*), pour le lien des visites. */
export function origineDe(requete: Request): string {
  const url = new URL(requete.url);
  const hote = requete.headers.get("x-forwarded-host")?.split(",")[0].trim() || url.host;
  const transmis = requete.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  // Un vrai domaine est toujours servi en https. Le protocole transmis n'y est pas fiable : le proxy du VPS
  // ne le donne pas (Next met alors « http », celui de la connexion locale) ou le fige à « http ».
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(hote);
  const proto = local ? transmis || url.protocol.replace(":", "") : "https";
  return `${proto}://${hote}`;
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
