// @vitest-environment happy-dom
// #94 : depuis chaque jeu, un clic ouvre la fiche de l'invention jouée.
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";

const repondre = vi.fn();
vi.mock("../../lib/jeux/bluff/actions", () => ({
  repondre: (...a: unknown[]) => repondre(...a),
  nouvelleManche: vi.fn(),
}));
vi.mock("./bluff/demander-explication", () => ({ demanderExplication: async () => null }));
// Le hasard des rouleaux est fixé par le test : jamais de vrai hasard.
const tirage = vi.hoisted(() => ({ valeur: 0 }));
vi.mock("../../lib/jeux/hasard", () => ({ hasard: () => tirage.valeur }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

import { chercher, listerSalles } from "../../lib/donnees/inventions";
import { carteDeBlackjack } from "../../lib/jeux/blackjack/blackjack";
import { carteDeJackpot, jackpot, tirerRouleaux } from "../../lib/jeux/jackpot/jackpot";
import { Table } from "./blackjack/table";
import { Jeu } from "./bluff/jeu";
import { Machine } from "./jackpot/machine";
import { laisserTourner } from "./test/ecran";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

async function monter(jeu: ReactNode) {
  const conteneur = document.createElement("div");
  document.body.append(conteneur);
  await act(async () => createRoot(conteneur).render(jeu));
}
const cliquer = (texte: string) =>
  act(async () => [...document.querySelectorAll("button")].find((b) => b.textContent === texte)!.click());
const fiches = () => [...document.querySelectorAll('a[href^="/inventions/"]')].map((a) => a.getAttribute("href"));

it("le blackjack mène à la fiche de chaque carte posée", async () => {
  const cartes = chercher({}).slice(0, 3).map(carteDeBlackjack);
  await monter(<Table cartes={cartes} />);
  expect(fiches()).toEqual([`/inventions/${cartes[0].id}`]);
});

it("le jackpot mène aux fiches de la visite gagnée", async () => {
  vi.useFakeTimers();
  const musee = chercher({}).map(carteDeJackpot);
  const chance = Array.from({ length: 100 }, (_, i) => i / 100).find((h) => jackpot(musee, tirerRouleaux(() => h)).gagnant)!;
  tirage.valeur = chance;
  await monter(<Machine musee={musee} salles={listerSalles()} />);
  await cliquer("Tirer les rouleaux");
  await laisserTourner();
  expect(fiches()).toEqual(jackpot(musee, tirerRouleaux(() => chance)).visite.map((i) => `/inventions/${i.id}`));
  expect(fiches()).not.toHaveLength(0);
});

it("le bluff ne montre la fiche qu'après la réponse, et seulement si l'invention existe", async () => {
  const carte = { titre: "Les ciseaux génétiques CRISPR-Cas9", annee: 2012, salle: "sante" as const, texte: "" };
  const resultat = { ok: true, gagne: true, carteGagnee: null, cartePerdue: null, celebration: null, cartes: null };
  const jeu = <Jeu premiereManche={{ jeton: "manche-1", carte }} salles={{}} titres={{ "crispr-cas9": carte.titre }} cartes={null} />;

  repondre.mockResolvedValue({ ...resultat, etaitVraie: true });
  await monter(jeu);
  expect(fiches()).toEqual([]);
  await cliquer("Vrai");
  expect(fiches()).toEqual(["/inventions/crispr-cas9"]);

  document.body.innerHTML = "";
  repondre.mockResolvedValue({ ...resultat, etaitVraie: false });
  await monter(jeu);
  await cliquer("Bluff");
  expect(document.body.textContent).toContain("n’existe pas");
  expect(fiches()).toEqual([]);
});
