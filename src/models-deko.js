// Deko: Bilder mit Motiven (modern, Botanik, Cottagecore, Goth), Pflanzen, Pflanzenregale & Vitrinen, Vasen, Accessoires.
// Konvention wie models.js: Ursprung = Mitte unten (Wandobjekte: Mitte, Rückseite bei z = 0), Vorderseite nach +z.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H } from './models.js';

const { THREE, mat, cached, tex, G, cylG, latheG, superLatheG, superDiscG, mesh, rbox, box, cyl, sph, tor, turnedLeg, taperLeg, legs4, knob, finish, mulberry, canvas2d,
  lighten, darken, flame, rattanMat, crystalMat, BOOK_COLORS, BRASS, GOLD, BLACKM, DARK_WOOD } = H;
export const DK = {};

// ================================================================ BILDER
// Zeichenhilfen
const rnd = (seed) => mulberry(seed);
function paper(x, w, h, col, seed = 1, grain = 0.05) {
  x.fillStyle = col; x.fillRect(0, 0, w, h);
  const r = rnd(seed);
  for (let i = 0; i < w * h / 40; i++) { x.fillStyle = r() < 0.5 ? `rgba(0,0,0,${grain * r()})` : `rgba(255,255,255,${grain * r()})`; x.fillRect(r() * w, r() * h, 1.5, 1.5); }
}
// Aquarell-Klecks: mehrere halbtransparente, leicht versetzte Ellipsen
function wash(x, cx, cy, rx, ry, col, seed = 3, n = 6, a = 0.18, rot = 0) {
  const r = rnd(seed);
  x.save(); x.fillStyle = col;
  for (let i = 0; i < n; i++) { x.globalAlpha = a * (0.6 + r() * 0.6); x.beginPath(); x.ellipse(cx + (r() - 0.5) * rx * 0.3, cy + (r() - 0.5) * ry * 0.3, rx * (0.75 + r() * 0.35), ry * (0.75 + r() * 0.35), rot + (r() - 0.5) * 0.4, 0, 6.3); x.fill(); }
  x.restore();
}
function leafShape(x, cx, cy, len, wid, ang, col, vein = null) {
  x.save(); x.translate(cx, cy); x.rotate(ang);
  x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(wid, -len * 0.45, 0, -len); x.quadraticCurveTo(-wid, -len * 0.45, 0, 0); x.fill();
  if (vein) { x.strokeStyle = vein; x.lineWidth = 0.8; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -len * 0.92); x.stroke(); }
  x.restore();
}
function flower5(x, cx, cy, r, petal, center, n = 5, rot = 0) {
  x.fillStyle = petal;
  for (let i = 0; i < n; i++) { const a = rot + (i / n) * 6.283; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.55, r * 0.36, a, 0, 6.3); x.fill(); }
  x.fillStyle = center; x.beginPath(); x.arc(cx, cy, r * 0.28, 0, 6.3); x.fill();
}
function stars(x, w, h, n, seed, col = 'rgba(255,248,225,0.9)') {
  const r = rnd(seed); x.fillStyle = col;
  for (let i = 0; i < n; i++) { const s = r() * 1.6 + 0.3; x.globalAlpha = 0.4 + r() * 0.6; x.beginPath(); x.arc(r() * w, r() * h, s, 0, 6.3); x.fill(); }
  x.globalAlpha = 1;
}
function label(x, w, h, text, col = '#4a3f33', font = 'italic 13px Georgia, serif') { x.fillStyle = col; x.font = font; x.textAlign = 'center'; x.fillText(text, w / 2, h - 12); }

