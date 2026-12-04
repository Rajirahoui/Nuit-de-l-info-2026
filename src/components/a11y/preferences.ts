// Préférences d'accessibilité du visiteur (#34) : taille du texte, espacement, contraste renforcé,
// lecture épurée. Gardées dans le navigateur du visiteur seulement ; la page marche sans stockage.
// Elles deviennent des attributs data-a11y-* sur <html>, que a11y.css traduit en styles.

export type Taille = "normale" | "grande" | "tres-grande";

export type PrefsA11y = { taille: Taille; espacement: boolean; contraste: boolean; epure: boolean };

export const PREFS_PAR_DEFAUT: PrefsA11y = { taille: "normale", espacement: false, contraste: false, epure: false };

export const CLE_STOCKAGE = "musee-a11y";

const TAILLES: readonly Taille[] = ["normale", "grande", "tres-grande"];

type Stockage = { getItem(cle: string): string | null; setItem(cle: string, valeur: string): void };

export function lirePrefs(stockage: Pick<Stockage, "getItem"> | null): PrefsA11y {
  try {
    const brut: unknown = JSON.parse(stockage?.getItem(CLE_STOCKAGE) ?? "null");
    if (!brut || typeof brut !== "object") return PREFS_PAR_DEFAUT;
    const p = brut as Record<string, unknown>;
    const oui = (v: unknown, defaut: boolean) => (typeof v === "boolean" ? v : defaut);
    return {
      taille: TAILLES.includes(p.taille as Taille) ? (p.taille as Taille) : PREFS_PAR_DEFAUT.taille,
      espacement: oui(p.espacement, PREFS_PAR_DEFAUT.espacement),
      contraste: oui(p.contraste, PREFS_PAR_DEFAUT.contraste),
      epure: oui(p.epure, PREFS_PAR_DEFAUT.epure),
    };
  } catch {
    return PREFS_PAR_DEFAUT;
  }
}

export function ecrirePrefs(stockage: Stockage | null, prefs: PrefsA11y): void {
  try {
    stockage?.setItem(CLE_STOCKAGE, JSON.stringify(prefs));
  } catch {
    // Stockage bloqué (navigation privée) : les choix valent pour la page en cours seulement.
  }
}

/** Attributs à poser sur <html> ; null = attribut à retirer (choix par défaut). */
export function attributsA11y(prefs: PrefsA11y): Record<string, string | null> {
  return {
    "data-a11y-taille": prefs.taille === "normale" ? null : prefs.taille,
    "data-a11y-espacement": prefs.espacement ? "oui" : null,
    "data-a11y-contraste": prefs.contraste ? "oui" : null,
    "data-a11y-epure": prefs.epure ? "oui" : null,
  };
}

type ElementHtml = { setAttribute(nom: string, valeur: string): void; removeAttribute(nom: string): void };

/** Pose ou retire les attributs data-a11y-* sur l'élément (en pratique <html>). */
export function appliquerA11y(prefs: PrefsA11y, element: ElementHtml): void {
  for (const [nom, valeur] of Object.entries(attributsA11y(prefs))) {
    if (valeur === null) element.removeAttribute(nom);
    else element.setAttribute(nom, valeur);
  }
}
