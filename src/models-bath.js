// Badmöbel: Waschtische, Schränke, Regale, Wannen, WC, Accessoires.
// Konvention wie models.js: Ursprung = Mitte unten (Wandobjekte: Mitte, Rückseite bei z = 0), Vorderseite nach +z.
import { H } from './models.js';

const { THREE, mat, cached, G, rboxG, latheG, superLatheG, superDiscG, mesh, rbox, box, cyl, sph, tor, turnedLeg, taperLeg, legs4, knob, handle, drawerFront,
  finish, mulberry, tubShell, clawFoot, tubTap, mirrorSurface, rattanMat, GOLD, BRASS } = H;
export const BA = {};

export const TOWELS = [
  { id: 'weiss', name: 'Handtücher Weiß', hex: 0xf6f3ee }, { id: 'creme', name: 'Handtücher Creme', hex: 0xeee2cc },
  { id: 'rosa', name: 'Handtücher Rosé', hex: 0xefc9c9 }, { id: 'salbei', name: 'Handtücher Salbei', hex: 0xb5c3a9 },
  { id: 'flieder', name: 'Handtücher Flieder', hex: 0xcfc1e0 }, { id: 'grau', name: 'Handtücher Grau', hex: 0xb4b2ad },
  { id: 'terrakotta', name: 'Handtücher Terrakotta', hex: 0xc27a58 }, { id: 'nachtblau', name: 'Handtücher Nachtblau', hex: 0x2c3854 },
  { id: 'gruen', name: 'Handtücher Tannengrün', hex: 0x2f4c3d },
];
const WHITE_CER = { id: 'weiss', hex: 0xf4f2ee };
const towelMat = (hex) => mat.fabric({ id: 'towel' + hex, hex, weave: true });
const chrome = () => mat.metal({ id: 'chrom', hex: 0xf2f4f7, metal: true, rough: 0.04 });
const fitting = (v) => (v && v.metal ? mat.metal(v) : mat.metal(GOLD));
const bodyMat = (v) => (v.tone || v.paint ? mat.wood(v) : v.metal ? mat.metal(v) : mat.ceramic(v));

// Arbeitsplatte mit Ausschnitten (holes: [{x, z, a, b}] Halbachsen), Oberkante bei y = 0
function counterG(key, w, d, t, holes, r = 0.01) {
  return G('counter' + key, () => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -d / 2); s.lineTo(w / 2 - r, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r); s.lineTo(w / 2, d / 2 - r);
    s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2); s.lineTo(-w / 2 + r, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r); s.lineTo(-w / 2, -d / 2 + r); s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
    for (const h of holes) { const p = new THREE.Path(); p.absellipse(h.x, -h.z, h.a, h.b, 0, Math.PI * 2, true); s.holes.push(p); }
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 24 });
    g.rotateX(-Math.PI / 2); g.translate(0, -t, 0);
    return g;
  });
}
// eingelassenes Becken (Innenseite) unter einer Öffnung bei y = 0
function basinIn(g, m, x, z, a, b, depth = 0.14, n = 2.2) {
  const key = `${a}|${b}|${depth}|${n}`;
  mesh(superLatheG('basin' + key, a, b, n, [[0, 0], [0.006, -depth * 0.3], [0.025, -depth * 0.7], [0.06, -depth * 0.95], [Math.min(a, b) * 0.6, -depth]], 40), m, x, 0, z, g);
  mesh(superDiscG(a - Math.min(a, b) * 0.6, b - Math.min(a, b) * 0.6, n), m, x, -depth, z, g);
  cyl(g, 0.018, 0.018, 0.004, chrome(), x, -depth + 0.003, z, 12);
}
// Waschtischarmatur (Ursprung = Fuß auf der Platte), Auslauf nach +z
function faucet(g, m, x, y, z, s = 1) {
  const f = new THREE.Group(); f.position.set(x, y, z); f.scale.setScalar(s); g.add(f);
  cyl(f, 0.022, 0.026, 0.012, m, 0, 0.006, 0, 14);
  cyl(f, 0.013, 0.015, 0.16, m, 0, 0.09, 0, 12);
  const sp = tor(f, 0.055, 0.011, m, 0, 0.17, 0.055, 6, 14, Math.PI); sp.rotation.y = Math.PI / 2;
  cyl(f, 0.012, 0.01, 0.03, m, 0, 0.155, 0.11, 10);
  for (const k of [-1, 1]) {
    cyl(f, 0.008, 0.008, 0.06, m, k * 0.06, 0.03, 0, 8);
    const cr = new THREE.Group(); cr.position.set(k * 0.06, 0.065, 0); f.add(cr);
    for (let i = 0; i < 4; i++) { const a = cyl(cr, 0.004, 0.004, 0.06, m, 0, 0, 0, 6); a.rotation.z = Math.PI / 2; a.rotation.y = i * Math.PI / 4; }
    sph(cr, 0.008, mat.ceramic(WHITE_CER), 0, 0.006, 0, 8);
  }
}
function bottle(g, hex, x, y, z, h = 0.14, r = 0.03, pump = true) {
  mesh(latheG(`bbot${h}|${r}`, [[0, 0], [r, 0], [r, h * 0.8], [r * 0.5, h * 0.9], [r * 0.35, h], [0, h]], 14), mat.ceramic({ id: 'flasche' + hex, hex }), x, y, z, g);
  if (pump) { cyl(g, 0.006, 0.006, 0.03, chrome(), x, y + h + 0.015, z, 6); box(g, 0.03, 0.008, 0.012, chrome(), x + 0.01, y + h + 0.03, z); }
}
function rolledTowel(g, hex, x, y, z, len = 0.26, r = 0.045, ry = 0) {
  const t = cyl(g, r, r, len, towelMat(hex), x, y, z, 14); t.rotation.z = Math.PI / 2; t.rotation.y = ry;
  const e = cyl(g, r * 0.35, r * 0.35, len + 0.004, towelMat(new THREE.Color(hex).multiplyScalar(0.85).getHex()), x, y, z, 10); e.rotation.copy(t.rotation);
}
function foldedTowels(g, hex, x, y, z, n = 3, w = 0.3, d = 0.2) {
  for (let i = 0; i < n; i++) rbox(g, w, 0.045, d, 0.02, towelMat(i % 2 ? new THREE.Color(hex).multiplyScalar(0.94).getHex() : hex), x, y + 0.0225 + i * 0.046, z);
}

