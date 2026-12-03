import { beforeEach, describe, expect, it, vi } from "vitest";
import { baseDeTest, clientServeur } from "../../supabase/base-de-test";
import { trouverInvention } from "../../donnees/inventions";
import type { Base } from "../collection";
import { prendreCarteGratuite } from "./actions";

const JOUEUR = "aaaaaaaa-0000-4000-8000-000000000001";
const session = vi.hoisted(() => ({ joueur: null as string | null, base: null as Base | null }));

vi.mock("../../supabase/serveur", () => ({
  joueurConnecte: async () => session.joueur,
  clientServeur: () => session.base,
}));

beforeEach(async () => {
  const db = await baseDeTest();
  await db.query("insert into auth.users values ($1, null)", [JOUEUR]);
  session.base = clientServeur(db);
  session.joueur = null;
});

describe("prendreCarteGratuite", () => {
  it("refuse un visiteur non connecté", async () => {
    await expect(prendreCarteGratuite()).rejects.toThrow("non_connecte");
  });

  it("donne une carte au joueur connecté, puis refuse un second tirage dans l'intervalle", async () => {
    session.joueur = JOUEUR;
    const carte = await prendreCarteGratuite();
    expect(trouverInvention(carte)).toBeDefined();
    await expect(prendreCarteGratuite()).rejects.toThrow("trop_tot");
  });
});
