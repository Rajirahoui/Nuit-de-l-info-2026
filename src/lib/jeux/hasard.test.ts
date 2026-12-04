import { afterEach, describe, expect, it, vi } from "vitest";
import { hasard } from "./hasard";

/** Fixe ce que rend le générateur du système : l'entier sur 32 bits qu'il écrit dans le tableau. */
function generateurFixe(entier: number) {
  return vi.spyOn(crypto, "getRandomValues").mockImplementation((tableau) => {
    (tableau as Uint32Array)[0] = entier;
    return tableau;
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("hasard", () => {
  it.each([
    ["le plus petit tirage", 0, 0],
    ["la moitié", 2 ** 31, 0.5],
    ["le plus grand tirage reste sous 1", 2 ** 32 - 1, 1 - 2 ** -32],
  ])("ramène l'entier du générateur du système dans [0, 1) : %s", (_cas, entier, attendu) => {
    const generateur = generateurFixe(entier);
    expect(hasard()).toBe(attendu);
    expect(hasard()).toBeLessThan(1);
    expect(generateur).toHaveBeenCalledTimes(2);
  });

  it("ne passe pas par Math.random", () => {
    generateurFixe(123);
    const previsible = vi.spyOn(Math, "random");
    hasard();
    expect(previsible).not.toHaveBeenCalled();
  });
});
