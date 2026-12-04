// @vitest-environment happy-dom
// Le moteur du musée et ses 8 zones tournent ici pour de vrai (géométries, scène, lancer de rayons three.js) ;
// seuls le rendu GPU, les chargements réseau, le contexte canvas 2D et les images sont factices.
import fs from "node:fs";
import path from "node:path";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listerProduits } from "../../../lib/boutique/produits";
import { listerDefis } from "../../../lib/donnees/defis";
import { chercher, listerSalles } from "../../../lib/donnees/inventions";
import photos from "../../../lib/donnees/photos.json";
import { Musee3D } from "../Musee3D";
import { planDuMusee } from "../plan/plan";
import type { IdZone } from "../plan/types";
import type { Musee, RappelsMusee } from "./demarrer";
import { demarrerMusee } from "./demarrer";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const etat = vi.hoisted(() => ({
  boucles: [] as Array<((t?: number) => void) | null>,
  rendus: 0,
  sansWebGL: false,
  sansModeles: false,
  /** Ce que l'arrêt a rendu : chaque doublure GPU s'y note quand on la libère. */
  liberes: [] as string[],
  /** Pannes et variantes déclenchées par un test. */
  panne: "" as "" | "anisotropie" | "buste vide",
  sansLogo: false,
  /** Textes dessinés dans les textures (enseignes, cartels). */
  textes: [] as string[],
  avecLustre: false,
  avecMurs: false,
  /** Un modèle d'arbuste de plus au manifeste : l'atrium le plante à la place de la plante de repli. */
  avecArbuste: false,
  /** Un modèle de plus au manifeste, qui ne finit de charger que quand le test appelle `finirModeleLent`. */
  avecModeleLent: false,
  finirModeleLent: null as null | (() => void),
  /** Temps écoulé entre deux images : fixé, pour que rien ne dépende de la vitesse de la machine. */
  delta: 1 / 60,
  /** Les réglages de la passe de grain (temps du bruit), pour vérifier qu'il défile ou non. */
  grain: null as null | { uTime: { value: number } },
  /** Résolutions demandées au rendu (#83). */
  ratios: [] as number[],
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

vi.mock("three", async (importOriginal) => {
  const reel = await importOriginal<typeof import("three")>();
  const texture = () => Object.assign(new reel.Texture(), { image: { width: 64, height: 48 } });
  class FauxRenderer {
    domElement: HTMLCanvasElement;
    capabilities = { getMaxAnisotropy: () => { if (etat.panne === "anisotropie") throw new Error("carte graphique en panne"); return 8; } };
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
    dispose() { etat.liberes.push("renderer"); }
    setAnimationLoop(fn: ((t?: number) => void) | null) { etat.boucles.push(fn); }
  }
  const cible = () => ({ texture: texture(), dispose() { etat.liberes.push("cible"); } });
  class FauxPMREM {
    fromScene() { return cible(); }
    fromEquirectangular() { return cible(); }
    dispose() { etat.liberes.push("pmrem"); }
  }
  // Horloge du moteur : le temps n'avance que d'image en image, du pas choisi par le test.
  class Horloge {
    getDelta() { return etat.delta; }
  }
  class FauxTextureLoader {
    load(_src: string, ok?: (t: InstanceType<typeof reel.Texture>) => void) { const t = texture(); queueMicrotask(() => ok?.(t)); return t; }
    loadAsync() { return Promise.resolve(texture()); }
  }
  return { ...reel, WebGLRenderer: FauxRenderer, PMREMGenerator: FauxPMREM, TextureLoader: FauxTextureLoader, Clock: Horloge };
});
vi.mock("three/addons/postprocessing/EffectComposer.js", () => ({
  EffectComposer: class {
    passes: unknown[] = [];
    addPass(p: unknown) { this.passes.push(p); }
    render() { etat.rendus++; }
    setSize() {}
    setPixelRatio() {}
    dispose() { etat.liberes.push("composer"); }
  },
}));
// Comme les vraies passes de three.js : chacune sait se libérer.
vi.mock("three/addons/postprocessing/RenderPass.js", () => ({ RenderPass: class { dispose() { etat.liberes.push("passe"); } } }));
vi.mock("three/addons/postprocessing/UnrealBloomPass.js", () => ({ UnrealBloomPass: class { dispose() { etat.liberes.push("passe"); } } }));
vi.mock("three/addons/postprocessing/OutputPass.js", () => ({ OutputPass: class { dispose() { etat.liberes.push("passe"); } } }));
vi.mock("three/addons/postprocessing/GTAOPass.js", () => ({ GTAOPass: class { blendIntensity = 1; updateGtaoMaterial() {} dispose() { etat.liberes.push("passe"); } } }));
vi.mock("three/addons/postprocessing/ShaderPass.js", () => ({
  ShaderPass: class { uniforms: unknown; constructor(s: { uniforms: { uTime: { value: number } } }) { this.uniforms = s.uniforms; etat.grain = s.uniforms; } dispose() { etat.liberes.push("passe"); } },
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
        if (url.includes("chandelier") && !etat.avecLustre) return Promise.reject(new Error("modèle introuvable"));
        if (url.includes("tardif")) return new Promise((fini) => { etat.finirModeleLent = () => fini({ scene: new THREE.Group() }); });
        const scene = new THREE.Group();
        if (url.includes("bust") && etat.panne === "buste vide") return Promise.resolve({ scene });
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
    fillText: (t: string) => { etat.textes.push(t); },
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
  set src(valeur: string) {
    const charge = (valeur.includes("marque") && !etat.sansLogo) || (valeur.includes("murs") && etat.avecMurs);
    queueMicrotask(() => (charge ? this.onload?.() : this.onerror?.()));
  }
}

// Le plan tel que l'accueil le construit (src/app/page.tsx).
const manifeste = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/musee3d/assets/manifest.json"), "utf8"));
const PLAN = planDuMusee({
  salles: listerSalles(),
  inventions: chercher({}),
  defis: listerDefis(),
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
  etat.liberes = [];
  etat.panne = "";
  etat.sansLogo = false;
  etat.textes = [];
  etat.avecLustre = false;
  etat.avecMurs = false;
  etat.avecArbuste = false;
  etat.avecModeleLent = false;
  etat.finirModeleLent = null;
  etat.delta = 1 / 60;
  etat.grain = null;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement & { __ctx?: unknown }) {
    this.__ctx ??= contexte2D(this);
    return this.__ctx;
  } as unknown as HTMLCanvasElement["getContext"];
  HTMLCanvasElement.prototype.toDataURL = () => "data:image/jpeg;base64,";
  vi.stubGlobal("Image", FausseImage);
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const lent = etat.avecModeleLent ? { zz_tardif: { path: "models/tardif/tardif.glb", license: "CC0" } } : {};
    const arbuste = etat.avecArbuste ? { fern_bureau: { path: "models/fern/fern.glb", license: "CC0" } } : {};
    if (url.endsWith("manifest.json")) return { ok: true, json: async () => (etat.sansModeles ? {} : { ...manifeste, models: { ...manifeste.models, ...lent, ...arbuste } }) };
    if (url.includes("reelles/credits.json")) return { ok: true, json: async () => ({
      crispr: { author: "Autrice", license: "CC BY 4.0", source: "https://commons.wikimedia.org/" },
      // un fichier de crédits abîmé : apostrophe dans le nom, adresse qui n'est pas une adresse web
      arn: { author: "L'autre autrice", license: "CC0", source: "javascript:alert(1)" },
    }) };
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

/** Monte l'interface du musée : le vrai composant, avec un moteur qui ne démarre jamais. */
async function monter() {
  const conteneur = document.createElement("div");
  document.body.append(conteneur);
  const racine = createRoot(conteneur);
  racines.push(racine);
  await act(async () => racine.render(createElement(Musee3D, { plan: PLAN, demarrer: () => new Promise<Musee>(() => {}) })));
  const canvas = conteneur.querySelector("canvas") as HTMLCanvasElement;
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 450, right: 800, bottom: 450, x: 0, y: 0, toJSON() {} }) as DOMRect;
  canvas.setPointerCapture = () => {};
  return { conteneur, canvas };
}

/** Monte l'interface, puis démarre le vrai moteur sur son canvas. */
async function lancer(matchMedia?: (q: string) => boolean) {
  if (matchMedia) vi.stubGlobal("matchMedia", (q: string) => ({ matches: matchMedia(q), media: q, addEventListener() {}, removeEventListener() {} }));
  const { conteneur, canvas } = await monter();
  const rappels = { ouvrir: vi.fn(), zone: vi.fn(), progression: vi.fn() } satisfies RappelsMusee;
  const musee = await demarrerMusee(canvas, PLAN, rappels);
  moteurs.push(musee);
  return { conteneur, canvas, musee, rappels };
}

/** Les liens de la vue liste du plan (interface/VueListe) : un par élément, dans les sections « liste-<zone> ». */
const LIENS_DE_LA_LISTE = '#list section[aria-labelledby^="liste-"] a';
const boucle = () => etat.boucles.filter(Boolean).at(-1) as (t?: number) => void;
const images = async (n: number) => { for (let i = 0; i < n; i++) await act(async () => boucle()()); };
// Comme dans un navigateur : la touche part de l'élément actif et remonte jusqu'à document et window.
const touche = (code: string, type: "keydown" | "keyup" = "keydown") => document.body.dispatchEvent(new KeyboardEvent(type, { code, key: code === "Escape" ? "Escape" : code, bubbles: true }));
/** Une touche enfoncée depuis un élément précis ; rend l'événement, pour savoir si le musée l'a confisqué. */
const frappe = (cible: Element | null, init: KeyboardEventInit) => {
  const evenement = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
  (cible as Element).dispatchEvent(evenement);
  return evenement;
};
/** Les exceptions qu'une action fait lever, y compris dans un écouteur (elles arrivent alors à window). */
function erreursDe(action: () => void): string[] {
  const erreurs: string[] = [];
  const noter = (e: Event) => erreurs.push(String((e as ErrorEvent).message || (e as ErrorEvent).error));
  window.addEventListener("error", noter);
  try { action(); } catch (e) { erreurs.push(String(e)); }
  window.removeEventListener("error", noter);
  return erreurs;
}
/** Souris capturée par le canvas (ou relâchée avec `null`), comme après un clic dans le musée. */
function capturerSouris(el: Element | null) {
  Object.defineProperty(document, "pointerLockElement", { configurable: true, get: () => el });
  document.exitPointerLock = () => capturerSouris(null);
}
/** Laisse passer les suites de promesses en attente, sans minuteur : rien ne dépend de la vitesse de la machine. */
const vider = async () => { for (let i = 0; i < 50; i++) await Promise.resolve(); };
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
    // le compte réel des modèles : à l'écran pendant le chargement, et dans le rappel, de 1/44 à 1
    const total = Object.keys(manifeste.models).length;
    expect(conteneur.querySelector("#loader-text")?.textContent).toBe(`Accrochage des tableaux… ${total} / ${total} modèles`);
    expect(rappels.progression.mock.calls.slice(0, total)).toEqual(Array.from({ length: total }, (_, i) => [(i + 1) / total]));
    await vider();
    expect(rappels.progression).toHaveBeenLastCalledWith(1);
    // les crédits des photos sont ceux des photos accrochées (inventions des cadres du plan), plus ceux de la maquette (#127)
    const credits = conteneur.querySelector("#credits")?.textContent ?? "";
    const accrochees = Object.values(PLAN.zones).flatMap((z) => z.cadres).flatMap((e) => (e.type === "invention" && e.image && e.credit ? [e] : []));
    expect(accrochees.length).toBeGreaterThan(20);
    for (const e of accrochees) expect(credits).toContain(`Photo ${e.titre} : ${e.credit}`);
    expect(credits).not.toContain("Autrice");
    // les modèles 3D et le logo restent crédités ; les crédits ne deviennent des liens que vers des adresses web
    expect(credits).toContain("Modèle 3D");
    expect(credits).toContain("Logo Decathlon");
    const sources = [...conteneur.querySelectorAll("#credits a")].map((a) => a.getAttribute("href"));
    expect(sources.every((s) => s === "#" || s?.startsWith("https://"))).toBe(true);
    // avec le logo, pas d'enseigne de secours en texte
    expect(etat.textes).not.toContain("BOUTIQUE SPORT");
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

  it("laisse la vue liste à l'interface : mêmes liens avant et après le moteur, ouverte et fermée sans lui", async () => {
    const { conteneur, canvas } = await monter();
    const liens = () => [...conteneur.querySelectorAll(LIENS_DE_LA_LISTE)].map((a) => a.getAttribute("href"));
    const avant = liens();
    expect(avant).toContain("/inventions/crispr-cas9");
    const liste = conteneur.querySelector("#list") as HTMLElement;
    // pendant le chargement déjà : le bouton de l'écran de chargement ouvre la liste, « Retour en 3D » la referme
    await clic(conteneur.querySelector("#loader-list"));
    expect(liste.hasAttribute("hidden")).toBe(false);
    await clic(conteneur.querySelector("#close-list"));
    expect(liste.hasAttribute("hidden")).toBe(true);

    moteurs.push(await demarrerMusee(canvas, PLAN, {}));
    expect(liens()).toEqual(avant);
    const ouvrir = conteneur.querySelector("#open-list") as HTMLElement;
    await clic(ouvrir);
    expect(liste.hasAttribute("hidden")).toBe(false);
    expect(document.activeElement).toBe(conteneur.querySelector("#close-list"));
    await clic(conteneur.querySelector("#close-list"));
    expect(document.activeElement).toBe(ouvrir);
    await clic(ouvrir);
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
    expect(await viser(-18, -16.6, 0, -0.3)).toBe("/casino/roulette"); // roulette : la roulette des inventions (#117)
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
    // la touche R : rien à ouvrir depuis le milieu de l'atrium, puis la fiche du tableau CRISPR, visé de loin puis de près
    expect(rappels.ouvrir.mock.calls).toEqual([["/inventions/crispr-cas9"], ["/inventions/crispr-cas9"]]);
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
    // le clic souris capturée, pointé sur le tableau CRISPR, a ouvert sa fiche (et rien d'autre)
    expect(rappels.ouvrir.mock.calls).toEqual([["/inventions/crispr-cas9"]]);
  }, 60_000);

  it("accroche les 5 inventions de la salle Société dans l'atrium (#76)", async () => {
    const { musee } = await lancer();
    const { cadres } = PLAN.zones.atrium;
    expect(cadres).toHaveLength(5);
    expect(cadres.filter((c) => !musee.allerA(c.id))).toEqual([]);
  }, 60_000);

  it("ouvre la page de chaque défi depuis son cadre de la salle des défis (#79)", async () => {
    const { musee, rappels } = await lancer((q) => q.includes("reduce"));
    const { cadres } = PLAN.zones.defis;
    expect(cadres).toHaveLength(5);
    for (const { id } of cadres) {
      expect(musee.allerA(id)).toBe(true);
      await images(2);
      touche("KeyR");
      expect(rappels.ouvrir).toHaveBeenLastCalledWith(`/defis/${id}`);
    }
  }, 60_000);

  it("accroche les inventions Sport dans la boutique et ouvre la fiche de ses 6 produits (#78, #121)", async () => {
    const { musee, rappels } = await lancer();
    const { cadres, objets } = PLAN.zones.boutique;
    const produits = objets.filter((o) => o.type === "produit");
    expect([cadres.length, produits.length]).toEqual([5, 6]);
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

  it("sans WebGL : rend la main avec la vue liste ouverte, sans bouton de retour ni dialogue modal", async () => {
    etat.sansWebGL = true;
    const { conteneur, canvas } = await monter();
    const musee = await demarrerMusee(canvas, PLAN, {});
    moteurs.push(musee);
    const liste = conteneur.querySelector("#list") as HTMLElement;
    expect(conteneur.querySelector("#loader")?.hasAttribute("hidden")).toBe(true);
    expect(conteneur.querySelector("#no3d")?.hasAttribute("hidden")).toBe(false);
    expect(liste.hasAttribute("hidden")).toBe(false);
    // pas de 3D où revenir : le bouton de retour disparaît, la liste n'est plus un dialogue modal qui masquerait le reste de la page
    expect(conteneur.querySelector("#close-list")?.hasAttribute("hidden")).toBe(true);
    expect(liste.getAttribute("role")).toBe("region");
    expect(liste.hasAttribute("aria-modal")).toBe(false);
    // la liste a du contenu sans le moteur 3D : les liens du plan, le focus sur le premier
    const liens = conteneur.querySelectorAll(LIENS_DE_LA_LISTE);
    expect(liens.length).toBe(Object.values(PLAN.zones).flatMap((z) => [...z.cadres, ...z.objets]).length);
    expect(document.activeElement).toBe(liens[0]);
    expect(musee.allerA("crispr-cas9")).toBe(false);
    touche("Escape");
    expect(liste.hasAttribute("hidden")).toBe(false);
    // retour sur l'accueil (même page, moteur relancé) : rien ne s'empile, la liste est toujours là
    musee.arreter();
    moteurs.push(await demarrerMusee(canvas, PLAN, {}));
    expect(liste.hasAttribute("hidden")).toBe(false);
    expect(conteneur.querySelectorAll(LIENS_DE_LA_LISTE).length).toBe(liens.length);
  }, 60_000);

  it("redémarre sur la même page sans rien empiler (accueil gardé par Next, puis réaffiché)", async () => {
    const { conteneur, canvas, musee, rappels } = await lancer();
    const etiquettes = () => conteneur.querySelectorAll("#door-labels .door-label").length;
    expect(etiquettes()).toBe(7);
    expect("__museeCam" in window).toBe(true);
    musee.arreter();
    expect(etiquettes()).toBe(0);
    // plus rien du moteur sur window : ni sonde de test, ni animations des zones
    for (const nom of ["__museeCam", "__museeGoTo", "__museeLoaded", "__sway", "__crewTick", "__raceTick", "__rotor"]) expect(nom in window, nom).toBe(false);

    // deuxième moteur sur la même page : chaque écouteur qu'il pose, il le retire à l'arrêt
    const cibles = [window, document, canvas, conteneur.querySelector('[data-room="sante"]'), conteneur.querySelector("#plan"), conteneur.querySelector("#bubble-go"), conteneur.querySelector("#bubble-close")] as EventTarget[];
    const suivis = cibles.map((cible) => ({ poses: vi.spyOn(cible, "addEventListener"), retires: vi.spyOn(cible, "removeEventListener") }));
    const second = await demarrerMusee(canvas, PLAN, rappels);
    moteurs.push(second);
    expect(etiquettes()).toBe(7);
    // l'audioguide du premier moteur ne répond plus : un seul conseil avance par appui
    touche("KeyE");
    const conseil = conteneur.querySelector("#bubble-text")?.textContent;
    await clic(conteneur.querySelector("#bubble-close"));
    touche("KeyE");
    expect(conteneur.querySelector("#bubble-text")?.textContent).not.toBe(conseil);
    await images(2);
    expect(etat.rendus).toBeGreaterThan(0);
    second.arreter();
    for (const { poses, retires } of suivis) {
      expect(poses.mock.calls.length).toBeGreaterThan(0);
      for (const [type, ecouteur] of poses.mock.calls) expect(retires.mock.calls.some(([t, e]) => t === type && e === ecouteur), String(type)).toBe(true);
    }
  }, 60_000);

  it("à l'arrêt, rend la mémoire GPU : géométries, matériaux, textures, environnement, passes, puis le renderer", async () => {
    const { musee } = await lancer();
    await images(1);
    const geometries = vi.spyOn(THREE.BufferGeometry.prototype, "dispose");
    const materiaux = vi.spyOn(THREE.Material.prototype, "dispose");
    const textures = vi.spyOn(THREE.Texture.prototype, "dispose");
    const projecteurs = vi.spyOn(THREE.SpotLight.prototype, "dispose");
    const instances = vi.spyOn(THREE.InstancedMesh.prototype, "dispose");
    musee.arreter();
    expect(etat.boucles.at(-1)).toBeNull();
    expect(geometries.mock.calls.length).toBeGreaterThan(500);
    expect(materiaux.mock.calls.length).toBeGreaterThan(100);
    expect(textures.mock.calls.length).toBeGreaterThan(50);
    expect(projecteurs).toHaveBeenCalledTimes(7);
    expect(instances.mock.calls.length).toBeGreaterThan(10);
    // chaque objet n'est rendu qu'une fois, même partagé entre des centaines de maillages
    expect(new Set(materiaux.mock.contexts).size).toBe(materiaux.mock.calls.length);
    const compte = (quoi: string) => etat.liberes.filter((l) => l === quoi).length;
    expect({ renderer: compte("renderer"), pmrem: compte("pmrem"), cible: compte("cible"), composer: compte("composer"), passe: compte("passe") }).toEqual({ renderer: 1, pmrem: 1, cible: 2, composer: 1, passe: 5 });
    // le renderer en dernier : c'est lui qui supprime les objets GPU qu'on vient de lui rendre
    expect(etat.liberes.at(-1)).toBe("renderer");
    musee.arreter();
    expect(compte("renderer")).toBe(1);
  }, 60_000);

  it("démarrage interrompu : la vue liste prend le relais, tout est rendu, un nouvel essai repart de zéro", async () => {
    const erreur = vi.spyOn(console, "error").mockImplementation(() => {});
    etat.panne = "anisotropie";
    const { conteneur, canvas } = await monter();
    const musee = await demarrerMusee(canvas, PLAN, {});
    moteurs.push(musee);
    expect(erreur).toHaveBeenCalledWith(expect.objectContaining({ message: "carte graphique en panne" }));
    expect(conteneur.querySelector("#loader")?.hasAttribute("hidden")).toBe(true);
    expect(conteneur.querySelector("#no3d")?.hasAttribute("hidden")).toBe(false);
    expect(conteneur.querySelector("#list")?.hasAttribute("hidden")).toBe(false);
    expect(etat.liberes).toEqual(["renderer"]);
    expect(etat.boucles.filter(Boolean)).toHaveLength(0);
    expect(musee.allerA("crispr-cas9")).toBe(false);
    // la vue liste, elle, a ses liens ; Échap la referme
    expect(conteneur.querySelectorAll(LIENS_DE_LA_LISTE).length).toBeGreaterThan(30);
    touche("Escape");
    expect(conteneur.querySelector("#list")?.hasAttribute("hidden")).toBe(true);

    musee.arreter();
    etat.panne = "";
    const second = await demarrerMusee(canvas, PLAN, {});
    moteurs.push(second);
    expect(conteneur.querySelector("#no3d")?.hasAttribute("hidden")).toBe(true);
    expect(conteneur.querySelectorAll("#door-labels .door-label")).toHaveLength(7);
    expect(second.allerA("crispr-cas9")).toBe(true);
  }, 60_000);

  it("accueil quitté pendant le chargement : le moteur se défait seul, sans exception ni écouteur oublié", async () => {
    const erreur = vi.spyOn(console, "error").mockImplementation(() => {});
    const { canvas } = await monter();
    // la page disparaît dans le même tour de boucle que le démarrage : le moteur ne la retrouve plus dès sa première attente
    const promesse = demarrerMusee(canvas, PLAN, {});
    document.body.innerHTML = "";
    const musee = await promesse;
    expect(erreur).toHaveBeenCalledTimes(1);
    expect(etat.liberes).toContain("renderer");
    expect(etat.boucles.filter(Boolean)).toHaveLength(0);
    // sur une autre page ensuite : plus aucun écouteur du musée ne cherche ses éléments disparus
    expect(erreursDe(() => touche("Escape"))).toEqual([]);
    expect(erreursDe(() => touche("KeyE"))).toEqual([]);
    expect(musee.allerA("crispr-cas9")).toBe(false);
    musee.arreter();
  }, 60_000);

  it("après un repli sans moteur, un démarrage réussi rend à la vue liste son bouton de retour", async () => {
    const { conteneur, canvas } = await monter();
    const liste = conteneur.querySelector("#list") as HTMLElement;
    const retour = conteneur.querySelector("#close-list") as HTMLElement;
    // l'état que laisse Musee3D quand le moteur n'a pas pu se charger
    (conteneur.querySelector("#no3d") as HTMLElement).hidden = false;
    retour.hidden = true;
    (conteneur.querySelector("#credits-3d") as HTMLElement).hidden = true;
    liste.hidden = false;
    liste.setAttribute("role", "region");
    liste.removeAttribute("aria-modal");

    moteurs.push(await demarrerMusee(canvas, PLAN, {}));
    expect(conteneur.querySelector("#no3d")?.hasAttribute("hidden")).toBe(true);
    expect(retour.hasAttribute("hidden")).toBe(false);
    expect(conteneur.querySelector("#credits-3d")?.hasAttribute("hidden")).toBe(false);
    expect(liste.getAttribute("role")).toBe("dialog");
    expect(liste.getAttribute("aria-modal")).toBe("true");
    await clic(retour);
    expect(liste.hasAttribute("hidden")).toBe(true);
  }, 60_000);

  it("ignore les identifiants pièges venus de l'adresse (?voir=constructor)", async () => {
    const { conteneur, musee } = await lancer();
    for (const id of ["constructor", "__proto__", "toString", "hasOwnProperty"]) expect(musee.allerA(id), id).toBe(false);
    expect(() => musee.allerZone("constructor" as IdZone)).not.toThrow();
    await images(2);
    touche("KeyJ");
    // le visiteur n'a pas bougé de l'entrée (et sa position reste un nombre)
    const moi = conteneur.querySelector("#plan-map circle");
    expect([moi?.getAttribute("cx"), moi?.getAttribute("cy")]).toEqual(["0", "6.5"]);
  }, 60_000);

  it("laisse Tab et les raccourcis du navigateur à la page, et n'écoute que les touches destinées au musée", async () => {
    const { conteneur } = await lancer();
    const dehors = document.createElement("a");
    dehors.href = "/salles";
    document.body.append(dehors);
    const bulle = () => !conteneur.querySelector("#bubble")?.hasAttribute("hidden");
    // Tab et Maj+Tab restent au navigateur tant que la souris n'est pas capturée : la page se parcourt au clavier
    expect(frappe(dehors, { code: "Tab" }).defaultPrevented).toBe(false);
    expect(frappe(document.body, { code: "Tab" }).defaultPrevented).toBe(false);
    expect(frappe(conteneur.querySelector("#open-list"), { code: "Tab", shiftKey: true }).defaultPrevented).toBe(false);
    // depuis le reste de la page (en-tête, pied, section sous le musée) : ni flèches ni lettres
    expect(frappe(dehors, { code: "ArrowDown" }).defaultPrevented).toBe(false);
    frappe(dehors, { code: "KeyE" });
    expect(bulle()).toBe(false);
    // avec Ctrl, Cmd ou Alt : ce sont les raccourcis du navigateur (imprimer, téléchargements…)
    frappe(document.body, { code: "KeyP", ctrlKey: true });
    frappe(document.body, { code: "KeyJ", metaKey: true });
    frappe(document.body, { code: "KeyE", altKey: true });
    expect(frappe(document.body, { code: "ArrowUp", ctrlKey: true }).defaultPrevented).toBe(false);
    await images(3);
    expect(conteneur.querySelector("#photo")?.hasAttribute("hidden")).toBe(true);
    expect(conteneur.querySelector("#plan")?.hasAttribute("hidden")).toBe(true);
    expect(bulle()).toBe(false);
    // dans un champ de saisie, même placé dans le musée : on écrit, on ne pilote pas
    const champ = document.createElement("input");
    conteneur.querySelector(".musee3d")?.append(champ);
    frappe(champ, { code: "KeyE" });
    expect(frappe(champ, { code: "ArrowUp" }).defaultPrevented).toBe(false);
    expect(bulle()).toBe(false);
    // une touche envoyée à la fenêtre elle-même (pas à un élément) est ignorée, sans exception
    expect(erreursDe(() => window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyE" })))).toEqual([]);
    expect(bulle()).toBe(false);
    // depuis un bouton du musée (le visiteur vient de cliquer une salle) ou un conteneur de la page : le musée répond
    expect(frappe(conteneur.querySelector('[data-room="sante"]'), { code: "ArrowUp" }).defaultPrevented).toBe(true);
    frappe(conteneur, { code: "KeyE" });
    expect(bulle()).toBe(true);
  }, 60_000);

  it("souris capturée : Tab montre les portes alentour, et rien qu'à ce moment-là", async () => {
    const { conteneur, canvas } = await lancer();
    const porte = (nom: string) => [...conteneur.querySelectorAll<HTMLElement>("#door-labels .door-label")].find((l) => l.textContent?.startsWith(nom)) as HTMLElement;
    cam(0, 0, 0);
    await images(1);
    // la porte d'en face s'annonce seule ; celle de côté attend Tab
    expect(porte("Santé").hidden).toBe(false);
    expect(porte("Salle des défis").hidden).toBe(true);
    capturerSouris(canvas);
    expect(frappe(document.body, { code: "Tab" }).defaultPrevented).toBe(true);
    await images(1);
    expect(porte("Salle des défis").hidden).toBe(false);
    expect(porte("Espace").hidden).toBe(true); // derrière soi
    touche("Tab", "keyup");
    await images(1);
    expect(porte("Salle des défis").hidden).toBe(true);
    capturerSouris(null);
  }, 60_000);

  it("clic gauche seulement : capture la souris, retente sans option si le navigateur refuse, sans promesse rejetée en l'air", async () => {
    const { canvas } = await lancer();
    const demande = vi.fn<(options?: object) => Promise<void>>();
    canvas.requestPointerLock = demande as unknown as HTMLCanvasElement["requestPointerLock"];
    const clicSouris = async (button: number) => { canvas.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "mouse", button, bubbles: true })); await vider(); };
    demande.mockRejectedValue(new Error("refusé"));
    await clicSouris(2);
    expect(demande).not.toHaveBeenCalled();
    await clicSouris(0);
    expect(demande.mock.calls).toEqual([[{ unadjustedMovement: true }], [undefined]]);
    // un navigateur qui lève au lieu de rejeter : même repli, toujours sans exception
    demande.mockReset();
    demande.mockImplementation(() => { throw new Error("option inconnue"); });
    await clicSouris(0);
    expect(demande).toHaveBeenCalledTimes(2);
    // accepté du premier coup : une seule demande
    demande.mockReset();
    demande.mockResolvedValue(undefined);
    await clicSouris(0);
    expect(demande).toHaveBeenCalledTimes(1);
  }, 60_000);

  it("un modèle vide ne casse pas la visite : il est écarté et la salle prend son repli", async () => {
    etat.panne = "buste vide";
    const { musee } = await lancer();
    await images(2);
    expect(etat.rendus).toBeGreaterThan(0);
    expect(musee.allerA("crispr-cas9")).toBe(true);
  }, 60_000);

  it("ne rappelle plus rien après l'arrêt, même si un modèle finit de charger ensuite", async () => {
    etat.avecModeleLent = true;
    const { conteneur, musee, rappels } = await lancer();
    // 44 modèles arrivés sur 45 : le compte s'affiche, le rappel n'a pas encore reçu 1
    const total = Object.keys(manifeste.models).length + 1;
    expect(conteneur.querySelector("#loader-text")?.textContent).toBe(`Accrochage des tableaux… ${total - 1} / ${total} modèles`);
    expect(rappels.progression).toHaveBeenCalledTimes(total - 1);
    expect(rappels.progression).not.toHaveBeenCalledWith(1);
    musee.arreter();
    etat.finirModeleLent?.();
    await vider();
    expect(rappels.progression).toHaveBeenCalledTimes(total - 1);
    expect(conteneur.querySelector("#loader-text")?.textContent).toBe(`Accrochage des tableaux… ${total - 1} / ${total} modèles`);
  }, 60_000);

  it("sans logo, avec lustre, tapisseries et arbustes : les enseignes passent au texte, les salles se construisent", async () => {
    etat.sansLogo = true;
    etat.avecLustre = true;
    etat.avecMurs = true;
    etat.avecArbuste = true;
    const { conteneur, musee } = await lancer();
    // l'arbuste est un modèle comme les autres : chargé et compté
    const total = Object.keys(manifeste.models).length + 1;
    expect(conteneur.querySelector("#loader-text")?.textContent).toBe(`Accrochage des tableaux… ${total} / ${total} modèles`);
    await images(2);
    expect(etat.textes).toContain("BOUTIQUE SPORT");
    expect(vi.mocked(console.warn)).not.toHaveBeenCalledWith("Modèle indisponible", "chandelier", expect.anything());
    expect(musee.allerA("crispr-cas9")).toBe(true);
  }, 60_000);

  it("avec le temps qui passe : glisse vers la salle demandée, repasse la porte à pied, annonce l'œuvre visée, anime le casino", async () => {
    etat.delta = 0.05;
    const { conteneur, musee, rappels } = await lancer();
    musee.allerZone("boutique");
    await images(30);
    expect(rappels.zone).toHaveBeenLastCalledWith("boutique");
    expect(conteneur.querySelector("#room-name")?.textContent).toBe("Boutique · salle Sport");
    // à reculons par la porte ouverte : retour dans l'atrium
    touche("KeyS");
    await images(40);
    touche("KeyS", "keyup");
    expect(rappels.zone).toHaveBeenLastCalledWith("atrium");
    // devant le tableau CRISPR, le cartel du bas l'annonce ; le regard au plafond, il se tait
    cam(-6.4, -20, Math.PI / 2, 0.05);
    await images(4);
    expect(conteneur.querySelector("#peek-title")?.textContent).toContain("CRISPR");
    expect(conteneur.querySelector("#peek-sub")?.textContent).toBe("2012 · R pour lire la fiche");
    expect(conteneur.querySelector("#peek")?.hasAttribute("hidden")).toBe(false);
    cam(0, 0, 0, 1.2);
    await images(4);
    expect(conteneur.querySelector("#peek")?.hasAttribute("hidden")).toBe(true);
    // une douzaine de secondes de casino : machines à sous, Roue du Temps, course d'inventions, croupiers
    const avant = etat.rendus;
    await images(240);
    expect(etat.rendus).toBe(avant + 240);
    expect(etat.grain?.uTime.value).toBeGreaterThan(10);
  }, 60_000);

  it("?voir= mène quelque part pour chaque élément du vrai plan : devant son cadre, sinon à l'entrée de sa zone", async () => {
    etat.delta = 0.05;
    const { conteneur, musee } = await lancer();
    const elements = Object.values(PLAN.zones).flatMap((z) => [...z.cadres, ...z.objets]);
    expect(elements.filter((e) => e.type === "invention")).toHaveLength(30);
    expect(elements.filter((e) => e.type === "defi")).toHaveLength(5);
    expect(elements.filter((e) => e.type === "produit").length).toBeGreaterThan(0);
    for (const e of elements) expect(musee.allerA(e.id), `${e.type} ${e.id}`).toBe(true);
    expect(musee.allerA("inconnu")).toBe(false);
    /** Où le visiteur s'arrête après avoir demandé un élément : sa position sur le plan, une fois le trajet fini. */
    const arrivee = async (id: string) => {
      musee.allerA(id);
      await images(25);
      touche("KeyJ");
      const moi = conteneur.querySelector("#plan-map circle");
      const ou = [Number(moi?.getAttribute("cx")), Number(moi?.getAttribute("cy"))];
      await clic(conteneur.querySelector("#close-plan"));
      return ou;
    };
    const proche = ([x, z]: number[]) => [expect.closeTo(x, 5), expect.closeTo(z, 5)];
    // défi accroché sous son identifiant : devant son cadre, mur nord de la salle des défis
    expect(await arrivee("greenskill")).toEqual(proche([-16, -7.6]));
    // pas de cadre pour eux : à l'entrée de la zone où le plan les range (boutique, salle de jeu) ; pour l'atrium, la bonne salle suffit
    await arrivee("paiement-mobile");
    expect(conteneur.querySelector("#room-name")?.textContent).toBe("Atrium · salle Société");
    // la boutique accroche la salle Sport et ses produits (#78) : devant le cadre ou le rayon, dans la boutique en tout cas
    for (const id of ["arbitrage-video", PLAN.zones.boutique.objets[0].id]) {
      await arrivee(id);
      expect(conteneur.querySelector("#room-name")?.textContent, id).toMatch(/boutique/i);
    }
    expect(await arrivee("blackjack")).toEqual(proche([-11.6, -12]));
    // invention d'une galerie : devant son cadre ou à l'entrée de sa salle, dans la bonne salle en tout cas
    await arrivee("crispr-cas9");
    expect(conteneur.querySelector("#room-name")?.textContent).toBe("Santé");
    await arrivee("james-webb");
    expect(conteneur.querySelector("#room-name")?.textContent).toBe("Espace");
  }, 60_000);

  it("nomme les salles comme l'appli et l'audioguide ne cite que ce qui est accroché (#127)", async () => {
    const { conteneur } = await lancer((q) => q.includes("reduce"));
    // HUD et annonce aux lecteurs d'écran : le nom de la salle de l'appli
    cam(0, -20, 0);
    await images(2);
    expect(conteneur.querySelector("#room-name")?.textContent).toBe("Santé");
    expect(conteneur.querySelector("#live")?.textContent).toBe("Vous êtes dans : Santé");
    // portes : enseignes dessinées et étiquettes (Tab), plus aucun nom de la maquette
    const portes = [...conteneur.querySelectorAll("#door-labels .door-label")].map((l) => l.textContent);
    expect(portes).toEqual(["Salle des défis →", "Boutique · salle Sport →", "Santé →", "Espace →", "Casino des inventions →", "Numérique →", "Climat →"]);
    expect(etat.textes).toEqual(expect.arrayContaining(["SANTÉ", "ESPACE", "CASINO DES INVENTIONS", "NUMÉRIQUE", "CLIMAT"]));
    expect(etat.textes.filter((t) => /COMMUNICATION|AILE |MOBILITÉ/.test(t))).toEqual([]);
    // plan (J) : la liste et la carte disent les mêmes noms, chacun tenant dans sa salle
    touche("KeyJ");
    const salles = [...conteneur.querySelectorAll("#plan-rooms button")].map((b) => b.firstChild?.textContent);
    expect(salles).toEqual(["Casino des inventions", "Numérique", "Climat", "Atrium · salle Société", "Salle des défis", "Boutique · salle Sport", "Santé", "Espace"]);
    const carte = [...conteneur.querySelectorAll("#plan-map text")];
    expect(carte.map((t) => t.textContent)).toEqual(salles);
    expect(carte.every((t) => Number(t.getAttribute("font-size")) <= 1.5)).toBe(true);
    await clic(conteneur.querySelector("#close-plan"));
    // audioguide : huit conseils, un par salle, qui ne citent que des œuvres du plan
    const conseils: string[] = [];
    for (let i = 0; i < 8; i++) {
      touche("KeyE");
      conseils.push(conteneur.querySelector("#bubble-text")?.textContent ?? "");
    }
    const titres = PLAN.zones.sante.cadres.flatMap((e) => (e.type === "invention" ? [e.titre] : [])).slice(0, 4);
    expect(conseils).toContain(`Santé, au nord, sous l’horloge : ${titres.slice(0, -1).join(", ")} et ${titres.at(-1)}.`);
    expect(conseils.join(" ")).not.toMatch(/organe|Raspberry|5G|trou noir|hydrogène|Communication/i);
    expect(conseils.find((c) => c.startsWith("Casino des inventions"))).toContain("Course d'inventions");
    // « Y aller » mène à la salle du conseil
    await clic(conteneur.querySelector("#bubble-go"));
    await images(2);
    expect(conteneur.querySelector("#room-name")?.textContent).toBe("Atrium · salle Société");
  }, 60_000);

  it("plan et carte postale : Échap les referme et rend le focus d'où l'on venait", async () => {
    // l'éclair de la photo s'éteint à l'image suivante du navigateur : on la retient, pour ne dépendre d'aucun minuteur
    const prochaineImage: Array<() => void> = [];
    vi.stubGlobal("requestAnimationFrame", (suite: () => void) => prochaineImage.push(suite));
    const { conteneur } = await lancer();
    const salle = conteneur.querySelector('[data-room="sante"]') as HTMLElement;
    salle.focus();
    frappe(salle, { code: "KeyJ" });
    const plan = conteneur.querySelector("#plan") as HTMLElement;
    expect(plan.hasAttribute("hidden")).toBe(false);
    expect(document.activeElement).toBe(conteneur.querySelector("#close-plan"));
    touche("Escape");
    expect(plan.hasAttribute("hidden")).toBe(true);
    expect(document.activeElement).toBe(salle);
    // une salle choisie sur le plan le referme aussi
    frappe(salle, { code: "KeyJ" });
    await clic(conteneur.querySelector('#plan-rooms [data-go="espace"]'));
    expect(plan.hasAttribute("hidden")).toBe(true);
    expect(document.activeElement).toBe(salle);

    frappe(salle, { code: "KeyP" });
    await images(2);
    const photo = conteneur.querySelector("#photo") as HTMLElement;
    expect(photo.hasAttribute("hidden")).toBe(false);
    expect(conteneur.querySelector("#flash")?.classList.contains("on")).toBe(true);
    prochaineImage.forEach((suite) => suite());
    expect(conteneur.querySelector("#flash")?.classList.contains("on")).toBe(false);
    touche("Escape");
    expect(photo.hasAttribute("hidden")).toBe(true);
    expect(document.activeElement).toBe(salle);
    // rien d'ouvert : Échap ne fait rien
    expect(erreursDe(() => touche("Escape"))).toEqual([]);
  }, 60_000);

  it("sous un panneau ouvert, ne redessine pas la scène ; la referme, et le rendu reprend", async () => {
    const { conteneur } = await lancer();
    await images(2);
    const avant = etat.rendus;
    await clic(conteneur.querySelector("#open-list"));
    await images(5);
    expect(etat.rendus).toBe(avant);
    await clic(conteneur.querySelector("#close-list"));
    await images(3);
    expect(etat.rendus).toBe(avant + 3);
  }, 60_000);

  it("molette : à la page tant que la souris est libre ; souris capturée, elle avance au prorata du geste", async () => {
    const { conteneur, canvas } = await lancer();
    const position = async () => {
      touche("KeyJ");
      const moi = conteneur.querySelector("#plan-map circle");
      const ou = [Number(moi?.getAttribute("cx")), Number(moi?.getAttribute("cy"))];
      await clic(conteneur.querySelector("#close-plan"));
      return ou;
    };
    const molette = (init: WheelEventInit) => { const e = new WheelEvent("wheel", { bubbles: true, cancelable: true, ...init }); canvas.dispatchEvent(e); return e; };
    cam(0, 0, 0);
    // souris libre : la molette n'est pas confisquée, la page défile, le visiteur ne bouge pas
    expect(molette({ deltaY: 120 }).defaultPrevented).toBe(false);
    expect(await position()).toEqual([0, 0]);
    // (lire la position ouvre le plan, ce qui relâche la souris : on la recapture avant chaque geste)
    capturerSouris(canvas);
    // un cran de souris (100 px ou plus) : 0,7 m en arrière, comme avant
    expect(molette({ deltaY: 120 }).defaultPrevented).toBe(true);
    expect(await position()).toEqual([0, expect.closeTo(0.7, 5)]);
    // un petit pas de pavé tactile : au prorata
    capturerSouris(canvas);
    molette({ deltaY: -10 });
    expect(await position()).toEqual([0, expect.closeTo(0.63, 5)]);
    // molette qui compte en lignes (deltaMode 1) : un cran entier, dans le sens du geste
    capturerSouris(canvas);
    molette({ deltaY: -3, deltaMode: 1 });
    expect(await position()).toEqual([0, expect.closeTo(-0.07, 5)]);
    capturerSouris(null);
  }, 60_000);

  it("contexte WebGL perdu : la boucle s'arrête et la vue liste prend le relais ; retrouvé, la visite reprend", async () => {
    const { conteneur, canvas } = await lancer();
    const perdu = new Event("webglcontextlost", { cancelable: true });
    canvas.dispatchEvent(perdu);
    expect(perdu.defaultPrevented).toBe(true);
    expect(etat.boucles.at(-1)).toBeNull();
    expect(conteneur.querySelector("#no3d")?.hasAttribute("hidden")).toBe(false);
    expect(conteneur.querySelector("#list")?.hasAttribute("hidden")).toBe(false);
    canvas.dispatchEvent(new Event("webglcontextrestored"));
    expect(etat.boucles.at(-1)).not.toBeNull();
    expect(conteneur.querySelector("#no3d")?.hasAttribute("hidden")).toBe(true);
    await clic(conteneur.querySelector("#close-list"));
    const avant = etat.rendus;
    await images(2);
    expect(etat.rendus).toBe(avant + 2);
  }, 60_000);

  it("mouvement réduit : pas d'éclair de photo, bille de roulette et grain à l'arrêt", async () => {
    const { conteneur } = await lancer((q) => q.includes("reduce"));
    etat.delta = 0.05;
    await images(30);
    touche("KeyP");
    await images(2);
    expect(conteneur.querySelector("#photo")?.hasAttribute("hidden")).toBe(false);
    expect(conteneur.querySelector("#flash")?.classList.contains("on")).toBe(false);
    // le grain du film ne défile pas : son temps reste à zéro
    expect(etat.grain?.uTime.value).toBe(0);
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

describe("salles à la demande (?zones=1, #83)", () => {
  /** Les salles que le moteur annonce sur sa racine (data-salles-pretes, data-salles-visibles), triées. */
  const annonce = (conteneur: HTMLElement, cle: "sallesPretes" | "sallesVisibles") =>
    (conteneur.querySelector<HTMLElement>(".musee3d")?.dataset[cle] ?? "").split(" ").filter(Boolean).sort((a, b) => a.localeCompare(b));
  /** Démarre le moteur avec ?zones=1, à 20 images par seconde (une demande de salle toutes les 5 images). */
  async function lancerALaDemande() {
    window.history.replaceState(null, "", "/?zones=1");
    etat.delta = 0.05;
    return lancer();
  }
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("ne construit que l'atrium au démarrage, puis chaque salle à l'approche de sa porte, modèles compris", async () => {
    const { conteneur, rappels } = await lancerALaDemande();
    expect(annonce(conteneur, "sallesPretes")).toEqual(["hall"]);
    // l'atrium n'a chargé que ses modèles : ceux de la boutique (vélos, tentes…) attendent qu'on s'approche
    const total = Object.keys(manifeste.models).length;
    const charges = Number(/(\d+) \//.exec(conteneur.querySelector("#loader-text")?.textContent ?? "")?.[1]);
    expect(charges).toBeGreaterThan(0);
    expect(charges).toBeLessThan(total);
    // l'entrée est au pied de la porte de l'aile Espace : elle se construit d'abord, et elle seule
    await images(6);
    await vi.waitFor(() => expect(annonce(conteneur, "sallesPretes")).toEqual(["espace", "hall"]));
    // devant la porte vitrée de la boutique : elle se construit, et ses produits se visent comme avant
    cam(8, -4, -Math.PI / 2);
    await images(6);
    await vi.waitFor(() => expect(annonce(conteneur, "sallesPretes")).toEqual(["boutique", "espace", "hall"]));
    expect(Number(/(\d+) \//.exec(conteneur.querySelector("#loader-text")?.textContent ?? "")?.[1])).toBeGreaterThan(charges);
    cam(24.5, -6.94, -Math.PI / 2, -0.5);
    await images(4);
    touche("KeyR");
    expect(rappels.ouvrir).toHaveBeenLastCalledWith("/boutique/342976");
  }, 60_000);

  it("au toucher, sans ?zones=1 : toutes les salles et tous les modèles dès le démarrage (pas de salle vide en pleine visite)", async () => {
    const { conteneur } = await lancer((q) => q.includes("coarse"));
    const total = Object.keys(manifeste.models).length;
    expect(conteneur.querySelector<HTMLElement>(".musee3d")?.dataset.sallesPretes).toBeUndefined();
    expect(conteneur.querySelector("#loader-text")?.textContent).toBe(`Accrochage des tableaux… ${total} / ${total} modèles`);
  }, 60_000);

  it("au toucher, ?zones=1 garde les salles à la demande", async () => {
    window.history.replaceState(null, "", "/?zones=1");
    const { conteneur } = await lancer((q) => q.includes("coarse"));
    expect(annonce(conteneur, "sallesPretes")).toEqual(["hall"]);
  }, 60_000);

  it("au toucher, ?zones=0 revient à l'ancien mode : tous les modèles et toutes les salles dès le démarrage", async () => {
    window.history.replaceState(null, "", "/?zones=0");
    const { conteneur } = await lancer((q) => q.includes("coarse"));
    const total = Object.keys(manifeste.models).length;
    expect(conteneur.querySelector<HTMLElement>(".musee3d")?.dataset.sallesPretes).toBeUndefined();
    expect(conteneur.querySelector("#loader-text")?.textContent).toBe(`Accrochage des tableaux… ${total} / ${total} modèles`);
  }, 60_000);

  it("ne dessine que ce qu'on peut voir : dans une salle à la porte pleine et fermée, rien qu'elle", async () => {
    const { conteneur } = await lancerALaDemande();
    await images(6);
    await vi.waitFor(() => expect(annonce(conteneur, "sallesPretes")).toContain("espace"));
    await images(2);
    // dans l'atrium : l'aile Espace (sa porte s'ouvre, elle est prête) et les salles aux portes vitrées
    expect(annonce(conteneur, "sallesVisibles")).toEqual(["boutique", "climat", "espace", "hall", "sante"]);
    // au fond de l'aile Espace, sa porte pleine s'est refermée : ni l'atrium ni les autres salles ne sont dessinés
    cam(0, 25, Math.PI);
    await images(20);
    expect(annonce(conteneur, "sallesVisibles")).toEqual(["espace"]);
    expect(annonce(conteneur, "sallesPretes")).toEqual(["espace", "hall"]);
  }, 60_000);

  it("?voir= vers une salle pas encore construite : on y va, elle se construit, puis on se place devant le cadre", async () => {
    const { conteneur, musee } = await lancerALaDemande();
    expect(musee.allerA("greenskill")).toBe(true);
    await images(30);
    await vi.waitFor(() => expect(annonce(conteneur, "sallesPretes")).toContain("defis"));
    await images(30);
    touche("KeyJ");
    const moi = conteneur.querySelector("#plan-map circle");
    expect([Number(moi?.getAttribute("cx")), Number(moi?.getAttribute("cy"))]).toEqual([expect.closeTo(-16, 5), expect.closeTo(-7.6, 5)]);
  }, 60_000);

  it("un autre déplacement avant la fin de la salle attendue l'emporte : la salle finie ne ramène pas en arrière", async () => {
    // la boutique attend un modèle lent (la pagaie) : elle ne se termine que sur demande
    const fetchDuTest = globalThis.fetch;
    vi.stubGlobal("fetch", async (url: string) => {
      const reponse = await fetchDuTest(url);
      if (!url.endsWith("manifest.json")) return reponse;
      const m = await reponse.json();
      return { ok: true, json: async () => ({ ...m, models: { ...m.models, paddle: { ...m.models.paddle, path: "models/tardif/paddle.glb" } } }) };
    });
    const { conteneur, musee } = await lancerALaDemande();
    const ou = () => {
      touche("KeyJ");
      const moi = conteneur.querySelector("#plan-map circle");
      const position = [Number(moi?.getAttribute("cx")), Number(moi?.getAttribute("cy"))];
      touche("Escape");
      return position;
    };
    // ?voir= vers un produit de la boutique, pas encore construite : on entre dans la boutique, elle se construit
    expect(musee.allerA("sac")).toBe(true);
    await images(30);
    expect(conteneur.querySelector("#room-name")?.textContent).toBe("Boutique · salle Sport");
    expect(annonce(conteneur, "sallesPretes")).not.toContain("boutique");
    expect(etat.finirModeleLent).not.toBeNull();
    // on demande la salle des défis, puis la boutique se termine alors qu'on y est encore
    await clic(conteneur.querySelector('[data-room="defis"]'));
    await act(async () => { etat.finirModeleLent?.(); await vider(); });
    await vi.waitFor(() => expect(annonce(conteneur, "sallesPretes")).toContain("boutique"));
    await images(40);
    // on arrive à l'entrée de la salle des défis, pas devant le sac
    expect(ou()).toEqual([expect.closeTo(-11.6, 1), expect.closeTo(-4, 1)]);
    expect(conteneur.querySelector("#room-name")?.textContent).toBe("Salle des défis");
  }, 60_000);
});
