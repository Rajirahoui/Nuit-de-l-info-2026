// Zone du musée 3D : Galerie Numérique, ex-Communication & Fabrication (#75).
// Portée de la maquette V10 ; la tâche indiquée la branche sur le plan du musée (plan/types.ts).
import * as THREE from "three";

/** Construit la zone dans la scène ; reçoit le moteur commun (`Atelier`), rend ce que la boucle anime. */
export async function construire(a) {
  const { M, add, ceiling, extraCircles, extraRects, floor, hang, inv, place, plant, scene, sign, strip, textCanvas, wall, worldUV } = a;
  /* ===== COMMUNICATION & FABRICATION (nord-est) : galerie blanche contemporaine ===== */
  {
    const CH = 6.2;
    floor(M.oakFloor, 10, -28, 26, -10.4);
    ceiling(new THREE.MeshStandardMaterial({ color: "#F4F3F0", roughness: 0.95 }), 10, -28, 26, -10.4, CH);
    wall(10, -28, 26, -28, CH, M.comm); wall(10, -10.4, 26, -10.4, CH, M.comm); wall(26, -28, 26, -10.4, CH, M.comm); wall(10, -28, 10, -14, CH, M.comm, M.damask);
    [[10, -28, 26, -28, [0, 1]], [10, -10.4, 26, -10.4, [0, -1]], [26, -28, 26, -10.4, [-1, 0]], [10, -28, 10, -13.3, [1, 0]]].forEach(([x1, z1, x2, z2, n]) => strip(x1, z1, x2, z2, n, 0.05, 0.1, 0.02, M.black));
    for (let x = 12; x <= 24; x += 4) add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 17), M.black), x, CH - 0.03, -19.2);
    for (let x = 12; x <= 24; x += 4) for (let z = -26; z <= -12; z += 3.5) add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.2, 14), M.black), { rotation: new THREE.Euler(0.5, 0, 0) }), x, CH - 0.15, z);
    // cloison centrale double face
    add(new THREE.Mesh(worldUV(new THREE.BoxGeometry(0.3, 3.4, 6)), M.comm), 18, 1.7, -19.2); extraRects.push([17.6, -22.4, 18.4, -16.0]);
    const cm = { style: "mat" };
    hang(inv("cobot"), "N", 14.0, -28, 2.6, 2.2, 1.47, cm);
    hang(inv("imprimante3d"), "N", 22.0, -28, 2.75, 1.2, 1.6, { style: "matoak" });
    hang(inv("drone"), "E", 26, -24, 2.6, 2.1, 1.4, cm);
    hang(inv("raspberrypi"), "E", 26, -18.4, 2.6, 2.0, 1.33, { style: "matoak" });
    hang(inv("antenne5g"), "E", 26, -13.4, 2.6, 2.0, 1.5, cm);
    hang(inv("liseuse"), "E", 18, -19.2, 2.55, 1.9, 1.27, { style: "matoak", offset: 0.16, stand: 2.4 });
    hang(inv("montreconnectee"), "W", 18, -19.2, 2.45, 1.2, 1.4, { ...cm, offset: 0.16, stand: 2.4 });
    sign(textCanvas([{ text: "COMMUNICATION & FABRICATION", font: '700 64px "Inter", system-ui, sans-serif', color: "#1C1917", y: 64, spacing: "6px" }], 1600, 128), 5.4, 0.43, 18, 3.6, -10.56, Math.PI, { metalness: 0 });
    const benchMat = new THREE.MeshStandardMaterial({ color: "#2B2B2B", roughness: 0.5 });
    [[14, -19.2], [22, -19.2]].forEach(([x, z]) => { add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 1.8), M.leather), x, 0.44, z); [-0.7, 0.7].forEach((dz) => add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.38, 0.05), benchMat), x, 0.19, z + dz)); extraRects.push([x - 0.35, z - 1.0, x + 0.35, z + 1.0]); });
    [[14, -17], [14, -21.5], [22, -17], [22, -21.5]].forEach(([x, z]) => { const pl = new THREE.PointLight("#FFF4E6", 15, 11, 2); pl.position.set(x, CH - 0.6, z); scene.add(pl); });
    if (plant) [[10.9, -27.2], [25.2, -27.2], [25.2, -11.2]].forEach(([x, z]) => { const p3 = plant.clone(); p3.scale.multiplyScalar(1.4); p3.position.set(x, 0, z); scene.add(p3); extraCircles.push([x, z, 0.5]); });
  }

  return {};
}
