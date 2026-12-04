import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// La requête, la session et la base sont remplacées : on teste ce que la page envoie à l'écran.
const session = vi.hoisted(() => ({ joueur: null as string | null, lignes: [] as { invention_id: string; quantite: number }[] }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../../../lib/supabase/serveur", () => ({
  joueurConnecte: async () => session.joueur,
  clientVisiteur: async () => ({ from: () => ({ select: async () => ({ data: session.lignes }) }) }),
}));
vi.mock("./course", () => ({ Course: () => null }));

import PageCourse, { metadata, Piste } from "./page";
import { Course } from "./course";

type PropsCourse = Parameters<typeof Course>[0];
type Fragment = ReactElement<{ children: ReactElement[] }>;

beforeEach(() => {
  session.joueur = null;
  session.lignes = [];
});

describe("page de la course", () => {
  it("a son titre d'onglet et un titre principal", () => {
    expect(metadata.title).toBe("Course d'inventions");
    const page = PageCourse() as ReactElement<{ children: ReactElement<{ children: string }>[] }>;
    expect(page.type).toBe("main");
  });

  it("envoie 4 coureurs avec des cotes qui font 100 %, sans les textes des inventions", async () => {
    session.joueur = "aaaaaaaa-0000-4000-8000-000000000001";
    const { props } = (await Piste()) as ReactElement<PropsCourse>;
    expect(props.coureurs).toHaveLength(4);
    expect(props.coureurs.reduce((s, c) => s + c.probabilite, 0)).toBeCloseTo(1);
    expect(Object.keys(props.coureurs[0]).sort()).toEqual(["annee", "grade", "id", "probabilite", "salle", "titre"]);
    expect(Object.values(props.titres).length).toBe(30);
  });

  it("propose les cartes du joueur, sans les Mythiques", async () => {
    session.joueur = "aaaaaaaa-0000-4000-8000-000000000001";
    session.lignes = [
      { invention_id: "claude", quantite: 1 },
      { invention_id: "dart", quantite: 2 },
    ];
    const { props } = (await Piste()) as ReactElement<PropsCourse>;
    expect(props.cartes).toEqual([{ id: "dart", titre: "DART dévie un astéroïde", grade: "Rare", quantite: 2 }]);
  });

  it("sans compte : l'écran sans cartes et une invitation à se connecter", async () => {
    const fragment = (await Piste()) as Fragment;
    const [ecran, invitation] = fragment.props.children as [ReactElement<PropsCourse>, ReactElement];
    expect(ecran.props.cartes).toEqual([]);
    expect(invitation.type).toBe("p");
  });
});
