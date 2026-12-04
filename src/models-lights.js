// Deckenleuchten (place 'ceiling'): Kronleuchter, Lüster, Pendel- und Deckenleuchten.
// KONVENTION: Ursprung = Deckenanschluss (y = 0), die Leuchte hängt nach −y; der Baldachin schließt oben bündig bei y = 0 ab.
// userData: h = Gesamthöhe (positiv), w/d = Breite/Tiefe, lightY = (negativer) y-Versatz der Leuchtmittel.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H } from './models.js';

const { THREE, mat, cached, G, latheG, torG, mesh, cyl, sph, tor, finish, shade, crystalMat, rattanMat, mulberry } = H;
export const L = {};

// ---------------------------------------------------------------- Varianten (nur für Leuchten)
export const PAPER = [
  { id: 'weiss', name: 'Reispapier Weiß', hex: 0xf6f3ec }, { id: 'creme', name: 'Reispapier Creme', hex: 0xefe2c6 },
  { id: 'rosa', name: 'Papier Rosé', hex: 0xf2cfd0 }, { id: 'salbei', name: 'Papier Salbei', hex: 0xc4d0b6 },
  { id: 'flieder', name: 'Papier Flieder', hex: 0xd6c8e6 }, { id: 'senf', name: 'Papier Senf', hex: 0xe0b552 },
  { id: 'himmelblau', name: 'Papier Himmelblau', hex: 0xc3d6e8 }, { id: 'terrakotta', name: 'Papier Terrakotta', hex: 0xd08a64 },
];
export const ENAMEL = [
  { id: 'dunkelgruen', name: 'Emaille Dunkelgrün', hex: 0x24493a }, { id: 'schwarz', name: 'Emaille Schwarz', hex: 0x1d1d1f },
  { id: 'creme', name: 'Emaille Creme', hex: 0xece2cc }, { id: 'bordeaux', name: 'Emaille Bordeaux', hex: 0x6a2030 },
  { id: 'nachtblau', name: 'Emaille Nachtblau', hex: 0x24304c }, { id: 'salbei', name: 'Emaille Salbei', hex: 0xa6b79c },
  { id: 'senf', name: 'Emaille Senf', hex: 0xc99a35 }, { id: 'altrosa', name: 'Emaille Altrosa', hex: 0xd6a3a4 },
];

// ---------------------------------------------------------------- Bausteine
const bulbMat = () => mat.glow(0xfff1d6);
const paperMat = (v) => cached('paper-' + v.id + v.hex, () => new THREE.MeshStandardMaterial({ color: v.hex, roughness: 0.95, side: THREE.DoubleSide, emissive: 0xffe2b8, emissiveIntensity: 0.35, envMapIntensity: 0.2 }));
const opalMat = (hex = 0xf6f2ea) => cached('opal-' + hex, () => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.25, transmission: 0, clearcoat: 0.8, emissive: 0xfff0d8, emissiveIntensity: 0.55, envMapIntensity: 0.6 }));
const glassShade = (v) => cached('lglass-' + v.id + v.hex, () => new THREE.MeshPhysicalMaterial({ color: v.hex, roughness: 0.08, transparent: true, opacity: Math.min(0.85, (v.op ?? 0.4) + 0.2), clearcoat: 1,
  emissive: v.hex, emissiveIntensity: 0.18, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide }));
const cableMat = () => mat.matte(0x1c1b1a);
// funkelnde Kristalle (heller und deckender als Fensterglas)
const sparkle = () => cached('sparkle', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0.25, transparent: true, opacity: 0.82, clearcoat: 1, envMapIntensity: 3, flatShading: true, emissive: 0xfff6ea, emissiveIntensity: 0.12 }));

