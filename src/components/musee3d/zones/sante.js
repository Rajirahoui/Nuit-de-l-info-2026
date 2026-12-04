// Zone du musée 3D : Aile Santé (#75).
// Portée de la maquette V10 ; la tâche indiquée la branche sur le plan du musée (plan/types.ts).
import * as THREE from "three";

/** Construit la zone dans la scène ; reçoit le moteur commun (`Atelier`), rend ce que la boucle anime. */
export async function construire(a) {
  const { M, add, bust, ceiling, floor, hang, inv, scene, strip, wall } = a;
  /* ===== AILE SANTÉ (nord) : galerie à colonnes, verrière, buste sous vitrine ===== */
  const SH = 6.2;
  M.marble.userData.tile = 3;
  floor(M.marble, -9, -34, 9, -14);
  [[-9, -34, 9, -30], [-9, -18, 9, -14], [-9, -30, -4, -18], [4, -30, 9, -18]].forEach(([a1, b1, a2, b2]) => ceiling(M.plaster, a1, b1, a2, b2, SH));
  ceiling(M.sky, -4, -30, 4, -18, SH - 0.02).userData.sky = true;
  const santeSky = new THREE.RectAreaLight("#FFF3E2", 1.3, 8, 12); santeSky.position.set(0, SH - 0.05, -24); santeSky.lookAt(0, 0, -24); scene.add(santeSky);
  wall(-9, -34, 9, -34, SH, M.sante); wall(-9, -34, -9, -14, SH, M.sante); wall(9, -34, 9, -14, SH, M.sante);
  [[-9, -34, 9, -34, [0, 1]], [-9, -34, -9, -14, [1, 0]], [9, -34, 9, -14, [-1, 0]], [-9, -14, -1.4, -14, [0, -1]], [1.4, -14, 9, -14, [0, -1]]].forEach(([x1, z1, x2, z2, n]) => { strip(x1, z1, x2, z2, n, 0.45, 0.9, 0.04, M.plaster); strip(x1, z1, x2, z2, n, 0.92, 0.06, 0.07, M.plaster); strip(x1, z1, x2, z2, n, SH - 0.2, 0.4, 0.2, M.plaster); });
  const stone = new THREE.MeshStandardMaterial({ color: "#E7E1D6", roughness: 0.5 });
  const colPos = []; for (const x of [-5.2, 5.2]) for (const z of [-17.5, -21.5, -26.5, -30.5]) colPos.push([x, z]);
  const shaft = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.34, SH - 0.6, 28), stone, colPos.length), base = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.3, 0.9), stone, colPos.length), cap = new THREE.InstancedMesh(new THREE.BoxGeometry(0.85, 0.3, 0.85), stone, colPos.length);
  const mtx = new THREE.Matrix4(); colPos.forEach(([x, z], i) => { shaft.setMatrixAt(i, mtx.makeTranslation(x, SH / 2, z)); base.setMatrixAt(i, mtx.makeTranslation(x, 0.15, z)); cap.setMatrixAt(i, mtx.makeTranslation(x, SH - 0.15, z)); });
  scene.add(shaft, base, cap);
  hang(inv("crispr"), "W", -9, -20, 2.75, 1.9, 1.9, { style: "ornate" });
  hang(inv("arn"), "W", -9, -28.5, 2.7, 2.4, 1.6, { style: "ornate" });
  hang(inv("pansement"), "E", 9, -20, 2.7, 2.3, 1.72, { style: "ornate" });
  hang(inv("voix"), "E", 9, -28.5, 2.7, 2.4, 1.4, { style: "black" });
  hang(inv("organe"), "N", -3.4, -34, 2.8, 2.1, 1.85, { style: "ornate" });
  hang(inv("alphafold"), "N", 3.4, -34, 2.85, 1.15, 1.7, { shape: "oval", style: "black" });
  add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 1.0), stone), 0, 0.55, -24);
  if (bust) { const b = bust.clone(); b.position.set(0, 1.1, -24); scene.add(b); }
  add(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), new THREE.MeshStandardMaterial({ color: "#DDEEFF", transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, depthWrite: false })), 0, 1.58, -24);
  [-18, -24, -30].forEach((z) => { const pl = new THREE.PointLight("#FFE6C4", 22, 14, 2); pl.position.set(0, SH - 0.8, z); scene.add(pl); });
  const heroS = new THREE.SpotLight("#FFE2B8", 30, 8, 0.35, 0.6, 2); heroS.position.set(0, SH - 0.3, -21.5); heroS.target.position.set(0, 1.4, -24); scene.add(heroS, heroS.target);

  return { colPos };
}
