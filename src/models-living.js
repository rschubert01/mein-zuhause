// Wohnen: Sofas & Sessel, Stühle, Schreibtischstühle, Sitzkissen & Poufs, Körbe, Fernseher & TV-Möbel.
// Konvention wie models.js: Ursprung = Mitte unten (Wandobjekte: Mitte, Rückseite bei z = 0), Vorderseite nach +z.
import * as P from './patterns.js';
import { H } from './models.js';

const { THREE, mat, cached, tex, G, latheG, superLatheG, superDiscG, shellBackG, mesh, rbox, box, cyl, sph, tor, halfDisc, turnedLeg, taperLeg, legs4, knob, handle, drawerFront,
  finish, mulberry, rattanMat, caneMat, curtainPanel, canvas2d, darken, lighten, BOOK_COLORS, BRASS, GOLD, BLACKM, DARK_WOOD } = H;
export const LV = {};

// ---------------------------------------------------------------- Varianten
export const KNIT = [
  { id: 'creme', name: 'Strick Creme', hex: 0xefe6d6 }, { id: 'grau', name: 'Strick Hellgrau', hex: 0xbdbab3 },
  { id: 'rosa', name: 'Strick Rosé', hex: 0xebc6c4 }, { id: 'salbei', name: 'Strick Salbei', hex: 0xb3c1a6 },
  { id: 'senf', name: 'Strick Senf', hex: 0xcfa040 }, { id: 'terrakotta', name: 'Strick Terrakotta', hex: 0xbf6f4c },
  { id: 'nachtblau', name: 'Strick Nachtblau', hex: 0x2c3854 }, { id: 'flieder', name: 'Strick Flieder', hex: 0xcbbde0 },
  { id: 'gruen', name: 'Strick Tannengrün', hex: 0x30503f },
];
export const TV_FRAMES = [
  { id: 'schwarz', name: 'Rahmen Schwarz', hex: 0x1d1d1f, paint: true }, { id: 'weiss', name: 'Rahmen Weiß', hex: 0xf2f0ea, paint: true },
  { id: 'eiche', name: 'Rahmen Eiche', hex: 0xc49a6c, tone: [196, 154, 108] }, { id: 'nussbaum', name: 'Rahmen Nussbaum', hex: 0x6b4630, tone: [118, 78, 52] },
  { id: 'gold', name: 'Rahmen Gold', hex: 0xffc94a, metal: true, rough: 0.15 }, { id: 'rose', name: 'Rahmen Rosé', hex: 0xe2b6b4, paint: true },
  { id: 'salbei', name: 'Rahmen Salbei', hex: 0xa7b89f, paint: true },
];

const knitMat = (v) => cached('knit-' + v.id + v.hex, () => new THREE.MeshStandardMaterial({ map: tex('knit-' + v.id + v.hex, () => P.knit(128, { color: P.rgb(v.hex) }), 2), roughness: 1, envMapIntensity: 0.2 }));
const seagrassMat = (v) => cached('sg-' + v.id + v.hex, () => new THREE.MeshStandardMaterial({ map: tex('coil-' + v.id + v.hex, () => P.coil(128, { color: P.rgb(v.hex) }), 3), roughness: 0.9, envMapIntensity: 0.25, side: THREE.DoubleSide }));
const frameMat = (v) => (v.metal ? mat.metal(v) : mat.wood(v));
const weaveMat = (v) => (v.basket === 'sg' ? seagrassMat(v) : rattanMat(v));
const dsMat = (m) => cached('ds-' + m.uuid, () => { const c = m.clone(); c.side = THREE.DoubleSide; return c; });

// Knopfheftung auf einer Fläche (Rautenraster)
function tufts(g, m, x0, x1, y0, y1, z, nx, ny, r = 0.012) {
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx - (j % 2); i++) {
    const x = x0 + (i + (j % 2 ? 1 : 0.5)) * (x1 - x0) / nx, y = y0 + (j + 0.5) * (y1 - y0) / ny;
    sph(g, r, m, x, y, z, 8).scale.set(1, 1, 0.6);
  }
}
const showWood = (v) => mat.wood(v && v.tone ? v : DARK_WOOD);

