// Le cylindre de la roulette, dessiné sur un canvas 1024 × 1024 : la même image sur la roulette de la salle de jeu 3D
// et sur l'écran du jeu (#117). Case i = numéro i, dans l'ordre ; 0 vert, impairs rouges, pairs noirs (voir lib/jeux/roulette).

export const COULEURS_CASE = { vert: "#0F6B3A", rouge: "#9A1B1B", noir: "#151210" };

/** Couleur de la case n sur ce cylindre. */
export function couleurCase(n) {
  if (n === 0) return "vert";
  return n % 2 ? "rouge" : "noir";
}

/** Dessine le cylindre (37 cases numérotées, moyeu, filets dorés) sur le contexte 2D d'un canvas 1024 × 1024. */
export function dessinerCylindre(g) {
  g.fillStyle = "#4A2A14"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 37; i++) {
    const a0 = (i / 37) * Math.PI * 2, a1 = ((i + 1) / 37) * Math.PI * 2;
    g.beginPath(); g.moveTo(512, 512); g.arc(512, 512, 500, a0, a1); g.closePath(); g.fillStyle = COULEURS_CASE[couleurCase(i)]; g.fill();
    g.save(); g.translate(512, 512); g.rotate((a0 + a1) / 2); g.fillStyle = "#F4EFE7"; g.font = '700 30px "Inter", sans-serif'; g.textAlign = "center"; g.fillText(String(i), 455, 10); g.restore();
  }
  g.beginPath(); g.arc(512, 512, 380, 0, 7); g.fillStyle = "#5A3418"; g.fill(); g.beginPath(); g.arc(512, 512, 300, 0, 7); g.fillStyle = "#3B220F"; g.fill();
  g.strokeStyle = "#C9A227"; g.lineWidth = 8; [500, 420, 380].forEach((rr) => { g.beginPath(); g.arc(512, 512, rr, 0, 7); g.stroke(); });
}

/** L'angle (radians, sens du dessin) du milieu de la case n : l'écran tourne le cylindre pour l'amener sous le repère. */
export function angleCase(n) {
  return ((n + 0.5) / 37) * Math.PI * 2;
}
