import { describe, expect, it } from "vitest";
import inventionsJson from "../../donnees/inventions.json";
import bluffsJson from "./bluffs.json";
import { BLUFFS, estAuMusee, juger, regler, tirerManche, type CarteBluff } from "./bluff";

const vraies = inventionsJson as CarteBluff[];
const fausses = bluffsJson as CarteBluff[];

/** Hasard rejoué : renvoie les valeurs données, dans l'ordre, en boucle. */
function suite(...valeurs: number[]) {
  let i = 0;
  return () => valeurs[i++ % valeurs.length];
}

describe("bluffs de repli", () => {
  it("aucun bluff n'est une vraie invention du musée", () => {
    for (const bluff of BLUFFS) expect(estAuMusee(bluff.titre)).toBe(false);
  });

  it("chaque bluff ressemble à une carte du musée (année, salle, texte court)", () => {
    const salles = new Set(vraies.map((v) => v.salle));
    for (const bluff of BLUFFS) {
      expect(bluff.annee).toBeGreaterThanOrEqual(2006);
      expect(bluff.annee).toBeLessThanOrEqual(2046);
      expect(salles.has(bluff.salle)).toBe(true);
      expect(bluff.texte.length).toBeLessThanOrEqual(200);
    }
  });
});

describe("estAuMusee", () => {
  it("reconnaît le titre d'une vraie invention, sans tenir compte des accents ni de la casse", () => {
    expect(estAuMusee("Les ciseaux génétiques CRISPR-Cas9")).toBe(true);
    expect(estAuMusee("  les ciseaux GENETIQUES crispr-cas9 ")).toBe(true);
  });

  it("refuse un titre inventé", () => {
    expect(estAuMusee(fausses[0].titre)).toBe(false);
  });
});

describe("tirerManche", () => {
  it("tire une vraie invention quand le hasard tombe sous 0,5", () => {
    const manche = tirerManche(vraies, fausses, suite(0.1, 0));
    expect(manche.estVraie).toBe(true);
    expect(vraies).toContainEqual(expect.objectContaining({ titre: manche.carte.titre }));
  });

  it("tire un bluff quand le hasard tombe à 0,5 ou plus", () => {
    const manche = tirerManche(vraies, fausses, suite(0.7, 0));
    expect(manche.estVraie).toBe(false);
    expect(manche.carte).toEqual(fausses[0]);
  });

  it("ne montre que titre, année, salle et texte (rien qui trahisse la réponse)", () => {
    const { carte } = tirerManche(vraies, fausses, suite(0.1, 0));
    expect(Object.keys(carte).sort()).toEqual(["annee", "salle", "texte", "titre"]);
  });
});

describe("juger", () => {
  it("donne raison à qui dit « vrai » devant une vraie invention", () => {
    expect(juger("vrai", true)).toBe(true);
    expect(juger("bluff", true)).toBe(false);
  });

  it("donne raison à qui dit « bluff » devant une invention inventée", () => {
    expect(juger("bluff", false)).toBe(true);
    expect(juger("vrai", false)).toBe(false);
  });
});

describe("regler", () => {
  it("gagné : on garde la carte misée et on gagne le grade au-dessus", () => {
    expect(regler({ carte: "Rare", pari: "vrai" }, true)).toEqual({ gagne: true, gain: "Épique", perte: null });
  });

  it("perdu : la carte misée est perdue", () => {
    expect(regler({ carte: "Rare", pari: "vrai" }, false)).toEqual({ gagne: false, gain: null, perte: "Rare" });
  });
});
