// Sortiment „Wohnwelt modern“: große moderne Kunst (eigene Motive – Farbfelder, Bögen, Scherenschnitt-Formen,
// Linienzeichnungen, Sonnen, Wellen, Blumen …) und Teppiche in organischen Formen (Kiesel, Wolke, Blume, Herz …)
// sowie mit Wellenkaro, Tufting-Blumen, Wellenstreifen & Co. – jeweils in vielen Farbstellungen (Rot-Rosa, Pastell, kräftig).
// Bilder: Ursprung = Mitte, Rückseite bei z = 0. Teppiche: Ursprung = Mitte unten.
import { H, rugBuilder, rugMaterial } from './models.js';
import * as P from './patterns.js';
import { metal, wood, lacquer } from './models-palettes.js';

const { THREE, mat, cached, tex, G, mesh, box, cyl, finish, canvas2d, mulberry } = H;
const TAU = Math.PI * 2;
const css = (h) => '#' + h.toString(16).padStart(6, '0');

// ================================================================ Farbstellungen der Bilder (Variante = Farbstellung)
// [id, Name, Grund, a, b, c, d, Linie]
const PALS = Object.fromEntries([
  ['kirsch-rosa', 'Kirschrot & Rosa', 0xf6e8e0, 0xc8283a, 0xf2a7b8, 0xe8506a, 0x8e1c2c, 0x3a1a1a],
  ['erdbeermilch', 'Erdbeermilch', 0xfbe4e6, 0xe8506a, 0xf6b8c4, 0xf6f0e8, 0xc8283a, 0x5a2a2a],
  ['terrakotta', 'Terrakotta & Sand', 0xefe2c9, 0xb8643f, 0xd9a07a, 0x6e3a22, 0xc69a3e, 0x3e2c22],
  ['salbei', 'Salbei & Creme', 0xeeece2, 0x8fa596, 0x2c5040, 0xd6c3a3, 0xb8643f, 0x2e2a28],
  ['kobalt-rosa', 'Kobalt & Rosa', 0xf4efe6, 0x2b4a9a, 0xf2a7b8, 0xf2b13a, 0xc8283a, 0x1b2436],
  ['bonbon', 'Bonbon', 0xfbefe2, 0xf3a6bf, 0xf2d84a, 0x8fd8bc, 0xb48ae0, 0x3a2a3a],
  ['kraeftig', 'Kräftig bunt', 0xf6efe2, 0xe8506a, 0xf08a3c, 0x2b4a9a, 0x1e8a6a, 0x1d1d1f],
  ['schwarzweiss', 'Schwarz-Weiß', 0xf4f1ea, 0x1d1d1f, 0x8c8b87, 0xd8d4cc, 0x3f4144, 0x1d1d1f],
  ['ocker-petrol', 'Ocker & Petrol', 0xefe6d2, 0xc8952e, 0x1d4d57, 0x9a4a2a, 0xe6d6b8, 0x1d2a2a],
  ['lila-orange', 'Lila & Orange', 0xf6ece2, 0x8a5ac8, 0xf08a3c, 0xf3c6a0, 0x5a3a8a, 0x2a1a3a],
  ['nacht', 'Nachtblau & Rosé', 0x1b2233, 0xe8a0a8, 0xf2c860, 0x6a8ab8, 0xf6eee6, 0xf6eee6],
  ['mint-kirsch', 'Mint & Kirsche', 0xe2f2ea, 0xc8283a, 0x8fd8bc, 0xf6c8d0, 0x2f6a46, 0x2a2a2a],
  ['senf-bordeaux', 'Senf & Bordeaux', 0xf2e6cc, 0xc8952e, 0x6b1d2b, 0xe6b8a0, 0x3e2c22, 0x2a1a1a],
  ['himmel-butter', 'Himmelblau & Butter', 0xeaf2f8, 0xf2dc96, 0x8fb8d8, 0xf6eee6, 0x2b4a9a, 0x1b2436],
  ['pink-rot', 'Pink & Rot', 0xf7c4d4, 0xd8283c, 0xe8508f, 0xf6eee6, 0xf08a3c, 0x5a1a2a],
].map(([id, name, ...c]) => [id, { id, name, c: c.map(css), hex: c[1] }]));
const palVariants = (pid, ids) => ids.map((id) => { const p = PALS[id]; if (!p) throw new Error('Palette fehlt: ' + id); return { id: 'farbe-' + id, name: p.name, hex: p.hex, pal: id }; });