function canopy(g, m, r = 0.07, h = 0.045) {
  mesh(latheG(`canopy${r}|${h}`, [[0, -h], [r * 0.22, -h], [r * 0.75, -h * 0.85], [r, -h * 0.35], [r, 0], [0, 0]], 24), m, 0, 0, 0, g);
}
// Kette aus Gliedern (eine Geometrie je Länge)
const chainG = (len) => G('chain' + len.toFixed(3), () => {
  const n = Math.max(1, Math.round(len / 0.028)), parts = [];
  for (let i = 0; i < n; i++) {
    const t = new THREE.TorusGeometry(0.011, 0.0028, 5, 10);
    t.scale(1, 1.45, 1);
    if (i % 2) t.rotateY(Math.PI / 2);
    t.translate(0, -0.014 - i * (len / n), 0);
    parts.push(t);
  }
  return mergeGeometries(parts);
});
const chain = (g, m, y0, len) => mesh(chainG(len), m, 0, y0, 0, g);
const cable = (g, y0, len, r = 0.004) => cyl(g, r, r, len, cableMat(), 0, y0 - len / 2, 0, 6);
function candle(g, m, x, y, z, h = 0.1, r = 0.011, cup = 0.03) {
  mesh(latheG('lcup' + cup, [[0, 0], [cup * 0.4, 0], [cup * 0.95, cup * 0.6], [cup, cup * 0.8], [0, cup * 0.8]], 14), m, x, y, z, g);
  cyl(g, r, r, h, mat.matte(0xf7f1e4), x, y + cup * 0.8 + h / 2, z, 10);
  sph(g, 0.008, mat.glow(0xffc36b), x, y + cup * 0.8 + h + 0.014, z, 8).scale.set(1, 1.8, 1);
}
// geschwungener Arm (S-Kurve) in der xy-Ebene, um die y-Achse verteilt → eine Geometrie
function armsG(key, pts, n, r, offset = 0) {
  return G('arms' + key, () => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)));
    const parts = [];
    for (let k = 0; k < n; k++) parts.push(new THREE.TubeGeometry(curve, 20, r, 6).rotateY((k / n) * Math.PI * 2 + offset));
    return mergeGeometries(parts);
  });
}
// Kristallbehang: Tropfen und Perlen-Girlanden (eine Geometrie)
function crystalsG(key, make) {
  return G('cry' + key, () => {
    const parts = [];
    const drop = (x, y, z, s = 1) => { const o = new THREE.OctahedronGeometry(0.016 * s); o.scale(1, 1.9, 1); o.translate(x, y, z); parts.push(o); };
    const bead = (x, y, z, s = 1) => { const o = new THREE.OctahedronGeometry(0.0095 * s); o.translate(x, y, z); parts.push(o); };
    const festoon = (a, b, sag, n = 9) => { for (let i = 1; i < n; i++) { const t = i / n; bead(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * sag, a.z + (b.z - a.z) * t); } };
    make({ drop, bead, festoon });
    return mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
  });
}
const ring = (n, R, y, off = 0) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2 + off; return new THREE.Vector3(Math.cos(a) * R, y, Math.sin(a) * R); });

// ================================================================ KRONLEUCHTER & LÜSTER
// Kristall-Kronleuchter „Versailles“: 8 geschwungene Arme mit Kerzen, Kristallgirlanden und -tropfen
L.chandelierCrystal = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), cr = sparkle();
  canopy(g, m, 0.08);
  chain(g, m, -0.045, 0.22);
  mesh(latheG('kkstem', [[0, -0.52], [0.05, -0.5], [0.075, -0.45], [0.035, -0.4], [0.03, -0.32], [0.05, -0.28], [0.02, -0.25], [0.025, -0.27], [0, -0.265]], 18), m, 0, 0, 0, g);
  sph(g, 0.06, cr, 0, -0.36, 0, 10);
  const n = 8, R = 0.36, ay = -0.47;
  mesh(armsG('kk', [[0.04, 0], [0.16, -0.07], [0.3, -0.03], [R, 0.06]], n, 0.009), m, 0, ay, 0, g);
  for (const p of ring(n, R, ay + 0.06)) {
    mesh(G('bobeche', () => new THREE.CylinderGeometry(0.045, 0.03, 0.008, 12)), cr, p.x, p.y, p.z, g);
    candle(g, m, p.x, p.y + 0.004, p.z, 0.11);
  }
  // Krone oben mit kleinen Armen
  mesh(armsG('kkcrown', [[0.02, 0], [0.09, 0.02], [0.13, 0.08]], 6, 0.005, 0.3), m, 0, -0.3, 0, g);
  mesh(crystalsG('versailles', ({ drop, bead, festoon }) => {
    const tips = ring(n, R, ay + 0.06), crown = ring(6, 0.13, -0.22, 0.3);
    tips.forEach((p, k) => { festoon(p, tips[(k + 1) % n], 0.08, 10); drop(p.x * 1.02, p.y - 0.04, p.z * 1.02); });
    crown.forEach((p) => drop(p.x, p.y - 0.03, p.z, 0.8));
    for (const p of ring(n, 0.07, -0.5)) festoon(new THREE.Vector3(p.x, -0.5, p.z), new THREE.Vector3(p.x * 4.6, ay + 0.02, p.z * 4.6), 0.05, 8);
    drop(0, -0.56, 0, 1.6);
    for (const p of ring(8, 0.05, -0.53)) drop(p.x, p.y, p.z, 0.9);
  }), cr, 0, 0, 0, g);
  return finish(g, { w: 0.82, d: 0.82, h: 0.6, top: null, lightY: -0.32 });
};