// Motive: (x, w, h) – Hochformat 256×320, Querformat 320×240
export const MOTIFS = {
  // ---------------- modern / abstrakt
  boegen: { name: 'Boho-Bögen', group: 'modern', draw: (x, w, h) => {
    paper(x, w, h, '#f3e9dc', 2);
    const cols = ['#c9765a', '#e3b18f', '#d8a0a0', '#efd8bf', '#a7b59a'];
    for (let i = 0; i < 5; i++) { x.strokeStyle = cols[i]; x.lineWidth = 16; x.beginPath(); x.arc(w / 2, h * 0.72, 100 - i * 18, Math.PI, 0); x.stroke(); }
    x.fillStyle = '#e9b04e'; x.beginPath(); x.arc(w * 0.78, h * 0.2, 18, 0, 6.3); x.fill();
    x.fillStyle = '#d6b99c'; x.fillRect(0, h * 0.72, w, 3);
  } },
  formen: { name: 'Organische Formen', group: 'modern', draw: (x, w, h) => {
    paper(x, w, h, '#f4ece1', 3);
    x.fillStyle = '#d99a8b'; x.beginPath(); x.moveTo(40, 80); x.bezierCurveTo(120, 20, 190, 90, 150, 150); x.bezierCurveTo(110, 210, 20, 170, 40, 80); x.fill();
    x.fillStyle = '#5f7a5c'; for (let i = 0; i < 5; i++) leafShape(x, 170 + i * 6, 290, 120 - i * 12, 22, -0.5 + i * 0.25, '#5f7a5c');
    x.fillStyle = '#2f3b54'; x.beginPath(); x.arc(80, 240, 34, 0, 6.3); x.fill();
    x.fillStyle = '#e8c169'; x.beginPath(); x.ellipse(190, 70, 26, 40, 0.5, 0, 6.3); x.fill();
    x.strokeStyle = '#2a2a2a'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i < 6; i++) { x.moveTo(30 + i * 9, 300); x.lineTo(30 + i * 9, 260); } x.stroke();
  } },
  linie: { name: 'Line Art „Flora“', group: 'modern', draw: (x, w, h) => {
    paper(x, w, h, '#f7f2ea', 4);
    wash(x, 150, 120, 60, 70, '#e8b9b0', 5, 5, 0.25);
    x.strokeStyle = '#1f1b19'; x.lineWidth = 3.2; x.lineCap = 'round';
    x.beginPath(); x.moveTo(120, 60); x.bezierCurveTo(95, 70, 88, 100, 100, 118); x.bezierCurveTo(92, 124, 92, 132, 101, 134); x.bezierCurveTo(96, 142, 102, 150, 108, 150);
    x.bezierCurveTo(104, 162, 112, 172, 126, 170); x.bezierCurveTo(130, 190, 126, 210, 110, 230); x.bezierCurveTo(150, 236, 190, 236, 210, 250); x.stroke();
    x.beginPath(); x.moveTo(120, 60); x.bezierCurveTo(160, 40, 200, 70, 190, 120); x.bezierCurveTo(185, 150, 160, 160, 150, 175); x.stroke();
    for (const [cx, cy] of [[160, 55], [185, 80], [175, 40]]) { x.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.256; x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a + 0.4) * 14, cy + Math.sin(a + 0.4) * 14, cx + Math.cos(a) * 10, cy + Math.sin(a) * 10); } x.stroke(); }
  } },
  sonne: { name: 'Sonne über Hügeln', group: 'modern', land: true, draw: (x, w, h) => {
    paper(x, w, h, '#f2e6d4', 5);
    x.fillStyle = '#e09a5e'; x.beginPath(); x.arc(w * 0.62, h * 0.48, 52, 0, 6.3); x.fill();
    x.fillStyle = '#c96b4f'; x.beginPath(); x.moveTo(0, h * 0.62); x.quadraticCurveTo(w * 0.3, h * 0.35, w * 0.6, h * 0.7); x.lineTo(0, h); x.fill();
    x.fillStyle = '#d9a383'; x.beginPath(); x.moveTo(w * 0.3, h); x.quadraticCurveTo(w * 0.7, h * 0.45, w, h * 0.66); x.lineTo(w, h); x.fill();
    x.fillStyle = '#7d8a6a'; x.beginPath(); x.moveTo(0, h * 0.85); x.quadraticCurveTo(w * 0.5, h * 0.7, w, h * 0.88); x.lineTo(w, h); x.lineTo(0, h); x.fill();
  } },
  // ---------------- Klassiker (ersetzen die alten, einfachen Bilder)
  stillleben: { name: 'Blumenstillleben', group: 'klassik', draw: (x, w, h) => {
    const g = x.createRadialGradient(128, 130, 20, 128, 150, 230); g.addColorStop(0, '#4a3f33'); g.addColorStop(1, '#1d1915'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2a221c'; x.fillRect(0, 262, w, 58);
    x.fillStyle = '#8a6a4a'; x.beginPath(); x.moveTo(98, 268); x.bezierCurveTo(84, 230, 96, 205, 128, 202); x.bezierCurveTo(160, 205, 172, 230, 158, 268); x.fill();
    x.fillStyle = 'rgba(255,240,210,0.25)'; x.beginPath(); x.ellipse(112, 228, 6, 16, 0.2, 0, 6.3); x.fill();
    const r = rnd(21);
    for (let i = 0; i < 18; i++) leafShape(x, 128 + (r() - 0.5) * 50, 205, 40 + r() * 45, 11, (r() - 0.5) * 2.8, ['#3f5a35', '#4f6b3a', '#5f7f48'][i % 3], 'rgba(0,0,0,0.25)');
    const pe = (cx, cy, rr, c1, c2) => { wash(x, cx, cy, rr, rr * 0.85, c1, cx | 0, 6, 0.55); wash(x, cx - rr * 0.15, cy - rr * 0.15, rr * 0.55, rr * 0.45, c2, cy | 0, 5, 0.6); };
    pe(95, 150, 30, '#e8a3ae', '#f6d6da'); pe(158, 132, 28, '#f4ead8', '#ffffff'); pe(128, 105, 24, '#d9536a', '#f0a0aa'); pe(80, 195, 20, '#e9c46a', '#f8e2a0'); pe(175, 185, 22, '#b9a3d8', '#e2d6f0'); pe(140, 175, 18, '#f4ead8', '#ffffff');
    for (let i = 0; i < 8; i++) { x.fillStyle = '#7a5aa8'; x.beginPath(); x.arc(60 + i * 3, 110 + i * 9, 4, 0, 6.3); x.fill(); }
    x.fillStyle = '#c9a24e'; x.beginPath(); x.ellipse(196, 268, 12, 5, 0, 0, 6.3); x.fill(); x.fillStyle = '#d9536a'; x.beginPath(); x.arc(60, 262, 7, 0, 6.3); x.fill();
  } },
  landschaft: { name: 'Landschaft', group: 'klassik', land: true, draw: (x, w, h) => {
    const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#9db8cc'); sky.addColorStop(0.55, '#ecdcbc'); sky.addColorStop(0.56, '#93a676'); sky.addColorStop(1, '#5f7448'); x.fillStyle = sky; x.fillRect(0, 0, w, h);
    wash(x, 80, 50, 60, 16, '#ffffff', 7, 5, 0.5); wash(x, 240, 70, 50, 12, '#ffffff', 8, 5, 0.45);
    x.fillStyle = '#8a9ab0'; x.beginPath(); x.moveTo(0, 130); x.lineTo(60, 95); x.lineTo(110, 125); x.lineTo(170, 85); x.lineTo(240, 128); x.lineTo(320, 100); x.lineTo(320, 140); x.lineTo(0, 140); x.fill();
    x.fillStyle = '#7f9466'; x.beginPath(); x.moveTo(0, 150); x.quadraticCurveTo(100, 120, 200, 148); x.quadraticCurveTo(260, 160, 320, 140); x.lineTo(320, 240); x.lineTo(0, 240); x.fill();
    x.fillStyle = '#c9d8e0'; x.beginPath(); x.moveTo(120, 240); x.quadraticCurveTo(150, 190, 175, 160); x.lineTo(185, 160); x.quadraticCurveTo(190, 200, 230, 240); x.fill();
    const r = rnd(9);
    for (let i = 0; i < 12; i++) { const tx = r() * w, ty = 150 + r() * 40; wash(x, tx, ty - 14, 12 + r() * 8, 18, '#3f5238', 30 + i, 4, 0.7); x.fillStyle = '#4a3a2a'; x.fillRect(tx - 1.5, ty, 3, 8); }
    for (let i = 0; i < 50; i++) { x.fillStyle = ['#f4c6cf', '#fbf3e4', '#e9b04e'][i % 3]; x.beginPath(); x.arc(r() * w, 200 + r() * 40, 1.5 + r() * 1.5, 0, 6.3); x.fill(); }
  } },
  rose: { name: 'Abstrakt Rosé', group: 'modern', draw: (x, w, h) => {
    paper(x, w, h, '#f3e9df', 22);
    wash(x, 100, 120, 70, 70, '#e2a9a2', 3, 7, 0.35); wash(x, 170, 210, 50, 50, '#d6b06a', 5, 7, 0.35); wash(x, 80, 240, 40, 30, '#a7b59a', 6, 6, 0.3);
    x.strokeStyle = '#2a2624'; x.lineWidth = 2.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(40, 270); x.bezierCurveTo(110, 200, 120, 120, 215, 60); x.stroke();
    x.lineWidth = 1.2; x.beginPath(); x.arc(170, 210, 56, 0.4, 4.4); x.stroke();
    x.fillStyle = '#c9a24e'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(200 + i * 6, 110 - i * 9, 2.4, 0, 6.3); x.fill(); }
  } },
  // ---------------- Pflanzen / Botanik
  monstera: { name: 'Monstera-Blatt', group: 'botanik', draw: (x, w, h) => {
    paper(x, w, h, '#f1ede3', 6);
    x.save(); x.translate(w / 2, h * 0.86); x.rotate(-0.2);
    x.fillStyle = '#2f6a46'; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(110, -40, 120, -200, 0, -230); x.bezierCurveTo(-120, -200, -110, -40, 0, 0); x.fill();
    x.fillStyle = '#f1ede3';
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, -30 - i * 40); x.lineTo(s * 120, -20 - i * 42); x.lineTo(s * 120, -6 - i * 42); x.closePath(); x.fill(); x.beginPath(); x.ellipse(s * 45, -45 - i * 40, 6, 11, s * 0.8, 0, 6.3); x.fill(); }
    x.strokeStyle = '#4f8a5c'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 30); x.lineTo(0, -220); x.stroke();
    x.restore();
    label(x, w, h, 'Monstera deliciosa');
  } },
  eukalyptus: { name: 'Eukalyptuszweig', group: 'botanik', draw: (x, w, h) => {
    paper(x, w, h, '#f6f2ea', 7);
    x.strokeStyle = '#8a7a64'; x.lineWidth = 2; x.beginPath(); x.moveTo(130, 300); x.bezierCurveTo(120, 200, 150, 120, 125, 30); x.stroke();
    for (let i = 0; i < 12; i++) { const t = i / 12, y = 290 - t * 255, xx = 128 + Math.sin(t * 6) * 10; for (const s of [-1, 1]) wash(x, xx + s * 18, y, 15, 13, i % 3 ? '#8fa89a' : '#a9bfb3', 10 + i * 2 + s, 4, 0.35); }
    label(x, w, h, 'Eucalyptus gunnii');
  } },
  farnstudie: { name: 'Farnstudie', group: 'botanik', draw: (x, w, h) => {
    paper(x, w, h, '#efe6d2', 8);
    for (const [ox, sc, rot] of [[90, 0.85, -0.25], [160, 1, 0.15]]) {
      x.save(); x.translate(ox, 295); x.rotate(rot); x.scale(sc, sc);
      x.strokeStyle = '#4f6b3a'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-8, -130, 0, -260); x.stroke();
      for (let i = 1; i < 22; i++) { const y = -i * 12, l = 34 * Math.sin((i / 22) * Math.PI) + 6; for (const s of [-1, 1]) leafShape(x, -Math.sin(i / 7) * 4, y, l, 4, s * 1.25, i % 2 ? '#5f7f45' : '#6a8a4f'); }
      x.restore();
    }
    x.strokeStyle = '#7a6a54'; x.strokeRect(10, 10, w - 20, h - 20);
    label(x, w, h, 'Polypodium vulgare  ·  Tab. XII', '#5a4a3a', 'italic 11px Georgia, serif');
  } },
  zitronen: { name: 'Zitronenzweig', group: 'botanik', draw: (x, w, h) => {
    paper(x, w, h, '#f5f0e4', 9);
    x.strokeStyle = '#6b5a3c'; x.lineWidth = 3; x.beginPath(); x.moveTo(20, 60); x.bezierCurveTo(100, 90, 160, 130, 240, 250); x.stroke();
    for (const [cx, cy, a] of [[70, 80, 0.8], [110, 110, -0.6], [150, 150, 1.0], [190, 190, -0.5], [60, 95, 2.4], [130, 120, 2.6]]) leafShape(x, cx, cy, 52, 15, a, '#4f7a46', '#7fa86e');
    for (const [cx, cy] of [[120, 175], [175, 230], [95, 145]]) { wash(x, cx, cy, 24, 20, '#f2cc3c', cx, 5, 0.55); x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.ellipse(cx - 7, cy - 6, 6, 4, 0.6, 0, 6.3); x.fill(); }
    flower5(x, 200, 120, 10, '#ffffff', '#f0d46a');
    label(x, w, h, 'Citrus limon');
  } },
  // ---------------- Cottagecore
  blumenwiese: { name: 'Blumenwiese', group: 'cottage', land: true, draw: (x, w, h) => {
    const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#8fb3cf'); sky.addColorStop(0.5, '#e6d9bd'); sky.addColorStop(0.55, '#93ab72'); sky.addColorStop(1, '#5f7f45');
    x.fillStyle = sky; x.fillRect(0, 0, w, h);
    wash(x, 70, 50, 50, 16, '#ffffff', 2, 4, 0.5); wash(x, 240, 40, 60, 14, '#ffffff', 3, 4, 0.5);
    const r = rnd(11);
    for (let i = 0; i < 260; i++) { const y = h * 0.55 + Math.pow(r(), 0.7) * h * 0.45, cx = r() * w; x.strokeStyle = i % 2 ? '#5b7a40' : '#7d9a58'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, y + 8); x.lineTo(cx + (r() - 0.5) * 6, y - 4); x.stroke(); }
    for (let i = 0; i < 230; i++) {
      const y = h * 0.56 + Math.pow(r(), 0.8) * h * 0.44, s = 0.6 + (y - h * 0.55) / 40, cx = r() * w;
      x.strokeStyle = '#5b7a40'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(cx, y); x.lineTo(cx + (r() - 0.5) * 4, y + 10 * s); x.stroke();
      const c = ['#f7f3ea', '#e8536a', '#f2c94c', '#9d8be0', '#f4a6b8', '#ffffff'][Math.floor(r() * 6)];
      flower5(x, cx, y, 2.2 * s, c, '#f0c040');
    }
  } },
  cottage: { name: 'Cottage mit Rosengarten', group: 'cottage', land: true, draw: (x, w, h) => {
    const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#93b6d0'); sky.addColorStop(0.6, '#e9dcc2'); x.fillStyle = sky; x.fillRect(0, 0, w, h);
    wash(x, 60, 40, 46, 14, '#ffffff', 4, 4, 0.55); wash(x, 260, 30, 50, 12, '#ffffff', 6, 4, 0.5);
    x.fillStyle = '#7f9a62'; x.fillRect(0, h * 0.62, w, h * 0.38);
    // Haus (Fachwerk-Cottage)
    x.fillStyle = '#e2cfae'; x.fillRect(100, 95, 130, 85); x.strokeStyle = '#6a5038'; x.lineWidth = 3; x.strokeRect(100, 95, 130, 85); x.beginPath(); x.moveTo(100, 125); x.lineTo(230, 125); x.moveTo(140, 95); x.lineTo(140, 180); x.moveTo(190, 95); x.lineTo(190, 180); x.stroke();
    x.fillStyle = '#8a6a4a'; x.beginPath(); x.moveTo(88, 100); x.lineTo(165, 45); x.lineTo(242, 100); x.fill();
    x.fillStyle = '#b39a7a'; for (let i = 0; i < 6; i++) { x.fillRect(92 + i * 4, 100 - i * 9 + 30, 0, 0); }
    x.fillStyle = '#5a4636'; x.fillRect(155, 135, 22, 45);
    x.fillStyle = '#9cb8c8'; for (const wx of [115, 195]) { x.fillRect(wx, 118, 22, 20); x.strokeStyle = '#efe4cf'; x.lineWidth = 2; x.strokeRect(wx, 118, 22, 20); x.beginPath(); x.moveTo(wx + 11, 118); x.lineTo(wx + 11, 138); x.stroke(); }
    x.fillStyle = '#7a7a7a'; x.fillRect(200, 52, 12, 22);
    // Rosen und Büsche
    const r = rnd(13);
    for (let i = 0; i < 26; i++) wash(x, r() * w, h * 0.62 + r() * 25, 22, 16, ['#5f7f48', '#6f8f52', '#4f6b3a'][i % 3], 20 + i, 3, 0.6);
    for (let i = 0; i < 70; i++) { x.fillStyle = ['#e48ea0', '#f3c1c9', '#ffffff', '#d9536a'][i % 4]; x.beginPath(); x.arc(r() * w, h * 0.58 + r() * 40, 2.5 + r() * 2, 0, 6.3); x.fill(); }
    x.fillStyle = '#d8c7a6'; x.beginPath(); x.moveTo(160, h); x.quadraticCurveTo(168, h * 0.8, 166, 180); x.lineTo(176, 180); x.quadraticCurveTo(190, h * 0.8, 210, h); x.fill();
  } },
  pilze: { name: 'Pilze im Moos', group: 'cottage', draw: (x, w, h) => {
    paper(x, w, h, '#f1eadb', 14);
    wash(x, w / 2, 270, 120, 30, '#7f9a5a', 4, 7, 0.35);
    const shroom = (cx, by, hh, cw, cap, dots) => {
      x.fillStyle = '#f4ecdc'; x.beginPath(); x.moveTo(cx - cw * 0.16, by); x.quadraticCurveTo(cx - cw * 0.1, by - hh * 0.6, cx - cw * 0.12, by - hh); x.lineTo(cx + cw * 0.12, by - hh); x.quadraticCurveTo(cx + cw * 0.1, by - hh * 0.6, cx + cw * 0.16, by); x.fill();
      x.fillStyle = cap; x.beginPath(); x.ellipse(cx, by - hh, cw / 2, cw * 0.32, 0, Math.PI, 0); x.fill();
      x.fillStyle = darken(parseInt(cap.slice(1), 16), 0.25) ? '#' + darken(parseInt(cap.slice(1), 16), 0.25).toString(16).padStart(6, '0') : cap; x.fillRect(cx - cw / 2, by - hh - 1, cw, 3);
      if (dots) { x.fillStyle = '#fbf6ec'; const r = rnd(cx | 0); for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(cx + (r() - 0.5) * cw * 0.7, by - hh - r() * cw * 0.22, 2 + r() * 3, 0, 6.3); x.fill(); } }
    };
    shroom(95, 270, 110, 110, '#c23b2e', true); shroom(170, 272, 70, 70, '#b07a4a', false); shroom(205, 268, 45, 46, '#c23b2e', true);
    for (let i = 0; i < 12; i++) leafShape(x, 40 + i * 16, 285, 25 + (i % 3) * 8, 4, -0.4 + (i % 5) * 0.2, '#5f7f45');
    flower5(x, 50, 255, 6, '#ffffff', '#f2c94c'); flower5(x, 230, 262, 5, '#f4a6b8', '#f2c94c');
    label(x, w, h, 'Amanita muscaria');
  } },
  erdbeeren: { name: 'Walderdbeeren', group: 'cottage', draw: (x, w, h) => {
    paper(x, w, h, '#f6f0e4', 15);
    x.strokeStyle = '#5b7a40'; x.lineWidth = 1.6;
    x.beginPath(); x.moveTo(128, 300); x.bezierCurveTo(120, 220, 90, 160, 80, 110); x.moveTo(128, 300); x.bezierCurveTo(140, 220, 180, 170, 190, 120); x.moveTo(128, 300); x.lineTo(130, 90); x.stroke();
    for (const [cx, cy] of [[80, 110], [190, 120], [130, 90]]) for (let k = 0; k < 3; k++) leafShape(x, cx, cy, 40, 16, -1 + k, '#4f7a46', '#7fa86e');
    for (const [cx, cy] of [[96, 170], [168, 182], [150, 220], [110, 215]]) { x.fillStyle = '#d93a3a'; x.beginPath(); x.moveTo(cx, cy + 18); x.bezierCurveTo(cx - 14, cy + 6, cx - 10, cy - 6, cx, cy - 4); x.bezierCurveTo(cx + 10, cy - 6, cx + 14, cy + 6, cx, cy + 18); x.fill(); x.fillStyle = '#f6e27a'; for (let i = 0; i < 6; i++) x.fillRect(cx - 6 + (i % 3) * 5, cy + (i > 2 ? 8 : 2), 1.4, 1.4); }
    flower5(x, 200, 160, 9, '#ffffff', '#f2c94c'); flower5(x, 60, 150, 8, '#ffffff', '#f2c94c');
    label(x, w, h, 'Fragaria vesca');
  } },
  // ---------------- Goth
  mond: { name: 'Mondphasen', group: 'goth', draw: (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#141826'); g.addColorStop(1, '#232a3e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    stars(x, w, h, 120, 16);
    const phase = (cx, cy, r, k) => { x.fillStyle = '#efe6cf'; x.beginPath(); x.arc(cx, cy, r, 0, 6.3); x.fill(); x.fillStyle = '#1a1f30'; x.beginPath(); x.ellipse(cx + k * r, cy, r * Math.abs(1 - Math.abs(k)) + r * 0.0001, r, 0, 0, 6.3); if (Math.abs(k) > 0.01) { x.beginPath(); x.arc(cx + k * r * 1.1, cy, r, 0, 6.3); } x.fill(); };
    for (let i = 0; i < 5; i++) phase(w / 2, 40 + i * 58, 20, [-1.4, -0.8, 0, 0.8, 1.4][i] * (i === 2 ? 0 : 1));
    x.fillStyle = '#efe6cf'; x.beginPath(); x.arc(w / 2, 156, 26, 0, 6.3); x.fill();
    x.strokeStyle = 'rgba(214,180,110,0.8)'; x.lineWidth = 1.2; x.strokeRect(12, 12, w - 24, h - 24);
    for (const [sx, sy] of [[30, 30], [w - 30, 30], [30, h - 30], [w - 30, h - 30]]) { x.fillStyle = '#d6b46e'; x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? 2 : 7; x.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } x.fill(); }
  } },
  rabe: { name: 'Rabe im Mondlicht', group: 'goth', draw: (x, w, h) => {
    const g = x.createRadialGradient(170, 90, 10, 170, 90, 260); g.addColorStop(0, '#5a5f6e'); g.addColorStop(0.3, '#2c303c'); g.addColorStop(1, '#14161d'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#efe8d4'; x.beginPath(); x.arc(170, 90, 44, 0, 6.3); x.fill();
    wash(x, 150, 100, 70, 10, '#2c303c', 3, 3, 0.4);
    x.strokeStyle = '#0d0e12'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 230); x.bezierCurveTo(80, 220, 150, 240, 256, 205); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.moveTo(60, 226); x.lineTo(40, 190); x.moveTo(180, 228); x.lineTo(215, 260); x.stroke();
    x.fillStyle = '#0d0e12';
    x.beginPath(); x.moveTo(90, 222); x.bezierCurveTo(88, 190, 110, 160, 135, 158); x.bezierCurveTo(146, 150, 160, 152, 162, 160); x.lineTo(180, 164); x.lineTo(160, 168); x.bezierCurveTo(158, 185, 150, 205, 130, 215); x.lineTo(150, 250); x.lineTo(120, 222); x.closePath(); x.fill();
    x.fillStyle = '#c9a24e'; x.beginPath(); x.arc(150, 160, 2, 0, 6.3); x.fill();
    for (const [lx, ly] of [[30, 200], [210, 214], [235, 230]]) leafShape(x, lx, ly, 18, 6, 0.6, '#0d0e12');
    label(x, w, h, 'Nevermore', '#c9b98e');
  } },
  dunkleblumen: { name: 'Dunkles Blumenstillleben', group: 'goth', draw: (x, w, h) => {
    const g = x.createRadialGradient(128, 150, 20, 128, 160, 220); g.addColorStop(0, '#2e2a26'); g.addColorStop(1, '#0f0e0d'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#3a3029'; x.beginPath(); x.moveTo(95, 300); x.bezierCurveTo(85, 250, 100, 225, 128, 222); x.bezierCurveTo(156, 225, 171, 250, 161, 300); x.fill();
    x.fillStyle = '#c9a24e'; x.fillRect(100, 236, 56, 2);
    const r = rnd(17);
    for (let i = 0; i < 16; i++) leafShape(x, 128 + (r() - 0.5) * 60, 225, 50 + r() * 40, 12, (r() - 0.5) * 2.6, ['#2f4030', '#3b4f37', '#26332a'][i % 3]);
    const bloom = (cx, cy, rr, c1, c2) => { for (let k = 3; k >= 0; k--) { x.fillStyle = k % 2 ? c1 : c2; x.beginPath(); for (let j = 0; j < 7; j++) { const a = j / 7 * 6.283 + k; x.lineTo(cx + Math.cos(a) * rr * (k + 1) / 4, cy + Math.sin(a) * rr * (k + 1) / 4); } x.fill(); } };
    bloom(100, 140, 34, '#5a1424', '#7a2232'); bloom(160, 120, 30, '#4a1020', '#6e1c2c'); bloom(130, 185, 28, '#d9c9b0', '#efe3cf');
    bloom(75, 195, 20, '#3a1a3a', '#56284e'); bloom(185, 175, 22, '#7a2232', '#9a3a46');
    for (let i = 0; i < 10; i++) { x.fillStyle = '#56284e'; x.beginPath(); x.arc(185 + (r() - 0.5) * 30, 70 + i * 9, 3.5, 0, 6.3); x.fill(); }
    x.fillStyle = 'rgba(201,162,78,0.85)'; x.beginPath(); x.ellipse(60, 280, 8, 5, 0.4, 0, 6.3); x.fill();
  } },
  vanitas: { name: 'Vanitas-Stillleben', group: 'goth', land: true, draw: (x, w, h) => {
    const g = x.createRadialGradient(160, 110, 10, 160, 120, 230); g.addColorStop(0, '#3a332b'); g.addColorStop(1, '#100e0c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2a211b'; x.fillRect(0, 180, w, 60);
    // Bücher
    x.fillStyle = '#5b2a2a'; x.fillRect(40, 160, 110, 22); x.fillStyle = '#2f4a3a'; x.fillRect(50, 140, 95, 20); x.fillStyle = '#d8ccb2'; x.fillRect(52, 158, 92, 3);
    // Totenkopf (dezent, im Halbdunkel)
    x.fillStyle = '#d9cdb4'; x.beginPath(); x.ellipse(100, 112, 26, 24, 0, 0, 6.3); x.fill(); x.fillRect(86, 120, 28, 18);
    x.fillStyle = '#2a211b'; x.beginPath(); x.ellipse(91, 112, 6, 7, 0, 0, 6.3); x.ellipse(109, 112, 6, 7, 0, 0, 6.3); x.fill(); x.beginPath(); x.moveTo(100, 120); x.lineTo(96, 128); x.lineTo(104, 128); x.fill();
    for (let i = 0; i < 4; i++) x.fillRect(90 + i * 6, 132, 3, 5);
    wash(x, 70, 110, 30, 40, '#100e0c', 5, 3, 0.45);
    // Kerze
    x.fillStyle = '#efe6cf'; x.fillRect(205, 95, 14, 70); x.fillStyle = '#c9a24e'; x.fillRect(197, 162, 30, 6);
    const fl = x.createRadialGradient(212, 84, 1, 212, 84, 40); fl.addColorStop(0, 'rgba(255,220,140,0.9)'); fl.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = fl; x.beginPath(); x.arc(212, 84, 40, 0, 6.3); x.fill();
    x.fillStyle = '#fff2c0'; x.beginPath(); x.ellipse(212, 86, 3, 8, 0, 0, 6.3); x.fill();
    // Rosen
    for (const [cx, cy, c] of [[160, 172, '#7a2232'], [178, 176, '#5a1424'], [150, 182, '#9a3a46']]) { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, 9, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.4)'; x.beginPath(); x.arc(cx, cy, 5, 0.5, 4); x.stroke(); }
    leafShape(x, 190, 182, 18, 6, 1.3, '#2f4030'); leafShape(x, 140, 186, 16, 5, -1.4, '#2f4030');
    // Sanduhr
    x.strokeStyle = '#c9a24e'; x.lineWidth = 2; x.strokeRect(255, 120, 26, 60);
    x.fillStyle = 'rgba(220,200,160,0.5)'; x.beginPath(); x.moveTo(258, 123); x.lineTo(278, 123); x.lineTo(268, 150); x.lineTo(278, 177); x.lineTo(258, 177); x.lineTo(268, 150); x.fill();
  } },
  motte: { name: 'Nachtfalter', group: 'goth', draw: (x, w, h) => {
    paper(x, w, h, '#1c1a1e', 18, 0.08);
    x.save(); x.translate(w / 2, 150);
    for (const s of [-1, 1]) {
      x.save(); x.scale(s, 1);
      x.fillStyle = '#6a5a4a'; x.beginPath(); x.moveTo(4, -10); x.bezierCurveTo(60, -80, 115, -50, 100, -10); x.bezierCurveTo(90, 15, 40, 10, 4, 4); x.fill();
      x.fillStyle = '#8a7660'; x.beginPath(); x.moveTo(4, 6); x.bezierCurveTo(50, 20, 80, 50, 60, 75); x.bezierCurveTo(40, 85, 15, 50, 4, 20); x.fill();
      x.fillStyle = '#c9a24e'; x.beginPath(); x.arc(60, -30, 9, 0, 6.3); x.fill(); x.fillStyle = '#1c1a1e'; x.beginPath(); x.arc(60, -30, 4, 0, 6.3); x.fill();
      x.strokeStyle = 'rgba(30,20,10,0.6)'; x.lineWidth = 1; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(8, -4); x.quadraticCurveTo(50, -40 + i * 8, 95 - i * 6, -30 + i * 10); x.stroke(); }
      x.strokeStyle = '#6a5a4a'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(2, -30); x.quadraticCurveTo(15, -60, 30, -66); x.stroke();
      x.restore();
    }
    x.fillStyle = '#4a3c30'; x.beginPath(); x.ellipse(0, 10, 7, 40, 0, 0, 6.3); x.fill();
    x.fillStyle = '#d9c9a8'; x.beginPath(); x.ellipse(0, -14, 5, 6, 0, 0, 6.3); x.fill();
    x.restore();
    stars(x, w, h, 40, 19, 'rgba(201,162,78,0.8)');
    x.strokeStyle = 'rgba(201,162,78,0.7)'; x.lineWidth = 1; x.beginPath(); x.arc(w / 2, 150, 118, 0, 6.3); x.stroke();
    label(x, w, h, 'Acherontia atropos', '#c9b98e');
  } },
};
export const MOTIF_IDS = Object.keys(MOTIFS);

