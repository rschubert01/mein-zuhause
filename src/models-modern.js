// Modern & Mid-Century: Sofas, Sessel, Tische, Stühle, Sideboards, Regale, TV-Kommoden und Wandregale.
// Konvention wie models.js: Ursprung = Mitte unten, Vorderseite nach +z, Maße in Metern.
// Wandregale (place 'wall'): Rückseite bei z = 0, Ursprung in der Mitte, top = Oberkante der obersten Ablage.
import { H, WOOD } from './models.js';
import { velvet, boucle, cord, linen, wool, chenille, tweed, leather, lacquer, wood, metal } from './models-palettes.js';

const { THREE, mat, G, latheG, superLatheG, superDiscG, mesh, rbox, box, cyl, sph, tor, taperLeg, legs4, knob, handle, finish, mulberry, caneMat, rattanMat,
  BOOK_COLORS, BRASS, GOLD, BLACKM } = H;

// Material passend zur Variante (Stoff, Metall, Holz/Lack)
const vm = (v) => (v.velvet || v.leather || v.weave || v.pattern ? mat.fabric(v) : v.metal ? mat.metal(v) : mat.wood(v));
const OAK = WOOD[0], WALNUT = WOOD[1], TEAK = WOOD[13], ASH = WOOD[9];
const CHROME = { id: 'chrom', hex: 0xf2f4f7, metal: true, rough: 0.04 };
const stoneMat = (v) => mat.marble('m-' + v.id, v.stone[0], v.stone[1]);
const STONES = [
  { id: 'travertin', name: 'Travertin', hex: 0xd9c8aa, stone: [[222, 204, 172], [190, 168, 132]] },
  { id: 'carrara', name: 'Marmor Carrara', hex: 0xecebe8, stone: [[238, 236, 232], [150, 150, 156]] },
  { id: 'nero', name: 'Marmor Nero', hex: 0x2a2a2c, stone: [[44, 44, 46], [180, 176, 170]] },
  { id: 'verde', name: 'Marmor Verde', hex: 0x2f5a48, stone: [[48, 88, 70], [196, 210, 196]] },
  { id: 'kalkstein', name: 'Kalkstein grau', hex: 0xb9b3a8, stone: [[188, 182, 170], [150, 144, 134]] },
  { id: 'rosso', name: 'Marmor Rosso Levanto', hex: 0x7a3a34, stone: [[124, 58, 52], [210, 190, 180]] },
];

// kleine Deko (Bücher, Vasen) für offene Fächer
function books(g, x0, x1, y, d, seed) {
  const r = mulberry(seed); let x = x0;
  while (x < x1) { const bw = 0.025 + r() * 0.02, bh = 0.17 + r() * 0.07; if (x + bw > x1) break; box(g, bw, bh, d, mat.matte(BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)]), x + bw / 2, y + bh / 2, 0); x += bw + 0.002; }
}
function vaseAt(g, x, y, z, hex, s = 1) {
  const v = mesh(latheG('mvase', [[0, 0], [0.04, 0], [0.06, 0.06], [0.05, 0.13], [0.025, 0.17], [0.03, 0.19], [0, 0.18]], 18), mat.ceramic({ id: 'mv' + hex, hex }), x, y, z, g);
  v.scale.setScalar(s);
}

const M = {};
// Ringsegment (Bogen) mit Dicke t, von Winkel a0 bis a1, extrudiert um depth entlang +z
function ringG(key, R, t, a0, a1, depth, bev = 0.006) {
  return G('ring' + key, () => {
    const s = new THREE.Shape(); s.absarc(0, 0, R, a0, a1, false); s.absarc(0, 0, R - t, a1, a0, true); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 32 });
  });
}

