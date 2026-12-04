// Sortiment des Pflanzenladens „Blattwerk“: echte Zimmerpflanzen (botanischer + deutscher Name, Pflegehinweise
// für das Vintage-Infoblatt), Töpfe, Erde & Substrate, Dünger und Gießkannen.
// 3D-Modelle prozedural: Jedes Blatt ist eine gemalte Canvas-Textur in EINEM gemeinsamen Blatt-Atlas
// (Alpha-Test) auf einer leicht gebogenen Fläche → artspezifische Blattformen, Adern, Panaschierungen
// bei wenigen Polygonen. Alles landet pro Material in einem „Bake“ (zusammengefasste Meshes):
// im Laden ergeben ALLE Pflanzen zusammen nur eine Handvoll Draw-Calls.
// Die Produkte stehen NICHT in PRODUCTS (sonst würde das Möbelhaus sie ausstellen), sondern werden in
// products.js nur in byId eingehängt (Inventar, Aufstellen, Speichern).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H } from './models.js';

const { cached, mulberry } = H;
const V3 = THREE.Vector3;
const UPV = new V3(0, 1, 0);
const rad = (d) => (d * Math.PI) / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const GA = 2.39996;   // goldener Winkel

// ================================================================ Bake: Geometrie pro Material sammeln
const _ni = new WeakMap();
function ni(geo) {
  let g = _ni.get(geo);
  if (!g) {
    g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    _ni.set(geo, g);
  }
  return g;
}
const _bm = new THREE.Matrix4(), _col = new THREE.Color();
export class Bake {
  constructor() { this.lists = new Map(); this.base = new THREE.Matrix4(); this.stack = []; }
  add(geo, material, local, hex = 0xffffff) {
    const g = ni(geo).clone();
    g.applyMatrix4(_bm.multiplyMatrices(this.base, local));
    if (material.vertexColors) {
      _col.set(hex);
      const n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = _col.r; a[i * 3 + 1] = _col.g; a[i * 3 + 2] = _col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    let l = this.lists.get(material);
    if (!l) this.lists.set(material, (l = []));
    l.push(g);
  }
  // lokale Verschiebung/Drehung für einen Block von Bauteilen
  push(m) { this.stack.push(this.base.clone()); this.base.multiply(m); }
  pop() { this.base.copy(this.stack.pop()); }
  meshes() {
    const out = [];
    for (const [m, geos] of this.lists) {
      const me = new THREE.Mesh(mergeGeometries(geos), m);
      me.castShadow = !m.transparent; me.receiveShadow = true;
      out.push(me);
    }
    this.lists.clear();
    return out;
  }
  group(info) { const g = new THREE.Group(); for (const me of this.meshes()) g.add(me); g.userData = { ...info }; return g; }
}
const T = new THREE.Matrix4(), Q = new THREE.Quaternion(), SV = new V3(), PV = new V3();
const mtx = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UPV, ry), new V3(sx, sy, sz));

// ================================================================ Materialien (wenige, alle gecacht)
const MAT = {
  vcol: () => cached('pl-vcol', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })),
  gloss: () => cached('pl-gloss', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, envMapIntensity: 0.9 })),
  metal: () => cached('pl-metal', () => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.1 })),
  misc: () => cached('pl-misc', () => new THREE.MeshStandardMaterial({ map: miscAtlas().tex, roughness: 0.8 })),
  glass: () => cached('pl-glass', () => new THREE.MeshStandardMaterial({ color: 0xe6f2f0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, envMapIntensity: 1.3, depthWrite: false, side: THREE.DoubleSide })),
  leaf: (k) => cached('pl-leaf-' + k, () => new THREE.MeshStandardMaterial({
    map: leafAtlas().tex, alphaTest: 0.45, side: THREE.DoubleSide,
    roughness: k === 'velvet' ? 0.95 : 0.42, envMapIntensity: k === 'velvet' ? 0.15 : 0.55,
  })),
};

// ================================================================ Unit-Geometrien
const GEO = new Map();
const geo = (k, f) => { let g = GEO.get(k); if (!g) GEO.set(k, (g = f())); return g; };
const cylU = (seg = 6, top = 1) => geo(`cyl${seg}|${top}`, () => new THREE.CylinderGeometry(top, 1, 1, seg, 1, true).translate(0, 0.5, 0));
const cylC = (seg = 16) => geo(`cylc${seg}`, () => new THREE.CylinderGeometry(1, 1, 1, seg).translate(0, 0.5, 0));
const sphU = (w = 8, h = 6) => geo(`sph${w}|${h}`, () => new THREE.SphereGeometry(1, w, h));
const discU = (seg = 16) => geo(`disc${seg}`, () => new THREE.CircleGeometry(1, seg).rotateX(-Math.PI / 2));
const boxU = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
const gravelDisc = () => miscGeo('kies', 'mineral', () => new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2));
const torU = (t = 0.15, arc = Math.PI * 2, seg = 16) => geo(`tor${t}|${arc.toFixed(3)}|${seg}`, () => new THREE.TorusGeometry(1, t, 5, seg, arc));

function put(b, g, m, x, y, z, sx, sy = sx, sz = sx, hex, ry = 0) {
  T.compose(PV.set(x, y, z), Q.setFromAxisAngle(UPV, ry), SV.set(sx, sy, sz));
  b.add(g, m, T, hex);
}
// Stab (verjüngt) von a nach c
function rod(b, a, c, r0, r1 = r0, hex = 0x4f7a3a, seg = 5, m = MAT.vcol()) {
  const d = PV.copy(c).sub(a), len = d.length();
  if (len < 1e-4) return;
  Q.setFromUnitVectors(UPV, d.divideScalar(len));
  T.compose(a, Q, SV.set(r0, len, r0));
  b.add(cylU(seg, Math.max(0.05, Math.round((r1 / r0) * 20) / 20)), m, T, hex);
}
// gebogener Stängel durch Punkte
function vine(b, pts, r0, r1, hex, seg = 4) {
  for (let i = 0; i < pts.length - 1; i++) rod(b, pts[i], pts[i + 1], lerp(r0, r1, i / (pts.length - 1)), lerp(r0, r1, (i + 1) / (pts.length - 1)), hex, seg);
}
const dir = (az, el) => new V3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));

// ================================================================ Blatt-Atlas
// Jede Blattart ist eine Zelle (Einheit 128 px). Normalisierte Koordinaten in der Zelle: x ∈ [−0,5; 0,5]
// quer, y ∈ [0; 1] vom Zellenboden zur Spitze. a = Ansatzpunkt des Stiels (bei Herzblättern im Blatt).
const ATLAS = 2048, UNIT = 128, GRID = ATLAS / UNIT;
let LEAF_ATLAS = null;
const cellOf = (k) => { const c = leafAtlas().cells[k]; if (!c) throw new Error('Blattart fehlt: ' + k); return c; };

// Bézier-Kurven abtasten (rechte Blatthälfte vom Grund zur Spitze)
function bez(p0, segs, n = 16) {
  const out = [p0];
  let [x0, y0] = p0;
  for (const [x1, y1, x2, y2, x3, y3] of segs) {
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      out.push([u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]);
    }
    x0 = x3; y0 = y3;
  }
  return out;
}
const SHAPES = {
  // Profilblatt: halbe Breite W, breiteste Stelle bei peak, full < 1 = bauchiger, base: runder Blattgrund
  prof: (o) => {
    const y0 = o.y0 ?? 0.03, y1 = o.y1 ?? 0.98, k = Math.log(0.5) / Math.log(o.peak ?? 0.4), pts = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      let w = o.W * Math.pow(Math.sin(Math.PI * Math.pow(t, k)), o.full ?? 0.8);
      if (o.wf) w = o.W * o.wf(t);
      pts.push([w, y0 + t * (y1 - y0)]);
    }
    return { pts, a: o.a ?? y0 };
  },
  // Herzblatt mit Buchten (Philodendron, Anthurium …)
  heart: (o) => {
    const W = o.W, a = o.a ?? 0.25, d = o.drop ?? 0.2, lw = o.lobeW ?? 0.7, L = [W * lw, Math.max(0.02, a - d)], wy = a + (1 - a) * (o.wy ?? 0.15);
    return { a, pts: bez([0, a], [[0.05, a - d * 0.3, L[0] * 0.5, L[1], L[0], L[1]], [L[0] + (W - L[0]) * 0.8, L[1], W, wy - 0.13, W, wy], [W, wy + (1 - wy) * 0.42, W * (o.tp ?? 0.3), 0.86, 0, 0.98]]) };
  },
  // Pfeilblatt mit spitzen, nach hinten zeigenden Lappen (Alocasia)
  arrow: (o) => {
    const W = o.W, a = o.a ?? 0.3, d = o.drop ?? 0.24, lw = o.lobeW ?? 0.75, L = [W * lw, Math.max(0.02, a - d)];
    return { a, pts: bez([0, a], [[0.012, a - d * 0.2, L[0] * 0.75, L[1] + d * 0.15, L[0], L[1]], [L[0] + 0.04, L[1] + 0.06, W, a - 0.06, W, a + 0.05], [W * 0.98, a + 0.32, W * (o.tp ?? 0.28), 0.84, 0, 0.985]]) };
  },
  // rund, Stiel in der Mitte (schildförmig: Pilea, Peperomia argyreia, Alocasia cuprea)
  round: (o) => {
    const pts = [], W = o.W ?? 0.47, ry = o.ry ?? 0.47, cy = o.cy ?? 0.5;
    for (let i = 0; i <= 48; i++) { const t = -Math.PI / 2 + (i / 48) * Math.PI; pts.push([Math.cos(t) * W * (1 + (o.pinch ?? 0) * Math.sin(t)), cy + Math.sin(t) * ry]); }
    pts[pts.length - 1][1] = Math.min(0.99, pts[pts.length - 1][1]);
    return { pts, a: o.a ?? cy };
  },
};
function outline(s) {
  const { pts, a } = SHAPES[s.shape || 'prof'](s);
  if (s.wave) {
    const [amp, f] = s.wave, n = pts.length;
    for (let i = 0; i < n; i++) { const p = pts[i], k = Math.min(1, p[0] / ((s.W || 0.4) * 0.25)); p[0] += amp * Math.sin((i / n) * f) * k; }
  }
  return { pts, a };
}

// ---------------------------------------------------------------- Muster (innerhalb des Blattumrisses)
function blob(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, 6.3); g.fill(); }
const PAT = {
  speckle(g, X, Y, w, h, s, o, r) {        // cremefarbene Sprenkel und Flecken (Thai Constellation)
    g.fillStyle = o.col;
    for (let i = 0; i < (o.n ?? 160); i++) { const sz = (r() < 0.12 ? 9 : 2.5) * (o.size ?? 1) * w / 256; blob(g, X((r() - 0.5) * 0.9), Y(r()), sz * (0.5 + r()), sz * (0.4 + r() * 0.7), r() * 3); }
  },
  sector(g, X, Y, w, h, s, o, r) {         // halbseitig weiß (Albo)
    g.fillStyle = o.col;
    g.beginPath(); g.moveTo(X(0), Y(0));
    for (let i = 0; i <= 12; i++) { const y = i / 12; g.lineTo(X(0.02 + (r() - 0.5) * 0.08 + Math.sin(y * 6) * 0.03), Y(y)); }
    g.lineTo(X(0.6), Y(1)); g.lineTo(X(0.6), Y(0)); g.fill();
    for (let i = 0; i < 7; i++) { const y = r(); g.beginPath(); g.moveTo(X(-0.02), Y(y)); g.lineTo(X(-0.5), Y(y + 0.08 + r() * 0.1)); g.lineWidth = 2 + r() * 6 * w / 256; g.strokeStyle = o.col; g.stroke(); }
  },
  dots(g, X, Y, w, h, s, o, r) {
    g.fillStyle = o.col;
    for (let i = 0; i < (o.n ?? 60); i++) { const d = (o.r ?? 3) * w / 128 * (0.6 + r() * 0.6); blob(g, X((r() - 0.5) * 0.9), Y(0.05 + r() * 0.9), d, d); }
  },
  pin(g, X, Y, w, h, s, o, r) {             // feine Nadelstreifen entlang der Seitenadern (Birkin, Orbifolia)
    g.strokeStyle = o.col; g.lineWidth = (o.lw ?? 1.2) * w / 128;
    const n = o.n ?? 26, a = s._a;
    for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
      const y = a + (i / n) * (0.98 - a) - 0.05; g.beginPath(); g.moveTo(X(0), Y(y)); g.quadraticCurveTo(X(sd * 0.22), Y(y + 0.08), X(sd * 0.55), Y(y + (o.rise ?? 0.22))); g.stroke();
    }
  },
  center(g, X, Y, w, h, s, o, r) {          // helle Mittelzone (Philodendron 'Brasil', Dieffenbachia)
    g.fillStyle = o.col;
    for (let i = 0; i < 26; i++) { const y = 0.12 + r() * 0.75; blob(g, X((r() - 0.5) * (o.w ?? 0.18)), Y(y), (6 + r() * 12) * w / 256, (12 + r() * 20) * h / 256, (r() - 0.5) * 0.6); }
  },
  margin(g, X, Y, w, h, s, o) {             // farbiger Rand (Tineke, Sansevieria, Drachenbaum)
    g.strokeStyle = o.col; g.lineWidth = (o.w ?? 0.06) * w * 2; g.stroke(s._path);
  },
  bands(g, X, Y, w, h, s, o, r) {           // quer laufende Wellenbänder (Bogenhanf)
    g.strokeStyle = o.col; g.lineWidth = (o.lw ?? 3) * h / 256;
    for (let y = 0.04; y < 1; y += o.step ?? 0.05) { g.beginPath(); for (let x = -0.5; x <= 0.5; x += 0.05) { const yy = y + Math.sin(x * 9 + y * 20) * 0.012 + (r() - 0.5) * 0.004; x === -0.5 ? g.moveTo(X(x), Y(yy)) : g.lineTo(X(x), Y(yy)); } g.stroke(); }
  },
  patches(g, X, Y, w, h, s, o, r) {         // große Farbflecken (Pink Princess)
    g.fillStyle = o.col;
    for (let i = 0; i < (o.n ?? 4); i++) { const x = (r() - 0.5) * 0.7, y = 0.15 + r() * 0.75; for (let k = 0; k < 8; k++) blob(g, X(x + (r() - 0.5) * 0.12), Y(y + (r() - 0.5) * 0.12), (8 + r() * 18) * w / 256, (8 + r() * 18) * w / 256); }
  },
  wash(g, X, Y, w, h, s, o) {               // flächiger Farbschleier (silbrige Blätter)
    g.fillStyle = o.col; g.globalAlpha = o.alpha ?? 1; g.fillRect(X(-0.5), Y(1), w, h); g.globalAlpha = 1;
  },
  scales(g, X, Y, w, h, s, o, r) {          // „Drachenschuppen“: dunkle Felder zwischen den Adern
    g.fillStyle = o.col;
    for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) {
      const y = s._a + i * 0.11 + k * 0.03, x = sd * (0.08 + k * 0.11);
      blob(g, X(x), Y(y + 0.03), 9 * w / 256, 16 * h / 256, sd * 0.6);
    }
  },
  spots(g, X, Y, w, h, s, o, r) {           // dunkle Ovale entlang der Mittelrippe (Calathea lancifolia, makoyana)
    g.fillStyle = o.col;
    for (const sd of [-1, 1]) for (let i = 0; i < (o.n ?? 8); i++) {
      const y = s._a + 0.05 + i * (0.9 - s._a) / (o.n ?? 8), big = i % 2 === 0;
      g.save(); g.translate(X(sd * (big ? 0.13 : 0.08)), Y(y)); g.rotate(sd * -0.5); blob(g, 0, 0, (big ? 0.12 : 0.06) * w * (o.k ?? 1), (big ? 0.035 : 0.025) * h * (o.k ?? 1)); g.restore();
    }
  },
  feather(g, X, Y, w, h, s, o, r) {         // Federmuster: helle Streifen zwischen dunklen Federn (Pfauenpflanze, Ctenanthe)
    g.strokeStyle = o.col; g.lineCap = 'round';
    for (const sd of [-1, 1]) for (let i = 0; i < (o.n ?? 12); i++) {
      const y = s._a + 0.04 + i * (0.9 - s._a) / (o.n ?? 12);
      g.lineWidth = (o.lw ?? 5) * w / 256; g.beginPath(); g.moveTo(X(sd * 0.02), Y(y)); g.lineTo(X(sd * (o.len ?? 0.3)), Y(y + 0.06)); g.stroke();
    }
  },
  water(g, X, Y, w, h, s, o) {              // Wassermelonenstreifen: Bögen vom Ansatz zur Spitze
    g.strokeStyle = o.col; g.lineWidth = (o.lw ?? 9) * w / 256;
    for (const k of [0.12, 0.26, 0.4]) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(X(0), Y(0.04)); g.bezierCurveTo(X(sd * k * 1.4), Y(0.25), X(sd * k * 1.3), Y(0.75), X(0), Y(0.96)); g.stroke(); }
  },
  net(g, X, Y, w, h, s, o, r) {             // Netzadern (Fittonia)
    g.strokeStyle = o.col; g.lineWidth = (o.lw ?? 1.6) * w / 128;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 10; j++) { const x = -0.45 + j * 0.1, y = 0.05 + i * 0.08; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x + 0.1 + (r() - 0.5) * 0.03), Y(y + (r() - 0.5) * 0.03)); g.moveTo(X(x), Y(y)); g.lineTo(X(x + (r() - 0.5) * 0.03), Y(y + 0.08)); g.stroke(); }
  },
  zebra(g, X, Y, w, h, s, o) {              // zwei silberne Längsstreifen (Tradescantia zebrina)
    g.fillStyle = o.col;
    for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(X(sd * 0.17), Y(0.5), 0.09 * w, 0.4 * h, 0, 0, 6.3); g.fill(); }
  },
  streaks(g, X, Y, w, h, s, o, r) {         // Streifen entlang der Seitenadern (Stromanthe, Marble Queen)
    for (const col of [].concat(o.col)) {
      g.strokeStyle = col;
      for (let i = 0; i < (o.n ?? 10); i++) { const sd = r() < 0.5 ? -1 : 1, y = s._a + r() * (0.9 - s._a); g.lineWidth = (2 + r() * (o.lw ?? 8)) * w / 256; g.beginPath(); g.moveTo(X(sd * 0.02), Y(y)); g.quadraticCurveTo(X(sd * 0.2), Y(y + 0.05), X(sd * 0.55), Y(y + 0.18)); g.stroke(); }
    }
  },
  rex(g, X, Y, w, h, s, o) {                // Königsbegonie: silberner Ring, dunkle Mitte, Rand
    g.fillStyle = o.col; blob(g, X(0), Y(s._a + 0.15), 0.4 * w, 0.42 * h);
    g.fillStyle = o.col2; blob(g, X(0), Y(s._a + 0.1), 0.18 * w, 0.2 * h);
  },
  grad(g, X, Y, w, h, s, o) {               // Farbverlauf zur Spitze (Prince of Orange, junge Blätter)
    const gr = g.createLinearGradient(0, Y(0), 0, Y(1)); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, o.col);
    g.fillStyle = gr; g.fillRect(X(-0.5), Y(1), w, h);
  },
};
// Adern
function veins(g, X, Y, w, h, s) {
  const a = s._a, W = s.W ?? 0.4, vw = (s.vw ?? 0.012) * w;
  g.strokeStyle = s.vein; g.lineCap = 'round';
  const pass = (lw, col) => {
    g.strokeStyle = col; g.lineWidth = lw;
    g.beginPath(); g.moveTo(X(0), Y(Math.max(0, a - (s.shape === 'round' ? 0.4 : 0)))); g.lineTo(X(0), Y(0.97)); g.stroke();
    const n = s.n ?? 6, kind = s.veins ?? 'pinnate', rise = s.rise ?? 0.2;
    if (kind === 'pinnate' || kind === 'palmate') {
      for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
        const t = (i + 0.6) / (n + 0.4), y = a + (0.95 - a) * t * 0.92;
        g.lineWidth = lw * (1 - t * 0.5);
        g.beginPath(); g.moveTo(X(0), Y(y)); g.quadraticCurveTo(X(sd * W * 0.45), Y(y + rise * 0.35), X(sd * W * 1.05), Y(y + rise * (1 - t * 0.3))); g.stroke();
      }
    }
    if (kind === 'palmate') {
      for (const sd of [-1, 1]) for (const k of [0.45, 0.8]) {
        g.lineWidth = lw * 0.9; g.beginPath(); g.moveTo(X(0), Y(a)); g.quadraticCurveTo(X(sd * W * k * 0.5), Y(a - (s.drop ?? 0.2) * 0.3), X(sd * W * k * (s.lobeW ?? 0.7) * 1.1), Y(a - (s.drop ?? 0.2) * (k > 0.5 ? 0.85 : 0.2))); g.stroke();
      }
    }
    if (kind === 'arc') {               // bogige Hauptadern bis zur Spitze (Anthurium)
      for (const sd of [-1, 1]) for (const k of s.arcs ?? [0.55, 0.85]) {
        g.lineWidth = lw * 0.85; g.beginPath(); g.moveTo(X(0), Y(a)); g.bezierCurveTo(X(sd * W * k * 1.05), Y(a + 0.02), X(sd * W * k * 0.95), Y(0.7), X(0), Y(0.965)); g.stroke();
      }
      for (const sd of [-1, 1]) { g.lineWidth = lw * 0.8; g.beginPath(); g.moveTo(X(0), Y(a)); g.quadraticCurveTo(X(sd * W * 0.6), Y(a - 0.1), X(sd * W * (s.lobeW ?? 0.7) * 0.95), Y(Math.max(0.03, a - (s.drop ?? 0.2) * 0.8))); g.stroke(); }
    }
    if (kind === 'parallel') {
      for (let k = 1; k <= 3; k++) for (const sd of [-1, 1]) { g.lineWidth = lw * 0.5; g.beginPath(); g.moveTo(X(sd * W * 0.25 * k * 0.4), Y(a + 0.02)); g.quadraticCurveTo(X(sd * W * 0.3 * k), Y(0.5), X(0), Y(0.97)); g.stroke(); }
    }
  };
  if (s.halo) pass(vw * (s.halo[1] ?? 5), s.halo[0]);   // silbriger Hof um die Adern
  pass(vw, s.vein);
}
// Löcher und Schlitze (Monstera), Einschnitte (Baumfreund)
function cutOut(g, X, Y, w, h, s, r) {
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.strokeStyle = '#000'; g.lineCap = 'round';
  const a = s._a, W = s.W ?? 0.4;
  if (s.slits) {
    const [n, depth, lw] = s.slits;
    for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
      const t = (i + 0.7) / (n + 0.6), y = a + (0.93 - a) * t, x0 = sd * W * 1.1, ang = 0.25 + t * 0.2;
      g.lineWidth = lw * w; g.beginPath(); g.moveTo(X(x0), Y(y + ang * 0.6)); g.quadraticCurveTo(X(sd * W * 0.7), Y(y + 0.05), X(sd * W * (1 - depth)), Y(y - 0.02)); g.stroke();
    }
  }
  if (s.holes) {
    const [rows, n, rx, ry] = s.holes;
    for (let k = 0; k < rows; k++) for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
      const t = (i + 0.5 + (k % 2) * 0.4) / (n + 0.6), y = a + 0.04 + (0.88 - a) * t, x = sd * (0.15 + k * 0.15) * (1 - t * 0.45) * (W / 0.42);
      blob(g, X(x + (r() - 0.5) * 0.02), Y(y), rx * w * (0.7 + r() * 0.5), ry * h * (0.7 + r() * 0.5), sd * -0.5);
    }
  }
  if (s.lobes) {                         // tiefe Einschnitte zwischen Fiederlappen
    const [n, depth] = s.lobes;
    for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
      const t = (i + 0.8) / (n + 0.5), y = a + (0.9 - a) * t - 0.02;
      g.beginPath(); g.moveTo(X(sd * W * (1 - depth)), Y(y)); g.lineTo(X(sd * 0.7), Y(y + 0.06)); g.lineTo(X(sd * 0.7), Y(y - 0.02)); g.closePath(); g.fill();
    }
  }
  g.restore();
}
function paintLeaf(g, x0, y0, w, h, s, seed) {
  const X = (x) => x0 + (x + 0.5) * w, Y = (y) => y0 + (1 - y) * h, r = mulberry(seed);
  if (s.draw) { s._a = s.a ?? 0.02; s.draw(g, X, Y, w, h, s, r); return; }
  const { pts, a } = outline(s);
  s._a = a;
  const path = new Path2D(), asym = s.asym ?? 1;
  pts.forEach(([x, y], i) => (i ? path.lineTo(X(x), Y(y)) : path.moveTo(X(x), Y(y))));
  for (let i = pts.length - 1; i >= 0; i--) path.lineTo(X(-pts[i][0] * asym), Y(pts[i][1]));
  path.closePath();
  s._path = path;
  g.save(); g.clip(path);
  const gr = g.createLinearGradient(0, Y(0), 0, Y(1));
  gr.addColorStop(0, s.base2 || s.base); gr.addColorStop(1, s.tip || s.base);
  g.fillStyle = gr; g.fillRect(x0, y0, w, h);
  for (const [name, o] of s.pre || []) PAT[name](g, X, Y, w, h, s, o, r);
  if (s.vein) veins(g, X, Y, w, h, s);
  for (const [name, o] of s.pat || []) PAT[name](g, X, Y, w, h, s, o, r);
  if (s.velvet) {                        // Samt: dunkle Ränder, matter Schimmer in der Mitte
    const rg = g.createRadialGradient(X(0), Y(0.5), w * 0.05, X(0), Y(0.5), w * 0.6);
    rg.addColorStop(0, 'rgba(255,255,255,0.06)'); rg.addColorStop(1, 'rgba(0,0,0,0.28)');
    g.fillStyle = rg; g.fillRect(x0, y0, w, h);
  } else {                               // Glanzlicht
    const sg = g.createLinearGradient(X(-0.5), Y(0.2), X(0.5), Y(0.9));
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.55, 'rgba(255,255,255,0.09)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sg; g.fillRect(x0, y0, w, h);
  }
  g.restore();
  g.strokeStyle = s.rim || 'rgba(20,30,15,0.5)'; g.lineWidth = Math.max(1, w / 128); g.stroke(path);
  cutOut(g, X, Y, w, h, s, r);
}

