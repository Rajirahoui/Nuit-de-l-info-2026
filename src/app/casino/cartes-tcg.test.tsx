import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { chercher } from "../../lib/donnees/inventions";
import { ApercuCartes } from "./apercu-cartes";
import { cartesTcg } from "./cartes-tcg";

it("dessine chaque carte du musée au design TCG, prête pour l'écran du jeu", () => {
  const cartes = cartesTcg();
  expect(Object.keys(cartes)).toEqual(chercher({}).map((i) => i.id));
  expect(renderToStaticMarkup(<>{cartes["dart"]}</>)).toMatch(/^<a class="tcg tcg-/);
});

it("l'aperçu ne montre rien sans carte connue", () => {
  expect(renderToStaticMarkup(<ApercuCartes ids={["inconnue", ""]} cartes={{}} libelle="Ta carte misée" />)).toBe("");
});
