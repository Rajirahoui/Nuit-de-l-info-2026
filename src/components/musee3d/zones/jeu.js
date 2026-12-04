// Zone du musée 3D : Salle de jeu (#77) : roulette, machines à sous, blackjack, Roue du Temps, course, croupiers.
// Portée de la maquette V10 ; la tâche indiquée la branche sur le plan du musée (plan/types.ts).
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as THREE from "three";
import { cibleJeu } from "./jeux.js";

/** Construit la zone dans la scène ; reçoit le moteur commun (`Atelier`), rend ce que la boucle anime. */
export async function construire(a) {
  const { M, V, add, alea, canvas, casinoCircles, ceiling, extraCircles, extraRects, floor, floors, isTouch, markClick, model, place, reduceMotion, rng, scene, sign, strip, tex, textCanvas, wall } = a;
  const course = cibleJeu(a, "course"), blackjack = cibleJeu(a, "blackjack"), jackpot = cibleJeu(a, "jackpot"), bluff = cibleJeu(a, "bluff");
  // roulette géante (casino) : la Roue du Temps (#36) est abandonnée, elle mène à la course
  const roul = new THREE.Group(); roul.position.set(-18, 0, -19.4); scene.add(roul);
  roul.add(place(new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.95, 64), [M.wainscot, M.black, M.black]), { position: V(0, 0.475, 0) }));
  roul.add(place(new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.05, 12, 96), M.goldSmooth), { position: V(0, 0.95, 0), rotation: new THREE.Euler(Math.PI / 2, 0, 0) }));
  const wheelC = canvas(1024, 1024), wg = wheelC.getContext("2d");
  wg.fillStyle = "#4A2A14"; wg.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 37; i++) { const a0 = (i / 37) * Math.PI * 2, a1 = ((i + 1) / 37) * Math.PI * 2; wg.beginPath(); wg.moveTo(512, 512); wg.arc(512, 512, 500, a0, a1); wg.closePath(); wg.fillStyle = i === 0 ? "#0F6B3A" : i % 2 ? "#9A1B1B" : "#151210"; wg.fill(); wg.save(); wg.translate(512, 512); wg.rotate((a0 + a1) / 2); wg.fillStyle = "#F4EFE7"; wg.font = '700 30px "Inter", sans-serif'; wg.textAlign = "center"; wg.fillText(String(i), 455, 10); wg.restore(); }
  wg.beginPath(); wg.arc(512, 512, 380, 0, 7); wg.fillStyle = "#5A3418"; wg.fill(); wg.beginPath(); wg.arc(512, 512, 300, 0, 7); wg.fillStyle = "#3B220F"; wg.fill();
  wg.strokeStyle = "#C9A227"; wg.lineWidth = 8; [500, 420, 380].forEach((rr) => { wg.beginPath(); wg.arc(512, 512, rr, 0, 7); wg.stroke(); });
  const wheelTex = tex(wheelC); wheelTex.wrapS = wheelTex.wrapT = THREE.ClampToEdgeWrapping;
  const wheel = place(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.12, 96), [M.goldSmooth, new THREE.MeshStandardMaterial({ map: wheelTex, roughness: 0.3, metalness: 0.1 }), M.goldSmooth]), { position: V(0, 1.01, 0) }); roul.add(wheel);
  const spindle = new THREE.Group(); spindle.position.y = 1.07; roul.add(spindle);
  spindle.add(place(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 24), M.goldSmooth), { position: V(0, 0.21, 0) }));
  for (let k = 0; k < 4; k++) spindle.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 10), M.goldSmooth), { position: V(0, 0.3, 0), rotation: new THREE.Euler(0, (k * Math.PI) / 4, Math.PI / 2) }));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 16), M.white); roul.add(ball);
  const posts = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, x = Math.cos(a) * 2.5, z = Math.sin(a) * 2.5; posts.push([x, z]); const p = new THREE.Group(); p.position.set(x, 0, z); roul.add(p); p.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 24), M.goldSmooth), { position: V(0, 0.02, 0) })); p.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 12), M.goldSmooth), { position: V(0, 0.5, 0) })); p.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), M.goldSmooth), { position: V(0, 0.99, 0) })); }
  for (let i = 0; i < 10; i++) { if (i === 2) continue; const [x1, z1] = posts[i], [x2, z2] = posts[(i + 1) % 10]; roul.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(x1, 0.92, z1), V((x1 + x2) / 2, 0.62, (z1 + z2) / 2), V(x2, 0.92, z2)), 16, 0.025, 8), M.velvet)); }
  const roulSpot = new THREE.SpotLight("#FFDDA8", 55, 11, 0.4, 0.55, 2); roulSpot.position.set(-18, 5.8, -19.4); if (!isTouch) { roulSpot.castShadow = true; roulSpot.shadow.mapSize.set(1024, 1024); roulSpot.shadow.bias = -0.0004; roulSpot.shadow.radius = 4; } roulSpot.target.position.set(-18, 1, -19.4); scene.add(roulSpot, roulSpot.target);
  const plaque = sign(textCanvas([{ text: "CASINO DES INVENTIONS", font: '700 60px "Inter", system-ui, sans-serif', color: "#D4AF37", y: 50, spacing: "12px" }, { text: "Mise tes cartes · aucun argent réel", font: '500 40px "Inter", system-ui, sans-serif', color: "#EDE6DA", y: 112 }], 1400, 150, { bg: "#1A1210" }), 2.9, 0.31, -18, 0.01, -16.2, 0, { metalness: 0.2, transparent: false });
  plaque.rotation.set(-Math.PI / 2, 0, 0);
  markClick(roul, course);

  /* ===== GRAND SALON enrichi : machines à sous, blackjack, Roue du Temps, tapis, lustre ===== */
  const chrome = new THREE.MeshStandardMaterial({ color: "#E4E4E4", metalness: 1, roughness: 0.13 });
  const lacRed = new THREE.MeshStandardMaterial({ color: "#5E0D16", metalness: 0.35, roughness: 0.27 });
  const redLeather = new THREE.MeshStandardMaterial({ color: "#6E1018", roughness: 0.5 });
  function stool(g, x, z, h = 0.72) {
    g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.03, 32), chrome), { position: V(x, 0.015, z) }));
    g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, h - 0.06, 12), chrome), { position: V(x, (h - 0.06) / 2, z) }));
    g.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 8, 32), chrome), { position: V(x, 0.3, z), rotation: new THREE.Euler(Math.PI / 2, 0, 0) }));
    g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.09, 32), redLeather), { position: V(x, h, z) }));
  }
  // --- machines à sous « Jackpot de parcours » ---
  const slots = [];
  function reelTex(seed) {
    const c = canvas(128, 512), g = c.getContext("2d"), syms = ["2007", "7", "2031", "♦", "2046", "★", "2012", "☾"];
    g.fillStyle = "#F7F2E6"; g.fillRect(0, 0, 128, 512); g.textAlign = "center"; g.textBaseline = "middle";
    syms.forEach((sy, i) => { g.fillStyle = sy === "2046" ? "#B8860B" : i % 2 ? "#9A1B1B" : "#1E1B4B"; g.font = sy.length > 1 ? '700 38px "Fraunces", Georgia, serif' : '700 52px "Fraunces", Georgia, serif'; g.fillText(sy, 64, 32 + i * 64); g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, i * 64 + 63, 128, 1); });
    const t = tex(c); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3 / 8); t.offset.y = (seed % 8) / 8; return t;
  }
  const marqueeC = canvas(512, 512), mq = marqueeC.getContext("2d"); { const gr = mq.createRadialGradient(256, 256, 20, 256, 256, 256); gr.addColorStop(0, "#FFE7A0"); gr.addColorStop(0.6, "#C9302C"); gr.addColorStop(1, "#5E0D16"); mq.fillStyle = gr; mq.fillRect(0, 0, 512, 512); mq.fillStyle = "#FFF6D8"; mq.textAlign = "center"; mq.textBaseline = "middle"; mq.font = '700 92px "Fraunces", Georgia, serif'; mq.fillText("JACKPOT", 256, 300); mq.font = '700 54px "Inter", sans-serif'; mq.fillText("2046", 256, 390); }
  const marqueeMat = new THREE.MeshStandardMaterial({ map: tex(marqueeC), emissive: "#FFFFFF", emissiveMap: tex(marqueeC), emissiveIntensity: 0.55, roughness: 0.3 });
  const bellyC = canvas(512, 160), bl = bellyC.getContext("2d"); bl.fillStyle = "#1E1B4B"; bl.fillRect(0, 0, 512, 160); bl.strokeStyle = "#D4AF37"; bl.lineWidth = 4; bl.strokeRect(8, 8, 496, 144); bl.fillStyle = "#F5B301"; bl.textAlign = "center"; bl.font = '700 40px "Fraunces", Georgia, serif'; bl.fillText("Jackpot de parcours", 256, 66); bl.fillStyle = "#E0E7FF"; bl.font = '500 26px "Inter", sans-serif'; bl.fillText("Trois années alignées : une salle t’attend", 256, 116);
  const bellyMat = new THREE.MeshBasicMaterial({ map: tex(bellyC) });
  const bulbOn = new THREE.MeshStandardMaterial({ color: "#FFF1C8", emissive: "#FFD27A", emissiveIntensity: 3 }), bulbOff = new THREE.MeshStandardMaterial({ color: "#FFF1C8", emissive: "#FFD27A", emissiveIntensity: 0.4 });
  function slotMachine(x, z, ry, i) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.9, 0.62), lacRed), { position: V(0, 0.45, 0) }));
    g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.04, 0.66), chrome), { position: V(0, 0.92, 0) }));
    g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.18), M.black), { position: V(0, 0.97, 0.2) }));
    ["#E5484D", "#F5B301", "#3FA34D", "#F4F4F4"].forEach((c, k) => g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 20), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6 })), { position: V(-0.24 + k * 0.16, 1.01, 0.22) })));
    g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.82, 0.5), lacRed), { position: V(0, 1.41, -0.06) }));
    g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.02), M.black), { position: V(0, 1.47, 0.195) }));
    const reels = [0, 1, 2].map((k) => { const t = reelTex(i * 3 + k * 2 + 1); g.add(place(new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.3), new THREE.MeshBasicMaterial({ map: t, color: "#E8E2D6" })), { position: V(-0.19 + k * 0.19, 1.47, 0.207) })); return t; });
    g.add(place(new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.008), new THREE.MeshBasicMaterial({ color: "#E5484D" })), { position: V(0, 1.47, 0.209) }));
    g.add(place(new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.36), new THREE.MeshStandardMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0.3, depthWrite: false })), { position: V(0, 1.47, 0.212) }));
    [[0, 1.665, 0.66, 0.022], [0, 1.275, 0.66, 0.022]].forEach(([bx, by, bw, bh]) => g.add(place(new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.03), chrome), { position: V(bx, by, 0.205) })));
    [-0.32, 0.32].forEach((bx) => g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.41, 0.03), chrome), { position: V(bx, 1.47, 0.205) })));
    g.add(place(new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.19), bellyMat), { position: V(0, 1.14, 0.191) }));
    g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.5, 40), [lacRed, marqueeMat, lacRed]), { position: V(0, 1.84, -0.06), rotation: new THREE.Euler(Math.PI / 2, 0, 0) }));
    const bA = [], bB = []; for (let k = 0; k <= 12; k++) { const a = (k / 12) * Math.PI, b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), k % 2 ? bulbOn : bulbOff); b.position.set(Math.cos(a) * 0.41, 1.84 + Math.sin(a) * 0.41, 0.2); g.add(b); (k % 2 ? bA : bB).push(b); }
    g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 20), chrome), { position: V(0.42, 1.12, 0.05), rotation: new THREE.Euler(0, 0, Math.PI / 2) }));
    g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 12), chrome), { position: V(0.46, 1.36, 0.05), rotation: new THREE.Euler(0.15, 0, 0) }));
    g.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.048, 20, 14), new THREE.MeshStandardMaterial({ color: "#C0141E", roughness: 0.2, metalness: 0.1 })), { position: V(0.46, 1.61, 0.09) }));
    g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.13), chrome), { position: V(0, 0.3, 0.36) }));
    g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.1), M.black), { position: V(0, 0.335, 0.36) }));
    [-0.395, 0.395].forEach((bx) => g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.86, 0.02), chrome), { position: V(bx, 0.93, 0.31) })));
    stool(g, 0, 0.8);
    markClick(g, jackpot);
    slots.push({ reels, bA, bB, spin: 0, timer: 2 + i * 2.7, k: i });
    const wx = x + Math.sin(ry) * 0.4, wz = z + Math.cos(ry) * 0.4; casinoCircles.push([wx, wz, 0.8]);
  }
  [-24.4, -23.1, -21.8, -20.5, -19.2].forEach((z, i) => slotMachine(-25.45, z, Math.PI / 2, i));

  // --- table « Blackjack des dates » ---
  {
    const g = new THREE.Group(); g.position.set(-14.2, 0, -26.75); scene.add(g);
    const fc = canvas(1024, 512), f2 = fc.getContext("2d"), fr = rng(77);
    f2.fillStyle = "#0E4D2E"; f2.fillRect(0, 0, 1024, 512);
    for (let k = 0; k < 9000; k++) { f2.fillStyle = `rgba(${fr() > 0.5 ? "255,255,255" : "0,0,0"},${fr() * 0.05})`; f2.fillRect(fr() * 1024, fr() * 512, 1.5, 1.5); }
    f2.strokeStyle = "#D4AF37"; f2.lineWidth = 3; f2.beginPath(); f2.arc(512, 512, 430, Math.PI, 2 * Math.PI); f2.stroke(); f2.beginPath(); f2.arc(512, 512, 250, Math.PI, 2 * Math.PI); f2.stroke();
    f2.fillStyle = "#E9D9A6"; f2.textAlign = "center"; f2.font = '700 34px "Fraunces", Georgia, serif'; f2.fillText("BLACKJACK DES DATES", 512, 330); f2.font = '500 22px "Inter", sans-serif'; f2.fillText("La banque tire jusqu’à 16 · Plus proche de 2046 gagne", 512, 368);
    for (let k = 0; k < 5; k++) { const a = Math.PI + ((k + 0.5) / 5) * Math.PI; f2.strokeStyle = "#E9D9A6"; f2.lineWidth = 3; f2.beginPath(); f2.arc(512 + Math.cos(a) * 340, 512 + Math.sin(a) * 340, 42, 0, 7); f2.stroke(); }
    const felt = tex(fc); felt.wrapS = felt.wrapT = THREE.ClampToEdgeWrapping; felt.repeat.set(1 / 2.5, 1 / 1.25); felt.offset.set(0.5, 0);
    const shp = new THREE.Shape(); shp.moveTo(1.25, 0); shp.absarc(0, 0, 1.25, 0, Math.PI, false); shp.lineTo(1.25, 0);
    const top = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: 0.05, bevelEnabled: false, curveSegments: 64 }), [new THREE.MeshStandardMaterial({ map: felt, roughness: 0.95 }), M.wainscot]);
    top.rotation.x = Math.PI / 2; top.position.y = 0.8; g.add(top);
    const arc = []; for (let k = 0; k <= 48; k++) { const a = (k / 48) * Math.PI; arc.push(V(Math.cos(a) * 1.27, 0.805, Math.sin(a) * 1.27)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 96, 0.06, 14), M.leather));
    g.add(place(new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.07, 0.14), M.wainscot), { position: V(0, 0.78, -0.05) }));
    g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.74, 24), M.black), { position: V(0, 0.38, 0.45) }));
    g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.04, 32), M.black), { position: V(0, 0.02, 0.45) }));
    g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.17), M.black), { position: V(0, 0.835, 0.12) }));
    const chipCols = ["#C0141E", "#1F4FA8", "#2E7D32", "#111111", "#F2F2F2", "#B8860B"], chipGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.0045, 20), stacks = [];
    chipCols.forEach((c, k) => { for (let n = 0; n < 14; n++) stacks.push([-0.25 + k * 0.1, 0.86 + n * 0.0047, 0.12, c]); });
    for (let k = 0; k < 5; k++) { const a = ((k + 0.5) / 5) * Math.PI, cx = -Math.cos(a) * 0.83, cz = Math.sin(a) * 0.83, nn = 2 + ((k * 3) % 5); for (let n = 0; n < nn; n++) stacks.push([cx, 0.802 + n * 0.0047, cz, chipCols[(k + n) % 6]]); }
    chipCols.forEach((c) => { const list = stacks.filter((q) => q[3] === c), im = new THREE.InstancedMesh(chipGeo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }), list.length); list.forEach(([cx, cy, cz], n) => im.setMatrixAt(n, new THREE.Matrix4().makeTranslation(cx, cy, cz))); g.add(im); });
    const cardC = canvas(64, 90), cc2 = cardC.getContext("2d"); cc2.fillStyle = "#FAFAF7"; cc2.fillRect(0, 0, 64, 90); cc2.fillStyle = "#9A1B1B"; cc2.font = '700 18px "Fraunces", serif'; cc2.fillText("20", 5, 20); cc2.font = '700 28px "Fraunces", serif'; cc2.textAlign = "center"; cc2.fillText("♦", 32, 56); const cardMat = new THREE.MeshStandardMaterial({ map: tex(cardC), roughness: 0.6 });
    const backC = canvas(64, 90), bc2 = backC.getContext("2d"); bc2.fillStyle = "#1E1B4B"; bc2.fillRect(0, 0, 64, 90); bc2.strokeStyle = "#D4AF37"; bc2.strokeRect(5, 5, 54, 80); const backMat = new THREE.MeshStandardMaterial({ map: tex(backC), roughness: 0.6 });
    for (let k = 0; k < 5; k++) { const a = ((k + 0.5) / 5) * Math.PI; for (let c2 = 0; c2 < 2; c2++) g.add(place(new THREE.Mesh(new THREE.PlaneGeometry(0.063, 0.088), cardMat), { position: V(-Math.cos(a) * 0.62 + c2 * 0.035, 0.8025 + c2 * 0.0005, Math.sin(a) * 0.62 + c2 * 0.01), rotation: new THREE.Euler(-Math.PI / 2, 0, a - Math.PI / 2 + 0.15 * c2) })); }
    g.add(place(new THREE.Mesh(new THREE.PlaneGeometry(0.063, 0.088), cardMat), { position: V(-0.05, 0.8025, 0.32), rotation: new THREE.Euler(-Math.PI / 2, 0, 0) }));
    g.add(place(new THREE.Mesh(new THREE.PlaneGeometry(0.063, 0.088), backMat), { position: V(0.03, 0.8025, 0.32), rotation: new THREE.Euler(-Math.PI / 2, 0, 0) }));
    for (let k = 0; k < 5; k++) { const a = ((k + 0.5) / 5) * Math.PI; stool(g, -Math.cos(a) * 1.75, Math.sin(a) * 1.75); }
    markClick(g, blackjack); casinoCircles.push([-14.2, -26.05, 1.95]);
  }

  // --- Roue du Temps (murale) ---
  const timeC = canvas(1024, 1024), tcx = timeC.getContext("2d"), WN = 20;
  for (let k = 0; k < WN; k++) { const a0 = (k / WN) * Math.PI * 2 - Math.PI / 2, a1 = ((k + 1) / WN) * Math.PI * 2 - Math.PI / 2; tcx.beginPath(); tcx.moveTo(512, 512); tcx.arc(512, 512, 500, a0, a1); tcx.closePath(); tcx.fillStyle = k === 0 ? "#D4AF37" : ["#7A1020", "#1E1B4B", "#0E4D2E", "#5E2A0E"][k % 4]; tcx.fill(); tcx.strokeStyle = "#E9D9A6"; tcx.lineWidth = 4; tcx.stroke(); tcx.save(); tcx.translate(512, 512); tcx.rotate((a0 + a1) / 2); tcx.fillStyle = k === 0 ? "#1C1917" : "#F4EFE7"; tcx.font = '700 46px "Fraunces", Georgia, serif'; tcx.textAlign = "right"; tcx.textBaseline = "middle"; tcx.fillText(String(2006 + k * 2 + (k === 0 ? 40 : 0)), 470, 0); tcx.restore(); }
  tcx.beginPath(); tcx.arc(512, 512, 120, 0, 7); tcx.fillStyle = "#1C1917"; tcx.fill(); tcx.fillStyle = "#D4AF37"; tcx.font = '700 40px "Fraunces", serif'; tcx.textAlign = "center"; tcx.textBaseline = "middle"; tcx.fillText("ROUE", 512, 492); tcx.font = '600 24px "Inter", sans-serif'; tcx.fillText("DU TEMPS", 512, 532);
  const wheelFace = new THREE.MeshStandardMaterial({ map: tex(timeC), roughness: 0.4, metalness: 0.15 });
  const wheelOfTime = new THREE.Group(); wheelOfTime.position.set(-10.16, 2.75, -21.6); wheelOfTime.rotation.y = -Math.PI / 2; scene.add(wheelOfTime);
  wheelOfTime.add(place(new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.06, 96), M.wainscot), { position: V(0, 0, 0.03), rotation: new THREE.Euler(Math.PI / 2, 0, 0) }));
  const timeWheel = new THREE.Group(); timeWheel.position.z = 0.1; wheelOfTime.add(timeWheel);
  timeWheel.add(place(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.06, 96), [M.goldSmooth, wheelFace, M.goldSmooth]), { rotation: new THREE.Euler(Math.PI / 2, 0, 0) }));
  for (let k = 0; k < WN; k++) { const a = (k / WN) * Math.PI * 2; timeWheel.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8), chrome), { position: V(Math.cos(a) * 1.08, Math.sin(a) * 1.08, 0.06), rotation: new THREE.Euler(Math.PI / 2, 0, 0) })); }
  wheelOfTime.add(place(new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.05, 16, 120), M.goldSmooth), { position: V(0, 0, 0.1) }));
  const wbA = [], wbB = []; for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), k % 2 ? bulbOn : bulbOff); b.position.set(Math.cos(a) * 1.29, Math.sin(a) * 1.29, 0.09); wheelOfTime.add(b); (k % 2 ? wbA : wbB).push(b); }
  wheelOfTime.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), M.goldSmooth), { position: V(0, 0, 0.16) }));
  wheelOfTime.add(place(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 20), lacRed), { position: V(0, 1.26, 0.16), rotation: new THREE.Euler(0, 0, Math.PI) }));
  markClick(wheelOfTime, course);
  const wheelSpin = { vel: 0, timer: 4 };

  // --- tapis rouge de l'entrée à la roulette, lustre ---
  {
    const c = canvas(256, 1024), g2 = c.getContext("2d"), r2 = rng(5); g2.fillStyle = "#6A0F1C"; g2.fillRect(0, 0, 256, 1024);
    for (let k = 0; k < 6000; k++) { g2.fillStyle = `rgba(${r2() > 0.5 ? "255,255,255" : "0,0,0"},${r2() * 0.05})`; g2.fillRect(r2() * 256, r2() * 1024, 1.5, 1.5); }
    g2.fillStyle = "#C9A227"; g2.fillRect(14, 0, 7, 1024); g2.fillRect(235, 0, 7, 1024); g2.fillStyle = "rgba(201,162,39,0.35)"; for (let y = 64; y < 1024; y += 128) { g2.save(); g2.translate(128, y); g2.rotate(Math.PI / 4); g2.fillRect(-12, -12, 24, 24); g2.restore(); }
    const ct = tex(c); ct.repeat.set(1, 2.2);
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 8.0), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.96 })); cm.rotation.x = -Math.PI / 2; cm.position.set(0, 0.005, 3.5); cm.userData.floor = true; floors.push(cm); scene.add(cm);
    const ch = new THREE.Group(); ch.position.set(0, 5.4, 6.1); scene.add(ch);
    ch.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.6, 8), M.black), { position: V(0, 0.8, 0) }));
    [[0.85, 0, 14], [0.55, 0.35, 10], [0.28, 0.62, 6]].forEach(([r3, yy, n]) => { ch.add(place(new THREE.Mesh(new THREE.TorusGeometry(r3, 0.022, 10, 64), M.goldSmooth), { position: V(0, yy, 0), rotation: new THREE.Euler(Math.PI / 2, 0, 0) })); for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; ch.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), new THREE.MeshStandardMaterial({ color: "#F4EFE7" })), { position: V(Math.cos(a) * r3, yy + 0.06, Math.sin(a) * r3) })); ch.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), bulbOn), { position: V(Math.cos(a) * r3, yy + 0.13, Math.sin(a) * r3) })); } });
    const chl = new THREE.PointLight("#FFD9A0", 30, 12, 2); chl.position.set(0, 5.2, 6.1); scene.add(chl);
  }
  // (V8) la végétation de l'atrium est construite plus bas
  function casinoTick(dt, t) {
    // mouvement réduit : les ampoules restent allumées une sur deux, sans clignoter
    const blink = reduceMotion || Math.floor(t * 3) % 2 === 0;
    for (const sm of slots) {
      sm.bA.forEach((b) => (b.material = blink ? bulbOn : bulbOff)); sm.bB.forEach((b) => (b.material = blink ? bulbOff : bulbOn));
      if (reduceMotion) continue;
      sm.timer -= dt; if (sm.timer < 0 && sm.spin <= 0) { sm.spin = 1.8; sm.timer = 6 + ((sm.k * 3.3) % 5); }
      if (sm.spin > 0) { sm.spin -= dt; sm.reels.forEach((r4, k) => { if (sm.spin > k * 0.35) r4.offset.y += dt * (3.2 - k * 0.4); else r4.offset.y = Math.round(r4.offset.y * 8) / 8; }); }
    }
    wbA.forEach((b) => (b.material = blink ? bulbOn : bulbOff)); wbB.forEach((b) => (b.material = blink ? bulbOff : bulbOn));
    if (!reduceMotion) { wheelSpin.timer -= dt; if (wheelSpin.timer < 0) { wheelSpin.vel = 5 + alea() * 4; wheelSpin.timer = 9 + alea() * 6; } timeWheel.rotation.z += wheelSpin.vel * dt; wheelSpin.vel *= Math.pow(0.55, dt); }
  }

  /* ===== SALLE DE JEU (nord-ouest) : roulette, machines à sous, blackjack, Roue du Temps, course d'inventions ===== */
  let crewTick, raceTick;
  {
    const GH = 6;
    floor(M.carpet, -26, -28, -10, -10.4);
    ceiling(new THREE.MeshStandardMaterial({ color: "#1A0B0E", roughness: 1 }), -26, -28, -10, -10.4, GH);
    wall(-26, -28, -10, -28, GH, M.jeu); wall(-26, -10.4, -10, -10.4, GH, M.jeu); wall(-26, -28, -26, -10.4, GH, M.jeu); wall(-10, -28, -10, -14, GH, M.damask, M.jeu);
    [[-26, -28, -10, -28, [0, 1]], [-26, -10.4, -10, -10.4, [0, -1]], [-26, -28, -26, -10.4, [1, 0]], [-10, -28, -10, -13.3, [-1, 0]], [-10, -10.7, -10, -10.4, [-1, 0]]].forEach(([x1, z1, x2, z2, n]) => { strip(x1, z1, x2, z2, n, 0.55, 1.1, 0.04, M.wainscot); strip(x1, z1, x2, z2, n, 1.12, 0.06, 0.06, M.goldSmooth); strip(x1, z1, x2, z2, n, GH - 0.25, 0.3, 0.16, M.wainscot); });
    for (let z = -26; z <= -12; z += 3.5) add(new THREE.Mesh(new THREE.BoxGeometry(16, 0.18, 0.12), M.goldDark), -18, GH - 0.09, z);
    for (let x = -24; x <= -12; x += 4) add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 17.6), M.goldDark), x, GH - 0.09, -19.2);
    const chand = await model(["chandelier"], 1.5);
    [[-18, -13.6], [-18, -25.2], [-13.2, -20.5], [-22.6, -20.5]].forEach(([x, z]) => { if (chand) { const c3 = chand.clone(); c3.position.set(x, GH - 1.5, z); scene.add(c3); } const pl = new THREE.PointLight("#FFD39C", 16, 11, 2); pl.position.set(x, GH - 1.4, z); scene.add(pl); });
    // course d'inventions
    const race = new THREE.Group(); race.position.set(-21.2, 0, -12.6); scene.add(race);
    const rcv = canvas(1024, 448), rg = rcv.getContext("2d"); rg.fillStyle = "#1B3A22"; rg.fillRect(0, 0, 1024, 448);
    const lanes = ["Batterie solide", "Éolienne de toit", "Route solaire", "Réacteur compact", "Train à hydrogène"], laneCol = ["#E5484D", "#F5B301", "#3FA34D", "#7C3AED", "#2563EB"];
    lanes.forEach((ln, i) => { const y = 34 + i * 80; rg.fillStyle = i % 2 ? "#5A3A22" : "#6B4429"; rg.fillRect(160, y, 820, 70); rg.fillStyle = "#F4EFE7"; rg.font = '600 22px "Inter", sans-serif'; rg.textAlign = "right"; rg.fillText(ln, 150, y + 42); });
    for (let k = 0; k < 14; k++) { rg.fillStyle = k % 2 ? "#FFFFFF" : "#111111"; rg.fillRect(950, 34 + k * 28.5, 14, 28.5); }
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.06, 1.32), [M.wainscot, M.wainscot, new THREE.MeshStandardMaterial({ map: tex(rcv), roughness: 0.8 }), M.wainscot, M.wainscot, M.wainscot]); board.position.y = 0.9; race.add(board);
    race.add(place(new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.08, 1.44), M.goldDark), { position: V(0, 0.86, 0) }));
    [[-1.4, -0.6], [1.4, -0.6], [-1.4, 0.6], [1.4, 0.6]].forEach(([x, z]) => race.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.84, 12), M.goldSmooth), { position: V(x, 0.42, z) })));
    const tokens = laneCol.map((c4, i) => { const tk = new THREE.Group(); tk.position.set(-1.25, 0.93, -0.52 + i * 0.234 * 1.0); tk.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.06, 20), new THREE.MeshStandardMaterial({ color: c4, roughness: 0.35, metalness: 0.2 })), { position: V(0, 0.03, 0) })); tk.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshStandardMaterial({ color: c4, roughness: 0.3 })), { position: V(0, 0.09, 0) })); race.add(tk); return tk; });
    markClick(race, course);
    const odds = textCanvas([{ text: "COURSE D’INVENTIONS", font: '700 54px "Fraunces", Georgia, serif', color: "#D4AF37", y: 60 }, ...lanes.map((ln, i) => ({ text: `×${[2, 3, 6, 12, 4][i]}   ${ln}`, font: '600 34px "Inter", sans-serif', color: "#F4EFE7", y: 130 + i * 52 }))], 900, 400, { bg: "#140A0C" });
    sign(odds, 2.25, 1.0, -21.2, 2.9, -10.56, Math.PI, { metalness: 0, transparent: false });
    // table de poker
    const cardT = await model(["card_table"], null); if (cardT) { const ct2 = cardT.clone(); ct2.position.set(-13.4, 0, -15.6); scene.add(ct2); markClick(ct2, bluff); }
    const arm2 = await model(["armchair"], null); if (arm2) [[-13.4, -14.6, Math.PI], [-13.4, -16.6, 0]].forEach(([x, z, r3]) => { const a4 = arm2.clone(); a4.position.set(x, 0, z); a4.rotation.y = r3; scene.add(a4); markClick(a4, bluff); });
    extraCircles.push([-13.4, -15.6, 1.4]); extraRects.push([-22.9, -13.4, -19.5, -11.8]);
    // --- croupiers stylisés en uniforme (chemise blanche, gilet noir, nœud papillon), chacun tourné vers sa table ---
    function makeCroupier(i) {
      const SK = ["#E5BFA2", "#B67752", "#86522F", "#EFCDB4"][i % 4], HR = ["#2A1B12", "#121212", "#3A281C", "#5B3F2B"][i % 4], fem = i % 2 === 1;
      const skin = new THREE.MeshPhysicalMaterial({ color: SK, roughness: 0.55, sheen: 0.25, sheenColor: new THREE.Color("#FFE2D2") });
      const shirt = new THREE.MeshPhysicalMaterial({ color: "#F3F1EC", roughness: 0.75, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color("#FFFFFF") });
      const cloth = new THREE.MeshPhysicalMaterial({ color: "#141418", roughness: 0.6, sheen: 0.6, sheenRoughness: 0.45, sheenColor: new THREE.Color("#4C4C58") });
      const shoeMat = new THREE.MeshStandardMaterial({ color: "#09090A", roughness: 0.25, metalness: 0.15 });
      const hairMat = new THREE.MeshStandardMaterial({ color: HR, roughness: 0.6 });
      // torse : gilet noir, plastron blanc en V, boutons dorés et badge, peints sur un tour complet (avant = milieu de la texture)
      const tc = canvas(512, 256), tg = tc.getContext("2d");
      tg.fillStyle = "#17171B"; tg.fillRect(0, 0, 512, 256);
      tg.fillStyle = "#F3F1EC"; [128, 384].forEach((cx) => { tg.beginPath(); tg.ellipse(cx, 0, 46, 74, 0, 0, Math.PI * 2); tg.fill(); });
      tg.beginPath(); tg.moveTo(256 - 50, 0); tg.lineTo(256 + 50, 0); tg.lineTo(256, 118); tg.closePath(); tg.fill();
      tg.fillStyle = "#D9D6CF"; for (let k = 0; k < 3; k++) { tg.beginPath(); tg.arc(256, 26 + k * 28, 2.6, 0, 7); tg.fill(); }
      tg.strokeStyle = "rgba(0,0,0,0.55)"; tg.lineWidth = 2; tg.beginPath(); tg.moveTo(256, 118); tg.lineTo(256, 230); tg.stroke();
      tg.fillStyle = "#C9A227"; for (let k = 0; k < 4; k++) { tg.beginPath(); tg.arc(250, 134 + k * 24, 4, 0, 7); tg.fill(); }
      tg.fillRect(286, 66, 34, 11); tg.fillStyle = "rgba(255,255,255,0.08)"; tg.fillRect(282, 150, 46, 4); tg.fillRect(184, 150, 46, 4);
      const torsoMat = new THREE.MeshPhysicalMaterial({ map: tex(tc), roughness: 0.6, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color("#55555F") });
      const k2 = fem ? 0.92 : 1;
      const prof = [[0.152, 0.86], [0.158, 0.92], [0.148, 1.0], fem ? [0.128, 1.07] : [0.142, 1.07], [0.158, 1.18], [0.178, 1.29], [0.19, 1.37], [0.186, 1.425], [0.15, 1.47], [0.075, 1.5], [0.055, 1.51]].map(([r, y]) => new THREE.Vector2(r * k2, y));
      const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
      const mesh = (geo, mat, x = 0, y = 0, z = 0, parent = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
      mesh(new THREE.LatheGeometry(prof, 40, Math.PI, Math.PI * 2), torsoMat).scale.z = 0.62;
      mesh(new THREE.SphereGeometry(0.158 * k2, 28, 16), cloth, 0, 0.87, 0).scale.set(1, 0.55, 0.64);
      [-1, 1].forEach((s) => { mesh(new THREE.CylinderGeometry(0.07, 0.056, 0.8, 18), cloth, s * 0.083, 0.47, 0); mesh(new RoundedBoxGeometry(0.095, 0.075, 0.27, 2, 0.03), shoeMat, s * 0.085, 0.0375, 0.045); });
      mesh(new THREE.CylinderGeometry(0.047, 0.051, 0.12, 18), skin, 0, 1.55, 0);
      mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.05, 24, 1, true), shirt, 0, 1.505, 0).material.side = THREE.DoubleSide;
      const bowM = new THREE.MeshStandardMaterial({ color: "#0D0D10", roughness: 0.35 });
      mesh(new RoundedBoxGeometry(0.024, 0.022, 0.014, 2, 0.006), bowM, 0, 1.51, 0.064); [-1, 1].forEach((s) => { const w = mesh(new THREE.ConeGeometry(0.021, 0.042, 4), bowM, s * 0.03, 1.51, 0.06); w.rotation.z = s * Math.PI / 2; w.scale.z = 0.4; });
      const head = new THREE.Group(); head.position.set(0, 1.6, 0.005); body.add(head);
      mesh(new THREE.SphereGeometry(0.1, 32, 24), skin, 0, 0.09, 0, head).scale.set(0.88, 1.13, 0.98);
      [-1, 1].forEach((s) => { mesh(new THREE.SphereGeometry(0.024, 12, 10), skin, s * 0.087, 0.085, -0.005, head).scale.set(0.45, 1, 0.75); mesh(new THREE.SphereGeometry(0.0085, 10, 8), new THREE.MeshStandardMaterial({ color: "#1E1712", roughness: 0.3 }), s * 0.031, 0.112, 0.087, head); const br = mesh(new THREE.BoxGeometry(0.03, 0.006, 0.008), hairMat, s * 0.032, 0.133, 0.091, head); br.rotation.z = s * -0.08; });
      const nose = mesh(new THREE.ConeGeometry(0.013, 0.034, 10), skin, 0, 0.085, 0.1, head); nose.rotation.x = Math.PI / 2;
      mesh(new THREE.BoxGeometry(0.03, 0.005, 0.006), new THREE.MeshStandardMaterial({ color: "#9B5E4E", roughness: 0.5 }), 0, 0.045, 0.092, head);
      const cap = mesh(new THREE.SphereGeometry(0.104, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat, 0, 0.1, -0.006, head); cap.scale.set(0.92, 1.14, 1.03); cap.rotation.x = -0.32;
      if (fem) { mesh(new THREE.SphereGeometry(0.048, 18, 14), hairMat, 0, 0.13, -0.105, head); mesh(new THREE.SphereGeometry(0.098, 24, 16, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.3), hairMat, 0, 0.075, -0.012, head).scale.set(0.95, 1.1, 1.02); }
      // bras : épaule → coude → main posée vers la table
      const arms = [-1, 1].map((s) => {
        const sh = new THREE.Group(); sh.position.set(s * 0.205 * k2, 1.415, 0); body.add(sh);
        mesh(new THREE.SphereGeometry(0.052, 16, 12), shirt, 0, 0, 0, sh);
        mesh(new THREE.CapsuleGeometry(0.046, 0.2, 6, 14), shirt, 0, -0.147, 0, sh);
        const el = new THREE.Group(); el.position.set(0, -0.295, 0); sh.add(el);
        mesh(new THREE.CapsuleGeometry(0.041, 0.19, 6, 14), shirt, 0, -0.137, 0, el);
        mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.03, 16), shirt, 0, -0.245, 0, el);
        mesh(new RoundedBoxGeometry(0.068, 0.1, 0.026, 2, 0.011), skin, 0, -0.31, 0, el);
        sh.rotation.x = -0.16; sh.rotation.z = s * 0.06; el.rotation.x = -0.95;
        return { sh, el, s };
      });
      return { g, body, head, arms };
    }
    const crew = [];
    [[-18, -21.55, -14.5, -14.0], [-14.2, -27.45, -14.2, -20], [-12.45, -15.6, -16, -15.6], [-21.2, -11.45, -21.2, -16]].forEach(([x, z, lx, lz], i) => {
      const c = makeCroupier(i); c.g.position.set(x, 0, z); c.g.rotation.y = Math.atan2(lx - x, lz - z); scene.add(c.g); markClick(c.g, course); crew.push(c); casinoCircles.push([x, z, 0.35]);
    });
    // geste du croupier : il distribue d'une main, regarde la table, respire
    crewTick = (t) => { if (reduceMotion) return; crew.forEach((c, i) => { const p = t * 0.9 + i * 1.9; c.body.scale.y = 1 + Math.sin(t * 1.6 + i) * 0.004; c.head.rotation.y = Math.sin(p * 0.45) * 0.28; c.head.rotation.x = 0.06 + Math.sin(p * 0.3) * 0.04; const a = c.arms[i % 2]; a.el.rotation.x = -0.95 + Math.max(0, Math.sin(p * 1.3)) * 0.35; a.sh.rotation.y = a.s * Math.sin(p * 1.3) * 0.12; }); };
    const raceState = { p: [0, 0, 0, 0, 0], v: [0, 0, 0, 0, 0], pause: 2 };
    raceTick = (dt) => { if (reduceMotion) return; if (raceState.pause > 0) { raceState.pause -= dt; if (raceState.pause <= 0) { raceState.p = [0, 0, 0, 0, 0]; raceState.v = [0.45, 0.35, 0.22, 0.12, 0.3].map((w2) => 0.12 + alea() * 0.12 + w2 * 0.3); } } else { let done = false; raceState.p = raceState.p.map((p2, i) => { const np = Math.min(1, p2 + raceState.v[i] * dt * (0.7 + alea() * 0.6)); if (np >= 1) done = true; return np; }); if (done) raceState.pause = 3.5; } tokens.forEach((tk, i) => (tk.position.x = -1.25 + raceState.p[i] * 2.45)); };
  }

  return { casinoTick, wheel, spindle, ball, crewTick, raceTick };
}
