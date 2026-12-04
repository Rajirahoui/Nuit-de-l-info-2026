// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Les actions serveur (Supabase, Claude) sont simulées : on teste l'écran et le branchement du croupier.
const courir = vi.fn();
const indiceDuCroupier = vi.fn();
const commentaireDuCroupier = vi.fn();
vi.mock("../../../lib/jeux/course/actions", () => ({ courir: (...a: unknown[]) => courir(...a) }));
vi.mock("../../../lib/jeux/croupier/actions", () => ({
  indiceDuCroupier: (...a: unknown[]) => indiceDuCroupier(...a),
  commentaireDuCroupier: (...a: unknown[]) => commentaireDuCroupier(...a),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

import { Course } from "./course";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const coureurs = [
  { id: "crispr-cas9", titre: "Les ciseaux génétiques", annee: 2012, grade: "Légendaire" as const, probabilite: 0.4, salle: "sante" as const },
  { id: "dart", titre: "DART dévie un astéroïde", annee: 2022, grade: "Rare" as const, probabilite: 0.35, salle: "espace" as const },
  { id: "velo-libre-service", titre: "Le vélo en libre-service", annee: 2007, grade: "Commune" as const, probabilite: 0.25, salle: "climat" as const },
];
const cartes = [{ id: "arbitrage-video", titre: "L'arbitrage vidéo", grade: "Commune" as const, quantite: 1 }];
const titresDeTest = { "james-webb": "Le télescope spatial James Webb", "arbitrage-video": "L'arbitrage vidéo" };

let conteneur: HTMLDivElement;

beforeEach(() => {
  courir.mockReset();
  indiceDuCroupier.mockReset();
  commentaireDuCroupier.mockReset();
});
afterEach(() => {
  document.body.innerHTML = "";
});

async function monter(props: Partial<Parameters<typeof Course>[0]> = {}) {
  conteneur = document.createElement("div");
  document.body.append(conteneur);
  await act(async () => createRoot(conteneur).render(<Course coureurs={coureurs} cartes={cartes} titres={titresDeTest} {...props} />));
}

const bouton = (texte: RegExp) => [...conteneur.querySelectorAll("button")].find((b) => texte.test(b.textContent ?? ""))!;
const cliquer = async (el: Element) => act(async () => (el as HTMLElement).click());

describe("écran de la course", () => {
  it("affiche les coureurs avec leurs cotes", async () => {
    await monter();
    expect(conteneur.textContent).toContain("Les ciseaux génétiques");
    expect(conteneur.textContent).toContain("40 %");
    for (const { id } of coureurs) expect(conteneur.querySelector(`a[href="/inventions/${id}"]`)).not.toBeNull();
  });

  it("demande un indice au croupier selon le niveau, et affiche sa réponse", async () => {
    indiceDuCroupier.mockResolvedValue({ texte: "Méfie-toi du favori.", source: "ia" });
    await monter();
    await cliquer(bouton(/indice/i));
    expect(indiceDuCroupier).toHaveBeenCalledWith(["crispr-cas9", "dart", "velo-libre-service"], "debutant");
    expect(conteneur.textContent).toContain("Méfie-toi du favori.");
  });

  it("affiche le texte de repli quand l'IA ne répond pas", async () => {
    indiceDuCroupier.mockResolvedValue({ texte: "Le favori a 40 % de chances.", source: "repli" });
    await monter();
    await cliquer(bouton(/indice/i));
    expect(conteneur.textContent).toContain("Le favori a 40 % de chances.");
  });

  it("lance la course avec la carte misée, puis le croupier explique et recommande une salle", async () => {
    courir.mockResolvedValue({ gagnant: "dart", gagne: true, carteGagnee: "james-webb", cartePerdue: null });
    commentaireDuCroupier.mockResolvedValue({
      explication: { texte: "DART avait 35 % de chances.", source: "ia" },
      salle: { texte: "Va voir la salle Espace.", source: "ia" },
    });
    await monter();
    await cliquer(conteneur.querySelector('input[value="dart"]')!);
    await cliquer(bouton(/lancer/i));
    expect(courir).toHaveBeenCalledWith(["crispr-cas9", "dart", "velo-libre-service"], { carte: "arbitrage-video", pari: "dart" });
    expect(commentaireDuCroupier).toHaveBeenCalledWith(["crispr-cas9", "dart", "velo-libre-service"], "dart");
    expect(conteneur.textContent).toMatch(/gagné/i);
    expect(conteneur.textContent).toContain("Le télescope spatial James Webb");
    expect(conteneur.textContent).toContain("DART avait 35 % de chances.");
    expect(conteneur.textContent).toContain("Va voir la salle Espace.");
    expect(conteneur.querySelector('a[href="/salles/espace"]')).not.toBeNull();
    expect(conteneur.querySelector('a[href="/inventions/james-webb"]')).not.toBeNull();
  });

  it("fête une carte mythique gagnée avec ses 1 000 coins (easter egg #35)", async () => {
    courir.mockResolvedValue({ gagnant: "dart", gagne: true, carteGagnee: "claude", cartePerdue: null });
    commentaireDuCroupier.mockResolvedValue({ explication: { texte: "", source: "ia" }, salle: { texte: "", source: "ia" } });
    await monter();
    await cliquer(conteneur.querySelector('input[value="dart"]')!);
    await cliquer(bouton(/lancer/i));
    expect(conteneur.textContent).toContain("Jackpot ! Carte Claude : +1 000 coins");
  });

  it("ne fête rien pour une carte ordinaire", async () => {
    courir.mockResolvedValue({ gagnant: "dart", gagne: true, carteGagnee: "james-webb", cartePerdue: null });
    commentaireDuCroupier.mockResolvedValue({ explication: { texte: "", source: "ia" }, salle: { texte: "", source: "ia" } });
    await monter();
    await cliquer(conteneur.querySelector('input[value="dart"]')!);
    await cliquer(bouton(/lancer/i));
    expect(conteneur.textContent).not.toContain("Jackpot");
  });

  it("explique l'erreur sans planter quand la carte n'est plus là", async () => {
    courir.mockRejectedValue(new Error("carte_absente"));
    await monter();
    await cliquer(conteneur.querySelector('input[value="dart"]')!);
    await cliquer(bouton(/lancer/i));
    expect(conteneur.querySelector('[role="alert"]')?.textContent).toMatch(/plus cette carte/i);
  });

  it("explique la double mise : la carte n'est plus là (erreur renvoyée par le serveur)", async () => {
    courir.mockResolvedValue({ erreur: "carte_absente" });
    await monter();
    await cliquer(conteneur.querySelector('input[value="dart"]')!);
    await cliquer(bouton(/lancer/i));
    expect(conteneur.querySelector('[role="alert"]')?.textContent).toMatch(/plus cette carte/i);
    expect(commentaireDuCroupier).not.toHaveBeenCalled();
  });

  it("dit que le croupier ne répond pas, sans planter, si l'action échoue", async () => {
    indiceDuCroupier.mockRejectedValue(new Error("réseau"));
    await monter();
    await cliquer(bouton(/indice/i));
    expect(conteneur.querySelector('[role="alert"]')?.textContent).toMatch(/croupier ne répond pas/i);
  });

  it("annonce la défaite et la carte laissée sur la table, puis relance une course", async () => {
    courir.mockResolvedValue({ gagnant: "crispr-cas9", gagne: false, carteGagnee: null, cartePerdue: "arbitrage-video" });
    commentaireDuCroupier.mockResolvedValue({
      explication: { texte: "Le favori a gagné.", source: "repli" },
      salle: { texte: "Salle Santé.", source: "repli" },
    });
    await monter();
    await cliquer(conteneur.querySelector('input[value="dart"]')!);
    await cliquer(bouton(/lancer/i));
    expect(conteneur.textContent).toMatch(/perdu/i);
    expect(conteneur.textContent).toContain("L'arbitrage vidéo");
    expect(conteneur.textContent).toContain("Le favori a gagné.");
    await cliquer(bouton(/nouvelle course/i));
  });

  it("transmet le niveau choisi au croupier", async () => {
    indiceDuCroupier.mockResolvedValue({ texte: "ok", source: "ia" });
    await monter();
    const select = conteneur.querySelector("select")!;
    await act(async () => {
      select.value = "expert";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await cliquer(bouton(/indice/i));
    expect(indiceDuCroupier).toHaveBeenCalledWith(expect.any(Array), "expert");
  });

  it("signale par un badge « Croupier IA » le texte venu de l'IA (#96)", async () => {
    indiceDuCroupier.mockResolvedValue({ texte: "Méfie-toi du favori.", source: "ia" });
    await monter();
    await cliquer(bouton(/indice/i));
    expect(conteneur.querySelector(".casino-badge-ia")?.textContent).toBe("Croupier IA");
  });

  it("sans badge IA quand c'est le texte de repli qui parle", async () => {
    indiceDuCroupier.mockResolvedValue({ texte: "Le favori a 40 % de chances.", source: "repli" });
    await monter();
    await cliquer(bouton(/indice/i));
    expect(conteneur.querySelector(".casino-badge-ia")).toBeNull();
    expect(conteneur.textContent).toContain("Le croupier :");
  });

  it("montre que le croupier réfléchit pendant l'appel, puis l'efface", async () => {
    let repondre!: (r: unknown) => void;
    indiceDuCroupier.mockReturnValue(new Promise((r) => (repondre = r)));
    await monter();
    await cliquer(bouton(/indice/i));
    expect(conteneur.querySelector('[role="status"]')?.textContent).toMatch(/réfléchit/);
    await act(async () => repondre({ texte: "Voilà.", source: "ia" }));
    expect(conteneur.querySelector('[role="status"]')).toBeNull();
    expect(conteneur.textContent).toContain("Voilà.");
  });

  it("montre que le croupier réfléchit à son explication après la course", async () => {
    courir.mockResolvedValue({ gagnant: "dart", gagne: true, carteGagnee: "james-webb", cartePerdue: null });
    let repondre!: (r: unknown) => void;
    commentaireDuCroupier.mockReturnValue(new Promise((r) => (repondre = r)));
    await monter();
    await cliquer(conteneur.querySelector('input[value="dart"]')!);
    await cliquer(bouton(/lancer/i));
    expect(conteneur.querySelector('[role="status"]')?.textContent).toMatch(/réfléchit/);
    await act(async () => repondre({ explication: { texte: "Explication.", source: "ia" }, salle: { texte: "Salle.", source: "ia" } }));
    expect(conteneur.querySelector('[role="status"]')).toBeNull();
  });

  it("sans compte : un seul message pour se connecter, pas d'invitation à tirer une carte", async () => {
    await monter({ cartes: [], connecte: false });
    expect(conteneur.querySelectorAll('a[href="/compte"]')).toHaveLength(1);
    expect(conteneur.querySelector('a[href="/casino/collection"]')).toBeNull();
    expect(conteneur.textContent).toMatch(/croupier IA t'explique/);
  });

  it("sans carte, invite à en tirer une au lieu de proposer la mise", async () => {
    await monter({ cartes: [] });
    expect(bouton(/lancer/i)).toBeUndefined();
    expect(conteneur.querySelector('a[href="/casino/collection"]')).not.toBeNull();
  });
});