// ================================================================ SOFAS & SESSEL
// Camelback-Sofa: geschwungene Rückenlehne mit Buckel, Rollarmlehnen, gedrechselte Beine
const camelBackG = (W, Hb, T) => G(`camel${W}|${Hb}|${T}`, () => {
  const s = new THREE.Shape(), n = 32, hw = W / 2;
  s.moveTo(-hw, 0);
  for (let i = 0; i <= n; i++) { const t = i / n, x = -hw + t * W, k = Math.cos((t - 0.5) * Math.PI); s.lineTo(x, Hb * (0.62 + 0.38 * k ** 2) + 0.04 * Math.cos((t - 0.5) * Math.PI * 3) * k); }
  s.lineTo(hw, 0); s.lineTo(-hw, 0);
  return new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -T / 2);
});
LV.sofaCamelback = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), wd = showWood();
  const W = 1.95, D = 0.86, L = 0.15;
  for (const x of [-W / 2 + 0.12, 0, W / 2 - 0.12]) for (const z of [-D / 2 + 0.08, D / 2 - 0.08]) if (x !== 0 || z > 0) turnedLeg(g, L, 0.03, wd, x, z);
  rbox(g, W - 0.16, 0.24, D - 0.08, 0.05, f, 0, L + 0.12, 0.0);
  box(g, W - 0.2, 0.03, 0.02, wd, 0, L + 0.015, D / 2 - 0.04);
  rbox(g, W - 0.42, 0.13, D - 0.3, 0.05, f, 0, L + 0.3, 0.08);
  mesh(camelBackG(W - 0.3, 0.5, 0.12), f, 0, L + 0.2, -D / 2 + 0.11, g);
  for (const s of [-1, 1]) {
    rbox(g, 0.16, 0.32, D - 0.04, 0.05, f, s * (W / 2 - 0.1), L + 0.3, 0.01);
    cyl(g, 0.105, 0.105, D, f, s * (W / 2 - 0.08), L + 0.47, 0.01, 22).rotation.x = Math.PI / 2;
    const bol = cyl(g, 0.075, 0.075, 0.42, f, s * (W / 2 - 0.3), L + 0.43, 0.02, 16); bol.rotation.z = Math.PI / 2; bol.rotation.y = s * 0.25;
  }
  return finish(g, { w: W, d: D, h: L + 0.78, top: L + 0.43 });
};
// Zweisitzer „Lotte“: rundliche Formen, geknöpfter Rücken, Messingfüße – ideal mit kleinen Mustern
LV.loveseat = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), wd = showWood(), gold = mat.metal(GOLD);
  const W = 1.5, D = 0.82, L = 0.18;
  legs4(g, W - 0.1, D - 0.1, 0.03, (x, z) => { taperLeg(g, L, 0.024, 0.016, wd, x, z, 0.08); cyl(g, 0.018, 0.016, 0.03, gold, x + Math.sign(x) * 0.012, 0.015, z + Math.sign(z) * 0.012, 10); });
  rbox(g, W, 0.2, D, 0.08, f, 0, L + 0.1, 0);
  for (const s of [-1, 1]) rbox(g, W / 2 - 0.16, 0.14, D - 0.26, 0.06, f, s * (W / 4 - 0.04), L + 0.27, 0.08);
  rbox(g, W - 0.12, 0.5, 0.2, 0.09, f, 0, L + 0.42, -D / 2 + 0.12);
  tufts(g, f, -W / 2 + 0.18, W / 2 - 0.18, L + 0.38, L + 0.62, -D / 2 + 0.225, 6, 2, 0.011);
  for (const s of [-1, 1]) rbox(g, 0.17, 0.36, D, 0.085, f, s * (W / 2 - 0.085), L + 0.3, 0);
  return finish(g, { w: W, d: D, h: L + 0.67, top: L + 0.34 });
};
// Chesterfield in Sesselbreite oder als Sofa
function chester(v, W) {
  const g = new THREE.Group(), f = mat.fabric(v), wd = showWood();
  const D = 0.9, L = 0.12;
  legs4(g, W - 0.1, D - 0.1, 0.05, (x, z) => turnedLeg(g, L, 0.035, wd, x, z));
  rbox(g, W - 0.34, 0.36, D - 0.12, 0.05, f, 0, L + 0.18, 0.02);
  rbox(g, W - 0.4, 0.13, D - 0.3, 0.05, f, 0, L + 0.42, 0.1);
  rbox(g, W, 0.42, 0.24, 0.07, f, 0, L + 0.5, -D / 2 + 0.12);
  for (const s of [-1, 1]) {
    rbox(g, 0.22, 0.5, D, 0.06, f, s * (W / 2 - 0.11), L + 0.25, 0);
    cyl(g, 0.13, 0.13, D, f, s * (W / 2 - 0.11), L + 0.55, 0, 20).rotation.x = Math.PI / 2;
    tufts(g, f, s * (W / 2 - 0.2) - 0.01, s * (W / 2 - 0.02) - 0.01, L + 0.3, L + 0.5, D / 2 + 0.002, 2, 2, 0.01);
  }
  cyl(g, 0.12, 0.12, W - 0.1, f, 0, L + 0.72, -D / 2 + 0.12, 20).rotation.z = Math.PI / 2;
  tufts(g, f, -W / 2 + 0.25, W / 2 - 0.25, L + 0.38, L + 0.66, -D / 2 + 0.245, Math.max(3, Math.round((W - 0.5) / 0.18)), 3, 0.013);
  return finish(g, { w: W, d: D, h: L + 0.85, top: L + 0.49 });
}
LV.chesterChair = (v) => chester(v, 1.08);
// Muschelsofa: Rücken aus senkrechten Steppkanälen, im Bogen angeordnet
function shellSofa(v, W) {
  const g = new THREE.Group(), f = mat.fabric(v), gold = mat.metal(GOLD);
  const D = 0.86, L = 0.12;
  legs4(g, W - 0.2, D - 0.3, 0.04, (x, z) => { cyl(g, 0.022, 0.014, L, gold, x, L / 2, z, 10); });
  rbox(g, W - 0.12, 0.22, D - 0.12, 0.1, f, 0, L + 0.11, 0.04);
  rbox(g, W - 0.3, 0.12, D - 0.32, 0.06, f, 0, L + 0.27, 0.1);
  const n = Math.max(5, Math.round(W / 0.24)), R = W * 0.62, span = Math.min(2.0, W / R);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5, a = t * span, ht = 0.34 + 0.26 * Math.cos(t * Math.PI) ** 1.5;
    const x = Math.sin(a) * R, z = -Math.cos(a) * R + R - D / 2 + 0.1 + Math.abs(t) * 0.15;
    const ch = rbox(g, W / n + 0.01, ht + 0.22, 0.17, 0.085, f, x * 0.98, L + 0.2 + (ht + 0.22) / 2, z);
    ch.rotation.y = -a;
  }
  return finish(g, { w: W, d: D, h: L + 0.82, top: L + 0.33 });
}
LV.sofaShell = (v) => shellSofa(v, 1.75);
LV.chairShell = (v) => shellSofa(v, 0.9);
// Landhaus-Sofa mit Volant (Rüschenrock), weichen Kissen und Rollarmen
function skirtSofa(v, W, seats) {
  const g = new THREE.Group(), f = mat.fabric(v), fd = dsMat(f);
  const D = 0.88, SK = 0.24;
  rbox(g, W - 0.06, 0.2, D - 0.06, 0.03, f, 0, SK + 0.04, 0);
  for (const [w, x, z, ry] of [[W, 0, D / 2, 0], [W, 0, -D / 2, Math.PI], [D, W / 2, 0, Math.PI / 2], [D, -W / 2, 0, -Math.PI / 2]]) {
    const geo = G(`skirt${w}|${SK}`, () => curtainPanel(w, SK, f).geometry);
    const p = mesh(geo, fd, x, SK / 2 + 0.015, z, g); p.rotation.y = ry; p.scale.z = 0.35;
  }
  const sw = (W - 0.34) / seats;
  for (let i = 0; i < seats; i++) {
    const x = -W / 2 + 0.17 + (i + 0.5) * sw;
    rbox(g, sw - 0.01, 0.16, D - 0.26, 0.07, f, x, SK + 0.22, 0.08);
    const b = rbox(g, sw - 0.02, 0.48, 0.2, 0.1, f, x, SK + 0.48, -D / 2 + 0.16); b.rotation.x = -0.14;
  }
  rbox(g, W - 0.1, 0.42, 0.14, 0.06, f, 0, SK + 0.36, -D / 2 + 0.07);
  for (const s of [-1, 1]) {
    rbox(g, 0.17, 0.3, D - 0.02, 0.06, f, s * (W / 2 - 0.085), SK + 0.26, 0);
    cyl(g, 0.11, 0.11, D, f, s * (W / 2 - 0.07), SK + 0.4, 0, 20).rotation.x = Math.PI / 2;
  }
  return finish(g, { w: W, d: D, h: SK + 0.74, top: SK + 0.3 });
}
LV.sofaSkirt = (v) => skirtSofa(v, 1.95, 3);
LV.chairSkirt = (v) => skirtSofa(v, 0.92, 1);
// Ecksofa mit Récamiere rechts
LV.sofaCorner = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), bl = mat.metal(BLACKM);
  const W = 2.6, D = 0.92, C = 1.65, L = 0.12;
  const z0 = -C / 2;                                  // Rückseite
  const legs = [[-W / 2 + 0.08, z0 + 0.08], [W / 2 - 0.08, z0 + 0.08], [-W / 2 + 0.08, z0 + D - 0.08], [W / 2 - 0.08, C / 2 - 0.08], [W / 2 - 0.85, C / 2 - 0.08], [0, z0 + D - 0.08]];
  for (const [x, z] of legs) cyl(g, 0.02, 0.016, L, bl, x, L / 2, z, 8);
  rbox(g, W, 0.2, D, 0.04, f, 0, L + 0.1, z0 + D / 2);
  rbox(g, 0.92, 0.2, C - D + 0.02, 0.04, f, W / 2 - 0.46, L + 0.1, z0 + D + (C - D) / 2 - 0.01);
  // Sitzpolster
  const sw = (W - 0.94 - 0.2) / 2;
  for (let i = 0; i < 2; i++) rbox(g, sw - 0.01, 0.15, D - 0.24, 0.05, f, -W / 2 + 0.2 + (i + 0.5) * sw, L + 0.27, z0 + 0.24 + (D - 0.24) / 2);
  rbox(g, 0.88, 0.15, C - 0.26, 0.05, f, W / 2 - 0.46, L + 0.27, z0 + 0.24 + (C - 0.26) / 2);
  // Rücken + Rückenkissen
  rbox(g, W, 0.42, 0.2, 0.05, f, 0, L + 0.41, z0 + 0.1);
  for (let i = 0; i < 3; i++) { const b = rbox(g, (W - 0.2) / 3 - 0.02, 0.42, 0.16, 0.07, f, -W / 2 + 0.2 + (i + 0.5) * (W - 0.2) / 3 - 0.1, L + 0.52, z0 + 0.26); b.rotation.x = -0.12; }
  rbox(g, 0.18, 0.42, D, 0.06, f, -W / 2 + 0.09, L + 0.3, z0 + D / 2);
  rbox(g, 0.16, 0.3, C, 0.06, f, W / 2 - 0.08, L + 0.26, 0);
  return finish(g, { w: W, d: C, h: L + 0.73, top: L + 0.35 });
};
// Modulsofa „Wolke“: drei tiefe, runde Module
LV.sofaCloud = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v);
  const n = 3, MW = 0.96, D = 1.05;
  const W = n * MW;
  rbox(g, W - 0.06, 0.08, D - 0.08, 0.02, mat.matte(0x2a2622), 0, 0.04, 0);
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + (i + 0.5) * MW;
    rbox(g, MW - 0.01, 0.3, D, 0.13, f, x, 0.23, 0);
    rbox(g, MW - 0.06, 0.16, D - 0.32, 0.08, f, x, 0.44, 0.12);
    const b = rbox(g, MW - 0.06, 0.52, 0.28, 0.14, f, x, 0.62, -D / 2 + 0.17); b.rotation.x = -0.08;
  }
  for (const s of [-1, 1]) rbox(g, 0.24, 0.5, D, 0.12, f, s * (W / 2 + 0.1), 0.33, 0);
  return finish(g, { w: W + 0.44, d: D, h: 0.88, top: 0.52 });
};
// Mid-Century-Sofa: Holzrahmen, schräge Beine, geknöpfte Kissen
LV.sofaMidcentury = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), wd = mat.wood({ id: 'teak', tone: [164, 108, 62] });
  const W = 1.95, D = 0.82, L = 0.2;
  legs4(g, W - 0.14, D - 0.12, 0.03, (x, z) => taperLeg(g, L + 0.02, 0.022, 0.014, wd, x, z, 0.14));
  rbox(g, W - 0.08, 0.06, D - 0.04, 0.01, wd, 0, L + 0.03, 0);
  for (let i = 0; i < 3; i++) {
    const x = -W / 2 + 0.12 + (i + 0.5) * (W - 0.24) / 3;
    rbox(g, (W - 0.24) / 3 - 0.01, 0.15, D - 0.2, 0.04, f, x, L + 0.135, 0.06);
    const b = rbox(g, (W - 0.24) / 3 - 0.02, 0.42, 0.13, 0.05, f, x, L + 0.44, -D / 2 + 0.13); b.rotation.x = -0.18;
    sph(g, 0.014, f, x, L + 0.46, -D / 2 + 0.2, 8);
  }
  for (const s of [-1, 1]) {
    box(g, 0.05, 0.05, D - 0.04, wd, s * (W / 2 - 0.05), L + 0.32, 0);
    box(g, 0.04, 0.3, 0.04, wd, s * (W / 2 - 0.05), L + 0.17, D / 2 - 0.08);
    box(g, 0.04, 0.5, 0.04, wd, s * (W / 2 - 0.05), L + 0.27, -D / 2 + 0.06).rotation.x = -0.18;
  }
  return finish(g, { w: W, d: D, h: L + 0.68, top: L + 0.21 });
};

