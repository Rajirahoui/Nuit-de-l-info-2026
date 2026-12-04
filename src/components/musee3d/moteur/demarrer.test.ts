// @vitest-environment happy-dom
// Le moteur du musée et ses 8 zones tournent ici pour de vrai (géométries, scène, lancer de rayons three.js) ;
// seuls le rendu GPU, les chargements réseau, le contexte canvas 2D et les images sont factices.
import fs from "node:fs";
import path from "node:path";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listerProduits } from "../../../lib/boutique/produits";
import { chercher, listerSalles } from "../../../lib/donnees/inventions";
import photos from "../../../lib/donnees/photos.json";
import { Musee3D } from "../Musee3D";
import { planDuMusee } from "../plan/plan";
import type { Musee, RappelsMusee } from "./demarrer";
import { demarrerMusee } from "./demarrer";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const etat = vi.hoisted(() => ({ boucles: [] as Array<((t?: number) => void) | null>, rendus: 0, sansWebGL: false, sansModeles: false, ratios: [] as number[] }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

vi.mock("three", async (importOriginal) => {
  const reel = await importOriginal<typeof import("three")>();
  const texture = () => Object.assign(new reel.Texture(), { image: { width: 64, height: 48 } });
  class FauxRenderer {
    domElement: HTMLCanvasElement;
    capabilities = { getMaxAnisotropy: () => 8 };
    shadowMap = { enabled: false, type: 0 };
    outputColorSpace = "";
    toneMapping = 0;
    toneMappingExposure = 1;
    constructor(options: { canvas: HTMLCanvasElement }) {
      if (etat.sansWebGL) throw new Error("WebGL indisponible");
      this.domElement = options.canvas;
    }
    setPixelRatio(ratio: number) { etat.ratios.push(ratio); }
    setSize() {}
    render() { etat.rendus++; }
    dispose() {}
    setAnimationLoop(fn: ((t?: number) => void) | null) { etat.boucles.push(fn); }
  }
  class FauxPMREM {
    fromScene() { return { texture: texture() }; }
    fromEquirectangular() { return { texture: texture() }; }
    dispose() {}
  }
  class FauxTextureLoader {
    load(_src: string, ok?: (t: InstanceType<typeof reel.Texture>) => void) { const t = texture(); queueMicrotask(() => ok?.(t)); return t; }
    loadAsync() { return Promise.resolve(texture()); }
  }
  return { ...reel, WebGLRenderer: FauxRenderer, PMREMGenerator: FauxPMREM, TextureLoader: FauxTextureLoader };
});
vi.mock("three/addons/postprocessing/EffectComposer.js", () => ({
  EffectComposer: class {
    passes: unknown[] = [];
    addPass(p: unknown) { this.passes.push(p); }
    render() { etat.rendus++; }
    setSize() {}
    setPixelRatio() {}
    dispose() {}
  },
}));
vi.mock("three/addons/postprocessing/RenderPass.js", () => ({ RenderPass: class {} }));
vi.mock("three/addons/postprocessing/UnrealBloomPass.js", () => ({ UnrealBloomPass: class {} }));
vi.mock("three/addons/postprocessing/OutputPass.js", () => ({ OutputPass: class {} }));
vi.mock("three/addons/postprocessing/GTAOPass.js", () => ({ GTAOPass: class { blendIntensity = 1; updateGtaoMaterial() {} } }));
vi.mock("three/addons/postprocessing/ShaderPass.js", () => ({
  ShaderPass: class { uniforms: unknown; constructor(s: { uniforms: unknown }) { this.uniforms = s.uniforms; } },
}));
vi.mock("three/addons/lights/RectAreaLightUniformsLib.js", () => ({ RectAreaLightUniformsLib: { init() {} } }));
vi.mock("three/addons/loaders/RGBELoader.js", async () => {
  const THREE = await import("three");
  return { RGBELoader: class { loadAsync() { return Promise.resolve(new THREE.DataTexture(new Float32Array(4), 1, 1)); } } };
});
vi.mock("three/addons/loaders/GLTFLoader.js", async () => {
  const THREE = await import("three");
  return {
    GLTFLoader: class {
      loadAsync(url: string) {
        if (url.includes("chandelier")) return Promise.reject(new Error("modèle introuvable"));
        const scene = new THREE.Group();
        const pot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.4), new THREE.MeshStandardMaterial({ name: "PotMaterial" }));
        pot.name = "modele_pot";
        const feuilles = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshPhysicalMaterial({ name: "Leaves", transmission: 0.5 }));
        feuilles.name = "modele_feuilles";
        feuilles.position.y = 0.6;
        scene.add(pot, feuilles);
        return Promise.resolve({ scene });
      }
    },
  };
});

