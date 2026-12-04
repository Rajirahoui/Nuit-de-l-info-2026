// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Les actions serveur (Supabase) et la route d'explication (Claude) sont simulées : on teste l'écran du bluff (#95).
const serveur = vi.hoisted(() => ({ repondre: vi.fn(), nouvelleManche: vi.fn(), demanderExplication: vi.fn(), rafraichir: vi.fn() }));
vi.mock("../../../lib/jeux/bluff/actions", () => ({
  repondre: (...a: unknown[]) => serveur.repondre(...a),
  nouvelleManche: (...a: unknown[]) => serveur.nouvelleManche(...a),
}));
vi.mock("./demander-explication", () => ({ demanderExplication: (...a: unknown[]) => serveur.demanderExplication(...a) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: serveur.rafraichir }) }));

import type { CarteMisable } from "../../../lib/cartes/collection";
import { Jeu } from "./jeu";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const premiere = { jeton: "manche-1", carte: { titre: "Les ciseaux génétiques CRISPR-Cas9", annee: 2012, salle: "sante" as const, texte: "Couper l'ADN." } };
const deuxieme = { jeton: "manche-2", carte: { titre: "Le parapluie à pluie inversée", annee: 2031, salle: "climat" as const, texte: "Il pleut dedans." } };
const salles = { sante: "Santé" };
const titres = { "crispr-cas9": "Les ciseaux génétiques CRISPR-Cas9", dart: "DART dévie un astéroïde" };
const crispr: CarteMisable = { id: "crispr-cas9", titre: "Les ciseaux génétiques CRISPR-Cas9", grade: "Légendaire", quantite: 1 };
const dart: CarteMisable = { id: "dart", titre: "DART dévie un astéroïde", grade: "Rare", quantite: 2 };
const collection = [crispr];
const REFLEXION = "Le croupier réfléchit…";

/** Une réponse du serveur : pour le score par défaut, avec les champs d'une mise si on les donne. */
const reponse = (champs: Record<string, unknown> = {}) => ({
  ok: true,
  etaitVraie: true,
  gagne: true,
  carteGagnee: null,
  cartePerdue: null,
  celebration: null,
  cartes: null,
  ...champs,
});

let ecran: HTMLDivElement;
let racine: Root;

beforeEach(() => {
  for (const f of Object.values(serveur)) f.mockReset();
  serveur.demanderExplication.mockResolvedValue({ texte: "Le croupier sourit : c'était crédible.", source: "repli" });
});
afterEach(() => {
  document.body.innerHTML = "";
});

async function afficher(cartes: CarteMisable[] | null) {
  ecran = document.createElement("div");
  document.body.append(ecran);
  racine = createRoot(ecran);
  await act(async () => racine.render(<Jeu premiereManche={premiere} salles={salles} titres={titres} cartes={cartes} />));
}

const boutons = () => [...ecran.querySelectorAll("button")].map((b) => b.textContent);
const appuyer = async (libelle: string) =>
  act(async () => [...ecran.querySelectorAll("button")].find((b) => b.textContent === libelle)!.click());
const alerte = () => ecran.querySelector('[role="alert"]')?.textContent;
/** Une promesse que le test résout quand il veut : Claude met plusieurs secondes à répondre. */
function enAttente<T>() {
  let resoudre!: (valeur: T) => void;
  const promesse = new Promise<T>((r) => (resoudre = r));
  return { promesse, resoudre };
}

