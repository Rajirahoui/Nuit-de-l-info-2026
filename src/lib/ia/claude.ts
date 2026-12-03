// Seul point d'appel à Claude dans l'appli : à utiliser côté serveur uniquement
// (route src/app/api/ia/), jamais dans un composant client.
// Les clés viennent des variables d'environnement, jamais du code ni du repo :
// - ANTHROPIC_API_KEY  : appel direct chez Anthropic (prioritaire) ;
// - AI_GATEWAY_API_KEY : passerelle Vercel AI Gateway (marche aussi hors Vercel, ex. VPS) ;
// - sinon, sur Vercel ou en local avec VERCEL_OIDC_TOKEN : passerelle avec le jeton OIDC du projet.
// IA_MODELE remplace le modèle par défaut.
import Anthropic from "@anthropic-ai/sdk";
import { getVercelOidcToken } from "@vercel/oidc";

export const MODELE_DIRECT = "claude-opus-5-5";
export const MODELE_PASSERELLE = "anthropic/claude-opus-5.5";
export const PASSERELLE = "https://ai-gateway.vercel.sh";

const MAX_TOKENS = 2000;

type Env = Record<string, string | undefined>;

export type ConnexionIA =
  | { mode: "anthropic"; cle: string; modele: string }
  | { mode: "passerelle-cle"; cle: string; modele: string }
  | { mode: "passerelle-oidc"; modele: string }
  | { mode: "absente" };

export type DemandeIA = {
  /** Consigne fixe écrite par nous (rôle du guide, ton, longueur). */
  consigne: string;
  /** Message envoyé à Claude. */
  message: string;
};

export type ResultatIA = { ok: true; texte: string } | { ok: false; raison: "non-configure" | "refus" };

function valeur(env: Env, nom: string): string | undefined {
  const v = env[nom]?.trim();
  return v ? v : undefined;
}

export function connexionIA(env: Env = process.env): ConnexionIA {
  const direct = valeur(env, "ANTHROPIC_API_KEY");
  if (direct) return { mode: "anthropic", cle: direct, modele: valeur(env, "IA_MODELE") ?? MODELE_DIRECT };

  const modele = valeur(env, "IA_MODELE") ?? MODELE_PASSERELLE;
  const passerelle = valeur(env, "AI_GATEWAY_API_KEY");
  if (passerelle) return { mode: "passerelle-cle", cle: passerelle, modele };

  if (valeur(env, "VERCEL_OIDC_TOKEN") || valeur(env, "VERCEL")) return { mode: "passerelle-oidc", modele };

  return { mode: "absente" };
}

function texteDe(reponse: { content: ReadonlyArray<{ type: string }> }): string {
  return reponse.content
    .filter((bloc): bloc is { type: "text"; text: string } => bloc.type === "text")
    .map((bloc) => bloc.text)
    .join("");
}

export async function demanderAClaude(demande: DemandeIA, env: Env = process.env): Promise<ResultatIA> {
  const connexion = connexionIA(env);
  if (connexion.mode === "absente") return { ok: false, raison: "non-configure" };

  const requete = {
    model: connexion.modele,
    max_tokens: MAX_TOKENS,
    output_config: { effort: "low" as const },
    system: demande.consigne,
    messages: [{ role: "user" as const, content: demande.message }],
  };

  let reponse: { stop_reason: string | null; content: ReadonlyArray<{ type: string }> };
  if (connexion.mode === "anthropic") {
    // En direct : si Claude refuse, l'API relance seule sur un modèle de repli.
    const client = new Anthropic({ apiKey: connexion.cle });
    reponse = await client.beta.messages.create({
      ...requete,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
  } else {
    const client =
      connexion.mode === "passerelle-cle"
        ? new Anthropic({ apiKey: connexion.cle, baseURL: PASSERELLE })
        : new Anthropic({ apiKey: null, authToken: await getVercelOidcToken(), baseURL: PASSERELLE });
    reponse = await client.messages.create(requete);
  }

  if (reponse.stop_reason === "refusal") return { ok: false, raison: "refus" };
  return { ok: true, texte: texteDe(reponse) };
}