// Bildmaterial (einmal pro Motiv)
const artMat = (id) => cached('motif-' + id, () => {
  const m = MOTIFS[id];
  const t = tex('motif-' + id, () => canvas2d(m.land ? 320 : 256, m.land ? 240 : 320, (x, w, h) => m.draw(x, w, h)));
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
});
const frameMatOf = (v) => (v.metal ? mat.metal(v) : mat.wood(v));
const mount = () => mat.matte(0xf6f1e8);

// Rahmen: 'ornate' (profiliert, Eckornamente), 'slim' (schmal mit breitem Passepartout), 'oval' (ovaler Prunkrahmen)
function framedPicture(g, v, motif, style, W, Hh, x = 0, y = 0) {
  const fm = frameMatOf(v), p = new THREE.Group(); p.position.set(x, y, 0); g.add(p);
  if (style === 'oval') {
    const sx = W / 2, sy = Hh / 2;
    const r1 = tor(p, 1, 0.07, fm, 0, 0, 0.025, 10, 48); r1.scale.set(sx, sy, 0.6);
    const r2 = tor(p, 0.9, 0.025, fm, 0, 0, 0.04, 8, 48); r2.scale.set(sx, sy, 0.6);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; sph(p, 0.03, fm, Math.cos(a) * sx * 1.04, Math.sin(a) * sy * 1.04, 0.035, 10).scale.set(1.3, 1.3, 0.6); }
    sph(p, 0.045, fm, 0, sy * 1.08, 0.03, 12).scale.set(1.6, 1, 0.5);
    const pic = mesh(G('ovalpic', () => new THREE.CircleGeometry(0.9, 48)), artMat(motif), 0, 0, 0.022, p); pic.scale.set(sx, sy, 1);
    return { w: W + 0.12, h: Hh + 0.2 };
  }
  const F = style === 'slim' ? 0.025 : 0.06, M = style === 'slim' ? Math.min(W, Hh) * 0.13 : 0.02;
  for (const [bw, bh, bx, by] of [[W, F, 0, Hh / 2 - F / 2], [W, F, 0, -Hh / 2 + F / 2], [F, Hh, -W / 2 + F / 2, 0], [F, Hh, W / 2 - F / 2, 0]]) rbox(p, bw, bh, style === 'slim' ? 0.03 : 0.05, style === 'slim' ? 0.004 : 0.015, fm, bx, by, style === 'slim' ? 0.015 : 0.025);
  if (style === 'ornate') {
    for (const [bw, bh, bx, by] of [[W - 2 * F, 0.012, 0, Hh / 2 - F], [W - 2 * F, 0.012, 0, -Hh / 2 + F], [0.012, Hh - 2 * F, -W / 2 + F, 0], [0.012, Hh - 2 * F, W / 2 - F, 0]]) box(p, bw, bh, 0.035, fm, bx, by, 0.022);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { sph(p, 0.03, fm, sx * (W / 2 - F / 2), sy * (Hh / 2 - F / 2), 0.05, 10).scale.set(1, 1, 0.5); }
    sph(p, 0.035, fm, 0, Hh / 2, 0.045, 10).scale.set(1.8, 0.8, 0.5);
  }
  box(p, W - 2 * F + 0.01, Hh - 2 * F + 0.01, 0.008, mount(), 0, 0, 0.008);
  mesh(G(`artplane${(W - 2 * F - 2 * M).toFixed(3)}|${(Hh - 2 * F - 2 * M).toFixed(3)}`, () => new THREE.PlaneGeometry(W - 2 * F - 2 * M, Hh - 2 * F - 2 * M)), artMat(motif), 0, 0, 0.013, p);
  return { w: W, h: Hh };
}
DK.picture = (motif, style = 'ornate', size = 1) => (v) => {
  const g = new THREE.Group(), land = MOTIFS[motif].land;
  const W = (land ? 0.78 : 0.56) * size, Hh = (land ? 0.6 : 0.7) * size;
  const s = framedPicture(g, v, motif, style, W, Hh);
  return finish(g, { w: s.w, d: 0.06, h: s.h, top: null, wallY: 1.55 });
};
// Bildergalerie: fünf kleine Rahmen in einer Gruppe
DK.gallery = (motifs) => (v) => {
  const g = new THREE.Group();
  const spots = [[-0.42, 0.12, 0.34, 0.44, 'slim'], [0.0, 0.2, 0.4, 0.3, 'ornate'], [0.38, 0.08, 0.3, 0.38, 'slim'], [-0.05, -0.2, 0.3, 0.3, 'oval'], [0.34, -0.3, 0.26, 0.2, 'slim']];
  spots.forEach(([x, y, w, h, st], i) => framedPicture(g, v, motifs[i % motifs.length], st, w, h, x, y));
  return finish(g, { w: 1.2, d: 0.06, h: 0.9, top: null, wallY: 1.55 });
};