// Contexte 2D factice : toutes les méthodes existent, les propriétés se retiennent, les pixels sont des tableaux vides.
function contexte2D(canvas: HTMLCanvasElement) {
  const degrade = { addColorStop() {} };
  const pixels = (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
  const base: Record<string | symbol, unknown> = {
    canvas,
    createLinearGradient: () => degrade,
    createRadialGradient: () => degrade,
    createPattern: () => ({}),
    measureText: (t: string) => ({ width: t.length * 10 }),
    getImageData: (_x: number, _y: number, w: number, h: number) => pixels(w, h),
    createImageData: (w: number, h: number) => pixels(w, h),
  };
  return new Proxy(base, {
    get: (o, k) => (k in o ? o[k] : () => {}),
    set: (o, k, v) => { o[k] = v; return true; },
  });
}

class FausseImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  width = 2048;
  height = 407;
  set src(valeur: string) { queueMicrotask(() => (valeur.includes("marque") ? this.onload?.() : this.onerror?.())); }
}

const manifeste = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/musee3d/assets/manifest.json"), "utf8"));
const PLAN = planDuMusee({
  salles: listerSalles(),
  inventions: chercher({}),
  defis: [],
  produits: listerProduits().map((p) => ({ id: p.supermodelId, nom: p.webLabel })),
  photos,
});

let racines: Root[] = [];
let moteurs: Musee[] = [];

beforeEach(() => {
  etat.boucles = [];
  etat.rendus = 0;
  etat.ratios = [];
  etat.sansWebGL = false;
  etat.sansModeles = false;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement & { __ctx?: unknown }) {
    this.__ctx ??= contexte2D(this);
    return this.__ctx;
  } as unknown as HTMLCanvasElement["getContext"];
  HTMLCanvasElement.prototype.toDataURL = () => "data:image/jpeg;base64,";
  vi.stubGlobal("Image", FausseImage);
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url.endsWith("manifest.json")) return { ok: true, json: async () => (etat.sansModeles ? {} : manifeste) };
    if (url.includes("reelles/credits.json")) return { ok: true, json: async () => ({ crispr: { author: "Autrice", license: "CC BY 4.0", source: "https://commons.wikimedia.org/" } }) };
    return { ok: false, json: async () => ({}) };
  }));
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(async () => {
  // comme le composant au démontage : chaque moteur rend ses écouteurs
  for (const m of moteurs) m.arreter();
  moteurs = [];
  for (const r of racines) await act(async () => r.unmount());
  racines = [];
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Monte l'interface du musée (le vrai composant, moteur arrêté), puis démarre le vrai moteur sur son canvas. */
async function lancer(matchMedia?: (q: string) => boolean) {
  if (matchMedia) vi.stubGlobal("matchMedia", (q: string) => ({ matches: matchMedia(q), media: q, addEventListener() {}, removeEventListener() {} }));
  const conteneur = document.createElement("div");
  document.body.append(conteneur);
  const racine = createRoot(conteneur);
  racines.push(racine);
  await act(async () => racine.render(createElement(Musee3D, { plan: PLAN, demarrer: () => new Promise<Musee>(() => {}) })));
  const canvas = conteneur.querySelector("canvas") as HTMLCanvasElement;
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 450, right: 800, bottom: 450, x: 0, y: 0, toJSON() {} }) as DOMRect;
  canvas.setPointerCapture = () => {};
  const rappels = { ouvrir: vi.fn(), zone: vi.fn(), progression: vi.fn() } satisfies RappelsMusee;
  const musee = await demarrerMusee(canvas, PLAN, rappels);
  moteurs.push(musee);
  return { conteneur, canvas, musee, rappels };
}

