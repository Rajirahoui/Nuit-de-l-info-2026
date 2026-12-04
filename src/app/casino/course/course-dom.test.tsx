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
const rafraichir = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => rafraichir() }) }));

import { Course } from "./course";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const coureurs = [
  { id: "crispr-cas9", titre: "Les ciseaux génétiques", annee: 2012, grade: "Légendaire" as const, probabilite: 0.4, salle: "sante" as const },
  { id: "dart", titre: "DART dévie un astéroïde", annee: 2022, grade: "Rare" as const, probabilite: 0.35, salle: "espace" as const },
  { id: "velo-libre-service", titre: "Le vélo en libre-service", annee: 2007, grade: "Commune" as const, probabilite: 0.25, salle: "climat" as const },
];
const cartes = [{ id: "arbitrage-video", titre: "L'arbitrage vidéo", grade: "Commune" as const, quantite: 1 }];
const deuxCartes = [...cartes, { id: "dart", titre: "DART dévie un astéroïde", grade: "Rare" as const, quantite: 2 }];
const titresDeTest = { "james-webb": "Le télescope spatial James Webb", "arbitrage-video": "L'arbitrage vidéo" };
/** Un croupier qui n'a rien à dire : pour les tests qui ne regardent pas son commentaire. */
const muet = { explication: { texte: "", source: "repli" }, salle: { texte: "", source: "repli" } };

const REFLEXION = "Le croupier réfléchit…";

let conteneur: HTMLDivElement;

beforeEach(() => {
  courir.mockReset();
  indiceDuCroupier.mockReset();
  commentaireDuCroupier.mockReset();
  rafraichir.mockReset();
});
afterEach(() => {
  document.body.innerHTML = "";
});

/** Affiche l'écran et renvoie la racine, pour simuler ensuite ce que la page renvoie (nouvelles cartes, nouvelle course). */
async function monter(props: Partial<Parameters<typeof Course>[0]> = {}, cle?: string) {
  conteneur = document.createElement("div");
  document.body.append(conteneur);
  const racine = createRoot(conteneur);
  await act(async () => racine.render(<Course key={cle} coureurs={coureurs} cartes={cartes} titres={titresDeTest} {...props} />));
  return racine;
}

