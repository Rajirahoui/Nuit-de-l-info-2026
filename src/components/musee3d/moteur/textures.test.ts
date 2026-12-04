// @vitest-environment happy-dom
// Peintures en canvas du musée : on vérifie le hasard reproductible, le calcul du relief et que chaque peinture
// se dessine entièrement, deux fois de la même façon. Le contexte 2D est factice : il note les appels et garde les pixels qu'on lui donne.
import { beforeEach, describe, expect, it } from "vitest";
import { canvas, casinoCarpet, concrete, darkPlanks, hashStr, lightPlanks, marble, normalFrom, ornament, paintArt, parquet, rng, skylight } from "./textures.js";

type Pixels = { data: Uint8ClampedArray; width: number; height: number };
type FauxCanvas = HTMLCanvasElement & { appels: string[]; pixels?: Pixels; pose?: Pixels };

/** Les appels de dessin faits sur tous les canvas, dans l'ordre. */
let appels: string[] = [];

beforeEach(() => {
  appels = [];
  HTMLCanvasElement.prototype.getContext = function (this: FauxCanvas) {
    return contexteDe(this);
  } as unknown as HTMLCanvasElement["getContext"];
});

/** Contexte 2D factice d'un canvas : note les appels de dessin, rend les pixels donnés par le test, retient ceux qu'on y pose. */
function contexteDe(toile: FauxCanvas) {
    const degrade = { addColorStop() {} };
    const base: Record<string | symbol, unknown> = {
      createRadialGradient: () => degrade,
      createLinearGradient: () => degrade,
      // les pixels fournis par le test (carte de hauteur), sinon du noir
      getImageData: (_x: number, _y: number, w: number, h: number) => toile.pixels ?? { data: new Uint8ClampedArray(w * h * 4), width: w, height: h },
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
      putImageData: (p: Pixels) => { toile.pose = p; },
    };
    return new Proxy(base, {
      get: (o, k) => (k in o ? o[k] : (...args: unknown[]) => { appels.push(`${String(k)}(${args.map((a) => (typeof a === "number" ? a.toFixed(3) : String(a))).join(",")})`); }),
      set: (o, k, v) => { o[k] = v; return true; },
    });
}

describe("hasard reproductible", () => {
  it("rng donne toujours la même suite pour une même graine, entre 0 et 1", () => {
    const r = rng(2046);
    expect([r(), r(), r()]).toEqual([0.503_984_575_392_678_4, 0.5294566296506673, 0.8581675237510353]);
    const autre = rng(2047);
    expect(autre()).not.toBe(0.503_984_575_392_678_4);
    const tirages = Array.from({ length: 500 }, rng(7));
    expect(tirages.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it("hashStr donne un entier stable par identifiant", () => {
    expect(hashStr("crispr")).toBe(1190896878);
    expect(hashStr("")).toBe(2166136261);
    expect(hashStr("é")).toBe(1812687940);
  });
});

describe("canvas et relief", () => {
  it("crée un canvas à la taille demandée", () => {
    const c = canvas(320, 200);
    expect([c.width, c.height]).toEqual([320, 200]);
  });

  it("normalFrom : une surface plate donne une normale droite, une marche penche la normale vers le bas de la pente", () => {
    const plat = canvas(4, 4) as FauxCanvas;
    plat.pixels = { data: new Uint8ClampedArray(4 * 4 * 4).fill(100), width: 4, height: 4 };
    const normalePlate = (normalFrom(plat) as FauxCanvas).pose as Pixels;
    expect([...normalePlate.data.slice(0, 4)]).toEqual([128, 128, 255, 255]);
    expect(new Set(normalePlate.data.filter((_, i) => i % 4 === 0))).toEqual(new Set([128]));

    // moitié gauche basse (0), moitié droite haute (255) : au milieu, la hauteur monte vers la droite
    const marche = canvas(4, 1) as FauxCanvas;
    marche.pixels = { data: Uint8ClampedArray.from([0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 255, 255]), width: 4, height: 1 };
    const normale = (normalFrom(marche, 2) as FauxCanvas).pose as Pixels;
    const rouge = (x: number) => normale.data[x * 4];
    // au pied de la marche (x = 1) le rouge passe sous 128 : la normale penche à gauche ; plus de relief, plus de pente
    expect(rouge(1)).toBeLessThan(100);
    const forte = (normalFrom(marche, 6) as FauxCanvas).pose as Pixels;
    expect(forte.data[4]).toBeLessThan(rouge(1));
    // le bleu (composante vers l'observateur) reste au-dessus de 128, l'alpha plein
    expect(normale.data[6]).toBeGreaterThan(128);
    expect(normale.data[7]).toBe(255);
  });
});

describe("peintures", () => {
  const PALETTE = ["#1B2A3A", "#2F4A66", "#D9A441", "#F4EFE7"];
  const MOTIFS = ["phone", "helix", "rocket", "vial", "chat", "bandage", "battery", "waves", "atom", "heart", "leaf", "plug", "cards", "gears", "chameleon", "backpack", "tent", "ball", "bottle"];

  it.each(MOTIFS)("paintArt dessine le motif « %s », à l'identique pour un même tableau", (motif) => {
    const toile = paintArt({ id: "tableau", pal: PALETTE, motif });
    expect([toile.width, toile.height]).toEqual([768, 576]);
    const premiere = appels.splice(0);
    // le fond (900 touches de pinceau), puis le motif, puis le vignettage
    expect(premiere.filter((a) => a.startsWith("quadraticCurveTo")).length).toBeGreaterThanOrEqual(900);
    expect(premiere.at(-1)).toBe("fillRect(0.000,0.000,768.000,576.000)");
    paintArt({ id: "tableau", pal: PALETTE, motif });
    expect(appels).toEqual(premiere);
  });

  it("paintArt varie avec l'identifiant et prend la taille demandée", () => {
    paintArt({ id: "a", pal: PALETTE, motif: "atom" }, 64, 48);
    const a = appels.splice(0);
    const toile = paintArt({ id: "b", pal: PALETTE, motif: "atom" }, 64, 48);
    expect([toile.width, toile.height]).toEqual([64, 48]);
    expect(appels).not.toEqual(a);
  });

  it.each([
    ["parquet", parquet, 1024, 1024],
    ["chêne foncé", darkPlanks, 1024, 1024],
    ["chêne clair", lightPlanks, 1024, 1024],
    ["béton", concrete, 512, 512],
    ["marbre", marble, 1024, 1024],
    ["ornement", ornament, 256, 256],
    ["verrière", skylight, 1024, 1024],
    ["moquette du casino", casinoCarpet, 512, 512],
  ] as const)("%s : une texture à la bonne taille, dessinée à l'identique à chaque fois", (_nom, peindre, largeur, hauteur) => {
    const toile = peindre();
    expect([toile.width, toile.height]).toEqual([largeur, hauteur]);
    const premiere = appels.splice(0);
    expect(premiere.length).toBeGreaterThan(20);
    peindre();
    expect(appels).toEqual(premiere);
  });
});
