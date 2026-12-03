import { describe, expect, it, vi } from "vitest";

// IA configurée, mais appel hors requête Next (headers() échoue) : la boutique doit retomber sur le repli, sans appeler Claude.
const demanderAClaude = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({
  headers: async () => {
    throw new Error("hors requête");
  },
}));
vi.mock("../claude", async (original) => ({
  ...(await original<typeof import("../claude")>()),
  connexionIA: () => ({ mode: "anthropic", cle: "test", modele: "test" }),
  demanderAClaude,
}));

import { CHAUSSETTES } from "../../boutique/produits";
import { texteSelonNiveau } from "./actions";

describe("boutique : IA configurée mais visiteur non identifiable", () => {
  it("donne le texte de repli et n'appelle pas Claude", async () => {
    const resultat = await texteSelonNiveau(CHAUSSETTES, "debutant");
    expect(resultat.source).toBe("repli");
    expect(resultat.texte.length).toBeGreaterThan(0);
    expect(demanderAClaude).not.toHaveBeenCalled();
  });
});
