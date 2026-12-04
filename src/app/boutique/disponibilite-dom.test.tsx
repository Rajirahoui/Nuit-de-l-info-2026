// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vitest";
import { lotsDe, taillesEnVente } from "../../lib/boutique/disponibilite";
import { CHAUSSETTES, trouverProduit, VELO } from "../../lib/boutique/produits";
import { ChoixLot, ChoixTaille } from "./[id]/disponibilite";
import { FicheSimple } from "./[id]/fiche-simple";
import { FicheTechnique } from "./[id]/fiche-technique";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const velo = trouverProduit(VELO)!;
const chaussettes = trouverProduit(CHAUSSETTES)!;

afterEach(() => {
  document.body.innerHTML = "";
});

async function monter(ui: ReactNode) {
  const page = document.createElement("div");
  document.body.append(page);
  await act(async () => createRoot(page).render(ui));
  return page;
}
const choisir = (select: HTMLSelectElement, valeur: string) =>
  act(async () => {
    select.value = valeur;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
const annonce = (page: Element) => page.querySelector('[role="status"]')!.textContent;

it("annonce le stock et le délai de la taille choisie", async () => {
  const page = await monter(<ChoixTaille tailles={taillesEnVente(velo.models[0])} />);
  expect(annonce(page)).toContain("2 magasins");
  await choisir(page.querySelector("select")!, "L");
  expect(annonce(page)).toBe("En stock dans 18 magasins, livraison sous 11 jours.");
});

it("laisse choisir un lot, grise le lot épuisé et change la photo", async () => {
  const page = await monter(<ChoixLot lots={lotsDe(chaussettes)} />);
  const radios = [...page.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  expect(radios.map((r) => r.disabled)).toEqual([true, false, false, false]);
  expect(radios.map((r) => r.checked)).toEqual([false, true, false, false]);
  expect(page.textContent).toContain("Épuisé");

  const photo = () => page.querySelector("img")!.getAttribute("src");
  const avant = photo();
  await choisir(page.querySelector("select")!, "43/46");
  await act(async () => radios[2].click());
  expect(photo()).not.toBe(avant);
  expect(annonce(page)).toBe("En stock dans 266 magasins, livraison sous 48 h.");
});

it("marque les pastilles de couleur comme décor : la lecture épurée les retire, le nom de la couleur reste écrit", async () => {
  const page = await monter(<ChoixLot lots={lotsDe(chaussettes)} />);
  const pastilles = page.querySelectorAll("[data-decoratif]");
  expect(pastilles).toHaveLength(4);
  for (const p of pastilles) expect(p.getAttribute("aria-hidden")).toBe("true");
  expect(page.textContent).toContain("Lot de 3, blanc ultra");
});

it("n'affiche ni liste ni annonce de stock pour un modèle sans aucune taille", async () => {
  const page = await monter(<ChoixTaille tailles={[]} />);
  expect(page.innerHTML).toBe("");
});

it("garde la fiche debout quand le seul lot n'a aucune taille : épuisé, sans choix de taille", async () => {
  const sansTaille = { ...chaussettes, models: [{ ...chaussettes.models[2], skus: [] }] };
  const page = await monter(<ChoixLot lots={lotsDe(sansTaille)} />);
  expect(page.textContent).toContain("Épuisé");
  expect(page.querySelector("select")).toBeNull();
  expect(page.querySelector('input[type="radio"]')!.hasAttribute("disabled")).toBe(true);
});

it("montre une photo et le stock sur les deux fiches", async () => {
  for (const fiche of [<FicheTechnique key="v" produit={velo} />, <FicheSimple key="c" produit={chaussettes} />]) {
    const page = await monter(fiche);
    expect(page.querySelector("img")!.getAttribute("alt")).not.toBe("");
    expect(annonce(page)).toMatch(/En stock/);
  }
});