// ================================================================ STÜHLE
// Bugholz-Armlehnstuhl
LV.chairBentArm = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  cyl(g, 0.22, 0.22, 0.012, caneMat(), 0, 0.462, 0, 24);
  tor(g, 0.225, 0.02, w, 0, 0.455, 0, 6, 28).rotation.x = Math.PI / 2;
  tor(g, 0.18, 0.009, w, 0, 0.2, 0, 5, 20).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    taperLeg(g, 0.45, 0.017, 0.015, w, s * 0.16, 0.14, 0.05);
    const rl = cyl(g, 0.017, 0.015, 0.76, w, s * 0.16, 0.38, -0.18, 10); rl.rotation.x = -0.06;
  }
  // Rücken + durchgehende Armlehne als Bogen
  const arm = tor(g, 0.24, 0.016, w, 0, 0.66, -0.02, 6, 28, Math.PI); arm.rotation.x = -Math.PI / 2; arm.scale.set(1, 0.95, 1);
  for (const s of [-1, 1]) cyl(g, 0.013, 0.013, 0.21, w, s * 0.235, 0.555, 0.04, 8);
  const loop = tor(g, 0.14, 0.012, w, 0, 0.76, -0.2, 6, 18, Math.PI); loop.scale.set(1, 0.9, 1);
  return finish(g, { w: 0.52, d: 0.52, h: 0.92, top: 0.47, chair: true });
};
// Polsterstuhl „Louis“ mit Medaillonrücken
LV.chairLouis = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), w = mat.wood({ id: 'louis', hex: 0xf1ece2, paint: true }), gold = mat.metal(GOLD);
  legs4(g, 0.46, 0.42, 0.03, (x, z) => turnedLeg(g, 0.42, 0.024, w, x, z));
  rbox(g, 0.5, 0.06, 0.46, 0.015, w, 0, 0.43, 0);
  rbox(g, 0.46, 0.08, 0.42, 0.035, f, 0, 0.49, 0.01);
  for (const s of [-1, 1]) cyl(g, 0.015, 0.016, 0.36, w, s * 0.19, 0.64, -0.2, 8);
  const back = new THREE.Group(); back.position.set(0, 0.8, -0.21); back.rotation.x = -0.1; g.add(back);
  const fr = tor(back, 0.17, 0.018, w, 0, 0, 0, 8, 36); fr.scale.set(1, 1.25, 1);
  const pad = sph(back, 0.165, f, 0, 0, 0.0, 20); pad.scale.set(1, 1.25, 0.18);
  sph(back, 0.025, gold, 0, 0.23, 0.01, 8).scale.set(1.4, 1, 0.5);
  return finish(g, { w: 0.5, d: 0.5, h: 1.04, top: 0.53, chair: true });
};
// Windsor-Stuhl mit Sprossenbogen
LV.chairWindsor = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  mesh(superLatheG('windsorseat', 0.24, 0.22, 2.6, [[0.02, 0], [0, 0.02], [0, 0.04], [0.01, 0.045], [0.24, 0.035]], 32), w, 0, 0.42, 0, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) taperLeg(g, 0.43, 0.02, 0.016, w, sx * 0.17, sz * 0.15, 0.1);
  const h = cyl(g, 0.01, 0.01, 0.36, w, 0, 0.17, 0, 6); h.rotation.z = Math.PI / 2;
  const bow = tor(g, 0.2, 0.016, w, 0, 0.7, -0.17, 6, 24, Math.PI); bow.scale.set(1, 1.4, 1); bow.rotation.x = -0.12;
  for (let i = -3; i <= 3; i++) { const sp = cyl(g, 0.007, 0.008, 0.46, w, i * 0.05, 0.68, -0.17 - 0.012, 6); sp.rotation.x = -0.12; }
  return finish(g, { w: 0.48, d: 0.46, h: 0.99, top: 0.465, chair: true });
};
// Schalenstuhl mit Holzbeinen
LV.chairShellModern = (v) => {
  const g = new THREE.Group(), sm = dsMat(mat.shiny(v.hex)), wd = mat.wood({ id: 'esche', tone: [218, 196, 158] }), wire = mat.metal(BLACKM);
  const shell = mesh(shellBackG('modernchair', [[0.2, 0], [0.22, 0.02], [0.235, 0.12], [0.24, 0.36], [0.23, 0.4], [0.222, 0.38], [0.215, 0.14], [0.2, 0.04]], Math.PI * 1.2, 0.08, 0.55), sm, 0, 0.44, -0.02, g);
  mesh(superDiscG(0.205, 0.2, 2.4), sm, 0, 0.455, 0, g);
  rbox(g, 0.42, 0.03, 0.4, 0.015, sm, 0, 0.445, 0.02);
  legs4(g, 0.36, 0.36, 0.0, (x, z) => taperLeg(g, 0.44, 0.017, 0.012, wd, x, z, 0.16));
  for (const s of [-1, 1]) { const c = cyl(g, 0.004, 0.004, 0.42, wire, 0, 0.22, 0, 4); c.rotation.z = Math.PI / 2; c.rotation.y = s * Math.PI / 4; }
  return finish(g, { w: 0.48, d: 0.5, h: 0.84, top: 0.47, chair: true });
};
// Rattan-Stuhl mit Wiener Geflecht im Rücken
LV.chairRattan = (v) => {
  const g = new THREE.Group(), rt = rattanMat(v), cane = caneMat(), cushion = mat.fabric({ id: 'leinen-natur', hex: 0xd6c8ae, weave: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.018, 0.018, sz < 0 ? 0.9 : 0.45, rt, sx * 0.2, (sz < 0 ? 0.9 : 0.45) / 2, sz * 0.2, 10);
  for (const y of [0.15, 0.44]) for (const [w, x, z, ry] of [[0.4, 0, 0.2, 0], [0.4, 0, -0.2, 0], [0.4, 0.2, 0, Math.PI / 2], [0.4, -0.2, 0, Math.PI / 2]]) { const r = cyl(g, 0.012, 0.012, w, rt, x, y, z, 8); r.rotation.z = Math.PI / 2; r.rotation.y = ry; }
  box(g, 0.4, 0.01, 0.4, cane, 0, 0.45, 0);
  rbox(g, 0.4, 0.05, 0.38, 0.02, cushion, 0, 0.48, 0.01);
  box(g, 0.38, 0.32, 0.008, cane, 0, 0.7, -0.2);
  const top = tor(g, 0.2, 0.016, rt, 0, 0.88, -0.2, 6, 20, Math.PI); top.scale.set(1, 0.2, 1);
  const r2 = cyl(g, 0.012, 0.012, 0.4, rt, 0, 0.54, -0.2, 8); r2.rotation.z = Math.PI / 2;
  return finish(g, { w: 0.44, d: 0.44, h: 0.92, top: 0.5, chair: true });
};
// Landhaus-Sprossenstuhl mit Binsensitz
LV.chairLadder = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), rush = rattanMat({ id: 'binse', hex: 0xb79c62 });
  for (const sx of [-1, 1]) {
    turnedLeg(g, 0.45, 0.02, w, sx * 0.2, 0.18);
    cyl(g, 0.018, 0.02, 1.0, w, sx * 0.19, 0.5, -0.19, 10);
    sph(g, 0.024, w, sx * 0.19, 1.01, -0.19, 8);
  }
  rbox(g, 0.44, 0.04, 0.42, 0.012, rush, 0, 0.45, 0);
  for (let i = 0; i < 4; i++) { const sl = rbox(g, 0.36, 0.05, 0.016, 0.006, w, 0, 0.6 + i * 0.1, -0.19); sl.scale.set(1, 1, 1); }
  for (const y of [0.18, 0.28]) { const r = cyl(g, 0.009, 0.009, 0.4, w, 0, y, 0.18, 6); r.rotation.z = Math.PI / 2; const r2 = cyl(g, 0.009, 0.009, 0.36, w, 0.2, y, 0, 6); r2.rotation.x = Math.PI / 2; const r3 = r2.clone(); r3.position.x = -0.2; g.add(r3); }
  return finish(g, { w: 0.46, d: 0.44, h: 1.03, top: 0.47, chair: true });
};
// Pariser Bistrostuhl mit geflochtenem Sitz
LV.chairBistro = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), weave = mat.fabric({ id: 'bistrogeflecht', hex: 0xece4d4, pattern: (S) => P.gingham(S, { bg: [238, 232, 218], fg: [180, 60, 70], n: 10 }), rep: 2 });
  for (const sx of [-1, 1]) {
    taperLeg(g, 0.46, 0.012, 0.012, m, sx * 0.17, 0.17, 0.06);
    const b = cyl(g, 0.012, 0.012, 0.88, m, sx * 0.18, 0.44, -0.17, 8); b.rotation.x = -0.08;
  }
  mesh(superLatheG('bistroseat', 0.21, 0.2, 3, [[0.21, 0], [0, 0], [0, 0.03], [0.21, 0.03]], 32), weave, 0, 0.44, 0, g);
  tor(g, 0.21, 0.01, m, 0, 0.47, 0, 6, 28).rotation.x = Math.PI / 2;
  for (const y of [0.66, 0.8]) { const r = tor(g, 0.19, 0.01, m, 0, y, -0.12, 6, 20, Math.PI); r.rotation.x = -Math.PI / 2 + 0.25; r.scale.set(1, 0.45, 1); }
  for (let i = -2; i <= 2; i++) cyl(g, 0.006, 0.006, 0.14, m, i * 0.07, 0.73, -0.19, 6);
  tor(g, 0.15, 0.007, m, 0, 0.2, 0, 5, 20).rotation.x = Math.PI / 2;
  return finish(g, { w: 0.44, d: 0.46, h: 0.88, top: 0.47, chair: true });
};
// Barhocker aus Rattan mit Fußring
LV.barStool = (v) => {
  const g = new THREE.Group(), rt = rattanMat(v), m = mat.metal(BRASS), cushion = mat.fabric({ id: 'leinen-natur', hex: 0xd6c8ae, weave: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) taperLeg(g, 0.68, 0.016, 0.014, rt, sx * 0.15, sz * 0.15, 0.06);
  tor(g, 0.19, 0.01, m, 0, 0.26, 0, 6, 24).rotation.x = Math.PI / 2;
  mesh(superLatheG('barseat', 0.19, 0.19, 2.4, [[0.19, 0], [0.02, 0], [0, 0.02], [0, 0.05], [0.19, 0.05]], 32), rt, 0, 0.66, 0, g);
  mesh(latheG('barcush', [[0, 0], [0.17, 0], [0.18, 0.02], [0.17, 0.04], [0, 0.045]], 24), cushion, 0, 0.71, 0, g);
  mesh(shellBackG('barback', [[0.19, 0], [0.2, 0.05], [0.2, 0.17], [0.185, 0.18], [0.18, 0.05]], Math.PI * 0.9, 0.0, 0.0, 20), rt, 0, 0.7, 0, g);
  return finish(g, { w: 0.42, d: 0.42, h: 0.9, top: 0.76, chair: true });
};

// ================================================================ SCHREIBTISCHSTÜHLE
function starBase(g, m, h = 0.4, R = 0.3) {
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + Math.PI / 2;
    const leg = rbox(g, R, 0.035, 0.05, 0.015, m, Math.cos(a) * R / 2, 0.085, Math.sin(a) * R / 2); leg.rotation.y = -a;
    sph(g, 0.028, mat.shiny(0x1c1c1c), Math.cos(a) * (R - 0.02), 0.03, Math.sin(a) * (R - 0.02), 10);
  }
  cyl(g, 0.045, 0.05, 0.05, m, 0, 0.09, 0, 14);
  cyl(g, 0.025, 0.025, h - 0.1, mat.metal({ id: 'chrom', hex: 0xf2f4f7, metal: true, rough: 0.04 }), 0, 0.1 + (h - 0.1) / 2, 0, 12);
}
// Chefsessel „Chesterfield“ (Leder geknöpft, drehbar)
LV.deskChester = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), m = mat.metal(BRASS);
  starBase(g, m, 0.42);
  rbox(g, 0.56, 0.12, 0.52, 0.04, f, 0, 0.46, 0.02);
  rbox(g, 0.46, 0.08, 0.42, 0.04, f, 0, 0.54, 0.05);
  const back = rbox(g, 0.58, 0.62, 0.14, 0.05, f, 0, 0.86, -0.24); back.rotation.x = -0.1;
  tufts(g, f, -0.22, 0.22, 0.66, 1.08, -0.15, 4, 4, 0.011);
  for (const s of [-1, 1]) { rbox(g, 0.1, 0.2, 0.48, 0.04, f, s * 0.29, 0.6, 0.0); cyl(g, 0.055, 0.055, 0.48, f, s * 0.29, 0.7, 0.0, 14).rotation.x = Math.PI / 2; }
  return finish(g, { w: 0.68, d: 0.62, h: 1.18, top: 0.58, chair: true });
};
// Samt-Drehstuhl mit Schalenrücken auf goldenem Fußkreuz
LV.deskVelvet = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), m = mat.metal(GOLD);
  starBase(g, m, 0.42, 0.28);
  mesh(latheG('dvseat', [[0, 0], [0.25, 0], [0.265, 0.03], [0.26, 0.08], [0.23, 0.1], [0, 0.105]], 28), f, 0, 0.42, 0.01, g);
  mesh(shellBackG('deskvelvet', [[0.255, 0], [0.275, 0.08], [0.285, 0.28], [0.27, 0.4], [0.245, 0.42], [0.228, 0.36], [0.222, 0.12]], Math.PI * 1.2, 0.14, 0.55), f, 0, 0.44, 0, g);
  for (let k = 0; k < 5; k++) { const a = Math.PI + (k - 2) * 0.32; const r = cyl(g, 0.003, 0.003, 0.24, f, Math.sin(a) * 0.282, 0.64, Math.cos(a) * 0.282, 4); r.scale.set(1, 1, 1); }
  return finish(g, { w: 0.6, d: 0.6, h: 0.88, top: 0.53, chair: true });
};
// Holz-Drehstuhl „Bankier“ (Sprossen, Armlehnen, Rollen)
LV.deskBanker = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), m = mat.metal(BLACKM);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = rbox(g, 0.3, 0.035, 0.04, 0.012, w, Math.cos(a) * 0.15, 0.12, Math.sin(a) * 0.15); leg.rotation.set(0, -a, 0.35);
    sph(g, 0.026, mat.shiny(0x1c1c1c), Math.cos(a) * 0.28, 0.026, Math.sin(a) * 0.28, 10);
  }
  cyl(g, 0.03, 0.03, 0.2, m, 0, 0.3, 0, 10);
  mesh(superLatheG('bankerseat', 0.25, 0.23, 2.6, [[0.02, 0], [0, 0.02], [0, 0.04], [0.01, 0.045], [0.25, 0.035]], 32), w, 0, 0.42, 0, g);
  const arm = tor(g, 0.25, 0.022, w, 0, 0.66, -0.01, 6, 28, Math.PI); arm.rotation.x = -Math.PI / 2;
  rbox(g, 0.5, 0.06, 0.03, 0.01, w, 0, 0.7, -0.24).rotation.x = -0.1;
  for (let i = -4; i <= 4; i++) { const a = Math.PI + i * 0.32; cyl(g, 0.008, 0.008, 0.22, w, Math.sin(a) * 0.245, 0.56, Math.cos(a) * 0.245, 6); }
  return finish(g, { w: 0.6, d: 0.56, h: 0.74, top: 0.465, chair: true });
};
// Bürostuhl „Atelier“: gepolstert, mit Armlehnen
LV.deskModern = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), m = mat.metal(BLACKM);
  starBase(g, m, 0.44);
  rbox(g, 0.5, 0.09, 0.48, 0.04, f, 0, 0.48, 0.02);
  const back = rbox(g, 0.46, 0.56, 0.08, 0.06, f, 0, 0.88, -0.24); back.rotation.x = -0.12;
  box(g, 0.06, 0.4, 0.03, m, 0, 0.66, -0.26).rotation.x = -0.12;
  for (const s of [-1, 1]) { box(g, 0.025, 0.2, 0.025, m, s * 0.26, 0.6, -0.02); rbox(g, 0.06, 0.03, 0.26, 0.012, mat.shiny(0x222222), s * 0.26, 0.71, 0.0); }
  return finish(g, { w: 0.62, d: 0.62, h: 1.18, top: 0.53, chair: true });
};

