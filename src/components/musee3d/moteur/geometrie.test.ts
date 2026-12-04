import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { regrouperFaces } from "./geometrie";

const materiau = (name: string) => new THREE.MeshBasicMaterial({ name });

/** Les triangles d'une plage de l'index, chacun écrit par ses sommets dans l'ordre d'origine. */
function triangles(geo: THREE.BufferGeometry, start = 0, count = geo.getIndex()?.count ?? 0): string[] {
  const index = geo.getIndex() as THREE.BufferAttribute;
  const liste: string[] = [];
  for (let i = start; i < start + count; i += 3) liste.push(`${index.getX(i)}-${index.getX(i + 1)}-${index.getX(i + 2)}`);
  return liste;
}
const tri = (liste: string[]) => [...liste].sort((a, b) => a.localeCompare(b));

describe("regrouper les faces d'un mur (#83)", () => {
  it("mur le long de x : les 5 faces côté salle en un groupe, la face du voisin en un autre, mêmes triangles", () => {
    const geo = new THREE.BoxGeometry(4, 3, 0.24);
    const avant = triangles(geo);
    const faceVoisin = triangles(geo, 30, 6);
    const [salle, voisin] = [materiau("salle"), materiau("voisin")];

    expect(regrouperFaces(geo, [salle, salle, salle, salle, salle, voisin])).toEqual([salle, voisin]);
    expect(geo.groups).toEqual([
      { start: 0, count: 30, materialIndex: 0 },
      { start: 30, count: 6, materialIndex: 1 },
    ]);
    expect(tri(triangles(geo))).toEqual(tri(avant));
    expect(triangles(geo, 30, 6)).toEqual(faceVoisin);
  });

  it("mur le long de z : la face du voisin, au milieu de l'index, passe à la fin ; 2 groupes au lieu de 6", () => {
    const geo = new THREE.BoxGeometry(0.24, 3, 4);
    const avant = triangles(geo);
    const faceVoisin = triangles(geo, 6, 6);
    const [salle, voisin] = [materiau("salle"), materiau("voisin")];

    expect(regrouperFaces(geo, [salle, voisin, salle, salle, salle, salle])).toEqual([salle, voisin]);
    expect(geo.groups).toEqual([
      { start: 0, count: 30, materialIndex: 0 },
      { start: 30, count: 6, materialIndex: 1 },
    ]);
    expect(tri(triangles(geo))).toEqual(tri(avant));
    expect(triangles(geo, 30, 6)).toEqual(faceVoisin);
  });

  it("même matériau des deux côtés : plus aucun groupe, un seul matériau, un seul appel", () => {
    const geo = new THREE.BoxGeometry(2, 3, 0.24);
    const avant = triangles(geo);
    const papier = materiau("papier peint");

    expect(regrouperFaces(geo, Array.from({ length: 6 }, () => papier))).toBe(papier);
    expect(geo.groups).toEqual([]);
    expect(triangles(geo)).toEqual(avant);
  });

  it("une géométrie sans index est laissée telle quelle", () => {
    const geo = new THREE.BoxGeometry().toNonIndexed();
    const [a, b] = [materiau("a"), materiau("b")];
    const materiaux = [a, a, a, a, a, b];

    expect(regrouperFaces(geo, materiaux)).toEqual(materiaux);
    expect(geo.groups).toHaveLength(6);
  });
});
