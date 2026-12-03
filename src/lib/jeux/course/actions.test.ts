import { describe, expect, it, vi } from "vitest";
import inventionsJson from "../../donnees/inventions.json";
import { courir, preparerCourse } from "./actions";

vi.mock("../../supabase/serveur", () => ({
  joueurConnecte: async () => null,
  clientServeur: () => {
    throw new Error("la base ne doit pas être touchée");
  },
}));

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
  it("refuse un visiteur non connecté, sans toucher la base", async () => {
    await expect(courir([a, b], { carte: a, pari: a })).rejects.toThrow("non_connecte");
  });
});
