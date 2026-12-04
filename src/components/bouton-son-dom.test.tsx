// @vitest-environment happy-dom
// #35 : le bouton de l'en-tête active ou coupe les sons du casino, et le choix reste d'une page à l'autre.
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vitest";
import { sonActive } from "../lib/sons/sons";
import { BoutonSon } from "./bouton-son";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
});

async function monter() {
  const conteneur = document.createElement("div");
  document.body.append(conteneur);
  await act(async () => createRoot(conteneur).render(<BoutonSon />));
  return conteneur.querySelector("button")!;
}

it("est coupé par défaut, s'active puis se coupe au clic", async () => {
  const bouton = await monter();
  expect(bouton.getAttribute("aria-pressed")).toBe("false");
  expect(bouton.textContent).toBe("Son coupé");

  await act(async () => bouton.click());
  expect(bouton.getAttribute("aria-pressed")).toBe("true");
  expect(bouton.textContent).toBe("Son activé");
  expect(sonActive(localStorage)).toBe(true);

  await act(async () => bouton.click());
  expect(bouton.textContent).toBe("Son coupé");
  expect(sonActive(localStorage)).toBe(false);
});

it("retrouve le choix enregistré", async () => {
  localStorage.setItem("casino-son", "oui");
  expect((await monter()).textContent).toBe("Son activé");
});
