import type { ReactElement } from "react";
import { beforeEach, expect, it, vi } from "vitest";

// La session et la base sont remplacées : on teste ce que la page envoie à l'écran.
const session = vi.hoisted(() => ({ joueur: null as string | null, lignes: [] as { invention_id: string; quantite: number }[] | null }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../../../lib/supabase/serveur", () => ({
  joueurConnecte: async () => session.joueur,
  clientVisiteur: async () => ({ from: () => ({ select: async () => ({ data: session.lignes }) }) }),
}));
vi.mock("./roulette", () => ({ Roulette: () => null }));

import PageRoulette, { metadata, Table } from "./page";

type Props = { cartes: { id: string }[]; titres: Record<string, string>; connecte?: boolean };
beforeEach(() => {
  session.joueur = "aaaaaaaa-0000-4000-8000-000000000001";
  session.lignes = [];
});

it("a son titre d'onglet et ses règles", () => {
  expect(metadata.title).toBe("Roulette des inventions");
  expect((PageRoulette() as ReactElement).type).toBe("main");
});

it("sans compte, l'écran invite à se connecter", async () => {
  session.joueur = null;
  expect(((await Table()) as ReactElement<Props>).props).toMatchObject({ cartes: [], connecte: false });
});

it("envoie les cartes misables (sans Mythique) et les titres", async () => {
  session.lignes = [
    { invention_id: "dart", quantite: 1 },
    { invention_id: "claude", quantite: 2 },
  ];
  const { props } = (await Table()) as ReactElement<Props>;
  expect(props.cartes.map((c) => c.id)).toEqual(["dart"]);
  expect(props.titres.dart).toBeTruthy();
});

it("dit que la collection est indisponible si la base ne répond pas", async () => {
  session.lignes = null;
  expect(((await Table()) as ReactElement<{ role: string }>).props.role).toBe("alert");
});
