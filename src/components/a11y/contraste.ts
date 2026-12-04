// Ratio de contraste WCAG 2 entre deux couleurs, pour vérifier les palettes dans les tests (#34).
// AA : 4,5 pour 1 (texte normal) ; AAA : 7 pour 1.

/** Couleurs du mode contraste renforcé, reprises telles quelles dans a11y.css. */
export const COULEURS_CONTRASTE = { fond: "#000000", texte: "#ffffff", lien: "#ffe14d", focus: "#5ee6ff" };

/**
 * Anneau de focus à deux tons de a11y.css (valeurs de repli de --foreground et --background) :
 * le contour sombre se voit sur les fonds clairs, l'anneau clair sur les fonds sombres.
 */
export const COULEURS_FOCUS = { contour: "#1c1917", anneau: "#fafaf9" };

function luminance(hex: string): number {
  const court = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(hex);
  const long = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  const parties = court ? court.slice(1).map((c) => c + c) : long?.slice(1);
  if (!parties) throw new Error(`Couleur illisible : ${hex}`);
  const [r, g, b] = parties.map((p) => {
    const c = Number.parseInt(p, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function ratioContraste(couleurA: string, couleurB: string): number {
  const [claire, foncee] = [luminance(couleurA), luminance(couleurB)].sort((x, y) => y - x);
  return (claire + 0.05) / (foncee + 0.05);
}
