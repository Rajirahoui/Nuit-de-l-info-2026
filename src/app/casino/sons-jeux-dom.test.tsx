// @vitest-environment happy-dom
// #35 : le jackpot, le blackjack et le bluff jouent les sons du casino (coupés tant que le joueur ne les active pas).
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const faux = vi.hoisted(() => ({ jouer: vi.fn(), repondre: vi.fn() }));
vi.mock("../../lib/sons/sons", () => ({ jouer: faux.jouer }));
vi.mock("../../lib/jeux/bluff/actions", () => ({
  repondre: (...a: unknown[]) => faux.repondre(...a),
  expliquer: async () => null,
  nouvelleManche: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

import { chercher, listerSalles } from "../../lib/donnees/inventions";
import { carteDeBlackjack } from "../../lib/jeux/blackjack/blackjack";
import { carteDeJackpot, jackpot, tirerRouleaux } from "../../lib/jeux/jackpot/jackpot";
import { Table } from "./blackjack/table";
import { Jeu } from "./bluff/jeu";
import { Machine } from "./jackpot/machine";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => faux.jouer.mockReset());
afterEach(() => void vi.restoreAllMocks());

/** Affiche un jeu seul sur la page. */
const monter = (jeu: ReactNode) => {
  document.body.replaceChildren(document.createElement("div"));
  return act(async () => createRoot(document.body.firstElementChild!).render(jeu));
};
const bouton = (texte: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === texte);
const cliquer = (texte: string) => act(async () => bouton(texte)?.click());

it("le blackjack fait le son d'une carte à chaque pioche", async () => {
  await monter(<Table cartes={chercher({}).slice(0, 5).map(carteDeBlackjack)} />);
  await cliquer("Piocher");
  expect(faux.jouer).toHaveBeenCalledWith("carte");
});

it("le jackpot fait tinter les jetons quand il gagne, et reste muet sinon", async () => {
  const musee = chercher({}).map(carteDeJackpot);
  const tirages = Array.from({ length: 100 }, (_, i) => i / 100);
  const gagnant = tirages.find((h) => jackpot(musee, tirerRouleaux(() => h)).gagnant)!;
  const perdant = tirages.find((h) => !jackpot(musee, tirerRouleaux(() => h)).gagnant)!;
  const hasard = vi.spyOn(Math, "random");
  await monter(<Machine musee={musee} salles={listerSalles()} />);

  hasard.mockReturnValue(perdant);
  await cliquer("Tirer les rouleaux");
  expect(faux.jouer).not.toHaveBeenCalled();

  hasard.mockReturnValue(gagnant);
  await cliquer("Tirer les rouleaux");
  expect(faux.jouer).toHaveBeenCalledWith("jeton");
});

it("le bluff fait tinter les jetons sur une bonne réponse, pas sur une mauvaise", async () => {
  const carte = { titre: "Les ciseaux génétiques CRISPR-Cas9", annee: 2012, salle: "sante" as const, texte: "" };
  const jeu = <Jeu premiereCarte={carte} salles={{}} titres={{}} cartes={null} />;

  faux.repondre.mockResolvedValue({ gagne: false, etaitVraie: true, carteGagnee: null, cartePerdue: null });
  await monter(jeu);
  await cliquer("Bluff");
  expect(faux.jouer).not.toHaveBeenCalled();

  faux.repondre.mockResolvedValue({ gagne: true, etaitVraie: true, carteGagnee: null, cartePerdue: null });
  await monter(jeu);
  await cliquer("Vrai");
  expect(faux.jouer).toHaveBeenCalledWith("jeton");
});