const boucle = () => etat.boucles.filter(Boolean).at(-1) as (t?: number) => void;
const images = async (n: number) => { for (let i = 0; i < n; i++) await act(async () => boucle()()); };
// Comme dans un navigateur : la touche part de l'élément actif et remonte jusqu'à document et window.
const touche = (code: string, type: "keydown" | "keyup" = "keydown") => document.body.dispatchEvent(new KeyboardEvent(type, { code, key: code === "Escape" ? "Escape" : code, bubbles: true }));
const clic = (el: Element | null) => act(async () => (el as HTMLElement).click());
const pointeur = (canvas: HTMLCanvasElement, type: string, x: number, y: number, pointerType = "touch") =>
  canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerType, pointerId: 1, bubbles: true }));
const cam = (x: number, z: number, yaw: number, pitch = 0) => (window as unknown as { __museeCam: (x: number, z: number, y: number, p: number) => void }).__museeCam(x, z, yaw, pitch);

describe("moteur du musée 3D", () => {
  it("construit les 8 zones, charge les modèles et rend des images", async () => {
    const { conteneur, rappels } = await lancer();
    await images(3);
    expect(etat.rendus).toBeGreaterThan(0);
    expect(conteneur.querySelector("#loader")?.hasAttribute("hidden")).toBe(true);
    await vi.waitFor(() => expect(rappels.progression).toHaveBeenCalledWith(1));
    expect(conteneur.querySelector("#credits")?.innerHTML).toContain("Autrice");
    expect(conteneur.querySelector("#list-groups button")).not.toBeNull();
  }, 60_000);

  it("va devant un tableau accroché, ignore un identifiant inconnu, change de salle et de mode", async () => {
    const { musee, rappels } = await lancer();
    expect(musee.allerA("crispr-cas9")).toBe(true);
    expect(musee.allerA("inconnu")).toBe(false);
    musee.allerZone("sante");
    musee.allerZone("atrium");
    musee.mode("illustration");
    musee.mode("photo");
    await images(30);
    cam(0, -24, 0);
    await images(2);
    expect(rappels.zone).toHaveBeenCalledWith("sante");
    cam(-18, -19, 0);
    await images(2);
    expect(rappels.zone).toHaveBeenCalledWith("jeu");
  }, 60_000);

  it("ouvre la page de l'appli depuis la vue liste", async () => {
    const { conteneur, rappels } = await lancer();
    await clic(conteneur.querySelector("#open-list"));
    expect(conteneur.querySelector("#list")?.hasAttribute("hidden")).toBe(false);
    await clic(conteneur.querySelector('#list-groups [data-open="crispr"]'));
    expect(rappels.ouvrir).toHaveBeenCalledWith("/inventions/crispr-cas9");
    await clic(conteneur.querySelector('#list-groups [data-open="greenskill"]'));
    expect(rappels.ouvrir).toHaveBeenCalledWith("/defis/greenskill");
    await clic(conteneur.querySelector('#list-groups [data-open="ux"]'));
    expect(rappels.ouvrir).toHaveBeenCalledWith("/casino/course");
    await clic(conteneur.querySelector('#list-groups [data-open="sac"]'));
    expect(rappels.ouvrir).toHaveBeenCalledWith("/boutique");
    await clic(conteneur.querySelector('#list-groups [data-open="voix"]'));
    expect(rappels.ouvrir).toHaveBeenCalledWith("/salles/sante");
    touche("Escape");
    expect(conteneur.querySelector("#list")?.hasAttribute("hidden")).toBe(true);
  }, 60_000);

  it("ouvre le jeu du casino de l'objet visé dans la salle de jeu (#77)", async () => {
    const { rappels } = await lancer();
    const viser = async (x: number, z: number, yaw: number, pitch: number) => {
      cam(x, z, yaw, pitch);
      await images(4);
      touche("KeyR");
      return rappels.ouvrir.mock.lastCall?.[0];
    };
    expect(await viser(-24.2, -21.8, Math.PI / 2, 0)).toBe("/casino/jackpot"); // machine à sous
    expect(await viser(-14.2, -23.6, 0, -0.4)).toBe("/casino/blackjack"); // table de blackjack
    expect(await viser(-14.2, -23, 0, 0)).toBe("/casino/course"); // croupier derrière la table
    expect(await viser(-13.4, -18.2, Math.PI, -0.3)).toBe("/casino/bluff"); // table de poker
    expect(await viser(-18, -16.6, 0, -0.3)).toBe("/casino/course"); // roulette : la Roue du Temps est abandonnée
  }, 60_000);

  it("se pilote au clavier : marche, audioguide, plan, photo, fiche visée, portes", async () => {
    const { conteneur, rappels } = await lancer();
    cam(0, 4.5, 0);
    for (const code of ["KeyW", "ShiftLeft", "ArrowLeft", "KeyA"]) touche(code);
    await images(6);
    for (const code of ["KeyW", "ShiftLeft", "ArrowLeft", "KeyA"]) touche(code, "keyup");
    for (const code of ["KeyS", "KeyD", "ArrowRight", "ArrowDown"]) touche(code);
    await images(4);
    for (const code of ["KeyS", "KeyD", "ArrowRight", "ArrowDown"]) touche(code, "keyup");
    window.dispatchEvent(new Event("blur"));

    touche("KeyE");
    expect(conteneur.querySelector("#bubble")?.hasAttribute("hidden")).toBe(false);
    await clic(conteneur.querySelector("#bubble-go"));
    touche("KeyE");
    await clic(conteneur.querySelector("#bubble-close"));
    expect(conteneur.querySelector("#bubble")?.hasAttribute("hidden")).toBe(true);

    touche("KeyJ");
    expect(conteneur.querySelector("#plan")?.hasAttribute("hidden")).toBe(false);
    await clic(conteneur.querySelector('#plan-rooms [data-go="boutique"]'));
    expect(conteneur.querySelector("#plan")?.hasAttribute("hidden")).toBe(true);
    touche("KeyJ");
    await clic(conteneur.querySelector("#close-plan"));

    touche("KeyP");
    await images(3);
    expect(conteneur.querySelector("#photo")?.hasAttribute("hidden")).toBe(false);
    await clic(conteneur.querySelector("#close-photo"));

    cam(0, 0, 0);
    touche("KeyR");
    cam(0, -20, Math.PI / 2, 0);
    await images(2);
    touche("KeyR");
    cam(-6.4, -20, Math.PI / 2, 0.05);
    await images(4);
    touche("KeyR");

    touche("Tab");
    await images(2);
    touche("Tab", "keyup");
    window.dispatchEvent(new Event("resize"));
    expect(rappels.ouvrir.mock.calls.every(([lien]) => typeof lien === "string" && lien.startsWith("/"))).toBe(true);
  }, 60_000);

  it("se pilote au doigt et à la souris : glisser, toucher le sol, molette, boutons des salles", async () => {
    const { conteneur, canvas, rappels } = await lancer();
    cam(0, 4.5, 0, -0.4);
    await images(1);
    pointeur(canvas, "pointerdown", 400, 225);
    pointeur(canvas, "pointermove", 460, 260);
    pointeur(canvas, "pointerup", 460, 260);
    pointeur(canvas, "pointerdown", 400, 400);
    pointeur(canvas, "pointerup", 400, 400);
    await images(8);
    pointeur(canvas, "pointerdown", 400, 225);
    canvas.dispatchEvent(new Event("pointercancel"));
    canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true }));
    canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: -120, bubbles: true, cancelable: true }));
    pointeur(canvas, "pointerdown", 400, 225, "mouse");

    const verrou = { el: null as Element | null };
    Object.defineProperty(document, "pointerLockElement", { configurable: true, get: () => verrou.el });
    document.exitPointerLock = () => { verrou.el = null; };
    verrou.el = canvas;
    document.dispatchEvent(new Event("pointerlockchange"));
    document.dispatchEvent(new MouseEvent("mousemove", { movementX: 30, movementY: -10 } as MouseEventInit));
    cam(-6.4, -20, Math.PI / 2, 0.05);
    await images(2);
    pointeur(canvas, "pointerdown", 400, 225, "mouse");
    verrou.el = null;
    document.dispatchEvent(new Event("pointerlockchange"));

    for (const salle of ["jeu", "defis", "boutique", "sante", "espace", "comm", "climat", "hall"]) await clic(conteneur.querySelector(`nav [data-room="${salle}"]`));
    await images(3);
    expect(rappels.ouvrir.mock.calls.every(([lien]) => lien.startsWith("/"))).toBe(true);
  }, 60_000);

  it("accroche les 5 inventions de la salle Société dans l'atrium (#76)", async () => {
    const { musee } = await lancer();
    const { cadres } = PLAN.zones.atrium;
    expect(cadres).toHaveLength(5);
    expect(cadres.filter((c) => !musee.allerA(c.id))).toEqual([]);
  }, 60_000);

  it("accroche les inventions Sport dans la boutique et ouvre la fiche des 2 vrais produits (#78)", async () => {
    const { musee, rappels } = await lancer();
    const { cadres, objets } = PLAN.zones.boutique;
    const produits = objets.filter((o) => o.type === "produit");
    expect([cadres.length, produits.length]).toEqual([5, 2]);
    expect([...cadres, ...produits].filter((e) => !musee.allerA(e.id))).toEqual([]);
    const viser = async (x: number, z: number, yaw: number, pitch: number) => {
      cam(x, z, yaw, pitch);
      await images(4);
      touche("KeyR");
      return rappels.ouvrir.mock.lastCall?.[0];
    };
    expect(await viser(24.5, -6.55, -Math.PI / 2, 0)).toBe("/boutique/342976"); // étiquette des vélos
    expect(await viser(24.5, -6.94, -Math.PI / 2, -0.5)).toBe("/boutique/342976"); // un vélo
    expect(await viser(22.98, -4.4, 0, -0.55)).toBe("/boutique/300219"); // bac de chaussettes
  }, 60_000);

  it("s'arrête proprement : plus de boucle ni d'écouteurs", async () => {
    const { conteneur, musee } = await lancer();
    musee.arreter();
    expect(etat.boucles.at(-1)).toBeNull();
    touche("KeyE");
    expect(conteneur.querySelector("#bubble")?.hasAttribute("hidden")).toBe(true);
  }, 60_000);

  it("s'adapte au tactile et au mouvement réduit", async () => {
    const { musee } = await lancer((q) => q.includes("coarse") || q.includes("reduce"));
    expect(musee.allerA("paiement-mobile")).toBe(true);
    musee.allerZone("boutique");
    await images(4);
    expect(etat.rendus).toBeGreaterThan(0);
  }, 60_000);

  it("garde les salles debout sans aucun modèle 3D", async () => {
    etat.sansModeles = true;
    const { musee } = await lancer();
    await images(2);
    expect(musee.allerA("crispr-cas9")).toBe(true);
  }, 60_000);

  it("rejette sans WebGL et ouvre la vue liste", async () => {
    etat.sansWebGL = true;
    const conteneur = document.createElement("div");
    document.body.append(conteneur);
    const racine = createRoot(conteneur);
    racines.push(racine);
    await act(async () => racine.render(createElement(Musee3D, { plan: PLAN, demarrer: () => new Promise<Musee>(() => {}) })));
    const canvas = conteneur.querySelector("canvas") as HTMLCanvasElement;
    await expect(demarrerMusee(canvas, PLAN, {})).rejects.toThrow("WebGL indisponible");
    expect(conteneur.querySelector("#no3d")?.hasAttribute("hidden")).toBe(false);
    expect(conteneur.querySelector("#list")?.hasAttribute("hidden")).toBe(false);
  }, 60_000);
});

