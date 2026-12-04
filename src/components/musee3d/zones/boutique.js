// Zone du musée 3D : Boutique Decathlon (salle Sport, #78).
// Portée de la maquette V10 ; les cadres et les produits de la boutique viennent du plan du musée (plan/types.ts).
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as THREE from "three";
import { accrocherCadres } from "./accrocher.js";

/** Construit la zone dans la scène ; reçoit le moteur commun (`Atelier`), rend ce que la boucle anime. */
export async function construire(a) {
  const { add, canvas, ceiling, extraCircles, extraRects, floor, lampes, LOGO_W, logoCanvas, M, markClick, model, normalFrom, place, plantes, productTag, rng, scene, sign, standPoints, strip, tex, textCanvas, V, wall } = a;
  const produit = (id, nom) => a.plan?.zones?.boutique?.objets?.find((e) => e.type === "produit" && e.id === id) ?? { type: "produit", id, nom };
  const velo = produit("342976", "Vélo gravel"), chaussettes = produit("300219", "Chaussettes de sport");
  // Les 4 articles de la maquette ont leur fiche dans la boutique (#121) : chaque objet ouvre la sienne.
  const sac = produit("sac", "Sac à dos de randonnée 20 L"), tente = produit("tente", "Tente de camping 2 places"), ballon = produit("ballon", "Ballon de football taille 5"), gourde = produit("gourde", "Gourde isotherme 0,5 L");
  /* ===== BOUTIQUE SPORT V9 : vrai magasin de sport (18 × 14 m), gondoles, îlots, bacs à ballons, estrade camping, vélos, caisses ===== */
  {
    const SX1 = 10, SX2 = 28, SZ1 = -10, SZ2 = 4, SH2 = 5;
    // --- matériaux de magasin ---
    const sc = canvas(1024, 1024), sg3 = sc.getContext("2d"), sr = rng(61);
    sg3.fillStyle = "#C4C7C8"; sg3.fillRect(0, 0, 1024, 1024);
    for (let k = 0; k < 90; k++) { const x = sr() * 1024, y = sr() * 1024, rr = 60 + sr() * 240, gr2 = sg3.createRadialGradient(x, y, 0, x, y, rr); const a3 = 0.03 + sr() * 0.05; gr2.addColorStop(0, sr() > 0.5 ? `rgba(255,255,255,${a3})` : `rgba(90,95,100,${a3})`); gr2.addColorStop(1, "rgba(0,0,0,0)"); sg3.fillStyle = gr2; sg3.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let k = 0; k < 14000; k++) { const v = sr() > 0.5 ? 245 : 70; sg3.fillStyle = `rgba(${v},${v},${v},${sr() * 0.12})`; sg3.fillRect(sr() * 1024, sr() * 1024, 1 + sr() * 2, 1 + sr() * 2); }
    sg3.fillStyle = "rgba(80,84,88,0.5)"; sg3.fillRect(0, 0, 1024, 3); sg3.fillRect(0, 0, 3, 1024);
    const shopFloor = new THREE.MeshPhysicalMaterial({ map: tex(sc), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.25 }); shopFloor.userData.tile = 2.4;
    const pc = canvas(256, 256), pg2 = pc.getContext("2d"), ph2 = canvas(256, 256), phg = ph2.getContext("2d");
    pg2.fillStyle = "#F2F2F0"; pg2.fillRect(0, 0, 256, 256); phg.fillStyle = "#fff"; phg.fillRect(0, 0, 256, 256);
    for (let y = 8; y < 256; y += 16) for (let x = 8; x < 256; x += 16) { pg2.fillStyle = "#5F6366"; pg2.beginPath(); pg2.arc(x, y, 2.6, 0, 7); pg2.fill(); phg.fillStyle = "#000"; phg.beginPath(); phg.arc(x, y, 2.6, 0, 7); phg.fill(); }
    const pegMat = new THREE.MeshStandardMaterial({ map: tex(pc, [3, 5]), normalMap: tex(normalFrom(ph2, 2), [3, 5], false), roughness: 0.6 });
    const metal = new THREE.MeshStandardMaterial({ color: "#B9BEC4", metalness: 0.6, roughness: 0.35 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: "#3A3F45", metalness: 0.4, roughness: 0.5 });
    const shelfMat = new THREE.MeshStandardMaterial({ color: "#E9EAEB", metalness: 0.25, roughness: 0.4 });
    const BLUE = "#0082C3", blueMat = new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.4 });
    const rc2 = canvas(512, 32), rg2 = rc2.getContext("2d"); rg2.fillStyle = BLUE; rg2.fillRect(0, 0, 512, 32); for (let x = 10; x < 512; x += 128) { rg2.fillStyle = "#FFFFFF"; rg2.fillRect(x, 5, 58, 22); rg2.fillStyle = "#1C1917"; rg2.fillRect(x + 6, 10, 30, 4); rg2.fillStyle = "#E5484D"; rg2.fillRect(x + 6, 18, 20, 5); }
    const railMat = new THREE.MeshStandardMaterial({ map: tex(rc2, [2.4, 1]), roughness: 0.4 });
    const grassC = canvas(512, 512), gg = grassC.getContext("2d"), gr4 = rng(71); gg.fillStyle = "#3F7A35"; gg.fillRect(0, 0, 512, 512); for (let k = 0; k < 26000; k++) { const x = gr4() * 512, y = gr4() * 512; gg.strokeStyle = `rgba(${40 + gr4() * 60},${100 + gr4() * 70},${30 + gr4() * 40},${0.5 + gr4() * 0.5})`; gg.lineWidth = 1; gg.beginPath(); gg.moveTo(x, y); gg.lineTo(x + (gr4() - 0.5) * 4, y - 3 - gr4() * 6); gg.stroke(); }
    const grassMat = new THREE.MeshStandardMaterial({ map: tex(grassC, [3, 2]), roughness: 0.95 });
    // --- pièce ---
    floor(shopFloor, SX1, SZ1, SX2, SZ2);
    ceiling(new THREE.MeshStandardMaterial({ color: "#F4F4F2", emissive: "#EDEBE6", emissiveIntensity: 0.42, roughness: 0.95 }), SX1, SZ1, SX2, SZ2, SH2);
    wall(SX1, SZ1, SX2, SZ1, SH2, M.wallShop); wall(SX1, SZ2, SX2, SZ2, SH2, M.wallShop); wall(SX2, SZ1, SX2, SZ2, SH2, M.wallShop, M.wallBlue);
    [[SX1, SZ1, SX2, SZ1, [0, 1]], [SX1, SZ2, SX2, SZ2, [0, -1]], [SX2, SZ1, SX2, SZ2, [-1, 0]], [SX1, -10, SX1, -6.1, [1, 0]], [SX1, -1.9, SX1, SZ2, [1, 0]]].forEach(([x1, z1, x2, z2, n]) => strip(x1, z1, x2, z2, n, 0.06, 0.12, 0.02, darkMetal));
    if (LOGO_W) sign(logoCanvas(LOGO_W, "Défi « Description Produit Caméléon » · partenaire Decathlon Digital"), 6.0, 6.0 * 560 / 2048, SX2 - 0.14, 3.9, -3, -Math.PI / 2, { metalness: 0 });
    else sign(textCanvas([{ text: "BOUTIQUE SPORT", font: '800 150px "Inter", system-ui, sans-serif', color: "#FFFFFF", y: 120, spacing: "6px" }, { text: "Catalogue du défi Description Produit Caméléon", font: '500 52px "Inter", system-ui, sans-serif', color: "#DCE8FA", y: 245 }], 2048, 300), 7.2, 1.05, SX2 - 0.14, 3.95, -3, -Math.PI / 2, { metalness: 0 });
    // rampes LED + éclairage doux
    const ledMat = new THREE.MeshStandardMaterial({ color: "#FFFFFF", emissive: "#FFF8EE", emissiveIntensity: 1.1 });
    for (let z = -8; z <= 2.5; z += 2.6) { add(new THREE.Mesh(new THREE.BoxGeometry(SX2 - SX1 - 2, 0.06, 0.14), ledMat), (SX1 + SX2) / 2, SH2 - 0.25, z); for (const x of [SX1 + 2, (SX1 + SX2) / 2, SX2 - 2]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 4), darkMetal), x, SH2 - 0.11, z); }
    const shopRect = new THREE.RectAreaLight("#FFF8F0", 1.5, SX2 - SX1 - 2, SZ2 - SZ1 - 2); shopRect.position.set((SX1 + SX2) / 2, SH2 - 0.3, (SZ1 + SZ2) / 2); shopRect.lookAt((SX1 + SX2) / 2, 0, (SZ1 + SZ2) / 2); scene.add(shopRect);
    lampes([[14, -5], [20, -5], [25, -1]], SH2 - 0.7, "#FFF6EC", 14, 12);

    // --- modèles réels (V9) : sacs, tentes, vélos, ballons, fitness… (CC BY / CC BY-SA, crédités dans « Toute la visite ») ---
    const P9 = {};
    const KEYS9 = ["backpack_daypack", "backpack_rucksack", "backpack_trekking", "basketball", "bike_city", "bike_helmet", "bike_mtb", "camping_chair", "cooler_open", "dumbbell_hex", "dumbbell_rack", "hiking_boot", "hiking_shoe", "kettlebell", "paddle", "rugby_ball", "shopping_basket", "tennis_racket", "tent_dome_blue", "tent_dome_green", "tent_family_red", "volleyball", "yoga_mat"];
    await Promise.all(KEYS9.map(async (k) => { P9[k] = await model([k], null); }));
    const [shoeM, bottleM, thermM, pumpM, succM] = await Promise.all([model(["sneaker"], 0.3, "max"), model(["waterbottle"], 0.26), model(["thermos"], null), model(["bike_pump"], null), model(["succulent_pot"], null)]);
    // instanciation : un InstancedMesh par maillage du modèle (des centaines d'articles pour quelques appels de dessin)
    const INST = new Map();
    function inst(proto, key, x, y, z, ry = 0, s3 = 1, click = null) { if (!proto) return; if (!INST.has(key)) INST.set(key, { proto, list: [], click }); INST.get(key).list.push(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(s3, s3, s3))); }
    function flushInst() { for (const [, e] of INST) { const root = e.proto; root.updateMatrixWorld(true); root.traverse((m) => { if (!m.isMesh) return; const local = m.matrixWorld.clone(); const im = new THREE.InstancedMesh(m.geometry, m.material, e.list.length); e.list.forEach((mx, i) => im.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(mx, local))); im.castShadow = true; im.receiveShadow = true; if (e.click) markClick(im, e.click); scene.add(im); }); } }
    const SIZE = new Map(), sizeOf = (o) => { if (!o) return V(0, 0, 0); if (!SIZE.has(o)) SIZE.set(o, new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3())); return SIZE.get(o); };
    const fab = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.85, sheen: 0.6, sheenRoughness: 0.7, sheenColor: new THREE.Color("#FFFFFF") });
    // couche un modèle d'un quart de tour puis le repose au sol, centré
    const lay = (proto, axis = "z") => { if (!proto) return null; const inner = proto.clone(); inner.rotation[axis] = Math.PI / 2; const g = new THREE.Group(); g.add(inner); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g, true), c = b.getCenter(new THREE.Vector3()); inner.position.set(-c.x, -b.min.y, -c.z); return g; };
    const recolor = (proto, col) => { if (!proto) return null; const o = proto.clone(true); o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.map = null; m.material.color = new THREE.Color(col); m.material.needsUpdate = true; } }); return o; };
    const boxBody = new THREE.MeshStandardMaterial({ color: "#DCCFB6", roughness: 0.9 });
    const shoeBoxes = ["#1F5FBF", "#2B2F33", "#E5484D", "#F2F2F0"].map((lid) => { const g = new THREE.Group(); g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.105, 0.21), boxBody), { position: V(0, 0.0525, 0) })); g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.338, 0.03, 0.218), new THREE.MeshStandardMaterial({ color: lid, roughness: 0.6 })), { position: V(0, 0.105, 0) })); return g; });
    let sbk = 0; const boxStack = (x, y, z, ry, h = 2) => { for (let k = 0; k < h; k++) { const j = (sbk++ * 7) % 4; inst(shoeBoxes[j], `sbox${j}`, x, y + k * 0.122, z, ry); } };

    // ballon de football : icosaèdre tronqué calculé dans la page (12 pentagones noirs, 20 hexagones blancs, coutures en creux)
    const footballP = (() => {
      const ph = (1 + Math.sqrt(5)) / 2;
      const ico = [[-1, ph, 0], [1, ph, 0], [-1, -ph, 0], [1, -ph, 0], [0, -1, ph], [0, 1, ph], [0, -1, -ph], [0, 1, -ph], [ph, 0, -1], [ph, 0, 1], [-ph, 0, -1], [-ph, 0, 1]].map((v) => new THREE.Vector3(...v).normalize());
      const hexC = [];
      for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (ico[i].dot(ico[j]) > 0.4 && ico[j].dot(ico[k]) > 0.4 && ico[i].dot(ico[k]) > 0.4) hexC.push(ico[i].clone().add(ico[j]).add(ico[k]).normalize());
      // face touchée en premier par le rayon partant du centre = celle qui maximise n·p / distance du plan (arête 1 : 2,32744 pentagone, 2,26728 hexagone)
      const F = [...ico.map((n) => [n.x, n.y, n.z, 1 / 2.32744, 1]), ...hexC.map((n) => [n.x, n.y, n.z, 1 / 2.26728, 0])];
      const TW = 1024, TH = 512, SEAM = 0.009, cc = canvas(TW, TH), cg = cc.getContext("2d"), cd = cg.createImageData(TW, TH), hc = canvas(TW, TH), hg = hc.getContext("2d"), hd = hg.createImageData(TW, TH);
      for (let y = 0; y < TH; y++) {
        const th = ((y + 0.5) / TH) * Math.PI, st = Math.sin(th), ct = Math.cos(th);
        for (let x = 0; x < TW; x++) {
          const pf = ((x + 0.5) / TW) * Math.PI * 2, px = -Math.cos(pf) * st, py = ct, pz = Math.sin(pf) * st;
          let b1 = -9, b2 = -9, pent = 0;
          for (let f = 0; f < F.length; f++) { const q = F[f], s = (px * q[0] + py * q[1] + pz * q[2]) * q[3]; if (s > b1) { b2 = b1; b1 = s; pent = q[4]; } else if (s > b2) b2 = s; }
          const e = Math.min(1, (b1 - b2) / b1 / SEAM), o = (y * TW + x) * 4, k = 0.45 + 0.55 * e;
          const r = pent ? 22 : 238, g = pent ? 23 : 238, b = pent ? 26 : 232;
          cd.data[o] = r * k; cd.data[o + 1] = g * k; cd.data[o + 2] = b * k; cd.data[o + 3] = 255;
          hd.data[o] = hd.data[o + 1] = hd.data[o + 2] = 255 * Math.sqrt(e); hd.data[o + 3] = 255;
        }
      }
      cg.putImageData(cd, 0, 0); hg.putImageData(hd, 0, 0);
      const mat = new THREE.MeshPhysicalMaterial({ map: tex(cc), normalMap: tex(normalFrom(hc, 1.2), [1, 1], false), roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.28 });
      const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 48, 32), mat); m.position.y = 0.11; g.add(m); return g;
    })();
    // sacs de couchage en housse, housses de tente roulées, tapis de yoga en plusieurs couleurs
    const strapMat = fab("#1C1C1C");
    const sackP = (col) => { const g = new THREE.Group(), m = fab(col); g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.108, 0.32, 24), m), { position: V(0, 0.16, 0) })); g.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), m), { position: V(0, 0.32, 0), scale: V(1, 0.45, 1) })); [0.09, 0.23].forEach((y) => g.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.006, 6, 32), strapMat), { position: V(0, y, 0), rotation: new THREE.Euler(Math.PI / 2, 0, 0) }))); return g; };
    const sacks = ["#23395B", "#3F6E4E", "#C9612C", "#5A5E63"].map(sackP);
    const rollP = (col) => { const g = new THREE.Group(), m = fab(col); g.add(place(new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.4, 6, 20), m), { position: V(0, 0.085, 0), rotation: new THREE.Euler(0, 0, Math.PI / 2) })); [-0.13, 0.13].forEach((x) => g.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.007, 6, 32), strapMat), { position: V(x, 0.085, 0), rotation: new THREE.Euler(0, Math.PI / 2, 0) }))); return g; };
    const tentBags = ["#2F5D3A", "#1F5FBF", "#5A5E63"].map(rollP);
    const yogaL = P9.yoga_mat ? [lay(P9.yoga_mat), lay(recolor(P9.yoga_mat, "#6C5CE7")), lay(recolor(P9.yoga_mat, "#2E86DE")), lay(recolor(P9.yoga_mat, "#E8735A"))] : [];
    const BALLS = [footballP, P9.basketball, P9.volleyball, P9.rugby_ball];

    // --- gondoles murales (baies de 1,25 m) ---
    const LEV = { hooks: [], rackets: [0.42], camping: [0.95, 1.4, 1.85] };
    function wallBays(x0, n, zWall, dir, zoneName, kinds) {
      const zc = zWall + dir * 0.38, zf = zWall + dir * 0.6, ry = dir > 0 ? 0 : Math.PI;
      for (let i = 0; i < n; i++) {
        const bx = x0 + (i + 0.5) * 1.25, kind = kinds[i % kinds.length], levels = LEV[kind] || [0.42, 0.88, 1.34, 1.8];
        add(new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.52), darkMetal), bx, 0.06, zc);
        add(new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.1, 0.03), pegMat), bx, 1.17, zWall + dir * 0.16);
        [-0.6, 0.6].forEach((dx) => add(new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.3, 0.06), metal), bx + dx, 1.15, zWall + dir * 0.18));
        levels.forEach((y) => { add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.025, 0.46), shelfMat), bx, y, zc); add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.012), railMat), bx, y - 0.005, zf); });
        fillBay(kind, bx, zc, dir, ry, levels, 0, i, zWall);
      }
      const W = n * 1.25; add(new THREE.Mesh(new THREE.BoxGeometry(W, 0.34, 0.05), blueMat), x0 + W / 2, 2.45, zWall + dir * 0.17);
      sign(textCanvas([{ text: zoneName, font: '800 60px "Inter", system-ui, sans-serif', color: "#FFFFFF", y: 52, spacing: "6px" }], 1400, 104), Math.min(W - 0.2, 4.2), 0.3, x0 + W / 2, 2.45, zWall + dir * 0.2, ry, { metalness: 0 });
      extraRects.push([x0, Math.min(zWall, zWall + dir * 0.7), x0 + W, Math.max(zWall, zWall + dir * 0.7)]);
    }
    const along = (n, w = 1.05) => Array.from({ length: n }, (_, i) => -w / 2 + ((i + 0.5) * w) / n);
    const rr9 = rng(909);
    function fillBay(kind, bx, zc, dir, ry, levels, li0 = 0, bi = 0, zWall = 0) {
      const top = (y) => y + 0.0125, back = zWall + dir * 0.17;
      if (kind === "hooks") {
        // sacs de trekking posés sur le socle, sacs suspendus sur deux rangées de crochets
        if (P9.backpack_trekking) [-0.31, 0.31].forEach((dx) => inst(P9.backpack_trekking, "trek", bx + dx, 0.12, back + dir * (sizeOf(P9.backpack_trekking).z / 2 + 0.01), ry, 1, sac));
        [1.5, 2.15].forEach((yh, r) => along(3, 1.02).forEach((dx, c) => {
          add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.26, 6), metal), bx + dx, yh, back + dir * 0.13).rotation.x = Math.PI / 2;
          const day = (r + c) % 2 === 1, p = day ? P9.backpack_daypack : P9.backpack_rucksack; if (!p) return; const d = sizeOf(p);
          inst(p, day ? "day" : "ruck", bx + dx, yh - 0.03 - d.y, back + dir * (d.z / 2 + 0.01), ry, 1, sac);
        }));
        return;
      }
      if (kind === "rackets") {
        if (P9.tennis_racket) [1.02, 1.77].forEach((yc) => along(4, 1.1).forEach((dx, c) => inst(P9.tennis_racket, "racket", bx + dx, yc - sizeOf(P9.tennis_racket).y / 2, back + dir * 0.03, ry + (c % 2 ? 0.04 : -0.04))));
        if (P9.rugby_ball) along(4).forEach((dx) => inst(P9.rugby_ball, "b3", bx + dx, top(levels[0]), zc, ry, 1, ballon));
        return;
      }
      if (kind === "camping") { if (P9.cooler_open) inst(P9.cooler_open, "cooler", bx - 0.29, 0.12, zc, ry); [0.17, 0.42].forEach((dx, k) => inst(sacks[(k + bi + 2) % 4], `sack${(k + bi + 2) % 4}`, bx + dx, 0.12, zc, k)); }
      levels.forEach((y, lx) => {
        const li = lx + li0, t = top(y);
        if (kind === "shoes") {
          if (li < 3) along(3).forEach((dx, k) => { const boot = (li + k + bi) % 2 === 1, p = boot ? P9.hiking_boot : P9.hiking_shoe, key = boot ? "boot" : "hshoe"; inst(p, key, bx + dx - 0.075, t, zc, ry + 0.1); inst(p, key, bx + dx + 0.075, t, zc, ry + 0.16); });
          else along(3).forEach((dx) => boxStack(bx + dx, t, zc, ry, 3));
        }
        if (kind === "run" && shoeM) along(3).forEach((dx) => { inst(shoeM, "run", bx + dx - 0.075, t, zc, ry + 0.1); inst(shoeM, "run", bx + dx + 0.075, t, zc, ry + 0.16); });
        if (kind === "bottles") { if (li % 2 === 0 && bottleM) along(7).forEach((dx, k) => inst(bottleM, "bottle", bx + dx, t, zc + (k % 2 ? 0.06 : -0.06), 0, 1, gourde)); else if (thermM) along(5).forEach((dx) => inst(thermM, "thermos", bx + dx, t, zc, 0.4, 1, gourde)); }
        if (kind === "camping") {
          if (li === 0) along(4).forEach((dx, k) => inst(sacks[(k + bi) % 4], `sack${(k + bi) % 4}`, bx + dx, t, zc, k * 0.7));
          else if (li === 1 && thermM) along(5).forEach((dx) => inst(thermM, "thermos", bx + dx, t, zc, 0.4, 1, gourde));
          else along(2, 1.0).forEach((dx, k) => { inst(tentBags[(k + bi) % 3], `tbag${(k + bi) % 3}`, bx + dx, t, zc - 0.1, ry); inst(tentBags[(k + bi + 1) % 3], `tbag${(k + bi + 1) % 3}`, bx + dx, t, zc + 0.1, ry); });
        }
        if (kind === "fitness") {
          if (li === 0 && P9.kettlebell) along(4).forEach((dx, k) => inst(P9.kettlebell, "kb", bx + dx, t, zc, ry + 0.3 * k));
          else if (li === 1 && P9.dumbbell_hex) along(3).forEach((dx) => { inst(P9.dumbbell_hex, "dh", bx + dx, t, zc - 0.09, ry); inst(P9.dumbbell_hex, "dh", bx + dx, t, zc + 0.09, ry); });
          else if (yogaL.length) { [-0.285, 0.285].forEach((dx, k) => { inst(yogaL[(k + bi) % 4], `yoga${(k + bi) % 4}`, bx + dx, t, zc - 0.088, ry, 0.9); inst(yogaL[(k + bi + 1) % 4], `yoga${(k + bi + 1) % 4}`, bx + dx, t, zc + 0.088, ry, 0.9); }); inst(yogaL[(bi + 2) % 4], `yoga${(bi + 2) % 4}`, bx, t + 0.145, zc, ry, 0.9); }
        }
        if (kind === "balls") { const k0 = (li + bi) % 4, p = BALLS[k0]; if (p) along(4).forEach((dx) => inst(p, `b${k0}`, bx + dx, t, zc + (rr9() - 0.5) * 0.06, k0 === 3 ? ry : rr9() * 6, 1, ballon)); }
        if (kind === "cycle") {
          if (li === 0 && pumpM) along(4).forEach((dx) => inst(pumpM, "pump", bx + dx, t, zc, 0.2));
          else if (li === 1 && P9.bike_helmet) [-0.27, 0.27].forEach((dx) => inst(P9.bike_helmet, "helm", bx + dx, t, zc, ry));
          else if (li === 2 && bottleM) along(7).forEach((dx, k) => inst(bottleM, "bottle", bx + dx, t, zc + (k % 2 ? 0.06 : -0.06), 0, 1, gourde));
          else along(3).forEach((dx) => boxStack(bx + dx, t, zc, ry, 2));
        }
        if (kind === "boxes") along(3).forEach((dx) => boxStack(bx + dx, t, zc, ry, 3));
      });
    }
    // mur nord : Randonnée · Camping · Running & Fitness
    wallBays(10.45, 5, SZ1 + 0.12, 1, "RANDONNÉE", ["hooks", "shoes", "hooks", "shoes", "bottles"]);
    wallBays(16.7, 4, SZ1 + 0.12, 1, "CAMPING", ["camping", "camping", "bottles", "camping"]);
    wallBays(21.7, 5, SZ1 + 0.12, 1, "RUNNING & FITNESS", ["run", "fitness", "bottles", "fitness", "run"]);
    // mur sud : Sports collectifs · Cycle
    wallBays(15.0, 6, SZ2 - 0.12, -1, "SPORTS COLLECTIFS", ["balls", "balls", "rackets", "balls", "balls", "rackets"]);
    wallBays(22.5, 4, SZ2 - 0.12, -1, "CYCLE", ["cycle", "cycle", "cycle", "cycle"]);
    // les inventions de la salle Sport, au-dessus des sports collectifs (`stand` : vues depuis l'allée centrale)
    accrocherCadres(a, "boutique", [0, 1, 2, 3, 4].map((i) => ["S", 15.75 + i * 1.5, SZ2, 3.4, 1.1, 0.85, { style: "black", noCartel: true, stand: 6.4 }]));
    // pagaies en éventail au-dessus du camping
    if (P9.paddle) [[18.9, 0.3], [19.2, 0], [19.5, -0.3]].forEach(([x, a]) => { const inner = P9.paddle.clone(); inner.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(inner); g.rotation.z = Math.PI / 2 + a; g.position.set(x, 3.3, SZ1 + 0.135); scene.add(g); });

    // --- îlots double face (fitness / running) ---
    function island(x1, x2, z, name, kinds) {
      const W = x2 - x1, cx = (x1 + x2) / 2;
      add(new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, 0.9), darkMetal), cx, 0.05, z);
      add(new THREE.Mesh(new THREE.BoxGeometry(W, 1.45, 0.04), pegMat), cx, 0.82, z);
      for (let x = x1; x <= x2 + 0.01; x += W / Math.round(W / 1.25)) add(new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.55, 0.06), metal), x, 0.8, z);
      for (const d of [-1, 1]) [0.35, 0.8, 1.25].forEach((y, li) => { add(new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.025, 0.38), shelfMat), cx, y, z + d * 0.22); add(new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.04, 0.012), railMat), cx, y - 0.005, z + d * 0.415); const nb = Math.round(W / 1.25); for (let b = 0; b < nb; b++) fillBay(kinds[(b + (d > 0 ? 1 : 0)) % kinds.length], x1 + (b + 0.5) * (W / nb), z + d * 0.22, d, d > 0 ? 0 : Math.PI, [y], li, b); });
      sign(textCanvas([{ text: name, font: '800 56px "Inter", system-ui, sans-serif', color: "#FFFFFF", y: 46, spacing: "4px" }], 900, 92, { bg: BLUE }), 1.6, 0.17, cx, 1.62, z, 0, { metalness: 0, transparent: false, side: THREE.DoubleSide });
      extraRects.push([x1 - 0.1, z - 0.55, x2 + 0.1, z + 0.55]);
    }
    island(13.0, 17.0, -6.6, "FITNESS", ["fitness", "bottles", "fitness"]);
    island(18.4, 22.4, -6.6, "RUNNING", ["run", "run", "boxes"]);

    // --- bacs grillagés pleins de ballons (football, basket) ---
    const wireMat = new THREE.MeshStandardMaterial({ color: "#C8CCD0", metalness: 0.8, roughness: 0.3 });
    function wireBin(bx, bz, R, H) {
      const g = new THREE.Group(); g.position.set(bx, 0, bz); scene.add(g); const n = Math.round(R * 62);
      const wires = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.005, 0.005, H, 4), wireMat, n); for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; wires.setMatrixAt(k, new THREE.Matrix4().makeTranslation(Math.cos(a) * R, H / 2, Math.sin(a) * R)); } g.add(wires);
      [0.02, H / 2, H].forEach((y) => g.add(place(new THREE.Mesh(new THREE.TorusGeometry(R, 0.008, 6, 48), wireMat), { position: V(0, y, 0), rotation: new THREE.Euler(Math.PI / 2, 0, 0) })));
      g.add(place(new THREE.Mesh(new THREE.CircleGeometry(R, 32), darkMetal), { position: V(0, 0.03, 0), rotation: new THREE.Euler(-Math.PI / 2, 0, 0) }));
      extraCircles.push([bx, bz, R + 0.1]);
    }
    const binBalls = (p3, key, bx, bz, n, seed) => { const r5 = rng(seed); for (let k = 0; k < n; k++) { const a = r5() * Math.PI * 2, rr = Math.sqrt(r5()) * 0.3, lay2 = Math.floor(k / 7); inst(p3, key, bx + Math.cos(a) * rr, 0.05 + lay2 * 0.2 + r5() * 0.04, bz + Math.sin(a) * rr, r5() * 6, 1, ballon); } };
    [[15.6, 1.9], [16.9, 1.9]].forEach(([bx, bz], bi) => { wireBin(bx, bz, 0.45, 0.72); binBalls(bi ? P9.basketball || footballP : footballP, bi ? "b1" : "b0", bx, bz, 22, 90 + bi); });
    // têtes d'îlot : bac de tapis de yoga roulés debout, bac de chaussettes
    wireBin(12.42, -6.6, 0.33, 0.42);
    if (P9.yoga_mat) { const yogaS = [P9.yoga_mat, recolor(P9.yoga_mat, "#6C5CE7"), recolor(P9.yoga_mat, "#2E86DE"), recolor(P9.yoga_mat, "#E8735A")]; [[0, 0], ...Array.from({ length: 6 }, (_, k) => [Math.cos(k * 1.047) * 0.2, Math.sin(k * 1.047) * 0.2])].forEach(([dx, dz], k) => inst(yogaS[k % 4], `yogaS${k % 4}`, 12.42 + dx, 0.03, -6.6 + dz, k)); }
    wireBin(22.98, -6.6, 0.45, 0.72);
    const sockP = (col, band) => {
      const s = new THREE.Shape(); s.moveTo(-0.045, 0.36); s.lineTo(0.045, 0.36); s.lineTo(0.045, 0.12); s.quadraticCurveTo(0.05, 0.085, 0.09, 0.08); s.lineTo(0.15, 0.07); s.quadraticCurveTo(0.2, 0.06, 0.195, 0.025); s.quadraticCurveTo(0.185, 0, 0.15, 0); s.lineTo(0, 0); s.quadraticCurveTo(-0.05, 0, -0.045, 0.06);
      const g = new THREE.Group(); g.add(place(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelSize: 0.01, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 10 }), fab(col)), { position: V(0, 0.01, -0.01) }));
      g.add(place(new THREE.Mesh(new RoundedBoxGeometry(0.114, 0.03, 0.048, 2, 0.01), fab(band)), { position: V(0, 0.32, 0) })); return g;
    };
    const socks = [sockP("#F4F4F1", BLUE), sockP("#1E2124", "#F4F4F1")];
    for (let k = 0; k < 30; k++) { const an = k * 2.4, r = 0.06 + (k % 5) * 0.05; inst(socks[k % 2], `sock${k % 2}`, 22.98 + Math.cos(an) * r, k < 15 ? 0.05 : 0.46, -6.6 + Math.sin(an) * r, k * 1.7, 1, chaussettes); }
    add(new THREE.Mesh(new THREE.BoxGeometry(1, 1.1, 0.03), pegMat), 22.98, 1.27, -6.62);
    [-0.36, -0.06, 0.24].forEach((dx, k) => inst(socks[k % 2], `sock${k % 2}`, 22.98 + dx, 1.08, -6.57, 0, 1, chaussettes));
    productTag(chaussettes, 22.98, 1.68, -6.59, 0, 0.96);
    standPoints[chaussettes.id] = { x: 22.98, z: -4.4, yaw: 0 };
    // « Voir dans le musée » (/?voir=<id>) : devant l'estrade camping, le podium, les bacs à ballons et les gourdes du rayon camping.
    standPoints[tente.id] = { x: 22.7, z: -4.0, yaw: Math.PI };
    standPoints[sac.id] = { x: 15.6, z: -1.8, yaw: Math.PI / 2 };
    standPoints[ballon.id] = { x: 16.25, z: -0.3, yaw: Math.PI };
    standPoints[gourde.id] = { x: 19.83, z: -7.9, yaw: 0 };

    // --- grande estrade camping en gazon synthétique : trois tentes montées, chaises, glacière ---
    { const x1 = 18.2, x2 = 27.6, z1 = -1.6, z2 = 1.9;
      add(new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, 0.14, z2 - z1), M.oakFloor), (x1 + x2) / 2, 0.07, (z1 + z2) / 2);
      add(new THREE.Mesh(new THREE.BoxGeometry(x2 - x1 - 0.08, 0.02, z2 - z1 - 0.08), grassMat), (x1 + x2) / 2, 0.15, (z1 + z2) / 2);
      [[P9.tent_dome_green, 19.45, 0.0, 0.3], [P9.tent_family_red, 22.7, -0.05, -0.1], [P9.tent_dome_blue, 26.1, -0.1, -0.35]].forEach(([p, x, z, r]) => { if (!p) return; const o = p.clone(); o.position.set(x, 0.16, z); o.rotation.y = r; scene.add(o); markClick(o, tente); });
      if (P9.camping_chair) [[20.95, 1.3, 0.45], [24.45, 1.32, -0.5]].forEach(([x, z, r]) => { const o = P9.camping_chair.clone(); o.position.set(x, 0.16, z); o.rotation.y = r; scene.add(o); });
      if (P9.cooler_open) { const o = P9.cooler_open.clone(); o.position.set(23.55, 0.16, 1.45); o.rotation.y = -0.2; scene.add(o); }
      inst(sacks[0], "sack0", 18.75, 0.16, 1.45, 0.2); inst(sacks[2], "sack2", 18.98, 0.16, 1.6, 1.1); inst(tentBags[0], "tbag0", 25.2, 0.16, 1.55, 0.3);
      [20.6, 25.0].forEach((x) => { const s = new THREE.SpotLight("#FFF2E0", 22, 9, 0.75, 0.6, 2); s.position.set(x, SH2 - 0.2, 0.3); s.target.position.set(x, 0, 0.1); scene.add(s, s.target); });
      extraRects.push([x1 - 0.1, z1 - 0.1, x2 + 0.1, z2 + 0.1]);
    }

    // --- podium : sac de trekking vedette ---
    { const pod = new THREE.Group(); pod.position.set(13.4, 0, -1.8); scene.add(pod);
      pod.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.5, 48), M.white), { position: V(0, 0.25, 0) }));
      pod.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.02, 8, 64), blueMat), { position: V(0, 0.5, 0), rotation: new THREE.Euler(Math.PI / 2, 0, 0) }));
      const hero = P9.backpack_trekking ? P9.backpack_trekking.clone() : null; if (hero) { hero.position.set(0, 0.5, 0); hero.rotation.y = -0.6; pod.add(hero); } markClick(pod, sac);
      const ps = new THREE.SpotLight("#FFF6EA", 16, 6, 0.4, 0.6, 2); ps.position.set(13.4, SH2 - 0.2, -1.0); ps.target.position.set(13.4, 0.8, -1.8); scene.add(ps, ps.target); extraCircles.push([13.4, -1.8, 0.8]); }

    // --- coin musculation : rack d'haltères et kettlebells ---
    if (P9.dumbbell_rack) { const o = P9.dumbbell_rack.clone(); o.position.set(24.6, 0, -4.15); o.rotation.y = -Math.PI / 2; scene.add(o); extraRects.push([23.7, -5.1, 25.5, -3.2]);
      if (P9.kettlebell) [-0.45, -0.15, 0.15, 0.45].forEach((dz, k) => inst(P9.kettlebell, "kb", 23.98, 0, -4.15 + dz, 0.4 * k)); }

    // --- rayon vélo (mur est) : six vélos alignés, roue arrière dans le râtelier ---
    { const bk = [P9.bike_mtb, P9.bike_city]; add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 4.4), darkMetal), 27.62, 0.03, -6.55);
      for (let k = 0; k < 6; k++) { const z = -8.5 + k * 0.78, p = bk[k % 2]; if (p) inst(p, k % 2 ? "bikeC" : "bikeM", 26.95, 0, z, Math.PI, 1, velo); add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.05), darkMetal), 27.66, 0.17, z + 0.07); }
      productTag(velo, SX2 - 0.14, 1.65, -6.55, -Math.PI / 2, 1.8); standPoints[velo.id] = { x: 24.5, z: -6.55, yaw: -Math.PI / 2 };
      extraRects.push([25.95, -9.0, 28, -4.1]); }

    // --- caisses près de l'entrée, paniers à roulettes ---
    const blackPlastic = new THREE.MeshStandardMaterial({ color: "#16181B", roughness: 0.45 });
    function posScreen(ci) {
      const c = canvas(512, 330), g = c.getContext("2d"); g.fillStyle = "#0B1724"; g.fillRect(0, 0, 512, 330); g.fillStyle = "#0082C3"; g.fillRect(0, 0, 512, 52);
      g.fillStyle = "#FFFFFF"; g.font = '700 28px "Inter", system-ui, sans-serif'; g.fillText(`CAISSE ${ci + 1}`, 18, 36);
      [["Sac à dos 20 L", "34,99"], ["Gourde 0,5 L", "9,99"], ["Ballon taille 5", "12,99"]].forEach(([t, pr], k) => { g.fillStyle = k % 2 ? "#13263A" : "#0F2032"; g.fillRect(12, 66 + k * 52, 488, 46); g.fillStyle = "#DCE8FA"; g.font = '500 24px "Inter", system-ui, sans-serif'; g.fillText(t, 26, 97 + k * 52); g.textAlign = "right"; g.fillText(`${pr} €`, 486, 97 + k * 52); g.textAlign = "left"; });
      g.fillStyle = "#F2C14E"; g.font = '800 34px "Inter", system-ui, sans-serif'; g.fillText("TOTAL", 26, 296); g.textAlign = "right"; g.fillText("57,97 €", 486, 296); g.textAlign = "left";
      const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      const grp = new THREE.Group(); grp.position.set(0.65, 0.9, -0.12); grp.rotation.y = Math.PI;
      grp.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.02, 24), blackPlastic), { position: V(0, 0.01, 0) }));
      grp.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.03), blackPlastic), { position: V(0, 0.11, 0) }));
      const head = new THREE.Group(); head.position.set(0, 0.26, 0); head.rotation.x = -0.28; grp.add(head);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.27, 0.03), blackPlastic));
      head.add(place(new THREE.Mesh(new THREE.PlaneGeometry(0.37, 0.24), new THREE.MeshStandardMaterial({ map: t, emissive: "#FFFFFF", emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.25 })), { position: V(0, 0, 0.016) }));
      return grp;
    }
    function posTerminal() {
      const c = canvas(128, 96), g = c.getContext("2d"); g.fillStyle = "#0E1A26"; g.fillRect(0, 0, 128, 96); g.fillStyle = "#7BD389"; g.font = '700 20px "Inter", sans-serif'; g.fillText("57,97 €", 12, 40); g.fillStyle = "#DCE8FA"; g.font = '500 14px "Inter", sans-serif'; g.fillText("Sans contact", 12, 70);
      const t = tex(c); const grp = new THREE.Group();
      grp.add(place(new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.03, 0.17, 2, 0.01), blackPlastic), { position: V(0, 0.015, 0), rotation: new THREE.Euler(-0.12, 0, 0) }));
      grp.add(place(new THREE.Mesh(new THREE.PlaneGeometry(0.065, 0.05), new THREE.MeshStandardMaterial({ map: t, emissive: "#FFFFFF", emissiveMap: t, emissiveIntensity: 0.5 })), { position: V(0, 0.033, -0.035), rotation: new THREE.Euler(-Math.PI / 2 - 0.12, 0, 0) }));
      return grp;
    }
    [[12.7, 0.9], [12.7, 2.9]].forEach(([cx, cz], ci) => { const ck = new THREE.Group(); ck.position.set(cx, 0, cz); scene.add(ck);
      ck.add(place(new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.9, 0.62, 3, 0.03), new THREE.MeshStandardMaterial({ color: "#F4F5F6", roughness: 0.45 })), { position: V(0, 0.45, 0) }));
      ck.add(place(new THREE.Mesh(new THREE.BoxGeometry(2.21, 0.5, 0.01), blueMat), { position: V(0, 0.45, 0.315) }));
      if (LOGO_W) ck.add(place(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5 * 420 / 2048), new THREE.MeshStandardMaterial({ map: tex(logoCanvas(LOGO_W)), transparent: true, roughness: 0.4 })), { position: V(0, 0.45, 0.3215) }));
      ck.add(place(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, 0.5), new THREE.MeshStandardMaterial({ color: "#1C1C1C", roughness: 0.8 })), { position: V(-0.4, 0.91, 0) }));
      ck.add(posScreen(ci)); const term = posTerminal(); term.position.set(0.15, 0.9, 0.2); term.rotation.y = 0.3; ck.add(term);
      ck.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 8), darkMetal), { position: V(1.05, 1.6, -0.25) }));
      ck.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.04), blueMat), { position: V(1.05, 2.35, -0.25) }));
      sign(textCanvas([{ text: `CAISSE ${ci + 1}`, font: '800 64px "Inter", sans-serif', color: "#FFFFFF", y: 60 }], 512, 120), 0.46, 0.11, cx + 1.05, 2.35, cz - 0.25 + 0.025, 0, { metalness: 0 });
      if (succM) { const s4 = succM.clone(); s4.position.set(-0.9, 0.9, 0.1); ck.add(s4); }
      extraRects.push([cx - 1.15, cz - 0.36, cx + 1.15, cz + 0.36]); });
    if (P9.shopping_basket) { [[10.55, -1.4, 0.1], [10.55, -0.78, -0.06], [11.15, -1.1, 0.25]].forEach(([x, z, r]) => { const o = P9.shopping_basket.clone(); o.position.set(x, 0, z); o.rotation.y = r; scene.add(o); }); extraRects.push([10.2, -1.75, 11.5, -0.45]); }

    // --- panneaux de rayon suspendus ---
    [["RANDONNÉE", 13.5, -8.0], ["CAMPING", 22.7, 0.2], ["FITNESS", 15.0, -5.2], ["RUNNING", 20.4, -5.2], ["SPORTS COLLECTIFS", 18.2, 2.6], ["CYCLE", 26.9, -6.6], ["CAISSES", 12.7, 1.9]].forEach(([t9, x, z]) => {
      const c9 = textCanvas([{ text: t9, font: '800 74px "Inter", system-ui, sans-serif', color: "#0082C3", y: 70, spacing: "4px" }], 1024, 140, { bg: "#FFFFFF" });
      const w9 = Math.max(1.3, t9.length * 0.13); for (const ry of [0, Math.PI]) sign(c9, w9, 0.32, x, 3.95, z + (ry ? -0.012 : 0.012), ry, { metalness: 0, transparent: false });
      [-w9 / 2 + 0.08, w9 / 2 - 0.08].forEach((dx) => add(new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, SH2 - 4.11, 4), darkMetal), x + dx, (SH2 + 4.11) / 2, z));
    });
    plantes([[10.8, 3.4], [10.75, -7.0]], 1.5, 0.45);
    flushInst();
  }

  return {};
}
