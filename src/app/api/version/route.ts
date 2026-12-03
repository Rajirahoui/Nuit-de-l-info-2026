// GET /api/version : { commit } du build servi, lu au moment de la requête.
import { connection } from "next/server";
import { versionDe } from "./version";

export async function GET() {
  await connection();
  return Response.json(versionDe(), { headers: { "Cache-Control": "no-store" } });
}