// ================================================================ Zeichenhilfen
function grain(x, w, h, seed, k = 0.035) {
  const r = mulberry(seed);
  for (let i = 0; i < (w * h) / 60; i++) { x.fillStyle = r() < 0.5 ? `rgba(0,0,0,${k * r()})` : `rgba(255,255,255,${k * r()})`; x.fillRect(r() * w, r() * h, 1.3, 1.3); }
}
function blob(x, cx, cy, rx, ry, seed, wob = 1, rot = 0) {
  const r = mulberry(seed), p1 = r() * TAU, p2 = r() * TAU, p3 = r() * TAU;
  x.beginPath();
  for (let k = 0; k <= 72; k++) {
    const a = (k / 72) * TAU, rr = 1 + wob * (0.12 * Math.sin(2 * a + p1) + 0.08 * Math.sin(3 * a + p2) + 0.04 * Math.sin(5 * a + p3));
    const px = Math.cos(a) * rx * rr, py = Math.sin(a) * ry * rr;
    x.lineTo(cx + px * Math.cos(rot) - py * Math.sin(rot), cy + px * Math.sin(rot) + py * Math.cos(rot));
  }
  x.closePath();
}
function petals(x, cx, cy, r, n, col, center, rot = 0, round = true) {
  x.fillStyle = col;
  for (let k = 0; k < n; k++) {
    const a = rot + (k / n) * TAU;
    x.beginPath();
    if (round) x.arc(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6, r * 0.42, 0, TAU);
    else x.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.5, r * 0.2, a, 0, TAU);
    x.fill();
  }
  if (center) { x.fillStyle = center; x.beginPath(); x.arc(cx, cy, r * 0.3, 0, TAU); x.fill(); }
}
function heart(x, cx, cy, s) {
  x.beginPath(); x.moveTo(cx, cy + s * 0.9);
  x.bezierCurveTo(cx - s * 1.5, cy - s * 0.1, cx - s * 0.65, cy - s * 1.15, cx, cy - s * 0.4);
  x.bezierCurveTo(cx + s * 0.65, cy - s * 1.15, cx + s * 1.5, cy - s * 0.1, cx, cy + s * 0.9); x.fill();
}
const line = (x, col, lw) => { x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round'; };

// ================================================================ MOTIVE  draw(x, w, h, [Grund, a, b, c, d, Linie])
export const KUNST = {
  farbfelder: { name: 'Farbfelder', draw: (x, w, h, [bg, a, b, c, d]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const m = w * 0.08, rr = w * 0.03;
    [[a, 0, 0.42], [b, 0.44, 0.28], [c, 0.74, 0.26]].forEach(([col, y0, hh]) => { x.fillStyle = col; x.beginPath(); x.roundRect(m, m + y0 * (h - 2 * m), w - 2 * m, hh * (h - 2 * m) - h * 0.015, rr); x.fill(); });
    x.globalAlpha = 0.35; x.fillStyle = d; x.beginPath(); x.roundRect(m, m, w - 2 * m, (h - 2 * m) * 0.12, rr); x.fill(); x.globalAlpha = 1;
    grain(x, w, h, 3, 0.05);
  } },
  boegen: { name: 'Regenbogen-Bögen', draw: (x, w, h, [bg, a, b, c, d]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.82, R = Math.min(w * 0.42, h * 0.62), cols = [a, b, c, d];
    cols.forEach((col, k) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, R * (1 - k * 0.2), Math.PI, 0); x.fill(); });
    x.fillStyle = bg; x.beginPath(); x.arc(cx, cy, R * 0.2, Math.PI, 0); x.fill();
    x.fillStyle = a; x.beginPath(); x.arc(w * 0.8, h * 0.18, w * 0.06, 0, TAU); x.fill();
    x.fillStyle = d; x.fillRect(0, cy, w, h - cy);
    grain(x, w, h, 4);
  } },
  scherenschnitt: { name: 'Scherenschnitt-Formen', draw: (x, w, h, [bg, a, b, c, d]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const r = mulberry(17), cols = [a, b, c, d, b, a];
    // große Blob-Flächen im Hintergrund
    x.fillStyle = b; blob(x, w * 0.3, h * 0.28, w * 0.26, h * 0.16, 31, 1.4, 0.4); x.fill();
    x.fillStyle = d; blob(x, w * 0.74, h * 0.62, w * 0.22, h * 0.18, 32, 1.5, 1.1); x.fill();
    // Algenformen (breite, gewellte Blätter)
    for (let i = 0; i < 5; i++) {
      const cx = w * (0.12 + i * 0.19), base = h * (1.02 - r() * 0.08), len = h * (0.5 + r() * 0.35), bw = w * (0.05 + r() * 0.03);
      x.fillStyle = cols[i]; x.beginPath(); x.moveTo(cx - bw, base);
      for (let t = 0; t <= 1.001; t += 0.04) x.lineTo(cx + Math.sin(t * 7 + i * 2) * w * 0.06 - bw * (1 - t * 0.85), base - t * len);
      for (let t = 1; t >= 0; t -= 0.04) x.lineTo(cx + Math.sin(t * 7 + i * 2) * w * 0.06 + bw * (1 - t * 0.85), base - t * len);
      x.fill();
    }
    // Blätter mit Zacken (Scherenschnitt)
    for (let i = 0; i < 3; i++) {
      const cx = w * (0.2 + i * 0.3), cy = h * (0.12 + r() * 0.2), s = w * 0.07; x.fillStyle = cols[(i + 2) % 4];
      x.beginPath(); for (let k = 0; k <= 40; k++) { const an = (k / 40) * TAU, rr = s * (1 + 0.25 * Math.sin(an * 5 + i)); x.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * 0.8); } x.fill();
    }
    x.fillStyle = a; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(w * r(), h * r() * 0.7, w * (0.01 + r() * 0.012), 0, TAU); x.fill(); }
    grain(x, w, h, 5);
  } },
  gesicht: { name: 'Gesichter in einer Linie', draw: (x, w, h, [bg, a, b, , , ink]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = a; blob(x, w * 0.36, h * 0.46, w * 0.24, h * 0.2, 41, 1.2); x.fill();
    x.fillStyle = b; blob(x, w * 0.66, h * 0.58, w * 0.2, h * 0.16, 42, 1.3); x.fill();
    line(x, ink, Math.max(2, w * 0.011));
    // Profil nach rechts blickend (u, v in 0..1), gespiegelt für das zweite Gesicht
    const face = (m) => {
      const X = (u) => (m ? 1 - u : u) * w, Y = (v) => v * h;
      x.beginPath(); x.moveTo(X(0.36), Y(0.84));
      x.bezierCurveTo(X(0.35), Y(0.74), X(0.36), Y(0.68), X(0.38), Y(0.65));       // Hals
      x.bezierCurveTo(X(0.42), Y(0.63), X(0.45), Y(0.62), X(0.44), Y(0.585));      // Kinn
      x.bezierCurveTo(X(0.435), Y(0.57), X(0.45), Y(0.565), X(0.452), Y(0.555));   // Unterlippe
      x.bezierCurveTo(X(0.445), Y(0.548), X(0.44), Y(0.545), X(0.445), Y(0.54));   // Mundwinkel
      x.bezierCurveTo(X(0.455), Y(0.535), X(0.455), Y(0.52), X(0.445), Y(0.512));  // Oberlippe
      x.bezierCurveTo(X(0.44), Y(0.5), X(0.47), Y(0.49), X(0.475), Y(0.475));      // Nase unten
      x.bezierCurveTo(X(0.47), Y(0.45), X(0.44), Y(0.41), X(0.43), Y(0.37));       // Nasenrücken
      x.bezierCurveTo(X(0.43), Y(0.33), X(0.42), Y(0.28), X(0.38), Y(0.24));       // Stirn
      x.bezierCurveTo(X(0.32), Y(0.19), X(0.2), Y(0.2), X(0.17), Y(0.3));          // Hinterkopf
      x.bezierCurveTo(X(0.14), Y(0.4), X(0.2), Y(0.5), X(0.26), Y(0.52));          // Haar
      x.bezierCurveTo(X(0.3), Y(0.53), X(0.3), Y(0.47), X(0.26), Y(0.46));         // Haarknoten-Schwung
      x.stroke();
      x.beginPath(); x.moveTo(X(0.375), Y(0.395)); x.quadraticCurveTo(X(0.395), Y(0.41), X(0.41), Y(0.395)); x.stroke();   // geschlossenes Auge
      x.beginPath(); x.moveTo(X(0.37), Y(0.37)); x.quadraticCurveTo(X(0.39), Y(0.355), X(0.415), Y(0.365)); x.stroke();    // Braue
    };
    face(false); face(true);
    grain(x, w, h, 6, 0.04);
  } },
  koerper: { name: 'Silhouette als Linie', draw: (x, w, h, [bg, a, b, c, , ink]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = a; x.beginPath(); x.arc(w * 0.62, h * 0.32, w * 0.2, 0, TAU); x.fill();
    x.fillStyle = b; blob(x, w * 0.36, h * 0.72, w * 0.22, h * 0.14, 51, 1.3); x.fill();
    line(x, ink, w * 0.012);
    x.beginPath(); x.moveTo(w * 0.5, h * 0.08);
    x.bezierCurveTo(w * 0.36, h * 0.16, w * 0.62, h * 0.26, w * 0.44, h * 0.34);
    x.bezierCurveTo(w * 0.28, h * 0.42, w * 0.3, h * 0.5, w * 0.4, h * 0.56);
    x.bezierCurveTo(w * 0.56, h * 0.64, w * 0.22, h * 0.74, w * 0.38, h * 0.92);
    x.moveTo(w * 0.5, h * 0.08);
    x.bezierCurveTo(w * 0.7, h * 0.18, w * 0.5, h * 0.3, w * 0.62, h * 0.38);
    x.bezierCurveTo(w * 0.78, h * 0.48, w * 0.66, h * 0.6, w * 0.58, h * 0.66);
    x.bezierCurveTo(w * 0.5, h * 0.74, w * 0.72, h * 0.82, w * 0.62, h * 0.92);
    x.moveTo(w * 0.4, h * 0.42); x.bezierCurveTo(w * 0.46, h * 0.46, w * 0.54, h * 0.46, w * 0.6, h * 0.42);
    x.stroke();
    x.fillStyle = c; x.beginPath(); x.arc(w * 0.47, h * 0.47, w * 0.012, 0, TAU); x.arc(w * 0.55, h * 0.47, w * 0.012, 0, TAU); x.fill();
    grain(x, w, h, 7, 0.04);
  } },
  sonne: { name: 'Sonne über dem Meer', draw: (x, w, h, [bg, a, b, c, d]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const hz = h * 0.6, R = Math.min(w, h) * 0.3;
    x.fillStyle = a; x.beginPath(); x.arc(w / 2, hz, R, Math.PI, 0); x.fill();
    x.strokeStyle = a; x.lineWidth = w * 0.012;
    for (let k = 0; k < 9; k++) { const t = Math.PI + (k + 0.5) / 9 * Math.PI; x.beginPath(); x.moveTo(w / 2 + Math.cos(t) * R * 1.12, hz + Math.sin(t) * R * 1.12); x.lineTo(w / 2 + Math.cos(t) * R * 1.32, hz + Math.sin(t) * R * 1.32); x.stroke(); }
    const bands = 6;
    for (let k = 0; k < bands; k++) { x.fillStyle = [b, c, d][k % 3]; x.beginPath(); x.moveTo(0, h); for (let px = 0; px <= w; px += 4) x.lineTo(px, hz + k * (h - hz) / bands + Math.sin(px / w * TAU * 2 + k) * h * 0.012); x.lineTo(w, h); x.fill(); }
    grain(x, w, h, 8);
  } },
  wellen: { name: 'Wellen', draw: (x, w, h, [bg, a, b, c, d]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const cols = [a, b, c, d, a, b, c];
    cols.forEach((col, k) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, h); const y0 = h * (0.22 + k * 0.11); for (let px = 0; px <= w; px += 4) x.lineTo(px, y0 + Math.sin(px / w * TAU * 1.5 + k * 0.9) * h * 0.04); x.lineTo(w, h); x.fill(); });
    grain(x, w, h, 9);
  } },
  blumen: { name: 'Blumen abstrakt', draw: (x, w, h, [bg, a, b, c, d, ink]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const r = mulberry(61);
    [[0.3, 0.3, a, 6], [0.68, 0.22, b, 5], [0.5, 0.52, c, 8], [0.22, 0.66, d, 5], [0.78, 0.6, a, 6]].forEach(([fx, fy, col, n], i) => {
      line(x, ink, w * 0.009); x.beginPath(); x.moveTo(w * fx, h * fy); x.quadraticCurveTo(w * (fx + (r() - 0.5) * 0.2), h * 0.85, w * (0.4 + i * 0.05), h); x.stroke();
      petals(x, w * fx, h * fy, w * (0.1 + r() * 0.05), n, col, i % 2 ? ink : bg, r() * 3, i % 2 === 0);
    });
    grain(x, w, h, 10);
  } },
  kreise: { name: 'Kreise & Linien', draw: (x, w, h, [bg, a, b, c, d, ink]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = a; x.beginPath(); x.arc(w * 0.38, h * 0.36, w * 0.24, 0, TAU); x.fill();
    x.fillStyle = b; x.beginPath(); x.arc(w * 0.66, h * 0.62, w * 0.2, Math.PI, 0); x.fill();
    x.fillStyle = c; x.beginPath(); x.arc(w * 0.66, h * 0.62, w * 0.2, 0, Math.PI); x.fill();
    x.fillStyle = d; x.fillRect(w * 0.12, h * 0.74, w * 0.3, h * 0.05);
    line(x, ink, w * 0.012); x.beginPath(); x.arc(w * 0.5, h * 0.5, w * 0.34, 0.3, 2.4); x.stroke();
    x.beginPath(); x.moveTo(w * 0.15, h * 0.12); x.lineTo(w * 0.85, h * 0.12); x.stroke();
    grain(x, w, h, 11);
  } },
  kacheln: { name: 'Blumenkacheln', draw: (x, w, h, [bg, a, b, c, d]) => {
    const n = 3, m = Math.round(3 * h / w) || 3, cw = w / n, ch = h / m, cols = [a, b, c, d];
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const k = (i + j * 2) % 4; x.fillStyle = cols[k]; x.fillRect(i * cw, j * ch, cw + 1, ch + 1);
      const cx = (i + 0.5) * cw, cy = (j + 0.5) * ch, s = Math.min(cw, ch) * 0.34, f = cols[(k + 2) % 4];
      if ((i + j) % 3 === 0) petals(x, cx, cy, s, 6, f, bg);
      else if ((i + j) % 3 === 1) { x.fillStyle = f; x.beginPath(); x.arc(cx, cy + s * 0.5, s, Math.PI, 0); x.fill(); }
      else { x.fillStyle = bg; x.beginPath(); x.arc(cx, cy, s * 0.7, 0, TAU); x.fill(); x.fillStyle = f; x.beginPath(); x.arc(cx, cy, s * 0.35, 0, TAU); x.fill(); }
    }
    grain(x, w, h, 12);
  } },
  lava: { name: 'Lavalampe', draw: (x, w, h, [bg, a, b, c, d]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const r = mulberry(71);
    [a, b, c, d, a, b].forEach((col, i) => { x.fillStyle = col; x.globalAlpha = 0.92; blob(x, w * (0.2 + r() * 0.6), h * (0.12 + i * 0.15), w * (0.14 + r() * 0.12), h * (0.06 + r() * 0.05), 70 + i, 1.6, r() * 2); x.fill(); });
    x.globalAlpha = 1; grain(x, w, h, 13);
  } },
  huegel: { name: 'Hügel im Abendlicht', draw: (x, w, h, [bg, a, b, c, d]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = d; x.beginPath(); x.arc(w * 0.7, h * 0.3, w * 0.12, 0, TAU); x.fill();
    [[b, 0.55, 0.62], [a, 0.62, 0.5], [c, 0.72, 0.7], [d, 0.82, 0.45]].forEach(([col, y0, rx], i) => { x.fillStyle = col; x.beginPath(); x.ellipse(w * (i % 2 ? 0.3 : 0.7), h * (y0 + 0.2), w * rx, h * 0.28, 0, 0, TAU); x.fill(); });
    grain(x, w, h, 14);
  } },
  streifen: { name: 'Wellenstreifen', draw: (x, w, h, [bg, a, b, c, d]) => {
    const cols = [a, bg, b, bg, c, bg, d, bg], n = cols.length * 2, sw = w / n;
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; x.beginPath(); for (let py = 0; py <= h; py += 4) x.lineTo(i * sw + Math.sin(py / h * TAU * 2) * w * 0.03, py); for (let py = h; py >= 0; py -= 4) x.lineTo((i + 1) * sw + Math.sin(py / h * TAU * 2) * w * 0.03, py); x.fill(); }
    grain(x, w, h, 15);
  } },
  herzen: { name: 'Herzensache', draw: (x, w, h, [bg, a, b, c, d]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = b; blob(x, w * 0.5, h * 0.5, w * 0.36, h * 0.3, 81, 1.2); x.fill();
    x.fillStyle = a; heart(x, w * 0.5, h * 0.48, w * 0.22);
    x.fillStyle = c; heart(x, w * 0.2, h * 0.2, w * 0.06); heart(x, w * 0.8, h * 0.8, w * 0.07); heart(x, w * 0.82, h * 0.16, w * 0.04);
    x.fillStyle = d; for (const [px, py] of [[0.15, 0.8], [0.88, 0.45], [0.3, 0.92]]) { x.beginPath(); x.arc(w * px, h * py, w * 0.018, 0, TAU); x.fill(); }
    grain(x, w, h, 16);
  } },
  vase: { name: 'Vase mit Blüten', draw: (x, w, h, [bg, a, b, c, d, ink]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = d; x.fillRect(0, h * 0.82, w, h * 0.18);
    x.fillStyle = a; x.beginPath(); x.moveTo(w * 0.38, h * 0.82); x.bezierCurveTo(w * 0.22, h * 0.7, w * 0.3, h * 0.52, w * 0.44, h * 0.5); x.lineTo(w * 0.56, h * 0.5); x.bezierCurveTo(w * 0.7, h * 0.52, w * 0.78, h * 0.7, w * 0.62, h * 0.82); x.fill();
    line(x, ink, w * 0.009);
    [[0.3, 0.2, b], [0.5, 0.12, c], [0.7, 0.24, b], [0.42, 0.32, c], [0.6, 0.36, b]].forEach(([fx, fy, col], i) => { x.beginPath(); x.moveTo(w * 0.5, h * 0.52); x.quadraticCurveTo(w * (0.5 + (fx - 0.5) * 0.3), h * 0.4, w * fx, h * fy); x.stroke(); petals(x, w * fx, h * fy, w * 0.07, 5 + (i % 2), col, ink, i); });
    grain(x, w, h, 17);
  } },
  kirschen: { name: 'Kirschen', draw: (x, w, h, [bg, a, b, , d, ink]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = b; blob(x, w * 0.5, h * 0.55, w * 0.34, h * 0.3, 91, 1.1); x.fill();
    line(x, ink, w * 0.012); x.beginPath(); x.moveTo(w * 0.36, h * 0.66); x.quadraticCurveTo(w * 0.42, h * 0.35, w * 0.56, h * 0.22); x.moveTo(w * 0.64, h * 0.68); x.quadraticCurveTo(w * 0.6, h * 0.4, w * 0.56, h * 0.22); x.stroke();
    x.fillStyle = d; x.beginPath(); x.ellipse(w * 0.66, h * 0.2, w * 0.12, w * 0.045, -0.4, 0, TAU); x.fill();
    for (const [px, py] of [[0.36, 0.7], [0.64, 0.72]]) { x.fillStyle = a; x.beginPath(); x.arc(w * px, h * py, w * 0.13, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,0.45)'; x.beginPath(); x.ellipse(w * (px - 0.05), h * (py - 0.03), w * 0.03, w * 0.018, -0.6, 0, TAU); x.fill(); }
    grain(x, w, h, 18);
  } },
  pinsel: { name: 'Pinselstriche', draw: (x, w, h, [bg, a, b, c, d]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const r = mulberry(101);
    [a, b, c, d, a, b, c].forEach((col, i) => {
      x.strokeStyle = col; x.lineCap = 'round'; x.globalAlpha = 0.9;
      const y = h * (0.12 + i * 0.12), x0 = w * (0.08 + r() * 0.15), x1 = w * (0.65 + r() * 0.27), lw = h * (0.06 + r() * 0.04);
      for (let k = 0; k < 7; k++) { x.lineWidth = lw * (0.3 + r() * 0.3); x.beginPath(); x.moveTo(x0, y + (k - 3) * lw * 0.12); x.bezierCurveTo(w * 0.4, y - lw * 0.4 + (k - 3) * lw * 0.12, w * 0.6, y + lw * 0.4, x1, y + (k - 3) * lw * 0.1); x.stroke(); }
    });
    x.globalAlpha = 1; grain(x, w, h, 19);
  } },
  hand: { name: 'Hand mit Blume', draw: (x, w, h, [bg, a, b, c, , ink]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = b; x.beginPath(); x.arc(w * 0.55, h * 0.38, w * 0.26, 0, TAU); x.fill();
    line(x, ink, w * 0.012);
    x.beginPath(); x.moveTo(w * 0.3, h); x.bezierCurveTo(w * 0.32, h * 0.8, w * 0.36, h * 0.7, w * 0.44, h * 0.62);
    x.bezierCurveTo(w * 0.5, h * 0.56, w * 0.58, h * 0.58, w * 0.56, h * 0.64); x.bezierCurveTo(w * 0.62, h * 0.6, w * 0.66, h * 0.66, w * 0.6, h * 0.7);
    x.bezierCurveTo(w * 0.66, h * 0.7, w * 0.66, h * 0.76, w * 0.6, h * 0.78); x.bezierCurveTo(w * 0.62, h * 0.84, w * 0.56, h * 0.86, w * 0.52, h * 0.82);
    x.bezierCurveTo(w * 0.56, h * 0.9, w * 0.6, h * 0.95, w * 0.62, h); x.stroke();
    x.beginPath(); x.moveTo(w * 0.5, h * 0.6); x.quadraticCurveTo(w * 0.48, h * 0.4, w * 0.52, h * 0.24); x.stroke();
    petals(x, w * 0.52, h * 0.2, w * 0.1, 6, a, c);
    grain(x, w, h, 20, 0.04);
  } },
  gaensebluemchen: { name: 'Gänseblümchen groß', draw: (x, w, h, [bg, a, b, c, d]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    petals(x, w * 0.5, h * 0.5, Math.min(w, h) * 0.42, 14, c, null, 0.1, false);
    petals(x, w * 0.5, h * 0.5, Math.min(w, h) * 0.3, 10, a, null, 0.3, false);
    x.fillStyle = b; x.beginPath(); x.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.12, 0, TAU); x.fill();
    x.fillStyle = d; for (let k = 0; k < 18; k++) { const an = k * 2.4, rr = Math.sqrt(k) * Math.min(w, h) * 0.022; x.beginPath(); x.arc(w * 0.5 + Math.cos(an) * rr, h * 0.5 + Math.sin(an) * rr, Math.min(w, h) * 0.008, 0, TAU); x.fill(); }
    grain(x, w, h, 21);
  } },
  torbogen: { name: 'Torbogen', draw: (x, w, h, [bg, a, b, c, d]) => {
    x.fillStyle = a; x.fillRect(0, 0, w, h);
    const aw = w * 0.5, ah = h * 0.62, ax = w * 0.25, ay = h * 0.24;
    x.fillStyle = b; x.beginPath(); x.moveTo(ax, ay + ah); x.lineTo(ax, ay + aw / 2); x.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0); x.lineTo(ax + aw, ay + ah); x.fill();
    x.fillStyle = c; x.beginPath(); x.arc(w * 0.5, ay + ah * 0.55, aw * 0.18, 0, TAU); x.fill();
    x.fillStyle = d; x.fillRect(0, ay + ah, w, h - ay - ah);
    x.fillStyle = bg; x.beginPath(); x.ellipse(w * 0.5, ay + ah + h * 0.05, aw * 0.6, h * 0.025, 0, 0, TAU); x.fill();
    grain(x, w, h, 22);
  } },
  blatt: { name: 'Großes Blatt', draw: (x, w, h, [bg, a, b, c, , ink]) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = b; blob(x, w * 0.4, h * 0.62, w * 0.3, h * 0.2, 111, 1.2); x.fill();
    x.save(); x.translate(w * 0.5, h * 0.55); x.rotate(-0.4);
    x.fillStyle = a; x.beginPath(); x.moveTo(0, h * 0.35); x.bezierCurveTo(-w * 0.42, h * 0.1, -w * 0.3, -h * 0.35, 0, -h * 0.4); x.bezierCurveTo(w * 0.3, -h * 0.35, w * 0.42, h * 0.1, 0, h * 0.35); x.fill();
    line(x, c, w * 0.008); x.beginPath(); x.moveTo(0, h * 0.4); x.lineTo(0, -h * 0.36); x.stroke();
    for (let k = 0; k < 6; k++) { const y = h * (0.22 - k * 0.1); x.beginPath(); x.moveTo(0, y); x.quadraticCurveTo(w * 0.12, y - h * 0.04, w * 0.2, y - h * 0.1); x.moveTo(0, y); x.quadraticCurveTo(-w * 0.12, y - h * 0.04, -w * 0.2, y - h * 0.1); x.stroke(); }
    x.restore();
    grain(x, w, h, 23);
  } },
};

