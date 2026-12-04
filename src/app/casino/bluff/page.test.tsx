import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// La requête, la session, la base et la manche sont remplacées : on teste ce que la page envoie à l'écran (#95).
const etat = vi.hoisted(() => ({ joueur: null as string | null, lignes: [] as { invention_id: string; quantite: number }[] }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../../../lib/supabase/serveur", () => ({
  joueurConnecte: async () => etat.joueur,
  clientVisiteur: async () => ({ from: () => ({ select: async () => ({ data: etat.lignes }) }) }),
}));
vi.mock("../../../lib/jeux/bluff/actions", () => ({
  nouvelleManche: async () => ({ titre: "Le parapluie à pluie inversée", annee: 2031, salle: "climat", texte: "Il pleut dedans." }),
}));
vi.mock("./jeu", () => ({ Jeu: () => null }));

import BluffPage, { metadata, PremiereCarte } from "./page";
import type { Jeu } from "./jeu";

type PropsJeu = Parameters<typeof Jeu>[0];

beforeEach(() => {
  etat.joueur = null;
  etat.lignes = [];
});

describe("page du bluff", () => {
  it("a son titre d'onglet et un titre principal", () => {
    expect(metadata.title).toBe("Bluff : vrai ou faux futur");
    expect((BluffPage() as ReactElement).type).toBe("main");
  });

  it("sans compte : pas de cartes à miser, mais la manche, les salles et les titres", async () => {
    const { props } = (await PremiereCarte()) as ReactElement<PropsJeu>;
    expect(props.cartes).toBeNull();
    expect(props.premiereCarte.titre).toBe("Le parapluie à pluie inversée");
    expect(props.salles.climat).toBeDefined();
    expect(Object.keys(props.titres)).toHaveLength(30);
  });

  it("connecté : propose les cartes de sa collection, sans les Mythiques", async () => {
    etat.joueur = "aaaaaaaa-0000-4000-8000-000000000004";
    etat.lignes = [
      { invention_id: "claude", quantite: 1 },
      { invention_id: "dart", quantite: 2 },
    ];
    const { props } = (await PremiereCarte()) as ReactElement<PropsJeu>;
    expect(props.cartes).toEqual([{ id: "dart", titre: "DART dévie un astéroïde", grade: "Rare", quantite: 2 }]);
  });
});