// ================================================================ SITZKISSEN, POUFS, KISSEN
LV.floorCushion = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v);
  rbox(g, 0.6, 0.13, 0.6, 0.06, f, 0, 0.065, 0);
  tufts(g, f, -0.25, 0.25, -0.25, 0.25, 0, 3, 3, 0.012);
  g.children.slice(1).forEach((b) => { b.position.set(b.position.x, 0.13, b.position.y); b.scale.set(1, 0.6, 1); });
  return finish(g, { w: 0.6, d: 0.6, h: 0.13, top: 0.13 });
};
LV.floorCushionRound = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v);
  mesh(latheG('fcround', [[0, 0], [0.3, 0], [0.33, 0.04], [0.325, 0.1], [0.28, 0.14], [0.05, 0.15], [0, 0.14]], 32), f, 0, 0, 0, g);
  tor(g, 0.33, 0.01, f, 0, 0.07, 0, 6, 40).rotation.x = Math.PI / 2;
  sph(g, 0.03, f, 0, 0.145, 0, 10).scale.set(1, 0.5, 1);
  return finish(g, { w: 0.68, d: 0.68, h: 0.15, top: 0.15 });
};
LV.knitPouf = (v) => {
  const g = new THREE.Group(), k = knitMat(v);
  mesh(latheG('knitpouf', [[0, 0], [0.22, 0], [0.26, 0.04], [0.27, 0.18], [0.25, 0.32], [0.18, 0.37], [0, 0.38]], 32), k, 0, 0, 0, g);
  return finish(g, { w: 0.54, d: 0.54, h: 0.38, top: 0.38 });
};
LV.leatherPouf = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), stitch = mat.matte(lighten(v.hex, 0.45));
  mesh(latheG('lpouf', [[0, 0], [0.22, 0], [0.27, 0.04], [0.29, 0.14], [0.27, 0.27], [0.22, 0.3], [0, 0.31]], 28), f, 0, 0, 0, g);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const s = tor(g, 0.29, 0.003, stitch, 0, 0.15, 0, 4, 6, 0.35); s.rotation.set(Math.PI / 2, 0, a); }
  tor(g, 0.1, 0.004, stitch, 0, 0.305, 0, 4, 24).rotation.x = Math.PI / 2;
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; sph(g, 0.03, stitch, Math.cos(a) * 0.17, 0.298, Math.sin(a) * 0.17, 6).scale.set(1, 0.12, 0.5); }
  return finish(g, { w: 0.58, d: 0.58, h: 0.31, top: 0.31 });
};
LV.beanBag = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v);
  const b = sph(g, 0.42, f, 0, 0.3, 0, 24); b.scale.set(1, 0.72, 1);
  const s = sph(g, 0.3, f, 0, 0.5, -0.18, 20); s.scale.set(1.15, 0.8, 0.6);
  const d = sph(g, 0.26, f, 0, 0.44, 0.1, 18); d.scale.set(1.1, 0.35, 1);
  return finish(g, { w: 0.86, d: 0.86, h: 0.72, top: 0.5 });
};
// Kissen (place 'top')
LV.cushionSet = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), a = mat.fabric({ id: 'samt-creme', hex: 0xe8dcc8, velvet: true }), b = mat.fabric({ id: 'gruen', hex: 0x2c5040, velvet: true });
  const c1 = rbox(g, 0.45, 0.45, 0.14, 0.07, a, -0.08, 0.22, -0.06); c1.rotation.set(-0.25, 0.15, 0.03);
  const c2 = rbox(g, 0.4, 0.4, 0.13, 0.065, f, 0.1, 0.2, 0.02); c2.rotation.set(-0.2, -0.12, -0.05);
  const c3 = rbox(g, 0.34, 0.24, 0.12, 0.06, b, 0.0, 0.13, 0.12); c3.rotation.set(-0.15, 0.05, 0);
  return finish(g, { w: 0.62, d: 0.36, h: 0.45, top: null });
};
LV.cushionRound = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v);
  const c = sph(g, 0.2, f, 0, 0.2, 0, 24); c.scale.set(1, 1, 0.33); c.rotation.x = -0.25;
  const bt = sph(g, 0.022, f, 0, 0.21, 0.065, 8); bt.scale.set(1, 1, 0.6);
  return finish(g, { w: 0.4, d: 0.2, h: 0.42, top: null });
};
LV.bolster = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), gold = mat.metal(GOLD);
  cyl(g, 0.09, 0.09, 0.5, f, 0, 0.09, 0, 20).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const e = sph(g, 0.09, f, s * 0.25, 0.09, 0, 16); e.scale.set(0.35, 1, 1);
    sph(g, 0.018, gold, s * 0.285, 0.09, 0, 8);
    mesh(latheG('tassel', [[0, 0], [0.02, 0.0], [0.016, 0.05], [0.006, 0.07], [0, 0.075]], 10), gold, s * 0.3, 0.02, 0, g);
  }
  return finish(g, { w: 0.64, d: 0.18, h: 0.18, top: null });
};
LV.tasselCushion = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), tas = mat.matte(0xe8d9b8);
  const c = rbox(g, 0.46, 0.46, 0.15, 0.075, f, 0, 0.23, 0); c.rotation.x = -0.22;
  for (const sx of [-1, 1]) for (const sy of [0, 1]) mesh(latheG('ctassel', [[0, 0], [0.014, 0.0], [0.012, 0.045], [0.005, 0.06], [0, 0.065]], 8), tas, sx * 0.23, sy * 0.44 + 0.0, -sy * 0.1 + 0.01, g).rotation.z = sx * 0.6;
  return finish(g, { w: 0.5, d: 0.26, h: 0.47, top: null });
};
LV.throwBlanket = (v) => {
  const g = new THREE.Group(), k = knitMat(v);
  for (let i = 0; i < 3; i++) rbox(g, 0.42, 0.045, 0.3, 0.02, k, 0, 0.0225 + i * 0.044, 0).rotation.y = (i - 1) * 0.04;
  const fold = cyl(g, 0.065, 0.065, 0.42, k, 0, 0.065, 0.15, 16); fold.rotation.z = Math.PI / 2; fold.scale.set(1, 1, 1);
  return finish(g, { w: 0.44, d: 0.36, h: 0.14, top: 0.14 });
};