// Messing-Kronleuchter „Flandern“: Kugel unten, zwei Etagen geschwungener Arme
L.chandelierBrass = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  canopy(g, m, 0.07);
  cyl(g, 0.009, 0.009, 0.22, m, 0, -0.155, 0, 8);
  mesh(latheG('flstem', [[0, -0.86], [0.03, -0.85], [0.02, -0.8], [0.03, -0.78], [0.0, -0.78]], 14), m, 0, 0, 0, g);
  sph(g, 0.11, m, 0, -0.68, 0, 24);
  mesh(latheG('flstem2', [[0, -0.58], [0.03, -0.58], [0.05, -0.54], [0.025, -0.48], [0.03, -0.42], [0.06, -0.39], [0.025, -0.35], [0.02, -0.27], [0.035, -0.25], [0, -0.24]], 18), m, 0, 0, 0, g);
  mesh(armsG('fl1', [[0.08, 0], [0.22, -0.06], [0.36, 0.02], [0.38, 0.12]], 6, 0.011), m, 0, -0.66, 0, g);
  for (const p of ring(6, 0.38, -0.54)) candle(g, m, p.x, p.y, p.z, 0.1, 0.012, 0.035);
  mesh(armsG('fl2', [[0.04, 0], [0.13, -0.04], [0.21, 0.02], [0.22, 0.09]], 6, 0.008, Math.PI / 6), m, 0, -0.4, 0, g);
  for (const p of ring(6, 0.22, -0.31, Math.PI / 6)) candle(g, m, p.x, p.y, p.z, 0.08, 0.01, 0.028);
  // kleine Zierhaken mit Tropfen
  for (const p of ring(6, 0.12, -0.27)) { sph(g, 0.012, m, p.x, p.y, p.z, 8); }
  return finish(g, { w: 0.86, d: 0.86, h: 0.87, top: null, lightY: -0.45 });
};

// Schmiedeeiserner Kronleuchter „Landgut“: Ring mit Stumpenkerzen, Schnörkel, Kette
L.chandelierIron = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  canopy(g, m, 0.08, 0.04);
  chain(g, m, -0.04, 0.26);
  tor(g, 0.02, 0.006, m, 0, -0.31, 0, 6, 14);
  mesh(latheG('ironhub', [[0, -0.42], [0.03, -0.42], [0.04, -0.38], [0.015, -0.34], [0.015, -0.32], [0, -0.32]], 12), m, 0, 0, 0, g);
  const R = 0.4, ry = -0.6;
  tor(g, R, 0.011, m, 0, ry, 0, 6, 48).rotation.x = Math.PI / 2;
  tor(g, R - 0.06, 0.007, m, 0, ry - 0.03, 0, 6, 48).rotation.x = Math.PI / 2;
  // vier Streben vom Mittelstück zum Ring
  mesh(armsG('ironstrut', [[0.03, 0.2], [0.12, 0.14], [0.3, 0.04], [R, 0]], 4, 0.008, Math.PI / 4), m, 0, ry, 0, g);
  // Schnörkel unter dem Ring
  for (const p of ring(8, R - 0.03, ry - 0.06, Math.PI / 8)) { const c = tor(g, 0.035, 0.005, m, p.x, p.y, p.z, 5, 14, Math.PI * 1.6); c.rotation.y = -Math.atan2(p.z, p.x) + Math.PI / 2; }
  for (const p of ring(8, R, ry)) {
    cyl(g, 0.04, 0.035, 0.012, m, p.x, p.y + 0.012, p.z, 12);
    cyl(g, 0.026, 0.026, 0.12, mat.matte(0xf3ead6), p.x, p.y + 0.078, p.z, 12);
    sph(g, 0.009, mat.glow(0xffc36b), p.x, p.y + 0.155, p.z, 8).scale.set(1, 1.8, 1);
  }
  return finish(g, { w: 0.86, d: 0.86, h: 0.68, top: null, lightY: -0.46 });
};