// ================================================================ PFLANZEN (Bausteine)
const leafMat = (hex) => cached('leaf-' + hex, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.4 }));
const soil = () => mat.matte(0x3b2a1e);
const leafG = (kind) => G('leaf-' + kind, () => {
  const s = new THREE.Shape();
  if (kind === 'oval') { s.moveTo(0, 0); s.bezierCurveTo(0.05, 0.02, 0.05, 0.1, 0, 0.13); s.bezierCurveTo(-0.05, 0.1, -0.05, 0.02, 0, 0); }
  else if (kind === 'fiddle') { s.moveTo(0, 0); s.bezierCurveTo(0.06, 0.01, 0.04, 0.08, 0.07, 0.14); s.bezierCurveTo(0.08, 0.2, -0.08, 0.2, -0.07, 0.14); s.bezierCurveTo(-0.04, 0.08, -0.06, 0.01, 0, 0); }
  else if (kind === 'heart') { s.moveTo(0, 0); s.bezierCurveTo(0.05, 0.01, 0.045, 0.06, 0, 0.08); s.bezierCurveTo(-0.045, 0.06, -0.05, 0.01, 0, 0); }
  else if (kind === 'narrow') { s.moveTo(0, 0); s.quadraticCurveTo(0.012, 0.04, 0, 0.09); s.quadraticCurveTo(-0.012, 0.04, 0, 0); }
  else { s.moveTo(0, 0); s.bezierCurveTo(0.03, 0.05, 0.03, 0.2, 0, 0.3); s.bezierCurveTo(-0.03, 0.2, -0.03, 0.05, 0, 0); }   // Wedel-Fieder
  return new THREE.ShapeGeometry(s, 6);
});
// Blatt am Punkt p, zeigt in Richtung (Azimut a, Neigung tilt von der Senkrechten)
function leaf(g, kind, m, x, y, z, a, tilt, s = 1) {
  const l = mesh(leafG(kind), m, x, y, z, g);
  l.rotation.set(-tilt, Math.atan2(-Math.cos(a), -Math.sin(a)), 0, 'YXZ');
  l.scale.setScalar(s); l.castShadow = false;
  return l;
}
function pot(g, m, r, hh, y = 0, x = 0, z = 0, style = 'classic') {
  const key = `${r}|${hh}|${style}`;
  const prof = style === 'rim' ? [[0, 0], [r * 0.72, 0], [r * 0.8, hh * 0.7], [r * 0.82, hh * 0.72], [r, hh * 0.78], [r, hh], [r * 0.9, hh], [r * 0.88, hh * 0.85], [0, hh * 0.85]]
    : style === 'belly' ? [[0, 0], [r * 0.6, 0], [r * 0.95, hh * 0.35], [r, hh * 0.6], [r * 0.85, hh * 0.95], [r * 0.88, hh], [r * 0.8, hh], [0, hh * 0.9]]
      : [[0, 0], [r * 0.75, 0], [r * 0.95, hh * 0.9], [r, hh], [r * 0.92, hh], [0, hh * 0.92]];
  mesh(latheG('pot' + key, prof, 24), m, x, y, z, g);
  mesh(G('soildisc' + r, () => new THREE.CircleGeometry(r * 0.86, 20).rotateX(-Math.PI / 2)), soil(), x, y + hh * 0.86, z, g);
  return y + hh * 0.86;
}
// Busch aus Blättern um einen Stiel (Farn, Efeutute …)
function fern(g, x, y, z, s = 1, hex = 0x4f7f3a, n = 14, seed = 3) {
  const r = mulberry(seed), m = leafMat(hex), st = mat.matte(darken(hex, 0.2));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r() * 0.4, tilt = 0.6 + r() * 0.6, len = (0.28 + r() * 0.14) * s;
    const frond = new THREE.Group(); frond.position.set(x, y, z); frond.rotation.set(0, -a, 0); g.add(frond);
    const arc = new THREE.Group(); arc.rotation.z = -tilt; frond.add(arc);
    const k = 7;
    for (let j = 0; j < k; j++) {
      const t = j / k, py = t * len, w = Math.sin((1 - t) * Math.PI * 0.85 + 0.2) * 0.07 * s;
      for (const sd of [-1, 1]) { const l = mesh(leafG('narrow'), m, 0, py, 0, arc); l.rotation.set(sd * (1.3 - t * 0.4), 0, 0); l.scale.set(1.8, w / 0.09 * 1.4 + 0.3, 1); l.castShadow = false; }
    }
    cyl(arc, 0.003 * s, 0.004 * s, len, st, 0, len / 2, 0, 4);
  }
}
// Hängepflanze: Ranken mit herzförmigen Blättern
function trailing(g, x, y, z, s = 1, hex = 0x4f8a3a, n = 7, len = 0.6, seed = 5) {
  const r = mulberry(seed), m = leafMat(hex), m2 = leafMat(lighten(hex, 0.25));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r(), out = 0.06 + r() * 0.04;
    let px = x + Math.cos(a) * out, pz = z + Math.sin(a) * out, py = y;
    const L = len * (0.5 + r() * 0.6) * s;
    for (let t = 0; t < L; t += 0.05) {
      py = y - t; px += Math.cos(a) * 0.004; pz += Math.sin(a) * 0.004;
      const l = mesh(leafG('heart'), (t * 20) % 2 < 1 ? m : m2, px, py, pz, g);
      l.rotation.set(0.4 + r() * 0.6, a + (r() - 0.5) * 1.5 + Math.PI / 2, (r() - 0.5) * 0.8); l.scale.setScalar(0.7 + r() * 0.5); l.castShadow = false;
    }
  }
  for (let i = 0; i < 8; i++) { const a = i * 0.8; const l = mesh(leafG('heart'), m, x + Math.cos(a) * 0.05, y + 0.02, z + Math.sin(a) * 0.05, g); l.rotation.set(-1.1, a, 0); l.castShadow = false; }
}
// Sukkulente/Kaktus
function succulent(g, x, y, z, s = 1, hex = 0x8fb39a) {
  const m = leafMat(hex);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) {
    const a = i / 7 * 6.283 + k * 0.45, l = mesh(leafG('oval'), m, x, y + k * 0.01 * s, z, g);
    l.rotation.set(-(0.5 + k * 0.45), a, 0, 'YXZ'); l.scale.setScalar((0.5 - k * 0.12) * s);
  }
}
function cactus(g, x, y, z, s = 1) {
  const m = mat.matte(0x5f8a5a);
  cyl(g, 0.035 * s, 0.04 * s, 0.18 * s, m, x, y + 0.09 * s, z, 10); sph(g, 0.035 * s, m, x, y + 0.18 * s, z, 10);
  const arm = cyl(g, 0.02 * s, 0.02 * s, 0.07 * s, m, x + 0.045 * s, y + 0.12 * s, z, 8); sph(g, 0.02 * s, m, x + 0.045 * s, y + 0.155 * s, z, 8);
  const c = cyl(g, 0.012 * s, 0.012 * s, 0.03 * s, m, x + 0.03 * s, y + 0.09 * s, z, 6); c.rotation.z = Math.PI / 2;
  sph(g, 0.012 * s, mat.matte(0xf3a6c0), x, y + 0.22 * s, z, 8);
}
// Topf mit Pflanze nach Art
function plantIn(g, kind, cer, x, y, z, s = 1, seed = 1) {
  if (kind === 'farn') { const t = pot(g, cer, 0.09 * s, 0.12 * s, y, x, z, 'rim'); fern(g, x, t, z, 0.75 * s, 0x4f7f3a, 12, seed); }
  else if (kind === 'efeu') { const t = pot(g, cer, 0.07 * s, 0.1 * s, y, x, z); trailing(g, x, t, z, 0.8 * s, 0x4f8a3a, 6, 0.4, seed); }
  else if (kind === 'sukkulente') { const t = pot(g, cer, 0.06 * s, 0.07 * s, y, x, z, 'belly'); succulent(g, x, t, z, s); }
  else if (kind === 'kaktus') { const t = pot(g, cer, 0.055 * s, 0.07 * s, y, x, z); cactus(g, x, t, z, 0.6 * s); }
  else if (kind === 'orchidee') { const t = pot(g, cer, 0.06 * s, 0.1 * s, y, x, z); orchid(g, x, t, z, s); }
  else { const t = pot(g, cer, 0.08 * s, 0.1 * s, y, x, z, 'belly'); bushy(g, x, t, z, s, seed); }
}
function bushy(g, x, y, z, s = 1, seed = 2, hex = 0x3f7a3c) {
  const r = mulberry(seed), m = leafMat(hex), m2 = leafMat(lighten(hex, 0.2));
  for (let i = 0; i < 22; i++) { const a = r() * 6.283, tilt = 0.3 + r() * 0.9, rr = r() * 0.05 * s; leaf(g, 'oval', i % 2 ? m : m2, x + Math.cos(a) * rr, y + r() * 0.08 * s, z + Math.sin(a) * rr, a, tilt, (0.8 + r() * 0.5) * s); }
}
function orchid(g, x, y, z, s = 1) {
  const st = mat.matte(0x5f7a3a), pet = mat.shiny(0xf6eef4), lip = mat.shiny(0xd96fa0);
  for (let i = 0; i < 3; i++) leaf(g, 'oval', leafMat(0x3f6a3a), x, y + 0.005, z, i * 2.1, 1.25, 1.3 * s);
  const stem = cyl(g, 0.003, 0.003, 0.32 * s, st, x, y + 0.16 * s, z, 4); stem.rotation.z = 0.08;
  for (let i = 0; i < 5; i++) { const px = x + 0.02 * s + i * 0.022 * s, py = y + (0.3 - i * 0.025) * s; sph(g, 0.022 * s, pet, px, py, z + 0.01, 8).scale.set(1, 1, 0.3); sph(g, 0.008 * s, lip, px, py - 0.003, z + 0.018, 6); }
}

