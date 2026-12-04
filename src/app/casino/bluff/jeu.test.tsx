// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Les actions serveur (Supabase, Claude) sont simulées : on teste l'écran du bluff (#95).
const serveur = vi.hoisted(() => ({ repondre: vi.fn(), expliquer: vi.fn(), nouvelleManche: vi.fn(), rafraichir: vi.fn() }));
vi.mock("../../../lib/jeux/bluff/actions", () => ({
  repondre: (...a: unknown[]) => serveur.repondre(...a),
  expliquer: (...a: unknown[]) => serveur.expliquer(...a),
  nouvelleManche: (...a: unknown[]) => serveur.nouvelleManche(...a),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: serveur.rafraichir }) }));

import { Jeu } from "./jeu";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const carteVraie = { titre: "Les ciseaux génétiques CRISPR-Cas9", annee: 2012, salle: "sante" as const, texte: "Couper l'ADN." };
const carteSuivante = { titre: "Le parapluie à pluie inversée", annee: 2031, salle: "climat" as const, texte: "Il pleut dedans." };
const salles = { sante: "Santé", climat: "Climat" };
const titres = { "crispr-cas9": "Les ciseaux génétiques CRISPR-Cas9", dart: "DART dévie un astéroïde" };
const collection = [{ id: "crispr-cas9", titre: "Les ciseaux génétiques CRISPR-Cas9", grade: "Légendaire" as const, quantite: 1 }];

let ecran: HTMLDivElement;

beforeEach(() => {
  for (const f of Object.values(serveur)) f.mockReset();
  serveur.expliquer.mockResolvedValue({ texte: "Le croupier sourit : c'était crédible.", source: "ia" });
});
afterEach(() => {
  document.body.innerHTML = "";
});

async function afficher(cartes: typeof collection | null) {
  ecran = document.createElement("div");
  document.body.append(ecran);
  await act(async () => createRoot(ecran).render(<Jeu premiereCarte={carteVraie} salles={salles} titres={titres} cartes={cartes} />));
}

const appuyer = async (libelle: string) =>
  act(async () => [...ecran.querySelectorAll("button")].find((b) => b.textContent === libelle)!.click());

describe("écran du bluff", () => {
  it("montre la carte à juger avec sa salle", async () => {
    await afficher(null);
    expect(ecran.querySelector("h2")?.textContent).toBe(carteVraie.titre);
    expect(ecran.textContent).toContain("2012 · Santé");
  });

  it("sans compte : on joue pour le score, puis le croupier explique", async () => {
    serveur.repondre.mockResolvedValue({ etaitVraie: true, gagne: true, carteGagnee: null, cartePerdue: null });
    await afficher(null);
    expect(ecran.querySelector('a[href="/compte"]')).not.toBeNull();

    await appuyer("Vrai");
    expect(serveur.repondre).toHaveBeenCalledWith(carteVraie.titre, "vrai", undefined);
    expect(ecran.textContent).toContain("Cette invention est bien au musée. Bien vu !");
    expect(ecran.textContent).toContain("Le croupier sourit");
    expect(ecran.textContent).toContain("Score : 1 / 1");
    expect(serveur.rafraichir).not.toHaveBeenCalled();
  });

  it("collection vide : invitation à tirer la carte gratuite", async () => {
    await afficher([]);
    expect(ecran.querySelector('a[href="/casino/collection"]')).not.toBeNull();
    expect(ecran.querySelector("select")).toBeNull();
  });

  it("mise perdue : la carte reste sur la table et la collection se rafraîchit", async () => {
    serveur.repondre.mockResolvedValue({ etaitVraie: true, gagne: false, carteGagnee: null, cartePerdue: "crispr-cas9" });
    await afficher(collection);
    expect(ecran.querySelector("select")?.textContent).toContain("(Légendaire, ×1)");

    await appuyer("Bluff");
    expect(serveur.repondre).toHaveBeenCalledWith(carteVraie.titre, "bluff", "crispr-cas9");
    expect(ecran.textContent).toContain("Perdu : ta carte « Les ciseaux génétiques CRISPR-Cas9 » reste sur la table.");
    expect(serveur.rafraichir).toHaveBeenCalled();
  });

  it("mise gagnée : la carte gagnée est nommée", async () => {
    serveur.repondre.mockResolvedValue({ etaitVraie: false, gagne: true, carteGagnee: "dart", cartePerdue: null });
    await afficher(collection);
    await appuyer("Bluff");
    expect(ecran.textContent).toContain("Bluff ! Cette invention n’existe pas. Gagné : tu gardes ta carte et tu gagnes « DART dévie un astéroïde ».");
  });

  it("carte déjà perdue ailleurs : message clair, pas de plantage", async () => {
    serveur.repondre.mockRejectedValue(new Error("carte_absente"));
    await afficher(collection);
    await appuyer("Vrai");
    expect(ecran.querySelector('[role="alert"]')?.textContent).toBe("Tu n’as plus cette carte : choisis-en une autre.");
  });

  it("carte suivante : une nouvelle manche remplace le résultat", async () => {
    serveur.repondre.mockResolvedValue({ etaitVraie: true, gagne: true, carteGagnee: null, cartePerdue: null });
    serveur.nouvelleManche.mockResolvedValue(carteSuivante);
    await afficher(null);
    await appuyer("Vrai");
    await appuyer("Carte suivante");
    expect(ecran.querySelector("h2")?.textContent).toBe(carteSuivante.titre);
    expect(ecran.textContent).not.toContain("Le croupier sourit");
  });

  it("le croupier ne trouve plus de carte : on peut réessayer", async () => {
    serveur.repondre.mockResolvedValue({ etaitVraie: true, gagne: true, carteGagnee: null, cartePerdue: null });
    serveur.nouvelleManche.mockRejectedValue(new Error("panne"));
    await afficher(null);
    await appuyer("Vrai");
    await appuyer("Carte suivante");
    expect(ecran.querySelector('[role="alert"]')?.textContent).toContain("Réessaie dans un instant");
  });
});
