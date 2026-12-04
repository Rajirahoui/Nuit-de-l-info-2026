import { describe, expect, it } from "vitest";
import { tailleDans, type LigneTaille } from "./tailles";

const POINTURES: LigneTaille[] = [
  { taille: "35/38", min: 35, max: 38 },
  { taille: "39/42", min: 39, max: 42 },
  { taille: "43/46", min: 43, max: 46 },
];

describe("tailleDans", () => {
  it("donne la taille dont la tranche contient la mesure", () => {
    expect(tailleDans(POINTURES, 35)).toBe("35/38");
    expect(tailleDans(POINTURES, 40)).toBe("39/42");
    expect(tailleDans(POINTURES, 46)).toBe("43/46");
  });

  it("entre deux tranches (demi-pointure), donne la taille du dessus plutôt que rien", () => {
    expect(tailleDans(POINTURES, 38.5)).toBe("39/42");
    expect(tailleDans(POINTURES, 42.5)).toBe("43/46");
  });

  it("pile sur la limite commune à deux tailles, donne la plus petite", () => {
    const velo: LigneTaille[] = [
      { taille: "S", min: 165, max: 173 },
      { taille: "M", min: 173, max: 180 },
    ];
    expect(tailleDans(velo, 173)).toBe("S");
    expect(tailleDans(velo, 173.5)).toBe("M");
  });

  it("ne répond rien sous la plus petite taille, au-dessus de la plus grande, ou sans nombre", () => {
    expect(tailleDans(POINTURES, 34.5)).toBeUndefined();
    expect(tailleDans(POINTURES, 46.5)).toBeUndefined();
    expect(tailleDans(POINTURES, Number.NaN)).toBeUndefined();
    expect(tailleDans(POINTURES, Number.POSITIVE_INFINITY)).toBeUndefined();
  });

  it("ne répond rien pour un guide vide", () => {
    expect(tailleDans([], 40)).toBeUndefined();
  });
});
