import { describe, expect, it } from "vitest";
import { appliquerA11y, attributsA11y, CLE_STOCKAGE, ecrirePrefs, lirePrefs, PREFS_PAR_DEFAUT } from "./preferences";

function stockage(contenu: Record<string, string> = {}) {
  return {
    contenu,
    getItem: (cle: string) => contenu[cle] ?? null,
    setItem: (cle: string, valeur: string) => {
      contenu[cle] = valeur;
    },
  };
}

const casse = {
  getItem: () => {
    throw new Error("stockage bloqué");
  },
  setItem: () => {
    throw new Error("stockage bloqué");
  },
};

describe("lirePrefs", () => {
  it("donne les préférences par défaut quand rien n'est enregistré", () => {
    expect(lirePrefs(stockage())).toEqual(PREFS_PAR_DEFAUT);
    expect(PREFS_PAR_DEFAUT).toEqual({ taille: "normale", espacement: false, contraste: false, epure: false });
  });

  it("relit les préférences enregistrées", () => {
    const enregistre = { taille: "grande", espacement: true, contraste: true, epure: false };
    expect(lirePrefs(stockage({ [CLE_STOCKAGE]: JSON.stringify(enregistre) }))).toEqual(enregistre);
  });

  it("ignore une valeur abîmée ou inventée, champ par champ", () => {
    expect(lirePrefs(stockage({ [CLE_STOCKAGE]: "pas du json" }))).toEqual(PREFS_PAR_DEFAUT);
    expect(lirePrefs(stockage({ [CLE_STOCKAGE]: JSON.stringify({ taille: "geante", contraste: "oui", epure: true }) }))).toEqual({
      ...PREFS_PAR_DEFAUT,
      epure: true,
    });
  });

  it("marche sans stockage (navigation privée, stockage bloqué)", () => {
    expect(lirePrefs(null)).toEqual(PREFS_PAR_DEFAUT);
    expect(lirePrefs(casse)).toEqual(PREFS_PAR_DEFAUT);
  });
});

describe("ecrirePrefs", () => {
  it("enregistre les préférences, et ne plante pas si le stockage est bloqué", () => {
    const s = stockage();
    ecrirePrefs(s, { ...PREFS_PAR_DEFAUT, contraste: true });
    expect(lirePrefs(s).contraste).toBe(true);
    expect(() => ecrirePrefs(casse, PREFS_PAR_DEFAUT)).not.toThrow();
    expect(() => ecrirePrefs(null, PREFS_PAR_DEFAUT)).not.toThrow();
  });
});

describe("attributsA11y", () => {
  it("ne pose aucun attribut avec les préférences par défaut", () => {
    expect(attributsA11y(PREFS_PAR_DEFAUT)).toEqual({
      "data-a11y-taille": null,
      "data-a11y-espacement": null,
      "data-a11y-contraste": null,
      "data-a11y-epure": null,
    });
  });

  it("traduit chaque choix en attribut posé sur la page", () => {
    expect(attributsA11y({ taille: "tres-grande", espacement: true, contraste: true, epure: true })).toEqual({
      "data-a11y-taille": "tres-grande",
      "data-a11y-espacement": "oui",
      "data-a11y-contraste": "oui",
      "data-a11y-epure": "oui",
    });
  });
});

describe("appliquerA11y", () => {
  function element() {
    const attributs: Record<string, string> = {};
    return {
      attributs,
      setAttribute: (nom: string, valeur: string) => {
        attributs[nom] = valeur;
      },
      removeAttribute: (nom: string) => {
        delete attributs[nom];
      },
    };
  }

  it("pose les attributs choisis, puis les retire quand on revient aux réglages par défaut", () => {
    const html = element();
    appliquerA11y({ taille: "grande", espacement: false, contraste: true, epure: false }, html);
    expect(html.attributs).toEqual({ "data-a11y-taille": "grande", "data-a11y-contraste": "oui" });

    appliquerA11y(PREFS_PAR_DEFAUT, html);
    expect(html.attributs).toEqual({});
  });
});