// ---------------------------------------------------------------- frei gezeichnete Blätter (Wedel, Blüten …)
function fronds(g, X, Y, w, h, s, r, { n = 22, len = 0.42, wid = 0.035, col = s.base, col2 = s.tip || s.base, stem = '#5a6a3a', droop = 0.1, tipShrink = 0.8, shape = 'leaf' } = {}) {
  g.strokeStyle = stem; g.lineWidth = Math.max(1.5, w / 100); g.beginPath(); g.moveTo(X(0), Y(0.01)); g.lineTo(X(0), Y(0.98)); g.stroke();
  for (let i = 0; i < n; i++) {
    const t = i / n, y = 0.04 + t * 0.92, L = len * (1 - t * tipShrink) * (0.85 + r() * 0.3), wd = wid * (1 - t * 0.4);
    for (const sd of [-1, 1]) {
      g.save(); g.translate(X(0), Y(y)); g.rotate(sd * (Math.PI / 2 - 0.5 - droop));
      g.fillStyle = i % 2 ? col : col2;
      g.beginPath();
      if (shape === 'round') g.ellipse(0, -L * h * 0.5, wd * w * 1.8, L * h * 0.5, 0, 0, 6.3);
      else { g.moveTo(0, 0); g.quadraticCurveTo(wd * w * 2, -L * h * 0.45, 0, -L * h); g.quadraticCurveTo(-wd * w * 2, -L * h * 0.45, 0, 0); }
      g.fill(); g.restore();
    }
  }
}
const DRAW = {
  fern: (g, X, Y, w, h, s, r) => fronds(g, X, Y, w, h, s, r, { n: 30, len: 0.2, wid: 0.06, droop: 0.15, tipShrink: 0.75, stem: '#4f6a2a' }),
  palm: (g, X, Y, w, h, s, r) => fronds(g, X, Y, w, h, s, r, { n: 18, len: 0.36, wid: 0.03, droop: 0.35, tipShrink: 0.6, stem: '#6a7a3a' }),
  adiantum: (g, X, Y, w, h, s, r) => {
    g.strokeStyle = '#2a1e18'; g.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 0.8, y = 0.15 + r() * 0.8; g.beginPath(); g.moveTo(X(0), Y(0.02)); g.quadraticCurveTo(X(x * 0.5), Y(y * 0.6), X(x), Y(y)); g.stroke(); g.fillStyle = i % 2 ? s.base : s.tip; g.beginPath(); g.moveTo(X(x), Y(y)); g.arc(X(x), Y(y), w * 0.06, -2.6, -0.5); g.fill(); }
  },
  zz: (g, X, Y, w, h, s, r) => {         // Glücksfeder: dicker Stiel mit glänzenden Fiederblättchen
    g.strokeStyle = '#4a6a2a'; g.lineWidth = w / 22; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(0), Y(0.97)); g.stroke();
    for (let i = 0; i < 9; i++) { const y = 0.25 + i * 0.085; for (const sd of [-1, 1]) { g.save(); g.translate(X(0), Y(y)); g.rotate(sd * 0.9); g.fillStyle = s.base; g.beginPath(); g.ellipse(0, -h * 0.07, w * 0.12, h * 0.07, 0, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(-w * 0.03, -h * 0.08, w * 0.04, h * 0.04, 0, 0, 6.3); g.fill(); g.restore(); } }
  },
  antler: (g, X, Y, w, h, s) => {        // Geweihfarn-Wedel: gegabelt, silbrig-grün
    g.fillStyle = s.base; g.strokeStyle = s.base; g.lineCap = 'round';
    const branch = (x, y, ang, len, wd, depth) => {
      const x2 = x + Math.sin(ang) * len, y2 = y + Math.cos(ang) * len;
      g.lineWidth = wd * w; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x2), Y(y2)); g.stroke();
      if (depth > 0) { branch(x2, y2, ang - 0.35, len * 0.7, wd * 0.75, depth - 1); branch(x2, y2, ang + 0.35, len * 0.7, wd * 0.75, depth - 1); }
    };
    branch(0, 0.02, 0, 0.4, 0.22, 2);
  },
  shield: (g, X, Y, w, h, s, r) => {     // Mantelblatt des Geweihfarns (braun-grün, rund)
    const gr = g.createRadialGradient(X(0), Y(0.5), 2, X(0), Y(0.5), w * 0.5); gr.addColorStop(0, '#7a8a4a'); gr.addColorStop(0.7, '#9a7a4a'); gr.addColorStop(1, '#6a4a2a');
    g.fillStyle = gr; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = (i / 40) * 6.283, rr = 0.46 + Math.sin(t * 7) * 0.03; g.lineTo(X(Math.cos(t) * rr), Y(0.5 + Math.sin(t) * rr)); } g.fill();
    g.strokeStyle = 'rgba(60,40,20,0.5)'; g.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const t = (i / 14) * 6.283; g.beginPath(); g.moveTo(X(0), Y(0.5)); g.lineTo(X(Math.cos(t) * 0.42), Y(0.5 + Math.sin(t) * 0.42)); g.stroke(); }
  },
  phal: (g, X, Y, w, h, s) => {          // Phalaenopsis-Blüte (Mitte = Ansatz)
    const pet = (ang, rx, ry, col) => { g.save(); g.translate(X(0), Y(0.5)); g.rotate(ang); g.fillStyle = col; g.beginPath(); g.ellipse(0, -ry * h, rx * w, ry * h, 0, 0, 6.3); g.fill(); g.restore(); };
    for (const a of [0, 2.2, -2.2]) pet(a, 0.13, 0.22, s.tip);
    for (const a of [1.25, -1.25]) pet(a, 0.2, 0.22, s.base);
    g.fillStyle = s.vein; g.beginPath(); g.ellipse(X(0), Y(0.38), w * 0.08, h * 0.11, 0, 0, 6.3); g.fill();
    g.fillStyle = '#f2d24a'; g.beginPath(); g.arc(X(0), Y(0.5), w * 0.04, 0, 6.3); g.fill();
  },
  pearl: (g, X, Y, w, h, s) => { g.fillStyle = s.base; g.beginPath(); g.arc(X(0), Y(0.5), w * 0.45, 0, 6.3); g.fill(); },
  bract: (g, X, Y, w, h, s, r) => {      // Bromelien-Hochblätter (Guzmania): rot, sternförmig
    for (let i = 0; i < 9; i++) { const ang = -1.2 + i * 0.3; g.save(); g.translate(X(0), Y(0.05)); g.rotate(ang); g.fillStyle = i % 2 ? s.base : s.tip; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w * 0.08, -h * 0.4, 0, -h * (0.7 + r() * 0.2)); g.quadraticCurveTo(-w * 0.08, -h * 0.4, 0, 0); g.fill(); g.restore(); }
  },
  grass: (g, X, Y, w, h, s, r) => {      // Büschel schmaler Blätter (Elefantenfuß, Grünlilie)
    for (let i = 0; i < (s.blades ?? 7); i++) {
      const x1 = (r() - 0.5) * 0.7, y1 = 0.7 + r() * 0.28;
      g.fillStyle = i % 2 ? s.base : s.tip; g.beginPath(); g.moveTo(X(-0.03), Y(0)); g.quadraticCurveTo(X(x1 * 0.3), Y(y1 * 0.5), X(x1), Y(y1)); g.quadraticCurveTo(X(x1 * 0.3 + 0.03), Y(y1 * 0.5), X(0.03), Y(0)); g.fill();
      if (s.stripe) { g.strokeStyle = s.stripe; g.lineWidth = w * 0.012; g.beginPath(); g.moveTo(X(0), Y(0)); g.quadraticCurveTo(X(x1 * 0.3 + 0.015), Y(y1 * 0.5), X(x1), Y(y1)); g.stroke(); }
    }
  },
  palmate: (g, X, Y, w, h, s) => {       // gefingertes Blatt (Glückskastanie): fünf Blättchen vom Ansatz
    for (let i = 0; i < 5; i++) { const ang = -1.0 + i * 0.5; g.save(); g.translate(X(0), Y(0.04)); g.rotate(ang); g.fillStyle = s.base; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w * 0.13, -h * 0.5, 0, -h * (0.85 - Math.abs(ang) * 0.2)); g.quadraticCurveTo(-w * 0.13, -h * 0.5, 0, 0); g.fill(); g.strokeStyle = 'rgba(200,220,150,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -h * 0.7); g.stroke(); g.restore(); }
  },
  fishbone: (g, X, Y, w, h, s) => {      // Fischgrätkaktus: tief gezackter, flacher Spross
    g.fillStyle = s.base; g.beginPath(); g.moveTo(X(0.04), Y(0));
    for (let i = 0; i < 10; i++) { const y = i * 0.095; g.lineTo(X(0.34), Y(y + 0.05)); g.lineTo(X(0.06), Y(y + 0.095)); }
    g.lineTo(X(0), Y(0.99)); for (let i = 9; i >= 0; i--) { const y = i * 0.095 + 0.047; g.lineTo(X(-0.06), Y(y + 0.095)); g.lineTo(X(-0.34), Y(y + 0.05)); }
    g.lineTo(X(-0.04), Y(0)); g.fill();
    g.strokeStyle = '#3f5a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(0), Y(0.98)); g.stroke();
  },
};

// ---------------------------------------------------------------- Blattarten
// c: Zellgröße [Breite, Höhe] in 128-px-Einheiten (2×2 für die großen Schmuckblätter), velvet: Samtmaterial.
const L = {};
const LV = (k, o) => { L[k] = { c: [1, 1], ...o }; };
// Alocasia
LV('polly', { c: [2, 2], shape: 'arrow', W: 0.3, a: 0.3, drop: 0.25, lobeW: 0.8, wave: [0.02, 70], base: '#16301f', tip: '#1c3a26', vein: '#e9f0dc', vw: 0.016, veins: 'palmate', n: 5, rise: 0.22, rim: '#d8e4c8' });
LV('zebrina', { c: [2, 2], shape: 'arrow', W: 0.27, a: 0.32, drop: 0.24, lobeW: 0.85, base: '#3c6a2e', tip: '#4c7a36', vein: '#2c4a22', vw: 0.008, veins: 'palmate', n: 6 });
LV('frydek', { c: [2, 2], shape: 'arrow', W: 0.26, a: 0.3, drop: 0.24, lobeW: 0.8, base: '#0f2a18', tip: '#14321e', vein: '#e6efe0', vw: 0.022, veins: 'palmate', n: 4, velvet: true });
LV('silverdragon', { c: [2, 2], shape: 'heart', W: 0.42, a: 0.24, drop: 0.16, lobeW: 0.75, tp: 0.35, base: '#b8c8bc', tip: '#a9bcae', vein: '#2c4a36', vw: 0.014, veins: 'palmate', n: 5, rise: 0.18, pat: [['wash', { col: 'rgba(225,235,230,0.25)' }]] });
LV('blackvelvet', { c: [2, 2], shape: 'heart', W: 0.44, a: 0.26, drop: 0.14, lobeW: 0.7, tp: 0.4, base: '#14181a', tip: '#1a2020', vein: '#d8e2dc', vw: 0.018, veins: 'palmate', n: 4, velvet: true });
LV('cuprea', { c: [2, 2], shape: 'prof', W: 0.38, peak: 0.42, full: 0.6, y0: 0.04, a: 0.32, base: '#5a3a3a', tip: '#7a4a4a', vein: '#3a2226', vw: 0.016, veins: 'pinnate', n: 6, rise: 0.15, pre: [['wash', { col: 'rgba(150,90,110,0.35)' }]], pat: [['scales', { col: 'rgba(40,20,26,0.35)' }]] });
LV('dragonscale', { c: [2, 2], shape: 'heart', W: 0.4, a: 0.26, drop: 0.14, lobeW: 0.7, tp: 0.3, base: '#8ea89a', tip: '#9cb4a6', vein: '#1e3a28', vw: 0.02, veins: 'palmate', n: 5, rise: 0.12, pat: [['scales', { col: 'rgba(30,58,40,0.75)' }]] });
LV('macro', { c: [2, 2], shape: 'arrow', W: 0.4, a: 0.28, drop: 0.2, lobeW: 0.8, tp: 0.35, wave: [0.008, 30], base: '#3f7a2e', tip: '#4f8a36', vein: '#a8c890', vw: 0.012, veins: 'palmate', n: 7 });
LV('regal', { c: [2, 2], shape: 'arrow', W: 0.4, a: 0.28, drop: 0.2, lobeW: 0.75, tp: 0.35, base: '#162418', tip: '#1e2e20', vein: '#a8bc9a', vw: 0.014, veins: 'palmate', n: 6, velvet: true });
LV('lauterb', { c: [1, 2], shape: 'prof', W: 0.36, peak: 0.25, full: 0.7, wave: [0.04, 90], base: '#2e4a26', tip: '#3a5a2e', vein: '#5a2a3a', vw: 0.02, veins: 'pinnate', n: 12, rise: 0.06 });
LV('stingray', { c: [2, 2], shape: 'prof', W: 0.34, wf: (t) => (t < 0.85 ? Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.85) * 0.5 + 0.0), 0.5) * (1 - t * 0.2) * (t < 0.08 ? t / 0.08 : 1) * (t > 0.6 ? Math.max(0.05, 1 - (t - 0.6) * 3.6) : 1) : 0.03), base: '#2f5a2a', tip: '#3a6a30', vein: '#6a9a50', vw: 0.012, veins: 'pinnate', n: 5, rise: 0.08 });
LV('wentii', { c: [2, 2], shape: 'arrow', W: 0.32, a: 0.3, drop: 0.2, lobeW: 0.75, base: '#2e4a2e', tip: '#3a5a36', vein: '#5a3a4a', vw: 0.012, veins: 'palmate', n: 6, rim: '#4a2a3a' });
LV('pinkdragon', { c: [2, 2], shape: 'arrow', W: 0.3, a: 0.3, drop: 0.22, lobeW: 0.75, base: '#1e3626', tip: '#284430', vein: '#b8cab8', vw: 0.01, veins: 'palmate', n: 5, halo: ['rgba(170,200,180,0.35)', 4] });
// Anthurium
LV('andreanum', { shape: 'heart', W: 0.42, a: 0.24, drop: 0.16, lobeW: 0.75, base: '#1f4a24', tip: '#2a5a2e', vein: '#3a6a3a', vw: 0.012, veins: 'arc' });
LV('spathe-red', { shape: 'heart', W: 0.42, a: 0.22, drop: 0.14, lobeW: 0.7, base: '#c41a2a', tip: '#d82a38', vein: '#a01020', vw: 0.01, veins: 'arc', arcs: [0.35, 0.6, 0.85] });
LV('spathe-white', { shape: 'prof', W: 0.3, peak: 0.4, full: 0.7, base: '#f6f6f0', tip: '#eef2e6', vein: '#dfe6d4', vw: 0.008, veins: 'parallel' });
LV('clarinervium', { c: [2, 2], shape: 'heart', W: 0.44, a: 0.28, drop: 0.2, lobeW: 0.72, tp: 0.45, base: '#11221a', tip: '#162a1e', vein: '#e2ecd8', vw: 0.022, veins: 'arc', velvet: true });
LV('crystallinum', { c: [2, 2], shape: 'heart', W: 0.4, a: 0.25, drop: 0.18, lobeW: 0.7, tp: 0.35, base: '#183a24', tip: '#1e4428', vein: '#dde8d6', vw: 0.02, veins: 'arc', halo: ['rgba(190,215,195,0.35)', 3], velvet: true });
LV('warocq', { c: [1, 2], shape: 'heart', W: 0.4, a: 0.1, drop: 0.07, lobeW: 0.6, wy: 0.08, tp: 0.2, base: '#132a1a', tip: '#18321f', vein: '#b9cdb0', vw: 0.018, veins: 'arc', arcs: [0.6], velvet: true });
LV('veitchii', { c: [1, 2], shape: 'heart', W: 0.38, a: 0.08, drop: 0.06, lobeW: 0.6, wy: 0.1, tp: 0.2, base: '#2a5a2a', tip: '#346a32', vein: '#1e4420', vw: 0.016, veins: 'pinnate', n: 16, rise: 0.04, pat: [['bands', { col: 'rgba(15,40,15,0.35)', step: 0.06, lw: 2 }]] });
LV('silverblush', { c: [2, 2], shape: 'heart', W: 0.44, a: 0.28, drop: 0.18, lobeW: 0.72, tp: 0.45, base: '#1e3a26', tip: '#24442c', vein: '#e8efe2', vw: 0.016, veins: 'arc', halo: ['rgba(200,220,205,0.6)', 7], velvet: true });
LV('magnificum', { c: [2, 2], shape: 'heart', W: 0.4, a: 0.24, drop: 0.18, lobeW: 0.7, tp: 0.3, base: '#163020', tip: '#1c3a26', vein: '#c9d8c0', vw: 0.02, veins: 'arc', halo: ['rgba(160,190,165,0.25)', 3], velvet: true });
LV('scherzer', { shape: 'prof', W: 0.22, peak: 0.4, full: 0.8, base: '#2a5a2e', tip: '#356a36', vein: '#4a7a42', vw: 0.01, veins: 'pinnate', n: 8 });
LV('vittari', { c: [1, 2], shape: 'prof', W: 0.12, peak: 0.3, full: 0.5, base: '#2e6a32', tip: '#3a7a3a', vein: '#4a8a46', vw: 0.01, veins: 'none' });
// Monstera
const MON = { shape: 'heart', W: 0.47, a: 0.14, drop: 0.1, lobeW: 0.75, wy: 0.25, tp: 0.35, base: '#1e5a2a', tip: '#226430', vein: '#3a7a3a', vw: 0.012, veins: 'pinnate', n: 7, rise: 0.12, slits: [7, 0.62, 0.028], holes: [1, 6, 0.018, 0.03] };
LV('deliciosa', { c: [2, 2], ...MON });
LV('thai', { c: [2, 2], ...MON, base: '#245e2e', pat: [['speckle', { col: '#efe8c8', n: 260, size: 1.2 }]] });
LV('albo', { c: [2, 2], ...MON, pat: [['sector', { col: '#f4f4ec' }], ['speckle', { col: '#f4f4ec', n: 40 }]] });
LV('adansonii', { c: [2, 2], shape: 'prof', W: 0.34, peak: 0.4, full: 0.8, asym: 0.85, base: '#2e7a36', tip: '#3a8a3e', vein: '#4a9a4a', vw: 0.01, veins: 'pinnate', n: 6, holes: [1, 5, 0.06, 0.05] });
LV('obliqua', { c: [2, 2], shape: 'prof', W: 0.36, peak: 0.42, full: 0.75, base: '#3a8a3a', tip: '#46963e', vein: '#4f9a4a', vw: 0.008, veins: 'pinnate', n: 6, holes: [2, 6, 0.065, 0.06] });
LV('standleyana', { c: [1, 2], shape: 'prof', W: 0.32, peak: 0.45, full: 0.7, base: '#2a6a30', tip: '#347a36', vein: '#3e7a3a', vw: 0.01, veins: 'pinnate', n: 10, rise: 0.06, pat: [['speckle', { col: '#f2f0e0', n: 90, size: 0.6 }]] });
LV('siltepecana', { shape: 'prof', W: 0.28, peak: 0.4, full: 0.75, base: '#a8bcb6', tip: '#98aea6', vein: '#2e4a3a', vw: 0.016, veins: 'pinnate', n: 6 });
LV('dubia', { shape: 'heart', W: 0.42, a: 0.2, drop: 0.08, lobeW: 0.6, base: '#5a7a4a', tip: '#6a8a52', vein: '#2e4a26', vw: 0.014, veins: 'pinnate', n: 5, pat: [['center', { col: 'rgba(200,215,180,0.45)', w: 0.5 }]] });
// Philodendron
LV('gloriosum', { c: [2, 2], shape: 'heart', W: 0.44, a: 0.24, drop: 0.2, lobeW: 0.68, tp: 0.35, base: '#1a3a1e', tip: '#20421f', vein: '#e2e6c8', vw: 0.018, veins: 'pinnate', n: 6, rise: 0.12, rim: '#c8a8a8', velvet: true });
LV('pinkprincess', { c: [2, 2], shape: 'heart', W: 0.36, a: 0.2, drop: 0.14, lobeW: 0.65, tp: 0.25, base: '#1e1a1c', tip: '#2a2226', vein: '#3a2a30', vw: 0.01, veins: 'pinnate', n: 6, pat: [['patches', { col: '#e48aa6', n: 4 }], ['streaks', { col: '#f0a2bc', n: 6, lw: 6 }]] });
LV('melano', { c: [1, 2], shape: 'heart', W: 0.36, a: 0.12, drop: 0.08, lobeW: 0.6, wy: 0.15, tp: 0.2, base: '#18241a', tip: '#1e2c1c', vein: '#c8c08a', vw: 0.016, veins: 'pinnate', n: 12, rise: 0.06, rim: '#c0a060', velvet: true, pat: [['dots', { col: 'rgba(210,190,120,0.35)', n: 90, r: 1 }]] });
LV('micans', { shape: 'heart', W: 0.4, a: 0.2, drop: 0.12, lobeW: 0.65, tp: 0.3, base: '#3a2a26', tip: '#4a2e2a', vein: '#2a1e1a', vw: 0.01, veins: 'pinnate', n: 4, velvet: true, pat: [['wash', { col: 'rgba(90,110,60,0.35)' }]] });
LV('birkin', { c: [2, 2], shape: 'prof', W: 0.36, peak: 0.38, full: 0.8, base: '#1e4a26', tip: '#24542c', vein: '#e8eee0', vw: 0.01, veins: 'pinnate', n: 6, pat: [['pin', { col: '#eef2e4', n: 30, lw: 1.1, rise: 0.25 }]] });
LV('verrucosum', { c: [2, 2], shape: 'heart', W: 0.42, a: 0.26, drop: 0.2, lobeW: 0.7, tp: 0.3, base: '#1c3a20', tip: '#244424', vein: '#b8d0a0', vw: 0.016, veins: 'pinnate', n: 6, rise: 0.14, halo: ['rgba(140,180,120,0.4)', 5], velvet: true });
LV('brasil', { shape: 'heart', W: 0.4, a: 0.2, drop: 0.12, lobeW: 0.65, tp: 0.3, base: '#2e6a2e', tip: '#3a7a36', vein: '#3a7a36', vw: 0.01, veins: 'pinnate', n: 4, pat: [['center', { col: '#c8dc5a', w: 0.16 }]] });
LV('selloum', { c: [2, 2], shape: 'heart', W: 0.47, a: 0.2, drop: 0.16, lobeW: 0.7, tp: 0.35, wave: [0.03, 60], base: '#2a5e2a', tip: '#326a30', vein: '#8ab070', vw: 0.012, veins: 'pinnate', n: 9, rise: 0.12, lobes: [9, 0.72] });
LV('squamiferum', { c: [2, 2], shape: 'heart', W: 0.46, a: 0.3, drop: 0.24, lobeW: 0.85, tp: 0.3, base: '#2e6a2a', tip: '#3a7a30', vein: '#5a8a46', vw: 0.012, veins: 'palmate', n: 3, lobes: [2, 0.6] });
LV('princeorange', { shape: 'prof', W: 0.3, peak: 0.4, full: 0.75, base: '#4a6a26', tip: '#e08a2a', vein: '#a06a2a', vw: 0.01, veins: 'pinnate', n: 6, pat: [['grad', { col: 'rgba(240,140,40,0.5)' }]] });
LV('pastazanum', { c: [2, 2], shape: 'heart', W: 0.46, a: 0.26, drop: 0.2, lobeW: 0.68, tp: 0.4, base: '#2a5a2a', tip: '#346630', vein: '#5a8a46', vw: 0.014, veins: 'pinnate', n: 7, rise: 0.12 });
// Pfeilwurzgewächse
LV('orbifolia', { shape: 'round', W: 0.46, ry: 0.47, a: 0.06, base: '#7a9a6a', tip: '#86a674', vein: '#c8d8b8', vw: 0.008, veins: 'none', pat: [['pin', { col: 'rgba(205,220,190,0.9)', n: 11, lw: 2.6, rise: 0.12 }]] });
LV('makoyana', { shape: 'prof', W: 0.36, peak: 0.45, full: 0.6, base: '#c8d4a8', tip: '#bccaa0', vein: '#6a8a4a', vw: 0.006, veins: 'none', pat: [['feather', { col: '#2e4a26', n: 9, lw: 9, len: 0.32 }], ['margin', { col: '#3a5a2a', w: 0.035 }]] });
LV('lancifolia', { c: [1, 2], shape: 'prof', W: 0.22, peak: 0.45, full: 0.6, wave: [0.03, 80], base: '#9ab85a', tip: '#a6c262', vein: '#6a8a3a', vw: 0.008, veins: 'none', pat: [['spots', { col: '#2a4a1e', n: 7 }]] });
LV('medallion', { shape: 'prof', W: 0.42, peak: 0.45, full: 0.5, base: '#2a4a26', tip: '#304e2a', vein: '#c8a0b8', vw: 0.01, veins: 'none', pat: [['feather', { col: 'rgba(170,190,160,0.85)', n: 10, lw: 7, len: 0.22 }], ['margin', { col: 'rgba(170,200,150,0.6)', w: 0.03 }]] });
LV('whitefusion', { c: [1, 2], shape: 'prof', W: 0.3, peak: 0.45, full: 0.6, base: '#5a7a4a', tip: '#668650', vein: '#e8eee0', vw: 0.01, veins: 'none', pat: [['streaks', { col: ['#f0f2ea', '#c8d8b0'], n: 18, lw: 10 }]] });
LV('warszewiczii', { c: [1, 2], shape: 'prof', W: 0.3, peak: 0.45, full: 0.7, base: '#1e3e22', tip: '#244626', vein: '#8aaa6a', vw: 0.014, veins: 'none', velvet: true, pat: [['feather', { col: 'rgba(120,160,100,0.5)', n: 14, lw: 4, len: 0.24 }]] });
LV('maranta', { shape: 'prof', W: 0.3, peak: 0.45, full: 0.6, base: '#2e4a26', tip: '#3a5a2e', vein: '#c8323a', vw: 0.01, veins: 'pinnate', n: 9, rise: 0.12, pre: [['center', { col: 'rgba(170,200,120,0.55)', w: 0.2 }]], pat: [['spots', { col: 'rgba(20,35,15,0.6)', n: 5, k: 0.7 }]] });
LV('ctenanthe', { c: [1, 2], shape: 'prof', W: 0.3, peak: 0.45, full: 0.6, base: '#c8d8b8', tip: '#bcd0aa', vein: '#5a7a4a', vw: 0.006, veins: 'none', pat: [['feather', { col: '#4a6a3a', n: 16, lw: 5, len: 0.4 }]] });
LV('stromanthe', { c: [1, 2], shape: 'prof', W: 0.28, peak: 0.45, full: 0.65, base: '#2a4a26', tip: '#345630', vein: '#e8d8d8', vw: 0.008, veins: 'none', pat: [['streaks', { col: ['#f2ecd8', '#e8a0b8'], n: 14, lw: 12 }]] });
// weitere Zimmerpflanzen
LV('pilea', { shape: 'round', W: 0.46, ry: 0.46, base: '#4a8a32', tip: '#58963a', vein: '#6aa04a', vw: 0.008, veins: 'none', pat: [['water', { col: 'rgba(110,170,80,0.5)', lw: 3 }]] });
LV('hoyakerrii', { shape: 'heart', W: 0.46, a: 0.06, drop: 0.04, lobeW: 0.4, wy: 0.4, tp: 0.05, base: '#3a7a32', tip: '#468a3a', vein: '#3a7a32', vw: 0.004, veins: 'none' });
LV('hoyacarnosa', { shape: 'prof', W: 0.28, peak: 0.45, full: 0.7, base: '#2e5e2a', tip: '#3a6a30', vein: '#2e5e2a', vw: 0.006, veins: 'none', pat: [['dots', { col: 'rgba(220,230,210,0.6)', n: 30, r: 1.5 }]] });
LV('hoyakrimson', { shape: 'prof', W: 0.28, peak: 0.45, full: 0.7, base: '#2e5e2a', tip: '#3a6a30', vein: '#2e5e2a', vw: 0.006, veins: 'none', pat: [['margin', { col: '#f2e6e0', w: 0.09 }], ['patches', { col: 'rgba(230,140,170,0.6)', n: 1 }]] });
LV('hoyalinearis', { shape: 'prof', W: 0.08, peak: 0.4, full: 0.5, base: '#6a8a4a', tip: '#7a9a52', veins: 'none' });
LV('scindapsus', { shape: 'heart', W: 0.4, a: 0.12, drop: 0.06, lobeW: 0.5, wy: 0.3, base: '#1e4a26', tip: '#24542a', vein: '#2a5a2e', vw: 0.006, veins: 'none', pat: [['dots', { col: 'rgba(200,220,210,0.85)', n: 45, r: 3 }]] });
LV('epipremnum', { shape: 'heart', W: 0.38, a: 0.14, drop: 0.08, lobeW: 0.55, wy: 0.25, base: '#2e6a2a', tip: '#3a7a2e', vein: '#4a8a3a', vw: 0.008, veins: 'pinnate', n: 4, pat: [['streaks', { col: 'rgba(230,210,90,0.8)', n: 6, lw: 5 }]] });
LV('marblequeen', { shape: 'heart', W: 0.38, a: 0.14, drop: 0.08, lobeW: 0.55, wy: 0.25, base: '#3a7a3a', tip: '#46863e', vein: '#3a7a3a', vw: 0.006, veins: 'none', pat: [['streaks', { col: '#f2f2e8', n: 22, lw: 7 }], ['speckle', { col: '#f2f2e8', n: 60, size: 0.6 }]] });
LV('lyrata', { c: [2, 2], shape: 'prof', W: 0.36, wf: (t) => (t < 0.05 ? t * 8 : 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, (t - 0.05) / 0.95) * 0.8) - (t > 0.25 && t < 0.5 ? 0.18 * Math.sin((t - 0.25) / 0.25 * Math.PI) : 0)) * (t > 0.9 ? (1 - t) * 10 : 1), wave: [0.015, 40], base: '#1e4a1e', tip: '#245222', vein: '#a8c890', vw: 0.014, veins: 'pinnate', n: 6, rise: 0.12 });
LV('tineke', { c: [2, 2], shape: 'prof', W: 0.3, peak: 0.45, full: 0.8, base: '#3a6a3a', tip: '#467a40', vein: '#e8a0a8', vw: 0.01, veins: 'none', pat: [['streaks', { col: 'rgba(130,170,110,0.7)', n: 8, lw: 10 }], ['margin', { col: '#f2ecd0', w: 0.12 }]] });
LV('paddle', { c: [1, 2], shape: 'prof', W: 0.34, peak: 0.45, full: 0.6, base: '#3a6a3a', tip: '#467a42', vein: '#a8c098', vw: 0.014, veins: 'pinnate', n: 18, rise: 0.04, slits: [4, 0.75, 0.012] });
LV('begoniamac', { shape: 'prof', W: 0.34, peak: 0.35, full: 0.8, asym: 0.55, base: '#2e4a3a', tip: '#3a5642', vein: '#2e4a3a', vw: 0.004, veins: 'none', pat: [['dots', { col: '#e6eef0', n: 55, r: 3.2 }]], rim: '#8a2a3a' });
LV('rex', { shape: 'heart', W: 0.44, a: 0.24, drop: 0.14, lobeW: 0.7, asym: 0.7, base: '#3a1e2e', tip: '#46263a', vein: '#2a141e', vw: 0.01, veins: 'palmate', n: 4, velvet: true, pat: [['rex', { col: 'rgba(190,200,210,0.85)', col2: '#5a1a3a' }]] });
LV('fittonia', { shape: 'prof', W: 0.34, peak: 0.42, full: 0.6, base: '#2a5a2a', tip: '#346432', vein: '#f2b8c8', vw: 0.012, veins: 'pinnate', n: 5, pat: [['net', { col: '#f0b0c4', lw: 1.3 }]] });
LV('argyreia', { shape: 'round', W: 0.42, ry: 0.47, pinch: -0.12, a: 0.32, base: '#2e5a2e', tip: '#2a542a', veins: 'none', pat: [['water', { col: '#c8d8c0', lw: 12 }]] });
LV('caperata', { shape: 'heart', W: 0.44, a: 0.15, drop: 0.08, lobeW: 0.5, wy: 0.35, base: '#4a1e2a', tip: '#5a2632', vein: '#2a0e16', vw: 0.02, veins: 'pinnate', n: 6, rise: 0.15 });
LV('turtle', { shape: 'round', W: 0.44, ry: 0.44, base: '#3a4a2e', tip: '#465636', vein: '#c8d0a8', vw: 0.014, veins: 'none', pat: [['water', { col: 'rgba(200,210,170,0.8)', lw: 4 }]] });
LV('syngonium', { shape: 'arrow', W: 0.3, a: 0.28, drop: 0.2, lobeW: 0.8, base: '#e2a0a8', tip: '#d8949e', vein: '#f2d0d4', vw: 0.012, veins: 'palmate', n: 4, pat: [['margin', { col: 'rgba(80,120,70,0.7)', w: 0.05 }]] });
LV('zz', { c: [1, 2], draw: DRAW.zz, base: '#1e4a1e' });
LV('sansevieria', { c: [1, 2], shape: 'prof', W: 0.2, peak: 0.45, full: 0.35, base: '#2e4a2a', tip: '#365430', veins: 'none', pat: [['bands', { col: 'rgba(160,190,150,0.7)', step: 0.045, lw: 4 }], ['margin', { col: '#d8c84a', w: 0.06 }]] });
LV('dieffenbachia', { c: [1, 2], shape: 'prof', W: 0.3, peak: 0.45, full: 0.7, base: '#2e6a2a', tip: '#3a7630', vein: '#e8eed8', vw: 0.012, veins: 'pinnate', n: 9, rise: 0.08, pat: [['center', { col: 'rgba(235,240,200,0.85)', w: 0.32 }]] });
LV('aglaonema', { shape: 'prof', W: 0.3, peak: 0.45, full: 0.7, base: '#3a6a3a', tip: '#467640', vein: '#2e5e2e', vw: 0.008, veins: 'none', pat: [['center', { col: 'rgba(200,215,200,0.9)', w: 0.38 }], ['margin', { col: '#2e5e2e', w: 0.1 }]] });
LV('kentia', { c: [1, 2], draw: DRAW.palm, base: '#2e5a2a', tip: '#3a6a30' });
LV('dypsis', { c: [1, 2], draw: DRAW.palm, base: '#6a9a3a', tip: '#7aa844' });
LV('nephrolepis', { c: [1, 2], draw: DRAW.fern, base: '#4a8a32', tip: '#58963a' });
LV('asplenium', { c: [1, 2], shape: 'prof', W: 0.2, peak: 0.55, full: 0.6, wave: [0.012, 70], base: '#5a9a3a', tip: '#68a842', vein: '#2a2a1e', vw: 0.016, veins: 'pinnate', n: 22, rise: 0.04 });
LV('platyshield', { draw: DRAW.shield, a: 0.5 });
LV('antler', { c: [1, 2], draw: DRAW.antler, base: '#8aa478' });
LV('adiantum', { draw: DRAW.adiantum, base: '#6aaa4a', tip: '#7ab852' });
LV('tilla', { shape: 'prof', W: 0.07, peak: 0.25, full: 0.6, base: '#b8c8b0', tip: '#c86a7a', veins: 'none' });
LV('xero', { shape: 'prof', W: 0.12, peak: 0.2, full: 0.5, base: '#c8d0c0', tip: '#d4dccc', veins: 'none' });
LV('phalleaf', { shape: 'prof', W: 0.3, peak: 0.55, full: 0.7, base: '#2e5a2a', tip: '#3a6a30', vein: '#2a5226', vw: 0.008, veins: 'none' });
LV('phalflower', { draw: DRAW.phal, a: 0.5, base: '#f8f0f6', tip: '#f4e2ee', vein: '#c83a7a' });
LV('phalflower2', { draw: DRAW.phal, a: 0.5, base: '#f2c2d8', tip: '#f8d8e6', vein: '#a01e5a' });
LV('guzmania', { c: [1, 2], shape: 'prof', W: 0.12, peak: 0.3, full: 0.6, base: '#3a6a2e', tip: '#4a7a36', veins: 'none' });
LV('bract', { draw: DRAW.bract, base: '#d8202e', tip: '#f04a3a' });
LV('spathiphyllum', { c: [1, 2], shape: 'prof', W: 0.28, peak: 0.45, full: 0.7, base: '#1e4a22', tip: '#245224', vein: '#2e5e2e', vw: 0.01, veins: 'pinnate', n: 12, rise: 0.06 });
LV('chloro', { c: [1, 2], draw: DRAW.grass, base: '#5a9a3a', tip: '#6aa844', stripe: '#f2f4e6', blades: 5 });
LV('tradescantia', { shape: 'prof', W: 0.3, peak: 0.4, full: 0.8, base: '#3a2a4a', tip: '#4a3256', vein: '#3a2a4a', vw: 0.006, veins: 'none', pat: [['zebra', { col: 'rgba(200,210,220,0.75)' }]], rim: '#7a3a8a' });
LV('oxalis', { shape: 'prof', W: 0.46, wf: (t) => Math.min(1, t * 1.4) * (t > 0.85 ? 1 - (t - 0.85) * 2.5 : 1), y1: 0.95, base: '#4a1e3a', tip: '#5a2646', vein: '#7a3a5a', vw: 0.006, veins: 'none', pat: [['center', { col: 'rgba(160,90,140,0.45)', w: 0.3 }]] });
LV('rhaphido', { shape: 'prof', W: 0.38, peak: 0.45, full: 0.8, base: '#2e6a2e', tip: '#3a7a34', vein: '#4a8a3e', vw: 0.008, veins: 'pinnate', n: 5, slits: [4, 0.9, 0.035] });
LV('marginata', { c: [1, 2], shape: 'prof', W: 0.07, peak: 0.3, full: 0.4, base: '#2e5a2a', tip: '#3a6630', veins: 'none', pat: [['margin', { col: '#a02a3a', w: 0.04 }]] });
LV('yucca', { c: [1, 2], shape: 'prof', W: 0.12, peak: 0.35, full: 0.35, base: '#3a6a2e', tip: '#4a7a36', vein: '#3a6a2e', vw: 0.004, veins: 'none', pat: [['margin', { col: '#c8d080', w: 0.04 }]] });
LV('beaucarnea', { c: [1, 2], draw: DRAW.grass, base: '#4a7a2e', tip: '#5a8a36', blades: 9 });
LV('pachira', { draw: DRAW.palmate, base: '#3a7a2e' });
LV('ceropegia', { shape: 'heart', W: 0.42, a: 0.15, drop: 0.08, lobeW: 0.55, wy: 0.3, base: '#3a4a3a', tip: '#465444', vein: '#3a4a3a', vw: 0.006, veins: 'none', pat: [['water', { col: 'rgba(190,205,200,0.85)', lw: 7 }]], rim: '#6a3a4a' });
LV('pearl', { draw: DRAW.pearl, a: 0.5, base: '#6a9a4a' });
LV('echeveria', { shape: 'prof', W: 0.3, peak: 0.6, full: 0.6, base: '#9ab8b0', tip: '#b8c8c0', veins: 'none', rim: '#c87a8a' });
LV('perle', { shape: 'prof', W: 0.32, peak: 0.6, full: 0.6, base: '#a898b8', tip: '#c8a8c0', veins: 'none', rim: '#c8608a' });
LV('haworthia', { c: [1, 2], shape: 'prof', W: 0.2, peak: 0.25, full: 0.9, base: '#1e3a26', tip: '#24442c', veins: 'none', pat: [['bands', { col: 'rgba(235,240,230,0.9)', step: 0.06, lw: 3 }]] });
LV('aloe', { c: [1, 2], shape: 'prof', W: 0.2, peak: 0.2, full: 0.8, base: '#5a8a5a', tip: '#6a9a62', veins: 'none', pat: [['dots', { col: 'rgba(230,240,220,0.7)', n: 40, r: 2 }], ['margin', { col: '#c8d8a0', w: 0.04 }]] });
LV('crassula', { shape: 'prof', W: 0.36, peak: 0.55, full: 0.5, base: '#3a6a3a', tip: '#4a7a42', veins: 'none', rim: '#b0303a' });
LV('euphorbia', { shape: 'prof', W: 0.3, peak: 0.6, full: 0.6, base: '#5a1e2e', tip: '#3a6a2a', veins: 'none' });
LV('sedum', { shape: 'prof', W: 0.3, peak: 0.5, full: 0.4, base: '#8ab8a0', tip: '#9ac8aa', veins: 'none' });
LV('fishbone', { c: [1, 2], draw: DRAW.fishbone, base: '#4a7a3a' });
LV('rhipsalis', { shape: 'prof', W: 0.04, peak: 0.5, full: 0.3, base: '#6a9a4a', tip: '#7aa852', veins: 'none' });
LV('strelitzia-fl', { draw: (g, X, Y, w, h, s) => { g.fillStyle = '#5a6a3a'; g.beginPath(); g.moveTo(X(-0.4), Y(0.35)); g.quadraticCurveTo(X(0), Y(0.25), X(0.45), Y(0.42)); g.lineTo(X(-0.4), Y(0.4)); g.fill(); for (let i = 0; i < 4; i++) { g.fillStyle = i < 3 ? '#f08a1a' : '#3a4ac8'; g.beginPath(); g.moveTo(X(-0.05 + i * 0.05), Y(0.38)); g.lineTo(X(-0.2 + i * 0.1), Y(0.85 - i * 0.05)); g.lineTo(X(0.0 + i * 0.07), Y(0.4)); g.fill(); } }, a: 0.35 });