// ================================================================ PFLANZEN (Produkte)
DK.fiddleFig = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), st = mat.matte(0x6b5a3c), m = leafMat(0x2f5f34), m2 = leafMat(0x3f7440);
  const t = pot(g, c, 0.2, 0.34, 0, 0, 0, 'classic');
  cyl(g, 0.018, 0.025, 1.1, st, 0, t + 0.55, 0, 8);
  const r = mulberry(21);
  for (let i = 0; i < 34; i++) { const y = t + 0.45 + r() * 0.75, a = r() * 6.283, rr = 0.03 + r() * 0.12; leaf(g, 'fiddle', i % 2 ? m : m2, Math.cos(a) * rr, y, Math.sin(a) * rr, a, 0.3 + r() * 0.8, 1.1 + r() * 0.6); }
  return finish(g, { w: 0.62, d: 0.62, h: t + 1.32, top: null });
};
DK.oliveTree = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), bark = mat.matte(0x7a6a58), m = leafMat(0x7d8f6a), m2 = leafMat(0x9aa88a);
  const t = pot(g, c, 0.17, 0.3, 0, 0, 0, 'rim');
  const trunk = cyl(g, 0.02, 0.03, 0.75, bark, 0, t + 0.37, 0, 8); trunk.rotation.z = 0.06;
  const r = mulberry(23);
  for (const [cx, cy, cz, rr] of [[0.05, t + 0.95, 0, 0.22], [-0.1, t + 0.85, 0.06, 0.16], [0.12, t + 0.8, -0.08, 0.15], [-0.02, t + 1.1, -0.05, 0.16]]) {
    for (let i = 0; i < 40; i++) { const a = r() * 6.283, p = r() * Math.PI, d = rr * Math.cbrt(r()); leaf(g, 'narrow', i % 2 ? m : m2, cx + Math.cos(a) * Math.sin(p) * d, cy + Math.cos(p) * d * 0.8, cz + Math.sin(a) * Math.sin(p) * d, a, 0.5 + r(), 1.3); }
  }
  return finish(g, { w: 0.6, d: 0.6, h: t + 1.3, top: null });
};
DK.fernStand = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), c = mat.ceramic({ id: 'weiss', hex: 0xf4f2ee });
  for (let k = 0; k < 3; k++) { const a = k * 2.094; const l = taperLeg(g, 0.62, 0.02, 0.014, w, Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.12); }
  cyl(g, 0.17, 0.17, 0.025, w, 0, 0.62, 0, 24);
  const t = pot(g, c, 0.15, 0.2, 0.632, 0, 0, 'rim');
  fern(g, 0, t, 0, 1.25, 0x4f7f3a, 18, 7);
  return finish(g, { w: 0.9, d: 0.9, h: 1.2, top: null });
};
DK.pothos = (v) => { const g = new THREE.Group(), c = mat.ceramic(v); const t = pot(g, c, 0.09, 0.13, 0, 0, 0, 'belly'); trailing(g, 0, t, 0, 1, 0x4f8a3a, 8, 0.55, 9); return finish(g, { w: 0.34, d: 0.34, h: 0.18, top: null }); };
DK.succulentSet = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v);
  rbox(g, 0.36, 0.015, 0.14, 0.006, mat.wood({ id: 'eiche', tone: [196, 154, 108] }), 0, 0.0075, 0);
  plantIn(g, 'sukkulente', c, -0.11, 0.015, 0, 1, 1); plantIn(g, 'kaktus', c, 0.0, 0.015, 0, 1, 2); plantIn(g, 'sukkulente', c, 0.11, 0.015, 0, 0.85, 3);
  return finish(g, { w: 0.36, d: 0.14, h: 0.3, top: null });
};
DK.orchidPot = (v) => { const g = new THREE.Group(); plantIn(g, 'orchidee', mat.ceramic(v), 0, 0, 0, 1.2); return finish(g, { w: 0.22, d: 0.22, h: 0.5, top: null }); };
// Blumenampel aus Makramee (place 'ceiling': Ursprung = Deckenhaken, hängt nach unten)
DK.hangingPlanter = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), cord = mat.matte(0xece4d2);
  tor(g, 0.025, 0.005, mat.metal(GOLD), 0, -0.03, 0, 5, 12);
  const y0 = -0.65;
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, d = new THREE.Vector3(Math.cos(a) * 0.13, y0 + 0.05 + 0.05, Math.sin(a) * 0.13), len = d.length(); const s = cyl(g, 0.003, 0.003, len, cord, d.x / 2, -0.05 + (y0 + 0.1) / 2, d.z / 2, 4); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); }
  sph(g, 0.018, cord, 0, -0.06, 0, 8);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; sph(g, 0.01, cord, Math.cos(a) * 0.1, y0 + 0.02, Math.sin(a) * 0.1, 6); }
  const t = pot(g, c, 0.12, 0.15, y0 - 0.06, 0, 0, 'belly');
  trailing(g, 0, t, 0, 1, 0x4f8a3a, 8, 0.5, 13);
  for (let i = 0; i < 9; i++) cyl(g, 0.002, 0.002, 0.18, cord, (i - 4) * 0.006, y0 - 0.17, 0, 3);
  return finish(g, { w: 0.4, d: 0.4, h: 1.2, top: null });
};

