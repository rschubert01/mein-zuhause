// Bilder & Bildersets: liebevolle, prozedural gemalte Motive (Goth, Whimsy, Feenwelt, Cottagecore, Pflanzenwelt)
// in eckigen, runden und ovalen Rahmen – große Einzelbilder bis 1,5 m und Sets (Reihe, übereinander, Petersburger Hängung).
// Konvention wie models.js für Wandobjekte: Ursprung = Mitte, Rückseite bei z = 0, Vorderseite nach +z.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H } from './models.js';
import { metal, wood, lacquer } from './models-palettes.js';

const { THREE, mat, cached, tex, G, mesh, rbox, box, sph, tor, finish, canvas2d, mulberry } = H;

// ================================================================ Zeichenhilfen (x = 2D-Kontext)
const rnd = (seed) => mulberry(seed);
const TAU = Math.PI * 2;
function paper(x, w, h, col, seed = 1, grain = 0.05) {
  x.fillStyle = col; x.fillRect(0, 0, w, h);
  const r = rnd(seed);
  for (let i = 0; i < w * h / 45; i++) { x.fillStyle = r() < 0.5 ? `rgba(0,0,0,${grain * r()})` : `rgba(255,255,255,${grain * r()})`; x.fillRect(r() * w, r() * h, 1.4, 1.4); }
}
function vgrad(x, w, h, stops) { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([t, c]) => g.addColorStop(t, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); }
function rgrad(x, cx, cy, r0, r1, stops, w, h) { const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1); stops.forEach(([t, c]) => g.addColorStop(t, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); }
function glow(x, cx, cy, r, col) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
function stars(x, w, h, n, seed, col = '#fff8e1', maxY = 1) {
  const r = rnd(seed); x.fillStyle = col;
  for (let i = 0; i < n; i++) { x.globalAlpha = 0.35 + r() * 0.65; x.beginPath(); x.arc(r() * w, r() * h * maxY, r() * 1.3 + 0.3, 0, TAU); x.fill(); }
  x.globalAlpha = 1;
}
function star5(x, cx, cy, r, col) { x.fillStyle = col; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.42 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); }
function label(x, w, h, text, col = '#4a3f33', size = 12, y = null) { x.fillStyle = col; x.font = `italic ${size}px Georgia, serif`; x.textAlign = 'center'; x.fillText(text, w / 2, y ?? h - size * 0.9); }
function caps(x, cx, y, text, col, size = 10) { x.fillStyle = col; x.font = `${size}px Georgia, serif`; x.textAlign = 'center'; x.fillText(text, cx, y); }
function leaf(x, cx, cy, len, wid, ang, col, vein = null) {
  x.save(); x.translate(cx, cy); x.rotate(ang);
  x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(wid, -len * 0.45, 0, -len); x.quadraticCurveTo(-wid, -len * 0.45, 0, 0); x.fill();
  if (vein) { x.strokeStyle = vein; x.lineWidth = Math.max(0.6, wid * 0.08); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -len * 0.92); x.stroke(); }
  x.restore();
}
function flower(x, cx, cy, r, petal, center, n = 5, rot = 0) {
  x.fillStyle = petal;
  for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.55, r * 0.36, a, 0, TAU); x.fill(); }
  x.fillStyle = center; x.beginPath(); x.arc(cx, cy, r * 0.28, 0, TAU); x.fill();
}
function stem(x, x0, y0, x1, y1, bend, col, lw = 1.5) { x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1); x.stroke(); }
function frameLine(x, w, h, col, inset = 10, lw = 1) { x.strokeStyle = col; x.lineWidth = lw; x.strokeRect(inset, inset, w - 2 * inset, h - 2 * inset); }
// Rose von oben: Spiralblätter
function rose(x, cx, cy, r, c1, c2, c3 = 'rgba(0,0,0,0.35)') {
  x.fillStyle = c1; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
  for (let k = 0; k < 5; k++) { const a = k * 1.256 + 0.3; x.fillStyle = k % 2 ? c2 : c1; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.55, r * 0.4, a, 0, TAU); x.fill(); }
  x.strokeStyle = c3; x.lineWidth = Math.max(0.8, r * 0.07);
  for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(cx + r * 0.05 * k, cy - r * 0.04 * k, r * (0.75 - k * 0.17), 0.4 + k * 1.3, 3.6 + k * 1.3); x.stroke(); }
  x.fillStyle = c2; x.beginPath(); x.arc(cx, cy, r * 0.18, 0, TAU); x.fill();
}
function moon(x, cx, cy, r, col = '#f1e8cf', glowCol = 'rgba(255,245,210,0.35)') {
  glow(x, cx, cy, r * 2.6, glowCol);
  x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
  x.fillStyle = 'rgba(160,150,120,0.25)';
  for (const [dx, dy, rr] of [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.4, 0.12], [0.35, -0.35, 0.09], [-0.45, 0.2, 0.08]]) { x.beginPath(); x.arc(cx + dx * r, cy + dy * r, rr * r, 0, TAU); x.fill(); }
}
// Mondsichel (echte Aussparung, unabhängig vom Hintergrund)
function crescent(x, cx, cy, r, col) {
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.clip();
  x.fillStyle = col; x.beginPath(); x.rect(cx - r - 1, cy - r - 1, 2 * r + 2, 2 * r + 2); x.arc(cx + r * 0.42, cy - r * 0.15, r * 0.88, 0, TAU, true); x.fill();
  x.restore();
}
function raven(x, cx, cy, s, col = '#0e0e12', flip = 1) {
  x.save(); x.translate(cx, cy); x.scale(s * flip, s); x.fillStyle = col;
  x.beginPath(); x.moveTo(-30, 18); x.bezierCurveTo(-32, -4, -14, -20, 6, -20); x.bezierCurveTo(14, -30, 28, -28, 30, -20); x.lineTo(44, -16); x.lineTo(30, -12);
  x.bezierCurveTo(30, 2, 22, 14, 6, 20); x.lineTo(-10, 22); x.lineTo(-40, 40); x.lineTo(-28, 20); x.closePath(); x.fill();
  x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 20); x.lineTo(-2, 30); x.moveTo(8, 19); x.lineTo(8, 30); x.stroke();
  x.fillStyle = '#c9a24e'; x.beginPath(); x.arc(22, -21, 1.6, 0, TAU); x.fill();
  x.restore();
}
function bat(x, cx, cy, s, col = '#111015') {
  x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = col;
  x.beginPath(); x.moveTo(0, -4); x.bezierCurveTo(8, -10, 18, -12, 30, -6); x.quadraticCurveTo(24, -2, 26, 4); x.quadraticCurveTo(18, 0, 16, 6); x.quadraticCurveTo(9, 1, 4, 6); x.lineTo(0, 4);
  x.lineTo(-4, 6); x.quadraticCurveTo(-9, 1, -16, 6); x.quadraticCurveTo(-18, 0, -26, 4); x.quadraticCurveTo(-24, -2, -30, -6); x.bezierCurveTo(-18, -12, -8, -10, 0, -4); x.fill();
  x.beginPath(); x.ellipse(0, 0, 4, 6, 0, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-3, -4); x.lineTo(-3, -9); x.lineTo(-1, -5); x.moveTo(3, -4); x.lineTo(3, -9); x.lineTo(1, -5); x.fill();
  x.restore();
}
// Nachtfalter von oben (Flügel symmetrisch)
function moth(x, cx, cy, s, c1, c2, eye = '#c9a24e', body = '#3a2e26') {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  for (const m of [-1, 1]) {
    x.save(); x.scale(m, 1);
    x.fillStyle = c1; x.beginPath(); x.moveTo(3, -6); x.bezierCurveTo(30, -40, 58, -26, 52, -4); x.bezierCurveTo(48, 8, 22, 6, 3, 2); x.fill();
    x.fillStyle = c2; x.beginPath(); x.moveTo(3, 3); x.bezierCurveTo(26, 10, 40, 26, 30, 38); x.bezierCurveTo(20, 44, 8, 26, 3, 12); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 0.7; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(5, -2); x.quadraticCurveTo(26, -22 + i * 6, 48 - i * 4, -16 + i * 7); x.stroke(); }
    x.fillStyle = eye; x.beginPath(); x.arc(32, -14, 5, 0, TAU); x.fill(); x.fillStyle = body; x.beginPath(); x.arc(32, -14, 2.2, 0, TAU); x.fill();
    x.strokeStyle = body; x.lineWidth = 0.9; x.beginPath(); x.moveTo(1, -16); x.quadraticCurveTo(8, -30, 16, -34); x.stroke();
    x.restore();
  }
  x.fillStyle = body; x.beginPath(); x.ellipse(0, 6, 3.6, 20, 0, 0, TAU); x.fill();
  x.fillStyle = '#d9c9a8'; x.beginPath(); x.ellipse(0, -10, 3, 3.5, 0, 0, TAU); x.fill();
  x.restore();
}
function butterfly(x, cx, cy, s, c1, c2, edge = '#2a2220', rot = 0) {
  x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
  for (const m of [-1, 1]) {
    x.save(); x.scale(m, 1);
    x.fillStyle = edge; x.beginPath(); x.moveTo(1, -2); x.bezierCurveTo(14, -30, 40, -30, 36, -10); x.bezierCurveTo(34, 0, 14, 2, 1, 0); x.fill();
    x.fillStyle = c1; x.beginPath(); x.moveTo(2, -3); x.bezierCurveTo(14, -26, 34, -26, 32, -11); x.bezierCurveTo(30, -3, 14, -1, 2, -1); x.fill();
    x.fillStyle = edge; x.beginPath(); x.moveTo(1, 1); x.bezierCurveTo(18, 4, 28, 18, 18, 26); x.bezierCurveTo(10, 30, 4, 16, 1, 6); x.fill();
    x.fillStyle = c2; x.beginPath(); x.moveTo(2, 2); x.bezierCurveTo(16, 6, 24, 17, 17, 23); x.bezierCurveTo(10, 26, 5, 15, 2, 6); x.fill();
    x.fillStyle = '#fbf6ea'; for (const [px, py] of [[28, -18], [24, -22], [31, -12]]) { x.beginPath(); x.arc(px, py, 1.4, 0, TAU); x.fill(); }
    x.restore();
  }
  x.fillStyle = edge; x.beginPath(); x.ellipse(0, 2, 2, 12, 0, 0, TAU); x.fill();
  x.strokeStyle = edge; x.lineWidth = 0.8; x.beginPath(); x.moveTo(0, -9); x.quadraticCurveTo(-4, -18, -8, -20); x.moveTo(0, -9); x.quadraticCurveTo(4, -18, 8, -20); x.stroke();
  x.restore();
}
function candle(x, cx, base, hh, ww, col = '#efe6cf') {
  x.fillStyle = col; x.fillRect(cx - ww / 2, base - hh, ww, hh);
  x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(cx + ww * 0.15, base - hh, ww * 0.35, hh);
  x.fillStyle = col; x.beginPath(); x.ellipse(cx - ww * 0.3, base - hh + 6, 2.5, 7, 0, 0, TAU); x.fill();   // Wachsnase
  glow(x, cx, base - hh - 8, ww * 3.2, 'rgba(255,214,140,0.55)');
  x.fillStyle = '#fff3c4'; x.beginPath(); x.moveTo(cx, base - hh - 18); x.quadraticCurveTo(cx + 5, base - hh - 6, cx, base - hh - 2); x.quadraticCurveTo(cx - 5, base - hh - 6, cx, base - hh - 18); x.fill();
  x.fillStyle = '#ffb347'; x.beginPath(); x.ellipse(cx, base - hh - 6, 1.8, 3.5, 0, 0, TAU); x.fill();
}
function mushroom(x, cx, by, hh, cw, cap, dots = true, stemCol = '#f3ead8') {
  x.fillStyle = stemCol; x.beginPath(); x.moveTo(cx - cw * 0.15, by); x.quadraticCurveTo(cx - cw * 0.09, by - hh * 0.6, cx - cw * 0.11, by - hh); x.lineTo(cx + cw * 0.11, by - hh); x.quadraticCurveTo(cx + cw * 0.09, by - hh * 0.6, cx + cw * 0.15, by); x.fill();
  x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(cx + cw * 0.02, by - hh, cw * 0.08, hh);
  x.fillStyle = 'rgba(240,232,214,0.9)'; x.beginPath(); x.ellipse(cx, by - hh * 0.7, cw * 0.15, cw * 0.05, 0, 0, TAU); x.fill();
  x.fillStyle = cap; x.beginPath(); x.moveTo(cx - cw / 2, by - hh); x.bezierCurveTo(cx - cw / 2, by - hh - cw * 0.55, cx + cw / 2, by - hh - cw * 0.55, cx + cw / 2, by - hh); x.closePath(); x.fill();
  x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(cx - cw / 2, by - hh - 1, cw, 2.5);
  x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.ellipse(cx - cw * 0.18, by - hh - cw * 0.28, cw * 0.14, cw * 0.06, -0.4, 0, TAU); x.fill();
  if (dots) { x.fillStyle = '#fbf6ec'; const r = rnd((cx * 7 + by) | 0); for (let i = 0; i < 7; i++) { const a = r(), b = r(); x.beginPath(); x.arc(cx + (a - 0.5) * cw * 0.75, by - hh - b * cw * 0.3 - 3, 1.2 + r() * cw * 0.045, 0, TAU); x.fill(); } }
}
function grassTufts(x, w, y0, h0, n, seed, cols = ['#5b7a40', '#7d9a58', '#4a6634']) {
  const r = rnd(seed); x.lineWidth = 1;
  for (let i = 0; i < n; i++) { const cx = r() * w, y = y0 + r() * h0; x.strokeStyle = cols[i % cols.length]; x.beginPath(); x.moveTo(cx, y); x.quadraticCurveTo(cx + (r() - 0.5) * 6, y - 6, cx + (r() - 0.5) * 8, y - 8 - r() * 8); x.stroke(); }
}
function cloud(x, cx, cy, s, col = 'rgba(255,255,255,0.9)') { x.fillStyle = col; for (const [dx, dy, r] of [[-1.2, 0.2, 0.6], [-0.5, -0.25, 0.8], [0.4, -0.1, 0.7], [1.1, 0.25, 0.5], [0, 0.3, 0.6]]) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, TAU); x.fill(); } }
function tree(x, cx, by, s, trunk = '#5a4636', crown = '#4f6b3a', crown2 = '#5f7f48') {
  x.fillStyle = trunk; x.fillRect(cx - s * 0.08, by - s * 0.9, s * 0.16, s * 0.9);
  for (const [dx, dy, r, c] of [[0, -1.25, 0.55, crown], [-0.4, -0.95, 0.45, crown2], [0.4, -0.95, 0.45, crown], [0, -0.8, 0.4, crown2]]) { x.fillStyle = c; x.beginPath(); x.arc(cx + dx * s, by + dy * s, r * s, 0, TAU); x.fill(); }
}
function pine(x, cx, by, s, col) { x.fillStyle = col; x.beginPath(); x.moveTo(cx, by - s * 2); for (let k = 0; k < 4; k++) { x.lineTo(cx + s * (0.35 + k * 0.17), by - s * (1.5 - k * 0.45)); x.lineTo(cx + s * (0.15 + k * 0.1), by - s * (1.5 - k * 0.45)); } x.lineTo(cx + s * 0.1, by); x.lineTo(cx - s * 0.1, by); for (let k = 3; k >= 0; k--) { x.lineTo(cx - s * (0.15 + k * 0.1), by - s * (1.5 - k * 0.45)); x.lineTo(cx - s * (0.35 + k * 0.17), by - s * (1.5 - k * 0.45)); } x.fill(); }
function teacup(x, cx, cy, s, body = '#f6efe6', deco = '#d98a9a', rim = '#c9a24e') {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  x.fillStyle = body; x.beginPath(); x.ellipse(0, 18, 34, 6, 0, 0, TAU); x.fill(); x.strokeStyle = rim; x.lineWidth = 1.2; x.stroke();   // Untertasse
  x.strokeStyle = body; x.lineWidth = 5; x.beginPath(); x.arc(24, 2, 8, -1.2, 1.4); x.stroke();
  x.fillStyle = body; x.beginPath(); x.moveTo(-22, -8); x.bezierCurveTo(-22, 14, -10, 18, 0, 18); x.bezierCurveTo(10, 18, 22, 14, 22, -8); x.closePath(); x.fill();
  x.fillStyle = rim; x.fillRect(-22, -9, 44, 2.2);
  x.fillStyle = deco; for (const px of [-12, 0, 12]) flower(x, px, 4, 4.5, deco, rim);
  x.fillStyle = '#8a5a3a'; x.beginPath(); x.ellipse(0, -8, 21, 3.2, 0, 0, TAU); x.fill();
  x.restore();
}
function balloon(x, cx, cy, r, c1, c2, basket = '#8a6a44') {
  x.save(); x.translate(cx, cy);
  x.beginPath(); x.moveTo(0, r * 1.25); x.bezierCurveTo(-r * 1.4, r * 0.3, -r * 1.1, -r * 1.1, 0, -r * 1.1); x.bezierCurveTo(r * 1.1, -r * 1.1, r * 1.4, r * 0.3, 0, r * 1.25); x.closePath();
  x.save(); x.clip();
  for (let k = 5; k >= 0; k--) { x.fillStyle = k % 2 ? c2 : c1; x.beginPath(); x.ellipse(0, 0, k * r * 0.26 + r * 0.13, r * 1.3, 0, 0, TAU); x.fill(); }
  x.fillStyle = 'rgba(0,0,0,0.12)'; x.beginPath(); x.ellipse(r * 0.5, r * 0.1, r * 0.7, r * 1.3, 0, 0, TAU); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.ellipse(-r * 0.4, -r * 0.4, r * 0.25, r * 0.45, 0.3, 0, TAU); x.fill();
  x.restore();
  x.strokeStyle = '#5a4636'; x.lineWidth = Math.max(0.6, r * 0.03); x.beginPath(); x.moveTo(-r * 0.3, r * 1.15); x.lineTo(-r * 0.2, r * 1.55); x.moveTo(r * 0.3, r * 1.15); x.lineTo(r * 0.2, r * 1.55); x.stroke();
  x.fillStyle = basket; x.fillRect(-r * 0.24, r * 1.55, r * 0.48, r * 0.3);
  x.restore();
}
function rabbit(x, cx, by, s, col = '#cdb9a2', inner = '#e8b9b4') {
  x.save(); x.translate(cx, by); x.scale(s, s); x.fillStyle = col;
  x.beginPath(); x.ellipse(0, -22, 20, 24, 0, 0, TAU); x.fill();                       // Körper
  x.beginPath(); x.ellipse(2, -56, 14, 13, 0, 0, TAU); x.fill();                       // Kopf
  for (const [ex, a] of [[-4, -0.2], [8, 0.2]]) { x.save(); x.translate(ex, -66); x.rotate(a); x.fillStyle = col; x.beginPath(); x.ellipse(0, -16, 5, 17, 0, 0, TAU); x.fill(); x.fillStyle = inner; x.beginPath(); x.ellipse(0, -16, 2.4, 13, 0, 0, TAU); x.fill(); x.restore(); }
  x.fillStyle = '#2a2220'; x.beginPath(); x.arc(-3, -58, 1.8, 0, TAU); x.arc(8, -58, 1.8, 0, TAU); x.fill();
  x.fillStyle = inner; x.beginPath(); x.arc(2.5, -52, 1.8, 0, TAU); x.fill();
  x.fillStyle = '#f6eee4'; x.beginPath(); x.arc(-18, -6, 6, 0, TAU); x.fill();         // Schwänzchen
  x.fillStyle = col; x.beginPath(); x.ellipse(-8, -2, 9, 4, 0, 0, TAU); x.ellipse(10, -2, 9, 4, 0, 0, TAU); x.fill();
  x.restore();
}
function fox(x, cx, by, s, col = '#c8642e') {
  x.save(); x.translate(cx, by); x.scale(s, s);
  x.fillStyle = col; x.beginPath(); x.moveTo(14, -6); x.bezierCurveTo(40, -2, 46, -30, 30, -40); x.bezierCurveTo(36, -24, 30, -14, 14, -14); x.fill();   // Schwanz
  x.fillStyle = '#f6efe4'; x.beginPath(); x.arc(31, -38, 5, 0, TAU); x.fill();
  x.fillStyle = col; x.beginPath(); x.ellipse(0, -22, 16, 22, 0, 0, TAU); x.fill();
  x.fillStyle = '#f6efe4'; x.beginPath(); x.ellipse(0, -18, 8, 14, 0, 0, TAU); x.fill();
  x.fillStyle = col; x.beginPath(); x.moveTo(-14, -50); x.lineTo(-12, -68); x.lineTo(-2, -56); x.lineTo(2, -56); x.lineTo(12, -68); x.lineTo(14, -50); x.quadraticCurveTo(10, -36, 0, -34); x.quadraticCurveTo(-10, -36, -14, -50); x.fill();
  x.fillStyle = '#f6efe4'; x.beginPath(); x.moveTo(-12, -46); x.quadraticCurveTo(-6, -38, 0, -34); x.quadraticCurveTo(6, -38, 12, -46); x.quadraticCurveTo(0, -42, -12, -46); x.fill();
  x.fillStyle = '#2a2220'; x.beginPath(); x.arc(-6, -49, 1.7, 0, TAU); x.arc(6, -49, 1.7, 0, TAU); x.arc(0, -35, 2, 0, TAU); x.fill();
  x.fillStyle = '#3a2a22'; x.fillRect(-9, -3, 6, 4); x.fillRect(3, -3, 6, 4);
  x.restore();
}
function hedgehog(x, cx, by, s) {
  x.save(); x.translate(cx, by); x.scale(s, s);
  x.fillStyle = '#6a5038'; x.beginPath(); for (let k = 0; k <= 20; k++) { const a = Math.PI + k / 20 * Math.PI, rr = k % 2 ? 26 : 32; x.lineTo(Math.cos(a) * rr * 1.1 - 4, Math.sin(a) * rr * 0.8); } x.closePath(); x.fill();
  x.strokeStyle = '#4a3828'; x.lineWidth = 1; for (let k = 0; k < 14; k++) { const a = Math.PI + 0.2 + k / 14 * 2.6; x.beginPath(); x.moveTo(Math.cos(a) * 14 - 4, Math.sin(a) * 10); x.lineTo(Math.cos(a) * 28 - 4, Math.sin(a) * 22); x.stroke(); }
  x.fillStyle = '#d9bf9c'; x.beginPath(); x.moveTo(18, -16); x.quadraticCurveTo(40, -10, 42, -4); x.quadraticCurveTo(30, 2, 14, 0); x.fill();
  x.fillStyle = '#2a2220'; x.beginPath(); x.arc(42, -5, 2, 0, TAU); x.arc(27, -10, 1.6, 0, TAU); x.fill();
  x.fillStyle = '#e8a6a0'; x.beginPath(); x.arc(24, -6, 2.4, 0, TAU); x.fill();
  x.restore();
}
function cat(x, cx, by, s, col = '#2a2628', eye = '#d9c25a') {
  x.save(); x.translate(cx, by); x.scale(s, s); x.fillStyle = col;
  x.beginPath(); x.ellipse(0, -20, 15, 21, 0, 0, TAU); x.fill();
  x.beginPath(); x.arc(0, -46, 12, 0, TAU); x.fill();
  x.beginPath(); x.moveTo(-11, -50); x.lineTo(-10, -64); x.lineTo(-3, -56); x.moveTo(11, -50); x.lineTo(10, -64); x.lineTo(3, -56); x.fill();
  x.strokeStyle = col; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(12, -6); x.bezierCurveTo(32, -4, 34, -28, 24, -36); x.stroke();
  x.fillStyle = eye; x.beginPath(); x.ellipse(-5, -47, 2.6, 2, 0, 0, TAU); x.ellipse(5, -47, 2.6, 2, 0, 0, TAU); x.fill();
  x.fillStyle = '#111'; x.fillRect(-5.5, -49, 1, 4); x.fillRect(4.5, -49, 1, 4);
  x.restore();
}
function cow(x, cx, by, s, flip = 1) {
  x.save(); x.translate(cx, by); x.scale(s * flip, s);
  x.fillStyle = '#f4efe6'; x.beginPath(); x.ellipse(0, -24, 30, 15, 0, 0, TAU); x.fill();
  x.fillStyle = '#3a3230'; for (const [px, py, rx, ry] of [[-10, -28, 9, 7], [12, -20, 7, 6], [-22, -18, 5, 5], [6, -34, 6, 4]]) { x.beginPath(); x.ellipse(px, py, rx, ry, 0.3, 0, TAU); x.fill(); }
  x.fillStyle = '#f4efe6'; for (const lx of [-22, -12, 14, 22]) x.fillRect(lx - 2.5, -14, 5, 14);
  x.fillStyle = '#3a3230'; for (const lx of [-22, -12, 14, 22]) x.fillRect(lx - 2.5, -3, 5, 3);
  x.fillStyle = '#f4efe6'; x.beginPath(); x.ellipse(34, -30, 9, 11, 0.4, 0, TAU); x.fill();
  x.fillStyle = '#e8b8ac'; x.beginPath(); x.ellipse(38, -22, 6, 4.5, 0.3, 0, TAU); x.fill();
  x.fillStyle = '#3a3230'; x.beginPath(); x.ellipse(28, -40, 5, 2.5, -0.5, 0, TAU); x.ellipse(40, -40, 5, 2.5, 0.5, 0, TAU); x.fill(); x.beginPath(); x.arc(33, -33, 1.4, 0, TAU); x.fill();
  x.strokeStyle = '#3a3230'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-30, -26); x.quadraticCurveTo(-36, -18, -34, -8); x.stroke();
  x.restore();
}
function cottage(x, cx, by, s, wall = '#efe2c8', roof = '#7a5a40', trim = '#6a5038') {
  x.save(); x.translate(cx, by); x.scale(s, s);
  x.fillStyle = wall; x.fillRect(-50, -46, 100, 46);
  x.fillStyle = roof; x.beginPath(); x.moveTo(-60, -42); x.quadraticCurveTo(-30, -92, 0, -94); x.quadraticCurveTo(30, -92, 60, -42); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(0,0,0,0.15)'; x.lineWidth = 1; for (let k = 1; k < 5; k++) { x.beginPath(); x.moveTo(-58 + k * 4, -42 - k * 10); x.lineTo(58 - k * 4, -42 - k * 10); x.stroke(); }
  x.fillStyle = '#8a7a70'; x.fillRect(26, -100, 10, 26);
  x.fillStyle = trim; x.fillRect(-9, -30, 18, 30); x.fillStyle = '#c9a24e'; x.beginPath(); x.arc(5, -15, 1.4, 0, TAU); x.fill();
  for (const wx of [-36, 22]) { x.fillStyle = '#f6dc9a'; x.fillRect(wx, -34, 14, 13); x.strokeStyle = trim; x.lineWidth = 1.5; x.strokeRect(wx, -34, 14, 13); x.beginPath(); x.moveTo(wx + 7, -34); x.lineTo(wx + 7, -21); x.moveTo(wx, -27.5); x.lineTo(wx + 14, -27.5); x.stroke(); }
  x.fillStyle = '#f6dc9a'; x.beginPath(); x.arc(0, -62, 6, 0, TAU); x.fill(); x.strokeStyle = trim; x.stroke();
  x.restore();
}
function beehive(x, cx, by, s) {
  x.save(); x.translate(cx, by); x.scale(s, s);
  const cols = ['#d9a441', '#c8922e', '#e0b052', '#c08a2a', '#d4a03c'];
  for (let k = 0; k < 6; k++) { const ww = 34 - k * k * 0.9 - k * 1.5, y = -k * 13; x.fillStyle = cols[k % 5]; x.beginPath(); x.ellipse(0, y - 6, ww, 8, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(90,60,20,0.4)'; x.lineWidth = 1; x.stroke(); }
  x.fillStyle = '#3a2a1a'; x.beginPath(); x.ellipse(0, -6, 7, 5, 0, Math.PI, 0); x.fill();
  x.fillStyle = '#7a5a3a'; x.fillRect(-40, 0, 80, 5);
  x.restore();
}
function bee(x, cx, cy, s, rot = 0) {
  x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
  x.fillStyle = 'rgba(255,255,255,0.75)'; x.beginPath(); x.ellipse(-3, -6, 5, 7, -0.4, 0, TAU); x.ellipse(3, -6, 5, 7, 0.4, 0, TAU); x.fill();
  x.fillStyle = '#e8b830'; x.beginPath(); x.ellipse(0, 0, 8, 5.5, 0, 0, TAU); x.fill();
  x.fillStyle = '#2a2220'; x.fillRect(-3, -5, 2.2, 10); x.fillRect(2, -5, 2.2, 10); x.beginPath(); x.arc(-8, 0, 3, 0, TAU); x.fill();
  x.restore();
}
function strawberry(x, cx, cy, s) {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  x.fillStyle = '#d63a3a'; x.beginPath(); x.moveTo(0, 14); x.bezierCurveTo(-13, 4, -11, -9, 0, -8); x.bezierCurveTo(11, -9, 13, 4, 0, 14); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.ellipse(-4, -2, 2.5, 4, 0.3, 0, TAU); x.fill();
  x.fillStyle = '#f6e27a'; for (let i = 0; i < 9; i++) x.fillRect(-6 + (i % 3) * 5 + (i > 5 ? 1 : 0), -3 + Math.floor(i / 3) * 5, 1.2, 1.4);
  x.fillStyle = '#4f7a3a'; for (let k = 0; k < 5; k++) leaf(x, 0, -8, 7, 2.6, -1.2 + k * 0.6, '#4f7a3a');
  x.restore();
}
function fairy(x, cx, cy, s, dress = '#e8a6b8', wing = 'rgba(210,235,250,0.55)', hair = '#c98a4a') {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  for (const m of [-1, 1]) { x.save(); x.scale(m, 1); x.fillStyle = wing; x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 0.8;
    x.beginPath(); x.ellipse(18, -26, 13, 24, 0.55, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.ellipse(15, 0, 9, 15, -0.5, 0, TAU); x.fill(); x.stroke(); x.restore(); }
  x.fillStyle = dress; x.beginPath(); x.moveTo(-4, -18); x.lineTo(4, -18); x.lineTo(14, 18); x.quadraticCurveTo(7, 14, 4, 20); x.quadraticCurveTo(0, 15, -4, 20); x.quadraticCurveTo(-7, 14, -14, 18); x.closePath(); x.fill();
  x.fillStyle = '#f2d2bc'; x.fillRect(-1.6, 18, 1.6, 10); x.fillRect(1, 18, 1.6, 9);
  x.strokeStyle = '#f2d2bc'; x.lineWidth = 2; x.beginPath(); x.moveTo(-3, -14); x.lineTo(-14, -26); x.moveTo(3, -14); x.lineTo(12, -6); x.stroke();
  x.fillStyle = hair; x.beginPath(); x.arc(0, -25, 7.5, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-7, -25); x.quadraticCurveTo(-10, -12, -5, -10); x.lineTo(-3, -22); x.fill();
  x.fillStyle = '#f2d2bc'; x.beginPath(); x.arc(0.8, -24, 5.5, 0, TAU); x.fill();
  x.fillStyle = '#3a2a22'; x.beginPath(); x.arc(-1, -24.5, 0.8, 0, TAU); x.arc(2.8, -24.5, 0.8, 0, TAU); x.fill();
  x.fillStyle = 'rgba(230,140,140,0.6)'; x.beginPath(); x.arc(-2, -22.5, 1.2, 0, TAU); x.arc(4, -22.5, 1.2, 0, TAU); x.fill();
  x.fillStyle = '#f4c64a'; star5(x, -15, -28, 3.5, '#fff1a8');   // Zauberstab-Stern
  glow(x, -15, -28, 12, 'rgba(255,240,170,0.6)');
  x.fillStyle = '#e8b0a8'; flower(x, -4, -31, 3, '#f6f0e4', '#e8a6b8');
  x.restore();
}
function firefly(x, cx, cy, r) { glow(x, cx, cy, r * 6, 'rgba(230,255,150,0.55)'); x.fillStyle = '#fbffd0'; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
function fernFrond(x, ox, oy, len, rot, col, col2 = col, n = 22) {
  x.save(); x.translate(ox, oy); x.rotate(rot);
  x.strokeStyle = col; x.lineWidth = Math.max(1, len / 140); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-len * 0.04, -len * 0.5, 0, -len); x.stroke();
  for (let i = 1; i < n; i++) { const t = i / n, y = -t * len, l = len * 0.14 * Math.sin(t * Math.PI) + len * 0.02; for (const s of [-1, 1]) leaf(x, -Math.sin(t * 3) * len * 0.015, y, l, l * 0.13, s * (1.2 - t * 0.3), i % 2 ? col : col2); }
  x.restore();
}
function monsteraLeaf(x, cx, cy, s, rot, col = '#2f6a46', vein = '#4f8a5c', bg = '#f1ede3') {
  x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
  x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(115, -35, 125, -205, 0, -232); x.bezierCurveTo(-125, -205, -115, -35, 0, 0); x.fill();
  x.fillStyle = bg;
  for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) {
    const y0 = -30 - i * 34; x.beginPath(); x.moveTo(sd * 30, y0 + 4); x.quadraticCurveTo(sd * 80, y0 - 6, sd * 130, y0 - 14); x.lineTo(sd * 130, y0 - 2); x.quadraticCurveTo(sd * 80, y0 + 8, sd * 30, y0 + 9); x.fill();
    if (i > 0 && i < 5) { x.beginPath(); x.ellipse(sd * 22, y0 - 14, 4, 8, sd * 0.7, 0, TAU); x.fill(); }
  }
  x.strokeStyle = vein; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 40); x.lineTo(0, -225); x.stroke();
  x.restore();
}
function cactusShape(x, cx, by, hh, ww, col, arms = 2) {
  x.fillStyle = col; const r = ww / 2;
  x.beginPath(); x.moveTo(cx - r, by); x.lineTo(cx - r, by - hh + r); x.arc(cx, by - hh + r, r, Math.PI, 0); x.lineTo(cx + r, by); x.fill();
  for (let k = 0; k < arms; k++) { const s = k % 2 ? 1 : -1, ay = by - hh * (0.45 + k * 0.12), ah = hh * 0.32; x.fillRect(cx + s * r - (s < 0 ? r * 0.9 : 0), ay - r * 0.35, r * 0.9, r * 0.7); x.beginPath(); x.moveTo(cx + s * r * 1.5 - r * 0.38, ay); x.lineTo(cx + s * r * 1.5 - r * 0.38, ay - ah + r * 0.38); x.arc(cx + s * r * 1.5, ay - ah + r * 0.38, r * 0.38, Math.PI, 0); x.lineTo(cx + s * r * 1.5 + r * 0.38, ay); x.fill(); }
  x.strokeStyle = 'rgba(0,0,0,0.15)'; x.lineWidth = 1; for (const dx of [-0.45, 0, 0.45]) { x.beginPath(); x.moveTo(cx + dx * r, by); x.lineTo(cx + dx * r, by - hh + r * 0.6); x.stroke(); }
}
function pot(x, cx, by, ww, hh, col, rim) { x.fillStyle = col; x.beginPath(); x.moveTo(cx - ww / 2, by - hh); x.lineTo(cx + ww / 2, by - hh); x.lineTo(cx + ww * 0.38, by); x.lineTo(cx - ww * 0.38, by); x.fill(); x.fillStyle = rim; x.fillRect(cx - ww * 0.54, by - hh - hh * 0.2, ww * 1.08, hh * 0.24); }
function ornamentCorners(x, w, h, col, inset = 14, s = 10) {
  x.strokeStyle = col; x.lineWidth = 1;
  for (const [cx, cy, sx, sy] of [[inset, inset, 1, 1], [w - inset, inset, -1, 1], [inset, h - inset, 1, -1], [w - inset, h - inset, -1, -1]]) { x.beginPath(); x.moveTo(cx, cy + sy * s * 2); x.quadraticCurveTo(cx, cy, cx + sx * s * 2, cy); x.stroke(); x.beginPath(); x.arc(cx + sx * s * 0.8, cy + sy * s * 0.8, s * 0.35, 0, TAU); x.stroke(); }
}
const hexs = (n) => '#' + n.toString(16).padStart(6, '0');

// ================================================================ MOTIVE
// draw(x, w, h): w×h = logische Größe (Hochformat ≈ 256×320, Querformat ≈ 320×240, rund = quadratisch); alles relativ zu w/h gezeichnet.
export const ART = {
  // ---------------- Goth
  mondschloss: { name: 'Mondschloss', group: 'goth', land: true, draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#0f1322'], [0.6, '#29304a'], [1, '#3a3550']]);
    stars(x, w, h, 140, 31, '#fff8e1', 0.7);
    moon(x, w * 0.7, h * 0.28, h * 0.14);
    cloud(x, w * 0.58, h * 0.36, h * 0.05, 'rgba(70,74,100,0.7)'); cloud(x, w * 0.2, h * 0.22, h * 0.04, 'rgba(60,64,90,0.6)');
    // Hügel
    x.fillStyle = '#1b1c2a'; x.beginPath(); x.moveTo(0, h * 0.78); x.quadraticCurveTo(w * 0.3, h * 0.6, w * 0.55, h * 0.68); x.quadraticCurveTo(w * 0.8, h * 0.74, w, h * 0.66); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    // Schloss
    const cx = w * 0.38, by = h * 0.66, s = h / 240, dark = '#101119';
    x.fillStyle = dark;
    const tower = (tx, tw, th, roof) => { x.fillRect(tx - tw / 2, by - th, tw, th); x.beginPath(); x.moveTo(tx - tw * 0.65, by - th); x.lineTo(tx, by - th - roof); x.lineTo(tx + tw * 0.65, by - th); x.fill(); };
    x.fillRect(cx - 50 * s, by - 50 * s, 100 * s, 50 * s);
    for (let k = 0; k < 10; k++) x.fillRect(cx - 50 * s + k * 10 * s, by - 56 * s, 6 * s, 6 * s);
    tower(cx - 50 * s, 18 * s, 80 * s, 30 * s); tower(cx + 50 * s, 18 * s, 72 * s, 28 * s); tower(cx, 24 * s, 110 * s, 40 * s); tower(cx - 22 * s, 12 * s, 66 * s, 22 * s); tower(cx + 26 * s, 12 * s, 84 * s, 24 * s);
    x.fillStyle = '#f2c86a';
    for (const [wx, wy] of [[-50, 60], [50, 52], [0, 90], [0, 70], [-22, 48], [26, 64], [-34, 28], [12, 26], [36, 30]]) { glow(x, cx + wx * s, by - wy * s, 6 * s, 'rgba(255,200,110,0.5)'); x.fillStyle = '#f6cf78'; x.beginPath(); x.moveTo(cx + wx * s - 2 * s, by - wy * s + 4 * s); x.lineTo(cx + wx * s - 2 * s, by - wy * s - 1 * s); x.arc(cx + wx * s, by - wy * s - 1 * s, 2 * s, Math.PI, 0); x.lineTo(cx + wx * s + 2 * s, by - wy * s + 4 * s); x.fill(); }
    // Fledermäuse & kahle Bäume
    for (const [bx, by2, bs] of [[0.62, 0.45, 0.35], [0.7, 0.5, 0.25], [0.78, 0.42, 0.3]]) bat(x, w * bx, h * by2, bs * s);
    x.strokeStyle = '#0c0c12'; x.lineCap = 'round';
    const bare = (tx, ty, len, a, d) => { if (d <= 0) return; const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len; x.lineWidth = d * 1.4 * s; x.beginPath(); x.moveTo(tx, ty); x.lineTo(ex, ey); x.stroke(); bare(ex, ey, len * 0.7, a - 0.45, d - 1); bare(ex, ey, len * 0.65, a + 0.4, d - 1); };
    bare(w * 0.9, h, 46 * s, -1.6, 5); bare(w * 0.06, h, 40 * s, -1.45, 5);
    x.fillStyle = '#0d0e15'; x.fillRect(0, h * 0.94, w, h * 0.06);
  } },
  rabenast: { name: 'Raben auf dem Ast', group: 'goth', draw: (x, w, h) => {
    paper(x, w, h, '#e9e1d0', 32, 0.06);
    rgrad(x, w * 0.6, h * 0.3, 10, h * 0.6, [[0, 'rgba(255,250,235,0.6)'], [1, 'rgba(0,0,0,0)']], w, h);
    moon(x, w * 0.62, h * 0.26, w * 0.18, '#f3ead2', 'rgba(255,240,200,0.0)');
    x.strokeStyle = '#1d1a18'; x.lineCap = 'round';
    x.lineWidth = w * 0.035; x.beginPath(); x.moveTo(-5, h * 0.62); x.bezierCurveTo(w * 0.3, h * 0.58, w * 0.6, h * 0.66, w + 5, h * 0.55); x.stroke();
    x.lineWidth = w * 0.015; x.beginPath(); x.moveTo(w * 0.35, h * 0.6); x.quadraticCurveTo(w * 0.42, h * 0.7, w * 0.5, h * 0.8); x.moveTo(w * 0.75, h * 0.62); x.lineTo(w * 0.85, h * 0.45); x.moveTo(w * 0.15, h * 0.6); x.lineTo(w * 0.08, h * 0.5); x.stroke();
    for (const [lx, ly, a] of [[0.5, 0.8, 0.5], [0.85, 0.45, -0.3], [0.08, 0.5, -0.8], [0.45, 0.72, 2.4]]) leaf(x, w * lx, h * ly, w * 0.06, w * 0.02, a, '#1d1a18');
    raven(x, w * 0.3, h * 0.53, w / 200, '#141216', 1); raven(x, w * 0.66, h * 0.55, w / 240, '#141216', -1);
    raven(x, w * 0.5, h * 0.2, w / 520, '#1d1a18', 1);
    label(x, w, h, '— Nevermore —', '#4a3f33', w / 20);
    frameLine(x, w, h, '#8a7a64', w * 0.04);
  } },
  schwarzrosen: { name: 'Schwarze Rosen', group: 'goth', draw: (x, w, h) => {
    rgrad(x, w / 2, h * 0.45, 10, Math.max(w, h) * 0.75, [[0, '#2b2422'], [1, '#0c0b0b']], w, h);
    const r = rnd(41), s = Math.min(w, h) / 256;
    for (let i = 0; i < 22; i++) leaf(x, w / 2 + (r() - 0.5) * w * 0.6, h * 0.55 + (r() - 0.5) * h * 0.4, (34 + r() * 26) * s, 12 * s, r() * TAU, ['#22301f', '#2e3f2a', '#1a2418'][i % 3], 'rgba(0,0,0,0.4)');
    for (const [rx, ry, rr, c1, c2] of [[0.5, 0.42, 42, '#2a0d14', '#4a1622'], [0.3, 0.58, 32, '#3a0f1a', '#5a1a28'], [0.7, 0.6, 34, '#1e0a10', '#3e1420'], [0.48, 0.72, 26, '#4a1622', '#6a2030'], [0.28, 0.32, 20, '#1e0a10', '#3a0f1a'], [0.74, 0.34, 22, '#3a0f1a', '#5a1a28']]) rose(x, w * rx, h * ry, rr * s, c1, c2);
    for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(201,162,78,0.8)'; x.beginPath(); x.arc(w / 2 + (r() - 0.5) * w * 0.8, h * 0.2 + r() * h * 0.7, 1 + r() * 1.5, 0, TAU); x.fill(); }
    moth(x, w * 0.8, h * 0.16, s * 0.35, '#6a5a4a', '#8a7660');
  } },
  mottentafel: { name: 'Nachtfalter-Tafel', group: 'goth', draw: (x, w, h) => {
    paper(x, w, h, '#1d1b1f', 33, 0.07);
    frameLine(x, w, h, 'rgba(201,162,78,0.75)', w * 0.04);
    const cols = [['#6a5a4a', '#8a7660', '#c9a24e'], ['#8a8070', '#b0a088', '#e6d6b0'], ['#4a3a4a', '#7a5a6a', '#d9b0c0'], ['#7a6a3a', '#a8904a', '#3a2a1a'], ['#9aa0a8', '#c4c8cc', '#5a6a7a'], ['#5a3a2a', '#9a6a3a', '#e8c070']];
    const names = ['A. atropos', 'S. pavonia', 'C. nupta', 'L. quercus', 'A. luna', 'D. elpenor'];
    const nx = 2, ny = 3;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, cx = w * (0.28 + i * 0.44), cy = h * (0.2 + j * 0.29), c = cols[k];
      moth(x, cx, cy, w / 300, c[0], c[1], c[2]);
      caps(x, cx, cy + h * 0.1, names[k], '#c9b98e', w / 26);
    }
    caps(x, w / 2, h * 0.06 + 6, 'LEPIDOPTERA NOCTURNA', '#c9a24e', w / 22);
  } },
  kerzen: { name: 'Kerzenstillleben', group: 'goth', land: true, draw: (x, w, h) => {
    rgrad(x, w * 0.5, h * 0.4, 10, w * 0.7, [[0, '#3c3226'], [1, '#0d0b09']], w, h);
    x.fillStyle = '#20180f'; x.fillRect(0, h * 0.74, w, h * 0.26);
    const s = h / 240;
    // Kerzenleuchter
    x.fillStyle = '#b08a3e'; x.fillRect(w * 0.3 - 22 * s, h * 0.74 - 4 * s, 44 * s, 4 * s); x.fillRect(w * 0.3 - 3 * s, h * 0.74 - 40 * s, 6 * s, 36 * s);
    x.fillRect(w * 0.3 - 40 * s, h * 0.74 - 44 * s, 80 * s, 4 * s);
    for (const dx of [-36, 0, 36]) { x.fillStyle = '#b08a3e'; x.fillRect(w * 0.3 + dx * s - 6 * s, h * 0.74 - 50 * s, 12 * s, 6 * s); candle(x, w * 0.3 + dx * s, h * 0.74 - 50 * s, (dx ? 50 : 66) * s, 9 * s); }
    // Bücher, Schädel-los: Totenkopf ist zu düster → Uhr & Rosen & Tintenfass
    x.fillStyle = '#5b2a2a'; x.fillRect(w * 0.52, h * 0.74 - 16 * s, 90 * s, 16 * s); x.fillStyle = '#2f3a4a'; x.fillRect(w * 0.54, h * 0.74 - 30 * s, 80 * s, 14 * s); x.fillStyle = '#d8ccb2'; x.fillRect(w * 0.545, h * 0.74 - 18 * s, 78 * s, 2 * s);
    x.fillStyle = '#c9a24e'; x.font = `${8 * s}px Georgia`; x.fillText('POE', w * 0.6, h * 0.74 - 20 * s);
    // Taschenuhr
    x.strokeStyle = '#c9a24e'; x.lineWidth = 2 * s; x.beginPath(); x.arc(w * 0.66, h * 0.74 - 48 * s, 14 * s, 0, TAU); x.stroke(); x.fillStyle = '#efe6cf'; x.fill();
    x.strokeStyle = '#2a2220'; x.lineWidth = 1.2 * s; x.beginPath(); x.moveTo(w * 0.66, h * 0.74 - 48 * s); x.lineTo(w * 0.66, h * 0.74 - 58 * s); x.moveTo(w * 0.66, h * 0.74 - 48 * s); x.lineTo(w * 0.66 + 7 * s, h * 0.74 - 46 * s); x.stroke();
    // Rosen & Tintenfass
    for (const [rx, c] of [[0.82, '#5a1424'], [0.86, '#7a2232'], [0.79, '#3a0f1a']]) rose(x, w * rx, h * 0.74 - 6 * s, 9 * s, c, '#8a2a3a');
    leaf(x, w * 0.9, h * 0.74 - 2 * s, 16 * s, 5 * s, 1.2, '#2f4030');
    x.fillStyle = '#1a1a22'; x.fillRect(w * 0.12 - 8 * s, h * 0.74 - 16 * s, 16 * s, 16 * s); x.strokeStyle = '#efe6cf'; x.lineWidth = 1.2 * s; x.beginPath(); x.moveTo(w * 0.12, h * 0.74 - 16 * s); x.quadraticCurveTo(w * 0.1, h * 0.74 - 50 * s, w * 0.05, h * 0.74 - 70 * s); x.stroke();
    x.fillStyle = 'rgba(255,220,150,0.08)'; x.fillRect(0, 0, w, h);
  } },
  fledermaus: { name: 'Fledermäuse im Vollmond', group: 'goth', draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#1a1426'], [1, '#3a2440']]);
    stars(x, w, h, 90, 34);
    moon(x, w / 2, h * 0.45, Math.min(w, h) * 0.3, '#f4e6c4', 'rgba(255,230,180,0.25)');
    const s = Math.min(w, h) / 256, r = rnd(35);
    for (let i = 0; i < 9; i++) bat(x, w * (0.2 + r() * 0.6), h * (0.25 + r() * 0.45), (0.5 + r() * 0.6) * s);
    x.fillStyle = '#0e0b12'; x.beginPath(); x.moveTo(0, h); x.lineTo(0, h * 0.84); for (let k = 0; k <= 12; k++) x.lineTo(w * k / 12, h * (0.84 - (k % 2 ? 0.05 : 0) - (k === 6 ? 0.12 : 0))); x.lineTo(w, h); x.fill();
  } },
  tarot: { name: 'Tarotkarte „Der Mond“', group: 'goth', draw: (x, w, h) => {
    paper(x, w, h, '#efe4cc', 36, 0.06);
    x.fillStyle = '#1e2240'; x.fillRect(w * 0.08, h * 0.06, w * 0.84, h * 0.88);
    x.strokeStyle = '#c9a24e'; x.lineWidth = 2; x.strokeRect(w * 0.1, h * 0.075, w * 0.8, h * 0.85); x.lineWidth = 0.8; x.strokeRect(w * 0.12, h * 0.09, w * 0.76, h * 0.82);
    stars(x, w, h * 0.6, 60, 37, '#f6e7b0');
    // Mond mit Gesicht und Strahlen
    const cx = w / 2, cy = h * 0.3, R = w * 0.17;
    x.strokeStyle = '#d9b860'; x.lineWidth = 1.5; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; x.beginPath(); x.moveTo(cx + Math.cos(a) * R * 1.15, cy + Math.sin(a) * R * 1.15); x.lineTo(cx + Math.cos(a) * R * (k % 2 ? 1.45 : 1.65), cy + Math.sin(a) * R * (k % 2 ? 1.45 : 1.65)); x.stroke(); }
    x.fillStyle = '#f2d88a'; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
    x.fillStyle = '#1e2240'; x.beginPath(); x.arc(cx + R * 0.45, cy - R * 0.1, R * 0.88, 0, TAU); x.fill();
    x.strokeStyle = '#8a6a2a'; x.lineWidth = 1.2; x.beginPath(); x.arc(cx - R * 0.55, cy - R * 0.2, R * 0.12, 0.2, Math.PI - 0.2); x.stroke(); x.beginPath(); x.arc(cx - R * 0.5, cy + R * 0.35, R * 0.15, 0.3, Math.PI - 0.3); x.stroke();
    // Tropfen, Türme, Weg, Wölfe
    for (let k = 0; k < 7; k++) { x.fillStyle = '#d9b860'; const dx = cx + (k - 3) * w * 0.07, dy = cy + R * 1.9 + (k % 2) * 6; x.beginPath(); x.moveTo(dx, dy - 5); x.quadraticCurveTo(dx + 3, dy, dx, dy + 3); x.quadraticCurveTo(dx - 3, dy, dx, dy - 5); x.fill(); }
    for (const tx of [0.22, 0.78]) { x.fillStyle = '#2f3560'; x.fillRect(w * tx - w * 0.05, h * 0.52, w * 0.1, h * 0.22); x.beginPath(); x.moveTo(w * tx - w * 0.065, h * 0.52); x.lineTo(w * tx, h * 0.47); x.lineTo(w * tx + w * 0.065, h * 0.52); x.fill(); x.fillStyle = '#f2d88a'; x.fillRect(w * tx - 2, h * 0.56, 4, 7); }
    x.fillStyle = '#3a6a8a'; x.fillRect(w * 0.12, h * 0.78, w * 0.76, h * 0.13);
    x.fillStyle = '#c9a26a'; x.beginPath(); x.moveTo(cx - 3, h * 0.55); x.quadraticCurveTo(cx + w * 0.12, h * 0.68, cx - w * 0.04, h * 0.78); x.lineTo(cx + w * 0.06, h * 0.78); x.quadraticCurveTo(cx + w * 0.2, h * 0.66, cx + 3, h * 0.55); x.fill();
    x.fillStyle = '#d6c4a4'; for (const s of [-1, 1]) { const wx = cx + s * w * 0.22, wy = h * 0.76; x.beginPath(); x.moveTo(wx - 10, wy); x.lineTo(wx - 8, wy - 14); x.lineTo(wx - 4, wy - 22); x.lineTo(wx - 1, wy - 30); x.lineTo(wx + 2, wy - 22); x.lineTo(wx + 8, wy - 12); x.lineTo(wx + 10, wy); x.fill(); }
    x.fillStyle = '#efe4cc'; x.fillRect(w * 0.12, h * 0.82, w * 0.76, h * 0.07);
    caps(x, cx, h * 0.87, 'XVIII · LA LUNE', '#1e2240', w / 18);
  } },
  apotheke: { name: 'Apothekerflaschen', group: 'goth', draw: (x, w, h) => {
    paper(x, w, h, '#2a2420', 38, 0.06);
    x.fillStyle = '#3a2e24'; x.fillRect(0, h * 0.42, w, h * 0.03); x.fillRect(0, h * 0.82, w, h * 0.03);
    const bottle = (cx, by, bw, bh, col, lab, shape) => {
      x.fillStyle = col; x.globalAlpha = 0.9;
      if (shape === 0) { x.beginPath(); x.moveTo(cx - bw / 2, by); x.lineTo(cx - bw / 2, by - bh * 0.6); x.quadraticCurveTo(cx - bw / 2, by - bh * 0.75, cx - bw * 0.15, by - bh * 0.8); x.lineTo(cx - bw * 0.15, by - bh); x.lineTo(cx + bw * 0.15, by - bh); x.lineTo(cx + bw * 0.15, by - bh * 0.8); x.quadraticCurveTo(cx + bw / 2, by - bh * 0.75, cx + bw / 2, by - bh * 0.6); x.lineTo(cx + bw / 2, by); x.fill(); }
      else { x.beginPath(); x.arc(cx, by - bw / 2, bw / 2, 0, TAU); x.fill(); x.fillRect(cx - bw * 0.12, by - bh, bw * 0.24, bh - bw * 0.8); }
      x.globalAlpha = 1; x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(cx - bw * 0.35, by - bh * 0.55, bw * 0.08, bh * 0.35);
      x.fillStyle = '#6a4a2a'; x.fillRect(cx - bw * 0.17, by - bh - bh * 0.1, bw * 0.34, bh * 0.1);
      x.fillStyle = '#e9dcc0'; x.fillRect(cx - bw * 0.36, by - bh * 0.42, bw * 0.72, bh * 0.2); x.strokeStyle = '#2a2220'; x.lineWidth = 0.6; x.strokeRect(cx - bw * 0.33, by - bh * 0.4, bw * 0.66, bh * 0.16);
      caps(x, cx, by - bh * 0.29, lab, '#3a1a1a', Math.max(5, bw * 0.12));
    };
    bottle(w * 0.2, h * 0.42, w * 0.22, h * 0.3, '#3a6a4a', 'BELLADONNA', 0); bottle(w * 0.5, h * 0.42, w * 0.2, h * 0.26, '#6a2232', 'ROSA NOX', 1); bottle(w * 0.8, h * 0.42, w * 0.2, h * 0.33, '#2a3a6a', 'LUNARIA', 0);
    bottle(w * 0.24, h * 0.82, w * 0.24, h * 0.27, '#8a5a2a', 'AMBRA', 1); bottle(w * 0.56, h * 0.82, w * 0.2, h * 0.32, '#4a2a5a', 'NOCTURNA', 0); bottle(w * 0.82, h * 0.82, w * 0.16, h * 0.22, '#2a2a2a', 'CORVUS', 1);
    caps(x, w / 2, h * 0.08, 'APOTHECA', '#c9a24e', w / 14);
    ornamentCorners(x, w, h, 'rgba(201,162,78,0.7)', w * 0.05, w * 0.03);
  } },
  // ---------------- Whimsy
  hasentee: { name: 'Hase beim Tee', group: 'whimsy', draw: (x, w, h) => {
    paper(x, w, h, '#f4ece0', 40);
    rgrad(x, w / 2, h * 0.45, 10, w * 0.55, [[0, 'rgba(232,190,190,0.45)'], [1, 'rgba(0,0,0,0)']], w, h);
    const s = Math.min(w, h * 0.8) / 256;
    x.fillStyle = '#e9d6c0'; x.beginPath(); x.ellipse(w / 2, h * 0.8, w * 0.42, h * 0.05, 0, 0, TAU); x.fill();
    rabbit(x, w * 0.42, h * 0.78, s * 1.5);
    teacup(x, w * 0.68, h * 0.74, s * 0.9, '#f8f2ea', '#d98a9a');
    // Dampf
    x.strokeStyle = 'rgba(160,140,120,0.6)'; x.lineWidth = 1.4 * s; for (const dx of [-6, 4]) { x.beginPath(); x.moveTo(w * 0.68 + dx * s, h * 0.7); x.bezierCurveTo(w * 0.68 + (dx - 8) * s, h * 0.65, w * 0.68 + (dx + 8) * s, h * 0.61, w * 0.68 + dx * s, h * 0.56); x.stroke(); }
    for (let i = 0; i < 8; i++) flower(x, w * (0.12 + i * 0.11), h * 0.9 + (i % 2) * 6, 5 * s, ['#e8a6b8', '#f6efe4', '#b9a3d8'][i % 3], '#f2c94c');
    x.strokeStyle = '#c9a26a'; x.lineWidth = 1; x.beginPath(); x.ellipse(w / 2, h * 0.45, w * 0.42, h * 0.42, 0, 0, TAU); x.stroke();
    label(x, w, h, 'Tea for Two', '#7a5a4a', w / 20, h * 0.08 + w / 20);
  } },
  fuchsschirm: { name: 'Fuchs mit Regenschirm', group: 'whimsy', draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#c9d6dc'], [1, '#eae2d4']]);
    const r = rnd(42); x.strokeStyle = 'rgba(110,130,150,0.5)'; x.lineWidth = 1;
    for (let i = 0; i < 90; i++) { const px = r() * w, py = r() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 3, py + 9); x.stroke(); }
    x.fillStyle = '#8fa070'; x.beginPath(); x.ellipse(w / 2, h * 0.92, w * 0.7, h * 0.1, 0, 0, TAU); x.fill();
    const s = Math.min(w, h * 0.8) / 256;
    fox(x, w * 0.6, h * 0.86, s * 2);
    // Schirm
    const ux = w * 0.38, uy = h * 0.3, R = w * 0.3;
    x.strokeStyle = '#3a2a22'; x.lineWidth = 2.5 * s; x.beginPath(); x.moveTo(ux, uy); x.lineTo(w * 0.42, h * 0.7); x.arc(w * 0.42 + 6 * s, h * 0.7, 6 * s, Math.PI, 0, true); x.stroke();
    x.fillStyle = '#c8642e'; x.beginPath(); x.ellipse(w * 0.43, h * 0.68, 6 * s, 9 * s, 0.3, 0, TAU); x.fill();   // Pfote am Griff
    x.fillStyle = '#d9707e'; x.beginPath(); x.moveTo(ux - R, uy + R * 0.25); x.quadraticCurveTo(ux - R, uy - R * 0.7, ux, uy - R * 0.72); x.quadraticCurveTo(ux + R, uy - R * 0.7, ux + R, uy + R * 0.25);
    for (let k = 4; k >= 0; k--) x.quadraticCurveTo(ux - R + (k + 0.5) * R * 0.4, uy + R * 0.05, ux - R + k * R * 0.4, uy + R * 0.25); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(ux + (r() - 0.5) * R * 1.6, uy - r() * R * 0.5, 2 * s, 0, TAU); x.fill(); }
    for (let i = 0; i < 6; i++) { x.fillStyle = ['#e8a6b8', '#f6efe4', '#f2c94c'][i % 3]; flower(x, w * (0.1 + i * 0.16), h * 0.95, 4 * s, x.fillStyle, '#c9822e'); }
  } },
  ballons: { name: 'Heißluftballons', group: 'whimsy', land: true, draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#a8c6dc'], [0.7, '#f1e2cf'], [1, '#f4d7c0']]);
    cloud(x, w * 0.2, h * 0.3, h * 0.06); cloud(x, w * 0.8, h * 0.18, h * 0.05); cloud(x, w * 0.55, h * 0.55, h * 0.04, 'rgba(255,255,255,0.7)');
    x.fillStyle = '#9ab08a'; x.beginPath(); x.moveTo(0, h * 0.85); x.quadraticCurveTo(w * 0.3, h * 0.74, w * 0.6, h * 0.84); x.quadraticCurveTo(w * 0.8, h * 0.9, w, h * 0.8); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    x.fillStyle = '#7f9a6c'; x.beginPath(); x.moveTo(0, h * 0.92); x.quadraticCurveTo(w * 0.5, h * 0.84, w, h * 0.94); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    const s = h / 240;
    balloon(x, w * 0.3, h * 0.38, 30 * s, '#d9707e', '#f3e2cf'); balloon(x, w * 0.62, h * 0.28, 24 * s, '#e9b04e', '#7a9cc6');
    balloon(x, w * 0.82, h * 0.48, 16 * s, '#8fae80', '#f3e2cf'); balloon(x, w * 0.12, h * 0.16, 12 * s, '#b9a3d8', '#f6efe4'); balloon(x, w * 0.48, h * 0.62, 9 * s, '#c8642e', '#f3e2cf');
    for (let i = 0; i < 3; i++) { x.strokeStyle = '#5a5a6a'; x.lineWidth = 1; const bx = w * (0.68 + i * 0.04), by = h * (0.12 + i * 0.02); x.beginPath(); x.moveTo(bx - 4, by); x.quadraticCurveTo(bx, by - 3, bx + 4, by); x.stroke(); }
  } },
  tassenturm: { name: 'Teetassen-Turm', group: 'whimsy', draw: (x, w, h) => {
    paper(x, w, h, '#eef0ea', 43);
    rgrad(x, w / 2, h / 2, 10, w * 0.6, [[0, 'rgba(255,255,255,0.4)'], [1, 'rgba(0,0,0,0)']], w, h);
    const s = Math.min(w / 256, h / 320);
    const cups = [['#f8f2ea', '#d98a9a'], ['#e7eef4', '#6f8fcc'], ['#f6ebe0', '#8fae80'], ['#f3e8f2', '#b9a3d8'], ['#fbf3e0', '#e9b04e']];
    cups.forEach(([b, d], i) => teacup(x, w / 2 + Math.sin(i * 1.7) * 8 * s, h * 0.85 - i * 46 * s, s * (1.25 - i * 0.07), b, d));
    x.fillStyle = '#c9a24e'; x.beginPath(); x.ellipse(w / 2, h * 0.86 + 12 * s, 60 * s, 6 * s, 0, 0, TAU); x.fill();
    teacup(x, w * 0.22, h * 0.86, s * 0.5, '#f8f2ea', '#d98a9a'); strawberry(x, w * 0.8, h * 0.88, s * 0.9); strawberry(x, w * 0.86, h * 0.9, s * 0.7);
    label(x, w, h, 'Mad Tea Party', '#7a5a4a', w / 18, h * 0.07 + 8);
  } },
  mondkatze: { name: 'Katze auf dem Mond', group: 'whimsy', draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#1f2a4a'], [1, '#3a3a6a']]);
    stars(x, w, h, 100, 44);
    const r = rnd(45); for (let i = 0; i < 9; i++) star5(x, r() * w, r() * h, 2.5 + r() * 3, '#f6dd8a');
    const cx = w * 0.5, cy = h * 0.58, R = Math.min(w, h) * 0.3;
    glow(x, cx, cy, R * 1.8, 'rgba(255,230,160,0.3)');
    crescent(x, cx, cy, R, '#f6dd8a');
    x.fillStyle = 'rgba(200,160,80,0.35)'; x.beginPath(); x.arc(cx - R * 0.6, cy + R * 0.2, R * 0.1, 0, TAU); x.arc(cx - R * 0.45, cy - R * 0.45, R * 0.07, 0, TAU); x.fill();
    cat(x, cx - R * 0.55, cy - R * 0.62, R / 75, '#1d1a20', '#f6dd8a');
    x.strokeStyle = '#f6dd8a'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx + R * 0.4, 0); x.lineTo(cx + R * 0.4, h * 0.2); x.stroke(); star5(x, cx + R * 0.4, h * 0.2 + 6, 6, '#f6dd8a');
  } },
  igelpilz: { name: 'Igel unterm Pilz', group: 'whimsy', draw: (x, w, h) => {
    paper(x, w, h, '#f2ebdc', 46);
    rgrad(x, w / 2, h * 0.7, 10, w * 0.6, [[0, 'rgba(160,190,120,0.4)'], [1, 'rgba(0,0,0,0)']], w, h);
    const s = Math.min(w, h) / 256;
    x.fillStyle = '#9ab07a'; x.beginPath(); x.ellipse(w / 2, h * 0.8, w * 0.4, h * 0.06, 0, 0, TAU); x.fill();
    mushroom(x, w * 0.64, h * 0.8, 90 * s, 120 * s, '#c23b2e', true);
    hedgehog(x, w * 0.26, h * 0.81, s * 1.55);
    grassTufts(x, w, h * 0.76, h * 0.08, 50, 47);
    for (const [fx, c] of [[0.18, '#f6efe4'], [0.82, '#e8a6b8'], [0.76, '#f6efe4']]) flower(x, w * fx, h * 0.8, 5 * s, c, '#f2c94c');
    x.strokeStyle = '#9a7a5a'; x.lineWidth = 1; x.beginPath(); x.arc(w / 2, h / 2, Math.min(w, h) * 0.46, 0, TAU); x.stroke();
  } },
  eulenbuecher: { name: 'Eule auf Bücherstapel', group: 'whimsy', draw: (x, w, h) => {
    paper(x, w, h, '#efe6d4', 48);
    const s = Math.min(w / 256, h / 320), cx = w / 2, by = h * 0.86;
    const books = [['#5b2a2a', 150], ['#2f4a3a', 136], ['#24324f', 142], ['#8a6a3a', 120]];
    let y = by; books.forEach(([c, bw], i) => { x.fillStyle = c; x.fillRect(cx - bw * s / 2 + (i % 2 ? 6 : -4) * s, y - 22 * s, bw * s, 22 * s); x.fillStyle = '#e8dcc0'; x.fillRect(cx - bw * s / 2 + (i % 2 ? 6 : -4) * s + bw * s - 6 * s, y - 20 * s, 4 * s, 18 * s); x.fillStyle = '#c9a24e'; x.fillRect(cx - 30 * s + (i % 2 ? 6 : -4) * s, y - 13 * s, 40 * s, 2 * s); y -= 22 * s; });
    // Eule
    x.save(); x.translate(cx, y); x.scale(s, s);
    x.fillStyle = '#8a6a4a'; x.beginPath(); x.ellipse(0, -38, 30, 38, 0, 0, TAU); x.fill();
    x.fillStyle = '#d9c4a0'; x.beginPath(); x.ellipse(0, -28, 18, 24, 0, 0, TAU); x.fill();
    x.strokeStyle = '#a88a64'; x.lineWidth = 1.2; for (let k = 0; k < 4; k++) for (let i = -1; i <= 1; i++) { x.beginPath(); x.arc(i * 8, -38 + k * 9, 3.5, 0.3, Math.PI - 0.3); x.stroke(); }
    x.fillStyle = '#8a6a4a'; x.beginPath(); x.moveTo(-26, -66); x.lineTo(-20, -84); x.lineTo(-8, -70); x.lineTo(8, -70); x.lineTo(20, -84); x.lineTo(26, -66); x.fill();
    for (const ex of [-11, 11]) { x.fillStyle = '#f2e6c8'; x.beginPath(); x.arc(ex, -58, 10, 0, TAU); x.fill(); x.fillStyle = '#e8a43a'; x.beginPath(); x.arc(ex, -58, 6, 0, TAU); x.fill(); x.fillStyle = '#1a1414'; x.beginPath(); x.arc(ex, -58, 3.2, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - 1.5, -59.5, 1, 0, TAU); x.fill(); }
    x.fillStyle = '#d9a43a'; x.beginPath(); x.moveTo(-3, -50); x.lineTo(3, -50); x.lineTo(0, -43); x.fill();
    // Brille
    x.strokeStyle = '#c9a24e'; x.lineWidth = 1.4; x.beginPath(); x.arc(-11, -58, 11, 0, TAU); x.moveTo(22, -58); x.arc(11, -58, 11, 0, TAU); x.stroke();
    x.restore();
    stars(x, w, h * 0.4, 20, 49, 'rgba(201,162,78,0.7)');
    label(x, w, h, 'Ex Libris', '#5a4a3a', w / 18, h * 0.08 + 6);
  } },
  // ---------------- Feenwelt
  fee: { name: 'Fee im Zauberwald', group: 'fee', draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#1f3a34'], [0.5, '#2f5246'], [1, '#18261f']]);
    const r = rnd(50);
    for (let i = 0; i < 7; i++) { x.fillStyle = `rgba(10,24,18,${0.4 + r() * 0.4})`; const tx = r() * w; x.fillRect(tx, 0, 8 + r() * 18, h); }
    rgrad(x, w * 0.5, h * 0.45, 5, w * 0.5, [[0, 'rgba(230,255,200,0.45)'], [1, 'rgba(0,0,0,0)']], w, h);
    for (let i = 0; i < 40; i++) firefly(x, r() * w, r() * h * 0.85, 0.8 + r() * 1.4);
    x.fillStyle = '#2a3a24'; x.beginPath(); x.ellipse(w / 2, h * 0.95, w * 0.7, h * 0.12, 0, 0, TAU); x.fill();
    for (let i = 0; i < 7; i++) fernFrond(x, w * (0.05 + i * 0.15), h, h * (0.18 + r() * 0.1), (r() - 0.5) * 1.2, '#3f6a3a', '#4f7a44', 14);
    const s = Math.min(w / 256, h / 320);
    mushroom(x, w * 0.2, h * 0.9, 34 * s, 46 * s, '#c23b2e'); mushroom(x, w * 0.82, h * 0.92, 24 * s, 32 * s, '#d8a05a', false);
    fairy(x, w * 0.5, h * 0.44, s * 2.2, '#e8a6b8', 'rgba(210,240,250,0.5)', '#e0b060');
    for (let i = 0; i < 18; i++) { const a = r() * TAU, d = 30 + r() * 50; x.fillStyle = 'rgba(255,245,190,0.9)'; x.beginPath(); x.arc(w * 0.5 + Math.cos(a) * d * s - 30 * s, h * 0.38 + Math.sin(a) * d * 0.5 * s, 1 + r(), 0, TAU); x.fill(); }
  } },
  pilzkreis: { name: 'Pilzkreis bei Nacht', group: 'fee', land: true, draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#14182c'], [0.55, '#28364a'], [0.56, '#22362a'], [1, '#162418']]);
    stars(x, w, h, 120, 51, '#fff8e1', 0.5);
    moon(x, w * 0.8, h * 0.17, h * 0.07);
    for (let i = 0; i < 9; i++) pine(x, w * (i / 8), h * 0.56, h * (0.1 + (i % 3) * 0.03), '#101a16');
    const cx = w / 2, cy = h * 0.76, rx = w * 0.3, ry = h * 0.11, s = h / 240;
    glow(x, cx, cy, rx * 1.1, 'rgba(180,255,200,0.18)');
    const shrooms = [];
    for (let k = 0; k < 13; k++) { const a = k / 13 * TAU; shrooms.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, k]); }
    shrooms.sort((a, b) => a[1] - b[1]).forEach(([mx, my, k]) => { const sc = (0.7 + (my - cy + ry) / (2 * ry) * 0.6) * s; glow(x, mx, my - 10 * sc, 16 * sc, 'rgba(255,220,150,0.35)'); mushroom(x, mx, my, 16 * sc, 22 * sc, k % 3 ? '#c23b2e' : '#e0b070', k % 3 !== 0); });
    const r = rnd(52); for (let i = 0; i < 50; i++) firefly(x, cx + (r() - 0.5) * w * 0.8, h * 0.4 + r() * h * 0.45, 0.6 + r() * 1.1);
    fairy(x, cx, cy - ry * 1.6, s * 0.8, '#b9a3d8', 'rgba(220,240,255,0.5)', '#e0b060');
    grassTufts(x, w, h * 0.86, h * 0.14, 120, 53, ['#2f4a2a', '#3a5a32', '#24381f']);
  } },
  gluehwuermchen: { name: 'Glühwürmchenwald', group: 'fee', land: true, draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#0f1c1c'], [0.7, '#1e3a32'], [1, '#14241c']]);
    const r = rnd(54);
    for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 8; i++) { const tx = r() * w, tw = (6 + layer * 6 + r() * 6) * h / 240; x.fillStyle = ['#1a3330', '#14292a', '#0c1a18'][layer]; x.fillRect(tx, 0, tw, h); x.fillRect(tx - tw, h * 0.92, tw * 3, h * 0.08); }
    rgrad(x, w * 0.5, h * 0.8, 10, w * 0.5, [[0, 'rgba(160,220,150,0.25)'], [1, 'rgba(0,0,0,0)']], w, h);
    x.fillStyle = '#2a4a34'; x.beginPath(); x.moveTo(0, h * 0.86); x.quadraticCurveTo(w * 0.5, h * 0.8, w, h * 0.88); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    // Pfad
    x.fillStyle = 'rgba(200,190,150,0.35)'; x.beginPath(); x.moveTo(w * 0.42, h); x.quadraticCurveTo(w * 0.5, h * 0.88, w * 0.52, h * 0.82); x.lineTo(w * 0.55, h * 0.82); x.quadraticCurveTo(w * 0.6, h * 0.9, w * 0.62, h); x.fill();
    for (let i = 0; i < 110; i++) firefly(x, r() * w, h * 0.15 + r() * h * 0.75, 0.5 + r() * 1.3);
    const s = h / 240; for (const [mx, c] of [[0.2, '#c23b2e'], [0.25, '#e0b070'], [0.78, '#c23b2e']]) mushroom(x, w * mx, h * 0.9, 12 * s, 16 * s, c, c === '#c23b2e');
    // kleine Laterne am Baum
    x.fillStyle = '#2a2a2a'; x.fillRect(w * 0.7, h * 0.5, 2, 18 * s); glow(x, w * 0.7 + 1, h * 0.5 + 24 * s, 22 * s, 'rgba(255,200,110,0.6)'); x.fillStyle = '#f6cf78'; x.fillRect(w * 0.7 - 4 * s, h * 0.5 + 18 * s, 10 * s, 12 * s);
  } },
  feenhaus: { name: 'Feenhaus im Baumstumpf', group: 'fee', draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#c9dcc6'], [1, '#e8e0c8']]);
    const s = Math.min(w, h) / 256, cx = w / 2, by = h * 0.86;
    rgrad(x, cx, by - 80 * s, 10, 160 * s, [[0, 'rgba(255,250,210,0.6)'], [1, 'rgba(0,0,0,0)']], w, h);
    x.fillStyle = '#8fae70'; x.beginPath(); x.ellipse(cx, by, w * 0.48, h * 0.08, 0, 0, TAU); x.fill();
    // Stumpf
    x.fillStyle = '#7a5a40'; x.beginPath(); x.moveTo(cx - 60 * s, by); x.quadraticCurveTo(cx - 52 * s, by - 60 * s, cx - 46 * s, by - 120 * s); x.lineTo(cx + 46 * s, by - 120 * s); x.quadraticCurveTo(cx + 52 * s, by - 60 * s, cx + 60 * s, by); x.fill();
    x.fillStyle = '#7a5a40'; x.beginPath(); x.moveTo(cx - 60 * s, by); x.quadraticCurveTo(cx - 80 * s, by - 2 * s, cx - 90 * s, by + 6 * s); x.lineTo(cx - 50 * s, by + 4 * s); x.moveTo(cx + 60 * s, by); x.quadraticCurveTo(cx + 84 * s, by - 2 * s, cx + 92 * s, by + 8 * s); x.lineTo(cx + 50 * s, by + 4 * s); x.fill();
    x.strokeStyle = '#5a4030'; x.lineWidth = 1.4 * s; for (const dx of [-36, -14, 10, 32]) { x.beginPath(); x.moveTo(cx + dx * s, by - 4 * s); x.quadraticCurveTo(cx + (dx + 4) * s, by - 60 * s, cx + dx * 0.9 * s, by - 116 * s); x.stroke(); }
    x.fillStyle = '#c9a882'; x.beginPath(); x.ellipse(cx, by - 120 * s, 46 * s, 10 * s, 0, 0, TAU); x.fill(); x.strokeStyle = '#9a7a5a'; for (let k = 1; k < 4; k++) { x.beginPath(); x.ellipse(cx, by - 120 * s, 46 * s * k / 4, 10 * s * k / 4, 0, 0, TAU); x.stroke(); }
    // Pilzdach
    mushroom(x, cx + 10 * s, by - 118 * s, 6 * s, 130 * s, '#c23b2e', true);
    // Tür & Fenster
    x.fillStyle = '#4a3020'; x.beginPath(); x.moveTo(cx - 14 * s, by); x.lineTo(cx - 14 * s, by - 34 * s); x.arc(cx, by - 34 * s, 14 * s, Math.PI, 0); x.lineTo(cx + 14 * s, by); x.fill();
    x.fillStyle = '#c9a24e'; x.beginPath(); x.arc(cx + 8 * s, by - 20 * s, 2 * s, 0, TAU); x.fill();
    for (const [wx, wy] of [[-28, -78], [26, -66]]) { glow(x, cx + wx * s, by + wy * s, 16 * s, 'rgba(255,210,120,0.5)'); x.fillStyle = '#f6cf78'; x.beginPath(); x.arc(cx + wx * s, by + wy * s, 8 * s, 0, TAU); x.fill(); x.strokeStyle = '#4a3020'; x.lineWidth = 2 * s; x.stroke(); x.beginPath(); x.moveTo(cx + wx * s - 8 * s, by + wy * s); x.lineTo(cx + wx * s + 8 * s, by + wy * s); x.moveTo(cx + wx * s, by + wy * s - 8 * s); x.lineTo(cx + wx * s, by + wy * s + 8 * s); x.stroke(); }
    // Weg aus Steinen, Blumen
    x.fillStyle = '#d8cbb0'; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(cx + Math.sin(k) * 10 * s, by + 6 * s + k * 8 * s, (8 + k * 2) * s, 3 * s, 0, 0, TAU); x.fill(); }
    for (let i = 0; i < 12; i++) flower(x, cx + (i - 6) * 18 * s + (i % 2) * 6 * s, by - 2 * s + (i % 3) * 5 * s, 4 * s, ['#f6efe4', '#e8a6b8', '#b9a3d8', '#f2c94c'][i % 4], '#f2c94c');
    const r = rnd(55); for (let i = 0; i < 14; i++) firefly(x, cx + (r() - 0.5) * w * 0.8, h * 0.15 + r() * h * 0.4, 0.8 + r());
  } },
  libellen: { name: 'Libellen & Feenflügel', group: 'fee', draw: (x, w, h) => {
    paper(x, w, h, '#eef0e8', 56);
    const s = Math.min(w / 256, h / 320);
    const dragonfly = (cx, cy, sc, rot, body) => {
      x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(sc, sc);
      for (const [wy, ww, a] of [[-6, 46, -0.15], [4, 40, 0.2]]) for (const m of [-1, 1]) { x.save(); x.scale(m, 1); x.fillStyle = 'rgba(170,210,230,0.45)'; x.strokeStyle = 'rgba(70,100,120,0.8)'; x.lineWidth = 0.7; x.beginPath(); x.ellipse(ww * 0.55, wy, ww * 0.55, 7, a, 0, TAU); x.fill(); x.stroke(); for (let k = 1; k < 6; k++) { x.beginPath(); x.moveTo(ww * 0.12 * k, wy - 5); x.lineTo(ww * 0.12 * k + 4, wy + 5); x.stroke(); } x.restore(); }
      x.fillStyle = body; x.beginPath(); x.ellipse(0, -8, 4, 6, 0, 0, TAU); x.fill(); for (let k = 0; k < 9; k++) { x.beginPath(); x.ellipse(0, 2 + k * 6, 2.6 - k * 0.12, 3.4, 0, 0, TAU); x.fill(); }
      x.fillStyle = '#1a2a3a'; x.beginPath(); x.arc(-3, -14, 2.6, 0, TAU); x.arc(3, -14, 2.6, 0, TAU); x.fill();
      x.restore();
    };
    dragonfly(w * 0.5, h * 0.32, s * 1.6, 0.1, '#2a6a7a'); dragonfly(w * 0.28, h * 0.66, s * 1.0, -0.6, '#5a7a3a'); dragonfly(w * 0.74, h * 0.7, s * 0.9, 0.7, '#7a4a6a');
    for (const [cx, cy, sc] of [[0.18, 0.18, 1], [0.82, 0.2, 0.8], [0.5, 0.86, 0.9]]) flower(x, w * cx, h * cy, 6 * s * sc, '#d9c4e0', '#e9c46a');
    label(x, w, h, 'Anax imperator · Calopteryx virgo', '#5a6a6a', w / 26);
    frameLine(x, w, h, '#9aa69a', w * 0.04);
  } },
  // ---------------- Cottagecore
  gartencottage: { name: 'Cottage im Blumengarten', group: 'cottage', land: true, draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#9cbcd6'], [0.6, '#eadfc6'], [1, '#e2d4b6']]);
    cloud(x, w * 0.2, h * 0.16, h * 0.05); cloud(x, w * 0.75, h * 0.12, h * 0.04);
    x.fillStyle = '#9ab07a'; x.beginPath(); x.moveTo(0, h * 0.55); x.quadraticCurveTo(w * 0.5, h * 0.48, w, h * 0.56); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    const s = h / 240;
    tree(x, w * 0.12, h * 0.6, 40 * s); tree(x, w * 0.88, h * 0.58, 34 * s, '#5a4636', '#5a7a44', '#6f8f52');
    cottage(x, w * 0.52, h * 0.66, 0.9 * s);
    // Rosen am Haus
    const r = rnd(57);
    for (let i = 0; i < 30; i++) { const a = r(); x.fillStyle = ['#4f6b3a', '#5f7f48'][i % 2]; x.beginPath(); x.arc(w * 0.52 + (a < 0.5 ? -1 : 1) * (40 + r() * 16) * s, h * 0.66 - r() * 50 * s, (5 + r() * 4) * s, 0, TAU); x.fill(); }
    for (let i = 0; i < 24; i++) { x.fillStyle = ['#e48ea0', '#f3c1c9', '#d9536a'][i % 3]; x.beginPath(); x.arc(w * 0.52 + (r() < 0.5 ? -1 : 1) * (40 + r() * 16) * s, h * 0.66 - r() * 50 * s, 2.5 * s, 0, TAU); x.fill(); }
    // Zaun
    x.fillStyle = '#f4efe4'; for (let k = 0; k < 22; k++) { const fx = k * w / 21; x.fillRect(fx - 2 * s, h * 0.72, 4 * s, 18 * s); x.beginPath(); x.moveTo(fx - 2 * s, h * 0.72); x.lineTo(fx, h * 0.72 - 4 * s); x.lineTo(fx + 2 * s, h * 0.72); x.fill(); } x.fillRect(0, h * 0.75, w, 2.5 * s); x.fillRect(0, h * 0.8, w, 2.5 * s);
    // Blumenbeet
    for (let i = 0; i < 160; i++) { const fy = h * 0.82 + r() * h * 0.18; x.strokeStyle = '#5b7a40'; x.lineWidth = 1; x.beginPath(); x.moveTo(r() * w, fy + 8 * s); x.stroke(); flower(x, r() * w, fy, (2 + r() * 2) * s, ['#e48ea0', '#f6efe4', '#b9a3d8', '#f2c94c', '#d9536a', '#7d9fd6'][i % 6], '#f2c94c'); }
    x.fillStyle = '#d8c7a6'; x.beginPath(); x.moveTo(w * 0.47, h); x.quadraticCurveTo(w * 0.5, h * 0.8, w * 0.505, h * 0.66); x.lineTo(w * 0.535, h * 0.66); x.quadraticCurveTo(w * 0.56, h * 0.8, w * 0.6, h); x.fill();
  } },
  mohnwiese: { name: 'Mohnwiese', group: 'cottage', land: true, draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#a9c4d8'], [0.45, '#efe2c8'], [0.46, '#b4bf88'], [1, '#6f8a48']]);
    cloud(x, w * 0.3, h * 0.15, h * 0.05); cloud(x, w * 0.7, h * 0.2, h * 0.035);
    x.fillStyle = '#93a4a8'; x.beginPath(); x.moveTo(0, h * 0.46); x.quadraticCurveTo(w * 0.25, h * 0.36, w * 0.5, h * 0.44); x.quadraticCurveTo(w * 0.75, h * 0.38, w, h * 0.46); x.fill();
    tree(x, w * 0.82, h * 0.47, 14 * h / 240, '#5a4636', '#6a8050', '#7a9060');
    const r = rnd(58);
    for (let i = 0; i < 520; i++) {
      const t = Math.pow(r(), 1.3), y = h * 0.47 + t * h * 0.53, sz = (0.6 + t * 5) * h / 240, fx = r() * w;
      if (r() < 0.45) { x.strokeStyle = r() < 0.5 ? '#5b7a40' : '#86a05a'; x.lineWidth = 0.8 + t; x.beginPath(); x.moveTo(fx, y + sz * 3); x.lineTo(fx + (r() - 0.5) * 4, y - sz); x.stroke(); continue; }
      const col = r() < 0.72 ? '#d22e2e' : r() < 0.5 ? '#f6efe4' : '#7a8ad8';
      x.strokeStyle = '#4a6a34'; x.lineWidth = 0.6 + t * 0.6; x.beginPath(); x.moveTo(fx, y); x.lineTo(fx + (r() - 0.5) * 3, y + sz * 4); x.stroke();
      x.fillStyle = col; x.beginPath(); x.ellipse(fx, y, sz * 1.1, sz * 0.8, 0, 0, TAU); x.fill();
      if (col === '#d22e2e' && sz > 2.5) { x.fillStyle = 'rgba(120,10,10,0.5)'; x.beginPath(); x.arc(fx - sz * 0.3, y - sz * 0.1, sz * 0.5, 0, TAU); x.fill(); x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(fx, y, sz * 0.25, 0, TAU); x.fill(); }
    }
  } },
  picknick: { name: 'Picknick am See', group: 'cottage', land: true, draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#b3cde0'], [0.4, '#eee4d0'], [0.41, '#8eb0c0'], [0.52, '#a8c2c8'], [0.53, '#a4b880'], [1, '#7f9a5c']]);
    const s = h / 240;
    tree(x, w * 0.85, h * 0.6, 50 * s); tree(x, w * 0.08, h * 0.5, 22 * s, '#5a4636', '#6a8050', '#7a9060');
    x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 1; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(w * (0.1 + i * 0.1), h * (0.45 + (i % 3) * 0.02)); x.lineTo(w * (0.16 + i * 0.1), h * (0.45 + (i % 3) * 0.02)); x.stroke(); }
    // Decke (Vichy)
    x.save(); x.translate(w * 0.42, h * 0.78); x.transform(1, 0, -0.6, 0.45, 0, 0);
    const n = 8, cs = 14 * s; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? '#f6efe8' : (i % 2 ? '#d98a9a' : '#e8b8c0'); x.fillRect((i - n / 2) * cs, (j - n / 2) * cs, cs, cs); }
    x.restore();
    // Korb, Kanne, Erdbeeren, Brot
    x.fillStyle = '#b08a5a'; x.fillRect(w * 0.36, h * 0.68, 46 * s, 26 * s); x.strokeStyle = '#8a6a44'; x.lineWidth = 3 * s; x.beginPath(); x.arc(w * 0.36 + 23 * s, h * 0.68, 20 * s, Math.PI, 0); x.stroke();
    x.strokeStyle = '#8a6a44'; x.lineWidth = 1; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(w * 0.36, h * 0.68 + k * 5 * s); x.lineTo(w * 0.36 + 46 * s, h * 0.68 + k * 5 * s); x.stroke(); }
    x.fillStyle = '#f6efe8'; x.beginPath(); x.moveTo(w * 0.36 + 4 * s, h * 0.68); x.lineTo(w * 0.36 + 18 * s, h * 0.68 - 8 * s); x.lineTo(w * 0.36 + 30 * s, h * 0.68); x.fill();
    teacup(x, w * 0.56, h * 0.8, s * 0.45, '#f8f2ea', '#7d9fd6');
    for (const [fx, fy] of [[0.48, 0.84], [0.5, 0.86], [0.46, 0.86]]) strawberry(x, w * fx, h * fy, s * 0.5);
    x.fillStyle = '#d8a860'; x.beginPath(); x.ellipse(w * 0.3, h * 0.84, 20 * s, 8 * s, 0.2, 0, TAU); x.fill(); x.strokeStyle = '#a8783a'; x.beginPath(); for (let k = -1; k <= 1; k++) { x.moveTo(w * 0.3 + k * 8 * s - 3 * s, h * 0.84 - 5 * s); x.lineTo(w * 0.3 + k * 8 * s + 3 * s, h * 0.84 + 5 * s); } x.stroke();
    const r = rnd(59); for (let i = 0; i < 60; i++) flower(x, r() * w, h * 0.6 + r() * h * 0.4, (1.5 + r()) * s, ['#f6efe4', '#f2c94c', '#e8a6b8'][i % 3], '#f2c94c');
  } },
  kuehe: { name: 'Kühe auf der Weide', group: 'cottage', land: true, draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#a8c4da'], [0.5, '#efe6d2'], [0.51, '#a9bb7e'], [1, '#7a9654']]);
    cloud(x, w * 0.25, h * 0.15, h * 0.05); cloud(x, w * 0.68, h * 0.22, h * 0.04);
    x.fillStyle = '#93a878'; x.beginPath(); x.moveTo(0, h * 0.52); x.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.6, h * 0.5); x.quadraticCurveTo(w * 0.8, h * 0.54, w, h * 0.47); x.lineTo(w, h * 0.55); x.lineTo(0, h * 0.55); x.fill();
    const s = h / 240;
    tree(x, w * 0.78, h * 0.52, 26 * s);
    // kleiner Hof in der Ferne
    x.fillStyle = '#b8543a'; x.fillRect(w * 0.2, h * 0.44, 22 * s, 14 * s); x.fillStyle = '#6a4030'; x.beginPath(); x.moveTo(w * 0.2 - 3 * s, h * 0.44); x.lineTo(w * 0.2 + 11 * s, h * 0.44 - 10 * s); x.lineTo(w * 0.2 + 25 * s, h * 0.44); x.fill();
    cow(x, w * 0.32, h * 0.82, 1.2 * s); cow(x, w * 0.66, h * 0.72, 0.8 * s, -1); cow(x, w * 0.88, h * 0.9, 1.3 * s, -1);
    // Zaun
    x.strokeStyle = '#8a6a4a'; x.lineWidth = 2 * s; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(k * w / 8, h * 0.6); x.lineTo(k * w / 8, h * 0.66); x.stroke(); } x.lineWidth = 1.2 * s; x.beginPath(); x.moveTo(0, h * 0.61); x.lineTo(w, h * 0.61); x.moveTo(0, h * 0.635); x.lineTo(w, h * 0.635); x.stroke();
    const r = rnd(60); for (let i = 0; i < 90; i++) flower(x, r() * w, h * 0.68 + r() * h * 0.32, (1.2 + r() * 1.2) * s, ['#f6efe4', '#f2c94c', '#e8a6b8'][i % 3], '#f2c94c');
    grassTufts(x, w, h * 0.7, h * 0.3, 140, 61);
  } },
  bienenkorb: { name: 'Bienenkorb', group: 'cottage', draw: (x, w, h) => {
    paper(x, w, h, '#f4ecd8', 62);
    const s = Math.min(w, h) / 256, cx = w / 2, by = h * 0.78;
    rgrad(x, cx, by - 50 * s, 5, 140 * s, [[0, 'rgba(240,200,110,0.35)'], [1, 'rgba(0,0,0,0)']], w, h);
    // Lavendel
    for (let i = 0; i < 14; i++) { const lx = cx + (i - 7) * 16 * s; stem(x, lx, by + 8 * s, lx + (i % 3 - 1) * 6 * s, by - 50 * s - (i % 4) * 8 * s, 3, '#7a8a5a', 1.2 * s); for (let k = 0; k < 7; k++) { x.fillStyle = k % 2 ? '#9a86c8' : '#8a74b8'; x.beginPath(); x.ellipse(lx + (i % 3 - 1) * 6 * s * (1 - k / 10), by - 50 * s - (i % 4) * 8 * s + k * 5 * s, 2.6 * s, 3.6 * s, 0, 0, TAU); x.fill(); } }
    x.fillStyle = '#8a6a44'; x.fillRect(cx - 50 * s, by - 2 * s, 100 * s, 8 * s); x.fillRect(cx - 40 * s, by + 6 * s, 6 * s, 30 * s); x.fillRect(cx + 34 * s, by + 6 * s, 6 * s, 30 * s);
    beehive(x, cx, by - 2 * s, s * 1.2);
    const r = rnd(63); for (let i = 0; i < 8; i++) bee(x, cx + (r() - 0.5) * 180 * s, by - 60 * s - r() * 110 * s, s * 0.9, (r() - 0.5));
    x.strokeStyle = 'rgba(90,70,40,0.4)'; x.setLineDash([2, 3]); x.lineWidth = 1; x.beginPath(); x.moveTo(cx - 80 * s, by - 150 * s); x.bezierCurveTo(cx - 20 * s, by - 190 * s, cx + 30 * s, by - 100 * s, cx + 80 * s, by - 140 * s); x.stroke(); x.setLineDash([]);
    label(x, w, h, 'Apis mellifera', '#6a5a3a', w / 20);
  } },
  erdbeerkorb: { name: 'Erdbeerkörbchen', group: 'cottage', draw: (x, w, h) => {
    paper(x, w, h, '#f6efe4', 64);
    const s = Math.min(w / 256, h / 320), cx = w / 2, by = h * 0.78;
    // Vichy-Tuch
    x.save(); x.translate(cx, by + 4 * s); x.transform(1, 0, 0, 0.35, 0, 0); for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) if (i * i + j * j < 36) { x.fillStyle = (i + j) % 2 ? '#f6efe8' : '#e8a8b0'; x.fillRect(i * 14 * s, j * 14 * s, 14 * s, 14 * s); } x.restore();
    // Korb
    x.fillStyle = '#b8905a'; x.beginPath(); x.moveTo(cx - 70 * s, by - 50 * s); x.lineTo(cx + 70 * s, by - 50 * s); x.lineTo(cx + 54 * s, by); x.lineTo(cx - 54 * s, by); x.fill();
    x.strokeStyle = '#8a6a3a'; x.lineWidth = 1.2 * s; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(cx - 68 * s + k * 2.6 * s, by - 50 * s + k * 9 * s); x.lineTo(cx + 68 * s - k * 2.6 * s, by - 50 * s + k * 9 * s); x.stroke(); } for (let k = -6; k <= 6; k++) { x.beginPath(); x.moveTo(cx + k * 11 * s, by - 50 * s); x.lineTo(cx + k * 8.6 * s, by); x.stroke(); }
    x.strokeStyle = '#a07a44'; x.lineWidth = 5 * s; x.beginPath(); x.ellipse(cx, by - 50 * s, 72 * s, 80 * s, 0, Math.PI, 0); x.stroke();
    const r = rnd(65);
    for (let i = 0; i < 18; i++) strawberry(x, cx + (r() - 0.5) * 120 * s, by - 52 * s - r() * 14 * s, s * (1 + r() * 0.3));
    for (let i = 0; i < 4; i++) leaf(x, cx + (i - 1.5) * 34 * s, by - 56 * s, 22 * s, 9 * s, (i - 1.5) * 0.6, '#4f7a46', '#7fa86e');
    for (const [fx, fy] of [[0.2, 0.86], [0.82, 0.88], [0.72, 0.84]]) strawberry(x, w * fx, h * fy, s);
    flower(x, w * 0.16, h * 0.3, 8 * s, '#ffffff', '#f2c94c'); flower(x, w * 0.84, h * 0.24, 7 * s, '#ffffff', '#f2c94c');
    label(x, w, h, 'Fragaria', '#7a4a4a', w / 18, h * 0.12);
  } },
  kraeuter: { name: 'Kräutertafel', group: 'cottage', draw: (x, w, h) => {
    paper(x, w, h, '#efe7d2', 66);
    frameLine(x, w, h, '#8a7a5a', w * 0.04); frameLine(x, w, h, '#8a7a5a', w * 0.055, 0.5);
    const herbs = [['Salvia', '#8fa58a', 'salbei'], ['Rosmarinus', '#5f7a5a', 'nadel'], ['Thymus', '#6f8a5a', 'klein'], ['Lavandula', '#8a74b8', 'lav']];
    herbs.forEach(([n, col, kind], i) => {
      const cx = w * (i % 2 ? 0.7 : 0.3), by = h * (i < 2 ? 0.46 : 0.88), len = h * 0.3, s = w / 256;
      stem(x, cx, by - 10 * s, cx + 3 * s, by - len, 6 * s, '#6a5a3a', 1.2 * s);
      for (let k = 1; k < 9; k++) { const y = by - 10 * s - (len - 10 * s) * k / 9;
        if (kind === 'salbei') for (const sd of [-1, 1]) leaf(x, cx + 1, y, 22 * s, 7 * s, sd * 1.1, col, '#c0c8b0');
        else if (kind === 'nadel') for (const sd of [-1, 1]) leaf(x, cx + 1, y, 16 * s, 2 * s, sd * 0.9, col);
        else if (kind === 'klein') for (const sd of [-1, 1]) leaf(x, cx + 1, y, 8 * s, 3.5 * s, sd * 1.2, col);
        else { if (k > 4) { x.fillStyle = col; x.beginPath(); x.ellipse(cx + 2 * s, y, 3 * s, 4.5 * s, 0, 0, TAU); x.fill(); } else for (const sd of [-1, 1]) leaf(x, cx + 1, y, 14 * s, 2 * s, sd * 0.6, '#8a9a7a'); }
      }
      x.strokeStyle = '#c9a26a'; x.lineWidth = 2 * s; x.beginPath(); x.moveTo(cx - 6 * s, by - 16 * s); x.lineTo(cx + 8 * s, by - 20 * s); x.stroke();
      caps(x, cx, by, n, '#4a3f33', w / 22);
    });
    caps(x, w / 2, h * 0.06 + 6, 'HERBARIUM', '#6a5a3a', w / 16);
  } },
  // ---------------- Pflanzenwelt / Botanik
  monsteragross: { name: 'Monstera grande', group: 'botanik', draw: (x, w, h) => {
    paper(x, w, h, '#efeae0', 67);
    const s = Math.min(w / 256, h / 320);
    monsteraLeaf(x, w * 0.62, h * 0.95, s * 1.3, 0.35, '#2a5a3e', '#3f7a52', '#efeae0');
    monsteraLeaf(x, w * 0.33, h * 0.98, s * 1.0, -0.45, '#3a6e4a', '#5a8f62', '#efeae0');
    monsteraLeaf(x, w * 0.52, h, s * 0.65, -0.05, '#4f8a5a', '#6fa070', '#efeae0');
    label(x, w, h, 'Monstera deliciosa', '#3a4a3a', w / 20, h * 0.07 + 6);
  } },
  farntafel: { name: 'Farn-Tafel', group: 'botanik', draw: (x, w, h) => {
    paper(x, w, h, '#ece3cc', 68);
    frameLine(x, w, h, '#7a6a54', w * 0.04);
    fernFrond(x, w * 0.32, h * 0.9, h * 0.75, -0.18, '#4f6b3a', '#5f7f45', 24);
    fernFrond(x, w * 0.66, h * 0.9, h * 0.65, 0.2, '#5a7a40', '#6a8a4f', 22);
    // Einrollung (Fiddlehead)
    x.strokeStyle = '#5f7f45'; x.lineWidth = 2; x.beginPath(); for (let t = 0; t < 14; t += 0.1) { const r = 2 + t * 1.2; x.lineTo(w * 0.5 + Math.cos(t) * r, h * 0.84 - 30 - t * 2 + Math.sin(t) * r); } x.stroke();
    caps(x, w / 2, h * 0.08 + 4, 'FILICES', '#5a4a3a', w / 18);
    label(x, w, h, 'Dryopteris filix-mas  ·  Tab. VII', '#5a4a3a', w / 26);
  } },
  botaniktafel: { name: 'Botanische Tafel „Rosa canina“', group: 'botanik', draw: (x, w, h) => {
    paper(x, w, h, '#f1e9d6', 69);
    frameLine(x, w, h, '#7a6a54', w * 0.04);
    const s = w / 256, cx = w * 0.46;
    stem(x, cx, h * 0.9, cx + 10 * s, h * 0.18, 30 * s, '#5a6a3a', 2.4 * s);
    x.fillStyle = '#7a4a3a'; for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(cx + 6 * s + k * 1.2 * s, h * (0.8 - k * 0.09)); x.lineTo(cx + 12 * s, h * (0.79 - k * 0.09)); x.lineTo(cx + 6 * s, h * (0.785 - k * 0.09)); x.fill(); }
    for (const [ly, sd] of [[0.7, -1], [0.55, 1], [0.42, -1], [0.62, 1]]) { const lx = cx + 14 * s; for (let k = 0; k < 5; k++) leaf(x, lx + sd * k * 9 * s, h * ly - k * 4 * s, 20 * s, 7 * s, sd * (1.3 - k * 0.15), '#5f7f48', '#8aa870'); }
    for (const [fx, fy, r] of [[0.5, 0.22, 26], [0.7, 0.36, 18]]) { flower(x, w * fx, h * fy, r * s, '#f2b8c2', '#e9c46a'); x.fillStyle = 'rgba(200,80,110,0.35)'; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; x.beginPath(); x.ellipse(w * fx + Math.cos(a) * r * s * 0.35, h * fy + Math.sin(a) * r * s * 0.35, r * s * 0.18, r * s * 0.12, a, 0, TAU); x.fill(); } }
    for (const [hx, hy] of [[0.24, 0.5], [0.28, 0.56]]) { x.fillStyle = '#c8402e'; x.beginPath(); x.ellipse(w * hx, h * hy, 7 * s, 10 * s, 0.3, 0, TAU); x.fill(); x.fillStyle = '#3a2a1a'; x.fillRect(w * hx - 1, h * hy - 13 * s, 2, 4 * s); }
    // Detailstudien
    x.strokeStyle = '#7a6a54'; x.lineWidth = 0.8; x.beginPath(); x.arc(w * 0.78, h * 0.72, w * 0.1, 0, TAU); x.stroke(); flower(x, w * 0.78, h * 0.72, 12 * s, '#f6d6dc', '#e9c46a', 5, 0.6);
    caps(x, w * 0.78, h * 0.72 + w * 0.15, 'Fig. 2', '#5a4a3a', w / 28);
    label(x, w, h, 'Rosa canina L.', '#4a3f33', w / 20);
  } },
  kakteen: { name: 'Kakteen im Topf', group: 'botanik', draw: (x, w, h) => {
    paper(x, w, h, '#f3e9da', 70);
    x.fillStyle = '#e6c9b0'; x.beginPath(); x.arc(w * 0.7, h * 0.3, w * 0.2, 0, TAU); x.fill();
    const s = Math.min(w / 256, h / 320), by = h * 0.86;
    x.fillStyle = '#d9c6a8'; x.fillRect(0, by, w, h - by);
    cactusShape(x, w * 0.3, by - 40 * s, 120 * s, 30 * s, '#5f8a5a', 2); pot(x, w * 0.3, by, 56 * s, 40 * s, '#c96f4a', '#b45a3a');
    cactusShape(x, w * 0.62, by - 30 * s, 70 * s, 40 * s, '#7a9a6a', 0); pot(x, w * 0.62, by, 60 * s, 30 * s, '#f0ebe2', '#d8d0c4');
    x.fillStyle = '#e88aa8'; x.beginPath(); x.arc(w * 0.62, by - 100 * s, 7 * s, 0, TAU); x.fill(); flower(x, w * 0.62, by - 100 * s, 9 * s, '#f2a2ba', '#f2c94c', 7);
    // Kugelkaktus
    x.fillStyle = '#6f9a62'; x.beginPath(); x.arc(w * 0.85, by - 40 * s, 18 * s, 0, TAU); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.15)'; for (let k = -2; k <= 2; k++) { x.beginPath(); x.ellipse(w * 0.85, by - 40 * s, Math.abs(k) * 6 * s + 1, 18 * s, 0, 0, TAU); x.stroke(); }
    pot(x, w * 0.85, by, 40 * s, 24 * s, '#2a3a4a', '#3a4a5a');
    x.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 40; i++) { const r = rnd(71 + i); x.fillRect(w * 0.3 + (r() - 0.5) * 30 * s, by - 50 * s - r() * 100 * s, 1, 1); }
  } },
  palmblatt: { name: 'Palmenblätter', group: 'botanik', draw: (x, w, h) => {
    paper(x, w, h, '#f2ece2', 72);
    const s = Math.min(w / 256, h / 320);
    const palm = (ox, oy, len, rot, col) => { x.save(); x.translate(ox, oy); x.rotate(rot); x.strokeStyle = col; x.lineWidth = 2.5 * s; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * 0.1, -len * 0.5, 0, -len); x.stroke();
      for (let i = 2; i < 26; i++) { const t = i / 26, y = -t * len, l = len * 0.42 * Math.sin(t * Math.PI * 0.9 + 0.2); for (const sd of [-1, 1]) leaf(x, len * 0.1 * 2 * t * (1 - t), y, l, l * 0.06, sd * (0.55 + t * 0.4), col); } x.restore(); };
    palm(w * 0.5, h * 0.98, h * 0.8, -0.1, '#3f6a4a'); palm(w * 0.3, h, h * 0.55, -0.55, '#5a8a5e'); palm(w * 0.72, h, h * 0.6, 0.5, '#2f5a40');
    label(x, w, h, 'Phoenix canariensis', '#3a4a3a', w / 22, h * 0.07 + 6);
  } },
  pilztafel: { name: 'Pilz-Tafel', group: 'botanik', draw: (x, w, h) => {
    paper(x, w, h, '#efe5cf', 73);
    frameLine(x, w, h, '#7a6a54', w * 0.035);
    const s = w / 256;
    const items = [['Amanita muscaria', '#c23b2e', true, 50, 60], ['Boletus edulis', '#8a5a34', false, 46, 64], ['Cantharellus', '#e0a83a', false, 30, 40], ['Morchella', '#9a7a5a', false, 30, 50], ['Macrolepiota', '#cdb894', true, 62, 70], ['Coprinus', '#d6cab4', false, 24, 60]];
    items.forEach(([n, cap, dots, cw, hh], i) => {
      const cx = w * (0.28 + (i % 2) * 0.44), by = h * (0.35 + Math.floor(i / 2) * 0.28);
      if (n === 'Morchella') { x.fillStyle = '#efe4cc'; x.fillRect(cx - 6 * s, by - 20 * s, 12 * s, 20 * s); x.fillStyle = cap; x.beginPath(); x.ellipse(cx, by - 40 * s, 13 * s, 22 * s, 0, 0, TAU); x.fill(); x.fillStyle = '#5a4030'; for (let k = 0; k < 12; k++) { x.beginPath(); x.arc(cx + ((k % 3) - 1) * 7 * s, by - 52 * s + Math.floor(k / 3) * 9 * s, 2.4 * s, 0, TAU); x.fill(); } }
      else if (n === 'Coprinus') { x.fillStyle = '#efe4cc'; x.fillRect(cx - 3 * s, by - 30 * s, 6 * s, 30 * s); x.fillStyle = cap; x.beginPath(); x.ellipse(cx, by - 44 * s, 11 * s, 24 * s, 0, 0, TAU); x.fill(); x.strokeStyle = '#8a7a6a'; x.lineWidth = 1; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(cx - 8 * s, by - 60 * s + k * 8 * s); x.lineTo(cx + 8 * s, by - 58 * s + k * 8 * s); x.stroke(); } x.fillStyle = '#3a3030'; x.fillRect(cx - 11 * s, by - 24 * s, 22 * s, 3 * s); }
      else mushroom(x, cx, by, hh * 0.7 * s, cw * 1.15 * s, cap, dots, n === 'Boletus edulis' ? '#e2d2b0' : '#f3ead8');
      caps(x, cx, by + 14 * s, n, '#4a3f33', w / 26);
    });
    caps(x, w / 2, h * 0.08 + 4, 'FUNGI', '#5a4a3a', w / 16);
  } },
  schmetterlinge: { name: 'Schmetterlings-Tafel', group: 'botanik', draw: (x, w, h) => {
    paper(x, w, h, '#f3eee4', 74);
    frameLine(x, w, h, '#8a7a64', w * 0.04);
    const cols = [['#e9a23a', '#d9822a'], ['#4a7ac8', '#2a4a8a'], ['#e8c8d8', '#c88aa8'], ['#f2d84a', '#e9b830'], ['#8ab8a0', '#4a7a6a'], ['#c8402e', '#8a2a2a'], ['#b9a3d8', '#7a6aa8'], ['#f6efe4', '#d8c8a8'], ['#5a8ac8', '#e9a23a']];
    const ny = h > w * 1.1 ? 3 : 3, s = Math.min(w / 256, h / 320);
    cols.forEach(([c1, c2], i) => { const cx = w * (0.22 + (i % 3) * 0.28), cy = h * (0.22 + Math.floor(i / 3) * 0.28); butterfly(x, cx, cy, s * 0.82, c1, c2); x.fillStyle = '#6a5a4a'; x.font = `italic ${7 * s + 3}px Georgia`; x.textAlign = 'center'; x.fillText(`No. ${i + 1}`, cx, cy + 40 * s); });
    caps(x, w / 2, h * 0.08 + 4, 'PAPILIONES', '#5a4a3a', w / 18);
  } },
  ginkgo: { name: 'Ginkgo', group: 'botanik', draw: (x, w, h) => {
    paper(x, w, h, '#f2ecdc', 75);
    const s = Math.min(w, h) / 256;
    const g = (cx, cy, sc, rot, col) => { x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(sc, sc); x.strokeStyle = '#7a6a3a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 30); x.stroke(); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-22, -10, -38, -30, -32, -44); x.quadraticCurveTo(-16, -50, -2, -40); x.lineTo(0, -32); x.lineTo(2, -40); x.quadraticCurveTo(16, -50, 32, -44); x.bezierCurveTo(38, -30, 22, -10, 0, 0); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 0.6; for (let k = -5; k <= 5; k++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(k * 6, -44 + Math.abs(k) * 1.5); x.stroke(); } x.restore(); };
    const r = rnd(76); const cols = ['#d9b04a', '#e9c45a', '#c8a03a', '#9ab06a', '#e0b84e'];
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g(w / 2 + Math.cos(a) * 48 * s, h / 2 + Math.sin(a) * 48 * s, s * (0.62 + r() * 0.18), a + Math.PI / 2, cols[i % 5]); }
    g(w / 2, h / 2 + 10 * s, s * 0.95, 0, '#d9a83a');
  } },
  // zusätzliche Sets-Füllmotive
  sternbild: { name: 'Sternkarte', group: 'goth', draw: (x, w, h) => {
    vgrad(x, w, h, [[0, '#141a30'], [1, '#202848']]);
    stars(x, w, h, 120, 77);
    const r = rnd(78); const pts = []; for (let i = 0; i < 7; i++) pts.push([w * (0.15 + r() * 0.7), h * (0.15 + r() * 0.7)]);
    pts.sort((a, b) => a[0] - b[0]);
    x.strokeStyle = 'rgba(214,190,130,0.7)'; x.lineWidth = 0.8; x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke();
    pts.forEach(([px, py]) => star5(x, px, py, 4, '#f2dc9a'));
    x.strokeStyle = 'rgba(214,190,130,0.5)'; x.beginPath(); x.arc(w / 2, h / 2, Math.min(w, h) * 0.44, 0, TAU); x.stroke();
    caps(x, w / 2, h * 0.94, 'CYGNUS', '#d6be82', w / 20);
  } },
  wildblume: { name: 'Wildblumen-Studie', group: 'cottage', draw: (x, w, h) => {
    paper(x, w, h, '#f5efe2', 79);
    const s = Math.min(w / 256, h / 320), r = rnd(80);
    for (let i = 0; i < 9; i++) { const bx = w / 2 + (r() - 0.5) * 40 * s, tx = w / 2 + (r() - 0.5) * w * 0.7, ty = h * (0.15 + r() * 0.35); stem(x, bx, h * 0.9, tx, ty, (r() - 0.5) * 40 * s, '#6a8a4a', 1.3 * s); for (let k = 0; k < 2; k++) leaf(x, (bx + tx) / 2, (h * 0.9 + ty) / 2 + k * 20 * s, 18 * s, 4 * s, (r() - 0.5) * 2, '#6f8f52');
      const kind = i % 3; if (kind === 0) flower(x, tx, ty, 12 * s, '#f6efe4', '#f2c94c', 9); else if (kind === 1) flower(x, tx, ty, 10 * s, '#6f8fd8', '#f6efe4', 5); else { x.fillStyle = '#d22e2e'; x.beginPath(); x.ellipse(tx, ty, 10 * s, 8 * s, 0, 0, TAU); x.fill(); x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(tx, ty, 2.5 * s, 0, TAU); x.fill(); } }
    x.fillStyle = '#c9a26a'; x.fillRect(w / 2 - 14 * s, h * 0.86, 28 * s, 6 * s);
    label(x, w, h, 'Flora pratensis', '#5a4a3a', w / 20);
  } },
};
export const ART_IDS = Object.keys(ART);