// oben offener Korpus (Platz für das eingelassene Becken): Seiten, Rückwand, Boden, Blende
function openCarcass(g, w, W, D, y0, y1) {
  const h = y1 - y0, T = 0.02;
  for (const s of [-1, 1]) box(g, T, h, D, w, s * (W / 2 - T / 2), y0 + h / 2, 0);
  box(g, W - 2 * T, h, T, w, 0, y0 + h / 2, -D / 2 + T / 2);
  box(g, W - 2 * T, T, D - T, w, 0, y0 + T / 2, T / 2);
  box(g, W - 2 * T, 0.05, T, w, 0, y1 - 0.025, D / 2 - T / 2);
  box(g, W - 2 * T, h - 0.05, 0.004, w, 0, y0 + (h - 0.05) / 2, D / 2 - 0.02);
}

// ================================================================ WASCHTISCHE
// Waschtisch mit Unterschrank (zwei Türen mit Kassetten), Keramikplatte mit eingelassenem Becken
BA.vanity = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(GOLD), top = mat.marble('carrara', [238, 236, 232], [150, 150, 156]), cer = mat.ceramic(WHITE_CER);
  const W = 0.84, D = 0.5;
  legs4(g, W - 0.04, D - 0.04, 0.03, (x, z) => turnedLeg(g, 0.12, 0.024, w, x, z));
  openCarcass(g, w, W, D, 0.12, 0.8);
  for (const s of [-1, 1]) {
    rbox(g, W / 2 - 0.012, 0.6, 0.02, 0.006, w, s * (W / 4), 0.45, D / 2 + 0.005);
    rbox(g, W / 2 - 0.11, 0.48, 0.012, 0.004, w, s * (W / 4), 0.45, D / 2 + 0.018);
    knob(g, hm, s * 0.045, 0.62, D / 2 + 0.03, 0.014);
  }
  const t = new THREE.Group(); t.position.y = 0.84; g.add(t);
  mesh(counterG('vanity', W + 0.06, D + 0.04, 0.04, [{ x: 0, z: 0.03, a: 0.22, b: 0.16 }]), top, 0, 0, 0, t);
  basinIn(t, cer, 0, 0.03, 0.22, 0.16);
  rbox(t, W + 0.06, 0.12, 0.02, 0.006, top, 0, 0.06, -D / 2 - 0.01);
  faucet(t, hm, 0, 0, -D / 2 + 0.06);
  bottle(t, 0xe9c9c6, 0.3, 0, -0.1, 0.12, 0.026);
  return finish(g, { w: W + 0.06, d: D + 0.04, h: 1.05, top: 0.84 });
};
// Doppelwaschtisch mit Schubladen, Marmorplatte (Varianten = Holz/Lack)
BA.vanityDouble = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS), top = mat.marble('calacatta', [244, 240, 234], [186, 156, 108]), cer = mat.ceramic(WHITE_CER);
  const W = 1.4, D = 0.52;
  rbox(g, W, 0.08, D - 0.04, 0.01, w, 0, 0.04, -0.01);
  openCarcass(g, w, W, D, 0.08, 0.8);
  for (const s of [-1, 1]) {
    drawerFront(g, W / 2 - 0.015, 0.34, s * W / 4, 0.615, D / 2 + 0.01, w, hm);
    drawerFront(g, W / 2 - 0.015, 0.34, s * W / 4, 0.265, D / 2 + 0.01, w, hm);
  }
  const t = new THREE.Group(); t.position.y = 0.84; g.add(t);
  mesh(counterG('double', W + 0.04, D + 0.04, 0.04, [{ x: -0.34, z: 0.03, a: 0.2, b: 0.15 }, { x: 0.34, z: 0.03, a: 0.2, b: 0.15 }]), top, 0, 0, 0, t);
  for (const s of [-1, 1]) { basinIn(t, cer, s * 0.34, 0.03, 0.2, 0.15); faucet(t, hm, s * 0.34, 0, -D / 2 + 0.06, 0.95); }
  rbox(t, W + 0.04, 0.1, 0.02, 0.006, top, 0, 0.05, -D / 2 - 0.01);
  bottle(t, 0xd9e4d6, 0, 0, -0.12, 0.13, 0.028);
  rbox(t, 0.12, 0.012, 0.08, 0.005, mat.metal(GOLD), 0.08, 0.006, -0.1);
  return finish(g, { w: W + 0.04, d: D + 0.04, h: 1.05, top: 0.84 });
};
// Säulenwaschbecken (Keramik in Farbe)
BA.pedestalSink = (v) => {
  const g = new THREE.Group(), c = bodyMat(v), inner = mat.ceramic(WHITE_CER), hm = mat.metal(GOLD);
  mesh(latheG('pedestal', [[0, 0], [0.13, 0], [0.13, 0.03], [0.09, 0.08], [0.075, 0.3], [0.085, 0.55], [0.12, 0.66], [0, 0.66]], 28), c, 0, 0, 0.0, g);
  const A = 0.3, Bb = 0.23, n = 2.4, y0 = 0.66;
  mesh(superLatheG('pedbowl-o', A, Bb, n, [[0.16, 0], [0.08, 0.06], [0.02, 0.15], [0, 0.2], [-0.01, 0.215]], 48), c, 0, y0, 0.04, g);
  mesh(superLatheG('pedbowl-r2', A, Bb, n, [[-0.01, 0.215], [-0.01, 0.23], [0.02, 0.235], [0.06, 0.22]], 48), inner, 0, y0, 0.04, g);
  const t = new THREE.Group(); t.position.set(0, y0 + 0.22, 0.04); g.add(t);
  basinIn(t, inner, 0, 0, A - 0.06, Bb - 0.06, 0.15, n);
  faucet(t, hm, 0, 0.012, -Bb + 0.025, 0.85);
  return finish(g, { w: 0.62, d: 0.5, h: 1.08, top: null });
};
// Konsolenwaschtisch: Metallgestell, Marmorplatte (Varianten = Marmor), Handtuchstange
BA.consoleSink = (v) => {
  const g = new THREE.Group(), m = mat.metal(BRASS), top = mat.marble(v.id, v.base, v.vein), cer = mat.ceramic(WHITE_CER);
  const W = 0.9, D = 0.5;
  legs4(g, W - 0.04, D - 0.06, 0.02, (x, z) => { cyl(g, 0.014, 0.014, 0.84, m, x, 0.42, z, 10); cyl(g, 0.02, 0.016, 0.02, m, x, 0.01, z, 10); });
  for (const s of [-1, 1]) { box(g, 0.012, 0.012, D - 0.06, m, s * (W / 2 - 0.02), 0.22, 0); }
  box(g, W - 0.04, 0.012, 0.012, m, 0, 0.22, -D / 2 + 0.03);
  rbox(g, W - 0.06, 0.02, D - 0.08, 0.005, mat.wood({ id: 'teak', tone: [164, 108, 62] }), 0, 0.22, 0);
  const bar = cyl(g, 0.009, 0.009, W - 0.06, m, 0, 0.62, D / 2 - 0.0, 10); bar.rotation.z = Math.PI / 2;
  foldedTowels(g, 0xf6f3ee, 0.15, 0.23, 0, 3, 0.3, 0.22);
  const t = new THREE.Group(); t.position.y = 0.86; g.add(t);
  mesh(counterG('console', W, D, 0.03, [{ x: 0, z: 0.03, a: 0.22, b: 0.16 }]), top, 0, 0, 0, t);
  basinIn(t, cer, 0, 0.03, 0.22, 0.16);
  rbox(t, W, 0.14, 0.02, 0.006, top, 0, 0.07, -D / 2 - 0.01);
  faucet(t, m, 0, 0, -D / 2 + 0.055);
  return finish(g, { w: W, d: D + 0.02, h: 1.06, top: 0.86 });
};