// ================================================================ SOFAS & SESSEL
// niedriges Bouclé-Sofa mit runden Formen (geschwungene Rückenlehne, weiche Sitzkissen)
M.sofaRound = (v) => {
  const g = new THREE.Group(), f = vm(v), W = 2.2, D = 1.0;
  mesh(superLatheG('mrsofabase', W / 2, D / 2, 3.2, [[0.06, 0], [0.02, 0.02], [0, 0.08], [0, 0.22], [0.04, 0.26], [0.5, 0.26]], 48), f, 0, 0, 0, g);
  // Rücken- und Armwulst: ringsum, nach vorne zu den Armen hin abfallend und vorne offen (niedrig)
  const warp = (x, y, z) => y * Math.max(0.0, Math.min(1, 0.55 - (z / (D / 2)) * 0.9));
  mesh(superLatheG('mrsofaback2', W / 2, D / 2, 3.2, [[0, 0], [0, 0.36], [0.05, 0.44], [0.12, 0.46], [0.18, 0.4], [0.18, 0]], 64, warp), f, 0, 0.24, 0, g);
  for (const s of [-1, 0, 1]) rbox(g, 0.58, 0.15, 0.62, 0.07, f, s * 0.6, 0.31, 0.1);
  return finish(g, { w: W, d: D, h: 0.72, top: 0.44 });
};
// Kastensofa mit dünnen Metallbeinen
M.sofaBox = (v) => {
  const g = new THREE.Group(), f = vm(v), m = mat.metal(BLACKM), W = 2.1, D = 0.88, L = 0.2;
  legs4(g, W - 0.1, D - 0.1, 0.04, (x, z) => cyl(g, 0.009, 0.009, L, m, x, L / 2, z, 8));
  rbox(g, W, 0.16, D, 0.02, f, 0, L + 0.08, 0);
  for (const s of [-1, 1]) rbox(g, W / 2 - 0.16, 0.14, D - 0.2, 0.025, f, s * (W / 4 - 0.04), L + 0.23, 0.08);
  rbox(g, W, 0.42, 0.16, 0.02, f, 0, L + 0.37, -D / 2 + 0.08);
  for (const s of [-1, 1]) rbox(g, 0.14, 0.28, D, 0.02, f, s * (W / 2 - 0.07), L + 0.3, 0);
  return finish(g, { w: W, d: D, h: L + 0.58, top: L + 0.3 });
};
// Mid-Century-Dreisitzer mit Holzarmlehnen
M.sofaMcm = (v) => {
  const g = new THREE.Group(), f = vm(v), w = mat.wood(TEAK), W = 2.0, D = 0.84, L = 0.22;
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - 0.03);
    for (const z of [-D / 2 + 0.06, D / 2 - 0.08]) { const l = taperLeg(g, L + 0.4, 0.022, 0.016, w, x, z, 0); }
    rbox(g, 0.05, 0.035, D, 0.012, w, x, L + 0.41, 0);
  }
  rbox(g, W - 0.1, 0.06, D - 0.06, 0.01, w, 0, L, 0);
  for (const i of [-1, 0, 1]) rbox(g, (W - 0.12) / 3 - 0.01, 0.15, D - 0.18, 0.04, f, i * (W - 0.12) / 3, L + 0.1, 0.05);
  for (const i of [-1, 0, 1]) { const b = rbox(g, (W - 0.12) / 3 - 0.01, 0.4, 0.13, 0.05, f, i * (W - 0.12) / 3, L + 0.38, -D / 2 + 0.12); b.rotation.x = -0.14; }
  for (const i of [-1, 0, 1]) { sph(g, 0.012, f, i * (W - 0.12) / 3, L + 0.42, -D / 2 + 0.2, 8).scale.set(1, 1, 0.5); }
  return finish(g, { w: W, d: D, h: L + 0.6, top: L + 0.25 });
};
// Modulsofa: vier niedrige Module + Hocker
M.sofaModular = (v) => {
  const g = new THREE.Group(), f = vm(v), m = 0.86, D = 0.95;
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * m;
    rbox(g, m - 0.01, 0.24, D, 0.05, f, x, 0.12, 0);
    rbox(g, m - 0.06, 0.14, D - 0.26, 0.06, f, x, 0.31, 0.1);
    rbox(g, m - 0.04, 0.38, 0.26, 0.08, f, x, 0.37, -D / 2 + 0.13);
  }
  rbox(g, 0.86, 0.32, 0.86, 0.06, f, 0.86, 0.16, D / 2 + 0.45);
  return finish(g, { w: 3 * m, d: D + 0.88, h: 0.56, top: 0.38 });
};
// Lounge-Sessel mit Holzschale und Lederpolstern (+ Hocker)
M.loungeChair = (v) => {
  const g = new THREE.Group(), f = vm(v), w = mat.wood(WALNUT), m = mat.metal(BLACKM);
  // Sternfuß
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, l = box(g, 0.32, 0.03, 0.04, m, Math.cos(a) * 0.15, 0.04, Math.sin(a) * 0.15); l.rotation.y = -a; }
  cyl(g, 0.03, 0.035, 0.26, m, 0, 0.17, 0, 12);
  const seat = new THREE.Group(); seat.position.set(0, 0.32, 0); seat.rotation.x = -0.18; g.add(seat);
  rbox(seat, 0.78, 0.04, 0.7, 0.02, w, 0, 0.02, 0.04);
  rbox(seat, 0.72, 0.14, 0.62, 0.06, f, 0, 0.1, 0.06);
  const back = new THREE.Group(); back.position.set(0, 0.06, -0.3); back.rotation.x = -0.32; seat.add(back);
  rbox(back, 0.78, 0.62, 0.04, 0.02, w, 0, 0.32, -0.02);
  rbox(back, 0.7, 0.56, 0.12, 0.05, f, 0, 0.32, 0.06);
  for (const s of [-1, 1]) { rbox(seat, 0.08, 0.04, 0.5, 0.015, w, s * 0.4, 0.24, 0.02); rbox(seat, 0.08, 0.06, 0.4, 0.03, f, s * 0.4, 0.29, 0.02); cyl(seat, 0.008, 0.008, 0.22, m, s * 0.4, 0.12, -0.1, 6); }
  // Hocker
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4, l = box(g, 0.24, 0.025, 0.035, m, Math.cos(a) * 0.1, 0.03, 0.9 + Math.sin(a) * 0.1); l.rotation.y = -a; }
  cyl(g, 0.025, 0.03, 0.2, m, 0, 0.14, 0.9, 10);
  rbox(g, 0.6, 0.035, 0.46, 0.015, w, 0, 0.26, 0.9);
  rbox(g, 0.56, 0.12, 0.42, 0.05, f, 0, 0.33, 0.9);
  return finish(g, { w: 0.84, d: 1.5, h: 1.0, top: 0.45 });
};
// Sessel mit verchromten Kufen
M.sledChair = (v) => {
  const g = new THREE.Group(), f = vm(v), m = mat.metal(CHROME);
  for (const s of [-1, 1]) {
    const x = s * 0.34;
    const run = cyl(g, 0.011, 0.011, 0.72, m, x, 0.012, 0, 8); run.rotation.x = Math.PI / 2;
    for (const z of [-0.33, 0.33]) cyl(g, 0.011, 0.011, 0.3, m, x, 0.16, z, 8);
    const top = cyl(g, 0.011, 0.011, 0.68, m, x, 0.31, 0, 8); top.rotation.x = Math.PI / 2;
  }
  rbox(g, 0.66, 0.16, 0.66, 0.04, f, 0, 0.4, 0.02);
  rbox(g, 0.66, 0.4, 0.14, 0.05, f, 0, 0.62, -0.28);
  for (const s of [-1, 1]) rbox(g, 0.1, 0.24, 0.66, 0.04, f, s * 0.3, 0.52, 0.02);
  return finish(g, { w: 0.74, d: 0.74, h: 0.82, top: 0.48 });
};
// runder Bouclé-Sessel (Tonnenform)
M.roundChair = (v) => {
  const g = new THREE.Group(), f = vm(v);
  mesh(superLatheG('mrchairbase', 0.4, 0.4, 2, [[0.03, 0], [0, 0.03], [0, 0.36], [0.4, 0.36]], 40), f, 0, 0, 0, g);
  mesh(shellBackGM(), f, 0, 0, 0, g);
  rbox(g, 0.5, 0.12, 0.46, 0.06, f, 0, 0.41, 0.06);
  return finish(g, { w: 0.82, d: 0.82, h: 0.72, top: 0.47 });
};
function shellBackGM() {
  return G('mrchairshell', () => {
    const pts = [[0.4, 0], [0.42, 0.04], [0.42, 0.66], [0.38, 0.72], [0.32, 0.7], [0.3, 0.6], [0.3, 0.0]].map(([r, y]) => new THREE.Vector2(r, y));
    const geo = new THREE.LatheGeometry(pts, 40, Math.PI * 0.25, Math.PI * 1.5);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), front = Math.max(0, Math.cos(a)); const y = p.getY(i); if (y > 0.42) p.setY(i, 0.42 + (y - 0.42) * (1 - front * 0.75)); }
    geo.computeVertexNormals();
    return geo;
  });
}
// Mid-Century-Sessel mit Hocker (Holzgestell, Kissen)
M.mcmChair = (v) => {
  const g = new THREE.Group(), f = vm(v), w = mat.wood(TEAK);
  for (const s of [-1, 1]) {
    const x = s * 0.33;
    taperLeg(g, 0.44, 0.02, 0.015, w, x, 0.28, 0.0);
    const bl = taperLeg(g, 0.8, 0.02, 0.016, w, x, -0.26, 0); bl.rotation.x = -0.25; bl.position.z = -0.2;
    rbox(g, 0.05, 0.03, 0.66, 0.01, w, x, 0.46, 0.0);
  }
  rbox(g, 0.62, 0.04, 0.6, 0.01, w, 0, 0.3, 0.02);
  rbox(g, 0.6, 0.12, 0.56, 0.04, f, 0, 0.38, 0.04);
  const bk = rbox(g, 0.58, 0.5, 0.12, 0.05, f, 0, 0.66, -0.25); bk.rotation.x = -0.25;
  // Hocker
  legs4(g, 0.48, 0.38, 0.03, (x, z) => taperLeg(g, 0.3, 0.017, 0.012, w, x, z + 0.75, 0.12));
  rbox(g, 0.5, 0.04, 0.4, 0.01, w, 0, 0.3, 0.75);
  rbox(g, 0.48, 0.1, 0.38, 0.04, f, 0, 0.37, 0.75);
  return finish(g, { w: 0.72, d: 1.25, h: 0.92, top: 0.44 });
};