// ================================================================ KÖRBE
const basketG = (key, A, B, n, Hh, flare = 0.02, rim = true) => superLatheG('bask' + key, A, B, n, [[0.04 + flare, 0], [flare, 0.02], [flare * 0.3, Hh * 0.6], [0, Hh], [-0.006, Hh + (rim ? 0.012 : 0)], [0.012, Hh + (rim ? 0.014 : 0)], [0.014, Hh - 0.01], [0.016 + flare * 0.3, Hh * 0.6], [0.02 + flare, 0.02], [Math.min(A, B) * 0.95, 0.018]], 40);
const basketBottom = (g, m, A, B, n, flare) => mesh(superDiscG(A - 0.04 - flare, B - 0.04 - flare, n), m, 0, 0.001, 0, g).rotation.x = Math.PI;
// großer Rattankorb mit Henkeln
LV.basketHandles = (v) => {
  const g = new THREE.Group(), m = weaveMat(v);
  mesh(basketG('henkel', 0.24, 0.24, 2, 0.42, 0.04), m, 0, 0, 0, g);
  basketBottom(g, m, 0.24, 0.24, 2, 0.04);
  for (const s of [-1, 1]) { const h = tor(g, 0.07, 0.014, m, s * 0.235, 0.4, 0, 6, 14, Math.PI); h.rotation.y = Math.PI / 2; }
  return finish(g, { w: 0.52, d: 0.48, h: 0.48, top: null });
};
// Bauchkorb aus Seegras mit umgeschlagenem Rand
LV.basketBelly = (v) => {
  const g = new THREE.Group(), m = weaveMat(v);
  mesh(superLatheG('belly', 0.22, 0.22, 2, [[0.08, 0], [0.02, 0.06], [-0.02, 0.2], [0, 0.34], [0.03, 0.42], [-0.01, 0.47], [-0.03, 0.43], [0.0, 0.4], [0.04, 0.4], [0.02, 0.2], [0.06, 0.05], [0.12, 0.03]], 40), m, 0, 0, 0, g);
  mesh(superDiscG(0.14, 0.14, 2), m, 0, 0.001, 0, g).rotation.x = Math.PI;
  return finish(g, { w: 0.5, d: 0.5, h: 0.48, top: null });
};
// Wäschekorb mit Deckel
LV.laundryBasket = (v) => {
  const g = new THREE.Group(), m = weaveMat(v), liner = mat.fabric({ id: 'leinen', hex: 0xbab7af, weave: true });
  mesh(basketG('laundry', 0.22, 0.18, 4, 0.58, 0.03, false), m, 0, 0, 0, g);
  basketBottom(g, m, 0.22, 0.18, 4, 0.03);
  mesh(superLatheG('laundrylid', 0.235, 0.195, 4, [[0.0, 0], [-0.01, 0.01], [0, 0.04], [0.235 * 0.9, 0.05]], 40), m, 0, 0.585, 0, g);
  sph(g, 0.025, m, 0, 0.64, 0, 10).scale.set(1, 0.6, 1);
  return finish(g, { w: 0.48, d: 0.4, h: 0.66, top: null });
};
// Pflanzkorb mit Monstera
LV.plantBasket = (v) => {
  const g = new THREE.Group(), m = weaveMat(v), leafM = cached('monstera', () => new THREE.MeshStandardMaterial({ color: 0x2f6a3c, roughness: 0.6, side: THREE.DoubleSide })), stem = mat.matte(0x4c7a3a);
  mesh(basketG('plant', 0.2, 0.2, 2, 0.34, 0.03), m, 0, 0, 0, g);
  basketBottom(g, m, 0.2, 0.2, 2, 0.03);
  mesh(superDiscG(0.18, 0.18, 2), mat.matte(0x3b2a1e), 0, 0.31, 0, g);
  const leaf = G('monsteraleaf', () => {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.14, 0.04, 0.17, 0.22, 0, 0.3); s.bezierCurveTo(-0.17, 0.22, -0.14, 0.04, 0, 0);
    for (const [x, y] of [[0.06, 0.12], [-0.06, 0.12], [0.07, 0.2], [-0.07, 0.2]]) { const h = new THREE.Path(); h.absellipse(x, y, 0.018, 0.03, 0, Math.PI * 2, true, Math.sign(x) * 0.6); s.holes.push(h); }
    return new THREE.ShapeGeometry(s, 8);
  });
  const r = mulberry(12);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + r(), tilt = 0.35 + r() * 0.5, len = 0.35 + r() * 0.45;
    const st = cyl(g, 0.006, 0.008, len, stem, Math.cos(a) * Math.sin(tilt) * len / 2, 0.31 + Math.cos(tilt) * len / 2, Math.sin(a) * Math.sin(tilt) * len / 2, 5);
    st.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    const lf = mesh(leaf, leafM, Math.cos(a) * Math.sin(tilt) * len, 0.31 + Math.cos(tilt) * len, Math.sin(a) * Math.sin(tilt) * len, g);
    lf.rotation.set(-1.0 - r() * 0.35, Math.atan2(-Math.cos(a), -Math.sin(a)), 0, 'YXZ'); lf.scale.setScalar(0.8 + r() * 0.5);
  }
  return finish(g, { w: 0.9, d: 0.9, h: 1.1, top: null });
};
// Picknickkorb mit Deckel und Vichy-Tuch (place 'top')
LV.picnicBasket = (v) => {
  const g = new THREE.Group(), m = weaveMat(v), cloth = mat.fabric({ id: 'vichy-rosa', hex: 0xf1d9da, pattern: (S) => P.gingham(S, { bg: [251, 245, 242], fg: [224, 161, 171], n: 6 }), rep: 3 }), wd = mat.wood({ id: 'eiche', tone: [196, 154, 108] });
  mesh(basketG('picnic', 0.21, 0.14, 5, 0.2, 0.01, false), m, 0, 0, 0, g);
  for (const s of [-1, 1]) { const lid = rbox(g, 0.21, 0.02, 0.28, 0.008, m, s * 0.105, 0.215, 0); lid.rotation.z = -s * 0.08; }
  const hd = tor(g, 0.16, 0.012, wd, 0, 0.22, 0, 6, 24, Math.PI); hd.scale.set(1, 0.9, 1);
  mesh(G('picniccloth', () => curtainPanel(0.2, 0.12, cloth).geometry), dsMat(cloth), 0.1, 0.17, 0.145, g).rotation.x = 0.1;
  return finish(g, { w: 0.44, d: 0.3, h: 0.38, top: null });
};
// Deckenkorb mit Plaids
LV.blanketBasket = (v) => {
  const g = new THREE.Group(), m = weaveMat(v);
  mesh(basketG('blanket', 0.25, 0.25, 2, 0.46, 0.03), m, 0, 0, 0, g);
  basketBottom(g, m, 0.25, 0.25, 2, 0.03);
  const k1 = knitMat({ id: 'creme', hex: 0xefe6d6 }), k2 = knitMat({ id: 'rosa', hex: 0xebc6c4 }), k3 = knitMat({ id: 'salbei', hex: 0xb3c1a6 });
  [[k1, -0.08, 0.5, 0.3], [k2, 0.06, 0.53, -0.25], [k3, 0.0, 0.47, 0.9]].forEach(([km, x, y, ry]) => { const r = cyl(g, 0.11, 0.11, 0.42, km, x, y, 0, 16); r.rotation.set(0, ry, Math.PI / 2 + 0.3); });
  return finish(g, { w: 0.56, d: 0.56, h: 0.62, top: null });
};
// Korb-Set (drei Körbchen ineinander, place 'top')
LV.basketSet = (v) => {
  const g = new THREE.Group(), m = weaveMat(v);
  [[0.13, 0.16, -0.1, 0], [0.1, 0.12, 0.13, 0.05], [0.07, 0.09, 0.02, 0.15]].forEach(([r, h, x, z], i) => { mesh(basketG('set' + i, r, r, 2, h, 0.01), m, x, 0, z, g); basketBottom(g, m, r, r, 2, 0.01); g.children.at(-1).position.set(x, 0.001, z); });
  return finish(g, { w: 0.5, d: 0.32, h: 0.17, top: null });
};

