// @vitest-environment happy-dom
import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { afficher } from "../test/ecran";

const faux = vi.hoisted(() => ({ lancerBille: vi.fn(), jouer: vi.fn(), rafraichir: vi.fn() }));
vi.mock("../../../lib/jeux/roulette/actions", () => ({ lancerBille: (...a: unknown[]) => faux.lancerBille(...a) }));
vi.mock("../../../lib/sons/sons", () => ({ jouer: faux.jouer }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: faux.rafraichir }) }));

import { angleCase } from "../../../components/musee3d/zones/cylindre.js";
import { Roulette, rotationVers } from "./roulette";

const cartes = [
  { id: "dart", titre: "DART", grade: "Rare" as const, quantite: 1 },
  { id: "velo", titre: "Vélo", grade: "Commune" as const, quantite: 2 },
];
const titres = { dart: "DART", velo: "Vélo", alpha: "AlphaFold", gps: "GPS" };
const base = { ok: true, tombee: 3, couleur: "rouge", cartesGagnees: [] as string[], cartePerdue: null as string | null };

beforeEach(() => Object.values(faux).forEach((f) => f.mockReset()));

const lancer = async () => {
  const ecran = await afficher(<Roulette cartes={cartes} titres={titres} />);
  return { ecran, lancer: () => ecran.appuyer("Lancer la bille") };
};
const choisir = (ecran: Awaited<ReturnType<typeof afficher>>, valeur: string) =>
  act(async () => (ecran.conteneur.querySelector(`input[value="${valeur}"]`) as HTMLInputElement).click());

describe("écran de la roulette", () => {
  it("couleur gagnée : la carte monte d'un grade, le jeton sonne, la collection se relit", async () => {
    faux.lancerBille.mockResolvedValue({ ...base, gagne: true, cartesGagnees: ["alpha"], cartePerdue: "dart" });
    const { ecran, lancer: go } = await lancer();
    await go();
    expect(faux.lancerBille).toHaveBeenCalledWith({ carte: "dart", couleur: "rouge" });
    expect(ecran.texte()).toContain("La bille tombe sur le 3 rouge. Gagné : ta carte « DART » monte d'un grade et devient « AlphaFold ».");
    // Le jeton attend l'arrêt du cylindre (fin de sa transition), pas le retour de l'action
    const cylindre = ecran.conteneur.querySelector("canvas")!;
    expect(faux.jouer).not.toHaveBeenCalled();
    expect(cylindre.getAttribute("aria-label")).toBe("Le cylindre de la roulette, 0 à 36");
    await act(async () => void cylindre.dispatchEvent(new Event("transitionend", { bubbles: true })));
    expect(faux.jouer).toHaveBeenCalledWith("jeton");
    expect(cylindre.getAttribute("aria-label")).toBe("Le cylindre s'arrête sur le 3 rouge");
    expect(faux.rafraichir).toHaveBeenCalled();
  });

  it("numéro gagné : on garde sa carte et on nomme les 5 cartes gagnées", async () => {
    faux.lancerBille.mockResolvedValue({ ...base, gagne: true, cartesGagnees: ["alpha", "gps", "alpha", "gps", "alpha"] });
    const { ecran, lancer: go } = await lancer();
    await choisir(ecran, "numero");
    await go();
    expect(faux.lancerBille).toHaveBeenCalledWith({ carte: "dart", numero: 17 });
    expect(ecran.texte()).toContain("Gagné : tu gardes ta carte et tu gagnes « AlphaFold », « GPS »");
  });

  it("montre la carte misée en TCG, puis les cartes gagnées, chacune une fois", async () => {
    const tcg = Object.fromEntries(["dart", "velo", "alpha", "gps"].map((id) => [id, <i key={id}>{`tcg-${id}`}</i>]));
    faux.lancerBille.mockResolvedValue({ ...base, gagne: true, cartesGagnees: ["alpha", "gps", "alpha"] });
    const ecran = await afficher(<Roulette cartes={cartes} titres={titres} cartesTcg={tcg} />);
    const vues = (libelle: string) => [...(ecran.conteneur.querySelector(`[aria-label="${libelle}"]`)?.querySelectorAll("i") ?? [])].map((i) => i.textContent);
    expect(vues("Ta carte misée")).toEqual(["tcg-dart"]);
    await act(async () => {
      const select = ecran.conteneur.querySelector("select")!;
      select.value = "velo";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(vues("Ta carte misée")).toEqual(["tcg-velo"]);
    await ecran.appuyer("Lancer la bille");
    expect(vues("Tes cartes gagnées")).toEqual(["tcg-alpha", "tcg-gps"]);
  });

  it("perdu sur le noir : la carte reste sur la table, sans son", async () => {
    faux.lancerBille.mockResolvedValue({ ...base, tombee: 0, couleur: "vert", gagne: false, cartePerdue: "dart" });
    const { ecran, lancer: go } = await lancer();
    await choisir(ecran, "noir");
    await go();
    expect(faux.lancerBille).toHaveBeenCalledWith({ carte: "dart", couleur: "noir" });
    expect(ecran.texte()).toContain("La bille tombe sur le 0 vert. Perdu : ta carte « DART » reste sur la table.");
    await act(async () => void ecran.conteneur.querySelector("canvas")!.dispatchEvent(new Event("transitionend", { bubbles: true })));
    expect(faux.jouer).not.toHaveBeenCalled();
  });

  it("mouvement réduit : pas de rotation à attendre, le jeton sonne tout de suite", async () => {
    vi.stubGlobal("matchMedia", (requete: string) => ({ matches: requete.includes("reduce") }));
    faux.lancerBille.mockResolvedValue({ ...base, gagne: true, cartesGagnees: ["alpha"], cartePerdue: "dart" });
    const { lancer: go } = await lancer();
    await go();
    expect(faux.jouer).toHaveBeenCalledWith("jeton");
    vi.unstubAllGlobals();
  });

  it("dit pourquoi la mise est refusée (double mise) ou si l'action tombe en panne", async () => {
    faux.lancerBille.mockResolvedValue({ ok: false, code: "carte_absente" });
    const { ecran, lancer: go } = await lancer();
    await go();
    expect(ecran.conteneur.querySelector('[role="alert"]')?.textContent).toBe("Tu n'as plus cette carte : choisis-en une autre.");
    faux.lancerBille.mockRejectedValue(new Error("masqué en production"));
    await go();
    expect(ecran.conteneur.querySelector('[role="alert"]')?.textContent).toMatch(/Réessaie/);
  });

  it("sans carte, invite à se connecter ou à tirer sa carte gratuite", async () => {
    expect((await afficher(<Roulette cartes={[]} titres={titres} connecte={false} />)).conteneur.querySelector("a")?.getAttribute("href")).toBe("/compte?suite=/casino/roulette");
    expect((await afficher(<Roulette cartes={[]} titres={titres} />)).conteneur.querySelector("a")?.getAttribute("href")).toBe("/casino/collection");
  });
});

describe("rotationVers", () => {
  it("amène la case tirée sous le repère du haut, en tournant toujours dans le même sens", () => {
    for (const n of [0, 3, 36]) {
      const r = rotationVers(n, 100);
      expect(r).toBeGreaterThan(100 + 4 * 360 - 1);
      const sousLeRepere = (((angleCase(n) * 180) / Math.PI + r) % 360 + 360) % 360;
      expect(sousLeRepere).toBeCloseTo(270);
    }
  });
});
