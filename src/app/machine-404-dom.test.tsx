// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ARRETS_MS } from "../lib/jeux/machine-404/machine-404";

vi.mock("../lib/sons/sons", () => ({ jouer: vi.fn() }));

import { jouer } from "../lib/sons/sons";
import { Machine404 } from "./machine-404";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  vi.useRealTimers();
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
    expect(levier.disabled).toBe(true);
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
});
