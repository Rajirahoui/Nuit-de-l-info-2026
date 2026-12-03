// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

// Le tirage lui-même est une action serveur (Supabase) : ici on teste le bouton et le son.
const faux = vi.hoisted(() => ({ message: "", jouer: vi.fn() }));
vi.mock("./actions", () => ({ tirer: async () => faux.message }));
vi.mock("../../../lib/sons/sons", () => ({ jouer: faux.jouer }));

import { Tirage } from "./tirage";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

async function monter(secondes: number) {
  const conteneur = document.createElement("div");
  document.body.append(conteneur);
  const racine = createRoot(conteneur);
  await act(async () => racine.render(<Tirage secondes={secondes} dernierTirage="2026-12-03T22:00:00Z" />));
  return { bouton: conteneur.querySelector("button")!, form: conteneur.querySelector("form")!, racine };
}

describe("bouton de la carte gratuite", () => {
  it("compte à rebours jusqu'au prochain tirage, puis se débloque", async () => {
    vi.useFakeTimers();
    const { bouton, racine } = await monter(3);
    expect(bouton.disabled).toBe(true);
    expect(bouton.textContent).toBe("Prochaine carte dans 0:03");

    await act(async () => vi.advanceTimersByTime(1000));
    expect(bouton.textContent).toBe("Prochaine carte dans 0:02");

    await act(async () => vi.advanceTimersByTime(2000));
    expect(bouton.disabled).toBe(false);
    expect(bouton.textContent).toBe("Tirer ma carte gratuite");
    act(() => racine.unmount());
  });

  it("est tout de suite disponible quand l'attente est finie", async () => {
    const { bouton } = await monter(0);
    expect(bouton.disabled).toBe(false);
  });

  it("joue le son de carte quand une carte est gagnée, pas sur une erreur (easter egg #35)", async () => {
    faux.jouer.mockReset();
    faux.message = "Ta prochaine carte n’est pas encore prête.";
    const { bouton, form } = await monter(0);
    await act(async () => bouton.click());
    expect(faux.jouer).not.toHaveBeenCalled();

    faux.message = "Nouvelle carte : Le vélo en libre-service (Commune).";
    await act(async () => bouton.click());
    expect(form.textContent).toContain("Nouvelle carte");
    expect(faux.jouer).toHaveBeenCalledWith("carte");
  });
});
