// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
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
    expect(salles).toEqual(["Atrium", "Jeu", "Défis", "Boutique", "Santé", "Espace", "Numérique", "Climat", "Vue liste"]);
    expect(conteneur.querySelector("#loader")?.textContent).toContain("Accrochage des tableaux");
    expect(conteneur.querySelector("canvas#scene")?.getAttribute("aria-label")).toContain("La vue liste donne accès aux mêmes œuvres sans 3D");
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
    expect(conteneur.querySelector("#open-list")?.textContent).toBe("Vue liste");
  });

  it("charge le vrai moteur quand aucun n'est fourni", async () => {
    demarrerModule.mockResolvedValue(fauxMusee());
    await monter(<Musee3D plan={PLAN} />);
    await laisserDemarrer();
    expect(demarrerModule).toHaveBeenCalledTimes(1);
  });
});