// ================================================================ TISCHE
// runder Couchtisch aus Stein mit Säulenfuß
M.coffeeStone = (v) => {
  const g = new THREE.Group(), s = stoneMat(v);
  mesh(cylG(0.45, 0.45, 0.05, 48), s, 0, 0.355, 0, g);
  mesh(latheG('mcoffeefoot', [[0, 0], [0.24, 0], [0.24, 0.02], [0.16, 0.06], [0.14, 0.33], [0, 0.33]], 32), s, 0, 0, 0, g);
  return finish(g, { w: 0.9, d: 0.9, h: 0.38, top: 0.38 });
};
const cylG = (rt, rb, h, seg) => H.cylG(rt, rb, h, seg);
// zweistufiger Couchtisch (Platte + Ablage)
M.coffeeTwoTier = (v) => {
  const g = new THREE.Group(), w = vm(v);
  rbox(g, 1.1, 0.03, 0.6, 0.012, w, 0, 0.395, 0);
  rbox(g, 1.0, 0.025, 0.5, 0.01, w, 0, 0.14, 0);
  legs4(g, 1.02, 0.52, 0.02, (x, z) => box(g, 0.035, 0.38, 0.035, w, x, 0.19, z));
  books(g, -0.4, -0.12, 0.153, 0.15, 12);
  return finish(g, { w: 1.1, d: 0.6, h: 0.41, top: 0.41 });
};
// Satztische (3 runde, ineinander geschoben)
M.nesting = (v) => {
  const g = new THREE.Group(), m = vm(v), top = mat.wood(OAK);
  for (const [r, h, x, z] of [[0.28, 0.48, 0, 0], [0.22, 0.4, 0.3, 0.16], [0.17, 0.32, -0.26, 0.2]]) {
    mesh(cylG(r, r, 0.02, 36), top, x, h - 0.01, z, g);
    tor(g, r - 0.005, 0.008, m, x, h - 0.022, z, 6, 36).rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + x; cyl(g, 0.008, 0.008, h - 0.02, m, x + Math.cos(a) * (r - 0.02), (h - 0.02) / 2, z + Math.sin(a) * (r - 0.02), 6); }
  }
  return finish(g, { w: 0.95, d: 0.75, h: 0.48, top: 0.48 });
};
// Glas-Couchtisch mit Metallgestell
M.coffeeGlass = (v) => {
  const g = new THREE.Group(), m = vm(v);
  box(g, 1.15, 0.012, 0.65, mat.glass(0xdfeeee, 0.35), 0, 0.416, 0);
  for (const y of [0.4, 0.02]) for (const [w, d, x, z] of [[1.1, 0.02, 0, 0.3], [1.1, 0.02, 0, -0.3], [0.02, 0.6, 0.55, 0], [0.02, 0.6, -0.55, 0]]) box(g, w, 0.02, d, m, x, y, z);
  legs4(g, 1.12, 0.62, 0.0, (x, z) => box(g, 0.02, 0.4, 0.02, m, x, 0.21, z));
  rbox(g, 1.06, 0.015, 0.56, 0.005, mat.wood(WALNUT), 0, 0.16, 0);
  for (const y of [0.15]) legs4(g, 1.1, 0.6, 0, () => {});
  vaseAt(g, 0.3, 0.168, 0.05, 0x2a2a2c, 0.9);
  return finish(g, { w: 1.15, d: 0.65, h: 0.42, top: 0.422 });
};
// runder Esstisch mit Tulpenfuß
M.diningTulip = (v) => {
  const g = new THREE.Group(), s = v.stone ? stoneMat(v) : vm(v), foot = mat.shiny(0xf3f1ec);
  mesh(cylG(0.6, 0.6, 0.035, 56), s, 0, 0.7575, 0, g);
  mesh(latheG('mtulip', [[0, 0], [0.3, 0], [0.3, 0.015], [0.2, 0.05], [0.07, 0.2], [0.055, 0.5], [0.07, 0.68], [0.18, 0.74], [0, 0.74]], 40), foot, 0, 0, 0, g);
  return finish(g, { w: 1.2, d: 1.2, h: 0.775, top: 0.775, tuckable: true });
};
// Holztisch mit Metallkufen
M.diningSled = (v) => {
  const g = new THREE.Group(), w = vm(v), m = mat.metal(BLACKM);
  rbox(g, 1.8, 0.04, 0.9, 0.008, w, 0, 0.755, 0);
  for (const s of [-1, 1]) {
    const x = s * 0.75;
    box(g, 0.04, 0.04, 0.78, m, x, 0.02, 0); box(g, 0.04, 0.04, 0.78, m, x, 0.715, 0);
    for (const z of [-0.37, 0.37]) box(g, 0.04, 0.7, 0.04, m, x, 0.365, z);
  }
  return finish(g, { w: 1.8, d: 0.9, h: 0.775, top: 0.775, tuckable: true });
};
// ovaler Esstisch mit schrägen Beinen
M.diningOval = (v) => {
  const g = new THREE.Group(), w = vm(v);
  mesh(superLatheG('movaltop', 1.0, 0.5, 2.2, [[0.02, 0], [0, 0.015], [0, 0.03], [0.02, 0.04], [1, 0.04]], 64), w, 0, 0.735, 0, g);
  box(g, 1.3, 0.06, 0.5, w, 0, 0.7, 0);
  legs4(g, 1.4, 0.56, 0.06, (x, z) => taperLeg(g, 0.73, 0.03, 0.018, w, x, z, 0.08));
  return finish(g, { w: 2.0, d: 1.0, h: 0.775, top: 0.775, tuckable: true });
};