function leafAtlas() {
  if (LEAF_ATLAS) return LEAF_ATLAS;
  const c = document.createElement('canvas');
  c.width = c.height = ATLAS;
  const g = c.getContext('2d'), occ = new Uint8Array(GRID * GRID), cells = {};
  const alloc = (cw, ch) => {
    for (let y = 0; y <= GRID - ch; y++) for (let x = 0; x <= GRID - cw; x++) {
      let ok = true;
      for (let j = 0; j < ch && ok; j++) for (let i = 0; i < cw && ok; i++) if (occ[(y + j) * GRID + x + i]) ok = false;
      if (!ok) continue;
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) occ[(y + j) * GRID + x + i] = 1;
      return [x, y];
    }
    throw new Error('Blatt-Atlas ist voll');
  };
  let seed = 1;
  for (const [k, s] of Object.entries(L).sort((a, b) => b[1].c[0] * b[1].c[1] - a[1].c[0] * a[1].c[1])) {
    const [cw, ch] = s.c, [gx, gy] = alloc(cw, ch);
    const px = gx * UNIT, py = gy * UNIT, w = cw * UNIT, h = ch * UNIT, pad = 2;
    g.save(); g.beginPath(); g.rect(px, py, w, h); g.clip();
    paintLeaf(g, px + pad, py + pad, w - pad * 2, h - pad * 2, { ...s }, seed++);
    g.restore();
    const a = s.draw ? (s.a ?? 0.02) : outline({ ...s }).a;
    cells[k] = { u0: px / ATLAS, u1: (px + w) / ATLAS, v0: 1 - (py + h) / ATLAS, v1: 1 - py / ATLAS, aspect: cw / ch, a, velvet: !!s.velvet, px, py, w, h };
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  LEAF_ATLAS = { canvas: c, tex, cells };
  return LEAF_ATLAS;
}
export const leafAtlasCanvas = () => leafAtlas().canvas;

// Blatt-Fläche: Ansatz im Ursprung, Länge entlang +y, Fläche zeigt nach +z; droop biegt die Spitze nach unten, fold faltet entlang der Mittelrippe
function leafGeo(style, droop, fold) {
  return geo(`leaf|${style}|${droop}|${fold}`, () => {
    const c = cellOf(style), g = new THREE.PlaneGeometry(1, 1, 2, 3);
    g.translate(0, 0.5 - c.a, 0);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, -droop * Math.max(0, y) ** 2 * 1.2 - droop * 0.5 * Math.min(0, y) ** 2 + fold * Math.abs(x) * 0.8);
      uv.setXY(i, c.u0 + uv.getX(i) * (c.u1 - c.u0), c.v0 + uv.getY(i) * (c.v1 - c.v0));
    }
    g.computeVertexNormals();
    return g;
  });
}
const LX = new V3(), LY = new V3(), LZ = new V3();
// Blatt an Punkt at, Richtung Azimut az (Winkel in der xz-Ebene), Neigung el (rad, + nach oben), Länge len (m)
function leaf(b, style, at, az, el, len, { droop = 0.15, fold = 0.08, roll = 0 } = {}) {
  const c = cellOf(style);
  LY.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  LX.set(-Math.sin(az), 0, Math.cos(az));
  if (roll) LX.applyAxisAngle(LY, roll);
  LZ.crossVectors(LX, LY);
  T.makeBasis(LX.multiplyScalar(len * c.aspect), LY.multiplyScalar(len), LZ.multiplyScalar(len));
  T.setPosition(at);
  b.add(leafGeo(style, Math.round(droop * 20) / 20, Math.round(fold * 20) / 20), MAT.leaf(c.velvet ? 'velvet' : 'gloss'), T);
}