describe("écran du bluff", () => {
  it("montre la carte à juger avec sa salle, ou l'identifiant de la salle si elle n'a pas de nom", async () => {
    serveur.repondre.mockResolvedValue(reponse());
    serveur.nouvelleManche.mockResolvedValue(deuxieme);
    await afficher(null);
    expect(ecran.querySelector("h2")?.textContent).toBe(premiere.carte.titre);
    expect(ecran.textContent).toContain("2012 · Santé");
    await appuyer("Vrai");
    await appuyer("Carte suivante");
    expect(ecran.textContent).toContain("2031 · climat");
  });

  it("sans compte : on joue pour le score avec le jeton de la manche, puis le croupier explique", async () => {
    serveur.repondre.mockResolvedValue(reponse());
    await afficher(null);
    expect(ecran.querySelector('a[href="/compte?suite=/casino/bluff"]')).not.toBeNull();

    await appuyer("Vrai");
    expect(serveur.repondre).toHaveBeenCalledWith("manche-1", "vrai", undefined);
    expect(serveur.demanderExplication).toHaveBeenCalledWith("manche-1");
    expect(ecran.textContent).toContain("Cette invention est bien au musée. Bien vu !");
    expect(ecran.textContent).toContain("Le croupier : Le croupier sourit");
    expect(ecran.textContent).toContain("Score : 1 / 1");
    expect(serveur.rafraichir).not.toHaveBeenCalled();
  });

  it("réponse fausse, pour le score : « Raté ! », et le score ne monte pas", async () => {
    serveur.repondre.mockResolvedValue(reponse({ etaitVraie: false, gagne: false }));
    await afficher(null);
    await appuyer("Vrai");
    expect(ecran.textContent).toContain("Bluff ! Cette invention n’existe pas. Raté !");
    expect(ecran.textContent).toContain("Score : 0 / 1");
  });

  it("collection vide : invitation à tirer la carte gratuite, et on joue pour le score", async () => {
    serveur.repondre.mockResolvedValue(reponse());
    await afficher([]);
    expect(ecran.querySelector('a[href="/casino/collection"]')).not.toBeNull();
    expect(ecran.querySelector("select")).toBeNull();
    await appuyer("Bluff");
    expect(serveur.repondre).toHaveBeenCalledWith("manche-1", "bluff", undefined);
  });

  it("mise perdue : la carte reste sur la table, et la collection renvoyée par l'action remplace l'ancienne sans rafraîchir la page", async () => {
    serveur.repondre.mockResolvedValue(reponse({ gagne: false, cartePerdue: "crispr-cas9", cartes: [dart] }));
    serveur.nouvelleManche.mockResolvedValue(deuxieme);
    await afficher(collection);
    expect(ecran.querySelector("select")?.textContent).toBe("Les ciseaux génétiques CRISPR-Cas9 (Légendaire, ×1)");

    await appuyer("Bluff");
    expect(serveur.repondre).toHaveBeenCalledWith("manche-1", "bluff", "crispr-cas9");
    expect(ecran.textContent).toContain("Perdu : ta carte « Les ciseaux génétiques CRISPR-Cas9 » reste sur la table.");
    expect(serveur.rafraichir).not.toHaveBeenCalled(); // un rafraîchissement ferait distribuer une manche que personne ne verrait

    await appuyer("Carte suivante");
    expect(ecran.querySelector("select")?.textContent).toBe("DART dévie un astéroïde (Rare, ×2)");
    await appuyer("Vrai");
    expect(serveur.repondre).toHaveBeenLastCalledWith("manche-2", "vrai", "dart");
  });

  it("mise gagnée : la carte gagnée est nommée (ou son identifiant si elle n'a pas de titre), avec la phrase de fête de l'action", async () => {
    serveur.repondre.mockResolvedValue(
      reponse({ etaitVraie: false, carteGagnee: "dart", cartes: collection, celebration: "Jackpot ! Carte Claude : +1 000 coins" }),
    );
    serveur.nouvelleManche.mockResolvedValue(deuxieme);
    await afficher(collection);
    await appuyer("Bluff");
    expect(ecran.textContent).toContain("Bluff ! Cette invention n’existe pas. Gagné : tu gardes ta carte et tu gagnes « DART dévie un astéroïde ».");
    expect(ecran.textContent).toContain("Jackpot ! Carte Claude : +1 000 coins");

    serveur.repondre.mockResolvedValue(reponse({ carteGagnee: "carte-sans-titre", cartes: collection }));
    await appuyer("Carte suivante");
    await appuyer("Vrai");
    expect(ecran.textContent).toContain("tu gagnes « carte-sans-titre ».");
    expect(ecran.textContent).not.toContain("Jackpot");
  });

  it("collection non relue par l'action après une mise : la page se rafraîchit pour la retrouver", async () => {
    serveur.repondre.mockResolvedValue(reponse({ gagne: false, cartePerdue: "crispr-cas9", cartes: null }));
    await afficher(collection);
    await appuyer("Bluff");
    expect(serveur.rafraichir).toHaveBeenCalledTimes(1);
  });

  it("carte choisie dans la liste : c'est elle qui est misée ; la page renvoie une autre collection : elle fait foi", async () => {
    serveur.repondre.mockResolvedValue(reponse({ carteGagnee: "dart", cartes: [crispr] }));
    serveur.nouvelleManche.mockResolvedValue(deuxieme);
    await afficher([crispr, dart]);
    const liste = () => ecran.querySelector("select")!;
    await act(async () => {
      liste().value = "dart";
      liste().dispatchEvent(new Event("change", { bubbles: true }));
    });
    await appuyer("Vrai");
    expect(serveur.repondre).toHaveBeenCalledWith("manche-1", "vrai", "dart");

    // La page est rendue à nouveau (retour sur l'écran) avec sa propre lecture de la collection.
    await act(async () => racine.render(<Jeu premiereManche={premiere} salles={salles} titres={titres} cartes={[dart]} />));
    await appuyer("Carte suivante");
    expect(liste().textContent).toBe("DART dévie un astéroïde (Rare, ×2)");
  });

  // Les refus reviennent comme des valeurs : en production, le message d'une erreur levée par l'action n'arrive pas ici.
  it.each([
    ["carte déjà perdue ailleurs", () => serveur.repondre.mockResolvedValue({ ok: false, code: "carte_absente" }), "Tu n'as plus cette carte : choisis-en une autre."],
    ["session expirée", () => serveur.repondre.mockResolvedValue({ ok: false, code: "non_connecte" }), "Connecte-toi pour miser une carte de ta collection."],
    ["trop de manches misées", () => serveur.repondre.mockResolvedValue({ ok: false, code: "trop_de_mises" }), "Tu mises très vite : le croupier fait une pause. Reviens dans quelques minutes."],
    ["action en panne", () => serveur.repondre.mockRejectedValue(new Error("message masqué en production")), "Le croupier n’a pas compris la mise. Réessaie."],
  ])("%s : message clair, pas de plantage, et on peut rejouer la même carte", async (_cas, preparer, message) => {
    preparer();
    await afficher(collection);
    await appuyer("Vrai");
    expect(alerte()).toBe(message);
    expect(ecran.textContent).toContain("Score : 0 / 0");
    expect(serveur.demanderExplication).not.toHaveBeenCalled();
    expect(serveur.nouvelleManche).not.toHaveBeenCalled();
    expect(ecran.querySelector("h2")?.textContent).toBe(premiere.carte.titre);
    expect(boutons()).toEqual(["Vrai", "Bluff"]);
  });

  it("manche expirée ou déjà jouée (page restée ouverte) : le croupier le dit et distribue une autre carte", async () => {
    serveur.repondre.mockResolvedValue({ ok: false, code: "manche_terminee" });
    serveur.nouvelleManche.mockResolvedValue(deuxieme);
    await afficher(collection);
    await appuyer("Vrai");
    expect(alerte()).toBe("Cette carte n'est plus en jeu : le croupier t'en distribue une autre.");
    expect(ecran.querySelector("h2")?.textContent).toBe(deuxieme.carte.titre);
    expect(ecran.textContent).toContain("Score : 0 / 0");
    expect(boutons()).toEqual(["Vrai", "Bluff"]);

    serveur.repondre.mockResolvedValue(reponse());
    await appuyer("Bluff");
    expect(serveur.repondre).toHaveBeenLastCalledWith("manche-2", "bluff", "crispr-cas9");
    expect(alerte()).toBeUndefined();
  });

  it("carte suivante : une nouvelle manche remplace le résultat et l'explication", async () => {
    serveur.repondre.mockResolvedValue(reponse());
    serveur.nouvelleManche.mockResolvedValue(deuxieme);
    await afficher(null);
    await appuyer("Vrai");
    await appuyer("Carte suivante");
    expect(ecran.querySelector("h2")?.textContent).toBe(deuxieme.carte.titre);
    expect(ecran.textContent).not.toContain("Le croupier sourit");
    expect(boutons()).toEqual(["Vrai", "Bluff"]);
  });

  it("le croupier ne trouve plus de carte : on peut réessayer", async () => {
    serveur.repondre.mockResolvedValue(reponse());
    serveur.nouvelleManche.mockRejectedValue(new Error("panne"));
    await afficher(null);
    await appuyer("Vrai");
    await appuyer("Carte suivante");
    expect(alerte()).toContain("Réessaie dans un instant");
    expect(boutons()).toEqual(["Carte suivante"]);
  });
});

