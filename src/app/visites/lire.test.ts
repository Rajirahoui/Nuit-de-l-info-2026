import { describe, expect, it, vi } from "vitest";
import { lireVisite, ouvrirVisite, type BaseLecture } from "./lire";

const ID = "6f1c3a52-0000-4000-8000-000000000000";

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

  it("renvoie une visite sans étape quand la base n'a enregistré aucune invention (colonne vide)", async () => {
    const visite = await lireVisite(
      base({ theme: "espace", duree_minutes: 15, public_vise: "familles", invention_ids: null }),
      "6f1c3a52-0000-4000-8000-000000000000",
    );
    expect(visite).toEqual({ theme: "espace", duree_minutes: 15, public_vise: "familles", inventions: [] });
  });

  it("renvoie null pour un id qui n'est pas un uuid, sans interroger la base", async () => {
    expect(await lireVisite(base(null, "ne doit pas être appelée"), "pas-un-uuid")).toBeNull();
  });

  it("renvoie null pour une visite absente ou une erreur de base", async () => {
    expect(await lireVisite(base(null), ID)).toBeNull();
    expect(await lireVisite(base(null, "connexion refusée"), ID)).toBeNull();
  });

  it("renvoie null pour une ligne incomplète, plutôt qu'un « null » ou un « NaN » écrit dans la page", async () => {
    const complete = { theme: "espace", duree_minutes: 15, public_vise: "familles", invention_ids: ["dart"] };
    expect((await lireVisite(base(complete), ID))?.inventions.map((i) => i.id)).toEqual(["dart"]);
    expect(await lireVisite(base({ ...complete, theme: null }), ID)).toBeNull();
    expect(await lireVisite(base({ ...complete, duree_minutes: null }), ID)).toBeNull();
    expect(await lireVisite(base({ ...complete, duree_minutes: "15" }), ID)).toBeNull();
    expect(await lireVisite(base({ ...complete, public_vise: undefined }), ID)).toBeNull();
  });

  it("ignore un identifiant d'invention qui n'est pas un texte", async () => {
    const visite = await lireVisite(base({ theme: "x", duree_minutes: 5, public_vise: "tous", invention_ids: [42, null, "dart"] }), ID);
    expect(visite?.inventions.map((i) => i.id)).toEqual(["dart"]);
  });
});

describe("ouvrirVisite", () => {
  const ligne = { theme: "climat", duree_minutes: 10, public_vise: "collégien", invention_ids: ["fusion-reseau"] };

  it("ouvre la base puis lit la visite", async () => {
    const ouvrirBase = vi.fn(() => base(ligne));
    expect((await ouvrirVisite(ID, ouvrirBase))?.theme).toBe("climat");
    expect(ouvrirBase).toHaveBeenCalledTimes(1);
  });

  it("n'ouvre pas la base pour une adresse qui n'est pas un uuid", async () => {
    const ouvrirBase = vi.fn(() => base(ligne));
    expect(await ouvrirVisite("pas-un-uuid", ouvrirBase)).toBeNull();
    expect(ouvrirBase).not.toHaveBeenCalled();
  });

  it("répond null, sans erreur, quand la base n'est pas configurée ou tombe pendant la lecture", async () => {
    const sansCles = () => {
      throw new Error("supabaseUrl is required.");
    };
    expect(await ouvrirVisite(ID, sansCles)).toBeNull();

    const enPanne: BaseLecture = {
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => Promise.reject(new Error("réseau coupé")) }) }) }),
    };
    expect(await ouvrirVisite(ID, () => enPanne)).toBeNull();
  });
});