// ================================================================ Misc-Atlas: Topfmuster, Kakteenhaut, Substrate, Etiketten
const MISC_W = 2048, MISC_H = 1024;
let MISC = null;
function miscAtlas() {
  if (MISC) return MISC;
  const c = document.createElement('canvas');
  c.width = MISC_W; c.height = MISC_H;
  const g = c.getContext('2d'), cells = {}, occ = new Uint8Array(16 * 8);
  const alloc = (cw, ch) => {
    for (let y = 0; y <= 8 - ch; y++) for (let x = 0; x <= 16 - cw; x++) {
      let ok = true;
      for (let j = 0; j < ch && ok; j++) for (let i = 0; i < cw && ok; i++) if (occ[(y + j) * 16 + x + i]) ok = false;
      if (!ok) continue;
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) occ[(y + j) * 16 + x + i] = 1;
      return [x * 128, y * 128];
    }
    throw new Error('Misc-Atlas ist voll');
  };
  for (const [k, [cw, ch, draw]] of Object.entries(MISC_CELLS).sort((a, b) => b[1][0] * b[1][1] - a[1][0] * a[1][1])) {
    const [x, y] = alloc(cw, ch), w = cw * 128, h = ch * 128;
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip();
    draw(g, w, h, mulberry(x * 7 + y * 13 + 5));
    g.restore();
    cells[k] = { u0: (x + 1) / MISC_W, u1: (x + w - 1) / MISC_W, v0: 1 - (y + h - 1) / MISC_H, v1: 1 - (y + 1) / MISC_H };
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  MISC = { canvas: c, tex, cells };
  return MISC;
}
export const miscAtlasCanvas = () => miscAtlas().canvas;
const noise = (g, w, h, r, n, a, col = '0,0,0') => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${col},${a * r()})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };
const serif = (px, st = '') => `${st} ${px}px "Cormorant Garamond", Georgia, "Times New Roman", serif`;
// Etikett eines Sacks / einer Flasche
function label(g, w, h, r, { bg, fg, accent, title, sub, line3, icon }) {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); noise(g, w, h, r, w * h / 30, 0.08);
  g.strokeStyle = accent; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16); g.lineWidth = 1; g.strokeRect(13, 13, w - 26, h - 26);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let px = Math.round(h * 0.17); g.font = serif(px, 'bold'); while (g.measureText(title).width > w - 34 && px > 10) { px -= 2; g.font = serif(px, 'bold'); }
  g.fillText(title, w / 2, h * 0.3);
  g.font = serif(Math.round(h * 0.085), 'italic'); g.fillText(sub, w / 2, h * 0.47);
  if (icon) icon(g, w / 2, h * 0.7, h * 0.14);
  if (line3) { g.font = serif(Math.round(h * 0.07)); g.fillText(line3, w / 2, h * 0.9); }
}
const leafIcon = (col) => (g, x, y, s) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y + s); g.quadraticCurveTo(x + s, y, x, y - s); g.quadraticCurveTo(x - s, y, x, y + s); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + s); g.lineTo(x, y - s * 0.7); g.stroke(); };
const granules = (bg, cols, size, n) => (g, w, h, r) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const s = size * (0.5 + r()); g.beginPath(); g.ellipse(r() * w, r() * h, s, s * (0.6 + r() * 0.4), r() * 3, 0, 6.3); g.fill(); } };
const MISC_CELLS = {
  terrakotta: [1, 1, (g, w, h, r) => { g.fillStyle = '#b8643f'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 900, 0.18); noise(g, w, h, r, 300, 0.12, '255,220,190'); }],
  kalk: [1, 1, (g, w, h, r) => { g.fillStyle = '#c99a7a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(245,240,230,${0.4 + r() * 0.5})`; g.fillRect(0, r() * h, w, 3 + r() * 10); } noise(g, w, h, r, 600, 0.15); }],
  punkte: [1, 1, (g, w, h, r) => { g.fillStyle = '#efc4c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8643f'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc((x + (y % 2) * 0.5) * 16 + 4, y * 16 + 8, 2.6, 0, 6.3); g.fill(); } }],
  terrazzo: [1, 1, (g, w, h, r) => { g.fillStyle = '#ece6da'; g.fillRect(0, 0, w, h); const cols = ['#c8605a', '#3a5a4a', '#d8a84a', '#8a8a8a', '#e8b0b0']; for (let i = 0; i < 70; i++) { g.fillStyle = cols[i % 5]; g.beginPath(); const x = r() * w, y = r() * h, s = 2 + r() * 5; g.moveTo(x, y); g.lineTo(x + s, y + r() * s); g.lineTo(x + r() * s, y + s); g.fill(); } }],
  gesicht: [2, 1, (g, w, h) => { g.fillStyle = '#f3ece0'; g.fillRect(0, 0, w, h); const cx = w / 2, cy = h * 0.5; g.strokeStyle = '#2a2420'; g.lineWidth = 2.5; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 18, cy - 8, 7, 0.2, Math.PI - 0.2); g.stroke(); for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(cx + s * (12 + k * 5), cy - 3); g.lineTo(cx + s * (11 + k * 6), cy + 1); g.stroke(); } }
    g.beginPath(); g.moveTo(cx, cy - 4); g.quadraticCurveTo(cx + 5, cy + 12, cx - 2, cy + 14); g.stroke();
    g.fillStyle = '#c8505a'; g.beginPath(); g.ellipse(cx, cy + 24, 7, 4, 0, 0, 6.3); g.fill(); g.fillStyle = 'rgba(230,140,150,0.45)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 28, cy + 12, 7, 0, 6.3); g.fill(); } }],
  delft: [1, 1, (g, w, h, r) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a4a9a'; g.fillStyle = '#2a4a9a'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { const x = (k % 2) * 64 + 32, y = Math.floor(k / 2) * 64 + 32; for (let i = 0; i < 6; i++) { const a = i * 1.047; g.beginPath(); g.ellipse(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 7, 3.5, a, 0, 6.3); g.fill(); } g.beginPath(); g.arc(x, y, 18, 0, 6.3); g.stroke(); } }],
  streifen: [1, 1, (g, w, h) => { g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#26221e'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 6, h); }],
  karo: [1, 1, (g, w, h) => { g.fillStyle = '#f4e4e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#d88a96'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) g.fillRect(x * 16, y * 16, 16, 16); }],
  blumen: [1, 1, (g, w, h, r) => { g.fillStyle = '#f2ead8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = (i % 3) * 43 + 20, y = Math.floor(i / 3) * 43 + 20; g.fillStyle = ['#c8505a', '#e8a0b0', '#d8a84a'][i % 3]; for (let k = 0; k < 5; k++) { const a = k * 1.256; g.beginPath(); g.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 5, 0, 6.3); g.fill(); } g.fillStyle = '#5a7a4a'; g.beginPath(); g.ellipse(x + 10, y + 12, 6, 2.5, 0.6, 0, 6.3); g.fill(); } }],
  korb: [1, 1, (g, w, h, r) => { g.fillStyle = '#9a7848'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 5) for (let x = 0; x < w; x += 4) { g.fillStyle = (x / 4 + y / 5) % 2 ? '#d4b47a' : '#b8945e'; g.beginPath(); g.ellipse(x + 2 + ((y / 5) % 2) * 2, y + 2.5, 2.2, 2.2, 0, 0, 6.3); g.fill(); } }],
  beton: [1, 1, (g, w, h, r) => { g.fillStyle = '#9a9894'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 1600, 0.2); noise(g, w, h, r, 500, 0.2, '255,255,255'); for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(60,60,60,0.5)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 1.5, 0, 6.3); g.fill(); } }],
  emaille: [1, 1, (g, w, h) => { g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a3a5a'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); }],
  kaktus: [1, 1, (g, w, h, r) => { g.fillStyle = '#4f7a4a'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(30,50,30,0.35)'; g.fillRect(x + 7, 0, 3, h); for (let y = 6; y < h; y += 14) { g.fillStyle = '#f2ecd8'; g.beginPath(); g.arc(x + 3, y, 2, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(250,245,230,0.8)'; g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + 3, y); g.lineTo(x + 3 + Math.cos(k * 1.6) * 5, y + Math.sin(k * 1.6) * 5); g.stroke(); } } } }],
  cereus: [1, 1, (g, w, h) => { g.fillStyle = '#6a8a8a'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(40,60,60,0.35)'; g.fillRect(x + 7, 0, 3, h); for (let y = 8; y < h; y += 20) { g.fillStyle = '#d8d0b8'; g.beginPath(); g.arc(x + 3, y, 2, 0, 6.3); g.fill(); } } }],
  mammi: [1, 1, (g, w, h, r) => { g.fillStyle = '#4a6a3a'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const cx = (x + (y % 2) * 0.5) * 16, cy = y * 16 + 8; g.fillStyle = '#5a7a46'; g.beginPath(); g.arc(cx, cy, 6, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(250,248,240,0.9)'; g.lineWidth = 0.8; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(k * 0.8) * 7, cy + Math.sin(k * 0.8) * 7); g.stroke(); } } }],
  opuntia: [1, 1, (g, w, h, r) => { g.fillStyle = '#6a9a4a'; g.fillRect(0, 0, w, h); for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { g.fillStyle = '#f2e8b0'; g.beginPath(); g.arc((x + (y % 2) * 0.5) * 14 + 3, y * 14 + 6, 2.4, 0, 6.3); g.fill(); } }],
  moos: [1, 1, (g, w, h, r) => { g.fillStyle = '#6a4a2e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.strokeStyle = r() < 0.6 ? 'rgba(140,100,60,0.8)' : 'rgba(80,110,50,0.7)'; g.lineWidth = 1; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y + (r() - 0.5) * 8); g.stroke(); } }],
  // Substrate (Körnung)
  erde: [1, 1, granules('#3a2a1e', ['#2a1e14', '#4a3626', '#56402c', '#1e1610'], 2.2, 900)],
  rinde: [1, 1, granules('#5a3a26', ['#8a5a36', '#6a4228', '#a06a40', '#4a2e1c'], 5, 260)],
  perlite: [1, 1, granules('#e8e6e0', ['#ffffff', '#d8d6d0', '#f2f0ea', '#c8c6c0'], 3, 500)],
  pon: [1, 1, granules('#7a5a40', ['#9a7254', '#6a4a32', '#b08a66', '#5a3e2a', '#8a8278'], 3.2, 520)],
  mineral: [1, 1, granules('#8a8680', ['#a8a49c', '#6a6660', '#b0886a', '#5a4a44', '#d8d4cc'], 3.2, 520)],
  humus: [1, 1, granules('#2a2018', ['#1a140e', '#3a2c20', '#4a3a2a'], 1.6, 1000)],
  kokos: [1, 1, (g, w, h, r) => { g.fillStyle = '#7a5434'; g.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { g.strokeStyle = ['#9a6a40', '#5a3a22', '#b0804e'][i % 3]; g.lineWidth = 1; g.beginPath(); const x = r() * w, y = r() * h, a = r() * 6; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); g.stroke(); } }],
  sphagnum: [1, 1, (g, w, h, r) => { g.fillStyle = '#a8b080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = ['#c8c898', '#8a9a60', '#d8d0a0', '#9aa070'][i % 4]; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 3, 0, 6.3); g.fill(); } }],
  blaehton: [1, 1, granules('#8a4a2e', ['#a85a36', '#7a3e24', '#c06a40'], 6, 160)],
  holz: [1, 1, (g, w, h, r) => { g.fillStyle = '#8a6440'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(60,40,20,${r() * 0.3})`; g.fillRect(0, y, w, 1 + r() * 2); } }],
};
// Sack-Etiketten (2×2) und Flaschen-Etiketten (2×1)
const SACKS = {
  'l-erde': ['Blumenerde', 'für Zimmerpflanzen', 'torffrei · 10 l', '#efe2c4', '#3a2a1e', '#6a8a4a'],
  'l-kakteen': ['Kakteenerde', 'mineralisch & durchlässig', '5 l', '#f2e6cc', '#8a4a2a', '#c8864a'],
  'l-orchidee': ['Orchideensubstrat', 'grobe Pinienrinde', '5 l', '#f4e8ee', '#6a2a4a', '#c87aa0'],
  'l-pon': ['PON', 'mineralisches Granulat', 'mit Depotdünger · 6 l', '#e8eef0', '#2a3a4a', '#5a7a9a'],
  'l-mineral': ['Mineralisches Substrat', 'Bims · Lava · Zeolith', '5 l', '#e6e4dc', '#3a3a38', '#8a8680'],
  'l-rinde': ['Pinienrinde', 'fein · 8–15 mm', '5 l', '#f0e2cc', '#5a3a1e', '#a06a40'],
  'l-perlite': ['Perlite', 'lockert jede Erde auf', '10 l', '#f6f4ee', '#4a4a48', '#a8a8a0'],
  'l-humus': ['Wurmhumus', 'natürlicher Nährstoff-Booster', '3 l', '#e8dcc8', '#2a1e14', '#7a5a3a'],
  'l-aroid': ['Aroid-Mix', 'für Monstera, Alocasia & Co.', 'Rinde · Perlite · Kokos · 8 l', '#e2ecd8', '#1e3a26', '#4a7a4a'],
  'l-kokos': ['Kokoserde', 'gepresster Quellziegel', 'ergibt 9 l', '#f0e4d0', '#5a3a22', '#9a6a40'],
  'l-sphagnum': ['Sphagnum-Moos', 'getrocknet · speichert Wasser', '150 g', '#eef0dc', '#3a4a2a', '#8a9a60'],
  'l-blaehton': ['Blähton', 'Drainage & Hydrokultur', '8–16 mm · 5 l', '#f2e0d4', '#7a3a22', '#c06a40'],
};
for (const [k, [title, sub, line3, bg, fg, accent]] of Object.entries(SACKS)) MISC_CELLS[k] = [2, 2, (g, w, h, r) => label(g, w, h, r, { bg, fg, accent, title, sub, line3, icon: leafIcon(accent) })];
const BOTTLES = {
  'f-gruen': ['Grünpflanzendünger', 'flüssig · NPK 7-3-6', '#e8f0e0', '#1e3a26', '#4a7a4a'],
  'f-kakteen': ['Kakteendünger', 'kaliumbetont · 250 ml', '#f4e8d4', '#7a3a1e', '#c8864a'],
  'f-orchidee': ['Orchideendünger', 'mild · 250 ml', '#f6e8f0', '#6a2a4a', '#c87aa0'],
  'f-aroid': ['Aroid-Dünger', 'für Blattschmuck · 500 ml', '#e0ece4', '#123a26', '#3a7a5a'],
  'f-staebchen': ['Düngestäbchen', 'wirken 3 Monate · 30 Stück', '#fbf2dc', '#5a4a1e', '#c8a84a'],
  'f-guano': ['Guano-Dünger', 'organisch · 1 kg', '#efe6d6', '#3a2e22', '#8a6a4a'],
  'f-humus': ['Wurmtee', 'flüssiger Wurmhumus · 1 l', '#ece2d2', '#2a1e14', '#7a5a3a'],
};
for (const [k, [title, sub, bg, fg, accent]] of Object.entries(BOTTLES)) MISC_CELLS[k] = [2, 1, (g, w, h, r) => label(g, w, h, r, { bg, fg, accent, title, sub, icon: null })];

// Geometrie mit UVs in einer Misc-Zelle
function miscGeo(key, cell, make) {
  return geo(`misc|${key}|${cell}`, () => {
    const g = make(), c = miscAtlas().cells[cell], uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, c.u0 + (uv.getX(i) % 1.0001) * (c.u1 - c.u0), c.v0 + Math.min(1, Math.max(0, uv.getY(i))) * (c.v1 - c.v0));
    return g;
  });
}

// ================================================================ Töpfe
// Profile für r = 1 (Außenradius oben) und h = 1; soil = Höhe der Erdoberfläche, rin = Innenradius dort
const POT_SHAPES = {
  klassik: { prof: [[0, 0], [0.76, 0], [0.86, 0.76], [0.9, 0.78], [1, 0.8], [1, 1], [0.9, 1], [0.88, 0.88], [0, 0.88]], soil: 0.88, rin: 0.88 },
  zylinder: { prof: [[0, 0], [0.95, 0], [1, 0.03], [1, 1], [0.92, 1], [0.92, 0.9], [0, 0.9]], soil: 0.9, rin: 0.92 },
  bauch: { prof: [[0, 0], [0.62, 0], [0.92, 0.28], [1, 0.55], [0.92, 0.84], [0.84, 0.95], [0.88, 1], [0.8, 1], [0.78, 0.92], [0, 0.92]], soil: 0.92, rin: 0.78 },
  konisch: { prof: [[0, 0], [0.64, 0], [1, 0.97], [1, 1], [0.93, 1], [0.9, 0.9], [0, 0.9]], soil: 0.9, rin: 0.9 },
  schale: { prof: [[0, 0], [0.55, 0], [0.88, 0.45], [1, 0.95], [1, 1], [0.92, 1], [0.88, 0.8], [0, 0.8]], soil: 0.8, rin: 0.88 },
  kugel: { prof: [[0, 0], [0.5, 0], [0.86, 0.2], [1, 0.5], [0.92, 0.8], [0.72, 0.95], [0.75, 1], [0.66, 1], [0.64, 0.94], [0, 0.94]], soil: 0.94, rin: 0.64 },
  gerillt: { prof: [[0, 0], [0.8, 0], [0.84, 0.03], [1, 0.97], [1, 1], [0.92, 1], [0.9, 0.9], [0, 0.9]], soil: 0.9, rin: 0.9, ribs: 22 },
  korb: { prof: [[0, 0], [0.9, 0], [0.95, 0.04], [1, 0.94], [1.04, 1], [0.94, 1], [0.93, 0.9], [0, 0.9]], soil: 0.9, rin: 0.93 },
  fuss: { prof: [[0, 0], [0.82, 0], [0.92, 0.06], [1, 0.9], [1, 1], [0.92, 1], [0.9, 0.9], [0, 0.9]], soil: 0.9, rin: 0.9, feet: true },
};
function potGeo(shape, cell) {
  const S = POT_SHAPES[shape];
  const make = () => {
    const g = new THREE.LatheGeometry(S.prof.map(([r, y]) => new THREE.Vector2(r, y)), S.ribs ? 44 : 22);
    if (S.ribs) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z); if (rr < 0.95 * (p.getY(i) * 0.2 + 0.8) || p.getY(i) > 0.985) continue; const a = Math.atan2(z, x), k = 1 + 0.035 * Math.cos(a * S.ribs); p.setXYZ(i, x * k, p.getY(i), z * k); }
      g.computeVertexNormals();
    }
    return g;
  };
  return cell ? miscGeo('pot' + shape, cell, make) : geo('pot' + shape, make);
}
// Topf-Varianten der Pflanzen (Variante = Topfform + Oberfläche). look: 'gl' glasiert, 'mt' matt, 'me' Metall, sonst Misc-Zelle
const POT = {};
const POTV = (id, name, hex, shape, look) => { POT[id] = { id, name, hex, shape, look }; };
POTV('terrakotta', 'Terrakotta klassisch', 0xb8643f, 'klassik', 'terrakotta');
POTV('creme-glasiert', 'Creme glasiert', 0xf0e8d6, 'bauch', 'gl');
POTV('salbei-rillen', 'Salbei mit Rillen', 0xa9b89e, 'gerillt', 'gl');
POTV('rosa-punkte', 'Rosa mit Pünktchen', 0xefc4c4, 'zylinder', 'punkte');
POTV('schwarz-matt', 'Schwarz matt', 0x2b2a28, 'konisch', 'mt');
POTV('terrazzo', 'Terrazzo', 0xece6da, 'zylinder', 'terrazzo');
POTV('gesicht', 'Gesichtstopf „Mademoiselle“', 0xf3ece0, 'kugel', 'gesicht');
POTV('flaschengruen', 'Flaschengrün glasiert', 0x2f5a46, 'bauch', 'gl');
POTV('senf-fuesschen', 'Senfgelb auf Füßchen', 0xd2a24a, 'fuss', 'gl');
POTV('delfter-blau', 'Delfter Blau', 0xdfe6f0, 'bauch', 'delft');
POTV('messing', 'Messing-Übertopf', 0xc9a14a, 'zylinder', 'me');
POTV('kupfer', 'Kupfer-Übertopf', 0xb87333, 'bauch', 'me');
POTV('streifen', 'Schwarz-Weiß gestreift', 0xf2f0ea, 'zylinder', 'streifen');
POTV('karo', 'Rosé kariert', 0xf4e4e2, 'zylinder', 'karo');
POTV('blumen', 'Bemalt mit Blumen', 0xf2ead8, 'bauch', 'blumen');
POTV('korb', 'Seegraskorb', 0xc8a874, 'korb', 'korb');
POTV('beton', 'Beton', 0x9a9894, 'konisch', 'beton');
POTV('bordeaux', 'Bordeaux mit Rillen', 0x6e2232, 'gerillt', 'gl');
POTV('lavendel', 'Lavendel glasiert', 0xc7b8dc, 'kugel', 'gl');
POTV('nachtblau', 'Nachtblau glasiert', 0x283a5a, 'konisch', 'gl');
POTV('gekalkt', 'Terrakotta gekalkt', 0xd8c4b0, 'klassik', 'kalk');
POTV('weiss-matt', 'Weiß matt', 0xf3f1ec, 'zylinder', 'mt');
POTV('klar', 'Klarsichttopf im Glas-Übertopf', 0xdfeef0, 'zylinder', 'glas');
// Hängetöpfe (Ampel)
POTV('ampel-creme', 'Makramee-Ampel creme', 0xece4d2, 'bauch', 'gl');
POTV('ampel-terrakotta', 'Makramee-Ampel mit Terrakotta', 0xb8643f, 'klassik', 'terrakotta');
POTV('ampel-rosa', 'Makramee-Ampel rosé', 0xe8b4b8, 'kugel', 'gl');
POTV('ampel-salbei', 'Makramee-Ampel salbei', 0xa9b89e, 'gerillt', 'gl');
POTV('haenge-weiss', 'Keramik-Hängetopf mit Lederband', 0xf5f3ee, 'kugel', 'mt');
POTV('haenge-messing', 'Messing-Hängeschale', 0xc9a14a, 'schale', 'me');
// Halter für Luftpflanzen
POTV('muschel', 'auf Perlmuttmuschel', 0xf2e6e0, 'muschel', 'x');
POTV('glaskugel', 'in der Glaskugel', 0xdfeef0, 'glaskugel', 'x');
POTV('treibholz', 'auf Treibholz', 0x9a8470, 'treibholz', 'x');
POTV('messingring', 'im Messingring', 0xc9a14a, 'messingring', 'x');
const potsOf = (...ids) => ids.map((id) => POT[id]);
const POTS_S = potsOf('terrakotta', 'creme-glasiert', 'salbei-rillen', 'rosa-punkte', 'terrazzo', 'schwarz-matt', 'gesicht', 'delfter-blau', 'senf-fuesschen', 'flaschengruen', 'lavendel', 'streifen', 'karo', 'blumen', 'gekalkt');
const POTS_M = potsOf('terrakotta', 'creme-glasiert', 'salbei-rillen', 'schwarz-matt', 'terrazzo', 'flaschengruen', 'bordeaux', 'messing', 'kupfer', 'delfter-blau', 'nachtblau', 'blumen', 'gekalkt', 'weiss-matt');
const POTS_L = potsOf('terrakotta', 'korb', 'beton', 'creme-glasiert', 'schwarz-matt', 'salbei-rillen', 'flaschengruen', 'messing', 'nachtblau', 'gekalkt', 'weiss-matt');
const POTS_H = potsOf('ampel-creme', 'ampel-terrakotta', 'ampel-rosa', 'ampel-salbei', 'haenge-weiss', 'haenge-messing');
const POTS_O = potsOf('klar', 'creme-glasiert', 'rosa-punkte', 'lavendel', 'delfter-blau', 'weiss-matt');
const POTS_T = potsOf('muschel', 'glaskugel', 'treibholz', 'messingring');
const POTS_C = potsOf('terrakotta', 'gekalkt', 'terrazzo', 'rosa-punkte', 'schwarz-matt', 'creme-glasiert', 'gesicht', 'streifen');

// Topf zeichnen; liefert Höhe der Erdoberfläche
function lookMat(look) { return look === 'gl' ? MAT.gloss() : look === 'mt' ? MAT.vcol() : look === 'me' ? MAT.metal() : look === 'glas' ? MAT.glass() : MAT.misc(); }
function potPrim(b, shape, look, hex, r, h, { soil = true } = {}) {
  const S = POT_SHAPES[shape] || POT_SHAPES.klassik;
  let y0 = 0;
  if (S.feet) { for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; put(b, sphU(8, 6), lookMat(look), Math.cos(a) * r * 0.6, h * 0.05, Math.sin(a) * r * 0.6, r * 0.13, h * 0.08, r * 0.13, hex); } y0 = h * 0.1; }
  const atlas = !['gl', 'mt', 'me', 'glas'].includes(look);
  if (look === 'glas') {   // Kunststoff-Kulturtopf im Glas-Übertopf
    put(b, potGeo('konisch'), MAT.vcol(), 0, 0.01, 0, r * 0.86, h * 0.95, r * 0.86, 0xd8dcd6);
    put(b, potGeo('zylinder'), MAT.glass(), 0, 0, 0, r, h, r);
  } else put(b, potGeo(shape, atlas ? look : null), lookMat(look), 0, y0, 0, r, h, r, hex, look === 'gesicht' ? Math.PI : 0);
  if (shape === 'korb') put(b, miscGeo('korbrand', 'korb', () => new THREE.TorusGeometry(1, 0.05, 6, 24).rotateX(Math.PI / 2)), MAT.misc(), 0, y0 + h, 0, r * 1.02, r, r * 1.02);
  const sy = y0 + h * S.soil;
  if (soil) put(b, discU(18), MAT.vcol(), 0, sy + h * 0.012, 0, r * S.rin * 0.98, 1, r * S.rin * 0.98, 0x3b2a1e);
  return sy;
}
function pot(b, v, r, h) {
  const P = POT[v.id] || POT.terrakotta;
  return potPrim(b, P.shape, P.look, P.hex, r, h);
}

// ================================================================ Wuchsformen
// Alle Funktionen: (b = Bake, s = Art, top = Höhe der Erdoberfläche, r = Zufall, x) – Ursprung = Topfmitte
function rosette(b, s, top, r) {
  const n = s.n ?? 6, stemH = s.stemH ?? 0, pr = s.pr ?? 0.006, pc = s.pc ?? 0x5a7a3a;
  if (stemH) rod(b, new V3(0, top - 0.01, 0), new V3(0, top + stemH, 0), s.sr ?? pr * 1.6, (s.sr ?? pr * 1.6) * 0.7, s.sc ?? pc);
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0;
    const az = (s.az0 ?? 0) + i * GA + (r() - 0.5) * 0.5;
    const y0 = top + (stemH ? stemH * (0.15 + 0.85 * r()) : 0.005);
    const r0 = (s.r0 ?? 0.015) * (1 - t * 0.4);
    const base = new V3(Math.cos(az) * r0, y0, Math.sin(az) * r0);
    const young = 1 - (s.young ?? 0.25) * t;
    const pe = rad(lerp(s.pe?.[0] ?? 60, s.pe?.[1] ?? 80, r()));
    const pl = lerp(s.pl?.[0] ?? 0.1, s.pl?.[1] ?? 0.2, r()) * young;
    const tip = base.clone().add(dir(az, pe).multiplyScalar(pl));
    if (pl > 0.01) rod(b, base, tip, pr, pr * 0.6, pc);
    const le = rad(lerp(s.le?.[0] ?? -10, s.le?.[1] ?? 30, r()));
    const ll = lerp(s.ll?.[0] ?? 0.12, s.ll?.[1] ?? 0.18, r()) * (1 - (s.young ?? 0.25) * t * 0.6);
    leaf(b, s.L, tip, az + (r() - 0.5) * 0.3, le, ll, { droop: s.droop ?? 0.15, fold: s.fold ?? 0.08, roll: (r() - 0.5) * 0.3 });
    if (s.spathe && i % (s.spatheEvery ?? 2) === 1) {   // Blütenstand: Hochblatt + Kolben
      const sb = tip.clone().add(new V3(0, 0.02, 0)), saz = az + 2.2;
      leaf(b, s.spathe, sb, saz, rad(35), ll * (s.spatheK ?? 0.55), { droop: 0.05, fold: 0.15 });
      rod(b, sb, sb.clone().add(dir(saz + Math.PI, rad(70)).multiplyScalar(ll * 0.35)), 0.006, 0.004, s.spadix ?? 0xf2d24a, 6);
    }
  }
}
function climber(b, s, top, r) {
  const ph = s.pole ?? 0.5, pr = s.poleR ?? 0.022;
  T.compose(PV.set(0, top - 0.05, 0), Q.identity(), SV.set(pr, ph + 0.05, pr)); b.add(miscGeo('pole', 'moos', () => new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0)), MAT.misc(), T);
  const n = s.n ?? 8;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, y = top + 0.04 + t * ph * 0.95, az = i * 2.4 + r() * 0.5;
    const base = new V3(Math.cos(az) * pr, y, Math.sin(az) * pr);
    const tip = base.clone().add(dir(az, rad(lerp(s.pe?.[0] ?? 10, s.pe?.[1] ?? 40, r()))).multiplyScalar(lerp(s.pl?.[0] ?? 0.03, s.pl?.[1] ?? 0.08, r())));
    rod(b, base, tip, s.pr ?? 0.004, (s.pr ?? 0.004) * 0.7, s.pc ?? 0x4a6a32);
    const ll = lerp(s.ll?.[0] ?? 0.1, s.ll?.[1] ?? 0.16, r()) * (s.grow ? 0.65 + 0.35 * t : 1);
    leaf(b, s.L, tip, az + (r() - 0.5) * 0.4, rad(lerp(s.le?.[0] ?? -40, s.le?.[1] ?? 10, r())), ll, { droop: s.droop ?? 0.12, fold: s.fold ?? 0.06 });
  }
}
function trailing(b, s, top, r, rimR, hang = 0) {
  const vines = s.vines ?? 6, sp = s.sp ?? 0.05;
  for (let v = 0; v < vines; v++) {
    const az = (v / vines) * Math.PI * 2 + r() * 0.6;
    const L0 = lerp(s.vl?.[0] ?? 0.2, s.vl?.[1] ?? 0.45, r()) + hang * (0.6 + r() * 0.5);
    const pts = [new V3(Math.cos(az) * rimR * 0.5, top + 0.01, Math.sin(az) * rimR * 0.5), new V3(Math.cos(az) * rimR * 1.08, top + 0.03, Math.sin(az) * rimR * 1.08)];
    let x = pts[1].x, z = pts[1].z, y = pts[1].y;
    const sway = r() * 6;
    for (let d = 0; d < L0; d += 0.06) { y -= 0.06; x += Math.cos(az) * 0.006 + Math.sin(d * 8 + sway) * 0.004; z += Math.sin(az) * 0.006 + Math.cos(d * 7 + sway) * 0.004; pts.push(new V3(x, y, z)); }
    vine(b, pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1), s.vr ?? 0.0025, (s.vr ?? 0.0025) * 0.7, s.pc ?? 0x5a7a3a, 3);
    // Blätter entlang der Ranke
    let k = 0;
    for (let i = 1; i < pts.length; i++) {
      const steps = Math.max(1, Math.round(pts[i - 1].distanceTo(pts[i]) / sp));
      for (let j = 0; j < steps; j++, k++) {
        const p = pts[i - 1].clone().lerp(pts[i], j / steps);
        const ll = lerp(s.ll?.[0] ?? 0.04, s.ll?.[1] ?? 0.07, r()) * (1 - 0.35 * (i / pts.length));
        if (s.pearls) { put(b, sphU(5, 4), MAT.vcol(), p.x + (r() - 0.5) * 0.01, p.y, p.z + (r() - 0.5) * 0.01, ll * 0.25, ll * 0.25, ll * 0.25, s.pearlCol ?? 0x6a9a4a); continue; }
        leaf(b, s.L, p, az + (k % 2 ? 1.1 : -1.1) + (r() - 0.5) * 0.6, rad(-30 + r() * 60), ll, { droop: s.droop ?? 0.08, fold: s.fold ?? 0.1 });
      }
    }
  }
  // Schopf auf dem Topf
  for (let i = 0; i < (s.crown ?? 6); i++) {
    const az = i * GA, p = new V3(Math.cos(az) * rimR * 0.3, top + 0.01, Math.sin(az) * rimR * 0.3);
    const tip = p.clone().add(dir(az, rad(55)).multiplyScalar(0.04 + r() * 0.04));
    rod(b, p, tip, 0.003, 0.002, s.pc ?? 0x5a7a3a, 3);
    if (s.pearls) put(b, sphU(6, 5), MAT.vcol(), tip.x, tip.y, tip.z, 0.012, 0.012, 0.012, s.pearlCol ?? 0x6a9a4a);
    else leaf(b, s.L, tip, az, rad(10 + r() * 40), lerp(s.ll?.[0] ?? 0.04, s.ll?.[1] ?? 0.07, r()), { droop: 0.1, fold: 0.1 });
  }
}
function tree(b, s, top, r) {
  const trunks = s.trunks ?? 1;
  for (let k = 0; k < trunks; k++) {
    const az0 = k * 2.1 + r(), lean = (s.lean ?? 0.06) * (trunks > 1 ? 1.6 : 1);
    const th = lerp(s.th?.[0] ?? 0.8, s.th?.[1] ?? 1.1, r());
    const base = new V3(Math.cos(az0) * 0.02 * k, top, Math.sin(az0) * 0.02 * k);
    const tip = base.clone().add(new V3(Math.cos(az0) * lean * th, th, Math.sin(az0) * lean * th));
    rod(b, base, tip, s.tr ?? 0.018, (s.tr ?? 0.018) * 0.6, s.tc ?? 0x6a5a3c, 6);
    const n = s.n ?? 20;
    for (let i = 0; i < n; i++) {
      const t = lerp(s.from ?? 0.45, 1, i / Math.max(1, n - 1));
      const p = base.clone().lerp(tip, t), az = i * GA + r() * 0.4 + k;
      const pt = p.clone().add(dir(az, rad(s.pe ?? 40)).multiplyScalar(s.pl ?? 0.04));
      rod(b, p, pt, 0.004, 0.003, s.pc ?? 0x5a6a3a, 3);
      leaf(b, s.L, pt, az + (r() - 0.5) * 0.4, rad(lerp(s.le?.[0] ?? 0, s.le?.[1] ?? 45, r())), lerp(s.ll?.[0] ?? 0.2, s.ll?.[1] ?? 0.3, r()) * (1 - 0.25 * t), { droop: s.droop ?? 0.12, fold: s.fold ?? 0.1 });
    }
    if (s.tuft) rosette(b, { ...s.tuft, L: s.tuft.L ?? s.L }, tip.y, r, tip);
  }
}
// Stämme/Rohre mit Blattschopf (Drachenbaum, Yucca, Elefantenfuß, Glückskastanie)
function canes(b, s, top, r) {
  const k = s.canes ?? 3;
  for (let i = 0; i < k; i++) {
    const az0 = (i / k) * Math.PI * 2 + r() * 0.8, off = (s.cr ?? 0.03) * (k > 1 ? 1 : 0);
    const h = lerp(s.ch?.[0] ?? 0.4, s.ch?.[1] ?? 0.8, k > 1 ? i / (k - 1) : r());
    const base = new V3(Math.cos(az0) * off, top, Math.sin(az0) * off);
    const tip = base.clone().add(new V3(Math.cos(az0) * (s.lean ?? 0.12) * h, h, Math.sin(az0) * (s.lean ?? 0.12) * h));
    if (s.bulb) put(b, sphU(10, 8), MAT.vcol(), 0, top + s.bulb * 0.6, 0, s.bulb, s.bulb * 0.8, s.bulb, s.tc ?? 0x7a6a50);
    rod(b, base, tip, s.tr ?? 0.015, (s.tr ?? 0.015) * (s.taper ?? 0.7), s.tc ?? 0x7a6a50, 6);
    const m = s.lpc ?? 0;
    for (let j = 0; j < m; j++) {      // Blätter entlang des Rohrs (Dieffenbachie, Begonie)
      const t = lerp(s.from ?? 0.35, 1, j / Math.max(1, m - 1)), p = base.clone().lerp(tip, t), az = j * GA + i;
      const pt = p.clone().add(dir(az, rad(s.pe ?? 30)).multiplyScalar(s.pl ?? 0.05));
      rod(b, p, pt, 0.004, 0.003, s.pc ?? 0x5a7a3a, 3);
      leaf(b, s.L, pt, az, rad(lerp(s.le?.[0] ?? -10, s.le?.[1] ?? 30, r())), lerp(s.ll?.[0] ?? 0.12, s.ll?.[1] ?? 0.2, r()), { droop: s.droop ?? 0.15, fold: s.fold ?? 0.1 });
    }
    if (s.tuftN) for (let j = 0; j < s.tuftN; j++) {   // Blattschopf am Ende
      const az = j * GA + i, el = rad(lerp(s.te?.[0] ?? 10, s.te?.[1] ?? 80, (j % 5) / 4));
      leaf(b, s.L, tip, az, el, lerp(s.ll?.[0] ?? 0.2, s.ll?.[1] ?? 0.35, r()), { droop: s.droop ?? 0.25, fold: s.fold ?? 0.1 });
    }
  }
}
// Sukkulenten-Rosette (Echeveria): spiralig, außen flach, innen steil
function succRosette(b, s, top, r, at = new V3()) {
  const n = s.n ?? 24;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), az = i * GA;
    const p = new V3(at.x + Math.cos(az) * 0.004, top + t * (s.rise ?? 0.02), at.z + Math.sin(az) * 0.004);
    leaf(b, s.L, p, az, rad(lerp(s.e0 ?? 8, s.e1 ?? 75, t)), lerp(s.ll?.[1] ?? 0.06, s.ll?.[0] ?? 0.025, t), { droop: s.droop ?? -0.12, fold: s.fold ?? 0.35 });
  }
}
// Kakteen: gerippte Säulen, Kugeln, Polster
function cactus(b, s, top, r) {
  const colGeo = (ribs, cell) => miscGeo('cact' + ribs, cell, () => {
    const g = new THREE.LatheGeometry([[0, 0], [1, 0], [1, 0.8], [0.88, 0.94], [0.5, 1], [0, 1.01]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - 0.13 * (0.5 - 0.5 * Math.cos(a * ribs)); p.setXYZ(i, x * k, p.getY(i), z * k); }
    g.computeVertexNormals(); return g;
  });
  for (const [x, z, h, rr, kind] of s.cols) {
    if (kind === 'ball') put(b, colGeo(16, 'mammi'), MAT.misc(), x, top - 0.005, z, rr, h, rr);
    else if (kind === 'pad') { const g = miscGeo('pad', 'opuntia', () => new THREE.SphereGeometry(1, 12, 8)); T.compose(PV.set(x, top + h, z), Q.setFromEuler(new THREE.Euler(0, rr * 7, (x - 0) * 4)), SV.set(h * 0.75, h, h * 0.16)); b.add(g, MAT.misc(), T); }
    else if (kind === 'red') put(b, sphU(10, 8), MAT.gloss(), x, top + h, z, rr, rr * 0.9, rr, 0xd8203a);
    else put(b, colGeo(s.ribs ?? 8, s.skin ?? 'kaktus'), MAT.misc(), x, top - 0.005, z, rr, h, rr);
  }
  if (s.flower) for (const [x, y, z] of s.flower) put(b, sphU(8, 6), MAT.gloss(), x, top + y, z, 0.012, 0.008, 0.012, 0xf06aa0);
}

// ================================================================ Arten (echte Pflanzen)
// care: Pflegeprofil (Licht, Gießen, Luftfeuchte, Substrat, Temperatur, Giftigkeit); einzelne Felder überschreibbar.
const CARE = {
  alocasia: {
    licht: 'Hell bis halbschattig, keine pralle Mittagssonne – ein Ost- oder Westfenster ist ideal.',
    giessen: 'Gleichmäßig leicht feucht halten, die obersten 2–3 cm antrocknen lassen. Staunässe unbedingt vermeiden (Knollenfäule). Im Winter sparsamer.',
    feuchte: 'Hoch: 60–80 %. Trockene Heizungsluft lockt Spinnmilben an – Blattunterseiten kontrollieren.',
    substrat: 'Sehr luftig: Aroid-Mix aus Pinienrinde, Perlite, Kokos und etwas Wurmhumus – oder rein mineralisch in PON.',
    temp: '18–28 °C, nicht unter 15 °C. Keine Zugluft.',
    gift: 'Giftig für Menschen und Haustiere (Calciumoxalat-Kristalle); der Saft reizt Haut und Schleimhäute.',
    extra: 'Bildet unterirdisch Knollen. Zieht sie im Winter ein, ruht sie meist nur – nicht wegwerfen, kühler und trockener halten.',
  },
  anthurium: {
    licht: 'Hell, aber ohne direkte Sonne – samtige Blätter verbrennen schnell.',
    giessen: 'Durchdringend gießen, wenn das Substrat etwa zur Hälfte abgetrocknet ist; nie nass stehen lassen. Weiches, kalkarmes Wasser.',
    feuchte: 'Hoch: 60–80 %. Samtblättrige Arten fühlen sich in einer Pflanzenvitrine oder neben einem Luftbefeuchter am wohlsten.',
    substrat: 'Grob und luftig: Orchideenrinde, Perlite, Sphagnum und etwas Holzkohle. Die Wurzeln brauchen viel Luft.',
    temp: '18–28 °C, nicht unter 16 °C.',
    gift: 'Giftig für Menschen und Haustiere (Calciumoxalat).',
  },
  flamingo: {
    licht: 'Hell ohne pralle Mittagssonne; je heller, desto mehr Blüten.',
    giessen: 'Leicht feucht halten, die Oberfläche zwischendurch antrocknen lassen. Zimmerwarmes, kalkarmes Wasser.',
    feuchte: '50–70 %, gelegentlich besprühen (nicht die Blüten).',
    substrat: 'Lockere, humose Erde mit Orchideenrinde und Perlite.',
    temp: '18–25 °C. Einige Wochen bei etwa 16 °C regen neue Blüten an.',
    gift: 'Giftig für Menschen und Haustiere (Calciumoxalat).',
  },
  monstera: {
    licht: 'Hell bis halbschattig, verträgt Morgen- oder Abendsonne. Mehr Licht = mehr Schlitze und Löcher.',
    giessen: 'Gießen, wenn die oberen 3–5 cm trocken sind. Lieber etwas zu trocken als zu nass.',
    feuchte: '50–60 % genügen, mehr nimmt sie gern.',
    substrat: 'Strukturstabil: Aroid-Mix oder Grünpflanzenerde mit Pinienrinde und Perlite. Ein Moosstab hilft beim Klettern.',
    temp: '18–27 °C, nicht unter 12 °C.',
    gift: 'Giftig für Menschen und Haustiere (Calciumoxalat).',
  },
  philo: {
    licht: 'Hell, keine direkte Mittagssonne.',
    giessen: 'Gießen, wenn die oberste Schicht trocken ist; keine Staunässe.',
    feuchte: '50–70 %; samtige Sorten mögen es feuchter.',
    substrat: 'Luftiger Aroid-Mix (Pinienrinde, Perlite, Kokos, Wurmhumus).',
    temp: '18–28 °C, nicht unter 15 °C.',
    gift: 'Giftig für Menschen und Haustiere (Calciumoxalat).',
  },
  ranke: {
    licht: 'Hell bis halbschattig; verträgt auch weniger Licht, wächst dann aber langsamer und weniger bunt.',
    giessen: 'Gießen, wenn die oberen 2–3 cm trocken sind. Hängende Blätter zeigen Durst an.',
    feuchte: 'Normale Zimmerluft genügt.',
    substrat: 'Grünpflanzenerde mit Perlite und etwas Pinienrinde.',
    temp: '17–27 °C.',
    gift: 'Giftig für Menschen und Haustiere (Calciumoxalat).',
  },
  calathea: {
    licht: 'Halbschattig bis hell, keine direkte Sonne – sonst bleichen die Blätter und rollen sich ein.',
    giessen: 'Stets leicht feucht halten, nie austrocknen lassen. Kalkarmes, zimmerwarmes Wasser (Regen- oder gefiltertes Wasser) – sonst braune Blattränder.',
    feuchte: 'Hoch: 60–70 %. Abends falten sich die Blätter nach oben – darum „Gebetspflanze“.',
    substrat: 'Humose, lockere Erde mit Perlite und Kokos; gute Drainage.',
    temp: '18–25 °C, nicht unter 16 °C.',
    gift: 'Ungiftig für Menschen und Haustiere.',
  },
  hoya: {
    licht: 'Sehr hell, gern etwas Morgen- oder Abendsonne – mehr Licht bedeutet mehr Blüten.',
    giessen: 'Zwischen den Wassergaben fast abtrocknen lassen; die dicken Blätter speichern Wasser.',
    feuchte: '40–60 %, kommt mit Zimmerluft gut zurecht.',
    substrat: 'Luftig: Orchideenrinde, Perlite und etwas Erde.',
    temp: '16–26 °C; im Winter etwas kühler fördert die Blüte.',
    gift: 'Gilt als ungiftig; der Milchsaft kann empfindliche Haut reizen.',
    extra: 'Verblühte Blütenstände nicht abschneiden – an ihnen erscheinen jedes Jahr neue, duftende Porzellanblüten.',
  },
  sukkulent: {
    licht: 'Volle Sonne bis sehr hell – gern direkt ans Südfenster.',
    giessen: 'Durchdringend gießen, dann vollständig austrocknen lassen („Soak and dry“). Im Winter fast trocken halten.',
    feuchte: 'Trockene Zimmerluft ist kein Problem.',
    substrat: 'Mineralisch: Kakteenerde mit Bims, Lava oder Quarzsand, gute Drainage.',
    temp: '15–30 °C, im Winter gern kühl bei 8–12 °C.',
    gift: 'Ungiftig.',
  },
  kaktus: {
    licht: 'Sonnig und hell, im Sommer gern auch auf dem Balkon (langsam an die Sonne gewöhnen).',
    giessen: 'Im Sommer gießen, wenn die Erde ganz trocken ist; von November bis März fast gar nicht.',
    feuchte: 'Trockene Luft ist ideal.',
    substrat: 'Kakteenerde oder mineralisches Substrat (Bims, Lava, Quarzsand).',
    temp: 'Sommer 20–30 °C, Winterruhe hell und kühl bei 5–12 °C – das fördert die Blüte.',
    gift: 'Ungiftig – aber Vorsicht vor den Stacheln.',
  },
  farn: {
    licht: 'Halbschatten, keine direkte Sonne.',
    giessen: 'Gleichmäßig feucht halten, nie austrocknen lassen.',
    feuchte: 'Hoch: 60 % und mehr – ideal fürs helle Badezimmer.',
    substrat: 'Humose, lockere Erde mit Kokos und Perlite.',
    temp: '18–24 °C.',
    gift: 'Ungiftig für Menschen und Haustiere.',
  },
  palme: {
    licht: 'Hell bis halbschattig, keine pralle Sonne.',
    giessen: 'Die oberste Erdschicht antrocknen lassen, dann durchdringend gießen; keine Staunässe.',
    feuchte: '50–60 %, ab und zu besprühen (beugt Spinnmilben vor).',
    substrat: 'Palmen- oder Grünpflanzenerde mit Sand bzw. Perlite.',
    temp: '18–25 °C, nicht unter 12 °C.',
    gift: 'Ungiftig für Menschen und Haustiere.',
  },
  ficus: {
    licht: 'Sehr hell, gern mit etwas Sonne. Mag keinen Standortwechsel – sonst wirft sie Blätter ab.',
    giessen: 'Gießen, wenn die oberen 3–5 cm trocken sind.',
    feuchte: '40–60 %; die großen Blätter ab und zu abstauben.',
    substrat: 'Grünpflanzenerde mit Perlite oder Pinienrinde.',
    temp: '16–26 °C, keine Zugluft.',
    gift: 'Der weiße Milchsaft reizt die Haut; leicht giftig für Haustiere.',
  },
  robust: {
    licht: 'Anspruchslos: von hell bis schattig, verträgt auch etwas Sonne.',
    giessen: 'Sehr sparsam – erst gießen, wenn die Erde völlig trocken ist (etwa alle 2–4 Wochen).',
    feuchte: 'Normale Zimmerluft genügt.',
    substrat: 'Durchlässige Erde mit hohem mineralischem Anteil (Bims, Lava, Sand).',
    temp: '15–28 °C.',
    gift: 'Leicht giftig für Haustiere.',
  },
  tillandsie: {
    licht: 'Sehr hell, aber ohne pralle Mittagssonne.',
    giessen: 'Kein Gießen: ein- bis zweimal pro Woche besprühen oder alle 1–2 Wochen 20 Minuten in kalkarmes Wasser tauchen, danach kopfüber abtrocknen lassen.',
    feuchte: '50–70 %.',
    substrat: 'Keins! Luftpflanzen nehmen Wasser und Nährstoffe über feine Saugschuppen auf den Blättern auf.',
    temp: '15–28 °C.',
    gift: 'Ungiftig.',
  },
  orchidee: {
    licht: 'Hell, ohne direkte Mittagssonne (Ost- oder Westfenster).',
    giessen: 'Einmal pro Woche 10–15 Minuten tauchen, gut abtropfen lassen. Silbrige Wurzeln = durstig, grüne = genug Wasser.',
    feuchte: '50–70 %.',
    substrat: 'Grobe Pinienrinde (Orchideensubstrat), niemals Blumenerde. Im durchsichtigen Topf betreiben die Wurzeln selbst Photosynthese.',
    temp: '18–27 °C; einige kühlere Nächte (um 16 °C) regen neue Blütenrispen an.',
    gift: 'Ungiftig.',
  },
  begonie: {
    licht: 'Hell, ohne direkte Sonne.',
    giessen: 'Leicht feucht halten, die oberste Schicht antrocknen lassen. Die Blätter nicht besprühen (Mehltau).',
    feuchte: '50–60 % – lieber eine Schale mit Wasser und Blähton darunterstellen.',
    substrat: 'Lockere, humose Erde mit Perlite.',
    temp: '18–24 °C.',
    gift: 'Giftig für Haustiere (Oxalate, vor allem im Wurzelstock).',
  },
  peperomia: {
    licht: 'Hell bis halbschattig, keine pralle Sonne.',
    giessen: 'Sparsam: Die fleischigen Blätter speichern Wasser. Erst gießen, wenn die Erde fast trocken ist.',
    feuchte: '40–60 %.',
    substrat: 'Luftige Erde mit Perlite und etwas Pinienrinde.',
    temp: '18–26 °C.',
    gift: 'Ungiftig für Menschen und Haustiere.',
  },
  tropisch: {
    licht: 'Sehr hell, gern mit einigen Stunden Sonne.',
    giessen: 'Im Sommer reichlich, die Oberfläche zwischendurch antrocknen lassen; im Winter weniger.',
    feuchte: '50–60 %; große Blätter regelmäßig abwischen.',
    substrat: 'Nährstoffreiche Kübelpflanzen- oder Grünpflanzenerde mit Perlite.',
    temp: '18–27 °C, nicht unter 12 °C.',
    gift: 'Leicht giftig für Haustiere (vor allem Samen und Blüten).',
  },
  einfach: {
    licht: 'Hell bis halbschattig.',
    giessen: 'Gießen, wenn die oberste Erdschicht trocken ist.',
    feuchte: 'Normale Zimmerluft genügt.',
    substrat: 'Grünpflanzenerde mit etwas Perlite.',
    temp: '16–26 °C.',
    gift: 'Ungiftig für Menschen und Haustiere.',
  },
};
const FAM = {
  Araceae: 'Aronstabgewächse (Araceae)', Marantaceae: 'Pfeilwurzgewächse (Marantaceae)', Urticaceae: 'Brennnesselgewächse (Urticaceae)',
  Apocynaceae: 'Hundsgiftgewächse (Apocynaceae)', Moraceae: 'Maulbeergewächse (Moraceae)', Strelitziaceae: 'Strelitziengewächse (Strelitziaceae)',
  Begoniaceae: 'Schiefblattgewächse (Begoniaceae)', Acanthaceae: 'Akanthusgewächse (Acanthaceae)', Piperaceae: 'Pfeffergewächse (Piperaceae)',
  Asparagaceae: 'Spargelgewächse (Asparagaceae)', Arecaceae: 'Palmengewächse (Arecaceae)', Nephrolepidaceae: 'Nephrolepidaceae (Schwertfarngewächse)',
  Aspleniaceae: 'Streifenfarngewächse (Aspleniaceae)', Polypodiaceae: 'Tüpfelfarngewächse (Polypodiaceae)', Pteridaceae: 'Saumfarngewächse (Pteridaceae)',
  Bromeliaceae: 'Bromeliengewächse (Bromeliaceae)', Orchidaceae: 'Orchideen (Orchidaceae)', Commelinaceae: 'Commelinagewächse (Commelinaceae)',
  Oxalidaceae: 'Sauerkleegewächse (Oxalidaceae)', Malvaceae: 'Malvengewächse (Malvaceae)', Asteraceae: 'Korbblütler (Asteraceae)',
  Crassulaceae: 'Dickblattgewächse (Crassulaceae)', Asphodelaceae: 'Grasbaumgewächse (Asphodelaceae)', Cactaceae: 'Kakteengewächse (Cactaceae)',
  Euphorbiaceae: 'Wolfsmilchgewächse (Euphorbiaceae)', Aizoaceae: 'Mittagsblumengewächse (Aizoaceae)',
};

// Art-Tabelle. Felder: id, de (deutscher Name), bot (botanischer Name), fam, sub, care, origin, note, place,
// pots (Varianten), pot [Radius, Höhe], size [Breite, Höhe], habit + Parameter, L = Blattart, rare = Vitrine.
const SPECIES = [];
const SP = (o) => { SPECIES.push(o); return o; };
const SUB = { alo: 'Alocasia', ant: 'Anthurium', mon: 'Monstera', phi: 'Philodendron', mar: 'Calatheas & Maranten', zim: 'Weitere Zimmerpflanzen', hang: 'Hängepflanzen', big: 'Große Pflanzen', kak: 'Kakteen & Sukkulenten', farn: 'Farne', orch: 'Orchideen & Luftpflanzen' };
const PS = [0.07, 0.11], PM = [0.1, 0.15], PL = [0.17, 0.3];

// ---- Alocasia
const ALO = { sub: SUB.alo, fam: 'Araceae', care: 'alocasia', habit: 'rosette', pots: POTS_M, pot: PM, pc: 0x5a7a3a, pr: 0.007 };
SP({ ...ALO, id: 'alocasia-polly', de: 'Pfeilblatt „Polly“', bot: "Alocasia × amazonica 'Polly'", origin: 'Gartenhybride aus A. longiloba × A. sanderiana; die Eltern stammen aus Südostasien.', note: 'Dunkle, gewellte Pfeilblätter mit leuchtend weißen Adern – der Klassiker unter den Alocasien.', L: 'polly', n: 6, pl: [0.18, 0.3], pe: [60, 80], le: [-35, 5], ll: [0.16, 0.22], size: [0.45, 0.55] });
SP({ ...ALO, place: 'floor', pots: POTS_L, pot: [0.14, 0.22], id: 'alocasia-zebrina', de: 'Zebra-Alocasie', bot: 'Alocasia zebrina', origin: 'Philippinen (Luzon, Mindanao), Unterwuchs tropischer Regenwälder.', note: 'Die langen Blattstiele sind wie ein Zebra gestreift – daher der Name.', L: 'zebrina', n: 5, pl: [0.35, 0.5], pe: [70, 85], le: [-20, 15], ll: [0.18, 0.25], pc: 0xc8b88a, pr: 0.008, stripes: true, size: [0.5, 0.8] });
SP({ ...ALO, id: 'alocasia-frydek', de: 'Samt-Alocasie „Frydek“', bot: "Alocasia micholitziana 'Frydek'", origin: 'Philippinen (Wildform), Sorte aus Kultur.', note: 'Samtig dunkelgrüne Pfeilblätter mit dicken, weißen Hauptadern – auch „Green Velvet“ genannt.', L: 'frydek', n: 5, pl: [0.25, 0.38], pe: [65, 82], le: [-30, 5], ll: [0.18, 0.24], size: [0.45, 0.65] });
SP({ ...ALO, id: 'alocasia-silver-dragon', de: 'Alocasia „Silver Dragon“', bot: "Alocasia baginda 'Silver Dragon'", origin: 'Borneo (Kalimantan), auf Kalkfelsen.', note: 'Dicke, fast metallisch silbrige Blätter mit dunklen Adern; wächst langsam und bleibt kompakt.', L: 'silverdragon', n: 5, pl: [0.08, 0.14], pe: [45, 70], le: [10, 40], ll: [0.13, 0.17], pot: PS, pots: POTS_S, rare: true, size: [0.32, 0.3] });
SP({ ...ALO, id: 'alocasia-black-velvet', de: 'Alocasia „Black Velvet“', bot: "Alocasia reginula 'Black Velvet'", origin: 'Borneo (Sabah), feuchte Kalksteinwälder.', note: 'Eine Zwerg-Alocasie mit fast schwarzen Samtblättern und silbernen Adern. Liebt hohe Luftfeuchte.', L: 'blackvelvet', n: 5, pl: [0.07, 0.12], pe: [45, 70], le: [5, 35], ll: [0.11, 0.15], pot: PS, pots: POTS_S, rare: true, size: [0.3, 0.26] });
SP({ ...ALO, id: 'alocasia-cuprea', de: 'Kupfer-Alocasie „Red Secret“', bot: "Alocasia cuprea 'Red Secret'", origin: 'Borneo (Sabah), Unterwuchs von Regenwäldern.', note: 'Schildförmige, kupferrot-metallisch schimmernde Blätter mit eingeprägten Adern – der Stiel setzt mitten im Blatt an.', L: 'cuprea', n: 4, pl: [0.08, 0.13], pe: [55, 75], le: [5, 35], ll: [0.14, 0.18], pot: PS, pots: POTS_S, rare: true, size: [0.32, 0.3] });
SP({ ...ALO, id: 'alocasia-dragon-scale', de: 'Alocasia „Dragon Scale“', bot: "Alocasia baginda 'Dragon Scale'", origin: 'Borneo (Kalimantan).', note: 'Die dicken, gewölbten Blätter erinnern an Drachenschuppen: silbergrün mit tiefdunklen Adern.', L: 'dragonscale', n: 4, pl: [0.08, 0.14], pe: [50, 72], le: [5, 35], ll: [0.15, 0.19], pot: PS, pots: POTS_S, rare: true, size: [0.34, 0.32] });
SP({ ...ALO, id: 'alocasia-macrorrhizos', de: 'Riesenblättriges Pfeilblatt', bot: 'Alocasia macrorrhizos', origin: 'Tropisches Asien bis Queensland (Australien); seit Jahrhunderten als „Riesentaro“ kultiviert.', note: 'Bildet riesige, aufrechte Elefantenohren – eine echte Dschungelpflanze für helle Räume.', L: 'macro', n: 6, pl: [0.55, 0.85], pe: [65, 82], le: [-25, 20], ll: [0.42, 0.6], pots: POTS_L, pot: PL, place: 'floor', pr: 0.02, size: [1.1, 1.55] });
SP({ ...ALO, id: 'alocasia-regal-shields', de: 'Alocasia „Regal Shields“', bot: "Alocasia 'Regal Shields'", origin: 'Hybride aus A. odora × A. reginula, gezüchtet in Florida.', note: 'Große, dunkel-samtige Schilde mit hellen Adern und rötlicher Unterseite.', L: 'regal', n: 5, pl: [0.45, 0.7], pe: [65, 82], le: [-25, 15], ll: [0.35, 0.5], pots: POTS_L, pot: PL, place: 'floor', pr: 0.016, size: [0.95, 1.3] });
SP({ ...ALO, place: 'floor', pots: POTS_L, pot: [0.14, 0.22], id: 'alocasia-lauterbachiana', de: 'Purpurschwert-Alocasie', bot: 'Alocasia lauterbachiana', origin: 'Neuguinea.', note: 'Lange, schwertförmige Blätter mit gewelltem Rand und purpurnen Stielen – ganz untypisch für eine Alocasie.', L: 'lauterb', n: 6, pl: [0.2, 0.32], pe: [70, 85], le: [40, 70], ll: [0.3, 0.42], pc: 0x6a2a3a, droop: 0.25, size: [0.45, 0.85] });
SP({ ...ALO, place: 'floor', pots: POTS_L, pot: [0.14, 0.22], id: 'alocasia-stingray', de: 'Alocasia „Stingray“', bot: "Alocasia macrorrhizos 'Stingray'", origin: 'Auslese aus Kultur; die Art stammt aus dem tropischen Asien.', note: 'Jedes Blatt sieht aus wie ein Rochen – mit zwei „Flügeln“ und einem langen, dünnen Schwanz.', L: 'stingray', n: 5, pl: [0.3, 0.45], pe: [70, 85], le: [10, 40], ll: [0.25, 0.32], size: [0.5, 0.8], droop: 0.25 });
SP({ ...ALO, id: 'alocasia-wentii', de: 'Alocasia wentii', bot: 'Alocasia wentii', origin: 'Neuguinea.', note: 'Robust und wüchsig: oben glänzend grün, unten purpur – ein guter Einstieg in die Welt der Alocasien.', L: 'wentii', n: 6, pl: [0.25, 0.4], pe: [65, 82], le: [-20, 15], ll: [0.2, 0.28], size: [0.55, 0.7] });
SP({ ...ALO, id: 'alocasia-pink-dragon', de: 'Alocasia „Pink Dragon“', bot: "Alocasia 'Pink Dragon'", origin: 'Kulturhybride; Elternarten aus Südostasien.', note: 'Rosarote Blattstiele tragen dunkle, silbrig geäderte Pfeilblätter mit purpurner Unterseite.', L: 'pinkdragon', n: 6, pl: [0.22, 0.34], pe: [65, 82], le: [-25, 10], ll: [0.16, 0.22], pc: 0xd88a9a, size: [0.45, 0.6] });
// ---- Anthurium
const ANT = { sub: SUB.ant, fam: 'Araceae', care: 'anthurium', habit: 'rosette', pots: POTS_M, pot: PM, pc: 0x4a6a32, pr: 0.006 };
SP({ ...ANT, id: 'anthurium-andreanum', care: 'flamingo', de: 'Große Flamingoblume', bot: 'Anthurium andreanum', origin: 'Kolumbien und Ecuador, Bergregenwälder.', note: 'Das glänzend rote „Herz“ ist keine Blüte, sondern ein Hochblatt (Spatha); die eigentlichen Blüten sitzen winzig am Kolben.', L: 'andreanum', n: 7, pl: [0.18, 0.3], pe: [60, 80], le: [-10, 30], ll: [0.13, 0.18], spathe: 'spathe-red', spatheK: 0.75, size: [0.42, 0.55] });
SP({ ...ANT, id: 'anthurium-clarinervium', de: 'Samt-Anthurie', bot: 'Anthurium clarinervium', origin: 'Mexiko (Chiapas), wächst dort auf Kalkfelsen.', note: 'Dicke, samtige Herzblätter mit schneeweißen Adern – fühlt sich an wie Leder.', L: 'clarinervium', n: 5, pl: [0.12, 0.2], pe: [55, 75], le: [-50, -10], ll: [0.14, 0.19], pot: PS, pots: POTS_S, size: [0.38, 0.38] });
SP({ ...ANT, id: 'anthurium-crystallinum', de: 'Kristall-Anthurie', bot: 'Anthurium crystallinum', origin: 'Kolumbien, Panama und Peru.', note: 'Neue Blätter treiben bronzefarben aus, später samtgrün mit kristallen glitzernden Silberadern.', L: 'crystallinum', n: 5, pl: [0.18, 0.28], pe: [60, 78], le: [-55, -20], ll: [0.2, 0.26], size: [0.45, 0.5] });
SP({ ...ANT, id: 'anthurium-warocqueanum', de: 'Königin-Anthurie', bot: 'Anthurium warocqueanum', origin: 'Kolumbien, epiphytisch in Nebelwäldern.', note: 'Die „Queen Anthurium“: meterlange, schmale Samtblätter, die senkrecht herabhängen. Eine Sammlerpflanze – am besten in der Vitrine.', L: 'warocq', n: 4, pl: [0.12, 0.2], pe: [55, 70], le: [-85, -65], ll: [0.38, 0.5], droop: 0.05, rare: true, size: [0.36, 0.42] });
SP({ ...ANT, id: 'anthurium-veitchii', de: 'König-Anthurie', bot: 'Anthurium veitchii', origin: 'Kolumbien, Nebelwälder der Anden.', note: 'Der „King Anthurium“: lange, hängende Blätter mit wellblechartig eingeprägten Querrippen.', L: 'veitchii', n: 4, pl: [0.12, 0.2], pe: [55, 70], le: [-85, -60], ll: [0.38, 0.52], droop: 0.05, rare: true, size: [0.36, 0.42] });
SP({ ...ANT, id: 'anthurium-silver-blush', de: 'Anthurie „Silver Blush“', bot: "Anthurium crystallinum 'Silver Blush'", origin: 'Selektion aus Kultur; die Art stammt aus Mittel- und Südamerika.', note: 'Breite, silbrige „Höfe“ entlang der Adern lassen die runden Blätter wie bereift aussehen.', L: 'silverblush', n: 5, pl: [0.12, 0.2], pe: [55, 75], le: [-45, -10], ll: [0.15, 0.2], pot: PS, pots: POTS_S, size: [0.38, 0.38] });
SP({ ...ANT, id: 'anthurium-magnificum', de: 'Prächtige Anthurie', bot: 'Anthurium magnificum', origin: 'Kolumbien.', note: 'Erkennbar an den vierkantigen, geflügelten Blattstielen; große, samtige Blätter mit hellen Adern.', L: 'magnificum', n: 5, pl: [0.2, 0.32], pe: [60, 78], le: [-55, -20], ll: [0.22, 0.28], rare: true, size: [0.48, 0.55] });
SP({ ...ANT, id: 'anthurium-scherzerianum', care: 'flamingo', de: 'Kleine Flamingoblume', bot: 'Anthurium scherzerianum', origin: 'Costa Rica und Guatemala.', note: 'Schmale Blätter und ein geringelter, orangeroter Blütenkolben, der wie ein Flamingohals aussieht.', L: 'scherzer', n: 9, pl: [0.08, 0.14], pe: [55, 80], le: [20, 60], ll: [0.12, 0.17], spathe: 'spathe-red', spatheK: 0.45, spadix: 0xf08a2a, pot: PS, pots: POTS_S, size: [0.32, 0.35] });
SP({ ...ANT, id: 'anthurium-vittarifolium', de: 'Riemenblatt-Anthurie', bot: 'Anthurium vittarifolium', origin: 'Kolumbien und Peru, epiphytisch.', note: 'Bandartige Blätter hängen bis zu einem Meter herab – wunderschön auf einem hohen Regal.', L: 'vittari', n: 8, pl: [0.03, 0.06], pe: [40, 70], le: [-80, -40], ll: [0.38, 0.5], droop: 0.05, size: [0.4, 0.5] });
// ---- Monstera
const MO = { sub: SUB.mon, fam: 'Araceae', care: 'monstera' };
SP({ ...MO, id: 'monstera-deliciosa', de: 'Fensterblatt', bot: 'Monstera deliciosa', origin: 'Südmexiko bis Panama, kletternd in tropischen Wäldern.', note: 'Die Schlitze und Löcher lassen Wind und Licht durch. Die reifen Fruchtkolben schmecken nach Ananas und Banane – unreif sind sie giftig.', habit: 'rosette', L: 'deliciosa', n: 7, pl: [0.45, 0.75], pe: [55, 78], le: [-15, 25], ll: [0.38, 0.52], pc: 0x4a7a32, pr: 0.014, pots: POTS_L, pot: PL, place: 'floor', size: [1.15, 1.3] });
SP({ ...MO, id: 'monstera-thai', de: 'Fensterblatt „Thai Constellation“', bot: "Monstera deliciosa 'Thai Constellation'", origin: 'In Thailand aus Gewebekultur entstandene, stabile Panaschierung.', note: 'Jedes Blatt ist wie ein Sternenhimmel cremeweiß gesprenkelt – das Muster bleibt dauerhaft erhalten.', habit: 'climber', pole: 0.65, L: 'thai', n: 7, pl: [0.05, 0.12], pe: [10, 40], le: [-25, 15], ll: [0.25, 0.32], pots: POTS_L, pot: [0.15, 0.24], place: 'floor', size: [0.7, 1.05] });
SP({ ...MO, id: 'monstera-albo', de: 'Fensterblatt „Albo Variegata“', bot: "Monstera deliciosa 'Albo Variegata'", origin: 'Natürliche Mutation aus Kultur; nur über Stecklinge vermehrbar.', note: 'Ganze Blatthälften sind schneeweiß. Weiße Teile können nicht photosynthetisieren – viel Licht ist Pflicht.', habit: 'climber', pole: 0.55, L: 'albo', n: 6, pl: [0.05, 0.1], pe: [10, 40], le: [-25, 15], ll: [0.22, 0.28], pots: POTS_M, pot: PM, rare: true, size: [0.6, 0.85] });
SP({ ...MO, id: 'monstera-adansonii', de: 'Monkey Mask', bot: 'Monstera adansonii', origin: 'Mittel- und Südamerika, von Guatemala bis Brasilien.', note: 'Löchrige Blätter wie eine kleine Maske; klettert am Moosstab oder rankt aus der Ampel.', habit: 'climber', pole: 0.45, L: 'adansonii', n: 12, pl: [0.03, 0.06], pe: [10, 40], le: [-30, 10], ll: [0.1, 0.14], pots: POTS_M, pot: PM, size: [0.4, 0.62] });
SP({ ...MO, id: 'monstera-obliqua', de: 'Monstera obliqua (Peru-Form)', bot: 'Monstera obliqua', origin: 'Peru und das nördliche Südamerika.', note: 'Die Blätter bestehen fast mehr aus Löchern als aus Blatt – papierdünn und sehr selten.', habit: 'climber', pole: 0.35, poleR: 0.015, L: 'obliqua', n: 10, pl: [0.02, 0.04], pe: [10, 40], le: [-30, 10], ll: [0.08, 0.11], pot: PS, pots: POTS_S, rare: true, size: [0.3, 0.45] });
SP({ ...MO, id: 'monstera-standleyana', de: 'Monstera standleyana', bot: 'Monstera standleyana', origin: 'Costa Rica, Panama, Kolumbien.', note: 'Längliche, ungeteilte Blätter, oft cremeweiß gesprenkelt; klettert gern an einem Stab.', habit: 'climber', pole: 0.5, L: 'standleyana', n: 9, pl: [0.04, 0.08], pe: [10, 40], le: [-20, 20], ll: [0.16, 0.22], pots: POTS_M, pot: PM, size: [0.42, 0.7] });
SP({ ...MO, id: 'monstera-siltepecana', de: 'Silber-Monstera', bot: 'Monstera siltepecana', origin: 'Südmexiko bis Panama.', note: 'In der Jugendform silberblaue Blätter mit dunklen Adern – rankt hübsch aus der Ampel.', habit: 'trailing', L: 'siltepecana', vines: 5, vl: [0.2, 0.4], ll: [0.07, 0.1], sp: 0.07, pot: PS, pots: POTS_S, size: [0.35, 0.25], hangs: true });
SP({ ...MO, id: 'monstera-dubia', de: 'Monstera dubia', bot: 'Monstera dubia', origin: 'Mittel- und Südamerika.', note: 'Junge Pflanzen legen sich wie Schindeln flach an Baumstämme – hier an ein Brett. Erst alt bekommen sie Löcher.', habit: 'shingle', L: 'dubia', n: 11, pot: PS, pots: POTS_S, size: [0.3, 0.55] });
// ---- Philodendron
const PH = { sub: SUB.phi, fam: 'Araceae', care: 'philo', habit: 'rosette', pots: POTS_M, pot: PM, pc: 0x4a6a32, pr: 0.007 };
SP({ ...PH, id: 'philodendron-gloriosum', de: 'Prachtphilodendron', bot: 'Philodendron gloriosum', origin: 'Kolumbien, kriechend am Waldboden.', note: 'Riesige, samtige Herzblätter mit cremeweißen Adern und rosa Rand. Das Rhizom kriecht über die Erde – am besten in eine breite Schale pflanzen.', L: 'gloriosum', n: 5, pl: [0.15, 0.28], pe: [35, 60], le: [-20, 15], ll: [0.22, 0.3], size: [0.6, 0.45] });
SP({ ...PH, id: 'philodendron-pink-princess', de: 'Philodendron „Pink Princess“', bot: "Philodendron erubescens 'Pink Princess'", origin: 'Sorte aus Kultur; die Art stammt aus Kolumbien.', note: 'Fast schwarze Blätter mit bonbonrosa Flecken. Ganz rosa Blätter sind hübsch, aber schwach – ein Mix ist ideal.', habit: 'climber', pole: 0.42, L: 'pinkprincess', n: 9, ll: [0.12, 0.17], pc: 0x6a2a3a, size: [0.4, 0.6] });
SP({ ...PH, id: 'philodendron-melanochrysum', de: 'Schwarzgold-Philodendron', bot: 'Philodendron melanochrysum', origin: 'Kolumbien und Ecuador, kletternd in Bergregenwäldern.', note: 'Lange, samtschwarze Blätter, die golden glitzern. Klettert er, werden die Blätter mit jedem Mal größer.', habit: 'climber', pole: 0.6, L: 'melano', n: 7, ll: [0.18, 0.26], le: [-75, -45], droop: 0.06, rare: true, size: [0.42, 0.85] });
SP({ ...PH, id: 'philodendron-micans', de: 'Samt-Philodendron', bot: "Philodendron hederaceum 'Micans'", origin: 'Mittel- und Südamerika, Karibik.', note: 'Herzförmige Blätter wie bronzefarbener Samt, junge Blätter rötlich. Rankt üppig aus der Ampel.', habit: 'trailing', L: 'micans', vines: 7, vl: [0.25, 0.5], ll: [0.05, 0.08], care: 'ranke', pot: PS, pots: POTS_S, size: [0.35, 0.25], hangs: true });
SP({ ...PH, id: 'philodendron-birkin', de: 'Philodendron „Birkin“', bot: "Philodendron 'Birkin'", origin: 'Spontane Mutation der Sorte „Rojo Congo“.', note: 'Dunkelgrüne Blätter mit feinen, cremeweißen Nadelstreifen – jedes Blatt ein bisschen anders.', L: 'birkin', n: 7, pl: [0.08, 0.14], pe: [65, 85], le: [20, 55], ll: [0.15, 0.2], stemH: 0.1, size: [0.4, 0.45] });
SP({ ...PH, id: 'philodendron-verrucosum', de: 'Warzen-Philodendron', bot: 'Philodendron verrucosum', origin: 'Costa Rica bis Ecuador.', note: 'Die Blattstiele sind mit roten Härchen besetzt, die samtigen Blätter haben leuchtend hellgrüne Adern.', L: 'verrucosum', n: 5, pl: [0.18, 0.28], pe: [55, 75], le: [-55, -20], ll: [0.2, 0.26], pc: 0x8a4a3a, rare: true, size: [0.45, 0.5] });
SP({ ...PH, id: 'philodendron-brasil', de: 'Philodendron „Brasil“', bot: "Philodendron hederaceum 'Brasil'", origin: 'Sorte aus Kultur; die Art stammt aus dem tropischen Amerika.', note: 'Grüne Herzblätter mit limettengelber Mitte – pflegeleicht und schnellwüchsig.', habit: 'trailing', L: 'brasil', vines: 7, vl: [0.25, 0.5], ll: [0.06, 0.09], care: 'ranke', pot: PS, pots: POTS_S, size: [0.35, 0.25], hangs: true });
SP({ ...PH, id: 'philodendron-selloum', de: 'Baumfreund (Selloum)', bot: 'Thaumatophyllum bipinnatifidum (syn. Philodendron selloum)', origin: 'Brasilien, Paraguay, Bolivien und Argentinien.', note: 'Tief gelappte, riesige Blätter an einem kurzen Stamm – eine Statement-Pflanze.', L: 'selloum', n: 8, pl: [0.45, 0.7], pe: [45, 70], le: [-10, 20], ll: [0.42, 0.55], pc: 0x4a6a32, pr: 0.014, pots: POTS_L, pot: PL, place: 'floor', size: [1.3, 1.1] });
SP({ ...PH, place: 'floor', pots: POTS_L, pot: [0.14, 0.22], id: 'philodendron-squamiferum', de: 'Schuppen-Philodendron', bot: 'Philodendron squamiferum', origin: 'Französisch-Guayana, Suriname und Nordbrasilien.', note: 'Fünflappige Blätter an Stielen mit roten, borstigen Schuppen.', habit: 'climber', pole: 0.55, L: 'squamiferum', n: 6, ll: [0.18, 0.24], pc: 0xa03a2a, size: [0.45, 0.8] });
SP({ ...PH, id: 'philodendron-prince-orange', de: 'Philodendron „Prince of Orange“', bot: "Philodendron 'Prince of Orange'", origin: 'Hybride aus Kultur.', note: 'Junge Blätter treiben leuchtend orange aus und färben sich über Kupfer zu Grün.', L: 'princeorange', n: 8, pl: [0.06, 0.12], pe: [60, 85], le: [25, 60], ll: [0.16, 0.22], stemH: 0.06, size: [0.42, 0.45] });
SP({ ...PH, id: 'philodendron-pastazanum', de: 'Pastaza-Philodendron', bot: 'Philodendron pastazanum', origin: 'Ecuador (Provinz Pastaza).', note: 'Große, glänzende Herzblätter an einem kriechenden Rhizom – ruhig und elegant.', L: 'pastazanum', n: 5, pl: [0.2, 0.32], pe: [40, 65], le: [-25, 10], ll: [0.24, 0.32], size: [0.62, 0.5] });
// ---- Calatheas & Maranten
const MA = { sub: SUB.mar, fam: 'Marantaceae', care: 'calathea', habit: 'rosette', pots: POTS_M, pot: PM, pc: 0x6a7a42, pr: 0.004 };
SP({ ...MA, id: 'calathea-orbifolia', de: 'Calathea orbifolia', bot: 'Goeppertia orbifolia (syn. Calathea orbifolia)', origin: 'Bolivien, Unterwuchs tropischer Wälder.', note: 'Große, runde Blätter mit silbrig-hellgrünen Streifen.', L: 'orbifolia', n: 9, pl: [0.12, 0.22], pe: [65, 85], le: [20, 50], ll: [0.16, 0.22], size: [0.48, 0.5] });
SP({ ...MA, id: 'calathea-makoyana', de: 'Pfauenpflanze', bot: 'Goeppertia makoyana', origin: 'Ostbrasilien.', note: 'Das Muster gleicht Pfauenfedern; die Unterseite ist purpurrot gezeichnet.', L: 'makoyana', n: 10, pl: [0.1, 0.2], pe: [65, 88], le: [30, 70], ll: [0.11, 0.15], pc: 0x7a3a4a, size: [0.38, 0.45] });
SP({ ...MA, id: 'calathea-lancifolia', de: 'Klapperschlangenpflanze', bot: 'Goeppertia lancifolia (syn. Calathea insignis)', origin: 'Brasilien.', note: 'Schmale, gewellte Blätter mit dunklen Ovalen, unten weinrot – wie eine Schlangenhaut.', L: 'lancifolia', n: 10, pl: [0.06, 0.12], pe: [70, 88], le: [50, 80], ll: [0.22, 0.3], droop: 0.1, size: [0.36, 0.5] });
SP({ ...MA, id: 'calathea-medallion', de: 'Calathea „Medallion“', bot: "Goeppertia roseopicta 'Medallion'", origin: 'Sorte aus Kultur; die Art stammt aus Brasilien.', note: 'Runde Blätter mit silbriger Mitte und federartigem Rand, unterseits purpurn.', L: 'medallion', n: 8, pl: [0.1, 0.18], pe: [65, 85], le: [25, 60], ll: [0.13, 0.17], size: [0.4, 0.45] });
SP({ ...MA, id: 'calathea-white-fusion', de: 'Calathea „White Fusion“', bot: "Goeppertia 'White Fusion'", origin: 'Sorte aus Kultur (Mutation von G. lietzei).', note: 'Jedes Blatt ist wie ein Aquarell weiß und hellgrün marmoriert. Etwas anspruchsvoll!', L: 'whitefusion', n: 9, pl: [0.08, 0.15], pe: [70, 88], le: [45, 75], ll: [0.15, 0.2], size: [0.38, 0.45] });
SP({ ...MA, id: 'calathea-warszewiczii', de: 'Samt-Calathea', bot: 'Goeppertia warszewiczii', origin: 'Nicaragua und Costa Rica.', note: 'Samtige, dunkelgrüne Blätter mit hellem Fischgrätmuster; bildet cremefarbene Blütenzapfen.', L: 'warszewiczii', n: 8, pl: [0.12, 0.22], pe: [65, 85], le: [40, 70], ll: [0.22, 0.28], size: [0.45, 0.6] });
SP({ ...MA, id: 'maranta-fascinator', de: 'Pfeilwurz „Fascinator“', bot: "Maranta leuconeura 'Fascinator'", origin: 'Brasilien (Wildart).', note: 'Leuchtend rote Adern auf zweifarbig grünem Grund. Abends stellt sie die Blätter wie betende Hände auf.', L: 'maranta', n: 12, pl: [0.04, 0.1], pe: [35, 65], le: [0, 40], ll: [0.08, 0.11], pot: PS, pots: POTS_S, size: [0.36, 0.25] });
SP({ ...MA, id: 'ctenanthe-burle-marxii', de: 'Fischgrät-Ctenanthe', bot: 'Ctenanthe burle-marxii', origin: 'Ostbrasilien.', note: 'Silbriggrüne Blätter mit dunklem Fischgrätmuster, benannt nach dem Landschaftsarchitekten Roberto Burle Marx.', L: 'ctenanthe', n: 10, pl: [0.08, 0.14], pe: [60, 85], le: [30, 60], ll: [0.12, 0.16], pot: PS, pots: POTS_S, size: [0.34, 0.35] });
SP({ ...MA, id: 'stromanthe-triostar', de: 'Stromanthe „Triostar“', bot: "Stromanthe thalia 'Triostar'", origin: 'Ostbrasilien (Wildart).', note: 'Grün, cremeweiß und pink gestreift, unterseits magenta – eine der buntesten Blattpflanzen.', L: 'stromanthe', n: 9, pl: [0.12, 0.2], pe: [70, 88], le: [40, 70], ll: [0.2, 0.26], pc: 0xb04a6a, size: [0.42, 0.55] });
// ---- weitere Zimmerpflanzen
const Z = { sub: SUB.zim, habit: 'rosette', pots: POTS_S, pot: PS };
SP({ ...Z, id: 'pilea-peperomioides', fam: 'Urticaceae', care: 'einfach', de: 'Ufopflanze', bot: 'Pilea peperomioides', origin: 'Südwestchina (Yunnan, Sichuan).', note: 'Runde „Glückstaler“-Blätter an langen Stielen. Bildet viele Kindel – die perfekte Freundschaftspflanze zum Verschenken.', L: 'pilea', n: 14, stemH: 0.12, pl: [0.06, 0.12], pe: [10, 60], le: [10, 50], ll: [0.06, 0.09], pc: 0x6a9a3a, pr: 0.002, size: [0.32, 0.32], extra: 'Regelmäßig drehen, sonst wächst sie schief zum Licht.' });
SP({ ...Z, id: 'hoya-kerrii', fam: 'Apocynaceae', care: 'hoya', de: 'Herz-Hoya', bot: 'Hoya kerrii', origin: 'Südostasien (Thailand, Laos, Vietnam).', note: 'Das dicke, herzförmige Blatt ist ein beliebtes Valentinsgeschenk – als einzelner Blattsteckling wächst es allerdings selten weiter.', L: 'hoyakerrii', n: 1, pl: [0.0, 0.0], pe: [80, 80], le: [75, 80], ll: [0.09, 0.09], fold: 0.15, droop: 0, pot: [0.05, 0.07], size: [0.12, 0.17] });
SP({ ...Z, id: 'begonia-maculata', fam: 'Begoniaceae', care: 'begonie', de: 'Forellenbegonie', bot: 'Begonia maculata', origin: 'Südostbrasilien.', note: 'Asymmetrische „Engelsflügel“-Blätter mit silberweißen Punkten und weinroter Unterseite.', habit: 'canes', L: 'begoniamac', canes: 3, ch: [0.3, 0.5], tr: 0.007, tc: 0x6a7a4a, lpc: 5, pl: 0.03, le: [-20, 10], ll: [0.12, 0.16], droop: 0.1, pots: POTS_M, pot: PM, size: [0.4, 0.62] });
SP({ ...Z, id: 'begonia-rex', fam: 'Begoniaceae', care: 'begonie', de: 'Königsbegonie', bot: 'Begonia-Rex-Hybride', origin: 'Hybriden der B. rex aus dem Himalaya (Assam).', note: 'Samtige Blätter in Silber, Purpur und Grün, oft spiralig gezeichnet – jede Sorte ein Unikat.', L: 'rex', n: 8, pl: [0.06, 0.12], pe: [40, 70], le: [-10, 30], ll: [0.12, 0.16], pc: 0x8a3a4a, size: [0.36, 0.3] });
SP({ ...Z, id: 'fittonia', fam: 'Acanthaceae', care: 'einfach', de: 'Mosaikpflanze', bot: 'Fittonia albivenis', origin: 'Peru, Kolumbien, Bolivien und Ecuador.', note: 'Rosa geäderte Blättchen. Bei Trockenheit fällt sie theatralisch in sich zusammen – nach dem Gießen steht sie in einer Stunde wieder.', L: 'fittonia', n: 22, pl: [0.02, 0.05], pe: [30, 70], le: [0, 40], ll: [0.04, 0.06], pc: 0x8a5a5a, pr: 0.002, size: [0.24, 0.16], feuchte: 'Hoch (60–80 %) – fühlt sich in Flaschengärten und Terrarien wohl.', giessen: 'Stets leicht feucht halten, nie austrocknen lassen.' });
SP({ ...Z, id: 'peperomia-argyreia', fam: 'Piperaceae', care: 'peperomia', de: 'Wassermelonen-Peperomie', bot: 'Peperomia argyreia', origin: 'Nördliches Südamerika (Brasilien, Venezuela, Bolivien).', note: 'Silberne Streifen wie auf einer Wassermelonenschale, an roten Stielen.', L: 'argyreia', n: 10, pl: [0.08, 0.14], pe: [45, 80], le: [10, 50], ll: [0.07, 0.09], pc: 0x8a2a3a, pr: 0.0025, size: [0.26, 0.24] });
SP({ ...Z, id: 'peperomia-caperata', fam: 'Piperaceae', care: 'peperomia', de: 'Runzel-Peperomie „Rosso“', bot: "Peperomia caperata 'Rosso'", origin: 'Brasilien (Wildart).', note: 'Tief gerunzelte, glänzende Blätter, unterseits weinrot; dazu cremefarbene Blütenähren wie Mäuseschwänzchen.', L: 'caperata', n: 12, pl: [0.05, 0.1], pe: [50, 80], le: [20, 60], ll: [0.05, 0.07], pc: 0x8a2a3a, pr: 0.0025, size: [0.22, 0.2] });
SP({ ...Z, id: 'syngonium-pink', fam: 'Araceae', care: 'ranke', de: 'Purpurtute „Neon Robusta“', bot: "Syngonium podophyllum 'Neon Robusta'", origin: 'Mexiko bis Bolivien (Wildart).', note: 'Pfeilförmige Blätter in zartem Rosa. Mit dem Alter werden die Blätter gelappt.', L: 'syngonium', n: 10, pl: [0.08, 0.16], pe: [50, 80], le: [0, 40], ll: [0.1, 0.13], pc: 0xd8a0a8, pr: 0.003, size: [0.32, 0.32] });
SP({ ...Z, id: 'zamioculcas', fam: 'Araceae', care: 'robust', de: 'Glücksfeder', bot: 'Zamioculcas zamiifolia', origin: 'Ostafrika (Kenia bis Südafrika).', note: 'Glänzende Fiederblätter aus dicken Rhizomen – übersteht wochenlange Trockenheit und dunkle Ecken.', L: 'zz', n: 9, pl: [0, 0], pe: [80, 80], le: [55, 85], ll: [0.38, 0.52], droop: 0.08, fold: 0, pots: POTS_M, pot: PM, size: [0.45, 0.6], gift: 'Giftig für Menschen und Haustiere (Calciumoxalat).' });
SP({ ...Z, id: 'sansevieria', fam: 'Asparagaceae', care: 'robust', de: 'Bogenhanf', bot: "Dracaena trifasciata 'Laurentii' (syn. Sansevieria)", origin: 'Westafrika (Nigeria bis Kongo).', note: 'Straff aufrechte Blätter mit gelbem Rand. Eine der robustesten Zimmerpflanzen überhaupt – verzeiht fast alles außer Staunässe.', L: 'sansevieria', n: 8, pl: [0, 0], pe: [80, 80], le: [76, 88], ll: [0.42, 0.62], droop: 0.02, fold: 0.25, pots: POTS_M, pot: PM, size: [0.3, 0.72] });
SP({ ...Z, id: 'dieffenbachia', fam: 'Araceae', care: 'philo', de: 'Dieffenbachie', bot: "Dieffenbachia seguine 'Tropic Marianne'", origin: 'Tropisches Mittel- und Südamerika (Wildart).', note: 'Große, cremeweiß gefleckte Blätter an dicken Stämmen.', habit: 'canes', L: 'dieffenbachia', canes: 2, ch: [0.3, 0.45], tr: 0.016, tc: 0x8aa06a, lpc: 6, pl: 0.05, pe: 40, le: [10, 40], ll: [0.26, 0.34], droop: 0.25, place: 'floor', pots: POTS_L, pot: [0.14, 0.22],  size: [0.55, 0.8], gift: 'Stark giftig für Menschen und Haustiere: Der Saft (Calciumoxalat) lässt Mund und Rachen anschwellen – früher „Schweigrohr“ genannt.' });
SP({ ...Z, id: 'aglaonema', fam: 'Araceae', care: 'philo', de: 'Kolbenfaden „Silver Bay“', bot: "Aglaonema commutatum 'Silver Bay'", origin: 'Philippinen und Indonesien (Wildart).', note: 'Silbrig gezeichnete Blätter; sehr schattenverträglich – perfekt für dunklere Ecken.', L: 'aglaonema', n: 10, stemH: 0.08, pl: [0.06, 0.12], pe: [50, 80], le: [20, 50], ll: [0.2, 0.26], pots: POTS_M, pot: PM, size: [0.48, 0.5], licht: 'Halbschattig bis schattig; keine direkte Sonne.' });
SP({ ...Z, id: 'spathiphyllum', fam: 'Araceae', care: 'philo', de: 'Einblatt', bot: 'Spathiphyllum wallisii', origin: 'Kolumbien und Venezuela.', note: 'Weiße, segelartige Hochblätter über glänzend grünem Laub. Lässt die Blätter hängen, wenn sie Durst hat.', L: 'spathiphyllum', n: 12, pl: [0.12, 0.2], pe: [60, 85], le: [30, 70], ll: [0.2, 0.26], spathe: 'spathe-white', spatheEvery: 3, spatheK: 0.5, spadix: 0xf2ecc8, pots: POTS_M, pot: PM, size: [0.45, 0.6] });
SP({ ...Z, id: 'oxalis-triangularis', fam: 'Oxalidaceae', care: 'einfach', de: 'Purpur-Glücksklee', bot: 'Oxalis triangularis', origin: 'Brasilien, Argentinien, Bolivien.', note: 'Dreiteilige, purpurne Blätter wie Schmetterlinge, die sich nachts zusammenfalten; dazu zartrosa Blüten.', habit: 'oxalis', n: 14, size: [0.28, 0.25], gift: 'Enthält Oxalsäure – in größeren Mengen giftig für Haustiere.' });
SP({ ...Z, id: 'rhaphidophora', fam: 'Araceae', care: 'monstera', de: 'Mini-Monstera', bot: 'Rhaphidophora tetrasperma', origin: 'Südthailand und Malaysia.', note: 'Sieht aus wie eine kleine Monstera, ist aber eine eigene Gattung. Wächst schnell am Moosstab.', habit: 'climber', pole: 0.5, L: 'rhaphido', n: 11, ll: [0.11, 0.15], pots: POTS_M, pot: PM, size: [0.38, 0.68] });
SP({ ...Z, id: 'aloe-vera', fam: 'Asphodelaceae', care: 'sukkulent', sub: SUB.kak, de: 'Echte Aloe', bot: 'Aloe vera', origin: 'Arabische Halbinsel; heute weltweit kultiviert.', note: 'Das kühlende Gel in den Blättern wird seit Jahrtausenden bei Sonnenbrand verwendet.', L: 'aloe', n: 10, pl: [0, 0], pe: [80, 80], le: [35, 75], ll: [0.22, 0.3], droop: 0.08, fold: 0.4, size: [0.36, 0.36], pots: POTS_C, gift: 'Der gelbe Saft unter der Schale (Aloin) ist für Haustiere giftig.' });
// ---- Hängepflanzen (Ampeln, place 'ceiling')
const HA = { sub: SUB.hang, habit: 'trailing', place: 'ceiling', pots: POTS_H, pot: [0.09, 0.12], hangs: true };
SP({ ...HA, id: 'efeutute', fam: 'Araceae', care: 'ranke', de: 'Efeutute', bot: 'Epipremnum aureum', origin: 'Französisch-Polynesien (Insel Moʻorea).', note: 'Goldgelb marmorierte Herzblätter an langen Ranken – unverwüstlich und schnellwüchsig.', L: 'epipremnum', vines: 8, vl: [0.4, 0.7], ll: [0.06, 0.09], size: [0.5, 1.3] });
SP({ ...HA, id: 'efeutute-marble', fam: 'Araceae', care: 'ranke', de: 'Efeutute „Marble Queen“', bot: "Epipremnum aureum 'Marble Queen'", origin: 'Sorte aus Kultur.', note: 'Grün-weiß marmorierte Blätter – braucht etwas mehr Licht als die grüne Form.', L: 'marblequeen', vines: 8, vl: [0.35, 0.6], ll: [0.06, 0.08], size: [0.5, 1.2] });
SP({ ...HA, id: 'scindapsus', fam: 'Araceae', care: 'ranke', de: 'Satin-Efeutute', bot: "Scindapsus pictus 'Argyraeus'", origin: 'Südostasien (Malaysia, Indonesien, Philippinen).', note: 'Mattgrüne Blätter mit silbrig schimmernden Tupfen wie Satin. Rollt die Blätter ein, wenn sie Durst hat.', L: 'scindapsus', vines: 7, vl: [0.35, 0.6], ll: [0.06, 0.09], size: [0.5, 1.2] });
SP({ ...HA, id: 'hoya-carnosa', fam: 'Apocynaceae', care: 'hoya', de: 'Porzellanblume', bot: 'Hoya carnosa', origin: 'Ostasien bis Australien (China, Japan, Queensland).', note: 'Wachsartige Blätter und duftende Sternblüten wie aus Porzellan.', L: 'hoyacarnosa', vines: 6, vl: [0.35, 0.6], ll: [0.06, 0.08], sp: 0.08, flowers: true, size: [0.5, 1.2] });
SP({ ...HA, id: 'hoya-krimson-queen', fam: 'Apocynaceae', care: 'hoya', de: 'Porzellanblume „Krimson Queen“', bot: "Hoya carnosa 'Krimson Queen'", origin: 'Sorte aus Kultur.', note: 'Blätter mit cremeweißem Rand; neue Triebe färben sich zartrosa.', L: 'hoyakrimson', vines: 6, vl: [0.3, 0.55], ll: [0.06, 0.08], sp: 0.08, size: [0.5, 1.1] });
SP({ ...HA, id: 'hoya-linearis', fam: 'Apocynaceae', care: 'hoya', de: 'Hoya linearis', bot: 'Hoya linearis', origin: 'Himalaya (Nepal, Nordindien, Südchina).', note: 'Weiche, nadelartige Blättchen an langen, herabfallenden Trieben – wie ein grüner Vorhang.', L: 'hoyalinearis', vines: 10, vl: [0.5, 0.8], ll: [0.05, 0.07], sp: 0.025, size: [0.45, 1.4], feuchte: '50–70 %, etwas feuchter als andere Hoyas.' });
SP({ ...HA, id: 'ceropegia-woodii', fam: 'Apocynaceae', care: 'sukkulent', de: 'Leuchterblume (Herzchenkette)', bot: 'Ceropegia woodii', origin: 'Südliches Afrika (Südafrika, Simbabwe, Mosambik).', note: 'Silbrig marmorierte Herzchen an fadendünnen Trieben – bis zu zwei Meter lang.', L: 'ceropegia', vines: 10, vl: [0.5, 0.85], ll: [0.025, 0.035], sp: 0.05, vr: 0.0012, pc: 0x7a4a5a, size: [0.4, 1.4], licht: 'Hell, gern mit etwas Sonne.' });
SP({ ...HA, id: 'senecio-rowleyanus', fam: 'Asteraceae', care: 'sukkulent', de: 'Erbsenpflanze', bot: 'Curio rowleyanus (syn. Senecio rowleyanus)', origin: 'Südwestliches Afrika (Namibia, Südafrika).', note: 'Kugelrunde Blättchen wie grüne Perlen an einer Schnur. Jede „Erbse“ hat ein kleines Fenster, durch das Licht ins Innere fällt.', L: 'pearl', pearls: true, pearlCol: 0x6a9a4a, vines: 9, vl: [0.45, 0.8], ll: [0.04, 0.05], sp: 0.028, vr: 0.0012, size: [0.4, 1.35], gift: 'Giftig für Menschen und Haustiere (Pyrrolizidinalkaloide).' });
SP({ ...HA, id: 'peperomia-prostrata', fam: 'Piperaceae', care: 'peperomia', de: 'Schildkröten-Peperomie', bot: 'Peperomia prostrata', origin: 'Brasilien (Atlantischer Regenwald).', note: 'Winzige, runde Blättchen mit einem Muster wie ein Schildkrötenpanzer.', L: 'turtle', vines: 9, vl: [0.3, 0.5], ll: [0.02, 0.025], sp: 0.018, vr: 0.0012, pc: 0x6a3a3a, pot: [0.07, 0.09], size: [0.32, 0.9] });
SP({ ...HA, id: 'tradescantia-zebrina', fam: 'Commelinaceae', care: 'einfach', de: 'Zebra-Ampelkraut', bot: 'Tradescantia zebrina', origin: 'Mexiko bis Kolumbien.', note: 'Silbrig gestreifte Blätter mit purpurner Unterseite; wächst rasant und lässt sich leicht vermehren.', L: 'tradescantia', vines: 8, vl: [0.35, 0.6], ll: [0.05, 0.07], sp: 0.04, pc: 0x6a3a6a, size: [0.5, 1.2], gift: 'Der Pflanzensaft kann bei Haustieren Hautreizungen auslösen.' });
SP({ ...HA, id: 'chlorophytum', fam: 'Asparagaceae', care: 'einfach', de: 'Grünlilie', bot: "Chlorophytum comosum 'Vittatum'", origin: 'Südliches und östliches Afrika.', note: 'Gestreifte Blattbüschel und an langen Ausläufern kleine Kindel, die man einfach abnehmen und einpflanzen kann.', habit: 'spider', L: 'chloro', size: [0.55, 0.9] });
SP({ ...HA, id: 'rhipsalis', fam: 'Cactaceae', care: 'einfach', de: 'Rutenkaktus', bot: 'Rhipsalis baccifera', origin: 'Tropisches Amerika – der einzige Kaktus, der auch in Afrika und Sri Lanka wild vorkommt.', note: 'Ein Kaktus ohne Stacheln, der wie grünes Lametta aus der Ampel fällt.', L: 'rhipsalis', vines: 12, vl: [0.45, 0.75], ll: [0.05, 0.07], sp: 0.015, vr: 0.002, pc: 0x6a9a4a, size: [0.4, 1.3], licht: 'Hell, ohne pralle Sonne.', giessen: 'Leicht feucht halten, zwischendurch antrocknen lassen – mehr als bei Wüstenkakteen.' });
SP({ ...HA, id: 'epiphyllum-anguliger', fam: 'Cactaceae', care: 'einfach', de: 'Fischgrätkaktus', bot: 'Disocactus anguliger (syn. Epiphyllum anguliger)', origin: 'Mexiko, epiphytisch in Wäldern.', note: 'Flache Zickzack-Sprosse wie Fischgräten; nachts öffnen sich große, duftende weiße Blüten.', habit: 'rosette', L: 'fishbone', n: 9, pl: [0, 0], pe: [80, 80], le: [-75, 20], ll: [0.3, 0.45], droop: 0.25, size: [0.5, 0.9], licht: 'Hell ohne pralle Sonne.' });
// ---- Große Pflanzen (place 'floor')
const BG = { sub: SUB.big, place: 'floor', pots: POTS_L, pot: PL };
SP({ ...BG, id: 'ficus-lyrata', fam: 'Moraceae', care: 'ficus', de: 'Geigenfeige', bot: 'Ficus lyrata', origin: 'Tropisches Westafrika (Kamerun bis Sierra Leone).', note: 'Große, geigenförmige Blätter mit welligem Rand. Gerade stehen lassen – sie ist eine kleine Diva.', habit: 'tree', L: 'lyrata', th: [1.1, 1.3], tr: 0.025, n: 22, from: 0.4, pl: 0.03, le: [0, 50], ll: [0.26, 0.36], droop: 0.1, size: [0.75, 1.65] });
SP({ ...BG, id: 'ficus-tineke', fam: 'Moraceae', care: 'ficus', de: 'Gummibaum „Tineke“', bot: "Ficus elastica 'Tineke'", origin: 'Nordostindien bis Indonesien (Wildart).', note: 'Ledrige Blätter mit cremeweißem Rand und rosa Mittelrippe; die neuen Blätter stecken in einer rosaroten Hülle.', habit: 'tree', L: 'tineke', th: [0.8, 1.0], trunks: 2, tr: 0.018, n: 12, from: 0.3, pl: 0.03, le: [20, 60], ll: [0.18, 0.24], droop: 0.05, fold: 0.15, size: [0.6, 1.3] });
SP({ ...BG, id: 'strelitzia-nicolai', fam: 'Strelitziaceae', care: 'tropisch', de: 'Baumstrelitzie', bot: 'Strelitzia nicolai', origin: 'Südafrika (Ostküste), Mosambik.', note: 'Riesige, bananenähnliche Blätter, die mit der Zeit dekorativ einreißen – das schützt sie in der Natur vor Sturm.', habit: 'rosette', L: 'paddle', n: 7, pl: [0.55, 0.85], pe: [72, 86], le: [40, 75], ll: [0.6, 0.8], pr: 0.014, pc: 0x5a7a4a, droop: 0.15, fold: 0.15, size: [1.0, 1.9] });
SP({ ...BG, id: 'strelitzia-reginae', fam: 'Strelitziaceae', care: 'tropisch', de: 'Paradiesvogelblume', bot: 'Strelitzia reginae', origin: 'Südafrika (Kapprovinz).', note: 'Die orange-blauen Blüten sehen aus wie Kraniche – braucht viel Licht und einen kühlen Winter (10–14 °C) zum Blühen.', habit: 'rosette', L: 'paddle', n: 9, pl: [0.3, 0.5], pe: [70, 85], le: [45, 75], ll: [0.3, 0.4], pr: 0.008, pc: 0x5a7a4a, birds: true, pot: [0.15, 0.24], size: [0.8, 1.15] });
SP({ ...BG, id: 'kentia', fam: 'Arecaceae', care: 'palme', de: 'Kentiapalme', bot: 'Howea forsteriana', origin: 'Lord-Howe-Insel (Australien) – und nur dort.', note: 'Die elegante Salonpalme der viktorianischen Zeit; kommt auch mit wenig Licht zurecht.', habit: 'rosette', L: 'kentia', n: 9, pl: [0.45, 0.75], pe: [62, 82], le: [15, 45], ll: [0.6, 0.78], pr: 0.008, pc: 0x5a6a3a, droop: 0.45, fold: 0, size: [1.2, 1.7] });
SP({ ...BG, id: 'dypsis', fam: 'Arecaceae', care: 'palme', de: 'Goldfruchtpalme', bot: 'Dypsis lutescens', origin: 'Madagaskar.', note: 'Buschige Palme mit goldgelben Stielen und frischgrünen Wedeln – bringt Urlaubsstimmung ins Zimmer.', habit: 'rosette', L: 'dypsis', n: 12, pl: [0.35, 0.6], pe: [65, 85], le: [20, 55], ll: [0.5, 0.65], pr: 0.008, pc: 0xc8b04a, droop: 0.4, fold: 0, size: [1.1, 1.6] });
SP({ ...BG, id: 'dracaena-marginata', fam: 'Asparagaceae', care: 'robust', de: 'Gerandeter Drachenbaum', bot: 'Dracaena marginata', origin: 'Madagaskar und Mauritius.', note: 'Schlanke Stämme mit Schöpfen aus schmalen, rot gerandeten Blättern.', habit: 'canes', L: 'marginata', canes: 3, ch: [0.6, 1.15], tr: 0.016, tc: 0x8a7a5a, tuftN: 18, te: [-20, 75], ll: [0.26, 0.36], droop: 0.25, lean: 0.15, size: [0.75, 1.65] });
SP({ ...BG, id: 'yucca', fam: 'Asparagaceae', care: 'robust', de: 'Riesen-Palmlilie', bot: 'Yucca gigantea (syn. Y. elephantipes)', origin: 'Mexiko und Mittelamerika.', note: 'Dicke, holzige Stämme mit Schöpfen aus schwertförmigen Blättern – im Sommer gern draußen.', habit: 'canes', L: 'yucca', canes: 3, ch: [0.4, 0.8], tr: 0.04, tc: 0x9a8a6a, taper: 0.9, tuftN: 20, te: [-10, 80], ll: [0.3, 0.42], droop: 0.12, size: [0.85, 1.4], licht: 'So hell wie möglich, gern mit Sonne.' });
SP({ ...BG, id: 'beaucarnea', fam: 'Asparagaceae', care: 'robust', de: 'Elefantenfuß', bot: 'Beaucarnea recurvata', origin: 'Südostmexiko.', note: 'Der dicke Stammfuß speichert Wasser; oben fällt ein Schopf grasartiger Blätter herab wie eine Frisur.', habit: 'canes', L: 'beaucarnea', canes: 1, ch: [0.55, 0.55], tr: 0.05, taper: 0.45, tc: 0x8a7458, bulb: 0.13, tuftN: 16, te: [-30, 60], ll: [0.35, 0.5], droop: 0.6, fold: 0, size: [0.8, 1.15], gift: 'Ungiftig für Menschen und Haustiere.', licht: 'Sehr hell bis sonnig.' });
SP({ ...BG, id: 'pachira', fam: 'Malvaceae', care: 'einfach', de: 'Glückskastanie', bot: 'Pachira aquatica', origin: 'Mittel- und Südamerika, in Sumpfwäldern.', note: 'Oft mit geflochtenem Stamm verkauft; die gefingerten Blätter bringen nach Feng-Shui Glück und Geld.', habit: 'tree', L: 'pachira', th: [0.9, 1.05], trunks: 3, lean: 0.03, tr: 0.016, tc: 0x8a8a5a, n: 9, from: 0.75, pl: 0.12, pe: 50, le: [0, 30], ll: [0.26, 0.32], droop: 0.1, fold: 0, size: [0.8, 1.45] });
SP({ ...BG, id: 'cereus', fam: 'Cactaceae', care: 'kaktus', de: 'Säulenkaktus', bot: 'Cereus repandus (syn. C. peruvianus)', origin: 'Karibik und nördliches Südamerika.', note: 'Bläulich bereifte, gerippte Säulen – wird zimmerhoch und bildet mit der Zeit Seitentriebe.', habit: 'cactus', ribs: 7, skin: 'cereus', cols: [[0, 0, 1.2, 0.07], [0.09, 0.04, 0.75, 0.055], [-0.07, -0.05, 0.55, 0.05]], pots: POTS_C, pot: [0.16, 0.2], size: [0.4, 1.45] });
// ---- Kakteen & Sukkulenten
const KS = { sub: SUB.kak, care: 'sukkulent', pots: POTS_C, pot: [0.06, 0.07] };
SP({ ...KS, id: 'echeveria-elegans', fam: 'Crassulaceae', de: 'Mexikanischer Schneeball', bot: 'Echeveria elegans', origin: 'Mexiko (Hidalgo).', note: 'Perfekte, bläulich bereifte Rosetten mit zartrosa Spitzen. Den Reif nicht abwischen – er schützt vor Sonne.', habit: 'succ', L: 'echeveria', n: 26, ll: [0.025, 0.055], size: [0.14, 0.1] });
SP({ ...KS, id: 'echeveria-perle', fam: 'Crassulaceae', de: 'Echeverie „Perle von Nürnberg“', bot: "Echeveria 'Perle von Nürnberg'", origin: 'Hybride, 1930 in Nürnberg gezüchtet (E. gibbiflora × E. elegans).', note: 'Rosetten in Altrosa und Lavendel – eine der schönsten Sukkulenten überhaupt.', habit: 'succ', L: 'perle', n: 24, ll: [0.03, 0.06], size: [0.15, 0.11] });
SP({ ...KS, id: 'haworthia', fam: 'Asphodelaceae', de: 'Zebra-Haworthie', bot: 'Haworthiopsis attenuata', origin: 'Südafrika (Ostkap).', note: 'Dunkelgrüne, spitze Blätter mit weißen Warzenbändern – mag es heller, aber nicht praller Sonne.', habit: 'succ', L: 'haworthia', n: 18, ll: [0.04, 0.07], e0: 35, e1: 82, droop: -0.05, fold: 0.45, size: [0.12, 0.12], licht: 'Hell, aber ohne pralle Mittagssonne.' });
SP({ ...KS, id: 'crassula-ovata', fam: 'Crassulaceae', de: 'Geldbaum', bot: 'Crassula ovata', origin: 'Südafrika und Mosambik.', note: 'Dicke, glänzende Blätter mit rotem Rand an einem knorrigen Stämmchen – ein Glücksbringer, der Jahrzehnte alt wird.', habit: 'canes', L: 'crassula', canes: 3, ch: [0.15, 0.26], tr: 0.012, tc: 0x7a6a4a, lean: 0.3, tuftN: 10, te: [10, 70], ll: [0.04, 0.055], droop: 0, fold: 0.3, pot: [0.08, 0.09], size: [0.28, 0.36], gift: 'Leicht giftig für Haustiere.' });
SP({ ...KS, id: 'mammillaria', fam: 'Cactaceae', care: 'kaktus', de: 'Warzenkaktus', bot: 'Mammillaria elongata', origin: 'Zentralmexiko.', note: 'Kleine, goldgelb bestachelte Säulchen, die dichte Polster bilden – im Frühling mit einem Kranz cremeweißer Blüten.', habit: 'cactus', ribs: 14, skin: 'mammi', cols: [[0, 0, 0.09, 0.022, 'ball'], [0.035, 0.02, 0.07, 0.02, 'ball'], [-0.03, 0.025, 0.06, 0.018, 'ball'], [0.01, -0.035, 0.075, 0.02, 'ball']], size: [0.13, 0.17] });
SP({ ...KS, id: 'opuntia-microdasys', fam: 'Cactaceae', care: 'kaktus', de: 'Hasenohrkaktus', bot: 'Opuntia microdasys', origin: 'Nordmexiko.', note: 'Die Ohren sehen flauschig aus – sind aber mit feinsten Widerhaken (Glochiden) besetzt. Nicht anfassen!', habit: 'cactus', cols: [[0, 0, 0.06, 0.1, 'pad'], [0.04, 0.0, 0.11, 0.3, 'pad'], [-0.035, 0.01, 0.1, -0.25, 'pad']], size: [0.18, 0.2] });
SP({ ...KS, id: 'gymnocalycium', fam: 'Cactaceae', care: 'kaktus', de: 'Erdbeerkaktus „Hibotan“', bot: "Gymnocalycium mihanovichii 'Hibotan'", origin: 'Paraguay (Wildart).', note: 'Die rote Kugel hat kein Blattgrün und lebt nur, weil sie auf eine grüne Unterlage gepfropft ist.', habit: 'cactus', ribs: 8, cols: [[0, 0, 0.07, 0.02], [0, 0, 0.09, 0.04, 'red']], size: [0.1, 0.15] });
SP({ ...KS, id: 'euphorbia-trigona', fam: 'Euphorbiaceae', care: 'kaktus', de: 'Afrikanischer Milchbaum', bot: "Euphorbia trigona 'Rubra'", origin: 'Zentralafrika (Gabun bis Kongo).', note: 'Kein Kaktus, sondern eine Wolfsmilch: dreikantige Säulen mit kleinen, weinroten Blättchen.', habit: 'cactus', ribs: 3, cols: [[0, 0, 0.55, 0.035], [0.05, 0.02, 0.4, 0.03], [-0.04, 0.03, 0.32, 0.028]], leaves: 'euphorbia', pot: [0.09, 0.11], size: [0.22, 0.68], gift: 'Giftig! Der weiße Milchsaft ist ätzend und reizt Haut und Augen stark – beim Umtopfen Handschuhe tragen.' });
SP({ ...KS, id: 'lithops', fam: 'Aizoaceae', care: 'kaktus', de: 'Lebende Steine', bot: 'Lithops spec.', origin: 'Namibia und Südafrika, zwischen Kieselsteinen.', note: 'Zwei verwachsene Blätter, die wie Kiesel aussehen. Im Frühling schieben sich neue Blätter aus dem Spalt – dann gar nicht gießen!', habit: 'lithops', size: [0.1, 0.1], giessen: 'Sehr wenig: nur im Spätsommer und Herbst gießen; während des Blattwechsels im Frühling völlig trocken halten.' });
SP({ ...KS, id: 'sedum-morganianum', fam: 'Crassulaceae', de: 'Eselsschwanz', bot: 'Sedum morganianum', origin: 'Südmexiko (Veracruz).', note: 'Dicht beblätterte Triebe hängen wie Zöpfe herab – die Blättchen fallen leicht ab, also wenig umstellen.', habit: 'trailing', L: 'sedum', vines: 7, vl: [0.2, 0.35], ll: [0.025, 0.03], sp: 0.01, vr: 0.004, fold: 0.5, pc: 0x8ab8a0, pot: [0.07, 0.08], size: [0.3, 0.4], hangs: true });
// ---- Farne
const FA = { sub: SUB.farn, care: 'farn', habit: 'rosette', pots: POTS_M, pot: PM };
SP({ ...FA, id: 'nephrolepis', fam: 'Nephrolepidaceae', de: 'Schwertfarn (Bostonfarn)', bot: "Nephrolepis exaltata 'Bostoniensis'", origin: 'Tropen weltweit (Wildart); die Sorte entstand um 1890 in Boston.', note: 'Üppige, überhängende Wedel – der Inbegriff des viktorianischen Farnzimmers.', L: 'nephrolepis', n: 18, pl: [0, 0], pe: [80, 80], le: [10, 70], ll: [0.38, 0.5], droop: 0.5, fold: 0, size: [0.7, 0.45] });
SP({ ...FA, id: 'asplenium-nidus', fam: 'Aspleniaceae', de: 'Nestfarn', bot: 'Asplenium nidus', origin: 'Tropisches Asien, Ostafrika, Australien und Polynesien.', note: 'Glänzende, ungeteilte Wedel bilden ein Nest, in dem sich in der Natur Laub als Nahrung sammelt.', L: 'asplenium', n: 12, pl: [0, 0], pe: [80, 80], le: [35, 75], ll: [0.32, 0.42], droop: 0.25, fold: 0.15, size: [0.55, 0.45] });
SP({ ...FA, id: 'platycerium', fam: 'Polypodiaceae', de: 'Geweihfarn (auf Holz)', bot: 'Platycerium bifurcatum', origin: 'Australien und Neuguinea, epiphytisch auf Bäumen.', note: 'Die braunen Mantelblätter umklammern das Brett, die silbrigen Geweihwedel ragen in den Raum. Zum Aufhängen an die Wand.', habit: 'platy', place: 'wall', size: [0.5, 0.55], giessen: 'Einmal pro Woche das Brett samt Moospolster 10 Minuten in Wasser tauchen; Mantelblätter nicht entfernen.', substrat: 'Auf Holz mit einem Polster aus Sphagnum-Moos.' });
SP({ ...FA, id: 'adiantum', fam: 'Pteridaceae', de: 'Frauenhaarfarn', bot: 'Adiantum raddianum', origin: 'Tropisches Südamerika.', note: 'Zarte, fächerförmige Blättchen an schwarzen, haarfeinen Stielen. Darf niemals austrocknen.', L: 'adiantum', n: 16, pl: [0, 0], pe: [80, 80], le: [20, 75], ll: [0.18, 0.24], droop: 0.25, fold: 0, pot: PS, pots: POTS_S, size: [0.36, 0.25] });
// ---- Orchideen & Luftpflanzen
const OR = { sub: SUB.orch };
SP({ ...OR, id: 'phalaenopsis', fam: 'Orchidaceae', care: 'orchidee', de: 'Schmetterlingsorchidee', bot: 'Phalaenopsis-Hybride', origin: 'Wildarten aus Südostasien, den Philippinen und Nordaustralien.', note: 'Blüht bis zu drei Monate lang. Nach der Blüte den Stiel über dem zweiten „Auge“ abschneiden – dann treibt sie oft neu.', habit: 'orchid', fl: 'phalflower', pots: POTS_O, pot: [0.065, 0.11], size: [0.3, 0.55] });
SP({ ...OR, id: 'phalaenopsis-rosa', fam: 'Orchidaceae', care: 'orchidee', de: 'Schmetterlingsorchidee rosa', bot: 'Phalaenopsis-Hybride', origin: 'Wildarten aus Südostasien und den Philippinen.', note: 'Zartrosa Blüten mit dunkler Lippe – jede Blüte hält wochenlang.', habit: 'orchid', fl: 'phalflower2', pots: POTS_O, pot: [0.065, 0.11], size: [0.3, 0.55] });
SP({ ...OR, id: 'guzmania', fam: 'Bromeliaceae', care: 'einfach', de: 'Guzmanie', bot: 'Guzmania lingulata', origin: 'Mittelamerika bis Brasilien, epiphytisch.', note: 'Der leuchtend rote Stern besteht aus Hochblättern und hält monatelang. Nach der Blüte bildet sie Kindel und stirbt langsam ab.', habit: 'rosette', L: 'guzmania', n: 14, pl: [0, 0], pe: [80, 80], le: [15, 60], ll: [0.22, 0.3], droop: 0.2, fold: 0.2, bract: true, pots: POTS_M, pot: PM, size: [0.5, 0.45], giessen: 'Etwas Wasser in den Blatttrichter geben, die Erde nur leicht feucht halten.' });
SP({ ...OR, id: 'tillandsia-ionantha', fam: 'Bromeliaceae', care: 'tillandsie', de: 'Luftpflanze „Ionantha“', bot: 'Tillandsia ionantha', origin: 'Mexiko bis Nicaragua, auf Bäumen und Felsen.', note: 'Klein, silbrig und vor der Blüte mit leuchtend roten Spitzen. Braucht keine Erde!', habit: 'tilla', L: 'tilla', n: 18, pots: POTS_T, size: [0.1, 0.1] });
SP({ ...OR, id: 'tillandsia-xerographica', fam: 'Bromeliaceae', care: 'tillandsie', de: 'Königin der Luftpflanzen', bot: 'Tillandsia xerographica', origin: 'Südmexiko, Guatemala, El Salvador – in trockenen Wäldern.', note: 'Silbrige, spiralig eingerollte Blätter wie eine Skulptur; verträgt mehr Sonne als andere Tillandsien.', habit: 'tilla', L: 'xero', n: 16, curl: true, pots: POTS_T, size: [0.2, 0.14] });

// ================================================================ Zusatz-Wuchsformen
const HABITS = {
  rosette: (b, s, top, r) => {
    rosette(b, s, top, r);
    if (s.bract) leaf(b, 'bract', new V3(0, top + 0.06, 0), 0, rad(88), 0.16, { droop: 0, fold: 0 });
    if (s.birds) for (let i = 0; i < 2; i++) leaf(b, 'strelitzia-fl', new V3(0.05 - i * 0.1, top + 0.65 + i * 0.1, 0.03), -Math.PI / 2 + i * 1.5, rad(88), 0.2, { droop: 0, fold: 0 });
    if (s.stripes) { /* Zebra-Stiele: helle Grundfarbe reicht in der Ferne */ }
  },
  climber, canes, tree: (b, s, top, r) => tree(b, s, top, r),
  trailing: (b, s, top, r, x) => trailing(b, s, top, r, x.rimR, x.hang),
  succ: (b, s, top, r) => succRosette(b, s, top, r),
  cactus: (b, s, top, r) => {
    cactus(b, s, top, r);
    if (s.leaves) for (const [x, z, h] of s.cols) for (let k = 0; k < 4; k++) leaf(b, s.leaves, new V3(x, top + h * (0.95 - k * 0.07), z), k * 1.7, rad(30), 0.03, { droop: 0, fold: 0.2 });
  },
  shingle: (b, s, top, r) => {          // Monstera dubia: Blätter flach an einem Brett
    T.compose(PV.set(0, top + 0.25, -0.03), Q.identity(), SV.set(0.14, 0.52, 0.015)); b.add(boxU(), MAT.misc(), T);
    for (let i = 0; i < (s.n ?? 10); i++) { const y = top + 0.04 + i * 0.045, x = (i % 2 ? 0.03 : -0.03); leaf(b, s.L, new V3(x, y, -0.018), -Math.PI / 2 + (i % 2 ? 0.15 : -0.15), rad(84), 0.075 + i * 0.003, { droop: -0.05, fold: 0, roll: (i % 2 ? -0.5 : 0.5) }); }
  },
  oxalis: (b, s, top, r) => {
    for (let i = 0; i < (s.n ?? 12); i++) {
      const az = i * GA, base = new V3(Math.cos(az) * 0.01, top, Math.sin(az) * 0.01), tip = base.clone().add(dir(az, rad(55 + r() * 30)).multiplyScalar(0.12 + r() * 0.08));
      rod(b, base, tip, 0.002, 0.0015, 0x7a3a5a, 3);
      for (let k = 0; k < 3; k++) leaf(b, 'oxalis', tip, az + k * 2.094, rad(5 + r() * 20), 0.04, { droop: -0.05, fold: 0.3 });
    }
    for (let i = 0; i < 5; i++) { const az = i * 1.3, p = new V3(Math.cos(az) * 0.05, top + 0.2 + r() * 0.04, Math.sin(az) * 0.05); put(b, sphU(6, 4), MAT.vcol(), p.x, p.y, p.z, 0.008, 0.008, 0.008, 0xf2c8d8); }
  },
  spider: (b, s, top, r, x) => {        // Grünlilie: Blattbüschel + Ausläufer mit Kindeln
    rosette(b, { L: s.L, n: 10, pl: [0, 0], pe: [80, 80], le: [10, 60], ll: [0.3, 0.42], droop: 0.45, fold: 0 }, top, r);
    for (let i = 0; i < 5; i++) {
      const az = i * 1.25 + 0.4, pts = [new V3(0, top + 0.02, 0)];
      for (let t = 1; t <= 8; t++) pts.push(new V3(Math.cos(az) * (x.rimR + t * 0.03), top + 0.05 - t * t * 0.012 - (x.hang ? t * 0.05 : 0), Math.sin(az) * (x.rimR + t * 0.03)));
      vine(b, pts, 0.002, 0.0015, 0xc8d0a0, 3);
      const end = pts[pts.length - 1];
      for (let k = 0; k < 5; k++) leaf(b, 'chloro', end, k * 1.3, rad(20 + k * 10), 0.1, { droop: 0.4, fold: 0 });
    }
  },
  orchid: (b, s, top, r) => {
    for (let i = 0; i < 4; i++) leaf(b, 'phalleaf', new V3(0, top + 0.005, 0), i * 1.6 + 0.3, rad(10 + i * 6), 0.15 + (i % 2) * 0.03, { droop: 0.15, fold: 0.25 });
    for (let k = 0; k < 2; k++) {        // Blütenrispe an einem Stab
      const az = 0.9 + k * 2.6, pts = [];
      for (let t = 0; t <= 6; t++) { const u = t / 6; pts.push(new V3(Math.cos(az) * u * u * 0.12, top + 0.02 + u * 0.38 - u * u * 0.06, Math.sin(az) * u * u * 0.12)); }
      vine(b, pts, 0.0035, 0.0025, 0x5a6a3a, 4);
      if (!k) rod(b, new V3(0.01, top - 0.04, 0), new V3(0.01, top + 0.32, 0), 0.002, 0.002, 0x6a5a3a, 3);
      for (let f = 0; f < 6; f++) { const p = pts[3 + Math.floor(f / 2)].clone().lerp(pts[Math.min(6, 4 + Math.floor(f / 2))], (f % 2) * 0.5); leaf(b, s.fl, p.add(new V3(0, -0.02, 0)), az + Math.PI + (f % 2 ? 0.3 : -0.3), rad(88), 0.075, { droop: 0, fold: 0.15 }); }
    }
    for (let i = 0; i < 3; i++) rod(b, new V3(0, top + 0.02, 0), new V3(Math.cos(i * 2) * 0.09, top - 0.02 + i * 0.02, Math.sin(i * 2) * 0.09), 0.004, 0.003, 0xb8c8b0, 4);
  },
  tilla: (b, s, top, r) => {
    for (let i = 0; i < (s.n ?? 16); i++) { const az = i * GA, el = rad(lerp(15, 80, (i % 6) / 5)); leaf(b, s.L, new V3(0, top, 0), az, el, (s.curl ? 0.13 : 0.07) * (0.7 + r() * 0.4), { droop: s.curl ? 0.8 : 0.25, fold: 0.3 }); }
  },
  lithops: (b, s, top) => {
    for (const [x, z] of [[-0.018, 0], [0.02, 0.01], [0, -0.022]]) for (const sd of [-1, 1]) put(b, sphU(10, 6), MAT.vcol(), x + sd * 0.007, top + 0.005, z, 0.011, 0.016, 0.014, sd > 0 ? 0xa89a8a : 0x9a8c7c);
    put(b, gravelDisc(), MAT.misc(), 0, top + 0.001, 0, 0.05, 1, 0.05);
  },
  platy: (b) => {                       // Wandobjekt: Brett mit Moospolster, Mantel- und Geweihwedeln
    T.compose(PV.set(0, 0, 0.01), Q.identity(), SV.set(0.3, 0.38, 0.02)); b.add(miscGeo('brett', 'holz', () => new THREE.BoxGeometry(1, 1, 1)), MAT.misc(), T);
    put(b, miscGeo('mooskissen', 'sphagnum', () => new THREE.SphereGeometry(1, 10, 8)), MAT.misc(), 0, 0, 0.04, 0.11, 0.11, 0.04);
    for (let k = 0; k < 2; k++) { T.compose(PV.set(0, 0.02 - k * 0.02, 0.025 + k * 0.012), Q.setFromEuler(new THREE.Euler(0, 0, k)), SV.set(0.28 - k * 0.06, 0.28 - k * 0.06, 0.28)); b.add(leafGeo('platyshield', 0, 0), MAT.leaf('gloss'), T); }
    for (let i = 0; i < 7; i++) leaf(b, 'antler', new V3(0, 0, 0.06), Math.PI / 2 + (i - 3) * 0.32, rad(-40 + (i % 3) * 25), 0.38 + (i % 2) * 0.08, { droop: 0.2, fold: 0.1 });
  },
};

// Hängepflanzen: Ursprung = Deckenhaken; Topf hängt an Kordeln darunter
function hangingParts(b, v, r, h, L) {
  const P = POT[v.id] || POT['ampel-creme'];
  put(b, torU(0.18, Math.PI * 2, 12), MAT.metal(), 0, -0.03, 0, 0.022, 0.022, 0.022, 0xc9a14a);
  const leather = v.id === 'haenge-weiss', brass = v.id === 'haenge-messing';
  const cords = leather ? 3 : 4, col = leather ? 0x7a4a2a : brass ? 0xc9a14a : 0xece4d2;
  const top = new V3(0, -0.05, 0);
  for (let k = 0; k < cords; k++) {
    const a = (k / cords) * Math.PI * 2;
    const rim = new V3(Math.cos(a) * r * 0.98, -L + h * 0.75, Math.sin(a) * r * 0.98);
    rod(b, top, rim, leather ? 0.006 : 0.003, leather ? 0.006 : 0.003, col, 4, brass ? MAT.metal() : MAT.vcol());
    if (!leather && !brass) { put(b, sphU(6, 4), MAT.vcol(), rim.x * 0.55, -L * 0.45, rim.z * 0.55, 0.009, 0.012, 0.009, col); rod(b, rim, new V3(Math.cos(a) * r * 0.5, -L - 0.02, Math.sin(a) * r * 0.5), 0.003, 0.003, col, 4); }
  }
  if (!leather && !brass) { put(b, sphU(8, 6), MAT.vcol(), 0, -L - 0.03, 0, 0.018, 0.02, 0.018, col); for (let i = 0; i < 8; i++) rod(b, new V3(0, -L - 0.04, 0), new V3((i - 3.5) * 0.004, -L - 0.2, (i % 2) * 0.004), 0.0015, 0.0015, col, 3); }
  b.push(new THREE.Matrix4().makeTranslation(0, -L, 0));
  const soil = potPrim(b, P.shape, P.look, P.hex, r, h);
  b.pop();
  return soil - L;
}

// Eine Art in einen Bake zeichnen (Ursprung: Topfmitte unten, bei Ampeln der Haken)
function drawSpecies(b, s, v, seedOff = 0) {
  const r = mulberry(s.id.length * 977 + s.id.charCodeAt(0) * 31 + seedOff);
  const [pr, ph] = s.pot ?? PM;
  if (s.habit === 'platy') { HABITS.platy(b, s); return; }
  if (s.place === 'ceiling') {
    const L = s.hangL ?? 0.5;
    const top = hangingParts(b, v, pr, ph, L);
    HABITS[s.habit](b, s, top, r, { rimR: pr, hang: 0.25 });
    return;
  }
  let top;
  if (s.habit === 'tilla') top = holder(b, v);
  else top = pot(b, v, pr, ph);
  HABITS[s.habit](b, s, top, r, { rimR: pr, hang: 0 });
}
// Halter für Luftpflanzen; liefert Auflagehöhe
function holder(b, v) {
  if (v.id === 'muschel') { put(b, sphU(12, 6), MAT.gloss(), 0, 0.012, 0, 0.07, 0.022, 0.055, 0xf2e6e0); return 0.03; }
  if (v.id === 'glaskugel') { put(b, sphU(16, 12), MAT.glass(), 0, 0.075, 0, 0.075); put(b, gravelDisc(), MAT.misc(), 0, 0.02, 0, 0.05, 1, 0.05); return 0.025; }
  if (v.id === 'treibholz') { T.compose(PV.set(0, 0.02, 0), Q.setFromEuler(new THREE.Euler(0, 0.3, Math.PI / 2)), SV.set(0.025, 0.2, 0.02)); b.add(cylU(7, 0.7), MAT.vcol(), T, 0x9a8470); return 0.04; }
  put(b, torU(0.06, Math.PI * 2, 20), MAT.metal(), 0, 0.06, 0, 0.06, 0.06, 0.06, 0xc9a14a);
  T.compose(PV.set(0, 0.0, 0), Q.identity(), SV.set(0.05, 0.006, 0.05)); b.add(cylC(16), MAT.metal(), T, 0xc9a14a);
  return 0.03;
}

// ================================================================ Töpfe, Erde, Dünger, Gießkannen (Zubehör)
function sack(b, cell, w, h, d, hex) {
  T.compose(PV.set(0, h * 0.46, 0), Q.identity(), SV.set(w, h * 0.92, d)); b.add(geo('sackbody', () => new THREE.SphereGeometry(0.5, 12, 10).translate(0, 0, 0).scale(1, 1, 1)), MAT.vcol(), T, hex);
  T.compose(PV.set(0, h * 0.46, 0), Q.identity(), SV.set(w * 0.98, h * 0.88, d * 0.9)); b.add(boxU(), MAT.vcol(), T, hex);
  T.compose(PV.set(0, h * 0.95, 0), Q.identity(), SV.set(w * 0.94, h * 0.08, d * 0.25)); b.add(boxU(), MAT.vcol(), T, hex);
  T.compose(PV.set(0, h * 0.5, d * 0.455), Q.identity(), SV.set(w * 0.8, w * 0.8, 1)); b.add(miscGeo('labelq', cell, () => new THREE.PlaneGeometry(1, 1)), MAT.misc(), T);
}
function jar(b, cell, lab, r, h, lid = 0xb8946a) {
  T.compose(PV.set(0, 0.003, 0), Q.identity(), SV.set(r * 0.94, h * 0.8, r * 0.94)); b.add(miscGeo('jarfill', cell, () => new THREE.CylinderGeometry(1, 1, 1, 16).translate(0, 0.5, 0)), MAT.misc(), T);
  put(b, cylC(16), MAT.glass(), 0, 0, 0, r, h, r);
  put(b, cylC(16), MAT.vcol(), 0, h, 0, r * 1.02, h * 0.1, r * 1.02, lid);
  if (lab) { T.compose(PV.set(0, h * 0.42, 0), Q.identity(), SV.set(r * 1.01, h * 0.35, r * 1.01)); b.add(miscGeo('jarlab', lab, () => new THREE.CylinderGeometry(1, 1, 1, 16, 1, true, -Math.PI * 0.35, Math.PI * 0.7)), MAT.misc(), T); }
}
function bottle(b, cell, hex, r, h, cap = 0x2a2a2a) {
  const g = geo('bottle', () => new THREE.LatheGeometry([[0, 0], [0.95, 0], [1, 0.04], [1, 0.7], [0.8, 0.82], [0.4, 0.9], [0.38, 1], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 18));
  put(b, g, MAT.gloss(), 0, 0, 0, r, h, r, hex);
  put(b, cylC(12), MAT.vcol(), 0, h * 0.98, 0, r * 0.42, h * 0.12, r * 0.42, cap);
  T.compose(PV.set(0, h * 0.18, 0), Q.identity(), SV.set(r * 1.01, h * 0.45, r * 1.01)); b.add(miscGeo('botlab', cell, () => new THREE.CylinderGeometry(1, 1, 1, 18, 1, true, -Math.PI * 0.5, Math.PI).translate(0, 0.5, 0)), MAT.misc(), T);
}
// Gießkannen: Körper (Drehkörper), Tülle (Stäbe), Henkel (Torusbogen)
function can(b, kind, hex) {
  const m = kind === 'plastik' || kind === 'emaille' ? MAT.gloss() : kind === 'keramik' ? MAT.gloss() : MAT.metal();
  const shell = (key, prof, rr, hh, y0 = 0) => put(b, geo('can' + key, () => new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 22)), m, 0, y0, 0, rr, hh, rr, hex);
  if (kind === 'messing' || kind === 'kupfer') {         // Zimmergießkanne mit langem, dünnem Ausguss
    shell('ovo', [[0, 0], [0.75, 0], [1, 0.3], [0.95, 0.65], [0.6, 0.92], [0.35, 1], [0, 1]], 0.07, 0.15);
    rod(b, new V3(0.05, 0.04, 0), new V3(0.3, 0.2, 0), 0.008, 0.004, hex, 6, m);
    put(b, torU(0.12, Math.PI * 1.1, 12), m, -0.045, 0.12, 0, 0.055, 0.055, 0.055, hex, 0);
    put(b, cylC(10), m, 0, 0.148, 0, 0.02, 0.01, 0.02, hex);
  } else if (kind === 'emaille') {
    shell('emaille', [[0, 0], [1, 0], [1, 0.75], [0.8, 0.95], [0.3, 1], [0, 1]], 0.08, 0.2);
    rod(b, new V3(0.06, 0.03, 0), new V3(0.2, 0.2, 0), 0.012, 0.008, hex, 6, m);
    put(b, cylC(10), m, 0.205, 0.2, 0, 0.02, 0.008, 0.02, 0xf4f0e6);
    T.compose(PV.set(-0.01, 0.19, 0), Q.identity(), SV.set(0.065, 0.07, 0.065)); b.add(torU(0.12, Math.PI, 12), m, T, 0x2a3a5a);
  } else if (kind === 'zink') {
    shell('zink', [[0, 0], [1, 0], [0.95, 0.85], [0.92, 1], [0, 1]], 0.11, 0.24);
    rod(b, new V3(0.08, 0.04, 0), new V3(0.32, 0.3, 0), 0.014, 0.01, hex, 6, m);
    put(b, geo('rose', () => new THREE.CylinderGeometry(1, 0.4, 1, 12)), m, 0.33, 0.31, 0, 0.035, 0.03, 0.035, hex);
    T.compose(PV.set(0, 0.24, 0), Q.identity(), SV.set(0.09, 0.09, 0.09)); b.add(torU(0.1, Math.PI, 12), m, T, hex);
  } else if (kind === 'plastik') {
    shell('plastik', [[0, 0], [0.9, 0], [1, 0.5], [0.9, 0.9], [0.4, 1], [0, 1]], 0.085, 0.18);
    rod(b, new V3(0.06, 0.03, 0), new V3(0.24, 0.17, 0), 0.01, 0.007, hex, 6, m);
    T.compose(PV.set(-0.02, 0.16, 0), Q.identity(), SV.set(0.06, 0.06, 0.06)); b.add(torU(0.18, Math.PI, 12), m, T, hex);
  } else if (kind === 'spray') {                          // Glas-Sprühflasche mit Messingkopf
    put(b, geo('sprayglass', () => new THREE.LatheGeometry([[0, 0], [1, 0], [1, 0.7], [0.5, 0.85], [0.35, 1], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 18)), MAT.glass(), 0, 0, 0, 0.04, 0.16, 0.04);
    put(b, cylC(12), MAT.misc(), 0, 0.005, 0, 0.037, 0.1, 0.037);
    put(b, cylC(10), MAT.metal(), 0, 0.16, 0, 0.016, 0.04, 0.016, hex);
    T.compose(PV.set(0.012, 0.19, 0), Q.identity(), SV.set(0.04, 0.02, 0.02)); b.add(boxU(), MAT.metal(), T, hex);
    rod(b, new V3(0, 0.17, 0), new V3(-0.02, 0.15, 0), 0.006, 0.006, hex, 4, MAT.metal());
  } else if (kind === 'keramik') {                        // kleines Keramik-Gießkännchen
    shell('kera', [[0, 0], [0.8, 0], [1, 0.4], [0.85, 0.85], [0.5, 1], [0, 1]], 0.06, 0.11);
    rod(b, new V3(0.04, 0.03, 0), new V3(0.12, 0.11, 0), 0.008, 0.005, hex, 6, m);
    T.compose(PV.set(-0.06, 0.06, 0), Q.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), SV.set(0.03, 0.03, 0.03)); b.add(torU(0.2, Math.PI, 10), m, T, hex);
  }
}

// ================================================================ Produkte
export const PLANTS = [];
const CAT = 'Pflanzen';
const careOf = (s) => {
  const c = { ...CARE[s.care] };
  for (const k of ['licht', 'giessen', 'feuchte', 'substrat', 'temp', 'gift', 'extra']) if (s[k]) c[k] = s[k];
  return c;
};
const dimsOf = (s) => {
  const [w, h] = s.size ?? [0.3, 0.3];
  if (s.place === 'ceiling') return { w, d: w, h: (s.hangL ?? 0.5) + h * 0.6, top: null };
  if (s.place === 'wall') return { w, d: 0.25, h, top: null, wallY: 1.6 };
  return { w, d: w, h, top: null };
};
for (const s of SPECIES) {
  PLANTS.push({
    id: 'pfl-' + s.id, kind: 'object', cat: CAT, sub: s.sub, name: s.de, style: [s.bot], scale: 1,
    place: s.place ?? 'top', variants: s.pots, rare: !!s.rare, hangs: !!s.hangs,
    info: { bot: s.bot, de: s.de, fam: FAM[s.fam] ?? s.fam, origin: s.origin, note: s.note, care: careOf(s), leaf: s.L || (s.habit === 'cactus' ? null : null) },
    build: (v) => { const b = new Bake(); drawSpecies(b, s, v); return b.group(dimsOf(s)); },
    draw: (b, v, seed) => drawSpecies(b, s, v, seed),
    dims: dimsOf(s),
  });
}
// Zubehör-Produkte: draw(b, v) zeichnet in einen Bake
const ACC = (o) => {
  const p = { kind: 'object', cat: CAT, style: [], scale: 1, place: 'top', ...o };
  p.build = (v) => { const b = new Bake(); o.draw(b, v); return b.group(o.dims); };
  p.draw = (b, v) => o.draw(b, v);
  PLANTS.push(p);
  return p;
};
const colors = (...list) => list.map(([id, name, hex, look]) => ({ id, name, hex, look }));
const GLAZE = colors(['creme', 'Creme', 0xf0e8d6, 'gl'], ['salbei', 'Salbei', 0xa9b89e, 'gl'], ['rosa', 'Altrosa', 0xe8b4b8, 'gl'], ['flaschengruen', 'Flaschengrün', 0x2f5a46, 'gl'], ['nachtblau', 'Nachtblau', 0x283a5a, 'gl'], ['senf', 'Senfgelb', 0xd2a24a, 'gl'], ['bordeaux', 'Bordeaux', 0x6e2232, 'gl'], ['lavendel', 'Lavendel', 0xc7b8dc, 'gl'], ['weiss', 'Weiß', 0xf5f3ee, 'gl'], ['schwarz', 'Schwarz', 0x2b2a28, 'gl'], ['petrol', 'Petrol', 0x2a5a62, 'gl'], ['terrakottarot', 'Ziegelrot', 0xa8442e, 'gl']);
const TERRA = colors(['natur', 'Terrakotta natur', 0xb8643f, 'terrakotta'], ['gekalkt', 'Terrakotta gekalkt', 0xd8c4b0, 'kalk'], ['weiss', 'Weiß gestrichen', 0xf3f1ec, 'mt'], ['salbei', 'Salbei gestrichen', 0xa9b89e, 'mt'], ['rosa', 'Rosé gestrichen', 0xe8c4c4, 'mt'], ['schwarz', 'Schwarz gestrichen', 0x2b2a28, 'mt']);
const MATTE = colors(['weiss', 'Weiß matt', 0xf3f1ec, 'mt'], ['sand', 'Sand', 0xd8c8a8, 'mt'], ['grau', 'Steingrau', 0x8a8884, 'mt'], ['anthrazit', 'Anthrazit', 0x3a3a3a, 'mt'], ['salbei', 'Salbei matt', 0x9aaa90, 'mt'], ['rosa', 'Puderrosa matt', 0xe2c0bc, 'mt'], ['terrakotta', 'Terrakotta matt', 0xb86a4a, 'mt']);
const potDims = (r, h, s = 'klassik') => ({ w: r * 2.1, d: r * 2.1, h: h * (POT_SHAPES[s].feet ? 1.1 : 1), top: h * POT_SHAPES[s].soil });
const POTPROD = (id, name, shape, r, h, variants, o = {}) => ACC({
  id: 'topf-' + id, sub: 'Töpfe', name, variants, dims: potDims(r, h, shape), place: o.place ?? 'top', ...o,
  draw: (b, v) => potPrim(b, shape, v.look, v.hex, r, h),
});
POTPROD('terrakotta-s', 'Terrakottatopf klassisch, klein (Ø 12 cm)', 'klassik', 0.06, 0.11, TERRA);
POTPROD('terrakotta-m', 'Terrakottatopf klassisch, mittel (Ø 20 cm)', 'klassik', 0.1, 0.18, TERRA);
POTPROD('terrakotta-l', 'Terrakottatopf klassisch, groß (Ø 36 cm)', 'klassik', 0.18, 0.32, TERRA, { place: 'floor' });
POTPROD('bauchig', 'Glasierter Topf „Bauchig“', 'bauch', 0.1, 0.17, GLAZE);
POTPROD('rillen-s', 'Rillentopf klein', 'gerillt', 0.065, 0.11, GLAZE);
POTPROD('rillen-l', 'Rillentopf groß', 'gerillt', 0.16, 0.28, GLAZE, { place: 'floor' });
POTPROD('gesicht', 'Gesichtstopf „Mademoiselle“', 'kugel', 0.085, 0.14, colors(['creme', 'Creme', 0xf3ece0, 'gesicht']));
POTPROD('fuesschen', 'Topf auf Füßchen', 'fuss', 0.08, 0.13, GLAZE);
POTPROD('zylinder', 'Zylinder-Übertopf modern', 'zylinder', 0.09, 0.17, [...GLAZE.slice(0, 6), ...MATTE]);
POTPROD('muster', 'Keramiktopf mit Muster', 'zylinder', 0.08, 0.14, colors(['punkte', 'Rosa Pünktchen', 0xefc4c4, 'punkte'], ['terrazzo', 'Terrazzo', 0xece6da, 'terrazzo'], ['streifen', 'Schwarz-Weiß gestreift', 0xf2f0ea, 'streifen'], ['karo', 'Rosé kariert', 0xf4e4e2, 'karo'], ['blumen', 'Bemalte Blumen', 0xf2ead8, 'blumen'], ['delft', 'Delfter Blau', 0xdfe6f0, 'delft']));
POTPROD('kugel', 'Kugeltopf', 'kugel', 0.09, 0.14, GLAZE);
POTPROD('konisch', 'Konischer Topf „Atelier“', 'konisch', 0.1, 0.16, [...MATTE, ...colors(['beton', 'Beton', 0x9a9894, 'beton'])]);
POTPROD('schale', 'Pflanzschale niedrig (für Sukkulenten)', 'schale', 0.13, 0.08, [...TERRA.slice(0, 2), ...GLAZE.slice(0, 5), ...colors(['beton', 'Beton', 0x9a9894, 'beton'])]);
POTPROD('messing', 'Übertopf aus Messing', 'zylinder', 0.1, 0.16, colors(['messing', 'Messing', 0xc9a14a, 'me'], ['kupfer', 'Kupfer', 0xb87333, 'me'], ['silber', 'Silber', 0xc8ccd0, 'me'], ['gold', 'Gold', 0xd8b04a, 'me'], ['bronze', 'Bronze', 0x8a6a3a, 'me']));
POTPROD('korb', 'Pflanzkorb aus Seegras', 'korb', 0.17, 0.3, colors(['natur', 'Seegras natur', 0xc8a874, 'korb']), { place: 'floor' });
POTPROD('beton-kuebel', 'Bodenkübel Beton, groß', 'konisch', 0.2, 0.38, [...colors(['beton', 'Beton', 0x9a9894, 'beton']), ...MATTE.slice(0, 4)], { place: 'floor' });
ACC({
  id: 'topf-ampel', sub: 'Töpfe', name: 'Makramee-Ampel mit Keramiktopf', place: 'ceiling', dims: { w: 0.25, d: 0.25, h: 0.75, top: null },
  variants: colors(['creme', 'Creme', 0xece4d2, 'gl'], ['rosa', 'Altrosa', 0xe8b4b8, 'gl'], ['salbei', 'Salbei', 0xa9b89e, 'gl'], ['terrakotta', 'Terrakotta', 0xb8643f, 'terrakotta']),
  draw: (b, v) => { const map = { creme: 'ampel-creme', rosa: 'ampel-rosa', salbei: 'ampel-salbei', terrakotta: 'ampel-terrakotta' }; hangingParts(b, POT[map[v.id]], 0.09, 0.12, 0.5); },
});
ACC({
  id: 'topf-haenge', sub: 'Töpfe', name: 'Hängetopf Keramik mit Lederband', place: 'ceiling', dims: { w: 0.22, d: 0.22, h: 0.65, top: null },
  variants: colors(['weiss', 'Weiß', 0xf5f3ee, 'mt']), draw: (b, v) => hangingParts(b, POT['haenge-weiss'], 0.09, 0.12, 0.5),
});
ACC({
  id: 'vermehrungsstation', sub: 'Töpfe', name: 'Vermehrungsstation (Reagenzgläser auf Holz)', dims: { w: 0.3, d: 0.1, h: 0.24, top: null },
  variants: colors(['eiche', 'Eiche', 0xb8905e], ['nussbaum', 'Nussbaum', 0x6a4a30], ['schwarz', 'Schwarz', 0x2b2a28]),
  draw: (b, v) => {
    T.compose(PV.set(0, 0.01, 0), Q.identity(), SV.set(0.3, 0.02, 0.09)); b.add(boxU(), MAT.vcol(), T, v.hex);
    for (const sx of [-0.13, 0.13]) { T.compose(PV.set(sx, 0.12, 0), Q.identity(), SV.set(0.02, 0.2, 0.04)); b.add(boxU(), MAT.vcol(), T, v.hex); }
    T.compose(PV.set(0, 0.18, 0), Q.identity(), SV.set(0.28, 0.02, 0.06)); b.add(boxU(), MAT.vcol(), T, v.hex);
    for (let i = 0; i < 3; i++) {
      const x = -0.08 + i * 0.08;
      put(b, cylC(10), MAT.glass(), x, 0.03, 0, 0.016, 0.17, 0.016);
      put(b, cylC(10), MAT.gloss(), x, 0.03, 0, 0.014, 0.09, 0.014, 0xd8ecec);
      const r = mulberry(i + 3);
      for (let k = 0; k < 2; k++) leaf(b, ['adansonii', 'epipremnum', 'pilea'][i], new V3(x, 0.2, 0), k * 2.5 + r(), rad(40 + r() * 30), 0.06, { droop: 0.1 });
    }
  },
});
// Erde & Substrate
const SUBST = (id, name, cell, gran, o = {}) => ACC({
  id: 'erde-' + id, sub: 'Erde & Substrate', name, place: o.place ?? 'floor', info: o.info,
  variants: o.jar ? colors(['glas', 'Vorratsglas', 0xdfeef0]) : colors(['sack', o.size ?? 'Sack', o.hex ?? 0xc8a878]),
  dims: o.jar ? { w: 0.16, d: 0.16, h: 0.26, top: null } : { w: o.w ?? 0.36, d: 0.16, h: o.h ?? 0.46, top: null },
  draw: (b) => (o.jar ? jar(b, gran, null, 0.075, 0.24) : sack(b, cell, o.w ?? 0.36, o.h ?? 0.46, 0.16, o.hex ?? 0xc8a878)),
});
const sinfo = (what, use, tip) => ({ kind: 'supply', what, use, tip });
SUBST('blumenerde', 'Blumenerde, torffrei (10 l)', 'l-erde', 'erde', { info: sinfo('Humose, torffreie Universalerde aus Kompost, Holz- und Kokosfasern.', 'Für die meisten Grünpflanzen; für Aronstabgewächse mit Rinde und Perlite auflockern.', 'Torffrei schützt Moore – Moore speichern enorm viel CO₂.') });
SUBST('kakteenerde', 'Kakteenerde (5 l)', 'l-kakteen', 'mineral', { h: 0.38, w: 0.3, hex: 0xd8b088, info: sinfo('Durchlässige Mischung mit hohem Anteil an Sand, Bims und Lava.', 'Kakteen, Sukkulenten, Lebende Steine, Bogenhanf.', 'Staunässe ist der häufigste Grund, warum Kakteen eingehen.') });
SUBST('orchideen', 'Orchideensubstrat (5 l)', 'l-orchidee', 'rinde', { h: 0.38, w: 0.3, hex: 0xd8b0b8, info: sinfo('Grobe Pinienrinde, manchmal mit etwas Sphagnum und Holzkohle.', 'Phalaenopsis und andere epiphytische Orchideen, als Zuschlag für Anthurien.', 'Alle 2–3 Jahre erneuern – zersetzte Rinde wird matschig und erstickt die Wurzeln.') });
SUBST('pon', 'PON – mineralisches Granulat (6 l)', 'l-pon', 'pon', { hex: 0xa8b8c8, info: sinfo('Mineralische Mischung aus Bims, Lava und Zeolith, oft mit Langzeitdünger.', 'Für fast alle Zimmerpflanzen, besonders Alocasien und Anthurien. Ideal mit Wasserstandsanzeiger.', 'Erde vor dem Umpflanzen gründlich von den Wurzeln spülen.') });
SUBST('mineral', 'Mineralisches Substrat (5 l)', 'l-mineral', 'mineral', { h: 0.4, w: 0.32, hex: 0xb0aca4, info: sinfo('Bims, Lava und Zeolith ohne organische Anteile – strukturstabil, verrottet nicht.', 'Sukkulenten, Kakteen, Hoyas; als Zuschlag für jede Erde, die luftiger werden soll.', 'Speichert Wasser in den Poren, lässt aber trotzdem Luft an die Wurzeln.') });
SUBST('pinienrinde', 'Pinienrinde fein (5 l)', 'l-rinde', 'rinde', { h: 0.4, w: 0.32, hex: 0xb88a5a, info: sinfo('Fein gehackte Rinde der Seekiefer (Pinus pinaster), 8–15 mm.', 'Lockert Aroid-Mischungen auf, Grundlage für Orchideensubstrat.', 'Vorher kurz wässern – trockene Rinde nimmt anfangs schlecht Wasser auf.') });
SUBST('perlite', 'Perlite (10 l)', 'l-perlite', 'perlite', { hex: 0xe8e6e0, info: sinfo('Aufgeschäumtes Vulkangestein: federleicht, weiß, steril.', '20–30 % unter die Erde gemischt verhindert es Verdichtung und Staunässe; auch zum Bewurzeln von Stecklingen.', 'Beim Umfüllen leicht anfeuchten, damit es nicht staubt.') });
SUBST('wurmhumus', 'Wurmhumus (3 l)', 'l-humus', 'humus', { h: 0.34, w: 0.28, hex: 0x8a6a4a, info: sinfo('Ausscheidungen von Kompostwürmern – feinkrümelig, nährstoffreich, voller Bodenleben.', '10–20 % unter das Substrat mischen: ein sanfter, natürlicher Dünger.', 'Riecht nach Waldboden, nicht nach Mist.') });
SUBST('aroid-mix', 'Aroid-Mix (8 l)', 'l-aroid', 'rinde', { hex: 0xa8c0a0, info: sinfo('Fertige Mischung aus Pinienrinde, Perlite, Kokosfaser, Wurmhumus und Holzkohle.', 'Monstera, Philodendron, Alocasia, Anthurium, Syngonium – alle Aronstabgewächse.', 'Die grobe Struktur bildet Luftkammern, wie am Naturstandort auf Bäumen.') });
SUBST('kokos', 'Kokoserde (Quellziegel)', 'l-kokos', 'kokos', { place: 'top', h: 0.12, w: 0.22, hex: 0x8a6440, info: sinfo('Gepresste Kokosfasern; ein Ziegel quillt in Wasser zu etwa 9 Litern auf.', 'Torfersatz für Anzuchterde und Farn-Mischungen; speichert Wasser.', 'In warmem Wasser quillt der Ziegel in einer Viertelstunde auf.') });
SUBST('sphagnum', 'Sphagnum-Moos', 'l-sphagnum', 'sphagnum', { place: 'top', h: 0.2, w: 0.2, hex: 0xb8c098, info: sinfo('Getrocknetes Torfmoos aus nachhaltiger Ernte – speichert das 20-Fache seines Gewichts an Wasser.', 'Moosstäbe, Abmoosen, Stecklinge bewurzeln, Geweihfarn aufbinden.', 'Vor Gebrauch einweichen und gut ausdrücken.') });
SUBST('blaehton', 'Blähton (5 l)', 'l-blaehton', 'blaehton', { h: 0.4, w: 0.32, hex: 0xc88a6a, info: sinfo('Gebrannte Tonkügelchen, 8–16 mm.', 'Drainageschicht im Topfboden, Hydrokultur, Untersetzer für mehr Luftfeuchte.', 'Mit Wasser in einer Schale unter die Pflanze gestellt erhöht er die Luftfeuchte.') });
SUBST('glas-perlite', 'Perlite im Vorratsglas', null, 'perlite', { jar: true, place: 'top', info: sinfo('Perlite zum schnellen Abfüllen.', 'Für Stecklinge und kleine Mischungen.', 'Glas gut verschließen.') });
SUBST('glas-rinde', 'Pinienrinde im Vorratsglas', null, 'rinde', { jar: true, place: 'top', info: sinfo('Feine Pinienrinde zum Abfüllen.', 'Für eigene Aroid-Mischungen.', 'Glas gut verschließen.') });
SUBST('glas-humus', 'Wurmhumus im Vorratsglas', null, 'humus', { jar: true, place: 'top', info: sinfo('Wurmhumus zum Abfüllen.', 'Als Kopfdüngung im Frühjahr.', 'Glas gut verschließen.') });
// Dünger
const FERT = (id, name, cell, hex, o = {}) => ACC({
  id: 'duenger-' + id, sub: 'Dünger', name, info: o.info, variants: colors(['std', o.vname ?? 'Flasche', hex]),
  dims: { w: 0.1, d: 0.1, h: o.h ?? 0.22, top: null },
  draw: (b) => {
    if (o.box) { T.compose(PV.set(0, 0.07, 0), Q.identity(), SV.set(0.12, 0.14, 0.04)); b.add(boxU(), MAT.vcol(), T, hex); T.compose(PV.set(0, 0.07, 0.0205), Q.identity(), SV.set(0.11, 0.11 * 0.5, 1)); b.add(miscGeo('flab', cell, () => new THREE.PlaneGeometry(1, 1)), MAT.misc(), T); }
    else if (o.tin) { put(b, cylC(16), MAT.metal(), 0, 0, 0, 0.06, 0.13, 0.06, hex); T.compose(PV.set(0, 0.02, 0), Q.identity(), SV.set(0.061, 0.09, 0.061)); b.add(miscGeo('botlab', cell, () => new THREE.CylinderGeometry(1, 1, 1, 18, 1, true, -Math.PI * 0.5, Math.PI).translate(0, 0.5, 0)), MAT.misc(), T); }
    else bottle(b, cell, hex, 0.04, o.h ?? 0.2);
  },
});
const finfo = (what, use, tip) => ({ kind: 'supply', what, use, tip });
FERT('gruen', 'Flüssigdünger für Grünpflanzen', 'f-gruen', 0x3a6a4a, { info: finfo('Ausgewogener NPK-Flüssigdünger mit Spurenelementen.', 'Von März bis September alle 1–2 Wochen ins Gießwasser.', 'Lieber halb so stark und dafür regelmäßig düngen.') });
FERT('kakteen', 'Kakteendünger', 'f-kakteen', 0xc8864a, { h: 0.18, info: finfo('Stickstoffarmer, kaliumbetonter Flüssigdünger.', 'Von April bis August alle 3–4 Wochen.', 'Im Winter nicht düngen – sonst vergeilen die Pflanzen.') });
FERT('orchideen', 'Orchideendünger', 'f-orchidee', 0xc87aa0, { h: 0.18, info: finfo('Milder, salzarmer Dünger für empfindliche Wurzeln.', 'Bei jedem zweiten Tauchbad ins Wasser geben.', 'Nie auf trockene Wurzeln düngen.') });
FERT('aroid', 'Aroid-Dünger für Blattschmuck', 'f-aroid', 0x2a5a4a, { info: finfo('Flüssigdünger mit Magnesium und Eisen für sattgrünes, großes Laub.', 'Für Monstera, Philodendron, Alocasia und Anthurium alle 2 Wochen in der Wachstumszeit.', 'Ab Oktober deutlich weniger düngen.') });
FERT('staebchen', 'Düngestäbchen (30 Stück)', 'f-staebchen', 0xe8d8a8, { box: true, vname: 'Schachtel', h: 0.15, info: finfo('Langzeitdünger in Stäbchenform, gibt 3 Monate lang Nährstoffe ab.', 'Je nach Topfgröße 1–3 Stäbchen in die Erde stecken.', 'Praktisch für alle, die das Düngen gern vergessen.') });
FERT('guano', 'Guano-Dünger, organisch', 'f-guano', 0x8a6a4a, { tin: true, vname: 'Dose', h: 0.14, info: finfo('Natürlicher Dünger aus Seevogel-Exkrementen, reich an Phosphor.', 'Einen Teelöffel pro Topf im Frühjahr einarbeiten.', 'Fördert Blüte und Wurzelwachstum.') });
FERT('wurmtee', 'Wurmtee (flüssiger Wurmhumus)', 'f-humus', 0x4a3a2a, { h: 0.24, info: finfo('Flüssiger Auszug aus Wurmhumus mit lebenden Mikroorganismen.', 'Alle 2–4 Wochen 1:10 verdünnt gießen.', 'Belebt ausgelaugte Erde und stärkt die Pflanze.') });
// Gießkannen
const CAN = (id, name, kind, variants, dims) => ACC({ id: 'giesskanne-' + id, sub: 'Gießkannen', name, variants, dims: { top: null, ...dims }, draw: (b, v) => can(b, kind, v.hex) });
CAN('messing', 'Zimmergießkanne aus Messing (langer Ausguss)', 'messing', colors(['messing', 'Messing', 0xc9a14a], ['gold', 'Gold', 0xd8b04a], ['silber', 'Silber', 0xc8ccd0], ['schwarz', 'Schwarz', 0x2a2a2a]), { w: 0.4, d: 0.14, h: 0.2 });
CAN('kupfer', 'Kupfergießkanne „Orangerie“', 'kupfer', colors(['kupfer', 'Kupfer', 0xb87333], ['rosegold', 'Roségold', 0xd8a088]), { w: 0.4, d: 0.14, h: 0.2 });
CAN('emaille', 'Emaille-Gießkanne retro', 'emaille', colors(['creme', 'Creme', 0xf4f0e6], ['salbei', 'Salbei', 0xa9b89e], ['rosa', 'Altrosa', 0xe8b4b8], ['dunkelgruen', 'Dunkelgrün', 0x2f4a3a], ['hellblau', 'Hellblau', 0xb8cce0], ['gelb', 'Butter', 0xf0dc9a]), { w: 0.32, d: 0.18, h: 0.24 });
CAN('zink', 'Zinkgießkanne mit Brause', 'zink', colors(['zink', 'Zink', 0xa8acb0], ['anthrazit', 'Anthrazit', 0x4a4c50]), { w: 0.48, d: 0.24, h: 0.36 });
CAN('kunststoff', 'Kunststoff-Gießkanne', 'plastik', colors(['gruen', 'Grün', 0x5a9a5a], ['rosa', 'Rosa', 0xf0a8b8], ['blau', 'Blau', 0x6a9ad8], ['gelb', 'Gelb', 0xf2d24a], ['flieder', 'Flieder', 0xc8b0e0], ['weiss', 'Weiß', 0xf2f2f0]), { w: 0.34, d: 0.18, h: 0.2 });
CAN('spruehflasche', 'Glas-Sprühflasche mit Messingkopf', 'spray', colors(['messing', 'Messing', 0xc9a14a], ['kupfer', 'Kupfer', 0xb87333], ['schwarz', 'Schwarz', 0x2a2a2a]), { w: 0.1, d: 0.1, h: 0.21 });
CAN('keramik', 'Keramik-Gießkännchen', 'keramik', GLAZE.slice(0, 8), { w: 0.2, d: 0.13, h: 0.12 });

export const PLANT_SUBS = Object.values(SUB);

// ================================================================ für den Laden
// Produkt in einen gemeinsamen Bake zeichnen (Matrix m = Lage im Laden)
export function drawProduct(b, p, v, m, seed = 0) {
  b.push(m);
  p.draw(b, v, seed);
  b.pop();
}
// Deko-Füller (nicht kaufbar): Stecklinge im Glas, Anzuchtschalen, Topfstapel, Moosbälle
export function drawFiller(b, kind, m, seed = 1) {
  const r = mulberry(seed * 13 + 7);
  b.push(m);
  if (kind === 'steckling') {
    put(b, cylC(12), MAT.glass(), 0, 0, 0, 0.035, 0.12, 0.035);
    put(b, cylC(12), MAT.gloss(), 0, 0.002, 0, 0.032, 0.07, 0.032, 0xd8ecec);
    const st = ['epipremnum', 'adansonii', 'pilea', 'micans', 'syngonium', 'birkin'][seed % 6];
    for (let k = 0; k < 3; k++) { const az = k * 2.1 + r(), tip = new V3(Math.cos(az) * 0.03, 0.17 + r() * 0.04, Math.sin(az) * 0.03); rod(b, new V3(0, 0.03, 0), tip, 0.002, 0.002, 0x6a8a4a, 3); leaf(b, st, tip, az, rad(20 + r() * 40), 0.06 + r() * 0.03, { droop: 0.1 }); }
  } else if (kind === 'anzucht') {
    T.compose(PV.set(0, 0.025, 0), Q.identity(), SV.set(0.32, 0.05, 0.2)); b.add(boxU(), MAT.vcol(), T, 0x2a2a2a);
    T.compose(PV.set(0, 0.051, 0), Q.identity(), SV.set(0.3, 0.002, 0.18)); b.add(boxU(), MAT.vcol(), T, 0x3b2a1e);
    for (let i = 0; i < 15; i++) { const x = -0.12 + (i % 5) * 0.06, z = -0.06 + Math.floor(i / 5) * 0.06; for (let k = 0; k < 2; k++) leaf(b, 'pilea', new V3(x, 0.07, z), k * Math.PI + r(), rad(20), 0.025, { droop: 0 }); rod(b, new V3(x, 0.05, z), new V3(x, 0.07, z), 0.0015, 0.0015, 0x8ab05a, 3); }
  } else if (kind === 'stapel') {
    for (let i = 0; i < 4; i++) potPrim(b, 'klassik', 'terrakotta', 0xb8643f, 0.07, 0.12, { soil: false }), b.base.multiply(new THREE.Matrix4().makeTranslation(0, 0.035, 0));
  } else if (kind === 'kokedama') {
    put(b, miscGeo('mooskugel', 'moos', () => new THREE.SphereGeometry(1, 12, 9)), MAT.misc(), 0, 0.06, 0, 0.06);
    for (let k = 0; k < 6; k++) leaf(b, 'nephrolepis', new V3(0, 0.11, 0), k * 1.05, rad(30 + r() * 30), 0.14, { droop: 0.4, fold: 0 });
  } else if (kind === 'efeu') {          // herabhängende Ranken (Regalkante, Balken)
    const pts = [];
    for (let i = 0; i <= 10; i++) pts.push(new V3(Math.sin(i * 0.7 + seed) * 0.03, -i * 0.07, Math.cos(i * 0.5) * 0.02));
    vine(b, pts, 0.002, 0.0015, 0x4a6a32, 3);
    for (let i = 1; i < pts.length; i++) leaf(b, 'epipremnum', pts[i], (i % 2 ? 1 : -1) * 1.2 + Math.PI / 2, rad(-20 + r() * 40), 0.045 + r() * 0.02, { droop: 0.1 });
  } else if (kind === 'farn') {
    const v = POT[['terrakotta', 'gekalkt', 'creme-glasiert'][seed % 3]];
    const top = potPrim(b, v.shape, v.look, v.hex, 0.08, 0.12);
    rosette(b, { L: 'nephrolepis', n: 12, pl: [0, 0], pe: [80, 80], le: [0, 60], ll: [0.25, 0.32], droop: 0.5, fold: 0 }, top, r);
  } else if (kind === 'gruen') {         // schlichte Grünpflanze im Terrakottatopf
    const top = potPrim(b, 'klassik', 'terrakotta', 0xb8643f, 0.06, 0.09);
    rosette(b, { L: ['aglaonema', 'spathiphyllum', 'syngonium', 'scherzer', 'maranta'][seed % 5], n: 8, pl: [0.03, 0.08], pe: [50, 80], le: [10, 50], ll: [0.08, 0.12] }, top, r);
  }
  b.pop();
}
// Kleine Skizze des Blatts für das Infoblatt (Ausschnitt aus dem Blatt-Atlas)
export function leafSketch(p) {
  const k = p.info?.leaf;
  if (!k) return null;
  const c = leafAtlas().cells[k];
  if (!c) return null;
  const cv = document.createElement('canvas');
  const s = 220 / Math.max(c.w, c.h);
  cv.width = Math.round(c.w * s); cv.height = Math.round(c.h * s);
  const g = cv.getContext('2d');
  g.filter = 'sepia(0.45) saturate(0.85) contrast(1.05)';
  g.drawImage(leafAtlas().canvas, c.px, c.py, c.w, c.h, 0, 0, cv.width, cv.height);
  return cv.toDataURL();
}
export { MAT as PLANT_MAT };