describe("le croupier du bluff", () => {
  it("réfléchit à part : le résultat est là, « Carte suivante » n'attend pas son explication", async () => {
    const claude = enAttente<{ texte: string; source: string }>();
    serveur.repondre.mockResolvedValue(reponse());
    serveur.demanderExplication.mockReturnValue(claude.promesse);
    await afficher(null);
    await appuyer("Vrai");
    expect(ecran.textContent).toContain("Bien vu !");
    expect(ecran.querySelector('[role="status"]')?.textContent).toBe(REFLEXION);
    const suivante = [...ecran.querySelectorAll("button")].find((b) => b.textContent === "Carte suivante")!;
    expect(suivante.disabled).toBe(false);
    expect(ecran.querySelector("section")?.getAttribute("aria-busy")).toBe("false");

    await act(async () => claude.resoudre({ texte: "Une date trop précise.", source: "ia" }));
    expect(ecran.querySelector('[role="status"]')?.textContent).toBe("Croupier IAUne date trop précise.");
  });

  it("signale par le badge « Croupier IA » le texte venu de l'IA, pas le texte de repli (#96)", async () => {
    serveur.repondre.mockResolvedValue(reponse());
    serveur.demanderExplication.mockResolvedValue({ texte: "Texte de l'IA.", source: "ia" });
    serveur.nouvelleManche.mockResolvedValue(deuxieme);
    await afficher(null);
    await appuyer("Vrai");
    expect(ecran.querySelector(".casino-badge-ia")?.textContent).toBe("Croupier IA");

    serveur.demanderExplication.mockResolvedValue({ texte: "Texte de repli.", source: "repli" });
    await appuyer("Carte suivante");
    await appuyer("Vrai");
    expect(ecran.querySelector(".casino-badge-ia")).toBeNull();
    expect(ecran.querySelector('[role="status"]')?.textContent).toBe("Le croupier : Texte de repli.");
  });

  it("une explication en retard, pour la carte précédente, ne s'affiche pas sur la carte suivante", async () => {
    const lente = enAttente<{ texte: string; source: string }>();
    serveur.repondre.mockResolvedValue(reponse());
    serveur.demanderExplication.mockReturnValueOnce(lente.promesse);
    serveur.nouvelleManche.mockResolvedValue(deuxieme);
    await afficher(null);
    await appuyer("Vrai");
    await appuyer("Carte suivante");
    expect(ecran.textContent).not.toContain(REFLEXION); // l'attente concernait la carte précédente

    serveur.demanderExplication.mockResolvedValue({ texte: "Pour la deuxième carte.", source: "repli" });
    await appuyer("Bluff");
    await act(async () => lente.resoudre({ texte: "Pour la première carte.", source: "ia" }));
    expect(ecran.textContent).toContain("Pour la deuxième carte.");
    expect(ecran.textContent).not.toContain("Pour la première carte.");
    expect(ecran.textContent).not.toContain(REFLEXION);
  });

  it.each([
    ["la route échoue", () => serveur.demanderExplication.mockRejectedValue(new Error("réseau"))],
    ["le croupier n'a rien à dire", () => serveur.demanderExplication.mockResolvedValue(null)],
  ])("mise réglée mais croupier muet (%s) : le résultat reste affiché, sans message d'échec ni attente sans fin", async (_cas, preparer) => {
    serveur.repondre.mockResolvedValue(reponse({ gagne: false, cartePerdue: "crispr-cas9", cartes: [] }));
    preparer();
    await afficher(collection);
    await appuyer("Bluff");
    expect(ecran.textContent).toContain("Perdu : ta carte");
    expect(alerte()).toBeUndefined();
    expect(ecran.querySelector('[role="status"]')?.textContent).toBe("");
  });
});

