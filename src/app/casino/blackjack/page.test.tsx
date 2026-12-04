import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

// La requête est remplacée : on teste ce que la page envoie à la table.
// Le mélange est fixé : aucun test ne dépend du vrai hasard.
const tirage = vi.hoisted(() => ({ valeur: 0.5 }));
vi.mock("../../../lib/jeux/hasard", () => ({ hasard: () => tirage.valeur }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("./table", () => ({ Table: () => null }));

import { chercher } from "../../../lib/donnees/inventions";
import { melanger } from "../../../lib/jeux/blackjack/blackjack";
import BlackjackPage, { metadata, Paquet } from "./page";
import type { Table } from "./table";

type PropsTable = Parameters<typeof Table>[0];


describe("page du blackjack", () => {
  it("a son titre d'onglet et un titre principal", () => {
    expect(metadata.title).toBe("Blackjack des dates");
    expect((BlackjackPage() as ReactElement).type).toBe("main");
  });

  it("envoie tout le musée à la table, avec seulement id, titre et année (GreenSkill #30)", async () => {
    tirage.valeur = 0.5;
    const { props } = (await Paquet()) as ReactElement<PropsTable>;
    expect(props.cartes).toHaveLength(30);
    for (const carte of props.cartes) expect(Object.keys(carte).sort()).toEqual(["annee", "id", "titre"]);
    expect(props.cartes.map((c) => c.id).sort()).toEqual(chercher({}).map((i) => i.id).sort());
  });

  it("mélange le paquet à chaque requête", async () => {
    tirage.valeur = 0;
    const { props } = (await Paquet()) as ReactElement<PropsTable>;
    const attendu = melanger(chercher({}), () => 0).map((i) => i.id);
    expect(props.cartes.map((c) => c.id)).toEqual(attendu);
    expect(attendu).not.toEqual(chercher({}).map((i) => i.id));
  });
});
