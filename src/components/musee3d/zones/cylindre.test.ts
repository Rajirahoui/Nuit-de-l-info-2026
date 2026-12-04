import { describe, expect, it } from "vitest";
import { angleCase, couleurCase, dessinerCylindre } from "./cylindre.js";

/** Un faux contexte 2D qui note les couleurs des zones remplies et les numéros écrits. */
function faux() {
  const remplis: string[] = [];
  const textes: string[] = [];
  const g = {
    fillStyle: "",
    fill: () => remplis.push(g.fillStyle),
    fillText: (t: string) => textes.push(t),
    ...Object.fromEntries(["fillRect", "beginPath", "moveTo", "arc", "closePath", "save", "translate", "rotate", "restore", "stroke"].map((m) => [m, () => {}])),
  };
  return { g: g as unknown as CanvasRenderingContext2D, remplis, textes };
}

describe("cylindre", () => {
  it("dessine les 37 cases numérotées 0 à 36, aux couleurs de la roulette", () => {
    const { g, remplis, textes } = faux();
    dessinerCylindre(g);
    expect(textes).toEqual(Array.from({ length: 37 }, (_, i) => String(i)));
    expect(remplis.slice(0, 3)).toEqual(["#0F6B3A", "#9A1B1B", "#151210"]);
  });
  it("0 vert, impairs rouges, pairs noirs", () => {
    expect([0, 1, 2, 35, 36].map(couleurCase)).toEqual(["vert", "rouge", "noir", "rouge", "noir"]);
  });
  it("place chaque case à son angle, dans l'ordre", () => {
    expect(angleCase(0)).toBeCloseTo(Math.PI / 37);
    expect(angleCase(36)).toBeLessThan(Math.PI * 2);
  });
});