// Glaslüster „Sisi“: Arme aus Kristallglas, Kaskaden aus Perlschnüren von der Krone
L.chandelierGlass = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), cr = sparkle();
  canopy(g, m, 0.075);
  cyl(g, 0.008, 0.008, 0.2, m, 0, -0.145, 0, 8);
  tor(g, 0.14, 0.008, m, 0, -0.24, 0, 6, 32).rotation.x = Math.PI / 2;
  mesh(latheG('sisistem', [[0, -0.62], [0.045, -0.6], [0.06, -0.55], [0.03, -0.5], [0.04, -0.44], [0.02, -0.3], [0.03, -0.25], [0, -0.24]], 18), cr, 0, 0, 0, g);
  tor(g, 0.07, 0.007, m, 0, -0.55, 0, 6, 24).rotation.x = Math.PI / 2;
  const n = 6, R = 0.34, ay = -0.55;
  mesh(armsG('sisi', [[0.05, 0], [0.18, -0.06], [0.3, -0.02], [R, 0.07]], n, 0.012), cr, 0, ay, 0, g);
  for (const p of ring(n, R, ay + 0.07)) {
    mesh(G('sisibob', () => new THREE.CylinderGeometry(0.05, 0.03, 0.01, 12)), cr, p.x, p.y, p.z, g);
    candle(g, m, p.x, p.y + 0.005, p.z, 0.1);
  }
  mesh(crystalsG('sisi', ({ drop, festoon }) => {
    const crown = ring(12, 0.14, -0.24), tips = ring(n, R, ay + 0.07);
    crown.forEach((p, k) => { const t = tips[Math.floor(k / 2) % n]; festoon(p, new THREE.Vector3(t.x * 0.92, t.y + 0.02, t.z * 0.92), 0.05 + (k % 2) * 0.03, 12); drop(p.x, p.y - 0.03, p.z, 0.8); });
    tips.forEach((p, k) => { festoon(p, tips[(k + 1) % n], 0.07, 10); drop(p.x * 1.03, p.y - 0.045, p.z * 1.03, 1.1); });
    drop(0, -0.67, 0, 1.8);
  }), cr, 0, 0, 0, g);
  return finish(g, { w: 0.8, d: 0.8, h: 0.71, top: null, lightY: -0.38 });
};

// Kerzenkranz-Lüster „Advent“: großer Reif mit 12 Kerzen und Kristalltropfen an Ketten
L.chandelierWreath = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), cr = sparkle();
  canopy(g, m, 0.07);
  const R = 0.42, ry = -0.62;
  chain(g, m, -0.045, 0.2);
  // drei Ketten vom Mittelring zum Reif (als schräge Stäbe)
  tor(g, 0.025, 0.006, m, 0, -0.25, 0, 6, 14).rotation.x = Math.PI / 2;
  for (const p of ring(3, R, ry)) {
    const d = new THREE.Vector3(p.x, ry + 0.25, p.z), len = d.length();
    const rod = cyl(g, 0.004, 0.004, len, m, p.x / 2, (ry - 0.25) / 2, p.z / 2, 6);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  }
  tor(g, R, 0.014, m, 0, ry, 0, 8, 64).rotation.x = Math.PI / 2;
  for (const p of ring(12, R, ry)) candle(g, m, p.x, p.y + 0.01, p.z, 0.12, 0.011, 0.028);
  mesh(crystalsG('wreath', ({ drop, festoon }) => {
    const pts = ring(12, R, ry, Math.PI / 12);
    pts.forEach((p, k) => { festoon(p, pts[(k + 1) % 12], 0.05, 7); drop(p.x, p.y - 0.06, p.z); });
  }), cr, 0, 0, 0, g);
  return finish(g, { w: 0.92, d: 0.92, h: 0.69, top: null, lightY: -0.5 });
};