// ================================================================ Bild-Material & Rahmen
const BASE = 320;
function kunstMat(motif, palId, aspect, k) {
  const a = Math.round(aspect * 20) / 20, lw = a >= 1 ? BASE : Math.round(BASE * a), lh = a >= 1 ? Math.round(BASE / a) : BASE, key = `kunst-${motif}-${palId}-${a}-${k}`;
  return cached(key, () => {
    const t = tex(key, () => canvas2d(lw * k, lh * k, (x) => { x.scale(k, k); KUNST[motif].draw(x, lw, lh, PALS[palId].c); }));
    t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
  });
}
const resK = (m) => Math.max(1, Math.min(3, Math.ceil(m * 2)));
const frameMat = (f) => (f.metal ? mat.metal(f) : mat.wood(f));
// frame: 'leinwand' (Keilrahmen, kein Rahmen), 'schmal' (dünner Rahmen), 'fuge' (Schattenfugenrahmen), 'rund' (runde Leinwand)
function panel(g, motif, palId, W, Hh, x, y, frame, fv) {
  const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p);
  const art = kunstMat(motif, palId, W / Hh, resK(Math.max(W, Hh))), side = mat.matte(parseInt(PALS[palId].c[0].slice(1), 16));
  if (frame === 'rund') {
    const c = cyl(p, W / 2, W / 2, 0.03, side, 0, 0, 0.015, 64); c.rotation.x = Math.PI / 2;
    mesh(G('kunstdisc', () => new THREE.CircleGeometry(0.5, 64)), art, 0, 0, 0.0305, p).scale.set(W, W, 1);
    return;
  }
  const D = 0.035;
  if (frame === 'leinwand') {
    box(p, W, Hh, D, side, 0, 0, D / 2);
    mesh(G(`kunstpl${W.toFixed(3)}|${Hh.toFixed(3)}`, () => new THREE.PlaneGeometry(W, Hh)), art, 0, 0, D + 0.0005, p);
    return;
  }
  const fm = frameMat(fv), F = frame === 'schmal' ? 0.018 : 0.022, gap = frame === 'fuge' ? 0.012 : 0, FD = frame === 'fuge' ? 0.045 : 0.028;
  for (const [bw, bh, bx, by] of [[W, F, 0, Hh / 2 - F / 2], [W, F, 0, -Hh / 2 + F / 2], [F, Hh - 2 * F, -W / 2 + F / 2, 0], [F, Hh - 2 * F, W / 2 - F / 2, 0]]) box(p, bw, bh, FD, fm, bx, by, FD / 2);
  const iw = W - 2 * F - 2 * gap, ih = Hh - 2 * F - 2 * gap;
  box(p, W - 2 * F, Hh - 2 * F, 0.004, mat.matte(0x1d1b1e), 0, 0, 0.002);
  if (frame === 'fuge') box(p, iw, ih, 0.03, side, 0, 0, 0.019);
  mesh(G(`kunstpl${iw.toFixed(3)}|${ih.toFixed(3)}`, () => new THREE.PlaneGeometry(iw, ih)), art, 0, 0, frame === 'fuge' ? 0.0345 : 0.02, p);
}
const kunstBuild = (spots, frame, fv) => (v) => {
  const g = new THREE.Group();
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [m, x, y, w, h] of spots) { panel(g, m, v.pal, w, h, x, y, frame, fv); x0 = Math.min(x0, x - w / 2); x1 = Math.max(x1, x + w / 2); y0 = Math.min(y0, y - h / 2); y1 = Math.max(y1, y + h / 2); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  for (const c of g.children) { c.position.x -= cx; c.position.y -= cy; }
  const hh = y1 - y0;
  return finish(g, { w: x1 - x0, d: 0.05, h: hh, top: null, wallY: Math.max(1.45, Math.min(1.75, 1.15 + hh / 2)) });
};

