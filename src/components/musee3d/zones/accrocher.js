// Accroche les cadres du plan du musée (plan/types.ts) aux places d'une galerie (#75).

/**
 * `places` : une place par cadre, dans l'ordre du plan, `[mur, x, z, hauteur, largeur, hauteurCadre, options]`.
 * Une place sans cadre reste vide. Rend le nom de la salle de l'appli, sinon `secours`.
 */
export function accrocherCadres(a, zone, places, secours = "") {
  const plan = a.plan?.zones?.[zone];
  const cadres = plan?.cadres ?? [];
  places.forEach(([mur, x, z, y, w, h, options = {}], i) => {
    if (cadres[i]) a.hang(cadres[i], mur, x, z, y, w, h, options);
  });
  return plan?.nom || secours;
}
