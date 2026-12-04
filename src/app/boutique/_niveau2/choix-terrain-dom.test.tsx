// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { terrainsDe, VELO } from "../../../lib/boutique/niveau2";
import { ChoixTerrain } from "./choix-terrain";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let demonter: (() => void) | undefined;
afterEach(() => {
  demonter?.();
  document.body.innerHTML = "";
});

async function monter() {
  const conteneur = document.createElement("div");
  document.body.append(conteneur);
  const racine = createRoot(conteneur);
  await act(async () => racine.render(<ChoixTerrain terrains={terrainsDe(VELO)} />));
  demonter = () => act(() => racine.unmount());
  return conteneur;
}

const conseils = (c: HTMLElement) => c.querySelector("dl")?.textContent ?? "";

describe("ChoixTerrain (#99)", () => {
  it("change la pression, les pneus et les accessoires quand on passe du gravier à la boue", async () => {
    const c = await monter();
    expect(conseils(c)).toContain("3 bar");
    expect(conseils(c)).toContain("tubeless");

    const boue = c.querySelector<HTMLInputElement>('input[value="boue"]')!;
    await act(async () => boue.click());

    expect(boue.checked).toBe(true);
    expect(conseils(c)).toContain("2,5 bar");
    expect(conseils(c)).toContain("garde-boue");
    expect(conseils(c)).not.toContain("tubeless");
  });

  it("passe à la route : pression maximale du pneu", async () => {
    const c = await monter();
    await act(async () => c.querySelector<HTMLInputElement>('input[value="route"]')!.click());
    expect(conseils(c)).toContain("3,5 bar");
  });

  it("n'affiche rien sans terrain (produit sans mise en situation interactive)", async () => {
    const conteneur = document.createElement("div");
    document.body.append(conteneur);
    const racine = createRoot(conteneur);
    await act(async () => racine.render(<ChoixTerrain terrains={[]} />));
    expect(conteneur.innerHTML).toBe("");
    act(() => racine.unmount());
  });
});