// ================================================================ Bilder-Artikel
const cm = (m) => Math.round(m * 100);
const FRAMES = { schwarz: metal('eisen'), eiche: wood('eiche'), gold: metal('gold'), weiss: lacquer('weiss'), messing: metal('messing'), nussbaum: wood('nussbaum'), rosa: lacquer('rosa'), kirschrot: lacquer('kirschrot') };
const FR_NAME = { schwarz: 'schwarzer Rahmen', eiche: 'Eichenrahmen', gold: 'Goldrahmen', weiss: 'weißer Rahmen', messing: 'Messingrahmen', nussbaum: 'Nussbaumrahmen', rosa: 'rosa Rahmen', kirschrot: 'roter Rahmen' };
const ALL = Object.keys(PALS);
const rot = (i, n = 8) => Array.from({ length: n }, (_, k) => ALL[(i * 3 + k * 2) % ALL.length]);   // je Bild eine eigene Auswahl
const KP = [];
let kidx = 0;
const kunst = (id, motif, W, Hh, frame, fr = 'schwarz', pals = null, style = ['Modern']) => {
  const size = frame === 'rund' ? `Ø${cm(W)}` : `${cm(W)}×${cm(Hh)}`, how = frame === 'leinwand' ? 'auf Leinwand' : frame === 'rund' ? 'runde Leinwand' : FR_NAME[fr];
  KP.push({ id: `kunst-${id}`, cat: 'Deko', sub: 'Bilder & Kunstdrucke', name: `Kunstdruck „${KUNST[motif].name}“ ${size}, ${how}`, style, place: 'wall', scale: 1,
    variants: palVariants(id, pals || rot(kidx)), build: kunstBuild([[motif, 0, 0, W, Hh]], frame, FRAMES[fr]) });
  kidx++;
};
const kset = (id, name, spots, frame, fr, pals, style = ['Modern']) => {
  KP.push({ id: `kunstset-${id}`, cat: 'Deko', sub: 'Bildersets', name, style, place: 'wall', scale: 1, variants: palVariants(id, pals), build: kunstBuild(spots, frame, FRAMES[fr]) });
};
const RR = ['kirsch-rosa', 'erdbeermilch', 'pink-rot', 'mint-kirsch'];
kunst('farbfelder-gross', 'farbfelder', 1.2, 1.6, 'leinwand', null, [...RR, 'terrakotta', 'salbei', 'ocker-petrol', 'lila-orange', 'himmel-butter', 'senf-bordeaux']);
kunst('boegen-gross', 'boegen', 1.4, 1.0, 'fuge', 'eiche', [...RR, 'terrakotta', 'bonbon', 'salbei', 'kobalt-rosa', 'senf-bordeaux', 'nacht'], ['Modern', 'Boho']);
kunst('scherenschnitt', 'scherenschnitt', 1.0, 1.4, 'schmal', 'schwarz', ['kraeftig', 'kirsch-rosa', 'kobalt-rosa', 'bonbon', 'lila-orange', 'terrakotta', 'mint-kirsch', 'nacht', 'ocker-petrol']);
kunst('scherenschnitt-xl', 'scherenschnitt', 1.8, 1.2, 'leinwand', null, ['kirsch-rosa', 'kraeftig', 'bonbon', 'kobalt-rosa', 'pink-rot', 'salbei', 'lila-orange']);
kunst('gesicht', 'gesicht', 0.9, 1.2, 'schmal', 'eiche', ['kirsch-rosa', 'erdbeermilch', 'terrakotta', 'salbei', 'schwarzweiss', 'kobalt-rosa', 'lila-orange', 'himmel-butter'], ['Modern', 'Boho']);
kunst('silhouette', 'koerper', 0.8, 1.2, 'schmal', 'weiss', ['erdbeermilch', 'terrakotta', 'salbei', 'schwarzweiss', 'pink-rot', 'mint-kirsch', 'senf-bordeaux', 'bonbon'], ['Modern', 'Boho', 'Romantisch']);
kunst('sonne', 'sonne', 1.2, 1.2, 'fuge', 'eiche', ['terrakotta', 'kirsch-rosa', 'pink-rot', 'ocker-petrol', 'himmel-butter', 'lila-orange', 'senf-bordeaux', 'nacht'], ['Modern', 'Boho']);
kunst('sonne-rund', 'sonne', 1.0, 1.0, 'rund', null, ['kirsch-rosa', 'terrakotta', 'bonbon', 'himmel-butter', 'lila-orange', 'nacht']);
kunst('wellen', 'wellen', 1.6, 1.0, 'leinwand', null, ['kobalt-rosa', 'kirsch-rosa', 'mint-kirsch', 'bonbon', 'himmel-butter', 'ocker-petrol', 'salbei', 'pink-rot', 'nacht']);
kunst('blumen-abstrakt', 'blumen', 1.2, 1.5, 'schmal', 'schwarz', ['kirsch-rosa', 'kraeftig', 'bonbon', 'kobalt-rosa', 'pink-rot', 'lila-orange', 'senf-bordeaux', 'nacht', 'mint-kirsch'], ['Modern', 'Romantisch']);
kunst('kreise', 'kreise', 1.0, 1.3, 'schmal', 'messing', ['kraeftig', 'ocker-petrol', 'senf-bordeaux', 'schwarzweiss', 'kirsch-rosa', 'kobalt-rosa', 'terrakotta'], ['Modern', 'Mid-Century']);
kunst('blumenkacheln', 'kacheln', 1.0, 1.0, 'schmal', 'weiss', ['kirsch-rosa', 'bonbon', 'pink-rot', 'mint-kirsch', 'kraeftig', 'himmel-butter', 'lila-orange', 'salbei'], ['Modern', 'Whimsy']);
kunst('lavalampe', 'lava', 0.9, 1.4, 'leinwand', null, ['pink-rot', 'lila-orange', 'kirsch-rosa', 'bonbon', 'nacht', 'ocker-petrol', 'kraeftig'], ['Modern', 'Whimsy']);
kunst('huegel', 'huegel', 1.5, 1.0, 'fuge', 'nussbaum', ['terrakotta', 'salbei', 'erdbeermilch', 'senf-bordeaux', 'ocker-petrol', 'lila-orange', 'kirsch-rosa', 'nacht'], ['Modern', 'Boho']);
kunst('wellenstreifen', 'streifen', 1.2, 1.6, 'leinwand', null, ['kirsch-rosa', 'bonbon', 'kraeftig', 'pink-rot', 'mint-kirsch', 'lila-orange', 'terrakotta'], ['Modern', 'Whimsy']);
kunst('herzensache', 'herzen', 1.0, 1.0, 'schmal', 'rosa', ['kirsch-rosa', 'erdbeermilch', 'pink-rot', 'mint-kirsch', 'bonbon', 'lila-orange', 'nacht'], ['Romantisch', 'Whimsy']);
kunst('vase-blueten', 'vase', 1.0, 1.4, 'schmal', 'gold', ['kirsch-rosa', 'terrakotta', 'kobalt-rosa', 'salbei', 'bonbon', 'senf-bordeaux', 'nacht', 'himmel-butter'], ['Modern', 'Romantisch']);
kunst('kirschen', 'kirschen', 1.0, 1.2, 'schmal', 'kirschrot', ['erdbeermilch', 'mint-kirsch', 'kirsch-rosa', 'pink-rot', 'himmel-butter', 'schwarzweiss'], ['Modern', 'Whimsy', 'Romantisch']);
kunst('pinselstriche', 'pinsel', 1.6, 1.1, 'leinwand', null, ['kirsch-rosa', 'kraeftig', 'terrakotta', 'kobalt-rosa', 'salbei', 'lila-orange', 'schwarzweiss', 'pink-rot']);
kunst('hand-blume', 'hand', 0.8, 1.1, 'schmal', 'schwarz', ['erdbeermilch', 'terrakotta', 'kirsch-rosa', 'salbei', 'himmel-butter', 'schwarzweiss', 'lila-orange'], ['Modern', 'Boho', 'Romantisch']);
kunst('gaensebluemchen', 'gaensebluemchen', 1.2, 1.2, 'leinwand', null, ['kirsch-rosa', 'pink-rot', 'himmel-butter', 'kobalt-rosa', 'mint-kirsch', 'nacht', 'lila-orange', 'bonbon'], ['Modern', 'Romantisch', 'Whimsy']);
kunst('torbogen', 'torbogen', 1.0, 1.5, 'schmal', 'eiche', ['terrakotta', 'erdbeermilch', 'salbei', 'kirsch-rosa', 'himmel-butter', 'ocker-petrol', 'lila-orange', 'senf-bordeaux'], ['Modern', 'Boho']);
kunst('grosses-blatt', 'blatt', 1.1, 1.5, 'fuge', 'schwarz', ['salbei', 'mint-kirsch', 'terrakotta', 'kirsch-rosa', 'ocker-petrol', 'nacht', 'pink-rot'], ['Modern', 'Boho']);
kunst('farbfelder-quer', 'farbfelder', 1.8, 1.0, 'fuge', 'eiche', ['kirsch-rosa', 'terrakotta', 'salbei', 'ocker-petrol', 'bonbon', 'senf-bordeaux', 'kobalt-rosa']);
// Sets (2er/3er) – gleiche Farbstellung für alle Bilder
kset('trio-kirsch', 'Bilderset „Kirschblüte“ (3 Kunstdrucke)', [['kirschen', -0.62, 0, 0.5, 0.7], ['herzen', 0, 0, 0.5, 0.7], ['blumen', 0.62, 0, 0.5, 0.7]], 'schmal', 'eiche', [...RR, 'bonbon', 'himmel-butter', 'lila-orange'], ['Romantisch', 'Modern']);
kset('duo-linie', 'Bilderset „Linien“ (2 Kunstdrucke)', [['gesicht', -0.38, 0, 0.6, 0.85], ['koerper', 0.38, 0, 0.6, 0.85]], 'schmal', 'schwarz', ['erdbeermilch', 'terrakotta', 'salbei', 'schwarzweiss', 'kirsch-rosa', 'himmel-butter'], ['Modern', 'Boho']);
kset('triptychon-wellen', 'Triptychon „Gezeiten“ (3 Leinwände)', [['wellen', -0.66, 0, 0.6, 1.2], ['streifen', 0, 0, 0.6, 1.2], ['wellen', 0.66, 0, 0.6, 1.2]], 'leinwand', null, ['kobalt-rosa', 'kirsch-rosa', 'mint-kirsch', 'ocker-petrol', 'bonbon', 'pink-rot']);
kset('duo-boegen', 'Bilderset „Bögen & Sonne“ (2 Kunstdrucke)', [['boegen', -0.4, 0, 0.7, 0.9], ['sonne', 0.4, 0, 0.7, 0.9]], 'fuge', 'eiche', ['terrakotta', 'kirsch-rosa', 'salbei', 'senf-bordeaux', 'bonbon', 'lila-orange'], ['Modern', 'Boho']);
export const KUNST_PRODUCTS = KP;