// ================================================================ SCHRÄNKE & REGALE
// Bad-Hochschrank: Glastür oben, offenes Fach mit Handtüchern, Lamellentür unten
BA.tallCabinet = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(GOLD), gl = mat.glass(0xe8f0ee, 0.25);
  const W = 0.44, D = 0.36, Ht = 1.76;
  box(g, W - 0.02, 0.08, D - 0.02, w, 0, 0.04, -0.005);
  for (const s of [-1, 1]) box(g, 0.022, Ht, D, w, s * (W / 2 - 0.011), Ht / 2, 0);
  box(g, W, 0.02, D, w, 0, 0.08, 0); box(g, W - 0.04, Ht - 0.08, 0.012, w, 0, Ht / 2 + 0.04, -D / 2 + 0.006);
  rbox(g, W + 0.04, 0.04, D + 0.03, 0.01, w, 0, Ht + 0.02, 0.005);
  for (const y of [0.56, 0.9, 1.3]) box(g, W - 0.04, 0.018, D - 0.03, w, 0, y, 0);
  // unten Lamellentür
  rbox(g, W - 0.05, 0.46, 0.02, 0.004, w, 0, 0.32, D / 2 - 0.01);
  for (let y = 0.14; y < 0.52; y += 0.035) box(g, W - 0.12, 0.028, 0.006, w, 0, y, D / 2 + 0.004).rotation.x = 0.6;
  knob(g, hm, 0.15, 0.32, D / 2 + 0.02, 0.012);
  // offenes Fach: gerollte Handtücher
  rolledTowel(g, 0xf6f3ee, -0.09, 0.62, 0.02, 0.28, 0.045, Math.PI / 2);
  rolledTowel(g, 0xefc9c9, 0.02, 0.62, 0.02, 0.28, 0.045, Math.PI / 2);
  rolledTowel(g, 0xf6f3ee, 0.12, 0.62, 0.02, 0.28, 0.045, Math.PI / 2);
  rolledTowel(g, 0xb5c3a9, -0.04, 0.705, 0.02, 0.28, 0.045, Math.PI / 2);
  rolledTowel(g, 0xf6f3ee, 0.07, 0.705, 0.02, 0.28, 0.045, Math.PI / 2);
  // oben Glastür mit Flaschen
  for (const y of [0.92, 1.32]) { bottle(g, 0xe9c9c6, -0.1, y, -0.02, 0.15, 0.03); bottle(g, 0xf3efe6, 0.0, y, -0.03, 0.18, 0.032, false); bottle(g, 0xb9cdb8, 0.1, y, -0.02, 0.12, 0.028); }
  box(g, W - 0.05, 0.84, 0.008, gl, 0, 1.3, D / 2 - 0.004);
  for (const [bw, bh, x, y] of [[W - 0.05, 0.035, 0, 0.9], [W - 0.05, 0.035, 0, 1.7], [0.035, 0.84, -W / 2 + 0.045, 1.3], [0.035, 0.84, W / 2 - 0.045, 1.3]]) box(g, bw, bh, 0.02, w, x, y, D / 2 - 0.004);
  knob(g, hm, 0.15, 1.3, D / 2 + 0.015, 0.012);
  return finish(g, { w: W + 0.04, d: D + 0.03, h: Ht + 0.04, top: Ht + 0.04 });
};
// Badregal (Etagere) mit Körben, Handtüchern und Flaschen
BA.bathShelf = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), rt = rattanMat({ id: 'natur', hex: 0xc9a46c });
  const W = 0.6, D = 0.34, Ht = 1.5;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.035, Ht, 0.035, w, sx * (W / 2 - 0.018), Ht / 2, sz * (D / 2 - 0.018));
  const ys = [0.1, 0.55, 1.0, Ht - 0.015];
  for (const y of ys) { for (let i = 0; i < 5; i++) box(g, W - 0.04, 0.02, (D - 0.04) / 5 - 0.008, w, 0, y, -D / 2 + 0.02 + (i + 0.5) * (D - 0.04) / 5); }
  // Körbe unten
  for (const s of [-1, 1]) { mesh(superLatheG('bkorb', 0.12, 0.13, 6, [[0.01, 0], [0, 0.02], [0, 0.22], [0.008, 0.22], [0.008, 0.012], [0.12, 0.012]], 32), rt, s * 0.14, 0.11, 0, g); }
  foldedTowels(g, 0xf6f3ee, -0.12, 0.56, 0, 3, 0.26, 0.24);
  foldedTowels(g, 0xb5c3a9, 0.14, 0.56, 0, 2, 0.24, 0.22);
  rolledTowel(g, 0xefc9c9, -0.1, 1.055, 0.02, 0.2, 0.045, Math.PI / 2); rolledTowel(g, 0xf6f3ee, -0.0, 1.055, 0.02, 0.2, 0.045, Math.PI / 2);
  bottle(g, 0xe9dcc8, 0.16, 1.01, 0, 0.16, 0.032); bottle(g, 0x9db3c9, 0.22, 1.01, -0.06, 0.12, 0.026, false);
  const pot = mat.ceramic(WHITE_CER); cyl(g, 0.06, 0.05, 0.1, pot, 0.12, Ht + 0.04, 0, 14);
  for (let k = 0; k < 7; k++) { const a = k * 0.9, l = cyl(g, 0.004, 0.004, 0.22, mat.matte(0x4f7a3f), 0.12 + Math.cos(a) * 0.04, Ht + 0.02 - 0.05 + 0.0, Math.sin(a) * 0.04, 4); l.position.y = Ht + 0.12 - 0.08; l.rotation.set(Math.sin(a) * 1.2, 0, Math.cos(a) * 1.2); }
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};
// Spiegelschrank (Wand): Rahmen mit Spiegeltüren, Ablage unten
BA.mirrorCabinet = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(GOLD);
  const W = 0.7, Hh = 0.66, D = 0.15;
  rbox(g, W, Hh, D, 0.01, w, 0, 0, D / 2);
  rbox(g, W + 0.06, 0.05, D + 0.03, 0.01, w, 0, Hh / 2 + 0.02, D / 2 + 0.01);
  rbox(g, W + 0.04, 0.025, D + 0.06, 0.008, w, 0, -Hh / 2 - 0.012, D / 2 + 0.02);
  mirrorSurface(g, G('mcabglass', () => new THREE.PlaneGeometry(W - 0.08, Hh - 0.08)), D + 0.004);
  box(g, 0.016, Hh - 0.06, 0.012, w, 0, 0, D + 0.006);
  for (const [bw, bh, x, y] of [[W - 0.04, 0.03, 0, Hh / 2 - 0.035], [W - 0.04, 0.03, 0, -Hh / 2 + 0.035], [0.03, Hh - 0.04, -W / 2 + 0.035, 0], [0.03, Hh - 0.04, W / 2 - 0.035, 0]]) box(g, bw, bh, 0.012, w, x, y, D + 0.006);
  for (const s of [-1, 1]) knob(g, hm, s * 0.03, -0.1, D + 0.02, 0.01);
  bottle(g, 0xe9c9c6, -0.22, -Hh / 2, D + 0.01, 0.1, 0.022, false);
  bottle(g, 0xf3efe6, -0.16, -Hh / 2, D + 0.015, 0.08, 0.02, false);
  return finish(g, { w: W + 0.06, d: D + 0.06, h: Hh + 0.07, top: null, wallY: 1.55 });
};
// Handtuchleiter (an die Wand gelehnt) mit Handtüchern
BA.towelLadder = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  const Ht = 1.62, tilt = 0.14;
  const lad = new THREE.Group(); lad.rotation.x = -tilt; lad.position.z = 0.12; g.add(lad);
  for (const s of [-1, 1]) box(lad, 0.035, Ht, 0.03, w, s * 0.22, Ht / 2, 0);
  for (let i = 0; i < 5; i++) { const r = cyl(lad, 0.014, 0.014, 0.44, w, 0, 0.3 + i * 0.3, 0, 10); r.rotation.z = Math.PI / 2; }
  // über Sprossen gehängte Handtücher
  const hang = (y, hex, len) => { rbox(lad, 0.36, len, 0.012, 0.005, towelMat(hex), 0, y - len / 2 + 0.01, 0.02); rbox(lad, 0.36, len * 0.7, 0.012, 0.005, towelMat(hex), 0, y - len * 0.35 + 0.01, -0.02); };
  hang(1.21, 0xf6f3ee, 0.42); hang(0.61, 0xefc9c9, 0.36);
  return finish(g, { w: 0.5, d: 0.36, h: Ht, top: null });
};
// Bad-Wandregal mit Haken und Handtuch
BA.wallRack = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(GOLD);
  rbox(g, 0.6, 0.12, 0.018, 0.006, w, 0, 0, 0.009);
  rbox(g, 0.64, 0.025, 0.16, 0.006, w, 0, 0.07, 0.08);
  for (const s of [-1, 1]) { const b = mesh(G('rackbr', () => new THREE.CylinderGeometry(0.1, 0.1, 0.018, 10, 1, false, Math.PI * 1.5, Math.PI / 2).rotateZ(Math.PI / 2)), w, s * 0.24, 0.06, 0, g); }
  for (const x of [-0.18, 0, 0.18]) { cyl(g, 0.006, 0.006, 0.05, hm, x, -0.02, 0.035, 6).rotation.x = Math.PI / 2; sph(g, 0.012, hm, x, -0.02, 0.062, 8); }
  rbox(g, 0.22, 0.34, 0.03, 0.01, towelMat(0xf6f3ee), -0.18, -0.19, 0.06);
  bottle(g, 0xe9c9c6, 0.1, 0.083, 0.08, 0.12, 0.025); bottle(g, 0xb9cdb8, 0.2, 0.083, 0.08, 0.09, 0.022, false);
  return finish(g, { w: 0.64, d: 0.17, h: 0.5, top: 0.083, wallY: 1.45 });
};
// Badhocker aus Latten
BA.bathStool = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  for (let i = 0; i < 5; i++) rbox(g, 0.42, 0.022, 0.05, 0.006, w, 0, 0.45, -0.12 + i * 0.06);
  for (const s of [-1, 1]) {
    box(g, 0.03, 0.03, 0.3, w, s * 0.17, 0.425, 0);
    taperLeg(g, 0.44, 0.017, 0.015, w, s * 0.17, 0.12, 0.05); taperLeg(g, 0.44, 0.017, 0.015, w, s * 0.17, -0.12, 0.05);
  }
  box(g, 0.34, 0.02, 0.24, w, 0, 0.15, 0);
  foldedTowels(g, 0xf6f3ee, 0, 0.16, 0, 2, 0.28, 0.2);
  return finish(g, { w: 0.44, d: 0.32, h: 0.46, top: 0.46 });
};

