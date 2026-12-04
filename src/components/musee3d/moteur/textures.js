// Peintures en canvas du musée 3D : textures procédurales (sols, marbre, ornements) et illustrations de secours des tableaux.
// Fonctions pures, sorties telles quelles du moteur (demarrer.js) : elles ne connaissent ni three.js ni la scène, seulement un canvas 2D.
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function hashStr(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
export function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
/* ---------- Illustrations de secours (quand il n'y a pas encore d'image) ---------- */
const MOTIFS = {
  phone(g, cx, cy, p) { g.lineWidth = 16; g.strokeStyle = p[3]; g.beginPath(); g.roundRect(cx - 85, cy - 160, 170, 320, 28); g.stroke(); g.fillStyle = p[2]; g.globalAlpha = 0.85; g.fillRect(cx - 60, cy - 120, 120, 210); g.globalAlpha = 1; },
  helix(g, cx, cy, p) { g.lineWidth = 14; for (let k = 0; k < 2; k++) { g.strokeStyle = k ? p[2] : p[3]; g.beginPath(); for (let y = -190; y <= 190; y += 6) { const x = Math.sin(y / 48 + k * Math.PI) * 80; if (y === -190) g.moveTo(cx + x, cy + y); else g.lineTo(cx + x, cy + y); } g.stroke(); } },
  rocket(g, cx, cy, p) { g.fillStyle = p[3]; g.beginPath(); g.moveTo(cx, cy - 190); g.quadraticCurveTo(cx + 80, cy - 80, cx + 55, cy + 100); g.lineTo(cx - 55, cy + 100); g.quadraticCurveTo(cx - 80, cy - 80, cx, cy - 190); g.fill(); g.fillStyle = p[2]; g.beginPath(); g.moveTo(cx - 40, cy + 110); g.quadraticCurveTo(cx, cy + 230, cx + 40, cy + 110); g.fill(); },
  vial(g, cx, cy, p) { g.lineWidth = 14; g.strokeStyle = p[3]; g.beginPath(); g.roundRect(cx - 60, cy - 120, 120, 260, 18); g.stroke(); g.fillStyle = p[2]; g.fillRect(cx - 50, cy - 10, 100, 140); g.fillStyle = p[3]; g.fillRect(cx - 72, cy - 170, 144, 46); },
  chat(g, cx, cy, p) { g.fillStyle = p[3]; g.beginPath(); g.roundRect(cx - 190, cy - 140, 240, 140, 30); g.fill(); g.fillStyle = p[2]; g.beginPath(); g.roundRect(cx - 40, cy + 10, 230, 120, 30); g.fill(); },
  bandage(g, cx, cy, p) { g.save(); g.translate(cx, cy); g.rotate(-0.35); g.fillStyle = p[3]; g.beginPath(); g.roundRect(-220, -70, 440, 140, 70); g.fill(); g.fillStyle = p[1]; g.fillRect(-70, -55, 140, 110); g.restore(); },
  battery(g, cx, cy, p) { g.lineWidth = 16; g.strokeStyle = p[3]; g.beginPath(); g.roundRect(cx - 200, cy - 90, 380, 180, 20); g.stroke(); g.fillStyle = p[2]; g.beginPath(); g.moveTo(cx + 10, cy - 70); g.lineTo(cx - 60, cy + 10); g.lineTo(cx - 5, cy + 10); g.lineTo(cx - 25, cy + 75); g.lineTo(cx + 60, cy - 15); g.lineTo(cx + 5, cy - 15); g.closePath(); g.fill(); },
  waves(g, cx, cy, p) { g.lineCap = "round"; [40, 90, 160, 220, 120, 260, 180, 100, 200, 70, 30].forEach((h, i) => { g.lineWidth = 22; g.strokeStyle = i % 3 ? p[3] : p[2]; g.beginPath(); g.moveTo(cx - 250 + i * 50, cy - h / 2); g.lineTo(cx - 250 + i * 50, cy + h / 2); g.stroke(); }); },
  atom(g, cx, cy, p) { g.lineWidth = 10; g.strokeStyle = p[3]; for (let k = 0; k < 3; k++) { g.save(); g.translate(cx, cy); g.rotate((k * Math.PI) / 3); g.beginPath(); g.ellipse(0, 0, 210, 72, 0, 0, 7); g.stroke(); g.restore(); } g.fillStyle = p[2]; g.beginPath(); g.arc(cx, cy, 40, 0, 7); g.fill(); },
  heart(g, cx, cy, p) { g.fillStyle = p[2]; g.beginPath(); g.moveTo(cx, cy + 170); g.bezierCurveTo(cx - 260, cy + 10, cx - 170, cy - 190, cx, cy - 80); g.bezierCurveTo(cx + 170, cy - 190, cx + 260, cy + 10, cx, cy + 170); g.fill(); },
  leaf(g, cx, cy, p) { g.fillStyle = p[2]; g.beginPath(); g.moveTo(cx - 170, cy + 150); g.bezierCurveTo(cx - 190, cy - 120, cx + 60, cy - 200, cx + 190, cy - 170); g.bezierCurveTo(cx + 170, cy + 40, cx - 20, cy + 170, cx - 170, cy + 150); g.fill(); },
  plug(g, cx, cy, p) { g.fillStyle = p[3]; g.beginPath(); g.roundRect(cx - 90, cy - 60, 180, 150, 24); g.fill(); g.fillRect(cx - 55, cy - 150, 26, 90); g.fillRect(cx + 29, cy - 150, 26, 90); },
  cards(g, cx, cy, p) { [[-70, -0.25, p[3]], [60, 0.2, p[2]]].forEach(([dx, r, c]) => { g.save(); g.translate(cx + dx, cy); g.rotate(r); g.fillStyle = c; g.beginPath(); g.roundRect(-95, -140, 190, 280, 16); g.fill(); g.restore(); }); },
  gears(g, cx, cy, p) { g.fillStyle = p[3]; g.beginPath(); g.arc(cx - 60, cy + 20, 100, 0, 7); g.fill(); g.fillStyle = p[2]; g.beginPath(); g.arc(cx + 120, cy - 90, 62, 0, 7); g.fill(); },
  chameleon(g, cx, cy, p) { g.lineWidth = 34; g.lineCap = "round"; g.strokeStyle = p[2]; g.beginPath(); for (let a = 0; a < 11; a += 0.1) { const r = 12 + a * 13; const x = cx - 60 + Math.cos(a) * r, y = cy + 40 + Math.sin(a) * r; if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); },
  backpack(g, cx, cy, p) { g.fillStyle = p[2]; g.beginPath(); g.roundRect(cx - 120, cy - 170, 240, 330, 60); g.fill(); g.fillStyle = p[3]; g.beginPath(); g.roundRect(cx - 85, cy + 20, 170, 110, 22); g.fill(); },
  tent(g, cx, cy, p) { g.fillStyle = p[2]; g.beginPath(); g.moveTo(cx, cy - 170); g.lineTo(cx + 240, cy + 140); g.lineTo(cx - 240, cy + 140); g.closePath(); g.fill(); },
  ball(g, cx, cy, p) { g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(cx, cy, 170, 0, 7); g.fill(); g.fillStyle = p[2]; g.beginPath(); g.arc(cx, cy, 48, 0, 7); g.fill(); },
  bottle(g, cx, cy, p) { g.fillStyle = p[2]; g.beginPath(); g.roundRect(cx - 75, cy - 120, 150, 300, 30); g.fill(); },
};
export function paintArt(item, w = 768, h = 576) {
  const c = canvas(w, h), g = c.getContext("2d"), r = rng(hashStr(item.id)), p = item.pal;
  g.fillStyle = p[0]; g.fillRect(0, 0, w, h); g.lineCap = "round";
  for (let i = 0; i < 900; i++) { g.globalAlpha = 0.05 + r() * 0.16; g.strokeStyle = p[1 + (i % 2)]; g.lineWidth = 6 + r() * 26; const x = r() * w, y = r() * h, a = r() * Math.PI, l = 20 + r() * 90; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 30, y + Math.sin(a) * l * 0.5 + (r() - 0.5) * 30, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.globalAlpha = 1; MOTIFS[item.motif](g, w / 2, h / 2, p);
  const v = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.35)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
  return c;
}
export function normalFrom(hc, strength = 2) {
  const w = hc.width, h = hc.height, src = hc.getContext("2d").getImageData(0, 0, w, h).data, out = canvas(w, h), og = out.getContext("2d"), od = og.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength; const l = Math.hypot(dx, dy, 1); const i = (y * w + x) * 4; od.data[i] = ((-dx / l) * 0.5 + 0.5) * 255; od.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255; od.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255; od.data[i + 3] = 255; }
  og.putImageData(od, 0, 0); return out;
}
// Parquet en vannerie avec filets de marqueterie (grand salon)
export function parquet() {
  const S = 1024, c = canvas(S, S), g = c.getContext("2d"), r = rng(21), cell = 128, n = 4;
  const tones = ["#7A4A26", "#86532B", "#6E4121", "#8E5C31", "#7F4E28"];
  for (let i = 0; i < S / cell; i++) for (let j = 0; j < S / cell; j++) {
    const horiz = (i + j) % 2 === 0;
    for (let k = 0; k < n; k++) {
      g.fillStyle = tones[Math.floor(r() * tones.length)];
      const [x, y, w, h] = horiz ? [i * cell, j * cell + k * (cell / n), cell, cell / n] : [i * cell + k * (cell / n), j * cell, cell / n, cell];
      g.fillRect(x, y, w, h);
      for (let q = 0; q < 7; q++) { g.strokeStyle = `rgba(40,20,8,${0.08 + r() * 0.12})`; g.lineWidth = 1; g.beginPath(); if (horiz) { const yy = y + r() * h; g.moveTo(x, yy); g.bezierCurveTo(x + w / 3, yy + (r() - 0.5) * 4, x + (2 * w) / 3, yy + (r() - 0.5) * 4, x + w, yy); } else { const xx = x + r() * w; g.moveTo(xx, y); g.bezierCurveTo(xx + (r() - 0.5) * 4, y + h / 3, xx + (r() - 0.5) * 4, y + (2 * h) / 3, xx, y + h); } g.stroke(); }
      g.strokeStyle = "rgba(25,12,4,0.55)"; g.lineWidth = 1.5; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
  }
  g.fillStyle = "#3B200F"; for (let p = 0; p <= S; p += cell * 4) { g.fillRect(p - 3, 0, 6, S); g.fillRect(0, p - 3, S, 6); }
  return c;
}
// Chêne foncé en lames (salle des défis)
export function darkPlanks() {
  const S = 1024, c = canvas(S, S), g = c.getContext("2d"), r = rng(9), tones = ["#2E2018", "#33241B", "#291C15", "#3A2A1F"];
  for (let i = 0; i < 8; i++) { let x = -r() * 400; while (x < S) { const L = 300 + r() * 400; g.fillStyle = tones[Math.floor(r() * 4)]; g.fillRect(x, i * 128, L, 128); for (let k = 0; k < 30; k++) { g.strokeStyle = `rgba(0,0,0,${0.06 + r() * 0.12})`; g.lineWidth = 1 + r() * 1.5; const y = i * 128 + r() * 128; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + L / 3, y + (r() - 0.5) * 8, x + (2 * L) / 3, y + (r() - 0.5) * 8, x + L, y); g.stroke(); } g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(x, i * 128, 2, 128); x += L; } g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(0, i * 128, S, 2); }
  return c;
}
export function concrete() { const c = canvas(512, 512), g = c.getContext("2d"), r = rng(5); g.fillStyle = "#CFCFCB"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5000; i++) { const v = r() > 0.5 ? 255 : 60; g.fillStyle = `rgba(${v},${v},${v},${r() * 0.06})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); } g.strokeStyle = "rgba(90,90,88,0.35)"; g.lineWidth = 2; g.strokeRect(1, 1, 510, 510); return c; }
export function marble() { const c = canvas(1024, 1024), g = c.getContext("2d"), r = rng(42); g.fillStyle = "#ECEAE6"; g.fillRect(0, 0, 1024, 1024); for (let v = 0; v < 11; v++) { let x = r() * 1024, y = r() * 1024, a = r() * 6.3; g.lineWidth = 0.6 + r() * 2.4; g.strokeStyle = `rgba(92,88,84,${0.22 + r() * 0.35})`; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 140; s++) { a += (r() - 0.5) * 0.55; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); } return c; }
// Ornement doré (relief des cadres)
export function ornament() { const S = 256, c = canvas(S, S), g = c.getContext("2d"), r = rng(77); g.fillStyle = "#000"; g.fillRect(0, 0, S, S); g.strokeStyle = "#fff"; g.lineCap = "round"; for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, rad = 6 + r() * 16; g.lineWidth = 2 + r() * 4; g.beginPath(); g.arc(x, y, rad, r() * 6, r() * 6 + 3.5); g.stroke(); } for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,255,${r()})`; g.beginPath(); g.arc(r() * S, r() * S, 1 + r() * 3, 0, 7); g.fill(); } return c; }
// Verrière (grille de verre lumineuse)
export function skylight() { const c = canvas(1024, 1024), g = c.getContext("2d"); g.fillStyle = "#F3F1EA"; g.fillRect(0, 0, 1024, 1024); const gr = g.createRadialGradient(512, 512, 50, 512, 512, 720); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(200,196,185,0.6)"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024); g.fillStyle = "#4A4640"; for (let p = 0; p <= 1024; p += 128) { g.fillRect(p - 5, 0, 10, 1024); g.fillRect(0, p - 5, 1024, 10); } g.fillStyle = "#2B2925"; for (let p = 0; p <= 1024; p += 512) { g.fillRect(p - 12, 0, 24, 1024); g.fillRect(0, p - 12, 1024, 24); } return c; }
export function lightPlanks() { const S = 1024, c = canvas(S, S), g = c.getContext("2d"), r = rng(19), tones = ["#C9A57A", "#C29C70", "#CFAE86", "#BE9466"]; for (let i = 0; i < 8; i++) { let x = -r() * 400; while (x < S) { const L = 300 + r() * 420; g.fillStyle = tones[Math.floor(r() * 4)]; g.fillRect(x, i * 128, L, 128); for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(110,70,30,${0.05 + r() * 0.1})`; g.lineWidth = 1 + r() * 1.5; const y = i * 128 + r() * 128; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + L / 3, y + (r() - 0.5) * 8, x + (2 * L) / 3, y + (r() - 0.5) * 8, x + L, y); g.stroke(); } g.fillStyle = "rgba(60,35,15,0.45)"; g.fillRect(x, i * 128, 2, 128); x += L; } g.fillStyle = "rgba(60,35,15,0.45)"; g.fillRect(0, i * 128, S, 2); } return c; }
export function casinoCarpet() { const S = 512, c = canvas(S, S), g = c.getContext("2d"), r = rng(12); g.fillStyle = "#3B0B14"; g.fillRect(0, 0, S, S); for (let k = 0; k < 7000; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "0,0,0"},${r() * 0.05})`; g.fillRect(r() * S, r() * S, 1.5, 1.5); } for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = i * 128 + 64, cy = j * 128 + 64; g.strokeStyle = "rgba(212,175,55,0.55)"; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy - 52); g.lineTo(cx + 52, cy); g.lineTo(cx, cy + 52); g.lineTo(cx - 52, cy); g.closePath(); g.stroke(); g.fillStyle = "rgba(20,110,110,0.65)"; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill(); g.fillStyle = "rgba(212,175,55,0.6)"; g.beginPath(); g.arc(i * 128, j * 128, 7, 0, 7); g.fill(); } return c; }