// ================================================================ PFLANZENREGALE & VITRINEN
// Blumentreppe aus Holz (drei Stufen mit Töpfen)
DK.plantStairs = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), c1 = mat.ceramic({ id: 'terrakotta', hex: 0xb8643f }), c2 = mat.ceramic({ id: 'weiss', hex: 0xf4f2ee }), c3 = mat.ceramic({ id: 'salbei', hex: 0xa6b89e });
  const W = 0.8;
  for (const s of [-1, 1]) { const l = box(g, 0.035, 1.05, 0.035, w, s * (W / 2 - 0.02), 0.52, -0.18); const f = box(g, 0.035, 1.1, 0.035, w, s * (W / 2 - 0.02), 0.52, 0.06); f.rotation.x = 0.42; }
  const steps = [[0.3, 0.2], [0.6, 0.05], [0.9, -0.1]];
  for (const [y, z] of steps) box(g, W, 0.025, 0.2, w, 0, y, z);
  plantIn(g, 'farn', c2, -0.2, 0.3125, 0.2, 1.1, 1); plantIn(g, 'busch', c1, 0.18, 0.3125, 0.2, 1, 2);
  plantIn(g, 'efeu', c3, -0.15, 0.6125, 0.05, 1, 3); plantIn(g, 'sukkulente', c1, 0.08, 0.6125, 0.05, 1, 4); plantIn(g, 'kaktus', c2, 0.25, 0.6125, 0.05, 1, 5);
  plantIn(g, 'efeu', c2, 0.05, 0.9125, -0.1, 1.1, 6); plantIn(g, 'orchidee', c3, -0.22, 0.9125, -0.1, 0.9, 7);
  return finish(g, { w: W, d: 0.6, h: 1.25, top: null });
};
// Metall-Pflanzenregal mit Bogen (Gewächshaus-Optik)
DK.plantShelfArch = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), c = mat.ceramic({ id: 'terrakotta', hex: 0xb8643f }), c2 = mat.ceramic({ id: 'weiss', hex: 0xf4f2ee });
  const W = 0.7, D = 0.32, Ht = 1.4;
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) cyl(g, 0.01, 0.01, Ht - W / 2, m, sx * W / 2, (Ht - W / 2) / 2, sz * D / 2, 6);
    tor(g, W / 2, 0.01, m, 0, Ht - W / 2, sz * D / 2, 6, 24, Math.PI);
    for (let i = 1; i < 5; i++) { const r = tor(g, W / 2 * i / 5, 0.005, m, 0, Ht - W / 2, sz * D / 2, 4, 16, Math.PI); }
  }
  for (const y of [0.15, 0.55, 0.95]) {
    for (let i = 0; i < 7; i++) { const r = cyl(g, 0.005, 0.005, W, m, 0, y, -D / 2 + (i + 0.5) * D / 7, 4); r.rotation.z = Math.PI / 2; }
    for (const s of [-1, 1]) { const r = cyl(g, 0.008, 0.008, W, m, 0, y, s * D / 2, 6); r.rotation.z = Math.PI / 2; }
  }
  plantIn(g, 'busch', c, -0.18, 0.155, 0, 1.2, 1); plantIn(g, 'farn', c2, 0.18, 0.155, 0, 1.1, 2);
  plantIn(g, 'efeu', c2, -0.2, 0.555, 0, 1.1, 3); plantIn(g, 'kaktus', c, 0.05, 0.555, 0.0, 1.2, 4); plantIn(g, 'sukkulente', c2, 0.22, 0.555, 0, 1, 5);
  plantIn(g, 'efeu', c, 0.15, 0.955, 0, 1.2, 6); plantIn(g, 'orchidee', c2, -0.15, 0.955, 0, 1, 7);
  return finish(g, { w: W + 0.02, d: D + 0.02, h: Ht, top: null });
};
// Pflanzenständer Mid-Century mit Hängepflanze
DK.plantStand = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), c = mat.ceramic({ id: 'weiss', hex: 0xf4f2ee });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; taperLeg(g, 0.6, 0.018, 0.012, w, Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.1); }
  tor(g, 0.15, 0.012, w, 0, 0.62, 0, 6, 24).rotation.x = Math.PI / 2;
  const t = pot(g, c, 0.15, 0.2, 0.55, 0, 0, 'belly');
  trailing(g, 0, t, 0, 1.2, 0x4f8a3a, 9, 0.7, 17);
  return finish(g, { w: 0.5, d: 0.5, h: 0.95, top: null });
};
// Glasvitrine mit Kuriositäten (Bücher, Muscheln, Porzellan, Kristalle)
DK.glassCabinet = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), gl = mat.glass(0xeaf2f0, 0.16);
  const W = 0.8, D = 0.4, Ht = 1.8;
  legs4(g, W, D, 0.02, (x, z) => cyl(g, 0.015, 0.012, 0.15, m, x, 0.075, z, 8));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.022, Ht - 0.15, 0.022, m, sx * (W / 2 - 0.011), 0.15 + (Ht - 0.15) / 2, sz * (D / 2 - 0.011));
  for (const y of [0.15, Ht]) { box(g, W, 0.025, D, m, 0, y, 0); }
  rbox(g, W + 0.04, 0.03, D + 0.04, 0.01, m, 0, Ht + 0.02, 0);
  for (const [bw, bh, bd, x, z] of [[W - 0.02, Ht - 0.17, 0.006, 0, D / 2 - 0.01], [W - 0.02, Ht - 0.17, 0.006, 0, -D / 2 + 0.01], [0.006, Ht - 0.17, D - 0.02, W / 2 - 0.01, 0], [0.006, Ht - 0.17, D - 0.02, -W / 2 + 0.01, 0]]) box(g, bw, bh, bd, gl, x, 0.16 + (Ht - 0.17) / 2, z);
  const ys = [0.45, 0.85, 1.25];
  for (const y of ys) box(g, W - 0.04, 0.008, D - 0.04, gl, 0, y, 0);
  box(g, 0.012, Ht - 0.17, 0.02, m, 0, 0.16 + (Ht - 0.17) / 2, D / 2 - 0.005);
  knob(g, mat.metal(GOLD), 0.03, 1.0, D / 2 + 0.01, 0.01);
  // Inhalt
  const r = mulberry(9);
  let x = -0.33; while (x < 0.05) { const bw = 0.03 + r() * 0.02, bh = 0.2 + r() * 0.06; box(g, bw, bh, 0.18, mat.matte(BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)]), x + bw / 2, 0.165 + bh / 2, 0); x += bw + 0.003; }
  sph(g, 0.08, mat.ceramic({ id: 'weiss', hex: 0xf4f2ee }), 0.22, 0.24, 0, 16).scale.set(1, 0.9, 1);
  const shell = mat.shiny(0xf3dccf);
  for (let i = 0; i < 3; i++) { const s = sph(g, 0.04, shell, -0.25 + i * 0.12, 0.475, 0.02, 10); s.scale.set(1, 0.5, 0.8); }
  mesh(latheG('cabvase', [[0, 0], [0.04, 0], [0.06, 0.08], [0.03, 0.16], [0.04, 0.2], [0, 0.2]], 18), mat.ceramic({ id: 'kobalt', hex: 0x2b4a8c }), 0.22, 0.455, 0, g);
  const crys = crystalMat();
  for (let i = 0; i < 5; i++) { const c = mesh(G('cabcrystal', () => new THREE.OctahedronGeometry(0.03)), mat.shiny(0x9a7bc4), -0.2 + i * 0.03, 0.88, 0.02 + (i % 2) * 0.03, g); c.scale.set(0.6, 1.4 + r(), 0.6); c.rotation.z = (r() - 0.5) * 0.6; }
  mesh(latheG('cabcloche', [[0, 0], [0.07, 0], [0.07, 0.14], [0.04, 0.2], [0, 0.21]], 20), mat.glass(0xf0f6f6, 0.25), 0.15, 0.865, 0, g);
  sph(g, 0.03, mat.matte(0x6f8f52), 0.15, 0.88, 0, 10);
  for (let i = 0; i < 4; i++) { const p = cyl(g, 0.05, 0.05, 0.01, mat.ceramic({ id: 'rosa', hex: 0xf2c4cc }), 0.0, 1.27 + i * 0.012, 0, 20); }
  box(g, 0.12, 0.16, 0.02, mat.matte(0xd9c7a6), -0.22, 1.34, -0.12).rotation.x = -0.15;
  return finish(g, { w: W + 0.04, d: D + 0.04, h: Ht + 0.035, top: Ht + 0.035 });
};
// Gewächshausvitrine (Holz/Metall, Satteldach) mit Pflanzen – klein und groß
function greenhouse(v, W, D, Ht, roof, lots) {
  const g = new THREE.Group(), m = v.tone || v.paint ? mat.wood(v) : mat.metal(v), gl = mat.glass(0xeaf4f0, 0.14);
  const c1 = mat.ceramic({ id: 'terrakotta', hex: 0xb8643f }), c2 = mat.ceramic({ id: 'weiss', hex: 0xf4f2ee }), c3 = mat.ceramic({ id: 'salbei', hex: 0xa6b89e });
  const F = 0.03;
  legs4(g, W, D, F / 2, (x, z) => box(g, F, 0.2, F, m, x, 0.1, z));
  box(g, W, 0.03, D, m, 0, 0.215, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, F, Ht - 0.2, F, m, sx * (W / 2 - F / 2), 0.2 + (Ht - 0.2) / 2, sz * (D / 2 - F / 2));
  for (const sz of [-1, 1]) box(g, W, F, F, m, 0, Ht, sz * (D / 2 - F / 2));
  for (const sx of [-1, 1]) box(g, F, F, D, m, sx * (W / 2 - F / 2), Ht, 0);
  // Satteldach
  const rise = roof, half = D / 2, rl = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  box(g, W + 0.02, F, F, m, 0, Ht + rise, 0);
  for (const sz of [-1, 1]) {
    const pane = box(g, W - 0.02, 0.006, rl, gl, 0, Ht + rise / 2, sz * half / 2); pane.rotation.x = sz * ang;
    for (const sx of [-1, 0, 1]) { const raf = box(g, F * 0.8, F * 0.8, rl, m, sx * (W / 2 - F / 2), Ht + rise / 2, sz * half / 2); raf.rotation.x = sz * ang; }
  }
  for (const sx of [-1, 1]) {
    const tri = new THREE.Shape(); tri.moveTo(-half, 0); tri.lineTo(half, 0); tri.lineTo(0, rise); tri.lineTo(-half, 0);
    const t = mesh(G(`gable${D}|${rise}`, () => new THREE.ShapeGeometry(tri)), gl, sx * (W / 2 - 0.004), Ht, 0, g); t.rotation.y = sx * Math.PI / 2;
  }
  // Glaswände mit Sprossen
  const gh = Ht - 0.23;
  for (const sz of [-1, 1]) { box(g, W - 2 * F, gh, 0.005, gl, 0, 0.23 + gh / 2, sz * (D / 2 - F / 2)); const nx = Math.round(W / 0.35); for (let i = 1; i < nx; i++) box(g, 0.014, gh, 0.016, m, -W / 2 + i * W / nx, 0.23 + gh / 2, sz * (D / 2 - F / 2)); box(g, W, 0.014, 0.016, m, 0, 0.23 + gh * 0.5, sz * (D / 2 - F / 2)); }
  for (const sx of [-1, 1]) box(g, 0.005, gh, D - 2 * F, gl, sx * (W / 2 - F / 2), 0.23 + gh / 2, 0);
  knob(g, mat.metal(GOLD), W / 2 - 0.08, 0.23 + gh / 2, D / 2 + 0.01, 0.012);
  // Böden mit Pflanzen
  const levels = lots ? [0.23, 0.23 + gh * 0.38, 0.23 + gh * 0.7] : [0.23, 0.23 + gh * 0.5];
  const kinds = ['farn', 'efeu', 'busch', 'orchidee', 'sukkulente', 'kaktus'], pots = [c1, c2, c3];
  let n = 0;
  levels.forEach((y, li) => {
    if (li) box(g, W - 2 * F, 0.01, D - 2 * F, gl, 0, y, 0);
    const per = Math.max(2, Math.round(W / 0.24));
    for (let i = 0; i < per; i++) { plantIn(g, kinds[(n + li) % kinds.length], pots[n % 3], -W / 2 + (i + 0.5) * W / per, y + 0.005, (i % 2 ? 0.04 : -0.04), lots ? 1.15 : 1, 30 + n); n++; }
  });
  if (lots) {
    // Monstera unten groß, Hängepflanzen von oben, Pflanzenlicht
    trailing(g, -W / 4, Ht - 0.02, 0, 1.3, 0x4f8a3a, 6, 0.6, 51); trailing(g, W / 4, Ht - 0.02, 0, 1.3, 0x5a9a48, 6, 0.6, 52);
    box(g, W - 0.12, 0.02, 0.05, mat.glow(0xf0e0ff), 0, Ht - 0.025, 0);
  }
  return finish(g, { w: W + 0.02, d: D + 0.02, h: Ht + rise + 0.02, top: null });
}
DK.greenhouseSmall = (v) => greenhouse(v, 0.7, 0.42, 1.25, 0.18, false);
DK.greenhouseLarge = (v) => greenhouse(v, 1.25, 0.5, 1.8, 0.24, true);
// Terrarium (Geometrie aus Messing & Glas) mit Sukkulenten (place 'top')
DK.terrarium = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), gl = mat.glass(0xeaf4f0, 0.15);
  const geo = G('terraico', () => new THREE.IcosahedronGeometry(0.14, 0));
  mesh(geo, gl, 0, 0.13, 0, g).castShadow = false;
  const edges = G('terraedges', () => { const e = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.14, 0)); const p = e.attributes.position, parts = []; for (let i = 0; i < p.count; i += 2) { const a = new THREE.Vector3().fromBufferAttribute(p, i), b = new THREE.Vector3().fromBufferAttribute(p, i + 1); const c = new THREE.CylinderGeometry(0.003, 0.003, a.distanceTo(b), 4); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); c.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); parts.push(c); } return mergeParts(parts); });
  mesh(edges, m, 0, 0.13, 0, g);
  mesh(superDiscG(0.1, 0.1, 2), mat.matte(0xd9c7a6), 0, 0.03, 0, g);
  succulent(g, -0.03, 0.035, 0.01, 0.6, 0x8fb39a); succulent(g, 0.04, 0.035, -0.02, 0.5, 0xb08a9a); cactus(g, 0.0, 0.035, 0.05, 0.4);
  for (let i = 0; i < 6; i++) sph(g, 0.008, mat.matte(0xf4f2ee), (i - 3) * 0.02, 0.035, 0.06 - (i % 2) * 0.1, 6);
  return finish(g, { w: 0.28, d: 0.28, h: 0.27, top: null });
};
function mergeParts(parts) {
  const pos = [], idx = []; let off = 0;
  for (const p of parts) { const a = p.attributes.position; for (let i = 0; i < a.count; i++) pos.push(a.getX(i), a.getY(i), a.getZ(i)); for (const k of p.index.array) idx.push(k + off); off += a.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Glasglocke (Cloche) mit Moos & Pilzen bzw. getrockneter Rose (place 'top')
DK.cloche = (kind) => (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  cyl(g, 0.12, 0.125, 0.03, w, 0, 0.015, 0, 28);
  mesh(latheG('cloche', [[0.105, 0], [0.105, 0.2], [0.09, 0.26], [0.05, 0.29], [0.02, 0.3], [0.025, 0.31], [0.012, 0.33], [0, 0.335]], 28), mat.glass(0xf2f8f8, 0.22), 0, 0.03, 0, g).castShadow = false;
  if (kind === 'pilze') {
    const moss = mat.matte(0x5f7f3a);
    sph(g, 0.09, moss, 0, 0.03, 0, 14).scale.set(1, 0.35, 1);
    for (const [x, z, s, c] of [[0.02, 0.01, 1, 0xc23b2e], [-0.04, 0.03, 0.7, 0xc23b2e], [0.05, -0.04, 0.6, 0xb07a4a]]) {
      cyl(g, 0.008 * s, 0.011 * s, 0.06 * s, mat.matte(0xf4ecdc), x, 0.06 + 0.03 * s, z, 8);
      const cap = sph(g, 0.03 * s, mat.shiny(c), x, 0.06 + 0.06 * s, z, 12); cap.scale.set(1, 0.6, 1);
      for (let i = 0; i < 4; i++) sph(g, 0.004 * s, mat.matte(0xfbf6ec), x + Math.cos(i * 1.6) * 0.018 * s, 0.06 + 0.075 * s, z + Math.sin(i * 1.6) * 0.018 * s, 5);
    }
  } else {
    const st = cyl(g, 0.003, 0.003, 0.18, mat.matte(0x4a3a2a), 0, 0.12, 0, 5); st.rotation.z = 0.05;
    const rose = mat.fabric({ id: 'trockenrose', hex: 0x5a1424, velvet: true });
    sph(g, 0.03, rose, 0.004, 0.22, 0, 12).scale.set(1, 0.85, 1);
    for (let i = 0; i < 5; i++) { const p = sph(g, 0.022, rose, 0.004 + Math.cos(i * 1.26) * 0.022, 0.21, Math.sin(i * 1.26) * 0.022, 8); p.scale.set(1, 0.7, 0.5); p.rotation.y = -i * 1.26; }
    leaf(g, 'oval', leafMat(0x3a4a30), 0, 0.14, 0, 0.5, 1.0, 0.5); leaf(g, 'oval', leafMat(0x3a4a30), 0, 0.12, 0, 3.5, 1.0, 0.45);
    for (let i = 0; i < 3; i++) { const p = sph(g, 0.012, rose, -0.04 + i * 0.03, 0.035, 0.03 - i * 0.02, 6); p.scale.set(1, 0.25, 0.7); }
  }
  return finish(g, { w: 0.25, d: 0.25, h: 0.37, top: null });
};

// ================================================================ VASEN & BLUMEN (abwechslungsreiche Formen, Materialien und Sträuße)
const VS = {
  kugel: [[0, 0], [0.05, 0], [0.1, 0.04], [0.12, 0.11], [0.1, 0.18], [0.05, 0.215], [0.035, 0.225], [0.04, 0.235], [0.03, 0.235], [0, 0.2]],
  flasche: [[0, 0], [0.045, 0], [0.05, 0.02], [0.05, 0.12], [0.035, 0.16], [0.014, 0.19], [0.012, 0.26], [0.016, 0.27], [0.01, 0.27], [0, 0.25]],
  kelch: [[0, 0], [0.06, 0], [0.06, 0.012], [0.02, 0.03], [0.018, 0.07], [0.05, 0.1], [0.09, 0.16], [0.11, 0.24], [0.1, 0.245], [0.08, 0.17], [0, 0.12]],
  tonne: [[0, 0], [0.08, 0], [0.095, 0.04], [0.1, 0.16], [0.09, 0.27], [0.07, 0.3], [0.072, 0.31], [0.06, 0.31], [0, 0.28]],
  boden: [[0, 0], [0.11, 0], [0.15, 0.1], [0.17, 0.3], [0.14, 0.5], [0.09, 0.6], [0.075, 0.66], [0.09, 0.69], [0.075, 0.695], [0.06, 0.68], [0, 0.66]],
  hals: [[0, 0], [0.07, 0], [0.11, 0.06], [0.12, 0.13], [0.08, 0.2], [0.04, 0.24], [0.035, 0.34], [0.05, 0.37], [0.04, 0.37], [0.028, 0.35], [0, 0.33]],
  zylinder: [[0, 0], [0.065, 0], [0.07, 0.02], [0.07, 0.24], [0.062, 0.24], [0.062, 0.02], [0, 0.02]],
  amphore: [[0, 0], [0.045, 0], [0.04, 0.03], [0.07, 0.08], [0.11, 0.17], [0.1, 0.26], [0.06, 0.32], [0.05, 0.36], [0.07, 0.38], [0.06, 0.385], [0.04, 0.37], [0, 0.36]],
  kanne: [[0, 0], [0.08, 0], [0.085, 0.02], [0.085, 0.17], [0.06, 0.22], [0.05, 0.26], [0.06, 0.28], [0.052, 0.285], [0.04, 0.27], [0, 0.26]],
};
const vtop = (shape) => VS[shape].reduce((m, p) => Math.max(m, p[1]), 0);
// gerillte Variante (Kanneluren) bzw. Wellenrand
function flutedG(key, pts, n = 24, amp = 0.05, rimWave = 0) {
  return G('flute' + key, () => {
    const geo = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64), p = geo.attributes.position, top = pts.reduce((m, q) => Math.max(m, q[1]), 0);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x);
      const k = 1 + amp * Math.max(0, Math.cos(a * n)) ** 0.5 - amp * 0.5;
      p.setX(i, x * k); p.setZ(i, z * k);
      if (rimWave && y > top * 0.85) p.setY(i, y + rimWave * Math.cos(a * 8) * ((y - top * 0.85) / (top * 0.15)));
    }
    geo.computeVertexNormals();
    return geo;
  });
}
function vaseOf(g, shape, m, x = 0, y = 0, z = 0, s = 1) { const v = mesh(latheG('dv' + shape, VS[shape], 32), m, x, y, z, g); v.scale.setScalar(s); return v; }
// Stiele (Startpunkt im Vasenhals, gebogen nach außen) → Liste der Spitzen
function stemsFrom(g, n, len, y0, m, spread, seed, tiltMax = 0.3, r0 = 0.02) {
  const r = mulberry(seed), tips = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r() * 0.5, d = r() * r0, tilt = 0.06 + r() * tiltMax, L = len * (0.8 + r() * 0.35);
    const sx = Math.cos(a) * d, sz = Math.sin(a) * d;
    const st = cyl(g, 0.0025, 0.003, L, m, sx + Math.cos(a) * Math.sin(tilt) * L / 2, y0 + Math.cos(tilt) * L / 2, sz + Math.sin(a) * Math.sin(tilt) * L / 2, 4);
    st.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    tips.push({ x: sx + Math.cos(a) * Math.sin(tilt) * L * spread, y: y0 + Math.cos(tilt) * L, z: sz + Math.sin(a) * Math.sin(tilt) * L * spread, a, tilt });
  }
  return tips;
}
const stemMat = () => mat.matte(0x557a3e);
// Blütenformen
function daisy(g, x, y, z, petal, center, s = 1, a = 0) {
  const d = mesh(G('daisy', () => { const parts = []; for (let k = 0; k < 10; k++) { const p = new THREE.SphereGeometry(0.012, 6, 4); p.scale(1, 0.18, 0.4); p.translate(0.014, 0, 0); p.rotateY(k / 10 * Math.PI * 2); parts.push(p); } return mergeGeometries(parts); }), petal, x, y, z, g);
  d.scale.setScalar(s); d.rotation.set(0.5, a, 0);
  sph(g, 0.006 * s, center, x, y + 0.002, z, 6);
}
function pom(g, x, y, z, m, r = 0.025) { sph(g, r, m, x, y, z, 10).scale.set(1, 0.85, 1); }
function hydrangeaHead(g, x, y, z, m, m2, s = 1) {
  const head = G('hydrangea', () => {
    const parts = [], N = 46;
    for (let i = 0; i < N; i++) {
      const t = i / N, phi = Math.acos(1 - t * 1.25), th = i * 2.39996;
      const n = new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
      const f = new THREE.CircleGeometry(0.013, 4); f.rotateZ(Math.PI / 4);
      f.lookAt(n); f.translate(n.x * 0.055, n.y * 0.055, n.z * 0.055); parts.push(f);
    }
    return mergeGeometries(parts);
  });
  sph(g, 0.052 * s, m2, x, y, z, 12);
  const h = mesh(head, m, x, y, z, g); h.scale.setScalar(s);
}
const petalMat = (hex) => cached('petal-' + hex, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.4 }));

