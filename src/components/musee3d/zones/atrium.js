// Zone du musée 3D : Atrium d'entrée (salle Société, #76) : grand salon, horloge, jardin intérieur.
// Portée de la maquette V10 ; les cadres viennent du plan du musée (plan/types.ts).
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as THREE from "three";
import { accrocherCadres } from "./accrocher.js";

/** Construit la zone dans la scène ; reçoit le moteur commun (`Atelier`), rend ce que la boucle anime. */
export async function construire(a) {
  const { LOGO_W, M, V, add, bust, canvas, ceiling, extraCircles, extraRects, floor, isTouch, logoCanvas, manifest, model, place, plant, reduceMotion, scene, sign, strip, tex, textCanvas, wall } = a;
  /* ===== GRAND SALON : musée + casino ===== */
  const HH = 7;
  floor(M.parquet, -10, -14, 10, 8);
  // plafond en plâtre + verrière centrale
  // plafond en plâtre percé autour de la verrière (la lumière du jour passe par le trou)
  [[-10, -14, 10, -12], [-10, 6, 10, 8], [-10, -12, -8, 6], [8, -12, 10, 6]].forEach(([x1, z1, x2, z2]) => ceiling(M.plaster, x1, z1, x2, z2, HH));
  const sky = ceiling(M.sky, -8, -12, 8, 6, HH - 0.02); sky.userData.sky = true;
  [[-8, -3, 0.3, 18.6], [8, -3, 0.3, 18.6], [0, -3, 0.14, 18]].forEach(([x, z, w, d]) => add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, d), M.plaster), x, HH - 0.18, z));
  [[0, -12, 16.6, 0.3], [0, 6, 16.6, 0.3], [0, -7.5, 16, 0.14], [0, -3, 16, 0.14], [0, 1.5, 16, 0.14]].forEach(([x, z, w, d]) => add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, d), M.plaster), x, HH - 0.18, z));
  const skyLight = new THREE.RectAreaLight("#FFF6EA", 2.4, 16, 18); skyLight.position.set(0, HH - 0.05, -3); skyLight.lookAt(0, 0, -3); scene.add(skyLight);
  // murs (damas) avec portes
  wall(-10, -14, -1.3, -14, HH, M.damask, M.sante); wall(1.3, -14, 10, -14, HH, M.damask, M.sante); wall(-1.3, -14, 1.3, -14, HH - 3.8, M.damask, M.sante, 3.8);
  wall(-10, 8, -1.3, 8, HH, M.espace, M.damask); wall(1.3, 8, 10, 8, HH, M.espace, M.damask); wall(-1.3, 8, 1.3, 8, HH - 3.8, M.espace, M.damask, 3.8);
  wall(-10, -14, -10, -13.2, HH, M.damask, M.jeu); wall(-10, -13.2, -10, -10.8, HH - 3.6, M.damask, M.jeu, 3.6); wall(-10, -10.8, -10, -10, HH, M.damask, M.jeu);
  wall(-10, -10, -10, -6, HH, M.damask, M.charcoal);
  wall(-10, -2, -10, 2, HH, M.damask, M.charcoal);
  wall(-10, 2, -10, 3.8, HH, M.damask, M.climat); wall(-10, 3.8, -10, 6.2, HH - 3.6, M.damask, M.climat, 3.6); wall(-10, 6.2, -10, 8, HH, M.damask, M.climat);
  wall(-10, -6, -10, -2, HH - 3.6, M.damask, M.charcoal, 3.6);
  wall(10, -14, 10, -13.2, HH, M.comm, M.damask); wall(10, -13.2, 10, -10.8, HH - 3.6, M.comm, M.damask, 3.6); wall(10, -10.8, 10, -10, HH, M.comm, M.damask);
  wall(10, -10, 10, -6, HH, M.wallShop, M.damask);
  wall(10, -2, 10, 2, HH, M.wallShop, M.damask);
  wall(10, 2, 10, 4, HH, M.wallShop, M.damask); wall(10, 4, 10, 8, HH, M.damask);
  wall(10, -6, 10, -2, HH - 3.6, M.wallShop, M.damask, 3.6);
  // lambris bois sombre, cimaise et corniche
  const hallSegs = [[-10, -14, -1.4, -14, [0, 1]], [1.4, -14, 10, -14, [0, 1]], [-10, 8, -1.4, 8, [0, -1]], [1.4, 8, 10, 8, [0, -1]], [-10, -14, -10, -13.3, [1, 0]], [-10, -10.7, -10, -6, [1, 0]], [-10, -2, -10, 3.7, [1, 0]], [-10, 6.3, -10, 8, [1, 0]], [10, -14, 10, -13.3, [-1, 0]], [10, -10.7, 10, -6, [-1, 0]], [10, -2, 10, 8, [-1, 0]]];
  hallSegs.forEach(([x1, z1, x2, z2, n]) => { strip(x1, z1, x2, z2, n, 0.55, 1.1, 0.04, M.wainscot); strip(x1, z1, x2, z2, n, 1.12, 0.07, 0.07, M.wainscot); strip(x1, z1, x2, z2, n, 0.08, 0.16, 0.06, M.black); });
  [[-10, -14, 10, -14, [0, 1]], [-10, 8, 10, 8, [0, -1]], [-10, -14, -10, 8, [1, 0]], [10, -14, 10, 8, [-1, 0]]].forEach(([x1, z1, x2, z2, n]) => { strip(x1, z1, x2, z2, n, HH - 0.2, 0.4, 0.22, M.plaster); strip(x1, z1, x2, z2, n, HH - 0.52, 0.12, 0.12, M.plaster); strip(x1, z1, x2, z2, n, HH - 0.66, 0.05, 0.06, M.goldSmooth); });
  // chambranles de porte en bois
  [-10, 10].forEach((x) => { [-6.1, -1.9].forEach((z) => add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.6, 0.22), M.wainscot), x, 1.8, z)); add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 4.66), M.wainscot), x, 3.75, -4); add(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 4.9), M.goldSmooth), x, 3.96, -4); });
  // enseignes au-dessus des portes
  sign(textCanvas([{ text: "SALLE DES DÉFIS", font: '700 64px "Inter", system-ui, sans-serif', color: "#D4AF37", y: 64, spacing: "10px" }], 1024, 128), 2.4, 0.3, -9.86, 4.45, -4, Math.PI / 2);
  if (LOGO_W) { add(new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.74, 3.3, 2, 0.02), new THREE.MeshStandardMaterial({ color: "#0082C3", roughness: 0.4 })), 9.86, 4.3, -4); sign(logoCanvas(LOGO_W), 2.9, 2.9 * 420 / 2048, 9.825, 4.3, -4, -Math.PI / 2, { metalness: 0 }); }
  else sign(textCanvas([{ text: "BOUTIQUE SPORT", font: '700 64px "Inter", system-ui, sans-serif', color: "#D4AF37", y: 64, spacing: "10px" }], 1024, 128), 2.4, 0.3, 9.86, 4.45, -4, -Math.PI / 2);

  // grande horloge (2006 → 2046)
  const clock = new THREE.Group(); clock.position.set(0, 5.3, -13.84); clock.scale.setScalar(0.75); scene.add(clock);
  const faceC = canvas(1024, 1024), fg = faceC.getContext("2d");
  fg.fillStyle = "#F3ECDD"; fg.beginPath(); fg.arc(512, 512, 500, 0, 7); fg.fill(); fg.strokeStyle = "#3A2A12"; fg.lineWidth = 6; fg.beginPath(); fg.arc(512, 512, 440, 0, 7); fg.stroke();
  const roman = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  fg.fillStyle = "#2A1F10"; fg.font = '600 78px "Fraunces", Georgia, serif'; fg.textAlign = "center"; fg.textBaseline = "middle";
  roman.forEach((t, i) => { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; fg.fillText(t, 512 + Math.cos(a) * 365, 512 + Math.sin(a) * 365); });
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; fg.lineWidth = i % 5 ? 3 : 8; fg.beginPath(); fg.moveTo(512 + Math.cos(a) * 470, 512 + Math.sin(a) * 470); fg.lineTo(512 + Math.cos(a) * (i % 5 ? 450 : 435), 512 + Math.sin(a) * (i % 5 ? 450 : 435)); fg.stroke(); }
  fg.font = '600 46px "Fraunces", Georgia, serif'; fg.fillText("2006 · 2046", 512, 640); fg.font = '600 34px "Inter", sans-serif'; fg.fillText("MUSÉE 2046", 512, 380);
  const faceT = tex(faceC); faceT.wrapS = faceT.wrapT = THREE.ClampToEdgeWrapping;
  clock.add(place(new THREE.Mesh(new THREE.CircleGeometry(1.25, 96), new THREE.MeshStandardMaterial({ map: faceT, roughness: 0.6 })), { position: V(0, 0, 0.06) }));
  clock.add(place(new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.09, 20, 120), M.gold), { position: V(0, 0, 0.06) }));
  clock.add(place(new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.05, 16, 120), M.goldSmooth), { position: V(0, 0, 0.04) }));
  const hourHand = new THREE.Group(), minHand = new THREE.Group(); hourHand.position.z = minHand.position.z = 0.1; clock.add(hourHand, minHand);
  hourHand.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.02), M.black), { position: V(0, 0.26, 0) }));
  minHand.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.95, 0.02), M.black), { position: V(0, 0.42, 0.01) }));
  clock.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), M.goldSmooth), { position: V(0, 0, 0.12) }));
  const clockSpot = new THREE.SpotLight("#FFE2B8", 40, 10, 0.35, 0.6, 2); clockSpot.position.set(0, 6.6, -11.4); clockSpot.target.position.set(0, 5.3, -14); scene.add(clockSpot, clockSpot.target);

  // tableaux du salon : les inventions de la salle Société (`stand` : recul du visiteur, devant les poufs et les massifs)
  accrocherCadres(a, "atrium", [
    ["N", -5.7, -14, 2.65, 1.3, 2.0, { style: "ornate" }],
    ["N", 5.7, -14, 2.7, 2.4, 1.6, { style: "ornate" }],
    ["S", -6.4, 8, 2.6, 2.1, 1.4, { style: "ornate", stand: 3.5 }],
    ["S", 6.2, 8, 2.6, 2.1, 1.4, { style: "ornate", stand: 3.5 }],
    ["W", -10, -0.6, 2.4, 0.8, 1.1, { style: "ornate", stand: 2 }],
  ]);

  [[-5, -3], [5, -3]].forEach(([x, z]) => { const pl = new THREE.PointLight("#FFE2C0", 26, 16, 2); pl.position.set(x, 5.8, z); scene.add(pl); });


  // (V9) les banquettes laissent la place aux massifs-bancs du jardin
  // urnes de marbre sur socles
  const urnPts = [[0, 0], [0.18, 0], [0.2, 0.05], [0.1, 0.12], [0.12, 0.2], [0.26, 0.38], [0.24, 0.55], [0.14, 0.64], [0.17, 0.7], [0, 0.7]].map(([x, y]) => new THREE.Vector2(x, y));
  [[-7.7, -13.3], [7.7, -13.3]].forEach(([x, z], i) => { add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.1, 0.6), M.black), x, 0.55, z); if (bust) { const b = i ? bust.clone() : bust; b.position.set(x, 1.1, z); b.rotation.y = i ? -0.5 : 0.5; scene.add(b); } else add(new THREE.Mesh(new THREE.LatheGeometry(urnPts, 40), M.marble), x, 1.1, z); });
  scene.add(new THREE.HemisphereLight("#FFEFD8", "#2A160E", 0.14));
  // lumière du jour qui tombe de la verrière : seule source qui projette des ombres douces au sol
  const sun = new THREE.SpotLight("#FFF1DC", isTouch ? 380 : 640, 40, 0.56, 0.35, 2);
  sun.position.set(1.5, 19, -2.5); sun.target.position.set(0, 0, -3.2); scene.add(sun, sun.target);
  if (!isTouch) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5; sun.shadow.camera.near = 8; sun.shadow.camera.far = 26; }

  /* ===== ATRIUM D'ENTRÉE V9 : vrai jardin intérieur sous la verrière (arbres, massifs, bancs, coins salon) ===== */
  {
    const [sofaM, armM, ottoM, sideM, vaseM, urnM, sconceM, succM2] = await Promise.all(["sofa", "armchair", "ottoman", "side_table", "ceramic_vase", "brass_urn", "wall_sconce", "succulent_pot"].map((k) => model([k], null)));
    const mk = Object.keys(manifest.models || {});
    const treeKeys = mk.filter((k) => /tree|ficus|olive|palm|pachira|monstera|fig|strelitzia|bird_of_paradise|dracaena/i.test(k));
    const shrubKeys = mk.filter((k) => /shrub|bush|fern|calathea|philodendron|snake|anthurium|plant_0[13]|potted_plant_0[13]/i.test(k) && !/succulent|tree/i.test(k));
    const treeBy = {}; await Promise.all(treeKeys.map(async (k) => { const o = await model([k], null); if (o) treeBy[k] = o; }));
    const trees = Object.values(treeBy);
    const shrubs = (await Promise.all(shrubKeys.map((k) => model([k], null)))).filter(Boolean);
    const hOf = (o) => new THREE.Box3().setFromObject(o).getSize(V(0, 0, 0)).y;
    let ti = 0, si = 0;
    const greenery = [];
    // hauteur du pot d'origine (nœuds « _pot », « dirt », « soil »…) : on l'enfonce sous le bord de la jardinière pour ne garder que le feuillage
    // hauteur du pot d'origine : partie ou matériau nommé pot / terre (mots entiers, CamelCase découpé, préfixe commun du modèle retiré)
    const normName = (nm) => String(nm || "").replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase().replace(/[^a-z0-9]+/g, "_");
    const potWord = (n) => /(^|_)(pot|dirt|soil|ground|planter|vase)(_|$|\d)/.test(n);
    function potTopOf(o) { o.updateMatrixWorld(true); const ms = []; o.traverse((m) => { if (m.isMesh) ms.push(m); }); if (ms.length < 2) return -Infinity;
      const names = ms.map((m) => normName(m.name)); let pre = names[0]; names.forEach((n) => { while (pre && !n.startsWith(pre)) pre = pre.slice(0, -1); });
      let top = -Infinity; ms.forEach((m, i) => { const hit = potWord(names[i].slice(pre.length)) || (Array.isArray(m.material) ? m.material : [m.material]).some((mt) => potWord(normName(mt && mt.name))); if (hit) top = Math.max(top, new THREE.Box3().setFromObject(m, true).max.y); }); return top; }
    function placeGreen(pool, fallbackScale, x, z, h, rimY = 0) { let o; if (pool.length) { o = pool[(pool === trees ? ti++ : si++) % pool.length].clone(); const hy = hOf(o); if (hy > 0) o.scale.multiplyScalar(h / hy); } else if (plant) { o = plant.clone(); o.scale.multiplyScalar((h / 0.95) * fallbackScale); } else return null; const pt = rimY > 0 ? potTopOf(o) : -Infinity; o.position.set(x, rimY > 0 ? rimY - (Number.isFinite(pt) ? pt : 0) - 0.015 : 0, z); o.rotation.y = (x * 7.3 + z * 3.1) % 6.28; scene.add(o); greenery.push(o); return o; }
    // grandes jardinières design (anthracite) pour les arbres isolés
    const planterMat = new THREE.MeshStandardMaterial({ color: "#2E2C2A", roughness: 0.55, metalness: 0.05 });
    function planter(x, z, r, hgt, square = false) { add(new THREE.Mesh(square ? new RoundedBoxGeometry(r * 2, hgt, r * 2, 3, 0.03) : new THREE.CylinderGeometry(r, r * 0.86, hgt, 40), planterMat), x, hgt / 2, z); const top = add(new THREE.Mesh(square ? new THREE.PlaneGeometry(r * 2 - 0.08, r * 2 - 0.08) : new THREE.CircleGeometry(r - 0.04, 32), soil), x, hgt - 0.03, z); top.rotation.x = -Math.PI / 2; return hgt - 0.03; }
    const tree = (x, z, h, y0 = 0) => placeGreen(trees, 1, x, z, h, y0), shrub = (x, z, h, y0 = 0) => placeGreen(shrubs, 1, x, z, h, y0);
    // arbre précis (clé du manifeste) ; à défaut, l'arbre suivant du lot
    const treeK = (re, x, z, h, y0 = 0) => { const k = Object.keys(treeBy).find((kk) => re.test(kk)); if (!k) return tree(x, z, h, y0); const keep = trees.slice(); trees.length = 0; trees.push(treeBy[k]); const sv = ti; const o = placeGreen(trees, 1, x, z, h, y0); trees.length = 0; trees.push(...keep); ti = sv; return o; };
    const stoneP = new THREE.MeshStandardMaterial({ color: "#D9D2C5", roughness: 0.6 }), soil = new THREE.MeshStandardMaterial({ color: "#3A2A1C", roughness: 1 });
    // jardinière ronde centrale avec banc circulaire et un arbre
    add(new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.05, 0.5, 64), stoneP), 0, 0.25, -4.0);
    add(new THREE.Mesh(new THREE.CircleGeometry(1.92, 48), soil), 0, 0.501, -4.0).rotation.x = -Math.PI / 2;
    add(new THREE.Mesh(new THREE.LatheGeometry([[2.0, 0.46], [2.5, 0.46], [2.52, 0.5], [2.5, 0.54], [2.0, 0.54]].map(([r2, y]) => new THREE.Vector2(r2, y)), 96), M.oakFloor), 0, 0, -4.0);
    for (let k = 0; k < 12; k++) { const a2 = (k / 12) * Math.PI * 2; add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.08), M.black), Math.cos(a2) * 2.35, 0.23, -4.0 + Math.sin(a2) * 2.35); }
    treeK(/pachira/, 0, -4.0, 4.6, 0.5); [[1.25, 0.2], [-1.2, -0.3], [0.3, 1.3], [-0.4, -1.3]].forEach(([dx, dz]) => shrub(dx, -4.0 + dz, 1.3, 0.5));
    // quatre massifs surélevés avec banc de chêne côté allée, un arbre et des arbustes chacun
    function bed(x1, z1, x2, z2, benchSide, tk = /fig|ficus/, th = 4.0) {
      const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, w = x2 - x1, d = z2 - z1;
      add(new THREE.Mesh(new RoundedBoxGeometry(w, 0.5, d, 3, 0.04), stoneP), cx, 0.25, cz);
      add(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.16, d - 0.16), soil), cx, 0.502, cz).rotation.x = -Math.PI / 2;
      const along2 = benchSide === "z" ? [cx, z2 + 0.22, w - 0.4, 0.42] : [x2 + 0.22, cz, 0.42, d - 0.4];
      const seat = add(new THREE.Mesh(new RoundedBoxGeometry(along2[2], 0.06, along2[3], 2, 0.02), M.oakFloor), along2[0], 0.46, along2[1]);
      treeK(tk, cx + (benchSide === "z" ? -w * 0.18 : -w * 0.05), cz + (benchSide === "z" ? -d * 0.08 : -d * 0.18), th, 0.5);
      [[0.32, 0.3], [-0.36, 0.28], [0.36, -0.3], [-0.1, -0.34], [0.05, 0.05]].forEach(([fx, fz], k) => shrub(cx + fx * w, cz + fz * d, k === 4 ? 1.5 : 1.0 + (k % 2) * 0.35, 0.5));
      extraRects.push([x1 - 0.05, z1 - 0.05, x2 + 0.05 + (benchSide === "x" ? 0.45 : 0), z2 + 0.05 + (benchSide === "z" ? 0.45 : 0)]);
    }
    bed(-8.7, -10.2, -4.2, -7.2, "z", /weeping_fig/, 4.3); bed(4.2, -10.2, 8.7, -7.2, "z", /ficus/, 3.7);
    bed(-8.7, -0.4, -4.4, 2.6, "x", /ficus/, 3.7); bed(4.4, -0.4, 8.7, 2.6, "x", /weeping_fig/, 4.3);
    // arbres en grands pots dans les coins, entre les portes et de part et d'autre des portes nord et sud
    [[-8.9, 7.1, 3.6, /pachira/], [8.9, 7.1, 3.6, /weeping_fig/], [-8.9, -8.4, 3.4, /weeping_fig/], [8.9, -8.4, 3.4, /pachira/]].forEach(([x, z, h, re]) => { treeK(re, x, z, h, planter(x, z, 0.55, 0.85)); extraCircles.push([x, z, 0.65]); });
    [[-2.6, -13.15, 2.1], [2.6, -13.15, 2.1], [-2.6, 7.15, 1.9], [2.6, 7.15, 1.9]].forEach(([x, z, h]) => { treeK(/strelitzia/, x, z, h, planter(x, z, 0.38, 0.6, true)); extraCircles.push([x, z, 0.5]); });
    // jardinière murale côté est (mini-jungle)
    add(new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.6, 4.2, 3, 0.04), stoneP), 9.45, 0.3, 5.0); [[3.4, 1.7], [4.4, 2.4], [5.5, 1.9], [6.5, 2.2]].forEach(([z, h]) => shrub(9.45, z, h, 0.6)); add(new THREE.Mesh(new THREE.PlaneGeometry(0.6, 4.1), soil), 9.45, 0.601, 5.0).rotation.x = -Math.PI / 2; extraRects.push([9.0, 2.8, 9.9, 7.2]);
    // coins salon près de l'entrée sud
    if (sofaM) { const so = sofaM.clone(); so.position.set(-6.4, 0, 6.95); so.rotation.y = Math.PI; scene.add(so); extraRects.push([-7.8, 6.4, -5.0, 7.5]); }
    if (sideM) [[-8.15, 6.95], [-4.65, 6.95], [6.15, 6.8]].forEach(([x, z]) => { const st2 = sideM.clone(); st2.position.set(x, 0, z); scene.add(st2); extraCircles.push([x, z, 0.4]); });
    if (vaseM) [[-8.15, 6.95], [6.15, 6.8]].forEach(([x, z]) => { const v2 = vaseM.clone(); v2.position.set(x, 0.55, z); scene.add(v2); });
    if (succM2) { const v3 = succM2.clone(); v3.position.set(-4.65, 0.55, 6.95); scene.add(v3); }
    if (ottoM) [[-6.4, 5.5], [6.9, 5.4]].forEach(([x, z]) => { const o2 = ottoM.clone(); o2.position.set(x, 0, z); scene.add(o2); extraCircles.push([x, z, 0.55]); });
    if (armM) [[5.1, 6.7, Math.PI + 0.25], [7.3, 6.7, Math.PI - 0.25]].forEach(([x, z, r3]) => { const a3 = armM.clone(); a3.position.set(x, 0, z); a3.rotation.y = r3; scene.add(a3); extraCircles.push([x, z, 0.55]); });
    // urnes de laiton et appliques murales
    if (urnM) [[-3.7, -13.35], [3.7, -13.35]].forEach(([x, z]) => { const u2 = urnM.clone(); u2.position.set(x, 0, z); scene.add(u2); });
    if (sconceM) [[-3.7, -13.86], [3.7, -13.86]].forEach(([x, z]) => { const s2 = sconceM.clone(); s2.position.set(x, 2.7, z); scene.add(s2); });
    // rais de lumière sous la verrière
    const shc2 = canvas(64, 256), sg2 = shc2.getContext("2d"), gv = sg2.createLinearGradient(0, 0, 0, 256); gv.addColorStop(0, "rgba(255,246,226,1)"); gv.addColorStop(1, "rgba(255,246,226,0)"); sg2.fillStyle = gv; sg2.fillRect(0, 0, 64, 256); sg2.globalCompositeOperation = "destination-in"; const gh = sg2.createLinearGradient(0, 0, 64, 0); gh.addColorStop(0, "rgba(0,0,0,0)"); gh.addColorStop(0.5, "rgba(0,0,0,1)"); gh.addColorStop(1, "rgba(0,0,0,0)"); sg2.fillStyle = gh; sg2.fillRect(0, 0, 64, 256);
    const shaftMat = new THREE.MeshBasicMaterial({ map: tex(shc2), transparent: true, opacity: isTouch ? 0.05 : 0.075, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    [[-5, -9, 0.2], [-1.5, -6, 0.15], [3, -8, 0.22], [5.5, -1, 0.18], [-4, 1.5, 0.2], [1.5, 3, 0.16]].forEach(([x, z, tilt], i) => { const sp2 = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 7.2), shaftMat); sp2.position.set(x, 3.5, z); sp2.rotation.set(0, 0.6 + i * 0.9, tilt); scene.add(sp2); });
    // les feuillages bougent très légèrement (courant d'air sous la verrière)
    window.__sway = (t) => { if (reduceMotion) return; greenery.forEach((o, i) => { o.rotation.z = Math.sin(t * 0.6 + i) * 0.006; }); };
  }

  return { hourHand, minHand };
}
