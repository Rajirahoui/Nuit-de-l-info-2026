import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// La requête, la session et la base sont remplacées : on teste ce que la page envoie à l'écran.
const session = vi.hoisted(() => ({ joueur: null as string | null, lignes: [] as { invention_id: string; quantite: number }[] | null }));
// Le tirage des coureurs est fixé : aucun test ne dépend du vrai hasard.
vi.mock("../../../lib/jeux/hasard", () => ({ hasard: () => 0 }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../../../lib/supabase/serveur", () => ({
  joueurConnecte: async () => session.joueur,
  clientVisiteur: async () => ({ from: () => ({ select: async () => ({ data: session.lignes }) }) }),
}));
vi.mock("./course", () => ({ Course: () => null }));

import PageCourse, { metadata, Piste } from "./page";
import { Course } from "./course";

type PropsCourse = Parameters<typeof Course>[0];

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

  it("donne à l'écran une clé tirée des coureurs : une nouvelle course repart de zéro (résultat, mise)", async () => {
    for (const joueur of [null, "aaaaaaaa-0000-4000-8000-000000000001"]) {
      session.joueur = joueur;
      const ecran = (await Piste()) as ReactElement<PropsCourse>;
      expect(ecran.key).toBe(ecran.props.coureurs.map((c) => c.id).join("|"));
    }
  });

  it("collection illisible (panne de la base) : le dit, au lieu de faire croire que le joueur n'a pas de carte", async () => {
    session.joueur = "aaaaaaaa-0000-4000-8000-000000000001";
    session.lignes = null;
    const ecran = (await Piste()) as ReactElement<{ role: string; children: string }>;
    expect(ecran.type).toBe("p");
    expect(ecran.props).toEqual({ role: "alert", children: "Ta collection est indisponible pour le moment. Réessaie dans un instant." });
  });

  it("sans compte : l'écran sans cartes, qui invite lui-même à se connecter (un seul message, #96)", async () => {
    const ecran = (await Piste()) as ReactElement<PropsCourse>;
    expect(ecran.props.cartes).toEqual([]);
    expect(ecran.props.connecte).toBe(false);
  });
});