// ================================================================ STÜHLE
// Freischwinger mit Stahlrohr
M.cantilever = (v) => {
  const g = new THREE.Group(), f = vm(v), m = mat.metal(CHROME);
  for (const s of [-1, 1]) {
    const x = s * 0.21;
    const run = cyl(g, 0.011, 0.011, 0.5, m, x, 0.012, 0.02, 8); run.rotation.x = Math.PI / 2;
    const up = cyl(g, 0.011, 0.011, 0.45, m, x, 0.23, 0.26, 8); up.rotation.x = -0.12;
    const sr = cyl(g, 0.011, 0.011, 0.44, m, x, 0.44, 0.04, 8); sr.rotation.x = Math.PI / 2;
    const bk = cyl(g, 0.011, 0.011, 0.42, m, x, 0.65, -0.2, 8); bk.rotation.x = -0.12;
  }
  rbox(g, 0.46, 0.06, 0.44, 0.02, f, 0, 0.47, 0.04);
  const b = rbox(g, 0.44, 0.3, 0.05, 0.02, f, 0, 0.72, -0.21); b.rotation.x = -0.12;
  return finish(g, { w: 0.48, d: 0.56, h: 0.88, top: 0.5, chair: true });
};
// Schalenstuhl aus Formholz mit Holzbeinen
M.plyChair = (v) => {
  const g = new THREE.Group(), w = vm(v), legs = mat.wood(OAK);
  const seat = rbox(g, 0.44, 0.025, 0.42, 0.012, w, 0, 0.45, 0.02); seat.rotation.x = 0.04;
  const back = rbox(g, 0.42, 0.26, 0.025, 0.012, w, 0, 0.72, -0.2); back.rotation.x = -0.14;
  box(g, 0.05, 0.3, 0.02, w, 0, 0.56, -0.19).rotation.x = -0.1;
  legs4(g, 0.38, 0.36, 0.02, (x, z) => taperLeg(g, 0.44, 0.016, 0.012, legs, x, z, 0));
  return finish(g, { w: 0.46, d: 0.5, h: 0.86, top: 0.47, chair: true });
};
// moderner Polsterstuhl mit runder Rückenlehne
M.uphChair = (v) => {
  const g = new THREE.Group(), f = vm(v), m = mat.metal(BLACKM);
  legs4(g, 0.4, 0.4, 0.02, (x, z) => taperLeg(g, 0.42, 0.012, 0.009, m, x, z, 0.05));
  rbox(g, 0.48, 0.08, 0.46, 0.035, f, 0, 0.46, 0.02);
  mesh(ringG('muphback', 0.25, 0.055, Math.PI * 0.2, Math.PI * 0.8, 0.24, 0.02), f, 0, 0.55, 0.04, g).rotation.x = -Math.PI / 2;
  return finish(g, { w: 0.5, d: 0.52, h: 0.8, top: 0.5, chair: true });
};
// moderner Barhocker mit Fußring
M.barStool = (v) => {
  const g = new THREE.Group(), f = vm(v), m = mat.metal(BLACKM);
  legs4(g, 0.3, 0.3, 0.01, (x, z) => taperLeg(g, 0.66, 0.012, 0.012, m, x, z, 0));
  tor(g, 0.2, 0.008, m, 0, 0.25, 0, 6, 32).rotation.x = Math.PI / 2;
  mesh(superLatheG('mbarseat', 0.2, 0.2, 2.2, [[0.2, 0], [0.02, 0], [0, 0.02], [0, 0.06], [0.03, 0.08], [0.2, 0.08]], 32), f, 0, 0.66, 0, g);
  const bk = rbox(g, 0.36, 0.1, 0.04, 0.02, f, 0, 0.84, -0.17); bk.rotation.x = -0.15;
  for (const s of [-1, 1]) cyl(g, 0.007, 0.007, 0.12, m, s * 0.15, 0.77, -0.17, 6);
  return finish(g, { w: 0.42, d: 0.42, h: 0.9, top: 0.74, chair: true });
};

// ================================================================ SIDEBOARDS
// Lack-Sideboard mit grifflosen Push-Türen auf Sockel
M.sideboardLacquer = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 1.8, D = 0.45, Ht = 0.72;
  box(g, W - 0.08, 0.06, D - 0.06, mat.metal(BLACKM), 0, 0.03, -0.01);
  rbox(g, W, Ht - 0.06, D, 0.006, m, 0, 0.06 + (Ht - 0.06) / 2, 0);
  for (let i = 1; i < 4; i++) box(g, 0.004, Ht - 0.1, 0.004, mat.matte(0x222222), -W / 2 + i * W / 4, 0.06 + (Ht - 0.06) / 2, D / 2 + 0.001);
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};
// Mid-Century-Sideboard aus Teak auf Beinen
M.sideboardTeak = (v) => {
  const g = new THREE.Group(), w = vm(v), hm = mat.metal(BRASS), W = 1.6, D = 0.45, L = 0.24, Ht = 0.78;
  legs4(g, W - 0.1, D - 0.08, 0.04, (x, z) => taperLeg(g, L, 0.022, 0.014, w, x, z, 0.1));
  rbox(g, W, Ht - L, D, 0.008, w, 0, L + (Ht - L) / 2, 0);
  const fw = W / 4;
  for (let i = 0; i < 4; i++) {
    const x = -W / 2 + (i + 0.5) * fw;
    if (i === 1 || i === 2) for (let k = 0; k < 3; k++) { box(g, fw - 0.02, (Ht - L) / 3 - 0.02, 0.012, w, x, L + (k + 0.5) * (Ht - L) / 3, D / 2 + 0.004); box(g, 0.08, 0.012, 0.012, hm, x, L + (k + 0.82) * (Ht - L) / 3, D / 2 + 0.012); }
    else { box(g, fw - 0.02, Ht - L - 0.03, 0.012, w, x, L + (Ht - L) / 2, D / 2 + 0.004); box(g, 0.012, 0.1, 0.012, hm, x + (i ? -1 : 1) * (fw / 2 - 0.04), L + (Ht - L) / 2, D / 2 + 0.012); }
  }
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};
// Sideboard mit Kannelur-Front (senkrechte Rundstäbe)
M.sideboardFluted = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 1.6, D = 0.42, Ht = 0.75, L = 0.1, hm = mat.metal(GOLD);
  legs4(g, W - 0.06, D - 0.06, 0.03, (x, z) => cyl(g, 0.02, 0.02, L, hm, x, L / 2, z, 10));
  rbox(g, W, Ht - L, D - 0.03, 0.01, m, 0, L + (Ht - L) / 2, -0.015);
  const flute = G('mflute' + (Ht - L - 0.04).toFixed(3), () => new THREE.CylinderGeometry(0.014, 0.014, Ht - L - 0.04, 8, 1, false, -Math.PI / 2, Math.PI));
  for (let i = 0; i < 52; i++) mesh(flute, m, -W / 2 + 0.03 + i * (W - 0.06) / 51, L + (Ht - L) / 2, D / 2 - 0.03, g);
  for (const x of [-W / 4, W / 4]) knob(g, hm, x, L + (Ht - L) / 2, D / 2 + 0.002, 0.014);
  rbox(g, W + 0.02, 0.025, D + 0.01, 0.006, m, 0, Ht, 0);
  return finish(g, { w: W + 0.02, d: D + 0.01, h: Ht + 0.0125, top: Ht + 0.0125 });
};
// offenes Metallregal-Sideboard mit Holzböden
M.sideboardOpen = (v) => {
  const g = new THREE.Group(), m = vm(v), w = mat.wood(OAK), W = 1.5, D = 0.4, Ht = 0.8;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.025, Ht, 0.025, m, sx * (W / 2 - 0.0125), Ht / 2, sz * (D / 2 - 0.0125));
  box(g, 0.018, Ht - 0.1, 0.018, m, 0, Ht / 2, D / 2 - 0.0125); box(g, 0.018, Ht - 0.1, 0.018, m, 0, Ht / 2, -D / 2 + 0.0125);
  for (const y of [0.08, 0.42, Ht - 0.012]) box(g, W, 0.024, D, w, 0, y, 0);
  books(g, -0.68, -0.32, 0.092, 0.22, 21);
  vaseAt(g, 0.35, 0.092, 0, 0xd8cbb4, 1.1);
  vaseAt(g, -0.4, 0.432, 0, 0x3a3a3c, 0.9);
  sph(g, 0.06, mat.ceramic({ id: 'mball', hex: 0xb8643f }), 0.25, 0.492, 0, 14);
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};