// ================================================================ TEPPICHE
const c = P.rgb;
// Variante: rugKey mit Präfix (die Teppich-Texturen werden über rugKey gecacht)
const rv = (pre) => (id, name, gen, hex) => ({ id, name, rugKey: `s-${pre}-${id}`, gen, hex });
// Teppich in organischer Form: Umriss aus patterns.rugOutline, UV = Begrenzungsrechteck
function shapeRugBuilder(kind, seed, w, d, pile = 0.016) {
  return (v) => {
    const g = new THREE.Group(), aspect = d / w, S = Math.min(w, d) >= 2.2 ? 1024 : 512;
    const m = rugMaterial(v.rugKey + '|' + aspect.toFixed(3) + '|' + S, (S2) => v.gen(S2, aspect), S);
    const geo = G(`srug${kind}${seed}|${w}|${d}|${pile}`, () => {
      const pts = P.rugOutline(kind, seed), s = new THREE.Shape();
      pts.forEach(([x, y], i) => (i ? s.lineTo(x * w, y * d) : s.moveTo(x * w, y * d))); s.closePath();
      const b = Math.min(0.006, pile * 0.4);
      const e = new THREE.ExtrudeGeometry(s, { depth: pile - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 });
      const p = e.attributes.position, uv = e.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / d + 0.5);
      e.translate(0, 0, b); e.rotateX(-Math.PI / 2);
      return e;
    });
    mesh(geo, m, 0, 0, 0, g).castShadow = false;
    return finish(g, { w, d, h: pile, top: pile, rug: true });
  };
}
// Konturteppich-Farbstellungen: [id, Name, [Ringfarben außen→innen], Akzent, Motiv]
const contour = (kind, seed, pre, list) => list.map(([id, name, rings, accent, motif]) =>
  rv(pre)(id, name, (S, a) => P.contourRug(S, { shape: kind, seed, rings: rings.map(c), accent: accent == null ? null : c(accent), motif, aspect: a }), rings[rings.length - 1]));
