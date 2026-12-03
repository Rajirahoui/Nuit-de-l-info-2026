import { describe, expect, it } from "vitest";
import { lireVisite, type BaseLecture } from "./lire";

function base(ligne: Record<string, unknown> | null, erreur?: string): BaseLecture {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => (erreur ? { data: null, error: { message: erreur } } : { data: ligne, error: null }),
        }),
      }),
    }),
  };
}

describe("lireVisite", () => {
  it("renvoie la visite avec ses inventions, dans l'ordre enregistré", async () => {
    const visite = await lireVisite(
      base({ theme: "climat", duree_minutes: 10, public_vise: "collégien", invention_ids: ["fusion-reseau", "accord-de-paris"] }),
      "6f1c3a52-0000-4000-8000-000000000000",
    );
    expect(visite?.theme).toBe("climat");
    expect(visite?.inventions.map((i) => i.id)).toEqual(["fusion-reseau", "accord-de-paris"]);
    expect(visite?.inventions[0].grade).toBe("Légendaire");
  });

  it("ignore une invention retirée du musée", async () => {
    const visite = await lireVisite(
      base({ theme: "x", duree_minutes: 5, public_vise: "tous", invention_ids: ["claude", "n-existe-plus"] }),
      "6f1c3a52-0000-4000-8000-000000000000",
    );
    expect(visite?.inventions.map((i) => i.id)).toEqual(["claude"]);
  });

  it("renvoie null pour un id qui n'est pas un uuid, sans interroger la base", async () => {
    expect(await lireVisite(base(null, "ne doit pas être appelée"), "pas-un-uuid")).toBeNull();
  });

  it("renvoie null pour une visite absente ou une erreur de base", async () => {
    expect(await lireVisite(base(null), "6f1c3a52-0000-4000-8000-000000000000")).toBeNull();
    expect(await lireVisite(base(null, "connexion refusée"), "6f1c3a52-0000-4000-8000-000000000000")).toBeNull();
  });
});