// gerillte Vase mit Eukalyptuszweigen
DK.vaseFluted = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), st = mat.matte(0x8a8a6a), lf = leafMat(0x8fa89a), lf2 = leafMat(0xa9bfb3);
  mesh(flutedG('rillen', VS.tonne, 24, 0.06), c, 0, 0, 0, g);
  for (const t of stemsFrom(g, 6, 0.42, 0.2, st, 1, 41, 0.45)) for (let k = 0; k < 7; k++) { const f = 0.35 + k * 0.1; const l = mesh(leafG('oval'), k % 2 ? lf : lf2, t.x * f, 0.2 + (t.y - 0.2) * f, t.z * f, g); l.rotation.set(Math.PI / 2 - 0.3, t.a + k * 1.7, 0); l.scale.setScalar(0.45); l.castShadow = false; }
  return finish(g, { w: 0.4, d: 0.4, h: 0.62, top: null });
};
// griechische Henkelamphore mit Olivenzweigen
DK.vaseHandles = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), lf = leafMat(0x7d8f6a), lf2 = leafMat(0x9aa88a), st = mat.matte(0x6b5a3c);
  vaseOf(g, 'amphore', c);
  for (const s of [-1, 1]) { const h = tor(g, 0.045, 0.009, c, s * 0.075, 0.31, 0, 6, 14, Math.PI * 1.1); h.rotation.z = s > 0 ? -0.7 : Math.PI + 0.7 - Math.PI * 0.1; }
  tor(g, 0.105, 0.004, mat.matte(darken(v.hex || 0xffffff, 0.35)), 0, 0.2, 0, 4, 32).rotation.x = Math.PI / 2;
  for (const t of stemsFrom(g, 5, 0.35, 0.33, st, 1, 43, 0.5)) for (let k = 0; k < 9; k++) { const f = 0.3 + k * 0.08; const l = mesh(leafG('narrow'), k % 2 ? lf : lf2, t.x * f, 0.33 + (t.y - 0.33) * f, t.z * f, g); l.rotation.set(Math.PI / 2 - 0.2, t.a + k * 2.1, 0.3); l.scale.setScalar(0.9); l.castShadow = false; }
  return finish(g, { w: 0.4, d: 0.36, h: 0.72, top: null });
};
// bauchige Glasvase mit Mohnblüten
DK.vaseGlassPoppy = (v) => {
  const g = new THREE.Group(), gl = mat.ceramic(v), red = petalMat(0xd7323e), dark = mat.matte(0x1d1a1a);
  vaseOf(g, 'kugel', gl);
  mesh(superDiscG(0.11, 0.11, 2), cached('vasewater', () => new THREE.MeshStandardMaterial({ color: 0xd8ecee, transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false })), 0, 0.1, 0, g);
  for (const t of stemsFrom(g, 5, 0.32, 0.03, stemMat(), 1, 45, 0.35, 0.03)) {
    for (let k = 0; k < 4; k++) { const p = sph(g, 0.03, red, t.x + Math.cos(k * 1.57 + t.a) * 0.016, t.y, t.z + Math.sin(k * 1.57 + t.a) * 0.016, 10); p.scale.set(1, 0.45, 0.8); p.rotation.y = -(k * 1.57 + t.a); p.rotation.z = 0.5; }
    sph(g, 0.009, dark, t.x, t.y + 0.008, t.z, 8);
  }
  return finish(g, { w: 0.34, d: 0.34, h: 0.42, top: null });
};
// drei Glasflaschen mit Einzelstielen
DK.budVases = (v) => {
  const g = new THREE.Group(), gl = mat.ceramic(v);
  const flowers = [[petalMat(0xf4a6b8), 'pom'], [petalMat(0xfaf7f0), 'daisy'], [petalMat(0x9d8be0), 'pom']];
  [[-0.09, 0.85, 0], [0.0, 1.15, 0.03], [0.09, 0.7, -0.02]].forEach(([x, s, z], i) => {
    vaseOf(g, 'flasche', gl, x, 0, z, s);
    const top = vtop('flasche') * s, L = 0.12 + i * 0.04;
    const st = cyl(g, 0.002, 0.002, L, stemMat(), x, top + L / 2 - 0.02, z, 4); st.rotation.z = (i - 1) * 0.15;
    const tx = x - Math.sin((i - 1) * 0.15) * L * 0.5, ty = top + L - 0.02;
    if (flowers[i][1] === 'pom') pom(g, tx, ty, z, flowers[i][0], 0.018); else daisy(g, tx, ty, z, flowers[i][0], mat.matte(0xf2c94c), 1);
  });
  return finish(g, { w: 0.3, d: 0.14, h: 0.5, top: null });
};
// Hortensien in Kugelvase (Varianten = Blütenfarbe)
DK.hydrangeas = (v) => {
  const g = new THREE.Group(), c = mat.ceramic({ id: 'weiss', hex: 0xf4f2ee }), m = petalMat(v.hex), m2 = petalMat(darken(v.hex, 0.25)), lf = leafMat(0x3f6a3a);
  vaseOf(g, 'kugel', c);
  const tips = stemsFrom(g, 5, 0.14, 0.2, stemMat(), 1.4, 47, 0.6, 0.03);
  tips.forEach((t, i) => { hydrangeaHead(g, t.x, t.y + 0.03, t.z, m, m2, 1 + (i % 2) * 0.15); leaf(g, 'fiddle', lf, t.x * 0.7, t.y - 0.04, t.z * 0.7, t.a, 1.2, 0.7); });
  return finish(g, { w: 0.42, d: 0.42, h: 0.44, top: null });
};
// Wildblumen in Emaille-Milchkanne
DK.milkCanFlowers = (v) => {
  const g = new THREE.Group(), en = mat.shiny(v.hex), rim = mat.matte(0x2a3a5a);
  vaseOf(g, 'kanne', en);
  tor(g, 0.057, 0.005, rim, 0, 0.283, 0, 6, 24).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const h = tor(g, 0.03, 0.005, rim, s * 0.085, 0.2, 0, 5, 10, Math.PI); h.rotation.set(0, Math.PI / 2, s > 0 ? -Math.PI / 2 : Math.PI / 2); }
  const cols = [[petalMat(0xfaf7f0), 'daisy'], [petalMat(0x5a7fd0), 'pom'], [petalMat(0xd7323e), 'pom'], [petalMat(0xf2c94c), 'daisy'], [petalMat(0xc9a3d8), 'pom']];
  stemsFrom(g, 16, 0.3, 0.24, stemMat(), 1.3, 49, 0.5, 0.03).forEach((t, i) => { const [m, k] = cols[i % cols.length]; if (k === 'daisy') daisy(g, t.x, t.y, t.z, m, mat.matte(0xf2c94c), 0.9, t.a); else pom(g, t.x, t.y, t.z, m, 0.014); });
  for (let i = 0; i < 8; i++) { const a = i * 0.8; const sp = cyl(g, 0.006, 0.002, 0.08, mat.matte(0xd9c26a), Math.cos(a) * 0.05, 0.5 + (i % 3) * 0.03, Math.sin(a) * 0.05, 4); sp.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
  return finish(g, { w: 0.4, d: 0.4, h: 0.6, top: null });
};
// Schleierkraut in Glasflasche
DK.babysBreath = (v) => {
  const g = new THREE.Group(), gl = mat.ceramic(v), fl = petalMat(0xfbf8f2), st = mat.matte(0x7a9a68);
  vaseOf(g, 'hals', gl);
  const r = mulberry(51);
  for (const t of stemsFrom(g, 9, 0.28, 0.33, st, 1.2, 53, 0.55, 0.015)) for (let k = 0; k < 9; k++) sph(g, 0.007, fl, t.x + (r() - 0.5) * 0.06, t.y + (r() - 0.5) * 0.05, t.z + (r() - 0.5) * 0.06, 5);
  return finish(g, { w: 0.34, d: 0.34, h: 0.66, top: null });
};
// Bodenvase mit Rittersporn
DK.delphinium = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), bl = petalMat(0x5b78c9), bl2 = petalMat(0x8aa0e0), wh = petalMat(0xf4f0f8);
  vaseOf(g, 'boden', c);
  stemsFrom(g, 7, 0.55, 0.62, stemMat(), 1, 55, 0.3, 0.03).forEach((t, i) => {
    const m = i % 3 === 2 ? wh : i % 2 ? bl : bl2;
    for (let k = 0; k < 9; k++) { const f = 0.55 + k * 0.05; sph(g, 0.022 - k * 0.0017, m, t.x * f, 0.62 + (t.y - 0.62) * f, t.z * f, 6).scale.set(1, 0.7, 1); }
  });
  return finish(g, { w: 0.42, d: 0.42, h: 1.32, top: null, floorOk: true });
};
// Bodenvase mit Eukalyptus (hoch)
DK.eucalyptusFloor = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), st = mat.matte(0x8a8a6a), lf = leafMat(0x8fa89a), lf2 = leafMat(0xa9bfb3);
  mesh(flutedG('bodenrillen', VS.boden, 20, 0.04), c, 0, 0, 0, g);
  for (const t of stemsFrom(g, 8, 0.7, 0.62, st, 1, 57, 0.4, 0.03)) for (let k = 0; k < 10; k++) { const f = 0.3 + k * 0.075; const l = mesh(leafG('oval'), k % 2 ? lf : lf2, t.x * f, 0.62 + (t.y - 0.62) * f, t.z * f, g); l.rotation.set(Math.PI / 2 - 0.3, t.a + k * 1.7, 0); l.scale.setScalar(0.55); l.castShadow = false; }
  return finish(g, { w: 0.6, d: 0.6, h: 1.4, top: null, floorOk: true });
};
// Baumwollzweige im Steingutkrug
DK.cottonJug = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), br = mat.matte(0x5a4433), cot = mat.matte(0xfbf8f2), husk = mat.matte(0x6b4a33);
  vaseOf(g, 'tonne', c);
  const h = tor(g, 0.06, 0.012, c, 0.1, 0.18, 0, 6, 14, Math.PI * 1.1); h.rotation.z = -1.3;
  for (const t of stemsFrom(g, 5, 0.42, 0.28, br, 1.2, 59, 0.45, 0.02)) for (let k = 0; k < 3; k++) { const f = 0.7 + k * 0.15; const px = t.x * f + (k - 1) * 0.02, py = 0.28 + (t.y - 0.28) * f, pz = t.z * f; for (let j = 0; j < 4; j++) sph(g, 0.014, cot, px + Math.cos(j * 1.57) * 0.01, py + 0.008, pz + Math.sin(j * 1.57) * 0.01, 6); sph(g, 0.011, husk, px, py - 0.006, pz, 5).scale.set(1.3, 0.5, 1.3); }
  return finish(g, { w: 0.4, d: 0.36, h: 0.78, top: null });
};
// Dunkler Trockenstrauß (Goth)
DK.darkBouquet = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), st = mat.matte(0x3a3028), rose = mat.fabric({ id: 'goth-rose', hex: 0x3a0f1c, velvet: true }), rose2 = mat.fabric({ id: 'goth-rose2', hex: 0x5a1424, velvet: true }), seed = mat.matte(0x1d1a1a), grass = mat.matte(0x6a5a48);
  vaseOf(g, 'hals', c);
  stemsFrom(g, 12, 0.3, 0.33, st, 1.2, 61, 0.5, 0.015).forEach((t, i) => {
    if (i % 3 === 0) { sph(g, 0.026, i % 2 ? rose : rose2, t.x, t.y, t.z, 10).scale.set(1, 0.8, 1); }
    else if (i % 3 === 1) { for (let k = 0; k < 5; k++) sph(g, 0.008, seed, t.x + Math.cos(k * 1.25) * 0.012, t.y, t.z + Math.sin(k * 1.25) * 0.012, 5); }
    else { const p = mesh(cylG(0.01, 0.003, 0.08, 5), grass, t.x, t.y + 0.03, t.z, g); p.rotation.set(Math.sin(t.a) * t.tilt, 0, -Math.cos(t.a) * t.tilt); }
  });
  return finish(g, { w: 0.4, d: 0.4, h: 0.7, top: null });
};
// Vase mit Wellenrand und Ranunkeln
DK.vaseWavy = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), r1 = petalMat(0xf6b9a6), r2 = petalMat(0xfbe3d6);
  mesh(flutedG('wellen', [[0, 0], [0.06, 0], [0.09, 0.05], [0.1, 0.12], [0.085, 0.18], [0.1, 0.22], [0.115, 0.24], [0.105, 0.245], [0.085, 0.2], [0, 0.18]], 8, 0.08, 0.012), c, 0, 0, 0, g);
  stemsFrom(g, 7, 0.16, 0.2, stemMat(), 1.5, 63, 0.5, 0.03).forEach((t, i) => { const m = i % 2 ? r1 : r2; sph(g, 0.03, m, t.x, t.y, t.z, 12).scale.set(1, 0.75, 1); sph(g, 0.022, petalMat(lighten(i % 2 ? 0xf6b9a6 : 0xfbe3d6, 0.3)), t.x, t.y + 0.012, t.z, 10).scale.set(1, 0.6, 1); });
  return finish(g, { w: 0.36, d: 0.36, h: 0.42, top: null });
};

