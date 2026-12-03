import { beforeEach, describe, expect, it, vi } from "vitest";

const appel = vi.hoisted(() => ({
  options: [] as unknown[],
  requetes: [] as Record<string, unknown>[],
  requetesBeta: [] as Record<string, unknown>[],
  reponse: {} as Record<string, unknown>,
}));

vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = {
      create: async (requete: Record<string, unknown>) => {
        appel.requetes.push(requete);
        return appel.reponse;
      },
    };
    beta = {
      messages: {
        create: async (requete: Record<string, unknown>) => {
          appel.requetesBeta.push(requete);
          return appel.reponse;
        },
      },
    };
    constructor(options: unknown) {
      appel.options.push(options);
    }
  },
}));

vi.mock("@vercel/oidc", () => ({
  getVercelOidcToken: async () => "jeton-oidc-de-test",
}));

import { connexionIA, demanderAClaude, MODELE_DIRECT, MODELE_PASSERELLE, PASSERELLE } from "./claude";

function reponseTexte(texte: string) {
  return { stop_reason: "end_turn", content: [{ type: "text", text: texte }] };
}

beforeEach(() => {
  appel.options = [];
  appel.requetes = [];
  appel.requetesBeta = [];
  appel.reponse = reponseTexte("Bonjour du musée");
});

describe("connexionIA", () => {
  it("passe en direct chez Anthropic quand ANTHROPIC_API_KEY est là", () => {
    expect(connexionIA({ ANTHROPIC_API_KEY: "k", AI_GATEWAY_API_KEY: "g" })).toEqual({
      mode: "anthropic",
      cle: "k",
      modele: MODELE_DIRECT,
    });
  });

  it("passe par la passerelle Vercel avec AI_GATEWAY_API_KEY", () => {
    expect(connexionIA({ AI_GATEWAY_API_KEY: "g" })).toEqual({
      mode: "passerelle-cle",
      cle: "g",
      modele: MODELE_PASSERELLE,
    });
  });

  it("utilise le jeton OIDC de Vercel quand il n'y a aucune clé", () => {
    expect(connexionIA({ VERCEL_OIDC_TOKEN: "t" })).toEqual({ mode: "passerelle-oidc", modele: MODELE_PASSERELLE });
    expect(connexionIA({ VERCEL: "1" })).toEqual({ mode: "passerelle-oidc", modele: MODELE_PASSERELLE });
  });

  it("dit absente quand rien n'est configuré, ou quand une clé est vide", () => {
    expect(connexionIA({})).toEqual({ mode: "absente" });
    expect(connexionIA({ ANTHROPIC_API_KEY: "  " })).toEqual({ mode: "absente" });
  });

  it("laisse choisir le modèle avec IA_MODELE", () => {
    expect(connexionIA({ AI_GATEWAY_API_KEY: "g", IA_MODELE: "anthropic/claude-haiku-5.5" })).toMatchObject({
      modele: "anthropic/claude-haiku-5.5",
    });
  });
});

describe("demanderAClaude", () => {
  const demande = { consigne: "Tu es le guide du musée.", message: "Présente la salle santé." };

  it("renvoie non-configure sans rien appeler quand aucune clé n'est là", async () => {
    expect(await demanderAClaude(demande, {})).toEqual({ ok: false, raison: "non-configure" });
    expect(appel.options).toHaveLength(0);
  });

  it("appelle Claude en direct, avec repli serveur en cas de refus", async () => {
    const resultat = await demanderAClaude(demande, { ANTHROPIC_API_KEY: "k" });

    expect(resultat).toEqual({ ok: true, texte: "Bonjour du musée" });
    expect(appel.options[0]).toEqual({ apiKey: "k" });
    expect(appel.requetesBeta[0]).toMatchObject({
      model: MODELE_DIRECT,
      system: demande.consigne,
      messages: [{ role: "user", content: demande.message }],
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
  });

  it("passe par la passerelle Vercel avec le jeton OIDC", async () => {
    const resultat = await demanderAClaude(demande, { VERCEL_OIDC_TOKEN: "t" });

    expect(resultat).toEqual({ ok: true, texte: "Bonjour du musée" });
    expect(appel.options[0]).toEqual({ apiKey: null, authToken: "jeton-oidc-de-test", baseURL: PASSERELLE });
    expect(appel.requetes[0]).toMatchObject({ model: MODELE_PASSERELLE, system: demande.consigne });
  });

  it("passe par la passerelle Vercel avec une clé AI Gateway", async () => {
    await demanderAClaude(demande, { AI_GATEWAY_API_KEY: "g" });
    expect(appel.options[0]).toEqual({ apiKey: "g", baseURL: PASSERELLE });
  });

  it("garde les réponses courtes et peu coûteuses", async () => {
    await demanderAClaude(demande, { AI_GATEWAY_API_KEY: "g" });
    expect(appel.requetes[0]).toMatchObject({ max_tokens: 2000, output_config: { effort: "low" } });
  });

  it("colle les blocs de texte et ignore la réflexion", async () => {
    appel.reponse = {
      stop_reason: "end_turn",
      content: [
        { type: "thinking", thinking: "" },
        { type: "text", text: "Première partie. " },
        { type: "text", text: "Seconde partie." },
      ],
    };
    expect(await demanderAClaude(demande, { AI_GATEWAY_API_KEY: "g" })).toEqual({
      ok: true,
      texte: "Première partie. Seconde partie.",
    });
  });

  it("signale un refus de Claude au lieu de renvoyer un texte vide", async () => {
    appel.reponse = { stop_reason: "refusal", content: [] };
    expect(await demanderAClaude(demande, { AI_GATEWAY_API_KEY: "g" })).toEqual({ ok: false, raison: "refus" });
  });
});
