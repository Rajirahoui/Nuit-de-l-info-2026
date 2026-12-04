import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// IA configurée et visiteur identifié : la boutique appelle Claude une fois par produit, puis ressert sa réponse.
const ia = vi.hoisted(() => ({ demanderAClaude: vi.fn(), quota: { ok: true } }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9" }) }));
vi.mock("../claude", async (original) => ({
  ...(await original<typeof import("../claude")>()),
  connexionIA: () => ({ mode: "anthropic", cle: "test", modele: "test" }),
  demanderAClaude: ia.demanderAClaude,
}));
vi.mock("../quota", async (original) => ({
  ...(await original<typeof import("../quota")>()),
  limiteurIA: { autoriser: () => ia.quota },
}));

import { CHAUSSETTES, VELO } from "../../boutique/produits";
import { avisTries, texteSelonNiveau } from "./actions";

// Les réponses de l'IA sont gardées dans le module pour toute la durée du fichier :
// chaque test travaille donc sur un couple produit/niveau que les autres ne touchent pas
// (fiche : vélo débutant, vélo confirmé, chaussettes débutant, chaussettes confirmé ; avis : idem, plus « sans niveau »).
beforeEach(() => {
  ia.demanderAClaude.mockReset();
  ia.quota = { ok: true };
});
afterEach(() => vi.restoreAllMocks());

/** L'heure du serveur, figée puis avancée par le test : rien ne dépend du temps réellement écoulé. */
function horlogeFigee() {
  const depart = Date.UTC(2026, 11, 4, 3, 0, 0);
  const horloge = vi.spyOn(Date, "now").mockReturnValue(depart);
  return { avancer: (ms: number) => horloge.mockReturnValue(depart + ms) };
}

/** Une réponse de Claude que le test termine quand il veut. */
function reponseEnAttente() {
  let finir: (reponse: unknown) => void = () => {};
  const promesse = new Promise((resolve) => {
    finir = resolve;
  });
  return { promesse, finir };
}

const TRI = '{"ordre":[1,0],"resume":"Solides, un peu chaudes."}';

describe("boutique : IA configurée et visiteur dans son quota", () => {
  it("réécrit la fiche avec Claude, une seule fois par produit et par niveau", async () => {
    ia.demanderAClaude.mockResolvedValue({ ok: true, texte: "Un vélo pour rouler partout." });

    expect(await texteSelonNiveau(VELO, "debutant")).toEqual({ texte: "Un vélo pour rouler partout.", source: "ia" });
    expect(await texteSelonNiveau(VELO, "debutant")).toEqual({ texte: "Un vélo pour rouler partout.", source: "ia" });
    expect(ia.demanderAClaude).toHaveBeenCalledTimes(1);
  });

  it("trie les avis avec Claude, une seule fois par produit", async () => {
    ia.demanderAClaude.mockResolvedValue({ ok: true, texte: '{"ordre":[1,0],"resume":"Solides, un peu chaudes."}' });

    const premier = await avisTries(CHAUSSETTES);
    expect(premier).toMatchObject({ source: "ia", resume: "Solides, un peu chaudes." });
    expect(await avisTries(CHAUSSETTES)).toEqual(premier);
    expect(ia.demanderAClaude).toHaveBeenCalledTimes(1);
  });

  it("garde une panne de Claude une minute : la page sert le repli sans le rappeler, puis réessaie", async () => {
    const horloge = horlogeFigee();
    ia.demanderAClaude.mockResolvedValue({ ok: false, raison: "indisponible" });

    expect((await texteSelonNiveau(VELO, "confirme")).source).toBe("repli");
    horloge.avancer(59_999);
    expect((await texteSelonNiveau(VELO, "confirme")).source).toBe("repli");
    expect(ia.demanderAClaude).toHaveBeenCalledTimes(1);

    horloge.avancer(60_000);
    ia.demanderAClaude.mockResolvedValue({ ok: true, texte: "Un vélo précis, pour qui s'y connaît." });
    expect(await texteSelonNiveau(VELO, "confirme")).toEqual({ texte: "Un vélo précis, pour qui s'y connaît.", source: "ia" });
    expect(ia.demanderAClaude).toHaveBeenCalledTimes(2);
  });

  it("garde aussi une panne du tri des avis une minute", async () => {
    const horloge = horlogeFigee();
    ia.demanderAClaude.mockResolvedValue({ ok: true, texte: "pas du JSON" });

    expect((await avisTries(VELO, "confirme")).source).toBe("repli");
    expect((await avisTries(VELO, "confirme")).source).toBe("repli");
    expect(ia.demanderAClaude).toHaveBeenCalledTimes(1);

    horloge.avancer(60_000);
    ia.demanderAClaude.mockResolvedValue({ ok: true, texte: TRI });
    expect(await avisTries(VELO, "confirme")).toMatchObject({ source: "ia", resume: "Solides, un peu chaudes." });
    expect(ia.demanderAClaude).toHaveBeenCalledTimes(2);
  });

  it("deux visiteurs en même temps sur la même fiche : un seul appel à Claude, la même réponse pour les deux", async () => {
    const attente = reponseEnAttente();
    ia.demanderAClaude.mockReturnValue(attente.promesse);

    const premier = texteSelonNiveau(CHAUSSETTES, "confirme");
    const second = texteSelonNiveau(CHAUSSETTES, "confirme");
    attente.finir({ ok: true, texte: "Des chaussettes renforcées au talon." });

    const attendu = { texte: "Des chaussettes renforcées au talon.", source: "ia" };
    expect(await Promise.all([premier, second])).toEqual([attendu, attendu]);
    expect(ia.demanderAClaude).toHaveBeenCalledTimes(1);
  });

  it("deux visiteurs en même temps sur les mêmes avis : un seul appel à Claude", async () => {
    const attente = reponseEnAttente();
    ia.demanderAClaude.mockReturnValue(attente.promesse);

    const premier = avisTries(CHAUSSETTES, "debutant");
    const second = avisTries(CHAUSSETTES, "debutant");
    attente.finir({ ok: true, texte: TRI });

    const [a, b] = await Promise.all([premier, second]);
    expect(a).toMatchObject({ source: "ia", resume: "Solides, un peu chaudes." });
    expect(b).toEqual(a);
    expect(ia.demanderAClaude).toHaveBeenCalledTimes(1);
  });

  it("donne le repli sans appeler Claude quand le visiteur a épuisé son quota", async () => {
    ia.quota = { ok: false };

    expect((await texteSelonNiveau(CHAUSSETTES, "debutant")).source).toBe("repli");
    expect((await avisTries(VELO)).source).toBe("repli");
    expect(ia.demanderAClaude).not.toHaveBeenCalled();
  });

  it("ne garde pas le repli d'un visiteur sans quota : le visiteur suivant fait appeler Claude", async () => {
    ia.demanderAClaude.mockResolvedValue({ ok: true, texte: TRI });

    ia.quota = { ok: false };
    expect((await avisTries(VELO, "debutant")).source).toBe("repli");
    expect(ia.demanderAClaude).not.toHaveBeenCalled();

    ia.quota = { ok: true };
    expect((await avisTries(VELO, "debutant")).source).toBe("ia");
    expect(ia.demanderAClaude).toHaveBeenCalledTimes(1);
  });
});
