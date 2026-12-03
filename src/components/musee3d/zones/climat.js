// Zone du musée 3D : Galerie Climat (#75).
// Portée de la maquette V10 ; la tâche indiquée la branche sur le plan du musée (plan/types.ts).
import * as THREE from "three";

/** Construit la zone dans la scène ; reçoit le moteur commun (`Atelier`), rend ce que la boucle anime. */
export async function construire(a) {
  const { M, V, ceiling, extraCircles, floor, hang, inv, place, plant, scene, strip, wall } = a;
  /* ===== CLIMAT & MOBILITÉ (sud-ouest) : salle claire sous verrière, éolienne au centre ===== */
  {
    const KH = 6.5;
    floor(M.oakFloor, -26, 2.4, -10, 20);
    [[-26, 2.4, -10, 6], [-26, 16, -10, 20], [-26, 6, -22, 16], [-14, 6, -10, 16]].forEach(([a1, b1, a2, b2]) => ceiling(new THREE.MeshStandardMaterial({ color: "#F1F0EA", roughness: 0.95 }), a1, b1, a2, b2, KH));
    ceiling(M.sky, -22, 6, -14, 16, KH - 0.02).userData.sky = true;
    const kl = new THREE.RectAreaLight("#FFF6EA", 2.2, 8, 10); kl.position.set(-18, KH - 0.05, 11); kl.lookAt(-18, 0, 11); scene.add(kl);
    wall(-26, 2.4, -10, 2.4, KH, M.climat); wall(-26, 20, -10, 20, KH, M.climat); wall(-26, 2.4, -26, 20, KH, M.climat); wall(-10, 8, -10, 20, KH, M.damask, M.climat);
    [[-26, 2.4, -10, 2.4, [0, 1]], [-26, 20, -10, 20, [0, -1]], [-26, 2.4, -26, 20, [1, 0]], [-10, 2.4, -10, 3.7, [-1, 0]], [-10, 6.3, -10, 20, [-1, 0]]].forEach(([x1, z1, x2, z2, n]) => { strip(x1, z1, x2, z2, n, 0.06, 0.12, 0.02, M.oakFloor); strip(x1, z1, x2, z2, n, KH - 0.15, 0.25, 0.12, M.comm); });
    const km = { style: "matoak" };
    hang(inv("trainhydrogene"), "W", -26, 6.6, 2.6, 2.3, 1.53, km);
    hang(inv("captureco2"), "W", -26, 11.2, 2.6, 2.0, 1.5, { style: "mat" });
    hang(inv("eolienneenmer"), "W", -26, 15.8, 2.6, 2.3, 1.53, km);
    hang(inv("veloelectrique"), "S", -21.6, 20, 2.6, 2.0, 1.5, { style: "mat" });
    hang(inv("pompechaleur"), "S", -14.4, 20, 2.6, 2.1, 1.4, km);
    hang(inv("perovskite"), "N", -21.6, 2.4, 2.6, 1.8, 1.52, km);
    hang(inv("voitureelec"), "N", -14.4, 2.4, 2.6, 2.2, 1.36, { style: "mat" });
    // éolienne-maquette au centre (pales qui tournent)
    const turb = new THREE.Group(); turb.position.set(-18, 0, 11); scene.add(turb);
    const white = new THREE.MeshStandardMaterial({ color: "#F4F4F2", roughness: 0.35 });
    turb.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.5, 48), new THREE.MeshStandardMaterial({ color: "#D9D2C5", roughness: 0.6 })), { position: V(0, 0.25, 0) }));
    turb.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.11, 3.6, 24), white), { position: V(0, 2.3, 0) }));
    turb.add(place(new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.32, 6, 16), white), { position: V(0, 4.15, 0.02), rotation: new THREE.Euler(Math.PI / 2, 0, 0) }));
    const rotor = new THREE.Group(); rotor.position.set(0, 4.15, 0.24); turb.add(rotor);
    rotor.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), white));
    for (let k = 0; k < 3; k++) { const bl2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.025), white); bl2.geometry.translate(0, 0.82, 0); bl2.scale.set(1, 1, 1); const pv = new THREE.Group(); pv.rotation.z = (k * Math.PI * 2) / 3; pv.add(bl2); rotor.add(pv); }
    window.__rotor = rotor;
    if (plant) [[-24.8, 3.4, 1.8], [-11.2, 3.2, 1.6], [-24.8, 19.0, 2.2], [-11.2, 19.0, 2.0], [-16.2, 9.2, 1.0], [-19.8, 12.8, 1.0], [-19.8, 9.2, 1.1], [-16.2, 12.8, 1.1]].forEach(([x, z, sc]) => { const p4 = plant.clone(); p4.scale.multiplyScalar(sc); p4.position.set(x, 0, z); scene.add(p4); extraCircles.push([x, z, 0.5]); });
    [[-22, 11], [-14, 11]].forEach(([x, z]) => { const pl = new THREE.PointLight("#FFF6EA", 12, 12, 2); pl.position.set(x, KH - 0.6, z); scene.add(pl); });
    extraCircles.push([-18, 11, 1.25]);
  }

  return {};
}
