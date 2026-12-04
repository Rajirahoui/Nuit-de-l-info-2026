import { describe, expect, it } from "vitest";
import { BLUFFS, estAuMusee } from "./bluff";
import { nouvelleManche, repondre } from "./actions";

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
  it("juge côté serveur et règle la mise", async () => {
    expect(await repondre(vraie, { carte: "Commune", pari: "vrai" })).toEqual({
      gagne: true,
      gain: "Rare",
      perte: null,
      etaitVraie: true,
      invention: "crispr-cas9",
    });
    expect(await repondre(fausse, { carte: "Commune", pari: "vrai" })).toEqual({
      gagne: false,
      gain: null,
      perte: "Commune",
      etaitVraie: false,
    });
  });

  it("refuse un pari inconnu", async () => {
    // @ts-expect-error : un client peut envoyer n'importe quoi
    await expect(repondre(vraie, { carte: "Rare", pari: "peut-être" })).rejects.toThrow("pari");
  });

  it("refuse une carte misée qui n'est pas un grade", async () => {
    // @ts-expect-error : un client peut envoyer n'importe quoi
    await expect(repondre(vraie, { carte: "Divine", pari: "vrai" })).rejects.toThrow("carte");
  });

  it("refuse un titre vide ou trop long", async () => {
    await expect(repondre("", { carte: "Rare", pari: "vrai" })).rejects.toThrow("titre");
    await expect(repondre("x".repeat(200), { carte: "Rare", pari: "vrai" })).rejects.toThrow("titre");
  });
});