const KIESEL_C = [
  ['rosa-rot', 'Rosa mit rotem Rand', [0xc8283a, 0xf2a7b8], 0xc8283a, 'fleck'], ['creme-terra', 'Creme-Terrakotta', [0xb8643f, 0xefe2c9], 0xd9a07a, 'fleck'],
  ['butter-lila', 'Butter-Flieder', [0x9a7ad0, 0xf2e2a0], 0x9a7ad0, 'ringe'], ['mint-kobalt', 'Mint-Kobalt', [0x2b4a9a, 0xc8ecdc], 0x2b4a9a, 'ringe'],
  ['pink-orange', 'Pink-Orange', [0xf08a3c, 0xf6a6c2], 0xf08a3c, 'punkte'], ['schoko', 'Schoko-Creme', [0x5e3a2a, 0xf0e6d2], 0x5e3a2a, 'fleck'],
  ['salbei', 'Salbei-Creme', [0x6f8a5c, 0xd2dbc6], 0xf6eee6, 'fleck'], ['kirsch', 'Kirschrot-Rosa', [0xf6c8d0, 0xc8283a], 0xf2a7b8, 'ringe'],
];
const WOLKE_C = [
  ['himmel', 'Himmelblau-Weiß', [0x8fb8d8, 0xf6f4ee], 0xc7dbeb, 'ringe'], ['rosa', 'Rosa-Weiß', [0xe8506a, 0xf8d6dc], 0xf2a7b8, 'ringe'],
  ['butter', 'Butter-Creme', [0xf2c860, 0xf6eee2], 0xf2dc96, 'ringe'], ['lila', 'Flieder', [0x9a7ad0, 0xe2d8f0], 0xc8b4e2, 'ringe'],
  ['mint', 'Mint', [0x5aaba8, 0xd6f0e6], 0xa8dcd0, 'ringe'], ['grau', 'Grau-Weiß', [0x8c8b87, 0xf2f0ea], 0xd8d4cc, 'ringe'],
];
const BLUME_C = [
  ['rot-rosa', 'Rot-Rosa', [0xc8283a, 0xf2a7b8], 0xf2d84a, 'blume'], ['pink-orange', 'Pink-Orange', [0xe8508f, 0xf6b8cc], 0xf08a3c, 'blume'],
  ['weiss-gelb', 'Weiß-Gelb', [0xe6e0d4, 0xf8f6f0], 0xf2c860, 'blume'], ['lila-butter', 'Flieder-Butter', [0x8a5ac8, 0xd8c8f0], 0xf2dc96, 'blume'],
  ['kobalt', 'Kobalt-Himmelblau', [0x2b4a9a, 0xb8cfe8], 0xf6f4ee, 'blume'], ['terra', 'Terrakotta-Sand', [0xb8643f, 0xe6c8a8], 0x6e3a22, 'blume'],
  ['mint-rosa', 'Mint-Rosa', [0x5aaba8, 0xbfe4d0], 0xf2a7b8, 'blume'],
];
const PFUETZE_C = [
  ['rot', 'Kirschrot', [0x8e1c2c, 0xc8283a], 0xf2a7b8, 'fleck'], ['rosa', 'Rosa-Pink', [0xe8508f, 0xf6b8cc], 0xc8283a, 'fleck'],
  ['terra', 'Terrakotta', [0x6e3a22, 0xb8643f], 0xefe2c9, 'fleck'], ['oliv', 'Oliv-Sand', [0x4f5030, 0x8f8c62], 0xd6c3a3, 'fleck'],
  ['lila', 'Lila-Orange', [0x5a3a8a, 0x8a5ac8], 0xf08a3c, 'fleck'], ['blau', 'Kobalt-Mint', [0x1b2436, 0x2b4a9a], 0x8fd8bc, 'fleck'],
];
const DAISY_C = [
  ['klassisch', 'Weiß mit Gelb', [0xe6e0d4, 0xf8f6f0], 0xf2c860, 'blume'], ['rosa', 'Rosa mit Rot', [0xe8a0b0, 0xf8d6dc], 0xc8283a, 'blume'],
  ['butter', 'Butter mit Orange', [0xe8c860, 0xf6e6a0], 0xf08a3c, 'blume'], ['lila', 'Flieder mit Gelb', [0xa890d0, 0xd8c8f0], 0xf2d84a, 'blume'],
  ['pink', 'Pink mit Orange', [0xc8306a, 0xf090b8], 0xf08a3c, 'blume'], ['kobalt', 'Himmelblau mit Weiß', [0x2b4a9a, 0x9ab8e0], 0xf6f4ee, 'blume'],
];
const HERZ_C = [
  ['rot', 'Rot', [0x8e1c2c, 0xc8283a], 0xf2a7b8, 'ringe'], ['rosa', 'Rosa-Rot', [0xc8283a, 0xf6b8c4], 0xc8283a, 'ringe'],
  ['pink', 'Pink-Orange', [0xf08a3c, 0xe8508f], 0xf6c8d0, 'ringe'], ['creme', 'Creme-Rosa', [0xf2a7b8, 0xf6eee6], 0xf2a7b8, 'punkte'],
  ['lila', 'Flieder-Rot', [0x8a5ac8, 0xd8c8f0], 0xc8283a, 'ringe'], ['butter', 'Butter-Pink', [0xe8508f, 0xf6e6a0], 0xe8508f, 'punkte'],
];
const EI_C = [
  ['rosa-rot', 'Rosa-Rot gestreift', [0xc8283a, 0xf6c8d0], 0xe8506a, 'streifen'], ['creme-terra', 'Creme-Terrakotta gestreift', [0x6e3a22, 0xefe2c9], 0xd9a07a, 'streifen'],
  ['mint-kobalt', 'Mint-Kobalt gestreift', [0x2b4a9a, 0xc8ecdc], 0x8ab8d8, 'streifen'], ['butter-lila', 'Butter-Flieder gestreift', [0x9a7ad0, 0xf2e2a0], 0xc8b4e2, 'streifen'],
  ['schoko', 'Schoko-Rosa gestreift', [0x5e3a2a, 0xf6c8d0], 0xb48a80, 'streifen'],
];
const BOGEN_C = [
  ['regenbogen', 'Regenbogen warm', [0xc8283a, 0xf08a3c, 0xf2c860, 0xf6eee2], null, 'ringe'], ['rosa', 'Rosa-Töne', [0xc8283a, 0xe8506a, 0xf2a7b8, 0xf8e0e4], null, 'ringe'],
  ['terra', 'Terrakotta-Töne', [0x6e3a22, 0xb8643f, 0xd9a07a, 0xefe2c9], null, 'ringe'], ['pastell', 'Pastell', [0x9a7ad0, 0x8fd8bc, 0xf2dc96, 0xf6eee6], null, 'ringe'],
  ['blau', 'Blautöne', [0x1b2436, 0x2b4a9a, 0x8ab8d8, 0xeaf2f8], null, 'ringe'], ['gruen', 'Grün & Rosa', [0x2f6a46, 0x8fa596, 0xf2a7b8, 0xf6eee6], null, 'ringe'],
];
const WELLE_C = [
  ['rosa-rot', 'Rosa mit rotem Wellenrand', [0xc8283a, 0xf6c8d0], 0xe8506a, 'ringe'], ['creme-schwarz', 'Creme-Schwarz', [0x1d1d1f, 0xf0e8d8], 0x1d1d1f, 'ringe'],
  ['butter-orange', 'Butter-Orange', [0xf08a3c, 0xf6e6a0], 0xf08a3c, 'punkte'], ['salbei', 'Salbei-Creme', [0x2f6a46, 0xd2dbc6], 0xf6eee6, 'ringe'],
  ['kobalt', 'Kobalt-Weiß', [0x2b4a9a, 0xf4f3ef], 0x2b4a9a, 'punkte'], ['lila', 'Flieder-Mint', [0x9a7ad0, 0xc8ecdc], 0x9a7ad0, 'ringe'],
];
// rechteckige Muster
const wgrid = (pre, list) => list.map(([id, name, bg, a, b2]) => rv(pre)(id, name, (S, as) => P.wavyGridRug(S, { bg: c(bg), a: c(a), b2: b2 ? c(b2) : null, aspect: as }), bg));
const WGRID = [['rosa-rot', 'Rosa-Rot', 0xf6c8d0, 0xc8283a], ['butter-lila', 'Butter-Flieder', 0xf2e2a0, 0x9a7ad0], ['creme-gruen', 'Creme-Grün', 0xf0ebdc, 0x2f6a46],
  ['mint-kobalt', 'Mint-Kobalt', 0xc8ecdc, 0x2b4a9a], ['pink-orange', 'Pink-Orange', 0xf6a6c2, 0xf08a3c, 0xc8283a], ['schoko-rosa', 'Schoko-Rosa', 0xf2c4cc, 0x5e3a2a]];
const tuft = (pre, list) => list.map(([id, name, bg, petal, petal2, center, leaf, border]) => rv(pre)(id, name, (S, a) => P.tuftFlowerRug(S, { bg: c(bg), petal: c(petal), petal2: petal2 ? c(petal2) : null, center: c(center), leaf: leaf ? c(leaf) : null, border: border ? c(border) : null, aspect: a }), bg));
const TUFT = [['rot-rosa', 'Rosa Blüten auf Rot', 0xc8283a, 0xf6c8d0, 0xf6eee6, 0xf2d84a, null, 0xf2a7b8], ['creme-bunt', 'Bunte Blüten auf Creme', 0xf6eee2, 0xe8506a, 0x9a7ad0, 0xf2c860, 0x6f9a62, null],
  ['mint-pink', 'Pink auf Mint', 0xbfe4d0, 0xe8508f, 0xf6eee6, 0xf2d84a, 0x2f6a46, null], ['kobalt', 'Weiß auf Kobalt', 0x2b4a9a, 0xf6f4ee, null, 0xf2b13a, null, 0x8ab8d8],
  ['butter', 'Orange auf Butter', 0xf6e6a0, 0xf08a3c, 0xc8283a, 0xf6f4ee, 0x6f9a62, null], ['schoko', 'Rosa auf Schoko', 0x5e3a2a, 0xf2a7b8, 0xf6eee6, 0xc8283a, null, 0xf2a7b8]];
