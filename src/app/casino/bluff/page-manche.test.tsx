import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

// La page et les actions sont les vraies : la carte que la page distribue au premier affichage doit être jouable.
// Seuls la requête, la session et le hasard du serveur sont remplacés (tirage 0 : une vraie invention).
vi.mock("node:crypto", async (original) => ({ ...(await original<typeof import("node:crypto")>()), randomInt: () => 0 }));
vi.mock("next/server", () => ({ connection: async () => {}, after: () => {} }));
vi.mock("../../../lib/supabase/serveur", () => ({ joueurConnecte: async () => null }));
vi.mock("./jeu", () => ({ Jeu: () => null }));

import { repondre } from "../../../lib/jeux/bluff/actions";
import type { Jeu } from "./jeu";
import { PremiereCarte } from "./page";

type PropsJeu = Parameters<typeof Jeu>[0];
const manchedeLaPage = async () => ((await PremiereCarte()) as ReactElement<PropsJeu>).props.premiereManche;

describe("première carte du bluff, distribuée par la page", () => {
  it("l'action juge la manche que la page a distribuée", async () => {
    const { jeton, carte } = await manchedeLaPage();
    expect(carte.titre).not.toBe("");
    expect(await repondre(jeton, "vrai")).toMatchObject({ ok: true, etaitVraie: true, gagne: true });
  });

  it("page rafraîchie en cours de manche : la nouvelle carte se joue, l'ancienne aussi tant qu'elle n'a pas de réponse", async () => {
    const avant = await manchedeLaPage();
    const apres = await manchedeLaPage();
    expect(apres.jeton).not.toBe(avant.jeton);
    expect(await repondre(apres.jeton, "bluff")).toMatchObject({ ok: true, gagne: false });
    expect(await repondre(avant.jeton, "vrai")).toMatchObject({ ok: true, gagne: true });
    expect(await repondre(avant.jeton, "vrai")).toEqual({ ok: false, code: "manche_terminee" });
  });
});
