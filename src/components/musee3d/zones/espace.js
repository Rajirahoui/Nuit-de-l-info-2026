// Zone du musée 3D : Aile Espace (#75).
// Portée de la maquette V10 ; la tâche indiquée la branche sur le plan du musée (plan/types.ts).
import * as THREE from "three";

/** Construit la zone dans la scène ; reçoit le moteur commun (`Atelier`), rend ce que la boucle anime. */
export async function construire(a) {
  const { M, V, ceiling, floor, hang, inv, place, rng, scene, strip, wall } = a;
  /* ===== AILE ESPACE & ÉNERGIE (sud) : salle de nuit, plafond étoilé, système solaire ===== */
  const EH = 7.2;
  floor(M.darkWood, -9, 8, 9, 30);
  ceiling(M.ceilBlack, -9, 8, 9, 30, EH);
  wall(-9, 30, 9, 30, EH, M.espace); wall(-9, 8, -9, 30, EH, M.espace); wall(9, 8, 9, 30, EH, M.espace);
  [[-9, 30, 9, 30, [0, -1]], [-9, 8, -9, 30, [1, 0]], [9, 8, 9, 30, [-1, 0]], [-9, 8, -1.4, 8, [0, 1]], [1.4, 8, 9, 8, [0, 1]]].forEach(([x1, z1, x2, z2, n]) => { strip(x1, z1, x2, z2, n, 0.05, 0.1, 0.03, M.black); strip(x1, z1, x2, z2, n, EH - 0.35, 0.04, 0.03, M.goldSmooth); });
  { const n = 900, pos = new Float32Array(n * 3), rs = rng(99); for (let i = 0; i < n; i++) { pos[i * 3] = -8.8 + rs() * 17.6; pos[i * 3 + 1] = EH - 0.03; pos[i * 3 + 2] = 8.2 + rs() * 21.6; } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: "#FFF6E0", size: 0.05, sizeAttenuation: true, fog: false }))); }
  const darkE = { dark: true, ceil: EH - 0.2, stand: 2.6, legacy: true };
  hang(inv("fusee"), "W", -9, 13.5, 2.6, 2.4, 1.62, { style: "gilt", ...darkE });
  hang(inv("jwst"), "W", -9, 24, 2.6, 2.4, 1.6, { style: "ornate", ...darkE });
  hang(inv("higgs"), "E", 9, 13.5, 2.6, 2.4, 1.54, { style: "black", ...darkE });
  hang(inv("fusion"), "E", 9, 24, 2.6, 2.2, 1.47, { style: "ornate", ...darkE });
  hang(inv("trounoir"), "S", -4, 30, 2.8, 1.7, 1.7, { shape: "round", style: "ornate", ...darkE });
  hang(inv("batterie"), "S", 4, 30, 2.7, 2.4, 1.35, { style: "wood", ...darkE });
  const orrery = new THREE.Group(); orrery.position.set(0, 0, 19); scene.add(orrery);
  orrery.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.9, 48), M.black), { position: V(0, 0.45, 0) }));
  orrery.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 12), M.goldSmooth), { position: V(0, 1.4, 0) }));
  const sunMat = new THREE.MeshStandardMaterial({ color: "#FFC46B", emissive: "#FFB347", emissiveIntensity: 2.4 });
  orrery.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.32, 40, 24), sunMat), { position: V(0, 1.95, 0) }));
  const orbits = [];
  [[0.75, 0.07, "#B9B4AA", 1.6], [1.15, 0.1, "#4F8FD8", 1.0], [1.55, 0.13, "#C8783E", 0.6]].forEach(([r, pr, col, sp], i) => { const o = new THREE.Group(); o.position.y = 1.95; o.rotation.x = 0.08 * (i + 1); orrery.add(o); o.add(place(new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 96), M.goldSmooth), { rotation: new THREE.Euler(Math.PI / 2, 0, 0) })); o.add(place(new THREE.Mesh(new THREE.SphereGeometry(pr, 24, 16), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })), { position: V(r, 0, 0) })); orbits.push([o, sp]); });
  const sunL = new THREE.PointLight("#FFC27A", 22, 12, 2); sunL.position.set(0, 1.95, 19); scene.add(sunL);
  [[-5, 19], [5, 19]].forEach(([x, z]) => { const pl = new THREE.PointLight("#9FB4FF", 9, 14, 2); pl.position.set(x, EH - 0.6, z); scene.add(pl); });

  return { orbits };
}
