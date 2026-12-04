// Point d'entrée HTTP du serveur MCP (transport Streamable HTTP, sans session) : /api/mcp
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { creerLimiteur } from "../../../lib/ia/quota";
import { jetonReconnu } from "./securite";
import { creerServeurMcp } from "./serveur";

/** 20 enregistrements par jeton et par 10 minutes : un jeton volé ne peut pas remplir le musée (#122). */
const limiteurEcritures = creerLimiteur({ max: 20, fenetreMs: 10 * 60_000 });

export async function POST(requete: Request): Promise<Response> {
  // Sans session : un serveur et un transport neufs par requête, rien n'est partagé entre clients.
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  // La lecture est ouverte à tous ; l'écriture demande `Authorization: Bearer <jeton>`.
  // Le jeton reconnu, pas l'en-tête brut : une variante de l'en-tête ne donne ni une autre limite ni un autre secret.
  const jeton = jetonReconnu(requete);
  await creerServeurMcp({
    ecritureAutorisee: jeton !== null,
    // Le code de confirmation donné à une personne ne sert qu'avec son jeton.
    secret: `${process.env.MCP_JETON} ${jeton ?? ""}`,
    encorePermis: () => limiteurEcritures.autoriser(jeton ?? "").ok,
    origine: origineDe(requete),
  }).connect(transport);
  return transport.handleRequest(requete);
}

/** Adresse publique du site (derrière Apache : en-tête X-Forwarded-Host), pour les liens des visites et des fiches. */
export function origineDe(requete: Request): string {
  const url = new URL(requete.url);
  const hote = requete.headers.get("x-forwarded-host")?.split(",")[0].trim() || url.host;
  // Un vrai domaine est toujours servi en https. X-Forwarded-Proto ne fait pas foi : Apache sur le VPS
  // ne le transmet pas, et Next le remplit alors lui-même avec « http » (vu en préprod, #93).
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(hote);
  return `${local ? url.protocol : "https:"}//${hote}`;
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
