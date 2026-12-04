// @vitest-environment happy-dom
import { Activity, act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ARRETS_MS } from "../lib/jeux/machine-404/machine-404";

vi.mock("../lib/sons/sons", () => ({ jouer: vi.fn() }));

import { jouer } from "../lib/sons/sons";
import { Machine404 } from "./machine-404";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(jouer).mockClear();
  document.body.innerHTML = "";
});

describe("machine à sous de la 404", () => {
  it("tourne dès l'arrivée, s'arrête colonne par colonne, puis se relance", async () => {
    vi.useFakeTimers();
    const conteneur = document.createElement("div");
    document.body.append(conteneur);
    const racine = createRoot(conteneur);
    await act(async () => racine.render(<Machine404 police="police" />));
    const levier = conteneur.querySelector("button")!;

    expect(levier.textContent).toBe("Ça tourne…");
    expect(levier.getAttribute("aria-disabled")).toBe("true");
    await act(async () => levier.click()); // ignoré pendant que ça tourne

    await act(async () => vi.advanceTimersByTime(ARRETS_MS.at(-1)!));
    expect(jouer).toHaveBeenCalledTimes(ARRETS_MS.length);
    expect(levier.textContent).toBe("Tenter ma chance");
    expect(conteneur.textContent).toContain("4 · 0 · 4");

    await act(async () => levier.click());
    expect(levier.textContent).toBe("Ça tourne…");
    await act(async () => vi.advanceTimersByTime(ARRETS_MS.at(-1)!));
    expect(conteneur.textContent).toContain("Relances : 1");

    act(() => racine.unmount());
  });

  // Avec Cache Components, Next cache la page au lieu de la démonter quand on navigue, puis la réaffiche (Activity).
  it("page cachée puis réaffichée : ni relance comptée en trop, ni son rejoué ; un lancer interrompu se termine", async () => {
    vi.useFakeTimers();
    const conteneur = document.createElement("div");
    document.body.append(conteneur);
    const racine = createRoot(conteneur);
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Machine404 police="police" />
      </Activity>
    );
    const TOUT = ARRETS_MS.at(-1)!;
    await act(async () => racine.render(page("visible")));
    const levier = conteneur.querySelector("button")!;
    await act(async () => vi.advanceTimersByTime(TOUT));
    expect(jouer).toHaveBeenCalledTimes(3);

    // Lancer terminé, la page disparaît puis revient : rien ne se relance tout seul.
    await act(async () => racine.render(page("hidden")));
    await act(async () => racine.render(page("visible")));
    await act(async () => vi.advanceTimersByTime(TOUT));
    expect(jouer).toHaveBeenCalledTimes(3);
    expect(levier.textContent).toBe("Tenter ma chance");
    expect(conteneur.textContent).toContain("Résultat : 4 · 0 · 4.");
    expect(conteneur.textContent).not.toContain("Relances");

    // Relance interrompue après le premier arrêt : au retour, les deux colonnes restantes s'arrêtent, une seule relance comptée.
    await act(async () => levier.click());
    await act(async () => vi.advanceTimersByTime(ARRETS_MS[0]));
    expect(jouer).toHaveBeenCalledTimes(4);
    await act(async () => racine.render(page("hidden")));
    await act(async () => vi.advanceTimersByTime(TOUT));
    expect(jouer).toHaveBeenCalledTimes(4);
    await act(async () => racine.render(page("visible")));
    expect(levier.textContent).toBe("Ça tourne…");
    await act(async () => vi.advanceTimersByTime(TOUT));
    expect(jouer).toHaveBeenCalledTimes(6);
    expect(levier.textContent).toBe("Tenter ma chance");
    expect(conteneur.textContent).toContain("Relances : 1");
    act(() => racine.unmount());
  });
});