describe("cadence du musée 3D (#83)", () => {
  it("au toucher, sous 30 images par seconde, la résolution baisse par paliers ; ?fps=1 affiche la mesure", async () => {
    window.history.replaceState(null, "", "/?fps=1");
    try {
      vi.stubGlobal("devicePixelRatio", 3);
      let maintenant = 0;
      vi.spyOn(performance, "now").mockImplementation(() => maintenant);
      const { conteneur } = await lancer((q) => q.includes("coarse"));
      expect(etat.ratios).toEqual([1.5]);

      for (let i = 0; i < 70; i++) {
        maintenant += 50; // 20 images par seconde
        await act(async () => boucle()());
      }
      expect(etat.ratios).toEqual([1.5, 1.25, 1, 0.75]);
      expect(conteneur.querySelector<HTMLElement>(".musee3d")?.dataset.ips).toBe("20");
      const compteur = conteneur.querySelector(".musee-ips");
      expect(compteur?.textContent).toBe("20 i/s · ×0,75");
      expect(compteur?.getAttribute("aria-hidden")).toBe("true");
    } finally {
      window.history.replaceState(null, "", "/");
    }
  }, 60_000);

  it("sans ?fps=1, pas de compteur affiché", async () => {
    const { conteneur } = await lancer();
    await images(2);
    expect(conteneur.querySelector(".musee-ips")).toBeNull();
  }, 60_000);
});