// ================================================================ WEITERE DEKO (place 'top')
// Stumpenkerzen auf Tablett (Varianten = Kerzenfarbe)
DK.pillarCandles = (v) => {
  const g = new THREE.Group(), wax = mat.matte(v.hex), tray = mat.metal(GOLD);
  cyl(g, 0.16, 0.16, 0.012, tray, 0, 0.006, 0, 32); tor(g, 0.16, 0.006, tray, 0, 0.014, 0, 5, 40).rotation.x = Math.PI / 2;
  [[-0.06, -0.03, 0.2], [0.06, -0.02, 0.14], [0.0, 0.07, 0.1]].forEach(([x, z, h]) => { cyl(g, 0.04, 0.04, h, wax, x, 0.012 + h / 2, z, 20); cyl(g, 0.0015, 0.0015, 0.012, mat.matte(0x222222), x, 0.012 + h + 0.006, z, 4); flame(g, x, 0.012 + h + 0.02, z, 1.3); });
  return finish(g, { w: 0.34, d: 0.34, h: 0.25, top: null });
};
// Bücherreihe mit Buchstützen
DK.bookends = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), r = mulberry(71);
  let x = -0.16;
  while (x < 0.15) { const bw = 0.025 + r() * 0.02, bh = 0.18 + r() * 0.06; box(g, bw, bh, 0.14 + r() * 0.03, mat.matte(BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)]), x + bw / 2, bh / 2, 0); box(g, bw * 0.6, 0.006, 0.142, mat.metal(GOLD), x + bw / 2, bh * 0.82, 0); x += bw + 0.002; }
  for (const s of [-1, 1]) { box(g, 0.012, 0.18, 0.12, m, s * 0.19, 0.09, 0); box(g, 0.06, 0.008, 0.12, m, s * 0.165, 0.004, 0); sph(g, 0.03, m, s * 0.2, 0.2, 0, 10); }
  return finish(g, { w: 0.42, d: 0.17, h: 0.24, top: null });
};
// Schachspiel mit Figuren
DK.chess = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  rbox(g, 0.34, 0.03, 0.34, 0.005, w, 0, 0.015, 0);
  const board = mat.canvasTex('chessboard', () => canvas2d(128, 128, (x) => { for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { x.fillStyle = (i + k) % 2 ? '#3a2a20' : '#e8dcc0'; x.fillRect(i * 16, k * 16, 16, 16); } }), { roughness: 0.35 });
  mesh(G('chessplane', () => new THREE.PlaneGeometry(0.3, 0.3).rotateX(-Math.PI / 2)), board, 0, 0.031, 0, g);
  const wh = mat.shiny(0xf2ead8), bk = mat.shiny(0x1c1a1a), pawn = latheG('pawn', [[0, 0], [0.011, 0], [0.011, 0.004], [0.006, 0.01], [0.004, 0.02], [0.007, 0.024], [0.0, 0.034]], 10), king = latheG('king', [[0, 0], [0.013, 0], [0.013, 0.005], [0.007, 0.012], [0.005, 0.04], [0.009, 0.045], [0.006, 0.05], [0, 0.06]], 10);
  const sq = 0.0375;
  for (let i = 0; i < 8; i++) { mesh(pawn, wh, -0.13 + i * sq, 0.031, 0.13 - sq, g); mesh(pawn, bk, -0.13 + i * sq, 0.031, -0.13 + sq, g); }
  for (const [i, z, m] of [[3, 0.13, wh], [4, 0.13, wh], [3, -0.13, bk], [4, -0.13, bk], [0, 0.13, wh], [7, -0.13, bk]]) mesh(king, m, -0.13 + i * sq, 0.031, z, g);
  return finish(g, { w: 0.34, d: 0.34, h: 0.1, top: null });
};
// Kaminuhr im Holzgehäuse
DK.mantelClock = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), gold = mat.metal(GOLD);
  rbox(g, 0.3, 0.025, 0.12, 0.006, w, 0, 0.0125, 0);
  const s = new THREE.Shape(); s.moveTo(-0.13, 0); s.lineTo(0.13, 0); s.lineTo(0.13, 0.12); s.quadraticCurveTo(0.12, 0.2, 0.06, 0.2); s.quadraticCurveTo(0, 0.27, -0.06, 0.2); s.quadraticCurveTo(-0.12, 0.2, -0.13, 0.12); s.lineTo(-0.13, 0);
  mesh(G('mantelbody', () => new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }).translate(0, 0, -0.045)), w, 0, 0.025, 0, g);
  tor(g, 0.065, 0.007, gold, 0, 0.15, 0.054, 6, 28);
  const face = mat.canvasTex('mantelface', () => canvas2d(128, 128, (x) => { x.fillStyle = '#f6f0e2'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#2a2a2a'; x.font = 'bold 13px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['XII', 'III', 'VI', 'IX'].forEach((t, i) => { const a = i * Math.PI / 2 - Math.PI / 2; x.fillText(t, 64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); }); x.lineWidth = 3; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 30); x.moveTo(64, 64); x.lineTo(90, 72); x.stroke(); }));
  mesh(G('mantelfaceg', () => new THREE.CircleGeometry(0.062, 28)), face, 0, 0.15, 0.056, g);
  for (const sx of [-1, 1]) sph(g, 0.012, gold, sx * 0.13, 0.012, 0.05, 8);
  sph(g, 0.014, gold, 0, 0.3, 0, 8);
  return finish(g, { w: 0.32, d: 0.14, h: 0.31, top: null });
};
// Kristalle / Edelsteine (Hexen-Deko)
export const GEMS = [
  { id: 'amethyst', name: 'Amethyst', hex: 0x8e5bbf }, { id: 'rosenquarz', name: 'Rosenquarz', hex: 0xf1b8c4 },
  { id: 'bergkristall', name: 'Bergkristall', hex: 0xeef4f6 }, { id: 'citrin', name: 'Citrin', hex: 0xf0b84a },
  { id: 'obsidian', name: 'Obsidian', hex: 0x1a1a1f }, { id: 'aventurin', name: 'Aventurin', hex: 0x5fa07a },
];
DK.crystals = (v) => {
  const g = new THREE.Group(), m = cached('gem-' + v.id + v.hex, () => new THREE.MeshPhysicalMaterial({ color: v.hex, roughness: 0.08, metalness: 0.05, clearcoat: 1, transparent: true, opacity: 0.88, flatShading: true, envMapIntensity: 2 })), rock = mat.matte(0x8a8078);
  sph(g, 0.07, rock, 0, 0.02, 0, 7).scale.set(1.3, 0.45, 1);
  const r = mulberry(73);
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.283, d = r() * 0.05, h = 0.06 + r() * 0.08;
    const c = mesh(G('gempoint', () => { const geo = new THREE.CylinderGeometry(0, 0.016, 0.03, 6); geo.translate(0, 0.075, 0); const b = new THREE.CylinderGeometry(0.016, 0.018, 0.06, 6); return mergeGeometries([geo, b.translate(0, 0.03, 0)]); }), m, Math.cos(a) * d, 0.025, Math.sin(a) * d, g);
    c.scale.set(1, h / 0.09, 1); c.rotation.set((r() - 0.5) * 0.8, r() * 3, (r() - 0.5) * 0.8);
  }
  return finish(g, { w: 0.2, d: 0.18, h: 0.16, top: null });
};
// Duftkerze im Glas mit Holzdeckel
DK.jarCandle = (v) => {
  const g = new THREE.Group(), gl = mat.ceramic(v);
  mesh(latheG('jar', [[0, 0], [0.05, 0], [0.052, 0.01], [0.052, 0.1], [0.046, 0.1], [0.046, 0.01], [0, 0.01]], 24), gl, 0, 0, 0, g);
  cyl(g, 0.045, 0.045, 0.07, mat.matte(0xf3ead6), 0, 0.045, 0, 20);
  flame(g, 0, 0.095, 0, 1.2);
  const lid = cyl(g, 0.054, 0.054, 0.02, mat.wood({ id: 'esche', tone: [218, 196, 158] }), 0.09, 0.01, 0.02, 20);
  mesh(G('jarlabel', () => new THREE.CylinderGeometry(0.0525, 0.0525, 0.045, 24, 1, true, -0.7, 1.4)), mat.matte(0xf3ece0), 0, 0.05, 0, g);
  return finish(g, { w: 0.22, d: 0.12, h: 0.12, top: null });
};