// ================================================================ REGALE
// schwarzes Metallregal (5 Böden)
M.shelfMetal = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 0.9, D = 0.35, Ht = 1.9;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.02, Ht, 0.02, m, sx * (W / 2 - 0.01), Ht / 2, sz * (D / 2 - 0.01));
  for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) { const d = box(g, 0.006, 0.42, 0.006, m, sx * (W / 2 - 0.01), 0.1 + k * 0.36, 0); d.rotation.x = Math.atan2(D - 0.02, 0.36) * (k % 2 ? 1 : -1); d.scale.y = Math.hypot(D - 0.02, 0.36) / 0.42; }
  const ys = [0.08, 0.5, 0.92, 1.34, Ht - 0.01];
  for (const y of ys) box(g, W, 0.02, D, m, 0, y, 0);
  books(g, -0.4, 0.0, 0.09, 0.22, 31); vaseAt(g, 0.25, 0.51, 0, 0xece4d4, 1.2); books(g, 0.05, 0.4, 0.93, 0.22, 33);
  sph(g, 0.07, mat.ceramic({ id: 'mball2', hex: 0x2b2b2d }), -0.25, 1.42, 0, 14);
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};
// offenes Holzregal mit versetzten Fächern
M.shelfWood = (v) => {
  const g = new THREE.Group(), w = vm(v), W = 1.0, D = 0.33, Ht = 1.8, T = 0.025;
  for (const s of [-1, 1]) box(g, T, Ht, D, w, s * (W / 2 - T / 2), Ht / 2, 0);
  const ys = [0, 0.44, 0.88, 1.32, Ht - T];
  ys.forEach((y, i) => box(g, W, T, D, w, 0, y + T / 2, 0));
  for (let i = 0; i < 4; i++) box(g, T, 0.44 - T, D, w, (i % 2 ? 0.15 : -0.12), ys[i] + 0.22 + T / 2, 0);
  books(g, -0.46, -0.16, ys[1] + T, 0.2, 41); books(g, 0.18, 0.46, ys[2] + T, 0.2, 42); books(g, -0.46, 0.1, ys[3] + T, 0.2, 43);
  vaseAt(g, 0.3, ys[1] + T, 0, 0xb8643f, 1.1); vaseAt(g, -0.3, ys[2] + T, 0, 0xe9e4d8, 1); vaseAt(g, 0.32, ys[3] + T, 0, 0x6f7f72, 0.9);
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};
// Würfelregal 4×4
M.shelfCube = (v) => {
  const g = new THREE.Group(), w = vm(v), N = 4, C = 0.36, T = 0.02, W = N * C + T, D = 0.38;
  for (let i = 0; i <= N; i++) { box(g, T, W, D, w, -W / 2 + T / 2 + i * C, W / 2, 0); box(g, W, T, D, w, 0, T / 2 + i * C, 0); }
  const r = mulberry(51), bx = mat.fabric({ id: 'mbox-leinen', hex: 0xcbbca2, weave: true });
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = -W / 2 + T + (i + 0.5) * C - T / 2, y = T + j * C, k = r();
    if (k < 0.3) rbox(g, C - 0.05, C - 0.06, D - 0.05, 0.02, bx, x, y + (C - 0.06) / 2, 0.01);
    else if (k < 0.6) books(g, x - C / 2 + 0.03, x + C / 2 - 0.05, y, 0.22, 60 + i * 4 + j);
    else if (k < 0.8) vaseAt(g, x, y, 0, [0xece4d4, 0x2b2b2d, 0xb8643f][j % 3], 1);
  }
  return finish(g, { w: W, d: D, h: W, top: W });
};

