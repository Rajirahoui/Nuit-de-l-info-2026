import { describe, expect, it, vi } from "vitest";
import { BLUFFS, estAuMusee } from "./bluff";
import { expliquer, nouvelleManche, repondre } from "./actions";

const session = vi.hoisted(() => ({ joueur: null as string | null }));
vi.mock("../../supabase/serveur", () => ({
  joueurConnecte: async () => session.joueur,
  clientServeur: () => ({ rpc: async () => ({ data: 0, error: null }) }),
}));

const vraie = "Les ciseaux génétiques CRISPR-Cas9";
const fausse = BLUFFS[0].titre;

describe("nouvelleManche", () => {
  it("renvoie une carte sans dire si elle est vraie", async () => {
    const carte = await nouvelleManche();
    expect(Object.keys(carte).sort()).toEqual(["annee", "salle", "texte", "titre"]);
  });

  it("mélange vraies inventions et bluffs", async () => {
    const vues = new Set<boolean>();
    for (let i = 0; i < 40; i++) vues.add(estAuMusee((await nouvelleManche()).titre));
    expect(vues).toEqual(new Set([true, false]));
  });
});

describe("repondre", () => {
  it("sans carte misée : juge côté serveur, pour le score seulement", async () => {
    expect(await repondre(vraie, "vrai")).toEqual({ etaitVraie: true, gagne: true, carteGagnee: null, cartePerdue: null });
    expect(await repondre(fausse, "vrai")).toEqual({ etaitVraie: false, gagne: false, carteGagnee: null, cartePerdue: null });
    expect(await repondre(fausse, "bluff")).toMatchObject({ etaitVraie: false, gagne: true });
  });

  it("avec une carte misée : refuse un joueur non connecté", async () => {
    session.joueur = null;
    await expect(repondre(vraie, "vrai", "crispr-cas9")).rejects.toThrow("non_connecte");
  });

  it("avec une carte misée et un joueur connecté : la mise est réglée en base", async () => {
    session.joueur = "aaaaaaaa-0000-4000-8000-000000000003";
    const r = await repondre(fausse, "vrai", "crispr-cas9");
    expect(r).toEqual({ etaitVraie: false, gagne: false, carteGagnee: null, cartePerdue: "crispr-cas9" });
  });

  it("refuse un pari inconnu", async () => {
    // @ts-expect-error : un client peut envoyer n'importe quoi
    await expect(repondre(vraie, "peut-être")).rejects.toThrow("pari");
  });

  it("refuse une carte misée vide", async () => {
    await expect(repondre(vraie, "vrai", "")).rejects.toThrow("carte");
  });

  it("refuse un titre vide ou trop long", async () => {
    await expect(repondre("", "vrai")).rejects.toThrow("titre");
    await expect(repondre("x".repeat(200), "vrai")).rejects.toThrow("titre");
  });
});

describe("expliquer", () => {
  it("le croupier répond toujours, même sans IA ni requête", async () => {
    const r = await expliquer(BLUFFS[0]);
    expect(r.texte).toMatch(/^Bluff !/);
  });

  it("refuse une carte sans titre", async () => {
    // @ts-expect-error : un client peut envoyer n'importe quoi
    await expect(expliquer({})).rejects.toThrow("titre");
  });
});
