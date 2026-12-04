import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { SCRIPT_PREFS_A11Y } from "./avant-affichage";
import { attributsA11y, CLE_STOCKAGE, lirePrefs } from "./preferences";

type Stockage = { getItem(cle: string): string | null };

/** Exécute le script comme le navigateur en lisant <head>, avec un faux stockage et un faux <html>. */
function executer(stockage: Stockage): Record<string, string> {
  const poses: Record<string, string> = {};
  const documentElement = {
    setAttribute: (nom: string, valeur: string) => {
      poses[nom] = valeur;
    },
  };
  runInNewContext(SCRIPT_PREFS_A11Y, { localStorage: stockage, document: { documentElement } });
  return poses;
}

const enregistre = (contenu: string | null): Stockage => ({ getItem: (cle) => (cle === CLE_STOCKAGE ? contenu : null) });

/** Ce que le panneau poserait pour le même stockage : les attributs non nuls de `attributsA11y(lirePrefs(...))`. */
function attendus(stockage: Stockage): Record<string, string> {
  const attributs = Object.entries(attributsA11y(lirePrefs(stockage)));
  return Object.fromEntries(attributs.filter((paire): paire is [string, string] => paire[1] !== null));
}

describe("script des préférences, avant le premier affichage", () => {
  it("est un texte constant qui lit la même clé que le panneau", () => {
    expect(SCRIPT_PREFS_A11Y).toContain(`localStorage.getItem("${CLE_STOCKAGE}")`);
    expect(SCRIPT_PREFS_A11Y).not.toContain("${");
    expect(SCRIPT_PREFS_A11Y).not.toContain("</");
  });

  it("pose sur <html> les attributs des préférences enregistrées", () => {
    const stockage = enregistre(JSON.stringify({ taille: "tres-grande", espacement: true, contraste: true, epure: true }));
    expect(executer(stockage)).toEqual({
      "data-a11y-taille": "tres-grande",
      "data-a11y-espacement": "oui",
      "data-a11y-contraste": "oui",
      "data-a11y-epure": "oui",
    });
  });

  it("ne pose rien pour les réglages par défaut, ni quand rien n'est enregistré", () => {
    expect(executer(enregistre(JSON.stringify({ taille: "normale", espacement: false, contraste: false, epure: false })))).toEqual({});
    expect(executer(enregistre(null))).toEqual({});
  });

  it("ne fait rien, sans erreur, pour un contenu abîmé", () => {
    for (const abime of ["pas du json", "{", '"texte"', "42", "null", "[]"]) expect(executer(enregistre(abime)), abime).toEqual({});
  });

  it("ne fait rien, sans erreur, quand le stockage du navigateur est bloqué", () => {
    const bloque: Stockage = {
      getItem: () => {
        throw new Error("stockage bloqué");
      },
    };
    expect(executer(bloque)).toEqual({});
  });

  it("ignore une valeur inventée, champ par champ, exactement comme le panneau", () => {
    const cas = [
      { taille: "grande" },
      { taille: "geante", contraste: true },
      { taille: "tres-grande", contraste: "oui", epure: 1 },
      { espacement: true, epure: true, autre: "x" },
      { taille: null, espacement: null },
      ["grande"],
    ];
    for (const prefs of cas) {
      const stockage = enregistre(JSON.stringify(prefs));
      expect(executer(stockage), JSON.stringify(prefs)).toEqual(attendus(stockage));
    }
    expect(executer(enregistre(JSON.stringify({ taille: "geante", contraste: true })))).toEqual({ "data-a11y-contraste": "oui" });
  });
});
