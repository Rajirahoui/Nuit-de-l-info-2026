import { beforeEach, expect, it, vi } from "vitest";

const faux = vi.hoisted(() => ({ joueur: null as string | null, tourner: vi.fn() }));
vi.mock("../../supabase/serveur", () => ({ joueurConnecte: async () => faux.joueur, clientServeur: () => ({}) }));
vi.mock("./tourner", () => ({ tourner: faux.tourner }));

import { lancerBille } from "./actions";

const pari = { carte: "dart", couleur: "rouge" } as const;
beforeEach(() => faux.tourner.mockReset());

it("renvoie non_connecte à un visiteur, sans lancer la bille", async () => {
  faux.joueur = null;
  expect(await lancerBille(pari)).toEqual({ ok: false, code: "non_connecte" });
  expect(faux.tourner).not.toHaveBeenCalled();
});

it("tire la case (0 à 36) sur le serveur et renvoie le résultat", async () => {
  faux.joueur = "joueur";
  faux.tourner.mockResolvedValue({ tombee: 3, gagne: true });
  expect(await lancerBille(pari)).toEqual({ ok: true, tombee: 3, gagne: true });
  const [, profil, recu, tombee] = faux.tourner.mock.calls[0];
  expect([profil, recu]).toEqual(["joueur", pari]);
  expect(tombee).toBeGreaterThanOrEqual(0);
  expect(tombee).toBeLessThan(37);
});
// Le refus carte_absente (double mise) est testé sur la vraie base dans tourner.test.ts, et sa conversion dans refus.