// ================================================================ WANNEN & WC
const tubFeet = (g, m, A, B) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) clawFoot(g, m, sx * A, sz * B); };
// Pantoffelwanne (ein Ende hochgezogen) auf Klauenfüßen
BA.tubSlipper = (v) => {
  const g = new THREE.Group(), outer = mat.ceramic(v), inner = mat.ceramic(WHITE_CER), m = mat.metal(GOLD);
  const top = tubShell(g, outer, inner, { A: 0.82, B: 0.37, n: 2.3, H: 0.58, y0: 0.13, slipper: 0.24 });
  tubFeet(g, m, 0.58, 0.22);
  tubTap(g, m, -0.8, top - 0.02, -1);
  return finish(g, { w: 1.66, d: 0.76, h: top + 0.24, top: null });
};
// Doppelpantoffelwanne „Bateau“ auf Sockel
BA.tubBateau = (v) => {
  const g = new THREE.Group(), outer = mat.ceramic(v), inner = mat.ceramic(WHITE_CER), m = mat.metal(GOLD);
  mesh(superLatheG('bateaubase', 0.6, 0.26, 2.4, [[0.03, 0], [0, 0.02], [0, 0.08], [0.02, 0.1], [0.3, 0.1]], 48), outer, 0, 0, 0, g);
  const top = tubShell(g, outer, inner, { A: 0.86, B: 0.38, n: 2.2, H: 0.56, y0: 0.1, slipper: 0.18, ends: 2, base: 0.25 });
  // Wandarmatur an der Längsseite
  cyl(g, 0.014, 0.016, 0.85, m, 0, 0.42, -0.42, 10);
  const sp = tor(g, 0.07, 0.011, m, 0, 0.84, -0.35, 6, 14, Math.PI); sp.rotation.y = Math.PI / 2;
  sph(g, 0.03, m, 0, 0.75, -0.42, 10);
  return finish(g, { w: 1.76, d: 0.86, h: 0.9, top: null });
};
// moderne ovale Wanne ohne Füße
BA.tubOval = (v) => {
  const g = new THREE.Group(), outer = mat.ceramic(v), inner = mat.ceramic(WHITE_CER), m = mat.metal({ id: 'chrom', hex: 0xf2f4f7, metal: true, rough: 0.04 });
  const top = tubShell(g, outer, inner, { A: 0.85, B: 0.4, n: 2.1, H: 0.58, y0: 0, base: 0.03, wall: 0.06 });
  // freistehende Standarmatur
  cyl(g, 0.05, 0.05, 0.01, m, 0.98, 0.005, 0, 16);
  cyl(g, 0.016, 0.016, 0.9, m, 0.98, 0.45, 0, 10);
  const sp = tor(g, 0.09, 0.013, m, 0.89, 0.9, 0, 6, 14, Math.PI); sp.scale.x = 1;
  cyl(g, 0.012, 0.012, 0.06, m, 0.8, 0.87, 0, 8);
  return finish(g, { w: 2.06, d: 0.82, h: 1.0, top: null });
};
// Badewanne mit Holzverkleidung (Kassetten), Armatur an der Wandseite
BA.tubPanel = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), outer = mat.ceramic(WHITE_CER), m = mat.metal(BRASS);
  const A = 0.84, Bb = 0.37, Hh = 0.56;
  tubShell(g, outer, outer, { A, B: Bb, n: 7, H: Hh, y0: 0.02, base: 0.02 });
  const T = 0.025;
  for (const s of [-1, 1]) {
    box(g, 2 * A + 2 * T + 0.02, Hh + 0.02, T, w, 0, (Hh + 0.02) / 2, s * (Bb + 0.005 + T / 2));
    box(g, T, Hh + 0.02, 2 * Bb + 0.01, w, s * (A + 0.005 + T / 2), (Hh + 0.02) / 2, 0);
    for (let i = 0; i < 3; i++) rbox(g, (2 * A - 0.12) / 3 - 0.04, Hh - 0.16, 0.012, 0.004, w, -A + 0.06 + (i + 0.5) * (2 * A - 0.12) / 3, Hh / 2 + 0.01, s * (Bb + T + 0.01));
  }
  box(g, 2 * A + 0.08, 0.04, 2 * Bb + 0.1, w, 0, 0.02, 0);
  tubTap(g, m, A - 0.02, Hh + 0.04);
  return finish(g, { w: 2 * A + 0.08, d: 2 * Bb + 0.1, h: Hh + 0.25, top: null });
};
// WC mit Hochspülkasten und Zugkette (Rückseite an der Wand)
BA.toiletHighTank = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), seat = mat.wood({ id: 'mahagoni', tone: [112, 50, 34] }), m = mat.metal(BRASS);
  const zb = -0.27;
  mesh(latheG('wcfoot', [[0, 0], [0.13, 0], [0.12, 0.04], [0.09, 0.2], [0.11, 0.3], [0, 0.3]], 24), c, 0, 0, -0.03, g).scale.set(1, 1, 1.3);
  mesh(superLatheG('wcbowl', 0.19, 0.25, 2.2, [[0.08, 0], [0.02, 0.06], [0, 0.11], [0.03, 0.12], [0.07, 0.08], [0.11, -0.02]], 40), c, 0, 0.3, 0.0, g);
  mesh(superDiscG(0.1, 0.15, 2.2), H.waterMat(), 0, 0.33, 0, g);
  const rim = tor(g, 0.17, 0.02, seat, 0, 0.43, 0.01, 8, 32); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1.3, 1);
  rbox(g, 0.34, 0.02, 0.06, 0.008, seat, 0, 0.43, zb + 0.06);
  // Deckel hochgeklappt
  const lid = rbox(g, 0.36, 0.44, 0.02, 0.06, seat, 0, 0.66, zb + 0.04); lid.rotation.x = -0.1;
  // Hochspülkasten an der Wand
  rbox(g, 0.42, 0.2, 0.18, 0.02, mat.wood({ id: 'mahagoni', tone: [112, 50, 34] }), 0, 1.86, zb + 0.07);
  for (const s of [-1, 1]) { const br = box(g, 0.02, 0.12, 0.12, m, s * 0.17, 1.72, zb + 0.06); br.rotation.x = 0.4; }
  cyl(g, 0.018, 0.018, 1.3, m, 0, 1.12, zb + 0.03, 10);
  const bend = tor(g, 0.07, 0.018, m, 0, 0.47, zb + 0.1, 8, 12, Math.PI / 2); bend.rotation.set(0, Math.PI / 2, Math.PI);
  cyl(g, 0.004, 0.004, 0.62, m, 0.18, 1.45, zb + 0.13, 4);
  mesh(latheG('wcgrip', [[0, 0], [0.012, 0.005], [0.014, 0.05], [0.006, 0.07], [0, 0.07]], 10), mat.ceramic(WHITE_CER), 0.18, 1.07, zb + 0.13, g);
  return finish(g, { w: 0.44, d: 0.62, h: 1.97, top: null });
};

