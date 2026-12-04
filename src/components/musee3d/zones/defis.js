// Zone du musée 3D : Salle des défis (#79).
// Portée de la maquette V10 ; les cadres viennent du plan du musée (plan/types.ts).
import * as THREE from "three";
import { accrocherCadres } from "./accrocher.js";

/** Construit la zone dans la scène ; reçoit le moteur commun (`Atelier`), rend ce que la boucle anime. */
export async function construire(a) {
  const { M, add, blockers, ceiling, floor, scene, sign, strip, textCanvas, wall, worldUV } = a;
  /* ===== SALLE DES DÉFIS : galerie sombre ===== */
  const DH = 4.8;
  floor(M.darkWood, -22, -10, -10, 2);
  ceiling(M.ceilBlack, -22, -10, -10, 2, DH);
  wall(-22, -10, -10, -10, DH, M.charcoal);
  wall(-22, 2, -10, 2, DH, M.charcoal);
  wall(-22, -10, -22, 2, DH, M.charcoal);
  [[-22, -10, -10, -10, [0, 1]], [-22, 2, -10, 2, [0, -1]], [-22, -10, -22, 2, [1, 0]], [-10, -10, -10, -6, [-1, 0]], [-10, -2, -10, 2, [-1, 0]]].forEach(([x1, z1, x2, z2, n]) => strip(x1, z1, x2, z2, n, 0.05, 0.1, 0.03, M.black));
  // rails d'éclairage au plafond
  for (let z = -8; z <= 0; z += 2.7) add(new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.04, 0.05), M.black), -16, DH - 0.06, z);
  // cloison centrale avec liseré lumineux au pied
  add(new THREE.Mesh(worldUV(new THREE.BoxGeometry(0.3, 3.4, 5)), M.partition), -16.5, 1.7 + 0.06, -4).userData.part = true;
  blockers.push(scene.children[scene.children.length - 1]);
  [-16.66, -16.34].forEach((x) => add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 4.9), M.led), x, 0.03, -4));
  const ledGlow = new THREE.PointLight("#DDE8FF", 4, 3, 2); ledGlow.position.set(-16.5, 0.2, -4); scene.add(ledGlow);
  // un cadre par défi, dans l'ordre du plan : greenskill, mcp, ux, tps, cameleon
  const darkOpts = { dark: true, ceil: DH - 0.12, stand: 2.4 };
  accrocherCadres(a, "defis", [
    ["N", -16, -10, 2.0, 2.0, 1.5, darkOpts],
    ["W", -22, -4, 2.0, 2.0, 1.5, darkOpts],
    ["W", -16.5, -4, 1.9, 2.0, 1.5, { ...darkOpts, offset: 0.16, stand: 2.6 }],
    ["S", -16, 2, 2.0, 2.0, 1.5, darkOpts],
    ["E", -16.5, -4, 1.9, 2.0, 1.5, { ...darkOpts, offset: 0.16, stand: 2.2 }],
  ]);
  sign(textCanvas([{ text: "SALLE DES DÉFIS", font: '700 96px "Fraunces", Georgia, serif', color: "#E8E2D6", y: 80, spacing: "8px" }, { text: "Nuit de l’Info 2026 · EPSI Lille", font: '500 40px "Inter", system-ui, sans-serif', color: "#A8A29E", y: 170 }], 1600, 220), 2.9, 0.4, -16, 3.75, -9.86, 0, { metalness: 0 });
  const defisFill = new THREE.HemisphereLight("#B8B4C8", "#120E0C", 0.12); defisFill.position.set(-16, DH, -4); scene.add(defisFill);

  return {};
}
