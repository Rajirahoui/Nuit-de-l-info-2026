import { describe, expect, it } from "vitest";
import { creerCadence, type Mesure } from "./cadence";

type Cadence = ReturnType<typeof creerCadence>;

/** Fait tourner la cadence à `ips` images par seconde (pas entier en ms) de `depuis` à `jusqua`, et rend les mesures. */
function tourner(cadence: Cadence, ips: number, depuis: number, jusqua: number): Mesure[] {
  const mesures: Mesure[] = [];
  for (let t = depuis; t <= jusqua; t += 1000 / ips) {
    const mesure = cadence.image(t);
    if (mesure) mesures.push(mesure);
  }
  return mesures;
}

const ratios = (mesures: Mesure[]) => mesures.map((m) => m.ratio);

describe("cadence du musée 3D (#83)", () => {
  it("mesure les images par seconde une fois par seconde, sans toucher à une résolution déjà fluide", () => {
    const mesures = tourner(creerCadence({ ratioMax: 1.5, ratioMin: 0.75 }), 40, 0, 3100);
    expect(mesures).toEqual([
      { ips: 40, ratio: 1.5, change: false },
      { ips: 40, ratio: 1.5, change: false },
      { ips: 40, ratio: 1.5, change: false },
    ]);
  });

  it("sous 30 images par seconde, baisse la résolution d'un palier par seconde, jusqu'au plancher", () => {
    const mesures = tourner(creerCadence({ ratioMax: 1.5, ratioMin: 0.75 }), 20, 0, 5000);
    expect(ratios(mesures)).toEqual([1.25, 1, 0.75, 0.75, 0.75]);
    expect(mesures.map((m) => m.change)).toEqual([true, true, true, false, false]);
    expect(mesures.every((m) => m.ips === 20)).toBe(true);
  });

  it("remonte, après deux secondes confortables, tant que la mesure promet de rester au-dessus de 30", () => {
    const cadence = creerCadence({ ratioMax: 1.5, ratioMin: 0.75 });
    tourner(cadence, 20, 0, 3000);
    expect(ratios(tourner(cadence, 100, 3010, 10_000))).toEqual([0.75, 1, 1, 1.25, 1.25, 1.5, 1.5]);
  });

  it("ne remonte pas si la remontée ferait repasser sous 30 (pas de yoyo)", () => {
    const cadence = creerCadence({ ratioMax: 1.5, ratioMin: 0.75 });
    tourner(cadence, 20, 0, 3000);
    // à ×0,75 et 50 images par seconde, ×1 en donnerait environ 28
    expect(ratios(tourner(cadence, 50, 3020, 8000)).every((r) => r === 0.75)).toBe(true);
  });

  it("à 3 images par seconde (une image toutes les 333 ms, WebGL logiciel), baisse quand même la résolution", () => {
    const mesures = tourner(creerCadence({ ratioMax: 1.5, ratioMin: 0.75 }), 3, 0, 4000);
    expect(mesures.length).toBeGreaterThanOrEqual(3);
    expect(mesures.every((m) => m.ips === 3)).toBe(true);
    expect(ratios(mesures).slice(0, 3)).toEqual([1.25, 1, 0.75]);
  });

  it("une pause (onglet caché, compilation d'un shader) ne compte pas comme une saccade", () => {
    const cadence = creerCadence({ ratioMax: 1.5, ratioMin: 0.75 });
    const avant = tourner(cadence, 50, 0, 500);
    const apres = tourner(cadence, 50, 5500, 8000);
    expect([...avant, ...apres].every((m) => !m.change && m.ips === 50)).toBe(true);
    expect(apres).toHaveLength(2);
  });

  it("sans écart entre plancher et plafond, la résolution ne bouge jamais", () => {
    expect(ratios(tourner(creerCadence({ ratioMax: 1, ratioMin: 1 }), 20, 0, 3000))).toEqual([1, 1, 1]);
    expect(ratios(tourner(creerCadence({ ratioMax: 1, ratioMin: 1.5 }), 20, 0, 2000))).toEqual([1, 1]);
  });

  it("garde des paliers ronds quand l'écran a un ratio quelconque", () => {
    expect(ratios(tourner(creerCadence({ ratioMax: 1.1, ratioMin: 0.75 }), 20, 0, 2000))).toEqual([0.85, 0.75]);
  });
});