// ================================================================ ACCESSOIRES (place 'top')
BA.bathSet = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), gold = mat.metal(GOLD);
  rbox(g, 0.3, 0.016, 0.14, 0.007, c, 0, 0.008, 0);
  mesh(latheG('dispenser', [[0, 0], [0.032, 0], [0.036, 0.04], [0.034, 0.12], [0.02, 0.14], [0.012, 0.15], [0, 0.15]], 18), c, -0.09, 0.016, 0, g);
  cyl(g, 0.006, 0.006, 0.03, gold, -0.09, 0.18, 0, 6); box(g, 0.035, 0.008, 0.012, gold, -0.08, 0.196, 0);
  mesh(latheG('tbcup', [[0, 0], [0.03, 0], [0.034, 0.1], [0.03, 0.1], [0.026, 0.01], [0, 0.01]], 18), c, 0.02, 0.016, 0, g);
  const r = mulberry(4);
  for (let i = 0; i < 2; i++) { const b = cyl(g, 0.004, 0.004, 0.17, mat.shiny([0xf2b8c6, 0xbfe0cf][i]), 0.02 + (i - 0.5) * 0.02, 0.12, (r() - 0.5) * 0.02, 6); b.rotation.z = (i - 0.5) * 0.3; }
  rbox(g, 0.07, 0.025, 0.045, 0.012, mat.matte(0xf3e2d6), 0.1, 0.03, 0);
  return finish(g, { w: 0.3, d: 0.14, h: 0.2, top: null });
};
BA.towelBasket = (v) => {
  const g = new THREE.Group(), rt = rattanMat({ id: 'natur', hex: 0xc9a46c });
  mesh(superLatheG('tbasket', 0.18, 0.12, 5, [[0.01, 0], [0, 0.02], [0, 0.14], [0.008, 0.14], [0.008, 0.012], [0.12, 0.012]], 32), rt, 0, 0, 0, g);
  for (const [x, y] of [[-0.09, 0.07], [0, 0.07], [0.09, 0.07], [-0.045, 0.15], [0.045, 0.15]]) rolledTowel(g, v.hex, x, y + 0.02, 0, 0.22, 0.042, Math.PI / 2);
  return finish(g, { w: 0.36, d: 0.26, h: 0.22, top: null });
};
