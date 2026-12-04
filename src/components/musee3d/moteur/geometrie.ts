// Moins d'appels de dessin pour le musée 3D (#83) : sur téléphone, c'est leur nombre qui limite les images par seconde.
import type { BufferGeometry, Material } from "three";

/**
 * Une boîte (un mur) a 6 faces, et three.js dessine chaque groupe de faces à part : 6 appels de dessin par mur.
 * Les faces de même matériau sont mises bout à bout dans l'index et ne forment plus qu'un groupe : un appel par matériau.
 * Rend le matériau s'il n'y en a qu'un, sinon les matériaux distincts, dans l'ordre de leur première face.
 * Sans index, la géométrie est laissée telle quelle.
 */
export function regrouperFaces(geo: BufferGeometry, materiaux: readonly Material[]): Material | Material[] {
  const distincts = [...new Set(materiaux)];
  if (distincts.length === 1) {
    geo.clearGroups();
    return distincts[0];
  }
  const index = geo.getIndex();
  if (!index) return [...materiaux];
  const ordre: number[] = [];
  const groupes = distincts.map((materiau, materialIndex) => {
    const start = ordre.length;
    for (const g of geo.groups) {
      if (materiaux[g.materialIndex ?? 0] !== materiau) continue;
      for (let i = g.start; i < g.start + g.count; i++) ordre.push(index.getX(i));
    }
    return { start, count: ordre.length - start, materialIndex };
  });
  geo.setIndex(ordre);
  geo.clearGroups();
  for (const g of groupes) geo.addGroup(g.start, g.count, g.materialIndex);
  return distincts;
}
