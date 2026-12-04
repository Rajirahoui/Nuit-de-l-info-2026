import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { baseDeTest, enTantQue } from "../../../lib/supabase/base-de-test";
import { composerParcours, depotSupabase, type BaseTables } from "./actions";

describe("composerParcours", () => {
  it("prend la salle nommée dans le thème, dans l'ordre chronologique", () => {
    const parcours = composerParcours("le climat", 10);
    expect(parcours.length).toBe(5);
    expect(parcours.every((i) => i.salle === "climat")).toBe(true);
    const annees = parcours.map((i) => i.annee);
    expect(annees).toEqual([...annees].sort((a, b) => a - b));
  });

  it("reconnaît une salle malgré les accents et la casse", () => {
    expect(composerParcours("SANTE", 10).every((i) => i.salle === "sante")).toBe(true);
    expect(composerParcours("société", 10).every((i) => i.salle === "societe")).toBe(true);
  });

  it("cherche par mot-clé quand aucune salle n'est nommée", () => {
    expect(composerParcours("la Lune", 10).map((i) => i.id)).toEqual(["retour-lune", "base-lunaire"]);
  });

  it("compte environ 2 minutes par invention, au moins 1", () => {
    expect(composerParcours("espace", 4)).toHaveLength(2);
    expect(composerParcours("espace", 5)).toHaveLength(2);
    expect(composerParcours("espace", 240)).toHaveLength(5);
  });

  it("renvoie une liste vide quand rien ne correspond", () => {
    expect(composerParcours("cuisine moléculaire", 10)).toEqual([]);
  });
});

// Adaptateur minimal du client Supabase (from → insert → select → single) sur la vraie base de test,
// avec le rôle service_role : les contraintes et les droits des migrations s'appliquent.
function baseSur(db: PGlite): BaseTables {
  return {
    from(table) {
      return {
        insert(ligne) {
          return {
            select() {
              return {
                async single() {
                  const cols = Object.keys(ligne);
                  const sql = `insert into public.${table} (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning id`;
                  try {
                    const { rows } = await enTantQue(db, "service_role", null, sql, Object.values(ligne));
                    return { data: { id: rows[0].id as string }, error: null };
                  } catch (e) {
                    return { data: null, error: { message: (e as Error).message } };
                  }
                },
              };
            },
          };
        },
      };
    },
  };
}

describe("depotSupabase, sur la base de test", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseDeTest();
  }, 30_000);

  it("enregistre une proposition, toujours en attente, sans auteur", async () => {
    const id = await depotSupabase(baseSur(db)).ajouterProposition({
      titre: "La pile à hydrogène de poche",
      annee: 2035,
      salle_id: "climat",
      texte: "Une pile qui recharge un téléphone avec un peu d'eau.",
    });
    const { rows } = await db.query<{ statut: string; auteur_id: string | null }>(
      "select statut, auteur_id from public.propositions where id = $1",
      [id],
    );
    expect(rows[0]).toEqual({ statut: "en_attente", auteur_id: null });
  });

  it("enregistre une visite avec ses inventions", async () => {
    const id = await depotSupabase(baseSur(db)).ajouterVisite({
      theme: "climat",
      duree_minutes: 10,
      public_vise: "collégien",
      invention_ids: ["accord-de-paris", "fusion-reseau"],
    });
    const { rows } = await db.query<{ invention_ids: string[] }>("select invention_ids from public.visites where id = $1", [id]);
    expect(rows[0].invention_ids).toEqual(["accord-de-paris", "fusion-reseau"]);
  });

  it("refuse une réponse sans ligne ni erreur, plutôt que de renvoyer un identifiant vide", async () => {
    const baseMuette: BaseTables = {
      from: () => ({ insert: () => ({ select: () => ({ single: async () => ({ data: null, error: null }) }) }) }),
    };
    await expect(
      depotSupabase(baseMuette).ajouterVisite({ theme: "climat", duree_minutes: 10, public_vise: "tous", invention_ids: ["claude"] }),
    ).rejects.toThrow("enregistrement_impossible");
  });

  it("remonte l'erreur de la base (contrainte non respectée)", async () => {
    await expect(
      depotSupabase(baseSur(db)).ajouterVisite({ theme: "x", duree_minutes: 10, public_vise: "tous", invention_ids: ["claude"] }),
    ).rejects.toThrow();
  });
});