// ================================================================ TV-KOMMODEN
const tvTop = (g, m, W, D, y) => rbox(g, W, 0.025, D, 0.006, m, 0, y - 0.0125, 0);
// Lack-Lowboard mit Schubladen und Klappen (sehr niedrig)
M.tvLacquer = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 2.0, D = 0.42, Ht = 0.46;
  box(g, W - 0.1, 0.05, D - 0.08, mat.matte(0x1e1e20), 0, 0.025, -0.02);
  rbox(g, W, Ht - 0.05, D, 0.006, m, 0, 0.05 + (Ht - 0.05) / 2, 0);
  for (let i = 1; i < 4; i++) box(g, 0.004, Ht - 0.09, 0.004, mat.matte(0x2a2a2a), -W / 2 + i * W / 4, 0.05 + (Ht - 0.05) / 2, D / 2 + 0.001);
  for (let i = 0; i < 4; i++) box(g, 0.14, 0.006, 0.01, mat.matte(0x2a2a2a), -W / 2 + (i + 0.5) * W / 4, Ht - 0.04, D / 2 + 0.002);
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};
// Holz-Kommode mit Rattangeflecht-Türen
M.tvRattan = (v) => {
  const g = new THREE.Group(), w = vm(v), cane = caneMat(), W = 1.8, D = 0.42, L = 0.16, Ht = 0.6, hm = mat.metal(BRASS);
  legs4(g, W - 0.06, D - 0.06, 0.03, (x, z) => taperLeg(g, L, 0.02, 0.015, w, x, z, 0));
  rbox(g, W, Ht - L, D, 0.008, w, 0, L + (Ht - L) / 2, 0);
  const fw = (W - 0.06) / 4;
  for (let i = 0; i < 4; i++) {
    const x = -W / 2 + 0.03 + (i + 0.5) * fw;
    box(g, fw - 0.02, Ht - L - 0.05, 0.012, w, x, L + (Ht - L) / 2, D / 2 + 0.004);
    box(g, fw - 0.08, Ht - L - 0.11, 0.008, cane, x, L + (Ht - L) / 2, D / 2 + 0.012);
    cyl(g, 0.006, 0.006, 0.07, hm, x + (i % 2 ? -1 : 1) * (fw / 2 - 0.03), L + (Ht - L) / 2, D / 2 + 0.02, 8);
  }
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};
// Mid-Century-TV-Board auf Beinen mit Schiebetüren und offenem Fach
M.tvMcm = (v) => {
  const g = new THREE.Group(), w = vm(v), front = mat.wood(WALNUT), W = 1.7, D = 0.4, L = 0.2, Ht = 0.56, m = mat.metal(BRASS);
  legs4(g, W - 0.14, D - 0.08, 0.06, (x, z) => taperLeg(g, L, 0.02, 0.012, front, x, z, 0.12));
  const B = Ht - L;
  box(g, W, 0.025, D, w, 0, L + 0.0125, 0); box(g, W, 0.025, D, w, 0, Ht - 0.0125, 0);
  for (const x of [-W / 2 + 0.0125, W / 2 - 0.0125, -0.25, 0.25]) box(g, 0.025, B, D, w, x, L + B / 2, 0);
  box(g, W, B, 0.012, w, 0, L + B / 2, -D / 2 + 0.006);
  for (const s of [-1, 1]) { box(g, 0.58, B - 0.06, 0.014, front, s * 0.55, L + B / 2, D / 2 - 0.01); box(g, 0.012, 0.08, 0.014, m, s * 0.33, L + B / 2, D / 2); }
  books(g, -0.2, 0.0, L + 0.025, 0.2, 71); vaseAt(g, 0.13, L + 0.025, 0, 0xc69a3e, 0.9);
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};
// schwebendes Board (zurückgesetzter Sockel, wirkt wie an der Wand)
M.tvFloat = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 2.2, D = 0.4, Ht = 0.42;
  box(g, W - 0.5, 0.12, D - 0.16, mat.matte(0x1a1a1a), 0, 0.06, -0.04);
  rbox(g, W, 0.3, D, 0.008, m, 0, 0.12 + 0.15, 0);
  box(g, 0.6, 0.18, 0.01, mat.matte(0x111111), 0, 0.27, D / 2 - 0.004);
  rbox(g, 0.56, 0.16, 0.02, 0.005, m, 0, 0.27, D / 2 - 0.04);
  for (const s of [-1, 1]) box(g, 0.003, 0.26, 0.003, mat.matte(0x222222), s * 0.3, 0.27, D / 2 + 0.001);
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};
// TV-Kommode mit offenen Fächern und Deko
M.tvCubbies = (v) => {
  const g = new THREE.Group(), w = vm(v), W = 1.6, D = 0.4, Ht = 0.52, T = 0.022, L = 0.06;
  box(g, W - 0.06, L, D - 0.06, w, 0, L / 2, -0.01);
  const B = Ht - L;
  box(g, W, T, D, w, 0, L + T / 2, 0); box(g, W, T, D, w, 0, Ht - T / 2, 0); box(g, W, T, D, w, 0, L + B / 2, 0);
  for (let i = 0; i <= 4; i++) box(g, T, B, D, w, -W / 2 + T / 2 + i * (W - T) / 4, L + B / 2, 0);
  box(g, W, B, 0.01, w, 0, L + B / 2, -D / 2 + 0.005);
  const cw = (W - T) / 4, y1 = L + T, y2 = L + B / 2 + T / 2;
  books(g, -W / 2 + 0.04, -W / 2 + cw - 0.04, y1, 0.22, 81);
  vaseAt(g, -W / 2 + cw * 1.5, y1, 0, 0xe9e4d8, 0.9);
  rbox(g, cw - 0.06, B / 2 - 0.05, D - 0.06, 0.02, rattanMat({ id: 'mtvbox', hex: 0xc9a46c }), -W / 2 + cw * 2.5, y1 + (B / 2 - 0.05) / 2, 0.01);
  books(g, -W / 2 + cw * 3 + 0.04, -W / 2 + cw * 4 - 0.05, y2, 0.2, 82);
  vaseAt(g, -W / 2 + cw * 0.5, y2, 0, 0x3a3a3c, 0.75);
  box(g, cw * 0.7, 0.04, 0.2, mat.matte(0x5b2a2a), -W / 2 + cw * 1.5, y2 + 0.02, 0); box(g, cw * 0.62, 0.035, 0.18, mat.matte(0xd8ccb2), -W / 2 + cw * 1.5, y2 + 0.057, 0);
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};

// ================================================================ WANDREGALE (place 'wall')
// schwebendes Brett mit verdeckter Halterung
M.wallFloat = (v) => {
  const g = new THREE.Group(), w = vm(v);
  rbox(g, 0.9, 0.04, 0.22, 0.004, w, 0, 0, 0.11);
  return finish(g, { w: 0.9, d: 0.22, h: 0.04, top: 0.02, wallY: 1.4 });
};
// Treppenregal: drei versetzte Bretter
M.wallStairs = (v) => {
  const g = new THREE.Group(), w = vm(v), m = mat.metal(BLACKM);
  for (const [x, y] of [[-0.22, -0.22], [0.0, 0.0], [0.22, 0.22]]) {
    rbox(g, 0.5, 0.025, 0.2, 0.004, w, x, y, 0.1);
    for (const s of [-1, 1]) box(g, 0.015, 0.06, 0.012, m, x + s * 0.18, y - 0.04, 0.006);
  }
  return finish(g, { w: 0.94, d: 0.2, h: 0.5, top: 0.2325, wallY: 1.5 });
};
// Bogenregal: Halbbogen mit zwei Böden
M.wallArch = (v) => {
  const g = new THREE.Group(), w = vm(v), R = 0.32, T = 0.022, D = 0.16;
  mesh(ringG('march', R, T, 0, Math.PI, D, 0.004), w, 0, 0.1, 0, g);
  for (const s of [-1, 1]) box(g, T, 0.4, D, w, s * (R - T / 2), -0.1, D / 2);
  box(g, 2 * R, T, D, w, 0, -0.3 + T / 2, D / 2);
  box(g, 2 * R - 2 * T, T, D, w, 0, 0.0, D / 2);
  box(g, 2 * R - 0.01, 0.4, 0.008, w, 0, -0.1, 0.004);
  H.halfDisc(g, R - 0.005, 0.008, w, 0, 0.1, 0.004, 32);
  return finish(g, { w: 2 * R, d: D, h: 0.75, top: 0.011, wallY: 1.5 });
};
// Rasterregal: Gitter aus 3×2 Fächern
M.wallGrid = (v) => {
  const g = new THREE.Group(), w = vm(v), T = 0.02, C = 0.26, D = 0.15, W = 3 * C + T, Ht = 2 * C + T;
  for (let i = 0; i <= 3; i++) box(g, T, Ht, D, w, -W / 2 + T / 2 + i * C, 0, D / 2);
  for (let j = 0; j <= 2; j++) box(g, W, T, D, w, 0, -Ht / 2 + T / 2 + j * C, D / 2);
  books(g, -W / 2 + T + 0.02, -W / 2 + C - 0.04, -Ht / 2 + T, 0.12, 91);
  return finish(g, { w: W, d: D, h: Ht, top: Ht / 2, wallY: 1.5 });
};
// Hexagon-Regal (Wabe mit Zwischenboden)
M.wallHex = (v) => {
  const g = new THREE.Group(), w = vm(v), R = 0.3, T = 0.02, D = 0.16;
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2, x = Math.cos(a + Math.PI / 6) * R * 0.866, y = Math.sin(a + Math.PI / 6) * R * 0.866;
    const s = box(g, R + 0.01, T, D, w, x, y, D / 2); s.rotation.z = a + Math.PI / 6 + Math.PI / 2;
  }
  box(g, R * 1.5, T, D, w, 0, 0, D / 2);
  return finish(g, { w: 2 * R, d: D, h: 2 * R * 0.866, top: R * 0.866, wallY: 1.5 });
};
// Leistenregal mit Messingstange (Bilderleiste / Küchenleiste)
M.wallRail = (v) => {
  const g = new THREE.Group(), w = vm(v), m = mat.metal(BRASS);
  box(g, 1.0, 0.12, 0.018, w, 0, -0.05, 0.009);
  rbox(g, 1.0, 0.025, 0.14, 0.004, w, 0, 0.0, 0.07);
  for (const s of [-1, 1]) box(g, 0.018, 0.1, 0.12, w, s * 0.45, -0.06, 0.06);
  const rail = cyl(g, 0.008, 0.008, 0.88, m, 0, -0.08, 0.1, 10); rail.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) sph(g, 0.012, m, s * 0.44, -0.08, 0.1, 8);
  return finish(g, { w: 1.0, d: 0.14, h: 0.17, top: 0.0125, wallY: 1.4 });
};