describe("clavier et lecteurs d'écran au bluff", () => {
  it("« Vrai » disparaît avec la réponse : le focus rejoint le résultat ; « Carte suivante » : il rejoint la nouvelle carte", async () => {
    serveur.repondre.mockResolvedValue(reponse());
    serveur.nouvelleManche.mockResolvedValue(deuxieme);
    await afficher(null);
    expect(document.activeElement).toBe(document.body); // jamais de focus déplacé au chargement

    await appuyer("Vrai");
    expect(document.activeElement?.textContent).toBe("Cette invention est bien au musée. Bien vu !");

    await appuyer("Carte suivante");
    expect(document.activeElement).toBe(ecran.querySelector("h2"));
    expect(document.activeElement?.textContent).toBe(deuxieme.carte.titre);
  });

  it("seul le croupier est annoncé (une zone), en plus des erreurs : pas de zone annoncée dans une autre", async () => {
    serveur.repondre.mockResolvedValue(reponse());
    await afficher(null);
    await appuyer("Vrai");
    expect(ecran.querySelectorAll("[aria-live]")).toHaveLength(0);
    const zones = [...ecran.querySelectorAll('[role="status"]')];
    expect(zones).toHaveLength(1);
    expect(zones[0].querySelector('[role="status"], [role="alert"], [aria-live], button, a')).toBeNull();
  });
});
