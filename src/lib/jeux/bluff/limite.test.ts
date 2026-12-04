import { afterEach, describe, expect, it, vi } from "vitest";
import { LIMITE_MISES, limiteurMises } from "./limite";

afterEach(() => {
  vi.useRealTimers();
});

describe("limite de manches misées par joueur", () => {
  it("laisse passer 40 manches misées par 10 minutes, par joueur, puis refuse jusqu'à la fin de la fenêtre", () => {
    vi.useFakeTimers({ now: new Date("2026-12-04T03:00:00Z") });
    expect(LIMITE_MISES).toEqual({ max: 40, fenetreMs: 600_000 });

    for (let i = 0; i < LIMITE_MISES.max; i++) expect(limiteurMises.autoriser("joueur-rapide").ok).toBe(true);
    expect(limiteurMises.autoriser("joueur-rapide")).toEqual({ ok: false, reessayerDansMs: 600_000 });
    expect(limiteurMises.autoriser("autre-joueur").ok).toBe(true); // chacun son compteur

    vi.advanceTimersByTime(LIMITE_MISES.fenetreMs - 1);
    expect(limiteurMises.autoriser("joueur-rapide").ok).toBe(false);
    vi.advanceTimersByTime(1);
    expect(limiteurMises.autoriser("joueur-rapide").ok).toBe(true);
  });
});