// ================================================================ KATALOG
const S = 'Sofas & Sessel', T = 'Tische', CH = 'Stühle', K = 'Schränke & Kommoden', R = 'Regale', TV = 'TV & Medien', WR = 'Wandregale';
const P = (id, sub, room, name, style, variants, build, place = 'floor') => ({ id, cat: 'Möbel', sub, ...(room ? { room } : {}), name, style, place, variants, build });
const stones = (...ids) => ids.map((id) => STONES.find((s) => s.id === id));
export const MODERN_PRODUCTS = [
  // Sofas & Sessel
  P('m-sofa-wolke-rund', S, 'wohnen', 'Bouclé-Sofa „Kiesel“ mit runden Formen', ['Modern', 'Gemütlich'],
    [boucle('elfenbein'), boucle('sand'), boucle('kitt'), boucle('greige'), boucle('mokka'), boucle('taubenblau'), boucle('aprikose'), boucle('anthrazit')], M.sofaRound),
  P('m-sofa-kasten', S, 'wohnen', 'Kastensofa „Berlin“ mit Metallbeinen', ['Modern'],
    [linen('grau'), linen('anthrazit'), linen('kitt'), wool('mitternacht'), wool('taupe'), cord('ocker'), velvet('petrol'), leather('cognac'), leather('schwarz')], M.sofaBox),
  P('m-sofa-mcm-teak', S, 'wohnen', 'Mid-Century-Dreisitzer „Kopenhagen“ mit Teakarmlehnen', ['Modern', 'Mid-Century', 'Vintage'],
    [wool('senf'), wool('petrol'), wool('haselnuss'), tweed('greige'), cord('rost'), cord('oliv'), linen('sand'), velvet('kornblume'), leather('cognac')], M.sofaMcm),
  P('m-sofa-modul', S, 'wohnen', 'Modulsofa „Insel“ mit Hocker (4 Teile)', ['Modern', 'Gemütlich'],
    [chenille('elfenbein'), chenille('kitt'), chenille('greige'), chenille('taubenblau'), chenille('lavendel'), chenille('terrakotta'), chenille('mokka')], M.sofaModular),
  P('m-sessel-lounge', S, 'wohnen', 'Lounge-Sessel mit Holzschale & Hocker', ['Modern', 'Mid-Century', 'Dark Academia'],
    [leather('schwarz'), leather('cognac'), leather('mokka'), leather('sand'), leather('elfenbein'), leather('mitternacht')], M.loungeChair),
  P('m-sessel-kufen', S, 'wohnen', 'Kufensessel „Bauhaus“ mit Chromgestell', ['Modern'],
    [leather('schwarz'), leather('cognac'), boucle('creme'), linen('grau'), velvet('ocker'), velvet('mitternacht'), velvet('aubergine')], M.sledChair),
  P('m-sessel-rund', S, 'wohnen', 'Runder Tonnensessel „Muschel“', ['Modern', 'Gemütlich', 'Romantisch'],
    [boucle('weiss'), boucle('sand'), boucle('lachs'), boucle('lavendel'), velvet('eisblau'), velvet('butter'), velvet('rost'), velvet('pflaume')], M.roundChair),
  P('m-sessel-mcm', S, 'wohnen', 'Mid-Century-Sessel mit Hocker', ['Mid-Century', 'Vintage', 'Modern'],
    [wool('anthrazit'), wool('senf'), cord('cognac'), cord('kitt'), tweed('haselnuss'), linen('taubenblau'), velvet('petrol'), velvet('ziegel')], M.mcmChair),
  // Tische
  P('m-couchtisch-stein', T, 'wohnen', 'Couchtisch rund aus Stein Ø90', ['Modern', 'Romantisch'], stones('travertin', 'carrara', 'nero', 'kalkstein', 'verde', 'rosso'), M.coffeeStone),
  P('m-couchtisch-zweistufig', T, 'wohnen', 'Couchtisch mit Ablage', ['Modern', 'Landhaus'],
    [wood('eiche'), wood('esche'), wood('nussbaum'), wood('raeuchereiche'), lacquer('schwarz'), lacquer('weiss'), lacquer('kitt')], M.coffeeTwoTier),
  P('m-satztische', T, 'wohnen', 'Satztische rund (3er-Set)', ['Modern', 'Mid-Century'],
    [metal('messing'), metal('eisen'), metal('chrom'), metal('kupfer'), lacquer('taubenblau'), lacquer('sand'), lacquer('ocker')], M.nesting),
  P('m-couchtisch-glas', T, 'wohnen', 'Glas-Couchtisch mit Metallrahmen', ['Modern'],
    [metal('eisen'), metal('messing'), metal('gold'), metal('chrom'), metal('bronze'), lacquer('anthrazit')], M.coffeeGlass),
  P('m-esstisch-tulpe', T, 'essen', 'Esstisch „Tulpe“ rund Ø120', ['Modern', 'Mid-Century', 'Romantisch'],
    [...stones('carrara', 'nero', 'travertin', 'verde'), lacquer('weiss'), wood('eiche'), wood('nussbaum')], M.diningTulip),
  P('m-esstisch-kufen', T, 'essen', 'Esstisch Massivholz mit Stahlkufen 180 cm', ['Modern', 'Landhaus'],
    [wood('eiche'), wood('nussbaum'), wood('teak'), wood('raeuchereiche'), wood('gekalkt'), wood('ebenholz')], M.diningSled),
  P('m-esstisch-oval', T, 'essen', 'Ovaler Esstisch „Ellipse“ 200 cm', ['Modern', 'Mid-Century'],
    [wood('teak'), wood('nussbaum'), wood('esche'), wood('eiche'), lacquer('schwarz'), lacquer('elfenbein')], M.diningOval),
  // Stühle
  P('m-freischwinger', CH, 'essen', 'Freischwinger mit Lederpolster', ['Modern'],
    [leather('schwarz'), leather('cognac'), leather('sand'), leather('mokka'), linen('grau'), boucle('elfenbein')], M.cantilever),
  P('m-stuhl-formholz', CH, 'essen', 'Formholzstuhl mit Eichenbeinen', ['Modern', 'Mid-Century'],
    [wood('nussbaum'), wood('eiche'), wood('esche'), lacquer('schwarz'), lacquer('weiss'), lacquer('ocker'), lacquer('taubenblau'), lacquer('terrakotta')], M.plyChair),
  P('m-polsterstuhl', CH, 'essen', 'Polsterstuhl mit runder Lehne', ['Modern', 'Romantisch'],
    [boucle('creme'), boucle('greige'), velvet('lavendel'), velvet('eisblau'), velvet('ocker'), velvet('aubergine'), cord('cognac'), cord('taupe')], M.uphChair),
  P('m-barhocker', CH, 'essen', 'Barhocker „Tresen“ mit Lehne', ['Modern'],
    [leather('schwarz'), leather('cognac'), leather('greige'), velvet('petrol'), velvet('senf'), boucle('sand')], M.barStool),
  // Schränke & Kommoden
  P('m-sideboard-lack', K, 'wohnen', 'Lack-Sideboard mit Push-Türen 180 cm', ['Modern'],
    [lacquer('weiss'), lacquer('kitt'), lacquer('anthrazit'), lacquer('taubenblau'), lacquer('ocker'), lacquer('petrol'), wood('eiche'), wood('nussbaum')], M.sideboardLacquer),
  P('m-sideboard-teak', K, 'wohnen', 'Mid-Century-Sideboard auf Beinen', ['Mid-Century', 'Vintage', 'Modern'],
    [wood('teak'), wood('nussbaum'), wood('kirsche'), wood('eiche'), lacquer('elfenbein'), lacquer('senf')], M.sideboardTeak),
  P('m-sideboard-kannelur', K, 'wohnen', 'Sideboard mit Kannelur-Front', ['Modern', 'Romantisch'],
    [lacquer('creme'), lacquer('greige'), lacquer('schwarz'), lacquer('lachs'), lacquer('mitternacht'), wood('eiche'), wood('raeuchereiche')], M.sideboardFluted),
  P('m-sideboard-offen', K, 'wohnen', 'Offenes Sideboard aus Metall & Eiche', ['Modern', 'Industrial'],
    [metal('eisen'), metal('messing'), lacquer('weiss'), lacquer('anthrazit'), lacquer('taubenblau'), lacquer('rost')], M.sideboardOpen),
  // Regale
  P('m-regal-metall', R, 'wohnen', 'Metallregal mit Kreuzstreben', ['Modern', 'Industrial'],
    [metal('eisen'), lacquer('weiss'), metal('messing'), lacquer('taupe'), lacquer('mitternacht')], M.shelfMetal),
  P('m-regal-holz', R, 'arbeiten', 'Offenes Holzregal mit versetzten Fächern', ['Modern', 'Landhaus'],
    [wood('eiche'), wood('esche'), wood('nussbaum'), wood('kiefer'), lacquer('weiss'), lacquer('schwarz'), lacquer('sand')], M.shelfWood),
  P('m-regal-wuerfel', R, 'wohnen', 'Würfelregal 4×4 mit Boxen', ['Modern'],
    [lacquer('weiss'), lacquer('schwarz'), wood('eiche'), wood('esche'), wood('nussbaum'), lacquer('greige')], M.shelfCube),
  // TV-Kommoden
  P('tv-kommode-lack', TV, 'wohnen', 'TV-Lowboard Lack 200 cm', ['Modern'],
    [lacquer('weiss'), lacquer('schwarz'), lacquer('greige'), lacquer('kitt'), lacquer('mitternacht'), lacquer('eisblau')], M.tvLacquer),
  P('tv-kommode-rattan', TV, 'wohnen', 'TV-Kommode mit Rattantüren', ['Boho', 'Landhaus', 'Modern'],
    [wood('eiche'), wood('teak'), wood('nussbaum'), lacquer('weiss'), lacquer('schwarz'), lacquer('sand')], M.tvRattan),
  P('tv-kommode-mcm', TV, 'wohnen', 'Mid-Century-TV-Board auf Beinen', ['Mid-Century', 'Vintage'],
    [wood('teak'), wood('nussbaum'), wood('eiche'), lacquer('elfenbein'), lacquer('ocker'), lacquer('petrol')], M.tvMcm),
  P('tv-kommode-schwebend', TV, 'wohnen', 'TV-Board „Schwebend“ 220 cm', ['Modern'],
    [lacquer('weiss'), lacquer('anthrazit'), lacquer('taupe'), wood('eiche'), wood('raeuchereiche'), wood('ebenholz')], M.tvFloat),
  P('tv-kommode-faecher', TV, 'wohnen', 'TV-Kommode mit offenen Fächern & Deko', ['Modern', 'Gemütlich'],
    [wood('eiche'), wood('kiefer'), wood('nussbaum'), lacquer('weiss'), lacquer('taubenblau'), lacquer('mokka')], M.tvCubbies),
  // Wandregale
  P('wandregal-schwebend', WR, null, 'Schwebendes Wandbrett 90 cm', ['Modern'],
    [wood('eiche'), wood('nussbaum'), wood('esche'), lacquer('weiss'), lacquer('schwarz'), lacquer('greige')], M.wallFloat, 'wall'),
  P('wandregal-treppe', WR, null, 'Treppen-Wandregal (3 Bretter)', ['Modern', 'Landhaus'],
    [wood('eiche'), wood('kiefer'), wood('teak'), wood('raeuchereiche'), lacquer('weiss'), lacquer('taubenblau')], M.wallStairs, 'wall'),
  P('wandregal-bogen', WR, null, 'Bogen-Wandregal', ['Modern', 'Boho', 'Romantisch'],
    [wood('eiche'), wood('esche'), lacquer('weiss'), lacquer('terrakotta'), lacquer('aprikose'), lacquer('lavendel'), lacquer('schwarz')], M.wallArch, 'wall'),
  P('wandregal-raster', WR, null, 'Raster-Wandregal mit 6 Fächern', ['Modern'],
    [wood('eiche'), wood('nussbaum'), lacquer('weiss'), lacquer('schwarz'), lacquer('sand'), lacquer('petrol')], M.wallGrid, 'wall'),
  P('wandregal-wabe', WR, null, 'Waben-Wandregal (Hexagon)', ['Modern', 'Boho'],
    [wood('eiche'), wood('kiefer'), wood('nussbaum'), lacquer('weiss'), lacquer('ocker'), lacquer('anthrazit')], M.wallHex, 'wall'),
  P('wandregal-messingstange', WR, null, 'Wandleiste mit Messingstange', ['Modern', 'Landhaus', 'Vintage'],
    [wood('eiche'), wood('nussbaum'), wood('mahagoni'), lacquer('weiss'), lacquer('mitternacht'), lacquer('creme')], M.wallRail, 'wall'),
];
