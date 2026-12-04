import { afterEach, describe, expect, it, vi } from "vitest";
import { abonnerAuSon, basculerSon, basculerSonDuNavigateur, jouer, sonActive, sonDuNavigateur, type Stockage } from "./sons";

const stockage = (): Stockage => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};

/** Un faux AudioContext qui compte les notes jouées. `resume` : pour simuler un contexte en pause. */
const faux = (resume?: () => Promise<void>) => {
  const notes: number[] = [];
  const param = { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} };
  const ctx = {
    state: resume ? "suspended" : "running",
    resume,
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

  it("ne plante pas si le stockage est bloqué (cookies refusés), et ne joue rien", () => {
    const { notes, creer } = faux();
    const bloque: Stockage = {
      getItem: () => {
        throw new DOMException("Access is denied for this document.", "SecurityError");
      },
      setItem: () => {},
    };
    expect(() => jouer("jeton", bloque, creer)).not.toThrow();
    expect(notes).toEqual([]);
  });

  it.each([
    ["qui reprend", () => Promise.resolve()],
    ["que le navigateur refuse de relancer", () => Promise.reject(new Error("pas de geste du joueur"))],
  ])("relance un contexte en pause %s, sans planter", async (_cas, reprise) => {
    const s = stockage();
    basculerSon(s);
    const resume = vi.fn(reprise);
    const { notes, creer } = faux(resume);
    expect(() => jouer("jeton", s, creer)).not.toThrow();
    await Promise.resolve();
    expect(resume).toHaveBeenCalledTimes(1);
    expect(notes.length).toBeGreaterThan(0);
  });
});

describe("réglage du son dans le navigateur (bouton « Son » du casino)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("est coupé par défaut, se bascule, et prévient ceux qui l'affichent", () => {
    vi.stubGlobal("localStorage", stockage());
    const prevenu = vi.fn();
    const desabonner = abonnerAuSon(prevenu);
    expect(sonDuNavigateur()).toBe(false);

    expect(basculerSonDuNavigateur()).toBe(true);
    expect(sonDuNavigateur()).toBe(true);
    expect(prevenu).toHaveBeenCalledTimes(1);

    desabonner();
    expect(basculerSonDuNavigateur()).toBe(false);
    expect(sonDuNavigateur()).toBe(false);
    expect(prevenu).toHaveBeenCalledTimes(1);
  });

  it("stockage bloqué (cookies refusés) : le son reste coupé, sans planter ni prévenir personne", () => {
    vi.stubGlobal("localStorage", undefined);
    const prevenu = vi.fn();
    const desabonner = abonnerAuSon(prevenu);
    expect(sonDuNavigateur()).toBe(false);
    expect(basculerSonDuNavigateur()).toBe(false);
    expect(prevenu).not.toHaveBeenCalled();
    desabonner();
  });
});

describe("jouer, sans rien préciser", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lit le localStorage du navigateur et garde un seul AudioContext pour tous les sons", () => {
    const s = stockage();
    basculerSon(s);
    const partage = faux();
    const creations = vi.fn();
    vi.stubGlobal("localStorage", s);
    vi.stubGlobal(
      "AudioContext",
      class {
        constructor() {
          creations();
          return partage.creer();
        }
      },
    );
    jouer("jeton");
    jouer("carte");
    expect(creations).toHaveBeenCalledTimes(1);
    expect(partage.notes).toHaveLength(4); // 2 notes par son
  });

  it("ne plante pas quand le navigateur n'a ni stockage ni son", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(() => jouer("jeton")).not.toThrow();
  });
});