const wstripe = (pre, list) => list.map(([id, name, cols]) => rv(pre)(id, name, (S, a) => P.wavyStripeRug(S, { colors: cols.map(c), aspect: a }), cols[0]));
const WSTRIPE = [['kirsch-rosa', 'Kirschrot-Rosa-Creme', [0xc8283a, 0xf6c8d0, 0xf6eee6]], ['bonbon', 'Bonbon', [0xf3a6bf, 0xf2d84a, 0x8fd8bc, 0xf6eee6]],
  ['terra', 'Terrakotta-Sand', [0xb8643f, 0xefe2c9, 0x6e3a22, 0xd9a07a]], ['blau', 'Kobalt-Himmelblau', [0x2b4a9a, 0xc7dbeb, 0xf4f3ef]], ['pink-orange', 'Pink-Orange-Rot', [0xe8508f, 0xf08a3c, 0xc8283a, 0xf6c8d0]],
  ['schwarz', 'Schwarz-Creme', [0x1d1d1f, 0xf0e8d8]]];
const squig = (pre, list) => list.map(([id, name, bg, cols, border]) => rv(pre)(id, name, (S, a) => P.squiggleRug(S, { bg: c(bg), colors: cols.map(c), border: border ? c(border) : null, aspect: a }), bg));
const SQUIG = [['creme-bunt', 'Creme bunt', 0xf6eee2, [0xe8506a, 0x2b4a9a, 0xf2b13a, 0x1e8a6a], 0xe8506a], ['rosa', 'Rot auf Rosa', 0xf7cdd4, [0xc8283a, 0xf6eee6, 0xe8506a], 0xc8283a],
  ['schwarz', 'Bunt auf Schwarz', 0x232124, [0xf3a6bf, 0xf2d84a, 0x8fd8bc, 0xf6eee6], null], ['lila', 'Flieder-Orange', 0xd8c8f0, [0xf08a3c, 0x5a3a8a, 0xf6eee6], 0x5a3a8a],
  ['kirsch', 'Rosa auf Kirschrot', 0xc8283a, [0xf6c8d0, 0xf6eee6, 0xf2a7b8], 0xf6c8d0], ['mint', 'Bunt auf Mint', 0xbfe4d0, [0xe8508f, 0x2b4a9a, 0xf2b13a], 0x2b4a9a]];
const blobs = (pre, list) => list.map(([id, name, bg, cols, border]) => rv(pre)(id, name, (S, a) => P.blobRug(S, { bg: c(bg), colors: cols.map(c), border: border ? c(border) : null, aspect: a }), bg));
const BLOBS = [['rot-rosa', 'Rot-Rosa auf Creme', 0xf6eee2, [0xc8283a, 0xf2a7b8, 0xe8506a], 0xc8283a], ['terra', 'Erdtöne', 0xefe2c9, [0xb8643f, 0x7a5e44, 0xd9a07a, 0xc69a3e], null],
  ['pastell', 'Pastell', 0xf6f0e8, [0xc8b4e2, 0xbfe4d0, 0xf6c8d0, 0xf2dc96], null], ['pink', 'Bunt auf Pink', 0xf6b8cc, [0xf08a3c, 0xc8283a, 0xf6eee6, 0x9a7ad0], 0xc8283a],
  ['gruen', 'Grüntöne', 0xeeece2, [0x2f6a46, 0x8fa596, 0x6c6c45], 0x2f6a46], ['nacht', 'Nachtblau', 0x1b2233, [0xe8a0a8, 0xf2c860, 0x6a8ab8], null]];
const chk = (pre, list) => list.map(([id, name, a, b]) => rv(pre)(id, name, (S, as) => P.checkerRug(S, { a: c(a), b: c(b), aspect: as }), a));
const CHK = [['rot-rosa', 'Rot-Rosa', 0xc8283a, 0xf6c8d0], ['pink-orange', 'Pink-Orange', 0xe8508f, 0xf08a3c], ['kobalt-butter', 'Kobalt-Butter', 0x2b4a9a, 0xf6e6a0], ['mint-lila', 'Mint-Flieder', 0x8fd8bc, 0xc8b4e2],
  ['schoko-rosa', 'Schoko-Rosa', 0x5e3a2a, 0xf2c4cc], ['gruen-creme', 'Grün-Creme', 0x2f6a46, 0xf0ebdc]];
const tiles = (pre, list) => list.map(([id, name, cols, petal, center]) => rv(pre)(id, name, (S, a) => P.flowerTileRug(S, { colors: cols.map(c), petal: c(petal), center: c(center), aspect: a }), cols[0]));
const TILES = [['rot-rosa', 'Rot & Rosa', [0xc8283a, 0xf6c8d0], 0xf6eee6, 0xf2d84a], ['bonbon', 'Bonbon', [0xf3a6bf, 0xbfe4d0, 0xf2e2a0], 0xf6eee6, 0xe8506a],
  ['kobalt', 'Kobalt & Weiß', [0x2b4a9a, 0xf4f3ef], 0x8ab8d8, 0xf2b13a], ['terra', 'Terrakotta & Creme', [0xb8643f, 0xefe2c9], 0xd9a07a, 0x6e3a22], ['lila', 'Flieder & Butter', [0xc8b4e2, 0xf2e2a0], 0xf6eee6, 0x8a5ac8]];
const arch = (pre, list) => list.map(([id, name, bg, cols]) => rv(pre)(id, name, (S, a) => P.archRug(S, { bg: c(bg), colors: cols.map(c), aspect: a }), bg));
const ARCH = [['warm', 'Rot-Orange-Rosa', 0xf6eee2, [0xc8283a, 0xf08a3c, 0xf2a7b8]], ['terra', 'Terrakotta', 0xefe2c9, [0xb8643f, 0xd9a07a, 0x6e3a22]],
  ['pastell', 'Pastell', 0xf6f0e8, [0xc8b4e2, 0x8fd8bc, 0xf2dc96]], ['nacht', 'Nacht', 0x1b2233, [0xe8a0a8, 0xf2c860, 0x6a8ab8]],
  ['rosa', 'Rot auf Rosa', 0xf6c8d0, [0xc8283a, 0xf6eee6, 0xe8506a]], ['kobalt', 'Kobalt & Butter', 0xf6eee2, [0x2b4a9a, 0xf2c860, 0x8ab8d8]]];