// ================================================================ FERNSEHER & TV-MÖBEL
// Bildschirm zeigt ein Gemälde („Kunstmodus“)
const tvArt = () => cached('tvart', () => { const t = tex('tvart', () => canvas2d(512, 288, (x, w, h) => {
  const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#e9c9a8'); sky.addColorStop(0.55, '#f4e3c6'); sky.addColorStop(1, '#8a9a6e');
  x.fillStyle = sky; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,240,210,0.8)'; x.beginPath(); x.arc(w * 0.72, h * 0.32, 26, 0, 6.3); x.fill();
  x.fillStyle = '#9aa88a'; x.beginPath(); x.moveTo(0, h * 0.62); x.quadraticCurveTo(w * 0.3, h * 0.45, w * 0.6, h * 0.6); x.quadraticCurveTo(w * 0.8, h * 0.68, w, h * 0.55); x.lineTo(w, h); x.lineTo(0, h); x.fill();
  x.fillStyle = '#6f805e'; x.beginPath(); x.moveTo(0, h * 0.78); x.quadraticCurveTo(w * 0.4, h * 0.66, w, h * 0.8); x.lineTo(w, h); x.lineTo(0, h); x.fill();
  const r = mulberry(5);
  for (let i = 0; i < 9; i++) { const tx = r() * w, ty = h * (0.6 + r() * 0.15); x.fillStyle = '#3f5238'; x.beginPath(); x.ellipse(tx, ty - 18, 10 + r() * 8, 22 + r() * 10, 0, 0, 6.3); x.fill(); x.fillRect(tx - 1.5, ty - 4, 3, 10); }
  for (let i = 0; i < 40; i++) { x.fillStyle = ['#f4c6cf', '#fbf3e4', '#e9b04e', '#c9a3d8'][i % 4]; x.beginPath(); x.arc(r() * w, h * (0.82 + r() * 0.16), 2 + r() * 2, 0, 6.3); x.fill(); }
})); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.3 }); });
function tvPanel(g, v, x, y, z, W = 1.45) {
  const Hh = W * 9 / 16, fm = frameMat(v);
  const p = new THREE.Group(); p.position.set(x, y, z); g.add(p);
  rbox(p, W + 0.04, Hh + 0.04, 0.035, 0.006, mat.shiny(0x18181a), 0, 0, 0);
  for (const [bw, bh, bx, by] of [[W + 0.08, 0.04, 0, Hh / 2 + 0.02], [W + 0.08, 0.04, 0, -Hh / 2 - 0.02], [0.04, Hh + 0.08, -W / 2 - 0.02, 0], [0.04, Hh + 0.08, W / 2 + 0.02, 0]]) rbox(p, bw, bh, 0.045, 0.008, fm, bx, by, 0.005);
  const art = tvArt();
  mesh(G('tvscreen' + W, () => new THREE.PlaneGeometry(W - 0.02, Hh - 0.02)), art, 0, 0, 0.0185, p);
  return Hh + 0.08;
}
LV.tvWall = (v) => { const g = new THREE.Group(); const h = tvPanel(g, v, 0, 0, 0.025); return finish(g, { w: 1.53, d: 0.05, h, top: null, wallY: 1.45 }); };
LV.tvStand = (v) => {
  const g = new THREE.Group(), m = mat.metal(BLACKM);
  rbox(g, 0.5, 0.02, 0.36, 0.01, m, 0, 0.01, 0);
  cyl(g, 0.025, 0.025, 1.0, m, 0, 0.5, -0.05, 10);
  const h = tvPanel(g, v, 0, 0.62 + 0.45, -0.02);
  return finish(g, { w: 1.53, d: 0.36, h: 1.07 + h / 2, top: null });
};
LV.tvEasel = (v) => {
  const g = new THREE.Group(), w = mat.wood({ id: 'nussbaum', tone: [118, 78, 52] });
  for (const s of [-1, 1]) { const l = box(g, 0.035, 1.75, 0.035, w, s * 0.42, 0.86, 0.04); l.rotation.set(-0.1, 0, s * 0.12); }
  const back = box(g, 0.035, 1.7, 0.035, w, 0, 0.82, -0.25); back.rotation.x = 0.28;
  box(g, 1.0, 0.05, 0.08, w, 0, 0.62, 0.1);
  const h = tvPanel(g, v, 0, 0.62 + 0.45, 0.07, 1.3);
  return finish(g, { w: 1.4, d: 0.6, h: 1.78, top: null });
};
// TV-Lowboard mit Rillenfronten
LV.tvLowboard = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS);
  const W = 1.8, D = 0.42;
  legs4(g, W - 0.1, D - 0.06, 0.04, (x, z) => cyl(g, 0.02, 0.015, 0.1, hm, x, 0.05, z, 10));
  rbox(g, W, 0.42, D, 0.012, w, 0, 0.31, 0);
  for (let i = 0; i < 3; i++) {
    const x = -W / 2 + (i + 0.5) * W / 3;
    rbox(g, W / 3 - 0.02, 0.38, 0.02, 0.005, w, x, 0.31, D / 2 + 0.005);
    for (let k = -5; k <= 5; k++) cyl(g, 0.008, 0.008, 0.36, w, x + k * 0.05, 0.31, D / 2 + 0.016, 6);
    if (i !== 1) knob(g, hm, x + (i ? -1 : 1) * 0.22, 0.31, D / 2 + 0.03, 0.012);
  }
  return finish(g, { w: W, d: D + 0.03, h: 0.52, top: 0.52 });
};
// Vintage-Medienschrank mit Wiener Geflecht
LV.tvCabinet = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), cane = caneMat(), hm = mat.metal(BRASS);
  const W = 1.5, D = 0.45;
  legs4(g, W - 0.08, D - 0.08, 0.03, (x, z) => taperLeg(g, 0.2, 0.022, 0.014, w, x, z, 0.1));
  rbox(g, W, 0.5, D, 0.012, w, 0, 0.45, 0);
  rbox(g, W + 0.03, 0.03, D + 0.03, 0.01, w, 0, 0.715, 0);
  for (let i = 0; i < 4; i++) {
    const x = -W / 2 + (i + 0.5) * W / 4;
    rbox(g, W / 4 - 0.02, 0.44, 0.02, 0.005, w, x, 0.45, D / 2 + 0.005);
    const arch = new THREE.Shape(), aw = W / 4 - 0.1, ah = 0.34;
    arch.moveTo(-aw / 2, -ah / 2); arch.lineTo(aw / 2, -ah / 2); arch.lineTo(aw / 2, ah / 2 - aw / 2); arch.absarc(0, ah / 2 - aw / 2, aw / 2, 0, Math.PI, false); arch.lineTo(-aw / 2, -ah / 2);
    mesh(G('canearch' + aw, () => { const sg = new THREE.ShapeGeometry(arch, 12); const p = sg.attributes.position, uv = sg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, p.getX(k) * 6, p.getY(k) * 6); return sg; }), cane, x, 0.45, D / 2 + 0.016, g);
    knob(g, hm, x + (i % 2 ? -1 : 1) * (W / 8 - 0.03), 0.45, D / 2 + 0.03, 0.011);
  }
  return finish(g, { w: W + 0.03, d: D + 0.03, h: 0.73, top: 0.73 });
};
// Retro-Röhrenfernseher (Deko, place 'top')
LV.retroTv = (v) => {
  const g = new THREE.Group(), body = mat.shiny(v.hex), wd = mat.wood({ id: 'teak', tone: [164, 108, 62] }), ch = mat.metal({ id: 'chrom', hex: 0xf2f4f7, metal: true, rough: 0.04 });
  legs4(g, 0.3, 0.2, 0.0, (x, z) => taperLeg(g, 0.08, 0.008, 0.006, ch, x, z, 0.15));
  rbox(g, 0.42, 0.32, 0.3, 0.07, body, 0, 0.24, 0);
  const scr = rbox(g, 0.27, 0.22, 0.02, 0.05, mat.shiny(0x2a3530), -0.04, 0.25, 0.145);
  const art = tvArt(); mesh(G('retroscreen', () => new THREE.PlaneGeometry(0.23, 0.18)), art, -0.04, 0.25, 0.157, g);
  rbox(g, 0.07, 0.24, 0.01, 0.01, wd, 0.15, 0.24, 0.151);
  for (const y of [0.3, 0.22]) cyl(g, 0.016, 0.016, 0.02, ch, 0.15, y, 0.16, 12).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const a = cyl(g, 0.003, 0.003, 0.28, ch, s * 0.07, 0.5, -0.04, 4); a.rotation.z = s * 0.5; }
  return finish(g, { w: 0.42, d: 0.3, h: 0.62, top: null });
};