const bouton = (texte: RegExp) => [...conteneur.querySelectorAll("button")].find((b) => texte.test(b.textContent ?? ""))!;
const cliquer = async (el: Element) => act(async () => (el as HTMLElement).click());
/** Choisit un favori et lance la course. */
async function parierSur(id: string) {
  await cliquer(conteneur.querySelector(`input[value="${id}"]`)!);
  await cliquer(bouton(/lancer/i));
}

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
    courir.mockResolvedValue({ ok: true, gagnant: "dart", gagne: true, carteGagnee: "james-webb", cartePerdue: null });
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
    // La phrase de fête vient de l'action (le serveur connaît le musée) : l'écran n'embarque pas les inventions.
    courir.mockResolvedValue({ ok: true, gagnant: "dart", gagne: true, carteGagnee: "claude", cartePerdue: null, celebration: "Jackpot ! Carte Claude : +1 000 coins" });
    commentaireDuCroupier.mockResolvedValue({ explication: { texte: "", source: "ia" }, salle: { texte: "", source: "ia" } });
    await monter();
    await cliquer(conteneur.querySelector('input[value="dart"]')!);
    await cliquer(bouton(/lancer/i));
    expect(conteneur.textContent).toContain("Jackpot ! Carte Claude : +1 000 coins");
  });

  it("ne fête rien pour une carte ordinaire", async () => {
    courir.mockResolvedValue({ ok: true, gagnant: "dart", gagne: true, carteGagnee: "james-webb", cartePerdue: null, celebration: null });
    commentaireDuCroupier.mockResolvedValue({ explication: { texte: "", source: "ia" }, salle: { texte: "", source: "ia" } });
    await monter();
    await cliquer(conteneur.querySelector('input[value="dart"]')!);
    await cliquer(bouton(/lancer/i));
    expect(conteneur.textContent).not.toContain("Jackpot");
  });

  // Les refus reviennent comme des valeurs : en production, le message d'une erreur levée par l'action n'arrive pas ici.
  it.each([
    ["la carte n'est plus là", () => courir.mockResolvedValue({ ok: false, code: "carte_absente" }), "Tu n'as plus cette carte : choisis-en une autre."],
    ["la session a expiré", () => courir.mockResolvedValue({ ok: false, code: "non_connecte" }), "Connecte-toi pour miser une carte de ta collection."],
    ["l'action tombe en panne", () => courir.mockRejectedValue(new Error("message masqué en production")), "La course n'a pas pu partir. Réessaie dans un instant."],
  ])("explique l'erreur sans planter quand %s, et laisse rejouer", async (_cas, preparer, message) => {
    preparer();
    await monter();
    await parierSur("dart");
    expect(conteneur.querySelector('[role="alert"]')?.textContent).toBe(message);
    expect(commentaireDuCroupier).not.toHaveBeenCalled();
    expect(bouton(/lancer/i)).toBeDefined();
  });

  it("course réglée mais croupier muet : le résultat reste affiché, sans message d'échec", async () => {
    courir.mockResolvedValue({ ok: true, gagnant: "crispr-cas9", gagne: false, carteGagnee: null, cartePerdue: "arbitrage-video" });
    commentaireDuCroupier.mockRejectedValue(new Error("réseau"));
    await monter();
    await parierSur("dart");
    expect(conteneur.textContent).toMatch(/Perdu : /);
    expect(conteneur.querySelector('[role="alert"]')).toBeNull();
    expect(conteneur.textContent).not.toContain(REFLEXION);
  });

  it("« Lancer la course » disparaît avec la mise : le focus rejoint le résultat", async () => {
    courir.mockResolvedValue({ ok: true, gagnant: "crispr-cas9", gagne: false, carteGagnee: null, cartePerdue: "arbitrage-video" });
    commentaireDuCroupier.mockResolvedValue(muet);
    await monter();
    expect(document.activeElement).toBe(document.body); // jamais de focus déplacé au chargement
    await parierSur("dart");
    expect(bouton(/lancer/i)).toBeUndefined();
    expect(document.activeElement?.textContent).toMatch(/^Perdu : /);
    expect(document.activeElement?.getAttribute("tabindex")).toBe("-1");
  });

  it("une mise refusée ne déplace pas le focus", async () => {
    courir.mockResolvedValue({ ok: false, code: "carte_absente" });
    await monter();
    await parierSur("dart");
    expect(document.activeElement?.textContent ?? "").not.toMatch(/Perdu|Gagné/);
  });

  it("seul le croupier est annoncé aux lecteurs d'écran (deux zones, jamais l'une dans l'autre), en plus des erreurs", async () => {
    courir.mockResolvedValue({ ok: true, gagnant: "dart", gagne: true, carteGagnee: "james-webb", cartePerdue: null, celebration: null });
    commentaireDuCroupier.mockResolvedValue({ explication: { texte: "Explication.", source: "ia" }, salle: { texte: "Salle.", source: "repli" } });
    await monter();
    await parierSur("dart");
    expect(conteneur.querySelectorAll("[aria-live]")).toHaveLength(0);
    const zones = [...conteneur.querySelectorAll('[role="status"]')];
    expect(zones.map((zone) => zone.textContent)).toEqual(["", "Croupier IAExplication.Le croupier : Salle."]);
    for (const zone of zones) expect(zone.querySelector('[role="status"], [role="alert"], [aria-live], button, a')).toBeNull();
  });

  it("mise la carte choisie dans la liste, et montre le nombre d'exemplaires", async () => {
    courir.mockResolvedValue({ ok: true, gagnant: "dart", gagne: true, carteGagnee: "james-webb", cartePerdue: null });
    commentaireDuCroupier.mockResolvedValue(muet);
    await monter({ cartes: deuxCartes });
    const choix = conteneur.querySelectorAll("select")[1];
    expect([...choix.options].map((o) => o.textContent)).toEqual(["L'arbitrage vidéo (Commune)", "DART dévie un astéroïde (Rare, ×2)"]);
    await act(async () => {
      choix.value = "dart";
      choix.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await parierSur("crispr-cas9");
    expect(courir).toHaveBeenCalledWith(expect.any(Array), { carte: "dart", pari: "crispr-cas9" });
  });

  it("carte choisie puis perdue ailleurs : la mise retombe sur la première carte qui reste", async () => {
    courir.mockResolvedValue({ ok: false, code: "carte_absente" });
    const racine = await monter({ cartes: deuxCartes });
    const choix = () => conteneur.querySelectorAll("select")[1];
    await act(async () => {
      choix().value = "dart";
      choix().dispatchEvent(new Event("change", { bubbles: true }));
    });
    await act(async () => racine.render(<Course coureurs={coureurs} cartes={cartes} titres={titresDeTest} />));
    expect(choix().value).toBe("arbitrage-video");
    await parierSur("dart");
    expect(courir).toHaveBeenCalledWith(expect.any(Array), { carte: "arbitrage-video", pari: "dart" });
  });

  it("première carte tirée après être arrivé sans carte : la mise est possible sans recharger la page", async () => {
    const racine = await monter({ cartes: [] });
    expect(bouton(/lancer/i)).toBeUndefined();
    await act(async () => racine.render(<Course coureurs={coureurs} cartes={cartes} titres={titresDeTest} />));
    await cliquer(conteneur.querySelector('input[value="dart"]')!);
    expect(bouton(/lancer/i).disabled).toBe(false);
  });

  it("nouvelle course (nouvelle clé envoyée par la page) : l'ancien résultat disparaît et la mise revient", async () => {
    courir.mockResolvedValue({ ok: true, gagnant: "crispr-cas9", gagne: false, carteGagnee: null, cartePerdue: "arbitrage-video" });
    commentaireDuCroupier.mockResolvedValue(muet);
    const racine = await monter({}, "course-1");
    await parierSur("dart");
    expect(bouton(/lancer/i)).toBeUndefined();
    await cliquer(bouton(/nouvelle course/i));
    expect(rafraichir).toHaveBeenCalledTimes(1);
    // Ce que fait router.refresh() : la page renvoie d'autres coureurs, donc une autre clé.
    const suivants = [coureurs[1], coureurs[2]];
    await act(async () => racine.render(<Course key="course-2" coureurs={suivants} cartes={cartes} titres={titresDeTest} />));
    expect(conteneur.textContent).not.toMatch(/Perdu/);
    expect(conteneur.textContent).not.toContain("Les ciseaux génétiques");
    expect(bouton(/lancer/i)).toBeDefined();
  });

  it("explique la double mise : la carte n'est plus là (erreur renvoyée par le serveur)", async () => {
    courir.mockResolvedValue({ ok: false, code: "carte_absente" });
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
    courir.mockResolvedValue({ ok: true, gagnant: "crispr-cas9", gagne: false, carteGagnee: null, cartePerdue: "arbitrage-video" });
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
    expect(conteneur.querySelector('[role="status"]')?.textContent).toBe(REFLEXION);
    await act(async () => repondre({ texte: "Voilà.", source: "ia" }));
    expect(conteneur.textContent).not.toContain(REFLEXION);
    expect(conteneur.querySelector('[role="status"]')?.textContent).toBe("Croupier IAVoilà.");
  });

  it("montre que le croupier réfléchit à son explication après la course", async () => {
    courir.mockResolvedValue({ ok: true, gagnant: "dart", gagne: true, carteGagnee: "james-webb", cartePerdue: null });
    let repondre!: (r: unknown) => void;
    commentaireDuCroupier.mockReturnValue(new Promise((r) => (repondre = r)));
    await monter();
    await cliquer(conteneur.querySelector('input[value="dart"]')!);
    await cliquer(bouton(/lancer/i));
    expect(conteneur.querySelectorAll('[role="status"]')[1].textContent).toBe(REFLEXION);
    await act(async () => repondre({ explication: { texte: "Explication.", source: "ia" }, salle: { texte: "Salle.", source: "ia" } }));
    expect(conteneur.textContent).not.toContain(REFLEXION);
  });

  it("sans compte : un seul message pour se connecter, pas d'invitation à tirer une carte", async () => {
    await monter({ cartes: [], connecte: false });
    expect(conteneur.querySelectorAll('a[href="/compte?suite=/casino/course"]')).toHaveLength(1);
    expect(conteneur.querySelector('a[href="/casino/collection"]')).toBeNull();
    expect(conteneur.textContent).toMatch(/croupier IA t'explique/);
  });

  it("sans carte, invite à en tirer une au lieu de proposer la mise", async () => {
    await monter({ cartes: [] });
    expect(bouton(/lancer/i)).toBeUndefined();
    expect(conteneur.querySelector('a[href="/casino/collection"]')).not.toBeNull();
  });
});
