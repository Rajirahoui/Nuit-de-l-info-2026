// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

// Le réglage est le vrai (localStorage du navigateur simulé) ; seul le son lui-même est remplacé.
vi.mock("../../lib/sons/sons", async (original) => ({ ...(await original<typeof import("../../lib/sons/sons")>()), jouer: vi.fn() }));

import { jouer } from "../../lib/sons/sons";
import { BoutonSon } from "./bouton-son";
import { afficher } from "./test/ecran";

beforeEach(() => {
  localStorage.clear();
  vi.mocked(jouer).mockClear();
});

describe("bouton « Son » du casino", () => {
  it("est coupé par défaut ; un appui l'active, le mémorise et fait tinter un jeton ; un autre le coupe, en silence", async () => {
    const ecran = await afficher(<BoutonSon />);
    const bouton = ecran.conteneur.querySelector("button")!;
    expect(bouton.textContent).toBe("🔇 Son");
    expect(bouton.getAttribute("aria-pressed")).toBe("false");

    await ecran.appuyer("🔇 Son");
    expect(bouton.getAttribute("aria-pressed")).toBe("true");
    expect(bouton.textContent).toBe("🔊 Son");
    expect(localStorage.getItem("casino-son")).toBe("oui");
    expect(jouer).toHaveBeenCalledExactlyOnceWith("jeton");

    await ecran.appuyer("🔊 Son");
    expect(bouton.getAttribute("aria-pressed")).toBe("false");
    expect(localStorage.getItem("casino-son")).toBe("non");
    expect(jouer).toHaveBeenCalledTimes(1);
  });

  it("retrouve le réglage du joueur à l'arrivée sur la page", async () => {
    localStorage.setItem("casino-son", "oui");
    const ecran = await afficher(<BoutonSon />);
    expect(ecran.conteneur.querySelector("button")?.getAttribute("aria-pressed")).toBe("true");
  });

  it("le nom du bouton reste « Son » pour les lecteurs d'écran : l'icône est décorative, l'état est dans aria-pressed", async () => {
    const ecran = await afficher(<BoutonSon />);
    const icone = ecran.conteneur.querySelector("button span")!;
    expect(icone.getAttribute("aria-hidden")).toBe("true");
    expect(ecran.conteneur.querySelector("button")?.textContent?.replace(icone.textContent ?? "", "")).toBe("Son");
  });
});
