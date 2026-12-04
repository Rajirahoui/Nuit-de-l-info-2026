import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type OptionsCookies = {
  cookieOptions: object;
  cookies: { getAll: () => unknown[]; setAll: (liste: { name: string; value: string; options: object }[]) => void };
};

const faux = vi.hoisted(() => ({
  magasin: { getAll: vi.fn(() => [{ name: "session", value: "ancienne" }]), set: vi.fn() },
  visiteur: [] as unknown[][],
  serveur: [] as unknown[][],
  claims: { data: { claims: { sub: "joueur-1" } } } as { data: { claims: { sub: string } } | null },
}));

vi.mock("next/headers", () => ({ cookies: async () => faux.magasin }));
vi.mock("next/cache", () => ({ io: async () => undefined }));
vi.mock("@supabase/ssr", () => ({
  createServerClient: (...args: unknown[]) => {
    faux.visiteur.push(args);
    return { auth: { getClaims: async () => faux.claims } };
  },
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: (...args: unknown[]) => {
    faux.serveur.push(args);
    return { rpc: vi.fn() };
  },
}));

import { clientServeur, clientVisiteur, joueurConnecte } from "./serveur";

beforeEach(() => {
  faux.visiteur = [];
  faux.serveur = [];
  faux.magasin.set.mockReset();
  faux.claims = { data: { claims: { sub: "joueur-1" } } };
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://base.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "cle-publique");
  vi.stubEnv("SUPABASE_SECRET_KEY", "cle-secrete");
});
afterEach(() => vi.unstubAllEnvs());

describe("clientVisiteur", () => {
  it("pose des cookies de session que le JavaScript de la page ne peut pas lire", async () => {
    await clientVisiteur();
    const [, , options] = faux.visiteur[0] as [string, string, OptionsCookies];

    expect(options.cookieOptions).toEqual({ httpOnly: true, sameSite: "lax", secure: false });
  });

  it("en production, les cookies de session ne voyagent qu'en https", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await clientVisiteur();
    const [, , options] = faux.visiteur[0] as [string, string, OptionsCookies];

    expect(options.cookieOptions).toEqual({ httpOnly: true, sameSite: "lax", secure: true });
  });

  it("se connecte avec la clé publique et lit les cookies de la requête", async () => {
    await clientVisiteur();
    const [url, cle, options] = faux.visiteur[0] as [string, string, OptionsCookies];

    expect([url, cle]).toEqual(["http://base.test", "cle-publique"]);
    expect(options.cookies.getAll()).toEqual([{ name: "session", value: "ancienne" }]);
  });

  it("écrit la session renouvelée dans les cookies", async () => {
    await clientVisiteur();
    const [, , options] = faux.visiteur[0] as [string, string, OptionsCookies];
    options.cookies.setAll([{ name: "session", value: "neuve", options: { path: "/" } }]);

    expect(faux.magasin.set).toHaveBeenCalledWith("session", "neuve", { path: "/" });
  });

  it("ne casse pas l'affichage d'une page, où les cookies sont en lecture seule", async () => {
    faux.magasin.set.mockImplementation(() => {
      throw new Error("lecture seule");
    });
    await clientVisiteur();
    const [, , options] = faux.visiteur[0] as [string, string, OptionsCookies];

    expect(() => options.cookies.setAll([{ name: "session", value: "neuve", options: {} }])).not.toThrow();
  });
});

describe("clientServeur", () => {
  it("se connecte avec la clé secrète, sans session gardée ni renouvelée", () => {
    clientServeur();

    expect(faux.serveur[0]).toEqual(["http://base.test", "cle-secrete", { auth: { persistSession: false, autoRefreshToken: false } }]);
  });
});

describe("joueurConnecte", () => {
  it("renvoie l'identifiant vérifié du joueur", async () => {
    expect(await joueurConnecte()).toBe("joueur-1");
  });

  it("renvoie null sans session", async () => {
    faux.claims = { data: null };
    expect(await joueurConnecte()).toBeNull();
  });
});