// ================================================================ PENDELLEUCHTEN
// Stoff-Pendelleuchte mit Zylinderschirm
L.pendantDrum = (v) => {
  const g = new THREE.Group(), m = mat.metal(H.BRASS);
  canopy(g, m, 0.06, 0.03);
  cable(g, -0.03, 0.56);
  cyl(g, 0.018, 0.018, 0.05, m, 0, -0.6, 0, 10);
  shade(g, v, 0.24, 0.24, 0.26, -0.67);
  for (let k = 0; k < 3; k++) { const a = k * 2.094, s = cyl(g, 0.003, 0.003, 0.23, m, Math.cos(a) * 0.115, -0.6, Math.sin(a) * 0.115, 4); s.rotation.z = Math.PI / 2; s.rotation.y = -a; }
  sph(g, 0.03, mat.glow(0xfff1d6), 0, -0.66, 0, 10);
  return finish(g, { w: 0.5, d: 0.5, h: 0.8, top: null, lightY: -0.68 });
};
// Plissee-Pendel (gefalteter Kegelschirm)
L.pendantPleat = (v) => {
  const g = new THREE.Group(), m = mat.metal(H.GOLD);
  canopy(g, m, 0.055, 0.03);
  cable(g, -0.03, 0.5);
  cyl(g, 0.016, 0.016, 0.05, m, 0, -0.55, 0, 10);
  shade(g, v, 0.26, 0.13, 0.3, -0.68, true);
  sph(g, 0.03, mat.glow(0xfff1d6), 0, -0.66, 0, 10);
  return finish(g, { w: 0.56, d: 0.56, h: 0.83, top: null, lightY: -0.68 });
};
// Glasglocke mit Messingkappe
L.pendantGlass = (v) => {
  const g = new THREE.Group(), m = mat.metal(H.BRASS);
  canopy(g, m, 0.055, 0.03);
  cable(g, -0.03, 0.55);
  mesh(latheG('glcap', [[0, -0.66], [0.06, -0.66], [0.055, -0.62], [0.025, -0.59], [0.02, -0.57], [0, -0.57]], 20), m, 0, 0, 0, g);
  mesh(latheG('glbell2', [[0.172, -0.9], [0.175, -0.89], [0.165, -0.84], [0.12, -0.76], [0.075, -0.7], [0.058, -0.66], [0, -0.66]], 32), glassShade(v), 0, 0, 0, g);
  // Edison-Glühbirne
  mesh(latheG('edison', [[0, -0.8], [0.025, -0.79], [0.035, -0.75], [0.022, -0.7], [0.016, -0.67], [0, -0.67]], 14), bulbMat(), 0, 0, 0, g);
  return finish(g, { w: 0.36, d: 0.36, h: 0.9, top: null, lightY: -0.75 });
};
// Rattan-Kuppel
L.pendantRattan = (v) => {
  const g = new THREE.Group(), rt = rattanMat(v);
  canopy(g, mat.matte(0xece4d4), 0.06, 0.03);
  cable(g, -0.03, 0.5);
  mesh(latheG('rtdome', [[0.3, -0.78], [0.29, -0.72], [0.25, -0.64], [0.17, -0.57], [0.08, -0.53], [0.02, -0.52], [0, -0.52]], 32), rt, 0, 0, 0, g);
  tor(g, 0.3, 0.012, rt, 0, -0.78, 0, 6, 40).rotation.x = Math.PI / 2;
  sph(g, 0.04, bulbMat(), 0, -0.66, 0, 12);
  return finish(g, { w: 0.62, d: 0.62, h: 0.8, top: null, lightY: -0.66 });
};
// Papierlampe (Lampion) mit Rippen
L.pendantPaper = (v) => {
  const g = new THREE.Group(), p = paperMat(v), rib = mat.matte(new THREE.Color(v.hex).multiplyScalar(0.85).getHex());
  canopy(g, mat.matte(0xf3f0ea), 0.05, 0.025);
  cable(g, -0.025, 0.4);
  const ball = sph(g, 0.24, p, 0, -0.64, 0, 28); ball.scale.set(1, 0.9, 1);
  for (let k = -3; k <= 3; k++) {
    const y = k * 0.06, r = Math.sqrt(Math.max(0, 0.24 * 0.24 - (y / 0.9) ** 2)) + 0.001;
    tor(g, r, 0.0025, rib, 0, -0.64 + y, 0, 4, 40).rotation.x = Math.PI / 2;
  }
  sph(g, 0.03, bulbMat(), 0, -0.64, 0, 10);
  return finish(g, { w: 0.5, d: 0.5, h: 0.86, top: null, lightY: -0.64 });
};
// Emaille-Pendel „Bibliothek“ (Kegel, innen weiß)
L.pendantEnamel = (v) => {
  const g = new THREE.Group(), m = mat.metal(H.BRASS), outer = mat.shiny(v.hex), inner = mat.shiny(0xf7f4ee);
  canopy(g, m, 0.055, 0.03);
  cable(g, -0.03, 0.5);
  cyl(g, 0.025, 0.025, 0.07, m, 0, -0.565, 0, 12);
  const prof = [[0.23, -0.78], [0.2, -0.74], [0.13, -0.68], [0.06, -0.62], [0.03, -0.6], [0, -0.6]];
  mesh(latheG('enout', prof, 32), outer, 0, 0, 0, g);
  mesh(latheG('enin', prof.slice().reverse().map(([r, y]) => [r * 0.97, y - 0.004]), 32), inner, 0, 0, 0, g);
  tor(g, 0.232, 0.006, m, 0, -0.78, 0, 6, 40).rotation.x = Math.PI / 2;
  sph(g, 0.035, bulbMat(), 0, -0.69, 0, 12);
  return finish(g, { w: 0.48, d: 0.48, h: 0.79, top: null, lightY: -0.69 });
};
// Laternen-Pendel (sechseckig, Glas) für Flur & Treppe
L.pendantLantern = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), gl = mat.glass(0xf2f6f4, 0.18);
  canopy(g, m, 0.06, 0.035);
  chain(g, m, -0.035, 0.24);
  tor(g, 0.02, 0.005, m, 0, -0.29, 0, 5, 12);
  cyl(g, 0.005, 0.15, 0.1, m, 0, -0.36, 0, 6);
  cyl(g, 0.15, 0.15, 0.015, m, 0, -0.41, 0, 6);
  cyl(g, 0.135, 0.135, 0.36, gl, 0, -0.6, 0, 6);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; cyl(g, 0.006, 0.006, 0.37, m, Math.cos(a) * 0.14, -0.6, Math.sin(a) * 0.14, 5); }
  cyl(g, 0.15, 0.12, 0.02, m, 0, -0.79, 0, 6);
  mesh(latheG('lantfin', [[0, -0.86], [0.012, -0.85], [0.03, -0.82], [0.04, -0.8], [0, -0.8]], 10), m, 0, 0, 0, g);
  candle(g, m, 0, -0.78, 0, 0.12, 0.016, 0.04);
  return finish(g, { w: 0.32, d: 0.32, h: 0.86, top: null, lightY: -0.62 });
};
// Drei Glastulpen an geschwungenen Armen (Jugendstil)
L.pendantTulips = (v) => {
  const g = new THREE.Group(), m = mat.metal(H.BRASS), gl = glassShade(v);
  canopy(g, m, 0.07, 0.035);
  cyl(g, 0.008, 0.008, 0.3, m, 0, -0.185, 0, 8);
  sph(g, 0.03, m, 0, -0.34, 0, 12);
  mesh(armsG('tulip', [[0.02, 0], [0.12, 0.02], [0.2, -0.04], [0.22, -0.13]], 3, 0.008), m, 0, -0.34, 0, g);
  for (const p of ring(3, 0.22, -0.47)) {
    mesh(latheG('tulipshade2', [[0.082, -0.17], [0.092, -0.145], [0.088, -0.1], [0.068, -0.05], [0.035, -0.015], [0.02, 0], [0, 0]], 24), gl, p.x, p.y, p.z, g);
    sph(g, 0.025, bulbMat(), p.x, p.y - 0.06, p.z, 10);
  }
  return finish(g, { w: 0.64, d: 0.64, h: 0.64, top: null, lightY: -0.53 });
};