const RUG = (id, name, style, variants, build) => ({ id, cat: 'Textilien', sub: 'Teppiche', place: 'rug', name, style, variants, build });
export const RUG_PRODUCTS = [
  RUG('teppich-kiesel', 'Kieselteppich 160×230 (organische Form)', ['Modern', 'Gemütlich'], contour('kiesel', 3, 'kiesel', KIESEL_C), shapeRugBuilder('kiesel', 3, 1.6, 2.3)),
  RUG('teppich-kiesel-xl', 'Kieselteppich groß 220×300', ['Modern', 'Gemütlich'], contour('kiesel', 3, 'kiesel', KIESEL_C), shapeRugBuilder('kiesel', 3, 2.2, 3.0)),
  RUG('teppich-wolke', 'Wolkenteppich 170×240', ['Whimsy', 'Gemütlich', 'Romantisch'], contour('wolke', 2, 'wolke', WOLKE_C), shapeRugBuilder('wolke', 2, 1.7, 2.4, 0.022)),
  RUG('teppich-wolke-xl', 'Wolkenteppich groß 230×320', ['Whimsy', 'Gemütlich'], contour('wolke', 2, 'wolke', WOLKE_C), shapeRugBuilder('wolke', 2, 2.3, 3.2, 0.022)),
  RUG('teppich-bluete', 'Blütenteppich Ø180 (Blumenform)', ['Romantisch', 'Whimsy', 'Modern'], contour('blume', 1, 'bluete', BLUME_C), shapeRugBuilder('blume', 1, 1.8, 1.8, 0.02)),
  RUG('teppich-bluete-xl', 'Blütenteppich groß Ø240', ['Romantisch', 'Whimsy', 'Modern'], contour('blume', 1, 'bluete', BLUME_C), shapeRugBuilder('blume', 1, 2.4, 2.4, 0.02)),
  RUG('teppich-pfuetze', 'Teppich „Pfütze“ 150×200', ['Modern', 'Whimsy'], contour('pfuetze', 5, 'pfuetze', PFUETZE_C), shapeRugBuilder('pfuetze', 5, 1.5, 2.0)),
  RUG('teppich-gaensebluemchen', 'Gänseblümchen-Teppich Ø120', ['Whimsy', 'Romantisch', 'Cottagecore'], contour('gaensebluemchen', 1, 'daisy', DAISY_C), shapeRugBuilder('gaensebluemchen', 1, 1.2, 1.2, 0.02)),
  RUG('teppich-herz', 'Herzteppich 120×110', ['Romantisch', 'Whimsy'], contour('herz', 1, 'herz', HERZ_C), shapeRugBuilder('herz', 1, 1.2, 1.1, 0.02)),
  RUG('teppich-oval-streifen', 'Ovaler Teppich mit Wellenstreifen 160×230', ['Modern', 'Romantisch'], contour('ei', 2, 'ei', EI_C), shapeRugBuilder('ei', 2, 1.6, 2.3)),
  RUG('teppich-halbbogen', 'Halbbogen-Teppich „Regenbogen“ 140×80', ['Modern', 'Whimsy', 'Boho'], contour('bogen', 1, 'bogen', BOGEN_C), shapeRugBuilder('bogen', 1, 1.4, 0.8, 0.018)),
  RUG('teppich-wellenrand', 'Teppich mit Wellenrand 200×290', ['Modern', 'Romantisch'], contour('welle', 1, 'welle', WELLE_C), shapeRugBuilder('welle', 1, 2.0, 2.9)),
  RUG('teppich-wellenrand-klein', 'Teppich mit Wellenrand 120×170', ['Modern', 'Romantisch'], contour('welle', 1, 'welle', WELLE_C), shapeRugBuilder('welle', 1, 1.2, 1.7)),
  RUG('teppich-wellenkaro', 'Wellenkaro-Teppich 200×300', ['Modern', 'Whimsy'], wgrid('wgrid', WGRID), rugBuilder(2.0, 3.0, false, { pile: 0.014, fringe: false })),
  RUG('teppich-wellenkaro-klein', 'Wellenkaro-Teppich 160×230', ['Modern', 'Whimsy'], wgrid('wgrid', WGRID), rugBuilder(1.6, 2.3, false, { pile: 0.014, fringe: false })),
  RUG('teppich-tuftblumen', 'Tufting-Teppich „Blütenmeer“ 200×300', ['Romantisch', 'Whimsy', 'Modern'], tuft('tuft', TUFT), rugBuilder(2.0, 3.0, false, { pile: 0.018, fringe: false })),
  RUG('teppich-tuftblumen-rund', 'Tufting-Teppich „Blütenmeer“ rund Ø200', ['Romantisch', 'Whimsy'], tuft('tuftr', TUFT), rugBuilder(2.0, 2.0, true, { pile: 0.018 })),
  RUG('teppich-wellenstreifen', 'Teppich „Wellenstreifen“ 200×300', ['Modern', 'Boho'], wstripe('wstr', WSTRIPE), rugBuilder(2.0, 3.0, false, { pile: 0.01, fringe: false })),
  RUG('laeufer-wellenstreifen', 'Läufer „Wellenstreifen“ 80×250', ['Modern', 'Boho'], wstripe('wstr', WSTRIPE), rugBuilder(0.8, 2.5, false, { pile: 0.01, fringe: false })),
  RUG('teppich-kringel', 'Teppich „Kringel“ 160×230', ['Whimsy', 'Modern'], squig('squig', SQUIG), rugBuilder(1.6, 2.3, false, { pile: 0.014, fringe: false })),
  RUG('teppich-farbflecken', 'Teppich „Farbflecken“ 200×300', ['Modern', 'Boho'], blobs('blobs', BLOBS), rugBuilder(2.0, 3.0, false, { pile: 0.014, fringe: false })),
  RUG('teppich-farbflecken-xxl', 'Teppich „Farbflecken“ XXL 300×400', ['Modern', 'Boho'], blobs('blobs', BLOBS), rugBuilder(3.0, 4.0, false, { pile: 0.014, fringe: false })),
  RUG('teppich-schachbrett-gross', 'Teppich „Welliges Schachbrett“ groß 250×350', ['Modern', 'Whimsy'], chk('chk', CHK), rugBuilder(2.5, 3.5, false, { pile: 0.014, fringe: false })),
  RUG('teppich-blumenkacheln', 'Teppich „Blumenkacheln“ 200×300', ['Modern', 'Whimsy', 'Romantisch'], tiles('tiles', TILES), rugBuilder(2.0, 3.0, false, { pile: 0.012, fringe: false })),
  RUG('teppich-regenbogen', 'Teppich „Regenbögen“ 160×230', ['Modern', 'Boho', 'Whimsy'], arch('arch', ARCH), rugBuilder(1.6, 2.3, false, { pile: 0.012, fringe: false })),
];

// ================================================================ neue Farbstellungen für bestehende Teppiche (nur anhängen)
const plainR = (id, name, hex) => rv('plain')(id, name, (S, a) => P.plainRug(S, { color: c(hex), aspect: a }), hex);
const RUG_EXTRA = {
  hochflor: [plainR('kirschrot', 'Kirschrot', 0xc8283a), plainR('pink', 'Pink', 0xe8508f), plainR('lachs', 'Lachs', 0xf0a08a), plainR('kobalt', 'Kobalt', 0x2b4a9a),
    plainR('butter', 'Butter', 0xf2dc96), plainR('tuerkis', 'Türkis', 0x4aa3a0), plainR('lavendel', 'Lavendel', 0xb8a0e0), plainR('mint', 'Mint', 0xbfe4d0), plainR('orange', 'Orange', 0xf08a3c)],
  schach: chk('chkx', [['rot-rosa', 'Rot-Rosa', 0xc8283a, 0xf6c8d0], ['pink-orange', 'Pink-Orange', 0xe8508f, 0xf08a3c], ['kobalt-butter', 'Kobalt-Butter', 0x2b4a9a, 0xf6e6a0], ['mint-lila', 'Mint-Flieder', 0x8fd8bc, 0xc8b4e2], ['schoko-rosa', 'Schoko-Rosa', 0x5e3a2a, 0xf2c4cc]]),
  streifen: [['kirsch-rosa', 'Kirschrot-Rosa', 0xf6eee6, [0xc8283a, 0xf2a7b8, 0xe8506a]], ['bonbon', 'Bonbon', 0xf6eee6, [0xf3a6bf, 0xf2d84a, 0x8fd8bc]], ['pink-orange', 'Pink-Orange', 0xf6c8d0, [0xe8508f, 0xf08a3c, 0xc8283a]]]
    .map(([id, name, bg, cols]) => rv('strx')(id, name, (S, a) => P.stripeRug(S, { bg: c(bg), colors: cols.map(c), aspect: a }), cols[0])),
  berber: [['kirschrot', 'Creme-Kirschrot', 0xc8283a], ['pink', 'Creme-Pink', 0xe8508f], ['kobalt', 'Creme-Kobalt', 0x2b4a9a], ['lila', 'Creme-Lila', 0x8a5ac8]]
    .map(([id, name, ink]) => rv('berx')(id, name, (S, a) => P.berberRug(S, { field: c(0xf1e8dc), ink: c(ink), aspect: a }), 0xf1e8dc)),
  kelim: [['pink-orange', 'Pink-Orange', 0xf6e8dc, [0xe8508f, 0xf08a3c, 0xc8283a, 0xf2d84a]], ['kirsch-rosa', 'Kirschrot-Rosa', 0xf6eee6, [0xc8283a, 0xf2a7b8, 0x8e1c2c, 0xf2c860]]]
    .map(([id, name, bg, cols]) => rv('kelx')(id, name, (S, a) => P.kilimRug(S, { bg: c(bg), colors: cols.map(c), aspect: a }), cols[0])),
  rundblumen: [['kirschrot', 'Kirschrot-Rosa', 0xc8283a, 0xf6c8d0, 0xf6eee6, 0x6f9a62, 0xf2c860], ['lila', 'Flieder-Butter', 0xd8c8f0, 0x8a5ac8, 0xf2dc96, 0x6f9a62, 0xf6eee6]]
    .map(([id, name, field, ring, rose, leaf, ln]) => rv('rbx')(id, name, (S) => P.roundFloralRug(S, { field: c(field), ring: c(ring), rose: c(rose), leaf: c(leaf), line: c(ln) }), field)),
  midcentury: [['rot-rosa', 'Rot-Rosa', 0xf6eee2, [0xc8283a, 0xf2a7b8, 0xf08a3c, 0x5e3a2a]], ['pink', 'Pink-Lila', 0xf6e8ec, [0xe8508f, 0x8a5ac8, 0xf2c860, 0x2b4a9a]]]
    .map(([id, name, bg, cols]) => rv('mcx')(id, name, (S, a) => P.midCenturyRug(S, { bg: c(bg), colors: cols.map(c), aspect: a }), cols[0])),
};
const RUG_TARGETS = {
  hochflor: ['hochflor-rund', 'hochflor-rund-gross', 'hochflor-gross', 'hochflor-rund-xl'], schach: ['teppich-schachbrett'], streifen: ['teppich-streifen'],
  berber: ['berber', 'berber-gross', 'berber-xxl'], kelim: ['teppich-kelim', 'teppich-kelim-gross', 'teppich-kelim-xxl'], rundblumen: ['teppich-rund-blumen', 'teppich-rund-blumen-xl'],
  midcentury: ['teppich-midcentury', 'teppich-midcentury-xxl'],
};
// hängt an die genannten Teppiche neue Farbstellungen an (neues Array – die Varianten-Listen sind zwischen Artikeln geteilt)
export function extendRugs(byIdMap) {
  let n = 0;
  for (const [key, ids] of Object.entries(RUG_TARGETS)) for (const id of ids) {
    const p = byIdMap[id]; if (!p) continue;
    const have = new Set(p.variants.map((v) => v.id)), add = RUG_EXTRA[key].filter((v) => !have.has(v.id));
    p.variants = [...p.variants, ...add]; n += add.length;
  }
  return n;
}
