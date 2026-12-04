import { describe, expect, it, vi } from "vitest";
import { BLUFFS } from "./bluff";
import { creerManches, manchesDuServeur } from "./manches";

const carte = BLUFFS[0];

/** Des manches avec une horloge et des jetons fixés par le test : j1, j2, j3… */
function table(options: { dureeMs?: number; max?: number } = {}) {
  const horloge = { t: 1_000 };
  let n = 0;
  const manches = creerManches({ dureeMs: 60_000, ...options, maintenant: () => horloge.t, nouveauJeton: () => `j${++n}` });
  return { manches, horloge };
}

describe("manches du bluff", () => {
  it("distribue une manche et la rend à qui présente son jeton, avec la vérité gardée par le serveur", () => {
    const { manches } = table();
    const jeton = manches.ouvrir(carte, false);
    expect(jeton).toBe("j1");
    expect(manches.prendre(jeton)).toEqual({ carte, estVraie: false });
  });

  it.each([
    ["un jeton inconnu", "jeton-pirate"],
    ["un jeton qui n'est pas du texte", { jeton: "j1" }],
    ["rien", undefined],
  ])("ne donne aucune manche pour %s", (_cas, jeton) => {
    const { manches } = table();
    manches.ouvrir(carte, true);
    expect(manches.prendre(jeton)).toBeUndefined();
    expect(manches.aExpliquer(jeton)).toBeUndefined();
  });

  it("une manche ne se joue qu'une fois : ni pendant la réponse, ni après", () => {
    const { manches } = table();
    const jeton = manches.ouvrir(carte, true);
    expect(manches.prendre(jeton)).toBeDefined();
    expect(manches.prendre(jeton)).toBeUndefined(); // réponse en cours
    manches.conclure(jeton);
    expect(manches.prendre(jeton)).toBeUndefined(); // déjà jouée
  });

  it("une mise refusée rend la manche : le joueur peut répondre à nouveau", () => {
    const { manches } = table();
    const jeton = manches.ouvrir(carte, true);
    manches.prendre(jeton);
    manches.rendre(jeton);
    expect(manches.prendre(jeton)).toEqual({ carte, estVraie: true });
  });

  it("n'explique une manche qu'après la réponse, et une seule fois", () => {
    const { manches } = table();
    const jeton = manches.ouvrir(carte, false);
    expect(manches.aExpliquer(jeton)).toBeUndefined(); // pas encore jouée : pas de vérité gratuite
    manches.prendre(jeton);
    expect(manches.aExpliquer(jeton)).toBeUndefined(); // réponse en cours
    manches.conclure(jeton);
    expect(manches.aExpliquer(jeton)).toEqual({ carte, estVraie: false });
    expect(manches.aExpliquer(jeton)).toBeUndefined();
  });

  it("conclure ou rendre une manche qui n'est pas en jeu ne change rien", () => {
    const { manches } = table();
    const jeton = manches.ouvrir(carte, true);
    manches.conclure(jeton);
    manches.rendre(jeton);
    expect(manches.aExpliquer(jeton)).toBeUndefined();
    expect(manches.prendre(jeton)).toBeDefined();
  });

  it("oublie une manche expirée, et fait de la place en en distribuant une autre", () => {
    const { manches, horloge } = table({ dureeMs: 60_000 });
    const ancienne = manches.ouvrir(carte, true);
    horloge.t += 59_999;
    const recente = manches.ouvrir(carte, true);
    expect(manches.taille()).toBe(2);

    horloge.t += 1; // l'ancienne vient d'expirer
    expect(manches.prendre(ancienne)).toBeUndefined();
    manches.ouvrir(carte, false);
    expect(manches.taille()).toBe(2); // l'ancienne a été retirée, la récente est restée
    expect(manches.prendre(recente)).toBeDefined();
  });

  it("ne garde jamais plus de manches que le plafond : les plus anciennes partent d'abord", () => {
    const { manches } = table({ max: 2 });
    const [premiere, deuxieme, troisieme] = [manches.ouvrir(carte, true), manches.ouvrir(carte, true), manches.ouvrir(carte, true)];
    expect(manches.taille()).toBe(2);
    expect(manches.prendre(premiere)).toBeUndefined();
    expect(manches.prendre(deuxieme)).toBeDefined();
    expect(manches.prendre(troisieme)).toBeDefined();
  });
});

describe("manchesDuServeur", () => {
  it("donne toujours les mêmes manches : la page, les actions et la route d'explication se retrouvent", () => {
    const jeton = manchesDuServeur().ouvrir(carte, true);
    expect(manchesDuServeur()).toBe(manchesDuServeur());
    expect(manchesDuServeur().prendre(jeton)).toEqual({ carte, estVraie: true });
    expect(jeton).toMatch(/^[0-9a-f-]{36}$/); // un identifiant impossible à deviner
  });

  it("deux copies du module voient les mêmes manches (la page distribue la première carte, une action y répond)", async () => {
    const copiePage = await import("./manches");
    vi.resetModules();
    const copieAction = await import("./manches");
    expect(copieAction.manchesDuServeur).not.toBe(copiePage.manchesDuServeur); // deux copies distinctes du code…
    const jeton = copiePage.manchesDuServeur().ouvrir(carte, false);
    expect(copieAction.manchesDuServeur().prendre(jeton)).toEqual({ carte, estVraie: false }); // …une seule table de jeu
  });
});
