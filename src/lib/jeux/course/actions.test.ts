import { describe, expect, it } from "vitest";
import inventionsJson from "../../donnees/inventions.json";
import { courir, preparerCourse } from "./actions";

const [a, b, c] = inventionsJson.map((i) => i.id);

describe("preparerCourse", () => {
  it("donne les cotes calculées côté serveur à partir des vraies inventions", async () => {
    const cotes = await preparerCourse([a, b, c]);
    expect(cotes.map((x) => x.id)).toEqual([a, b, c]);
    expect(cotes.reduce((s, x) => s + x.probabilite, 0)).toBeCloseTo(1);
  });

  it("refuse une invention inconnue", async () => {
    await expect(preparerCourse([a, "invention-pirate"])).rejects.toThrow("inconnue");
  });

  it("refuse un coureur en double", async () => {
    await expect(preparerCourse([a, a])).rejects.toThrow("double");
  });
});

describe("courir", () => {
  it("tire un gagnant de la course et règle la mise en conséquence", async () => {
    for (let i = 0; i < 20; i++) {
      const r = await courir([a, b, c], { carte: "Rare", pari: b });
      expect([a, b, c]).toContain(r.gagnant);
      expect(r.gagne).toBe(r.gagnant === b);
      expect(r.gagne ? r.gain : r.perte).toBe(r.gagne ? "Épique" : "Rare");
    }
  });

  it("refuse un pari sur une invention hors de la course", async () => {
    await expect(courir([a, b], { carte: "Rare", pari: c })).rejects.toThrow("pari");
  });

  it("refuse une carte misée qui n'est pas un grade", async () => {
    // @ts-expect-error : un client peut envoyer n'importe quoi
    await expect(courir([a, b], { carte: "Divine", pari: a })).rejects.toThrow("carte");
  });
});