// ================================================================ DECKENLEUCHTEN
// Plafond „Opal“ (Milchglaskuppel mit Zierring)
L.flushOpal = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  mesh(latheG('opalbase', [[0, -0.03], [0.2, -0.03], [0.21, -0.02], [0.2, 0], [0, 0]], 40), m, 0, 0, 0, g);
  const dome = sph(g, 0.19, opalMat(), 0, -0.03, 0, 32); dome.scale.set(1, 0.62, 1);
  tor(g, 0.192, 0.008, m, 0, -0.035, 0, 6, 48).rotation.x = Math.PI / 2;
  mesh(latheG('opalfin', [[0, -0.18], [0.012, -0.175], [0.02, -0.155], [0.015, -0.14], [0, -0.14]], 12), m, 0, 0, 0, g);
  return finish(g, { w: 0.42, d: 0.42, h: 0.18, top: null, lightY: -0.08 });
};
// Deckenleuchte „Blütenkelch“: sechs Glasblüten um eine Rosette
L.flushFlower = (v) => {
  const g = new THREE.Group(), m = mat.metal(H.GOLD), gl = glassShade(v);
  mesh(latheG('flowerbase', [[0, -0.04], [0.09, -0.04], [0.12, -0.02], [0.12, 0], [0, 0]], 32), m, 0, 0, 0, g);
  for (const p of ring(6, 0.17, -0.07)) {
    const arm = cyl(g, 0.006, 0.006, 0.13, m, p.x / 2, -0.055, p.z / 2, 6); arm.rotation.z = Math.PI / 2; arm.rotation.y = -Math.atan2(p.z, p.x);
    // Glockenblüte, Öffnung nach unten und leicht nach außen geneigt
    const pv = new THREE.Group(); pv.position.copy(p); pv.rotation.y = -Math.atan2(p.z, p.x); g.add(pv);
    const f = mesh(latheG('flowerbell', [[0.085, -0.13], [0.092, -0.115], [0.08, -0.07], [0.05, -0.025], [0.022, -0.004], [0, 0]], 18), gl, 0, 0.01, 0, pv);
    f.rotation.z = 0.45;
    sph(pv, 0.022, bulbMat(), 0.02, -0.04, 0, 8);
  }
  sph(g, 0.05, m, 0, -0.05, 0, 14).scale.set(1, 0.7, 1);
  return finish(g, { w: 0.6, d: 0.6, h: 0.22, top: null, lightY: -0.1 });
};
// Glaskugel-Leuchte „Perlen“: sieben Opalkugeln an unterschiedlich langen Stäben
L.globeCluster = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), op = opalMat();
  mesh(latheG('globebase', [[0, -0.025], [0.15, -0.025], [0.16, -0.012], [0.15, 0], [0, 0]], 32), m, 0, 0, 0, g);
  const r = mulberry(31);
  const spots = [[0, 0], ...ring(6, 0.1, 0).map((p) => [p.x, p.z])];
  let lowest = 0;
  spots.forEach(([x, z], i) => {
    const len = 0.25 + r() * 0.4 + (i === 0 ? 0.25 : 0), R = 0.065 + r() * 0.03;
    cyl(g, 0.004, 0.004, len, m, x, -0.025 - len / 2, z, 6);
    cyl(g, 0.016, 0.02, 0.03, m, x, -0.025 - len, z, 10);
    sph(g, R, op, x, -0.025 - len - R + 0.005, z, 20);
    lowest = Math.min(lowest, -0.025 - len - 2 * R);
  });
  return finish(g, { w: 0.4, d: 0.4, h: -lowest, top: null, lightY: -0.55 });
};