// ================================================================ Material (gecacht pro Motiv, Seitenverhältnis und Auflösung)
const BASE = 320;
function artMat(id, aspect, k) {
  const a = Math.round(aspect * 20) / 20;
  const lw = a >= 1 ? BASE : Math.round(BASE * a), lh = a >= 1 ? Math.round(BASE / a) : BASE;
  const key = `art-${id}-${a}-${k}`;
  return cached(key, () => {
    const t = tex(key, () => canvas2d(lw * k, lh * k, (x) => { x.scale(k, k); ART[id].draw(x, lw, lh); }));
    t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.82 });
  });
}
// Auflösungsfaktor je nach Bildgröße (Meter)
const resK = (m) => Math.max(1, Math.min(4, Math.ceil(m * 2.6)));
const frameMat = (v) => (v.metal ? mat.metal(v) : mat.wood(v));
const mountMat = () => mat.matte(0xf6f1e8);
const darkMount = () => mat.matte(0x1d1b1e);

// ================================================================ Rahmen
// Eckige Rahmen: 'ornate' (profiliert mit Eckrosetten), 'slim' (schmal, breites Passepartout), 'gallery' (Kastenrahmen),
// 'leiste' (Hängeleiste oben/unten wie Schulwandkarte). Gibt die Außenmaße zurück.
function rectFrame(g, v, motif, style, W, Hh, x = 0, y = 0, opt = {}) {
  const fm = frameMat(v), p = new THREE.Group(); p.position.set(x, y, 0); g.add(p);
  const big = Math.max(W, Hh);
  if (style === 'leiste') {
    for (const sy of [-1, 1]) { const b = box(p, W + 0.04, 0.03, 0.025, fm, 0, sy * (Hh / 2 + 0.005), 0.016); b.castShadow = true; }
    mesh(G(`artpl${W.toFixed(3)}|${Hh.toFixed(3)}`, () => new THREE.PlaneGeometry(W, Hh)), artMat(motif, W / Hh, resK(big)), 0, 0, 0.008, p);
    if (opt.cord !== false) { const c = box(p, 0.004, 0.18, 0.004, mat.matte(0x7a6a54), 0, Hh / 2 + 0.1, 0.012); c.castShadow = false; }
    return { w: W + 0.04, h: Hh + 0.04 };
  }
  const F = style === 'slim' ? 0.022 : style === 'gallery' ? 0.035 : Math.min(0.085, 0.03 + big * 0.03);
  const D = style === 'slim' ? 0.025 : style === 'gallery' ? 0.045 : 0.05;
  const M = style === 'slim' || style === 'gallery' ? Math.min(W, Hh) * (opt.mat ?? 0.11) : 0.012;
  const R = style === 'slim' ? 0.003 : style === 'gallery' ? 0.004 : 0.012;
  for (const [bw, bh, bx, by] of [[W, F, 0, Hh / 2 - F / 2], [W, F, 0, -Hh / 2 + F / 2], [F, Hh - 2 * F, -W / 2 + F / 2, 0], [F, Hh - 2 * F, W / 2 - F / 2, 0]]) rbox(p, bw, bh, D, R, fm, bx, by, D / 2);
  if (style === 'ornate') {
    const t = F * 0.22;
    for (const [bw, bh, bx, by] of [[W - 2 * F, t, 0, Hh / 2 - F], [W - 2 * F, t, 0, -Hh / 2 + F], [t, Hh - 2 * F, -W / 2 + F, 0], [t, Hh - 2 * F, W / 2 - F, 0]]) box(p, bw, bh, D * 0.7, fm, bx, by, D * 0.35);
    const cr = F * 0.42;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) sph(p, cr, fm, sx * (W / 2 - F / 2), sy * (Hh / 2 - F / 2), D, 10).scale.set(1, 1, 0.45);
    if (opt.crest !== false) sph(p, F * 0.55, fm, 0, Hh / 2 - F * 0.3, D, 12).scale.set(2, 0.9, 0.45);
  }
  const iw = W - 2 * F, ih = Hh - 2 * F;
  box(p, iw + 0.004, ih + 0.004, 0.006, opt.dark ? darkMount() : mountMat(), 0, 0, 0.006);
  const aw = iw - 2 * M, ah = ih - 2 * M;
  mesh(G(`artpl${aw.toFixed(3)}|${ah.toFixed(3)}`, () => new THREE.PlaneGeometry(aw, ah)), artMat(motif, aw / ah, resK(big)), 0, 0, 0.0095, p);
  return { w: W, h: Hh };
}
// Perlstab-Ring (viele kleine Perlen als EINE Geometrie)
const beadRingG = (rx, ry, br, n) => G(`beads${rx}|${ry}|${br}|${n}`, () => {
  const parts = [];
  for (let k = 0; k < n; k++) { const a = k / n * TAU, s = new THREE.SphereGeometry(br, 6, 4); s.scale(1, 1, 0.6); s.translate(Math.cos(a) * rx, Math.sin(a) * ry, 0); parts.push(s); }
  return mergeGeometries(parts);
});
// Runder/ovaler Rahmen: 'ring' (schlicht), 'perl' (mit Perlstab), 'prunk' (Prunkrahmen mit Bekrönung)
function roundFrame(g, v, motif, style, W, Hh, x = 0, y = 0) {
  const fm = frameMat(v), p = new THREE.Group(); p.position.set(x, y, 0); g.add(p);
  const rx = W / 2, ry = Hh / 2, big = Math.max(W, Hh), t = style === 'ring' ? 0.012 + big * 0.012 : 0.016 + big * 0.018;
  // Ring als Röhre entlang einer Ellipse (unverzerrtes Profil auch bei Ovalen)
  mesh(G(`ovalring${rx.toFixed(3)}|${ry.toFixed(3)}|${t.toFixed(4)}`, () => {
    const curve = new THREE.EllipseCurve(0, 0, rx - t, ry - t, 0, TAU);
    const pts = curve.getPoints(96).slice(0, -1).map((q) => new THREE.Vector3(q.x, q.y, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, t, 10, true);
  }), fm, 0, 0, t * 0.9, p);
  const ir = 0.006 + big * 0.004;
  const inner = mesh(G(`ovalinner${rx.toFixed(3)}|${ry.toFixed(3)}|${t.toFixed(4)}`, () => {
    const curve = new THREE.EllipseCurve(0, 0, rx - 2 * t - ir * 0.5, ry - 2 * t - ir * 0.5, 0, TAU);
    const pts = curve.getPoints(80).slice(0, -1).map((q) => new THREE.Vector3(q.x, q.y, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 80, ir, 6, true);
  }), fm, 0, 0, t * 0.6, p);
  inner.castShadow = false;
  if (style === 'perl' || style === 'prunk') mesh(beadRingG(+(rx - t).toFixed(3), +(ry - t).toFixed(3), +(t * 0.32).toFixed(4), Math.round((rx + ry) * 40)), fm, 0, 0, t * 1.75, p).castShadow = false;
  if (style === 'prunk') {
    const crest = sph(p, t * 1.4, fm, 0, ry - t * 0.2, t * 1.2, 12); crest.scale.set(1.8, 1, 0.5);
    for (const sx of [-1, 1]) { const l = sph(p, t * 0.9, fm, sx * t * 2.2, ry - t * 0.5, t * 1.1, 10); l.scale.set(1.6, 0.8, 0.45); l.rotation.z = sx * 0.4; }
    sph(p, t * 0.9, fm, 0, -ry + t * 0.3, t * 1.1, 10).scale.set(1.6, 0.9, 0.45);
  }
  const ax = rx - 2 * t, ay = ry - 2 * t;
  const backing = mesh(G('ovaldisc', () => new THREE.CircleGeometry(1, 64)), mountMat(), 0, 0, 0.004, p); backing.scale.set(rx - t, ry - t, 1);
  const pic = mesh(G('ovaldisc', () => new THREE.CircleGeometry(1, 64)), artMat(motif, ax / ay, resK(big)), 0, 0, 0.008, p); pic.scale.set(ax, ay, 1);
  return { w: W + (style === 'prunk' ? 0.02 : 0), h: Hh + (style === 'prunk' ? t * 2 : 0) };
}
function framed(g, v, motif, style, W, Hh, x = 0, y = 0, opt) {
  return style === 'ring' || style === 'perl' || style === 'prunk' ? roundFrame(g, v, motif, style, W, Hh, x, y) : rectFrame(g, v, motif, style, W, Hh, x, y, opt);
}

// ================================================================ Builder
// Einzelbild W×H (Meter)
const single = (motif, style, W, Hh, opt = {}) => (v) => {
  const g = new THREE.Group();
  const s = framed(g, v, motif, style, W, Hh, 0, 0, opt);
  return finish(g, { w: s.w, d: 0.06, h: s.h, top: null, wallY: Math.max(1.45, Math.min(1.65, 1.2 + s.h / 2)) });
};
// Set: spots = [[motif, style, x, y, w, h, opt]] (Mitte = 0/0)
const set = (spots) => (v) => {
  const g = new THREE.Group();
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [m, st, x, y, w, h, opt] of spots) { const s = framed(g, v, m, st, w, h, x, y, opt); x0 = Math.min(x0, x - s.w / 2); x1 = Math.max(x1, x + s.w / 2); y0 = Math.min(y0, y - s.h / 2); y1 = Math.max(y1, y + s.h / 2); }
  // auf die Mitte zentrieren
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  for (const c of g.children) { c.position.x -= cx; c.position.y -= cy; }
  return finish(g, { w: x1 - x0, d: 0.06, h: y1 - y0, top: null, wallY: Math.max(1.5, Math.min(1.7, 1.15 + (y1 - y0) / 2)) });
};
const row = (motifs, style, w, h, gap = 0.08) => motifs.map((m, i) => [m, style, (i - (motifs.length - 1) / 2) * (w + gap), 0, w, h]);
const column = (motifs, style, w, h, gap = 0.07) => motifs.map((m, i) => [m, style, 0, ((motifs.length - 1) / 2 - i) * (h + gap), w, h]);
// Petersburger Hängung: 9 Rahmen gemischter Größe dicht an dicht (feste, ausgewogene Anordnung)
const petersburg = (m, styles = ['ornate', 'slim', 'perl', 'gallery', 'ornate', 'prunk', 'slim', 'ring', 'gallery']) => [
  [m[0], styles[0], -0.62, 0.34, 0.5, 0.62],
  [m[1], styles[1], 0.0, 0.46, 0.56, 0.4],
  [m[2], styles[2], 0.52, 0.42, 0.36, 0.46],
  [m[3], styles[3], -0.08, 0.0, 0.42, 0.42],
  [m[4], styles[4], 0.5, -0.06, 0.48, 0.42],
  [m[5], styles[5], -0.62, -0.26, 0.34, 0.44],
  [m[6], styles[6], -0.15, -0.44, 0.5, 0.36],
  [m[7], styles[7], 0.34, -0.48, 0.3, 0.3],
  [m[8], styles[8], 0.74, -0.46, 0.26, 0.34],
];

// ================================================================ Rahmen-Paletten (je Artikel kuratiert)
const FR = {
  goth: () => [metal('eisen'), metal('bronze'), wood('ebenholz'), lacquer('aubergine'), lacquer('mitternacht'), metal('gold'), wood('mahagoni')],
  gothGold: () => [metal('gold'), metal('bronze'), metal('messing'), wood('ebenholz'), lacquer('schwarz'), lacquer('bordeaux')],
  gothSilver: () => [metal('silber'), metal('eisen'), lacquer('anthrazit'), wood('ebenholz'), lacquer('pflaume')],
  whimsy: () => [metal('gold'), lacquer('elfenbein'), lacquer('butter'), lacquer('himmelblau'), wood('eiche'), lacquer('lachs'), lacquer('lavendel')],
  whimsyB: () => [wood('kiefer'), lacquer('weiss'), lacquer('aprikose'), metal('messing'), lacquer('kornblume'), lacquer('mint')],
  fee: () => [metal('gold'), metal('rosegold'), lacquer('salbei'), wood('nussbaum'), lacquer('lavendel'), metal('bronze')],
  feeB: () => [metal('messing'), wood('teak'), lacquer('moos'), lacquer('elfenbein'), metal('kupfer')],
  cottage: () => [wood('eiche'), lacquer('elfenbein'), wood('kiefer'), lacquer('salbei'), wood('gekalkt'), metal('messing'), lacquer('taubenblau')],
  cottageB: () => [wood('kirsche'), lacquer('creme'), wood('nussbaum'), lacquer('butter'), metal('kupfer'), lacquer('altrosa')],
  botanik: () => [wood('esche'), metal('eisen'), wood('eiche'), metal('messing'), lacquer('weiss'), wood('nussbaum')],
  botanikB: () => [wood('teak'), lacquer('schwarz'), wood('gekalkt'), metal('gold'), lacquer('tannengruen')],
  modern: () => [metal('eisen'), wood('esche'), lacquer('weiss'), metal('messing'), wood('nussbaum'), lacquer('kitt'), lacquer('anthrazit')],
  klassik: () => [metal('gold'), metal('silber'), wood('nussbaum'), lacquer('elfenbein'), metal('bronze'), wood('mahagoni'), metal('messing'), lacquer('greige')],
  rund: () => [metal('messing'), metal('gold'), lacquer('schwarz'), wood('eiche'), metal('kupfer'), lacquer('creme'), metal('chrom')],
};

// ================================================================ Artikel
const ST = { goth: ['Goth', 'Dark Academia'], whimsy: ['Whimsy', 'Romantisch'], fee: ['Feenwelt', 'Romantisch'], cottage: ['Cottagecore', 'Landhaus'], botanik: ['Landhaus', 'Modern', 'Boho'] };
const cm = (m) => Math.round(m * 100);
// scale: 1 → Maße im Namen stimmen (keine 10-%-Vergrößerung aus objects.js)
const P = [];
const pic = (id, motif, style, W, Hh, fr, opt, extraStyle = []) => {
  const round = style === 'ring' || style === 'perl' || style === 'prunk';
  const size = round ? (Math.abs(W - Hh) < 0.01 ? `Ø${cm(W)}` : `oval ${cm(W)}×${cm(Hh)}`) : `${cm(W)}×${cm(Hh)}`;
  P.push({ id: `bild-${id}`, cat: 'Deko', sub: 'Bilder & Kunstdrucke', name: `Bild „${ART[motif].name}“ ${size}`, style: [...ST[ART[motif].group], ...extraStyle], place: 'wall', scale: 1, variants: fr(), build: single(motif, style, W, Hh, opt) });
};
const bset = (id, name, style, fr, spots) => P.push({ id: `bilderset-${id}`, cat: 'Deko', sub: 'Bildersets', name, style, place: 'wall', scale: 1, variants: fr(), build: set(spots) });

// große Einzelbilder (bis 1,5 m)
pic('mondschloss', 'mondschloss', 'ornate', 1.4, 1.0, FR.goth);
pic('rabenast', 'rabenast', 'ornate', 0.9, 1.2, FR.gothGold);
pic('schwarzrosen', 'schwarzrosen', 'ornate', 1.0, 1.3, FR.gothGold, {}, ['Vintage']);
pic('kerzenstillleben', 'kerzen', 'ornate', 1.2, 0.9, FR.klassik, {}, ['Vintage']);
pic('tarot-mond', 'tarot', 'slim', 0.6, 1.0, FR.gothSilver, { mat: 0.08 });
pic('mottentafel', 'mottentafel', 'gallery', 0.8, 1.0, FR.goth, { dark: true, mat: 0.07 });
pic('apotheke', 'apotheke', 'ornate', 0.7, 0.9, FR.gothSilver);
pic('fuchs-schirm', 'fuchsschirm', 'slim', 0.9, 1.2, FR.whimsyB);
pic('heissluftballons', 'ballons', 'slim', 1.5, 1.0, FR.whimsy, {}, ['Modern']);
pic('tassenturm', 'tassenturm', 'gallery', 0.6, 0.8, FR.whimsy);
pic('eule-buecher', 'eulenbuecher', 'ornate', 0.7, 0.9, FR.klassik, {}, ['Dark Academia']);
pic('fee', 'fee', 'ornate', 1.0, 1.4, FR.fee);
pic('pilzkreis', 'pilzkreis', 'ornate', 1.5, 1.0, FR.feeB);
pic('gluehwuermchen', 'gluehwuermchen', 'slim', 1.2, 0.9, FR.fee, { mat: 0.06 });
pic('gartencottage', 'gartencottage', 'ornate', 1.4, 1.0, FR.cottage, {}, ['Romantisch']);
pic('mohnwiese', 'mohnwiese', 'slim', 1.5, 0.9, FR.cottageB, { mat: 0.06 });
pic('picknick', 'picknick', 'ornate', 1.0, 0.75, FR.cottage, {}, ['Romantisch']);
pic('kuehe', 'kuehe', 'gallery', 1.2, 0.8, FR.cottageB);
pic('kraeutertafel', 'kraeuter', 'leiste', 0.6, 0.8, FR.cottage);
pic('monstera-grande', 'monsteragross', 'slim', 1.0, 1.4, FR.botanik);
pic('farntafel', 'farntafel', 'leiste', 0.7, 1.0, FR.botanikB, {}, ['Dark Academia']);
pic('botaniktafel-rose', 'botaniktafel', 'gallery', 0.7, 1.0, FR.botanik, {}, ['Romantisch']);
pic('kakteen', 'kakteen', 'slim', 0.6, 0.8, FR.modern);
pic('palmenblaetter', 'palmblatt', 'slim', 0.9, 1.2, FR.botanikB);
pic('pilztafel', 'pilztafel', 'leiste', 0.7, 0.9, FR.cottageB, {}, ['Cottagecore']);
pic('schmetterlingstafel', 'schmetterlinge', 'gallery', 0.8, 0.9, FR.klassik);
// runde & ovale Rahmen
pic('fledermausmond-rund', 'fledermaus', 'perl', 0.7, 0.7, FR.goth);
pic('mondkatze-rund', 'mondkatze', 'ring', 0.6, 0.6, FR.rund, {}, []);
pic('igel-rund', 'igelpilz', 'perl', 0.45, 0.45, FR.whimsyB);
pic('feenhaus-rund', 'feenhaus', 'prunk', 0.8, 0.8, FR.fee);
pic('bienenkorb-rund', 'bienenkorb', 'ring', 0.5, 0.5, FR.cottage);
pic('ginkgo-rund', 'ginkgo', 'ring', 0.9, 0.9, FR.modern);
pic('sternkarte-rund', 'sternbild', 'perl', 0.55, 0.55, FR.gothGold);
pic('hasentee-oval', 'hasentee', 'prunk', 0.6, 0.78, FR.whimsy);
pic('libellen-oval', 'libellen', 'perl', 0.5, 0.66, FR.feeB);
pic('erdbeerkorb-oval', 'erdbeerkorb', 'prunk', 0.48, 0.62, FR.cottageB);
pic('schwarzrosen-oval', 'schwarzrosen', 'prunk', 0.7, 0.9, FR.gothGold);

// Bildersets
bset('goth-trio', 'Bilderset „Mitternacht“ (3er-Reihe)', ['Goth', 'Dark Academia'], FR.goth, row(['tarot', 'mottentafel', 'apotheke'], 'ornate', 0.4, 0.55));
bset('feen-trio', 'Bilderset „Feenwald“ (3er-Reihe)', ['Feenwelt', 'Romantisch'], FR.fee, row(['libellen', 'fee', 'feenhaus'], 'slim', 0.42, 0.56));
bset('botanik-trio', 'Bilderset „Herbarium“ (3er-Reihe, Leisten)', ['Landhaus', 'Modern', 'Boho'], FR.botanikB, row(['farntafel', 'botaniktafel', 'pilztafel'], 'leiste', 0.42, 0.58, 0.1));
bset('rund-trio', 'Bilderset „Drei Monde“ (3 runde Rahmen)', ['Whimsy', 'Goth', 'Modern'], FR.rund, [['mondkatze', 'ring', -0.5, 0, 0.42, 0.42], ['fledermaus', 'perl', 0, 0.05, 0.5, 0.5], ['sternbild', 'ring', 0.5, 0, 0.42, 0.42]]);
bset('cottage-turm', 'Bilderset „Landleben“ (3 übereinander)', ['Cottagecore', 'Landhaus'], FR.cottage, column(['bienenkorb', 'erdbeerkorb', 'wildblume'], 'gallery', 0.4, 0.4));
bset('whimsy-duo', 'Bilderset „Teestunde“ (2 übereinander)', ['Whimsy', 'Romantisch'], FR.whimsy, column(['tassenturm', 'hasentee'], 'ornate', 0.5, 0.62));
bset('botanik-duo', 'Bilderset „Grüne Stunde“ (2 übereinander)', ['Landhaus', 'Modern'], FR.botanik, column(['palmblatt', 'kakteen'], 'slim', 0.5, 0.65));
bset('goth-fuenf', 'Bilderset „Nachtschatten“ (5 Rahmen)', ['Goth', 'Dark Academia', 'Vintage'], FR.gothGold, [
  ['schwarzrosen', 'ornate', -0.42, 0.12, 0.42, 0.56], ['sternbild', 'perl', 0.08, 0.26, 0.36, 0.36], ['rabenast', 'slim', 0.46, 0.12, 0.34, 0.46],
  ['fledermaus', 'ring', 0.04, -0.2, 0.32, 0.32], ['kerzen', 'gallery', 0.46, -0.3, 0.38, 0.3]]);
bset('cottage-fuenf', 'Bilderset „Sommerwiese“ (5 Rahmen)', ['Cottagecore', 'Landhaus', 'Romantisch'], FR.cottageB, [
  ['gartencottage', 'ornate', -0.36, 0.16, 0.56, 0.42], ['erdbeerkorb', 'prunk', 0.2, 0.2, 0.3, 0.4], ['bienenkorb', 'ring', 0.56, 0.18, 0.28, 0.28],
  ['kuehe', 'slim', -0.3, -0.26, 0.46, 0.32], ['wildblume', 'gallery', 0.36, -0.24, 0.36, 0.44]]);
bset('feen-fuenf', 'Bilderset „Glühwürmchennacht“ (5 Rahmen)', ['Feenwelt', 'Cottagecore'], FR.feeB, [
  ['gluehwuermchen', 'slim', -0.34, 0.18, 0.56, 0.42], ['fee', 'ornate', 0.24, 0.2, 0.34, 0.46], ['feenhaus', 'perl', 0.6, 0.12, 0.28, 0.28],
  ['pilzkreis', 'gallery', -0.24, -0.24, 0.48, 0.34], ['libellen', 'prunk', 0.36, -0.26, 0.3, 0.38]]);
bset('petersburg-goth', 'Petersburger Hängung „Gothic“ (9 Rahmen)', ['Goth', 'Dark Academia', 'Vintage'], FR.gothGold, petersburg(['schwarzrosen', 'mondschloss', 'tarot', 'fledermaus', 'kerzen', 'mottentafel', 'apotheke', 'sternbild', 'rabenast']));
bset('petersburg-cottage', 'Petersburger Hängung „Cottage“ (9 Rahmen)', ['Cottagecore', 'Landhaus', 'Romantisch'], FR.cottage, petersburg(['wildblume', 'gartencottage', 'erdbeerkorb', 'bienenkorb', 'picknick', 'kraeuter', 'kuehe', 'igelpilz', 'mohnwiese']));
bset('petersburg-botanik', 'Petersburger Hängung „Pflanzenwelt“ (9 Rahmen)', ['Landhaus', 'Modern', 'Boho'], FR.botanik, petersburg(['monsteragross', 'palmblatt', 'ginkgo', 'kakteen', 'farntafel', 'botaniktafel', 'pilztafel', 'schmetterlinge', 'kraeuter'], ['slim', 'slim', 'ring', 'gallery', 'leiste', 'perl', 'slim', 'ring', 'gallery']));
bset('petersburg-whimsy', 'Petersburger Hängung „Wunderland“ (9 Rahmen)', ['Whimsy', 'Feenwelt', 'Romantisch'], FR.whimsy, petersburg(['hasentee', 'ballons', 'mondkatze', 'tassenturm', 'fuchsschirm', 'fee', 'eulenbuecher', 'igelpilz', 'feenhaus'], ['prunk', 'slim', 'ring', 'gallery', 'ornate', 'ornate', 'slim', 'perl', 'gallery']));

export const ART_PRODUCTS = P;
