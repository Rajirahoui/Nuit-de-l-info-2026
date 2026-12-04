import { existsSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ADRESSE_EXPLICATION, demanderExplication } from "./demander-explication";

/** Remplace le réseau : la route répond ce que le test décide, et on garde ce qui lui a été envoyé. */
function route(statut: number, corps: unknown) {
  const appel = vi.fn<(adresse: string, options: RequestInit) => Promise<Response>>(async () => Response.json(corps, { status: statut }));
  vi.stubGlobal("fetch", appel);
  return appel;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("demanderExplication", () => {
  it("vise la route qui existe dans l'appli", () => {
    expect(ADRESSE_EXPLICATION).toBe("/casino/bluff/explication");
    expect(existsSync(path.join(process.cwd(), "src/app", ADRESSE_EXPLICATION, "route.ts"))).toBe(true);
  });

  it("envoie seulement le jeton de la manche, et renvoie ce que dit le croupier", async () => {
    const appel = route(200, { texte: "Une date trop précise.", source: "ia" });
    expect(await demanderExplication("manche-1")).toEqual({ texte: "Une date trop précise.", source: "ia" });
    const [adresse, options] = appel.mock.calls[0];
    expect(adresse).toBe(ADRESSE_EXPLICATION);
    expect(options.method).toBe("POST");
    expect(JSON.parse(String(options.body))).toEqual({ jeton: "manche-1" });
  });

  it("n'affiche le badge IA que si le serveur dit « ia » : toute autre source est un texte de repli", async () => {
    route(200, { texte: "Texte.", source: "inconnue" });
    expect(await demanderExplication("manche-1")).toEqual({ texte: "Texte.", source: "repli" });
  });

  it.each([
    ["la manche ne peut pas être expliquée (404)", 404, { erreur: "Cette manche ne peut pas être expliquée." }],
    ["la réponse n'a pas de texte", 200, { source: "ia" }],
    ["la réponse est vide", 200, null],
  ])("ne dit rien quand %s", async (_cas, statut, corps) => {
    route(statut, corps);
    expect(await demanderExplication("manche-1")).toBeNull();
  });
});
