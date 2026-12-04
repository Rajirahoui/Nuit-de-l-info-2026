// @vitest-environment happy-dom
import { act, Activity, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Musee, RappelsMusee } from "./moteur/demarrer";
import type { IdZone, PlanMusee, ZonePlan } from "./plan/types";
import { Musee3D } from "./Musee3D";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { push, demarrerModule } = vi.hoisted(() => ({ push: vi.fn(), demarrerModule: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
// Le vrai moteur a besoin de WebGL : on vérifie le composant avec un moteur factice.
vi.mock("./moteur/demarrer", () => ({ demarrerMusee: demarrerModule }));

const ZONES: IdZone[] = ["atrium", "sante", "espace", "numerique", "climat", "defis", "jeu", "boutique"];
type Demarrer = (canvas: HTMLCanvasElement, plan: PlanMusee, rappels: Partial<RappelsMusee>) => Promise<Musee>;
const zone = (nom: string): ZonePlan => ({ nom, cadres: [], objets: [] });
const PLAN: PlanMusee = { zones: Object.fromEntries(ZONES.map((z) => [z, zone(z)])) as Record<IdZone, ZonePlan> };
/** Un plan avec un élément de chaque type, pour la vue liste. */
const PLAN_GARNI: PlanMusee = {
  zones: {
    ...PLAN.zones,
    sante: {
      nom: "Santé",
      cadres: [
        { type: "invention", id: "crispr-cas9", titre: "CRISPR-Cas9", annee: 2012, grade: "Rare", image: "/musee3d/photos/crispr-cas9.jpg", credit: "Ada Photographe (CC BY 4.0)" },
        { type: "invention", id: "sans-photo", titre: "Invention sans photo", annee: 2020, grade: "Commune", image: null, credit: null },
        { type: "salle", id: "sante", nom: "Santé", accroche: "Soigner mieux." },
      ],
      objets: [],
    },
    defis: { nom: "Salle des défis", cadres: [{ type: "defi", id: "greenskill", nom: "GreenSkill", objectif: "Un skill." }], objets: [] },
    jeu: { nom: "Salle de jeu", cadres: [], objets: [{ type: "jeu", id: "course", nom: "Course d'inventions" }] },
    boutique: { nom: "Sport", cadres: [], objets: [{ type: "produit", id: "342976", nom: "Vélo de ville" }] },
  },
};

function fauxMusee(): Musee {
  return { allerA: vi.fn(() => true), allerZone: vi.fn(), mode: vi.fn(), arreter: vi.fn() };
}

async function monter(ui: ReactNode) {
  const conteneur = document.createElement("div");
  document.body.append(conteneur);
  const racine = createRoot(conteneur);
  await act(async () => racine.render(ui));
  return { conteneur, demonter: () => act(() => racine.unmount()) };
}

// Le moteur démarre au tour de boucle suivant le montage.
const laisserDemarrer = () => act(async () => { await new Promise((r) => setTimeout(r, 5)); });

beforeEach(() => window.history.replaceState({}, "", "/"));
afterEach(() => {
  document.body.innerHTML = "";
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("musée 3D de l'accueil", () => {
  it("affiche l'interface de la maquette : salles, vue liste, chargement", async () => {
    const { conteneur } = await monter(<Musee3D plan={PLAN} demarrer={vi.fn(async () => fauxMusee())} />);
    const salles = [...conteneur.querySelectorAll("nav[aria-label='Salles'] button")].map((b) => b.textContent);
    expect(salles).toEqual(["Atrium", "Jeu", "Défis", "Boutique", "Santé", "Espace", "Numérique", "Climat", "Toute la visite"]);
    expect(conteneur.querySelector("#loader")?.textContent).toContain("Accrochage des tableaux");
    // le canvas nomme les salles de l'appli que le plan y range, et le bouton qui ouvre « Toute la visite » (#127)
    const nom = conteneur.querySelector("canvas#scene")?.getAttribute("aria-label");
    expect(nom).toBe("Visite en 3D du Musée 2046 : les salles atrium, sante, espace, numerique, climat, boutique, le casino des inventions et la salle des défis. Le bouton « Toute la visite » donne accès aux mêmes œuvres sans 3D.");
    expect(conteneur.querySelector("#loader-list")?.textContent).toBe("Voir toute la visite en attendant");
    // avant le moteur, le HUD porte déjà le nom de la salle de l'appli accueillie dans l'atrium
    expect(conteneur.querySelector("#room-name")?.textContent).toBe("Atrium · salle atrium");
    // un canvas n'a pas de rôle : sans role="img", son nom n'est pas annoncé de façon fiable
    expect(conteneur.querySelector("canvas#scene")?.getAttribute("role")).toBe("img");
  });

  it("montre toute la visite du plan en liens, à la place de la liste de la maquette (#74)", async () => {
    const plan: PlanMusee = { zones: { ...PLAN.zones, sante: { nom: "Santé", cadres: [{ type: "salle", id: "sante", nom: "Santé", accroche: "Soigner" }], objets: [] } } };
    const { conteneur } = await monter(<Musee3D plan={plan} demarrer={vi.fn(async () => fauxMusee())} />);
    const liste = conteneur.querySelector("#list");
    expect(liste?.querySelector('a[href="/salles/sante"]')?.textContent).toBe("Toute la salle SantéSoigner");
    expect(liste?.querySelector("#list-groups")?.hasAttribute("hidden")).toBe(true);
  });

  it("démarre le moteur sur le canvas avec le plan", async () => {
    const demarrer = vi.fn<Demarrer>(async () => fauxMusee());
    const { conteneur } = await monter(<Musee3D plan={PLAN} demarrer={demarrer} />);
    await laisserDemarrer();
    expect(demarrer).toHaveBeenCalledTimes(1);
    expect(demarrer.mock.calls[0][0]).toBe(conteneur.querySelector("canvas#scene"));
    expect(demarrer.mock.calls[0][1]).toBe(PLAN);
  });

  it("ouvre la page de l'appli que le moteur demande", async () => {
    let rappels: Partial<RappelsMusee> = {};
    const demarrer = vi.fn(async (_c: HTMLCanvasElement, _p: PlanMusee, r: Partial<RappelsMusee>) => { rappels = r; return fauxMusee(); });
    await monter(<Musee3D plan={PLAN} demarrer={demarrer} />);
    await laisserDemarrer();
    rappels.ouvrir?.("/inventions/crispr-cas9");
    expect(push).toHaveBeenCalledWith("/inventions/crispr-cas9");
  });

  it("va devant l'élément demandé par ?voir=", async () => {
    window.history.replaceState({}, "", "/?voir=crispr-cas9");
    const musee = fauxMusee();
    await monter(<Musee3D plan={PLAN} demarrer={vi.fn(async () => musee)} />);
    await laisserDemarrer();
    expect(musee.allerA).toHaveBeenCalledWith("crispr-cas9");
  });

  it("ne bouge pas sans ?voir=", async () => {
    const musee = fauxMusee();
    await monter(<Musee3D plan={PLAN} demarrer={vi.fn(async () => musee)} />);
    await laisserDemarrer();
    expect(musee.allerA).not.toHaveBeenCalled();
  });

  it("arrête le moteur quand on quitte l'accueil", async () => {
    const musee = fauxMusee();
    const { demonter } = await monter(<Musee3D plan={PLAN} demarrer={vi.fn(async () => musee)} />);
    await laisserDemarrer();
    await demonter();
    expect(musee.arreter).toHaveBeenCalledTimes(1);
  });

  it("ne démarre pas si l'accueil est quitté avant le démarrage", async () => {
    const demarrer = vi.fn(async () => fauxMusee());
    const conteneur = document.createElement("div");
    document.body.append(conteneur);
    const racine = createRoot(conteneur);
    // act synchrone : montage et départ dans le même tour de boucle. L'act async de React rend la main
    // (setImmediate) et, sur une machine lente, le minuteur de démarrage passait avant : test instable en CI.
    act(() => racine.render(<Musee3D plan={PLAN} demarrer={demarrer} />));
    act(() => racine.unmount());
    await laisserDemarrer();
    expect(demarrer).not.toHaveBeenCalled();
  });

  it("arrête un moteur qui finit de démarrer après le départ", async () => {
    const musee = fauxMusee();
    let finir: (m: Musee) => void = () => {};
    const demarrer = vi.fn(() => new Promise<Musee>((r) => { finir = r; }));
    const { demonter } = await monter(<Musee3D plan={PLAN} demarrer={demarrer} />);
    await laisserDemarrer();
    await demonter();
    await act(async () => finir(musee));
    expect(musee.arreter).toHaveBeenCalledTimes(1);
  });

  it("garde la page utilisable quand la 3D est indisponible", async () => {
    const alerte = vi.spyOn(console, "warn").mockImplementation(() => {});
    const demarrer = vi.fn(async () => { throw new Error("WebGL indisponible"); });
    const { conteneur } = await monter(<Musee3D plan={PLAN} demarrer={demarrer} />);
    await laisserDemarrer();
    expect(alerte).toHaveBeenCalledWith("Musée 3D indisponible, la vue liste reste accessible.", expect.any(Error));
    expect(conteneur.querySelector("#open-list")?.textContent).toBe("Toute la visite");
    // sans moteur, personne d'autre ne lève l'écran de chargement, qui recouvre tout le musée
    expect(conteneur.querySelector("#loader")?.hasAttribute("hidden")).toBe(true);
    // les crédits des photos et modèles 3D, que seul le moteur connaît, ne restent pas sur « Chargement… »
    expect(conteneur.querySelector("#credits-3d")?.hasAttribute("hidden")).toBe(true);
    expect(conteneur.querySelector("#no3d")?.hasAttribute("hidden")).toBe(false);
    const liste = conteneur.querySelector("#list");
    expect(liste?.hasAttribute("hidden")).toBe(false);
    // pas de 3D où revenir : ni bouton de retour (il ne répondrait pas), ni dialogue modal qui masquerait le reste de la page
    expect(conteneur.querySelector("#close-list")?.hasAttribute("hidden")).toBe(true);
    expect(liste?.getAttribute("role")).toBe("region");
    expect(liste?.hasAttribute("aria-modal")).toBe(false);
    // sans bouton de retour, Échap ne referme pas la seule vue qui reste
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(liste?.hasAttribute("hidden")).toBe(false);
  });

  it("ne touche pas à la page quand un moteur échoue après avoir été remplacé", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let echouer: (e: Error) => void = () => {};
    const premier = vi.fn<Demarrer>(() => new Promise<Musee>((_oui, non) => { echouer = non; }));
    const second = vi.fn<Demarrer>(() => new Promise<Musee>(() => {}));
    const conteneur = document.createElement("div");
    document.body.append(conteneur);
    const racine = createRoot(conteneur);
    await act(async () => racine.render(<Musee3D plan={PLAN} demarrer={premier} />));
    await laisserDemarrer();
    // l'effet repart avec le second moteur : le premier est annulé, son échec tardif ne doit plus rien afficher
    await act(async () => racine.render(<Musee3D plan={PLAN} demarrer={second} />));
    await laisserDemarrer();
    await act(async () => echouer(new Error("trop tard")));
    expect(second).toHaveBeenCalledTimes(1);
    expect(conteneur.querySelector("#loader")?.hasAttribute("hidden")).toBe(false);
    expect(conteneur.querySelector("#list")?.hasAttribute("hidden")).toBe(true);
    expect(conteneur.querySelector("#close-list")?.hasAttribute("hidden")).toBe(false);
  });

  it("s'arrête quand Next met l'accueil de côté, redémarre sur le même canvas quand il le réaffiche", async () => {
    // cacheComponents : la page quittée est cachée dans un <Activity> (effets défaits, DOM gardé), puis réaffichée telle quelle
    const musees = [fauxMusee(), fauxMusee()];
    let essai = 0;
    const demarrer = vi.fn<Demarrer>(async () => musees[essai++]);
    const accueil = (mode: "visible" | "hidden") => <Activity mode={mode}><Musee3D plan={PLAN} demarrer={demarrer} /></Activity>;
    const conteneur = document.createElement("div");
    document.body.append(conteneur);
    const racine = createRoot(conteneur);
    await act(async () => racine.render(accueil("visible")));
    await laisserDemarrer();
    const canvas = conteneur.querySelector("canvas#scene");
    await act(async () => racine.render(accueil("hidden")));
    expect(musees[0].arreter).toHaveBeenCalledTimes(1);
    await act(async () => racine.render(accueil("visible")));
    await laisserDemarrer();
    expect(demarrer).toHaveBeenCalledTimes(2);
    expect(demarrer.mock.calls[1][0]).toBe(canvas);
    expect(conteneur.querySelector("canvas#scene")).toBe(canvas);
    expect(musees[1].arreter).not.toHaveBeenCalled();
  });

  it("charge le vrai moteur quand aucun n'est fourni", async () => {
    demarrerModule.mockResolvedValue(fauxMusee());
    await monter(<Musee3D plan={PLAN} />);
    await laisserDemarrer();
    expect(demarrerModule).toHaveBeenCalledTimes(1);
  });

  it("ouvre et ferme la vue liste sans moteur, pendant le chargement aussi, et rend le focus au bouton", async () => {
    const { conteneur } = await monter(<Musee3D plan={PLAN_GARNI} demarrer={() => new Promise<Musee>(() => {})} />);
    const liste = conteneur.querySelector("#list") as HTMLElement;
    const retour = conteneur.querySelector("#close-list") as HTMLElement;
    const echap = () => act(async () => { document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
    for (const id of ["#open-list", "#loader-list"]) {
      const bouton = conteneur.querySelector(id) as HTMLElement;
      await act(async () => bouton.click());
      expect(liste.hasAttribute("hidden"), id).toBe(false);
      expect(document.activeElement).toBe(retour);
      await act(async () => retour.click());
      expect(liste.hasAttribute("hidden"), id).toBe(true);
      expect(document.activeElement).toBe(bouton);
      await act(async () => bouton.click());
      await echap();
      expect(liste.hasAttribute("hidden"), id).toBe(true);
      expect(document.activeElement).toBe(bouton);
    }
    // rien d'ouvert : Échap et les autres touches ne font rien
    await echap();
    await act(async () => { document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true })); });
    expect(liste.hasAttribute("hidden")).toBe(true);
  });

  it("garde un seul titre principal à la page et mène à la suite sans 3D", async () => {
    const { conteneur } = await monter(<Musee3D plan={PLAN} demarrer={() => new Promise<Musee>(() => {})} />);
    // le <h1> est celui de la page : chargement, vue liste, plan et carte postale sont des <h2>
    expect(conteneur.querySelectorAll("h1")).toHaveLength(0);
    expect([...conteneur.querySelectorAll("h2")].map((h) => h.textContent)).toEqual(["Plan du musée", "Ta carte postale", "Musée 2046", "Toute la visite", "Crédits des photos et des modèles 3D"]);
    expect(conteneur.querySelector("nav[aria-label='Salles'] a")?.getAttribute("href")).toBe("#sans-3d");
    expect(conteneur.querySelector("#hint")?.textContent).toContain("Tab portes (souris capturée)");
  });
});
