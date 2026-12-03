import { describe, expect, it } from "vitest";
import { basculerSon, jouer, sonActive, type Stockage } from "./sons";

const stockage = (): Stockage => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};

/** Un faux AudioContext qui compte les notes jouées. */
const faux = () => {
  const notes: number[] = [];
  const param = { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} };
  const ctx = {
    currentTime: 0,
    destination: {},
    createOscillator: () => ({
      type: "",
      frequency: { setValueAtTime: (f: number) => void notes.push(f) },
      connect: (x: unknown) => x,
      start: () => {},
      stop: () => {},
    }),
    createGain: () => ({ gain: param, connect: (x: unknown) => x }),
  };
  return { notes, creer: () => ctx as unknown as AudioContext };
};

describe("préférence du son", () => {
  it("est coupé par défaut", () => {
    expect(sonActive(stockage())).toBe(false);
  });

  it("se bascule et reste mémorisé", () => {
    const s = stockage();
    expect(basculerSon(s)).toBe(true);
    expect(sonActive(s)).toBe(true);
    expect(basculerSon(s)).toBe(false);
    expect(sonActive(s)).toBe(false);
  });
});

describe("jouer", () => {
  it("ne joue rien tant que le son est coupé", () => {
    const { notes, creer } = faux();
    jouer("jeton", stockage(), creer);
    expect(notes).toEqual([]);
  });

  it("joue le son des jetons et celui des cartes quand le son est activé", () => {
    const s = stockage();
    basculerSon(s);
    const jeton = faux();
    jouer("jeton", s, jeton.creer);
    const carte = faux();
    jouer("carte", s, carte.creer);
    expect(jeton.notes.length).toBeGreaterThan(0);
    expect(carte.notes.length).toBeGreaterThan(0);
    expect(jeton.notes).not.toEqual(carte.notes);
  });

  it("ne plante pas si le navigateur n'a pas de son", () => {
    const s = stockage();
    basculerSon(s);
    expect(() =>
      jouer("carte", s, () => {
        throw new Error("pas d'AudioContext");
      }),
    ).not.toThrow();
  });
});
