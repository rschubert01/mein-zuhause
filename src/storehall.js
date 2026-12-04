// Erdgeschoss des Möbelhauses „Heimelig“: gemütliche Abteile statt einer großen Halle – alles eng, voll und warm.
//   links:        Holzgondeln mit Tapeten, Wandfarben und Böden (Musterbahnen, Farbkarten, Ware in den Fächern)
//   Mitte links:  Wohnaccessoires (Etageren-Tische, niedrige Regalwand, Spiegelwand) und dahinter die Galerie
//                 (dunkelgrüne Wände mit Petersburger Hängung: viele Bilder dicht über- und nebeneinander)
//   Mitte:        breiter Mittelgang mit Schau-Arrangements, Kopf-Tischen und Lichterketten
//   rechts:       Leuchten (Regalreihen mit Tischleuchten und Deko, darüber hängen die Deckenleuchten),
//                 Teppiche (eng an Kleiderstangen; sehr große als Rollen und als aufgeschlagener Stapel),
//                 hinten die Türen-Musterwand
//   vorn:         Gardinen an den echten Schaufenstern
// Alles wird generisch nach kind/cat/sub/place eingeordnet – neue Artikel finden automatisch ihren Platz.
// Jeder Artikel steht mindestens einmal „offiziell“ (Etikett + Standort für Lena); freie Plätze werden mit
// Wiederholungen aufgefüllt, damit es voll und gemütlich wirkt.
// Leistung: Regalware und Gestelle sind zu wenigen Meshes zusammengefasst; ausgestellte Modelle werden
// pro Material gebacken und über unsichtbare Kästen angeklickt (Spiegel bleiben einzeln, damit sie spiegeln können).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PRODUCTS, swatch, coverageText } from './products.js';
import { createObject } from './objects.js';
import { bakeInto, roleOf, THEMES, themedVariant } from './showroom.js';
import { planks } from './patterns.js';

const V3 = THREE.Vector3;
const SLAB_Y = 4.6;      // Unterkante der Zwischendecke (wie SLAB in store.js)

// ---------------------------------------------------------------- kleine Helfer (auch von store.js benutzt)
export function colorize(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function wrapText(ctx, text, x, y, maxW, lh, maxLines = 2) {
  const words = text.split(' '); let line = '', n = 0;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y + n * lh); line = w; if (++n >= maxLines) return; }
    else line = test;
  }
  ctx.fillText(line, x, y + n * lh);
}
const ni = (g) => (g.index ? g.toNonIndexed() : g);
// nur Position/Normale/UV behalten (zum Zusammenfassen verschiedener Geometrien)
const clean = (g) => { g = ni(g); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };
// kleiner Zufallsgenerator (immer gleiches Bild)
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Sammeltextur: viele Muster/Etiketten in einer Textur → Regalware als wenige große Meshes
class Atlas {
  constructor(w, h, cw, ch, bg) {
    this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h;
    this.x = this.c.getContext('2d'); this.x.fillStyle = bg; this.x.fillRect(0, 0, w, h);
    this.w = w; this.h = h; this.cw = cw; this.ch = ch; this.cols = w / cw; this.next = 0;
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.dirty = false;
  }
  alloc() {
    const i = this.next++, x = (i % this.cols) * this.cw, y = Math.floor(i / this.cols) * this.ch, pad = 2;
    if (y + this.ch > this.h) { console.warn('Atlas voll'); this.next = 0; return this.alloc(); }
    return { x, y, w: this.cw, h: this.ch, u0: (x + pad) / this.w, u1: (x + this.cw - pad) / this.w, v0: 1 - (y + this.ch - pad) / this.h, v1: 1 - (y + pad) / this.h };
  }
  draw(r, fn) { this.x.save(); this.x.translate(r.x, r.y); this.x.beginPath(); this.x.rect(0, 0, r.w, r.h); this.x.clip(); fn(this.x, r.w, r.h); this.x.restore(); this.dirty = true; }
}
function remap(geo, r, i0 = 0, i1 = geo.attributes.uv.count) {
  const uv = geo.attributes.uv;
  for (let i = i0; i < i1; i++) uv.setXY(i, r.u0 + uv.getX(i) * (r.u1 - r.u0), r.v0 + uv.getY(i) * (r.v1 - r.v0));
  return geo;
}
function boxUV(w, h, d, front, other) {
  const g = new THREE.BoxGeometry(w, h, d);
  for (let f = 0; f < 6; f++) remap(g, f === 4 ? front : other, f * 4, f * 4 + 4);
  return g;
}
const subR = (r, a0, a1, b0, b1) => ({ u0: r.u0 + (r.u1 - r.u0) * a0, u1: r.u0 + (r.u1 - r.u0) * a1, v0: r.v0 + (r.v1 - r.v0) * b0, v1: r.v0 + (r.v1 - r.v0) * b1 });
const hexStr = (h) => '#' + (h ?? 0xcccccc).toString(16).padStart(6, '0');

// Größe eines Modells (erste Farbe) – gecacht
const sizes = new Map();
export function sizeOfModel(p) {
  if (!sizes.has(p.id)) {
    const o = createObject(p, p.variants[0]);
    const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(new V3());
    sizes.set(p.id, { w: o.userData.w ?? s.x, d: o.userData.d ?? s.z, h: o.userData.h ?? s.y, bb });
  }
  return sizes.get(p.id);
}
const objs = (f) => PRODUCTS.filter((p) => p.kind === 'object' && p.variants?.length && f(p));
// Pflanzen und Pflanzenlampen stehen oben in der Pflanzenwelt
export const isPlanty = (p) => p.sub === 'Zimmerpflanzen' || /pflanzenlamp|pflanzenleucht|growlight|grow-light/i.test(p.id + ' ' + p.name + ' ' + p.sub);

// ================================================================ Aufbau
// L = Grundriss aus store.js: { MX0, MX1 (Mittelgang), front (Beginn der Abteile), stair, windows, entrance }
export function buildHall(ctx) {
  const { scene, group, pick, colliders, register, queue, brand, S, T0, hangSign, aisleSign, L } = ctx;
  const X0 = S.x0 + T0, X1 = S.x1 - T0, Z0 = S.z0 + T0, Z1 = S.z1 - T0;
  const work = new THREE.Group();                    // ausgestellte Modelle → werden gebacken
  const structure = [];                              // Gestelle/Wände mit Vertex-Farben
  const leaves = [], glow = [], wires = [];          // Deko-Grün, Lichterketten
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const mirrorSurfaces = [];
  const stats = {};
  const R = rng(11);
  const vbox = (x0, y0, z0, x1, y1, z1, hex) => structure.push(colorize(new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex));
  const collide = (x0, x1, z0, z1, y1 = 2.4, y0 = 0) => colliders.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minY: y0, maxY: y1, minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) });
  const WOOD = 0xb07f52, WOOD_D = 0x6e4a30, WOOD_L = 0xc99b6a, PANEL = 0x32493b, CREAM = 0xefe6d6;
  const GALLERY = 0x2f4636, GALLERY_L = 0x3b5544, GILT = 0xc9a24e;
  const { MX0, MX1, front: FRONT, stair: ST } = L;

  // ---- Atlanten: Muster/Packungen (A) und Etiketten (B)
  const atlasA = new Atlas(4096, 2048, 128, 128, '#d8d4cc');
  const atlasB = new Atlas(2048, 4096, 256, 64, '#ffffff');
  const matA = new THREE.MeshStandardMaterial({ map: atlasA.tex, roughness: 0.7 });
  const matB = new THREE.MeshStandardMaterial({ map: atlasB.tex, roughness: 0.6 });
  const solid = (hex) => { const r = atlasA.alloc(); atlasA.draw(r, (x, w, h) => { x.fillStyle = hex; x.fillRect(0, 0, w, h); }); return r; };
  const CARD = solid('#c69c6d'), BUCKET = solid('#eeeae4');
  const cells = new Map();
  function cellsOf(p) {
    if (cells.has(p.id)) return cells.get(p.id);
    const c = { sw: atlasA.alloc(), label: atlasA.alloc() };
    cells.set(p.id, c);
    queue.push(() => {
      const sw = swatch(p);
      atlasA.draw(c.sw, (x, w, h) => x.drawImage(sw, 0, 0, w, h));
      atlasA.draw(c.label, (x, w, h) => {
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
        if (p.sub === 'Wandfarbe') { x.fillStyle = hexStr(p.color); x.fillRect(0, 0, w, h * 0.6); }
        else x.drawImage(sw, 0, 0, w, h * 0.62);
        x.fillStyle = brand; x.fillRect(0, h * 0.62, w, h * 0.38);
        x.fillStyle = '#fff'; x.font = 'bold 12px system-ui'; x.textBaseline = 'middle';
        wrapText(x, p.name.replace('Wandfarbe ', ''), 5, h * 0.74, w - 10, 13, 2);
      });
    });
    return c;
  }
  function drawTag(x, w, h, p) {
    x.fillStyle = '#fffdf9'; x.fillRect(0, 0, w, h);
    x.fillStyle = brand; x.fillRect(0, 0, 8, h);
    x.fillStyle = '#1d2b24'; x.font = `bold ${Math.round(h * 0.26)}px system-ui, sans-serif`; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    wrapText(x, p.name, 16, h * 0.34, w - 24, h * 0.3, 2);
    x.fillStyle = '#f6e3dc'; x.fillRect(w * 0.48, h * 0.7, w * 0.51, h * 0.27);
    x.fillStyle = '#8a221b'; x.font = `bold ${Math.round(h * 0.19)}px system-ui, sans-serif`; x.textAlign = 'right';
    x.fillText(p.kind === 'object' ? (p.variants.length > 1 ? `${p.variants.length} Farben` : '1 Stück') : coverageText(p), w - 8, h - h * 0.09);
  }
  const tagCells = new Map();
  function tagCell(p) {
    if (!tagCells.has(p.id)) { const r = atlasB.alloc(); tagCells.set(p.id, r); queue.push(() => atlasB.draw(r, (x, w, h) => drawTag(x, w, h, p))); }
    return tagCells.get(p.id);
  }
  // Etiketten- und Musterflächen sammeln (Dreieck → Produkt für das Anklicken)
  const listA = [], rangesA = [], listB = [], rangesB = [];
  let triA = 0, triB = 0;
  const pushA = (geo, p) => { geo = clean(geo); const n = geo.attributes.position.count / 3; listA.push(geo); rangesA.push({ start: triA, end: triA + n, p }); triA += n; };
  const pushB = (geo, p) => { geo = clean(geo); const n = geo.attributes.position.count / 3; listB.push(geo); rangesB.push({ start: triB, end: triB + n, p }); triB += n; };
  // Etikett (0.3 × 0.075) an beliebiger Stelle; ry = Blickrichtung
  const tag = (p, x, y, z, ry, rx = 0, s = 1) => pushB(remap(new THREE.PlaneGeometry(0.3 * s, 0.075 * s), tagCell(p)).rotateX(rx).rotateY(ry).translate(x, y, z), p);

  // Modell ausstellen: wird gebacken; unsichtbarer, mitgedrehter Kasten zum Anklicken
  function show(p, v, o, { bake = true, minSize = 0.12 } = {}) {
    const pos = o.position.clone(), rot = o.rotation.clone(), sc = o.scale.clone();
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(o);
    o.position.copy(pos); o.rotation.copy(rot); o.scale.copy(sc); o.updateMatrixWorld(true);
    const holder = new THREE.Group(); holder.position.copy(pos); holder.rotation.copy(rot); holder.scale.copy(sc);
    const hb = new THREE.Mesh(BOX, hidden);
    bb.getCenter(hb.position); bb.getSize(hb.scale);
    hb.scale.set(Math.max(minSize / sc.x, hb.scale.x), Math.max(minSize / sc.y, hb.scale.y), Math.max(minSize / sc.z, hb.scale.z));
    hb.userData.product = p; hb.userData.variant = v;
    holder.add(hb);
    pick.add(holder);
    o.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    if (bake) work.add(o);
    else { o.userData.product = p; o.userData.variant = v; group.add(o); }
    return o;
  }
  const where = (p, v, stand, look, place, detail) => register(p, v, stand, look, place, detail);
  // Wiederholung für die Deko-Füllung: immer die erste Farbe (Materialien werden mit dem Original geteilt → wenige Draw-Calls)
  const repVariant = (p) => p.variants[0];
  // Zimmerpflanze aus Kugeln (Deko-Grün, keine Ware)
  const POT = 0xd9c9b0;
  function plant(x, z, k = 1, y = 0, potHex = POT) {
    structure.push(colorize(new THREE.CylinderGeometry(0.2 * k, 0.15 * k, 0.36 * k, 14).translate(x, y + 0.18 * k, z), potHex));
    for (let i = 0; i < 6; i++) leaves.push(new THREE.IcosahedronGeometry((0.18 + (i % 3) * 0.05) * k, 1).translate(x + Math.sin(i * 2.4) * 0.17 * k, y + (0.55 + (i % 2) * 0.22) * k, z + Math.cos(i * 2.4) * 0.17 * k));
  }
  // Holzkiste/Bücherstapel als günstige Regalfüllung (nur Geometrie)
  const FILL_COLS = [0x7a2a3a, 0x2f4636, 0xc9a24e, 0x8a6a4c, 0xe8dcc8, 0x46536b, 0xb5785a, 0x6d4f7a];
  function filler(x, y, z, ry, w) {
    const k = Math.floor(R() * 4);
    const rot = (g) => g.rotateY(ry).translate(x, y, z);
    if (k === 0) {         // Bücherstapel
      let yy = 0;
      for (let i = 0; i < 3 + Math.floor(R() * 3); i++) { const h = 0.035 + R() * 0.025; structure.push(colorize(rot(new THREE.BoxGeometry(Math.min(w, 0.22 + R() * 0.08), h, 0.16 + R() * 0.05).rotateY((R() - 0.5) * 0.3).translate(0, yy + h / 2, 0)), FILL_COLS[Math.floor(R() * 8)])); yy += h; }
    } else if (k === 1) {  // Korb
      structure.push(colorize(rot(new THREE.CylinderGeometry(0.13, 0.11, 0.2, 12).translate(0, 0.1, 0)), 0xb89466));
      structure.push(colorize(rot(new THREE.TorusGeometry(0.13, 0.012, 4, 14).rotateX(Math.PI / 2).translate(0, 0.2, 0)), 0x9c7a50));
    } else if (k === 2) {  // gefaltete Decken
      for (let i = 0; i < 3; i++) structure.push(colorize(rot(new THREE.BoxGeometry(Math.min(w, 0.3), 0.055, 0.22).translate(0, 0.03 + i * 0.058, 0)), FILL_COLS[(i * 3 + Math.floor(R() * 8)) % 8]));
    } else {               // Kerzen-Trio
      for (let i = 0; i < 3; i++) structure.push(colorize(rot(new THREE.CylinderGeometry(0.03, 0.03, 0.12 + i * 0.05, 10).translate(-0.06 + i * 0.06, (0.12 + i * 0.05) / 2, (i % 2) * 0.03)), 0xf4ecdc));
    }
  }

  // ============================================================== 1. Holzgondeln (links): Tapeten, Wandfarben, Böden
  const FD = 0.58, GH = 2.3, SH = [0.12, 0.66], LEDGE = 1.2, AISLE = 2.5;
  const gzA = FRONT + 0.2, gzB = Z1 - 0.4, gMid = (gzA + gzB) / 2;
  const GZ = [[gzA, gMid - 1.0], [gMid + 1.0, gzB]];          // zwei Abschnitte, dazwischen ein Quergang
  const isWood = (p) => /diele|parkett|laminat|vinyl|holz/i.test(p.sub);
  const isCarpet = (p) => /teppich/i.test(p.sub);
  const baseW = (p) => (p.kind === 'floor' ? (isWood(p) || isCarpet(p) ? 0.62 : 0.5) : p.sub === 'Wandfarbe' ? 0.44 : 0.48);
  const SURF_GROUPS = [
    { title: 'Tapeten', f: (p) => p.kind === 'wall' && p.sub !== 'Wandfarbe' },
    { title: 'Wandfarben', f: (p) => p.kind === 'wall' },
    { title: 'Holzböden', f: (p) => p.kind === 'floor' && isWood(p) },
    { title: 'Fliesen', f: (p) => p.kind === 'floor' && !isCarpet(p) },
    { title: 'Teppichboden', f: (p) => p.kind === 'floor' },
  ];
  const surf = [], used = new Set();
  for (const gr of SURF_GROUPS) {
    const items = PRODUCTS.filter((p) => (p.kind === 'floor' || p.kind === 'wall') && !used.has(p) && gr.f(p));
    items.forEach((p) => { used.add(p); surf.push({ p, group: gr.title }); });
  }
  const segLen = GZ.reduce((a, [z0, z1]) => a + (z1 - z0 - 0.3), 0);
  const need = surf.reduce((a, e) => a + baseW(e.p), 0);
  // nur so viele Gondeln wie nötig (Regale werden voll, kein leerer Platz)
  let GN = 1;
  while (GN < 4 && (1 + 2 * GN) * segLen < need * 1.12) GN++;
  const wallFace = X0 + FD;                          // Wandregal an der linken Außenwand
  const gondolas = [];
  for (let k = 0; k < GN; k++) gondolas.push(wallFace + AISLE + FD + 0.03 + k * (2 * FD + 0.06 + AISLE));
  const surfEdge = gondolas[GN - 1] + FD + 0.03;
  const ACC0 = surfEdge + AISLE;                     // hier beginnen Wohnaccessoires und Galerie
  const faces = [];
  for (let k = GN - 1; k >= 0; k--) {
    faces.push({ fx: gondolas[k] + FD + 0.03, dir: 1, g: k });
    faces.push({ fx: gondolas[k] - FD - 0.03, dir: -1, g: k });
  }
  faces.push({ fx: wallFace, dir: 1, g: -1 });
  function pack(k) {
    let fi = 0, si = 0, z = GZ[0][0] + 0.15, missing = 0;
    const faceUse = faces.map(() => ({ groups: new Set(), subs: new Set(), used: false }));
    const columns = [];
    for (const e of surf) {
      const cw = baseW(e.p) * k;
      while (fi < faces.length && z + cw > GZ[si][1] - 0.15) { si++; if (si >= GZ.length) { si = 0; fi++; } z = GZ[si][0] + 0.15; }
      if (fi >= faces.length) { missing++; continue; }
      columns.push({ ...e, face: faces[fi], cw, zc: z + cw / 2 });
      faceUse[fi].groups.add(e.group); faceUse[fi].subs.add(e.p.sub); faceUse[fi].used = true;
      z += cw;
    }
    return { columns, faceUse, missing };
  }
  let kW = THREE.MathUtils.clamp((segLen * faces.length) / Math.max(1, need), 0.8, 4.5), packed = pack(kW);
  while (packed.missing && kW > 0.8) { kW *= 0.97; packed = pack(kW); }
  const { columns, faceUse } = packed;
  if (packed.missing) stats.surfMissing = packed.missing;
  stats.gondolas = GN; stats.facings = +kW.toFixed(2);
  const usedG = new Set(faces.filter((f, i) => faceUse[i].used).map((f) => f.g));
  for (const k of usedG) {
    const isWall = k < 0;
    const cx = isWall ? X0 + 0.03 : gondolas[k];
    const x0 = isWall ? X0 : cx - FD - 0.03, x1 = isWall ? wallFace : cx + FD + 0.03;
    for (const [za, zb] of GZ) {
      vbox(cx - 0.03, 0, za, cx + 0.03, GH, zb, PANEL);
      vbox(x0, 0, za + 0.02, x1, SH[0], zb - 0.02, WOOD_D);
      for (const side of isWall ? [1] : [-1, 1]) {
        const a = side > 0 ? cx + 0.03 : cx - 0.03 - FD, b = side > 0 ? cx + 0.03 + FD : cx - 0.03;
        vbox(a, SH[1] - 0.035, za, b, SH[1], zb, WOOD);
        const la = side > 0 ? cx + 0.03 : cx - 0.13, lb = side > 0 ? cx + 0.13 : cx - 0.03;
        vbox(la, LEDGE - 0.03, za, lb, LEDGE, zb, WOOD);
      }
      vbox(x0 - 0.03, GH, za - 0.03, x1 + 0.03, GH + 0.07, zb + 0.03, WOOD_D);
      for (const zz of [za, zb - 0.04]) vbox(x0, 0, zz, x1, GH, zz + 0.04, WOOD);
      collide(x0, x1, za, zb, GH + 0.1);
    }
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = new V3(1, 1, 1);
  for (const col of columns) {
    const { p, face, cw, zc } = col, c = cellsOf(p), dir = face.dir, ry = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    // lokales System: x = entlang der Seite, y = Höhe, z = zum Gang (0 = Vorderkante)
    const F = (lx, y, lz, rx = 0, ryl = 0, rz = 0) => {
      const local = new V3(lx, y, lz).applyAxisAngle(THREE.Object3D.DEFAULT_UP, ry);
      Q.setFromEuler(E.set(rx, ryl, rz)).premultiply(new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, ry));
      return M.clone().compose(new V3(face.fx + local.x, local.y, zc + local.z), Q, ONE);
    };
    const back = -FD + 0.005;
    if (p.kind === 'wall' && p.sub !== 'Wandfarbe') {
      const w = cw - 0.03, n = Math.max(1, Math.round(w / 0.5));
      for (let i = 0; i < n; i++) pushA(remap(new THREE.PlaneGeometry(w / n, 0.98), c.sw).applyMatrix4(F(-w / 2 + (i + 0.5) * w / n, LEDGE + 0.53, back)), p);
    } else if (p.kind === 'wall') {
      const w = Math.min(cw - 0.1, 0.62);
      pushA(remap(new THREE.PlaneGeometry(w, 0.86), c.label).applyMatrix4(F(0, LEDGE + 0.5, back)), p);
    } else {
      const w = Math.min(cw - 0.12, 1.5), h = 0.86;
      structure.push(colorize(new THREE.BoxGeometry(w + 0.05, h + 0.05, 0.02).applyMatrix4(F(0, LEDGE + 0.5, back + 0.005)), WOOD_D));
      const n = Math.max(1, Math.round(w / 0.45));
      for (let i = 0; i < n; i++) pushA(remap(new THREE.PlaneGeometry(w / n, h), c.sw).applyMatrix4(F(-w / 2 + (i + 0.5) * w / n, LEDGE + 0.5, back + 0.017)), p);
    }
    { const v = new V3().setFromMatrixPosition(F(0, LEDGE - 0.045, -FD + 0.08)); tag(p, v.x, v.y, v.z, ry); }
    for (const y0 of SH) {
      const put = (unitW, fn) => {
        const m = Math.max(1, Math.floor((cw - 0.04) / unitW));
        for (let i = 0; i < m; i++) fn(-cw / 2 + (cw - m * unitW) / 2 + (i + 0.5) * unitW);
      };
      if (p.kind === 'floor' && isCarpet(p)) {
        put(0.56, (lx) => { for (let i = 0; i < 4; i++) pushA(boxUV(0.5, 0.075, 0.44, c.sw, c.sw).applyMatrix4(F(lx, y0 + 0.0375 + i * 0.077, -FD / 2, 0, i % 2 ? 0.03 : -0.02)), p); });
      } else if (p.kind === 'floor') {
        const wood = isWood(p), pw = wood ? 0.56 : 0.44, ph = wood ? 0.085 : 0.07, n = wood ? 4 : 5;
        put(pw + 0.04, (lx) => { for (let i = 0; i < n; i++) pushA(boxUV(pw, ph, 0.46, c.label, subR(CARD, 0.3, 0.7, 0.3, 0.7)).applyMatrix4(F(lx, y0 + ph / 2 + i * ph, -FD / 2, 0, i % 2 ? 0.02 : -0.015)), p); });
      } else if (p.sub === 'Wandfarbe') {
        put(0.3, (lx) => {
          for (const dz of [-0.14, -0.43]) {
            pushA(remap(new THREE.CylinderGeometry(0.13, 0.12, 0.28, 18, 1, true), c.label).applyMatrix4(F(lx, y0 + 0.14, dz)), p);
            pushA(remap(new THREE.CircleGeometry(0.13, 18), BUCKET).applyMatrix4(F(lx, y0 + 0.282, dz, -Math.PI / 2)), p);
          }
        });
      } else {
        put(0.54, (lx) => {
          for (const [dz, y] of [[-0.12, 0.055], [-0.24, 0.055], [-0.36, 0.055], [-0.18, 0.155], [-0.3, 0.155], [-0.24, 0.255]]) {
            pushA(remap(new THREE.CylinderGeometry(0.055, 0.055, 0.5, 14), c.sw).applyMatrix4(F(lx, y0 + y, dz, 0, 0, Math.PI / 2)), p);
          }
        });
      }
    }
    col.look = new V3().setFromMatrixPosition(F(0, 1.45, -FD + 0.1));
    col.stand = new V3().setFromMatrixPosition(F(0, 0, 1.2));
  }
  // Gänge benennen und Standorte registrieren
  const aisles = [];
  const aisleOf = (face) => {
    const ax = face.fx + face.dir * AISLE / 2;
    let a = aisles.find((q) => Math.abs(q.x - ax) < 0.5);
    if (!a) { a = { x: ax, groups: new Set(), subs: new Set() }; aisles.push(a); }
    return a;
  };
  faces.forEach((f, i) => { if (!faceUse[i].used) return; const a = aisleOf(f); faceUse[i].groups.forEach((g) => a.groups.add(g)); faceUse[i].subs.forEach((s) => a.subs.add(s)); });
  aisles.sort((a, b) => a.x - b.x);
  aisles.forEach((a, i) => { a.no = i + 1; a.name = `Gang ${i + 1}`; });
  for (const col of columns) {
    const a = aisleOf(col.face);
    const side = col.face.dir > 0 ? 'links' : 'rechts';
    where(col.p, null, col.stand, col.look, `${a.name} · ${[...a.groups].join(' & ')}`, `Regal ${side}, ${col.zc < gMid ? 'vorderer' : 'hinterer'} Teil`);
  }
  for (const a of aisles) aisleSign(a.x, 3.55, GZ[0][0] - 0.9 - (a.no % 2) * 0.8, String(a.no), [...a.groups].join(' & '), [...a.subs].slice(0, 4).join(' · '));
  const headTex = new Map();
  for (const k of usedG) {
    const groups = new Set();
    faces.forEach((f, i) => { if (f.g === k && faceUse[i].used) faceUse[i].groups.forEach((g) => groups.add(g)); });
    const title = [...groups].join(' · ');
    if (!title) continue;
    if (!headTex.has(title)) {
      headTex.set(title, new THREE.MeshStandardMaterial({ map: canvasTex(512, 128, (x, w, h) => {
        x.fillStyle = brand; x.fillRect(0, 0, w, h);
        x.strokeStyle = '#f3e6cf'; x.lineWidth = 3; x.strokeRect(7, 7, w - 14, h - 14);
        x.fillStyle = '#fbf3e6'; x.textAlign = 'center'; x.textBaseline = 'middle';
        let fs = 54; x.font = `italic bold ${fs}px Georgia, serif`;
        while (x.measureText(title).width > w - 40 && fs > 24) { fs -= 2; x.font = `italic bold ${fs}px Georgia, serif`; }
        x.fillText(title, w / 2, h / 2 + 2);
      }), roughness: 0.6 }));
    }
    const mat = headTex.get(title);
    const cx = k < 0 ? X0 + 0.3 : gondolas[k], wd = k < 0 ? FD : 2 * FD + 0.06;
    for (const [za, zb] of GZ) {
      for (const [zz, ryy] of [[za - 0.035, Math.PI], [zb + 0.035, 0]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, wd / 4), mat);
        m.position.set(cx, GH + 0.07 + wd / 8 + 0.02, zz); m.rotation.y = ryy; group.add(m);
      }
      vbox(cx - wd / 2, GH + 0.07, za - 0.03, cx + wd / 2, GH + 0.09 + wd / 4 + 0.04, za - 0.025, WOOD_D);
      vbox(cx - wd / 2, GH + 0.07, zb + 0.025, cx + wd / 2, GH + 0.09 + wd / 4 + 0.04, zb + 0.03, WOOD_D);
    }
  }

  // ============================================================== Tische mit Etagere (Wohnaccessoires + Mittelgang)
  const TW = 1.2, TH = 0.78, UH = 1.2;
  const smalls = objs((p) => p.place === 'top' && p.cat !== 'Leuchten' && !isPlanty(p));
  smalls.sort((a, b) => (a.cat === 'Textilien' ? 0 : 1) - (b.cat === 'Textilien' ? 0 : 1) || a.sub.localeCompare(b.sub));
  const tableLamps = objs((p) => p.place === 'top' && p.cat === 'Leuchten' && !isPlanty(p));
  const decoPool = smalls.filter((p) => sizeOfModel(p).h < 0.6 && sizeOfModel(p).w < 0.6);
  const tables = [];
  // Tisch anlegen (Länge entlang z); Reihen: Westkante, Ostkante, obere Etage
  function addTable(tx, tz, TL, place, detail, standX = null) {
    vbox(tx - TW / 2, TH - 0.04, tz - TL / 2, tx + TW / 2, TH, tz + TL / 2, WOOD);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) vbox(tx + sx * (TW / 2 - 0.08) - 0.03, 0, tz + sz * (TL / 2 - 0.08) - 0.03, tx + sx * (TW / 2 - 0.08) + 0.03, TH - 0.04, tz + sz * (TL / 2 - 0.08) + 0.03, WOOD_D);
    vbox(tx - TW / 2 + 0.1, 0.18, tz - TL / 2 + 0.1, tx + TW / 2 - 0.1, 0.21, tz + TL / 2 - 0.1, WOOD_D);
    vbox(tx - 0.22, UH - 0.035, tz - TL / 2 + 0.3, tx + 0.22, UH, tz + TL / 2 - 0.3, WOOD);
    for (const sz of [-1, 1]) vbox(tx - 0.025, TH, tz + sz * (TL / 2 - 0.45) - 0.025, tx + 0.025, UH - 0.035, tz + sz * (TL / 2 - 0.45) + 0.025, WOOD_D);
    // unten auf der Fußleiste: Körbe und Decken
    for (let zz = tz - TL / 2 + 0.35; zz < tz + TL / 2 - 0.3; zz += 0.5) filler(tx + (R() - 0.5) * 0.4, 0.21, zz, R() * 3, 0.3);
    collide(tx - TW / 2, tx + TW / 2, tz - TL / 2, tz + TL / 2, 1.0);
    const t = { tx, tz, TL, place, detail, standX, rows: [
      { dx: -0.36, y: TH, ry: -Math.PI / 2, len: TL - 0.15, items: [], fill: 0 },
      { dx: 0.36, y: TH, ry: Math.PI / 2, len: TL - 0.15, items: [], fill: 0 },
      { dx: 0, y: UH, ry: -Math.PI / 2, len: TL - 0.7, maxH: 0.55, items: [], fill: 0 },
    ] };
    tables.push(t);
    return t;
  }
  const wOf = (p) => Math.max(0.16, Math.min(sizeOfModel(p).w, 0.9)) + 0.1;
  // Reihe auffüllen: erst die Artikel (offiziell), dann Wiederholungen (Deko-Füllung)
  function fillRows(rowsList, regItems, pool, maxIter = 400) {
    const left = [...regItems];
    for (const row of rowsList) {
      for (let i = 0; i < left.length;) {
        const p = left[i], w = wOf(p), s = sizeOfModel(p);
        if (row.fill + w <= row.len && (!row.maxH || s.h <= row.maxH)) { row.items.push({ p, w, reg: true }); row.fill += w; left.splice(i, 1); }
        else i++;
      }
    }
    if (pool.length) for (const row of rowsList) {
      for (let n = 0; n < maxIter; n++) {
        let ok = false;
        for (let tries = 0; tries < 6; tries++) {
          const p = pool[Math.floor(R() * pool.length)], w = wOf(p), s = sizeOfModel(p);
          if (row.fill + w <= row.len && (!row.maxH || s.h <= row.maxH)) { row.items.push({ p, w, reg: false }); row.fill += w; ok = true; break; }
        }
        if (!ok) break;
      }
    }
    return left;
  }
  function placeTables() {
    for (const t of tables) {
      t.rows.forEach((row, r) => {
        let zz = t.tz - row.fill / 2;
        for (const it of row.items) {
          const p = it.p, v = it.reg ? p.variants[0] : repVariant(p), o = createObject(p, v), s = sizeOfModel(p);
          o.scale.setScalar(Math.min(1, 0.9 / Math.max(0.01, s.w)));
          const cz = zz + it.w / 2;
          o.position.set(t.tx + row.dx + (it.reg ? 0 : (R() - 0.5) * 0.08), row.y + 0.002, cz); o.rotation.y = row.ry + (it.reg ? 0 : (R() - 0.5) * 0.5);
          show(p, v, o);
          if (it.reg) {
            if (r < 2) tag(p, t.tx + Math.sign(row.dx) * (TW / 2 + 0.002), TH - 0.06, cz, row.ry, 0, 0.8);
            else tag(p, t.tx - 0.222, UH - 0.06, cz, row.ry, 0, 0.7);
            const sx = t.standX ?? t.tx + (r === 1 ? 1 : -1) * (TW / 2 + 0.75);
            where(p, v, new V3(sx, 0, cz), new V3(t.tx + row.dx, row.y + Math.min(0.3, s.h / 2), cz), t.place, t.detail);
          }
          zz += it.w;
        }
      });
    }
  }

  // ============================================================== 2. Wohnaccessoires (vorn, zwischen Gondeln und Mittelgang)
  const PZ = gMid - 0.2;                              // Spiegelwand / Grenze zur Galerie
  const accX0 = ACC0, accX1 = MX0, accZ0 = FRONT, accZ1 = PZ - 0.1;
  // niedrige Regalwand zum Gondelgang (mit Durchgang in der Mitte)
  {
    const zc = (accZ0 + accZ1) / 2, gap = 1.0;
    for (const [za, zb] of [[accZ0 + 0.2, zc - gap], [zc + gap, accZ1 - 0.2]]) {
      const x0 = accX0 - 0.25, x1 = accX0 + 0.25;
      vbox(x0, 0, za, x1, 0.1, zb, WOOD_D);
      for (const y of [0.55, 1.0]) vbox(x0, y - 0.03, za, x1, y, zb, WOOD);
      vbox(accX0 - 0.02, 0.1, za, accX0 + 0.02, 1.0, zb, WOOD_D);
      for (const zz of [za, zb - 0.04]) vbox(x0, 0, zz, x1, 1.0, zz + 0.04, WOOD_D);
      collide(x0, x1, za, zb, 1.05);
      for (const sd of [-1, 1]) for (const y of [0.1, 0.55]) for (let zz = za + 0.25; zz < zb - 0.2; zz += 0.4 + R() * 0.15) filler(accX0 + sd * 0.13, y, zz, R() * 3, 0.3);
      for (let zz = za + 0.5; zz < zb - 0.3; zz += 1.4 + R() * 0.6) plant(accX0 + (R() - 0.5) * 0.15, zz, 0.75, 1.0, [0xd9c9b0, 0x6b4a3a, 0x8f9a7a][Math.floor(R() * 3)]);
    }
  }
  // Etageren-Tische im Raster
  {
    const xa = accX0 + 0.25 + 1.4 + TW / 2, xb = accX1 - 1.4 - TW / 2, pitchX = TW + 1.5;
    const nx = Math.max(1, Math.floor((xb - xa) / pitchX) + 1);
    const TL = 2.2, za = accZ0 + 1.3 + TL / 2, zb = accZ1 - 2.0 - TL / 2, pitchZ = TL + 1.3;
    const nz = Math.max(1, Math.floor((zb - za) / pitchZ) + 1);
    const ox = (xb - xa - (nx - 1) * pitchX) / 2, oz = (zb - za - (nz - 1) * pitchZ) / 2;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const tx = xa + ox + i * pitchX, tz = za + oz + j * pitchZ;
      addTable(tx, tz, TL, 'Wohnaccessoires · Deko & Kissen', `Tisch ${j + 1}. Reihe, ${i + 1}. von links`);
    }
  }
  hangSign((accX0 + accX1) / 2, 3.45, accZ0 + 0.4, 'Wohnaccessoires', 'Vasen · Kerzen · Kissen · Körbe · Spiegel', false);

  // ============================================================== 3. Galerie (hinten links) + Spiegelwand
  const GT = 0.2, GWH = 3.5, galX0 = ACC0, galX1 = MX0 - 0.1, galZ0 = PZ, galZ1 = Z1;
  const pOpen = galX1 - 3.2;                          // Durchgang Wohnaccessoires → Galerie
  const rOpen = [(galZ0 + galZ1) / 2 - 2.0, (galZ0 + galZ1) / 2 + 2.0];   // großer Durchgang zum Mittelgang
  const cx = (galX0 + galX1) / 2;
  const segsG = [
    { x0: galX0, z0: galZ0, x1: pOpen, z1: galZ0, name: 'P' },
    { x0: galX0, z0: galZ0, x1: galX0, z1: galZ1, name: 'L' },
    { x0: galX1, z0: galZ0, x1: galX1, z1: rOpen[0], name: 'R' },
    { x0: galX1, z0: rOpen[1], x1: galX1, z1: galZ1, name: 'R' },
  ];
  if (galZ1 - galZ0 > 9) segsG.push({ x0: cx, z0: galZ0 + 3.0, x1: cx, z1: galZ1 - 3.0, name: 'C' });
  for (const sg of segsG) {
    const alongX = sg.z0 === sg.z1;
    const box2 = (d0, d1, y0, y1, hex, ext = 0) => (alongX
      ? vbox(sg.x0 - ext, y0, sg.z0 + d0, sg.x1 + ext, y1, sg.z0 + d1, hex)
      : vbox(sg.x0 + d0, y0, sg.z0 - ext, sg.x0 + d1, y1, sg.z1 + ext, hex));
    box2(-GT / 2, GT / 2, 0, GWH, GALLERY);
    for (const sd of [-1, 1]) {
      const f = sd * GT / 2, o = (d) => [Math.min(f, f + sd * d), Math.max(f, f + sd * d)];
      box2(...o(0.02), 0, 0.95, GALLERY_L);
      box2(...o(0.04), 0.93, 0.98, CREAM);
      box2(...o(0.03), 0, 0.14, CREAM);
      box2(...o(0.07), GWH - 0.08, GWH, CREAM);
    }
    if (alongX) collide(sg.x0, sg.x1, sg.z0 - GT / 2 - 0.05, sg.z0 + GT / 2 + 0.05, GWH);
    else collide(sg.x0 - GT / 2 - 0.05, sg.x0 + GT / 2 + 0.05, sg.z0, sg.z1, GWH);
    for (const [xx, zz] of [[sg.x0, sg.z0], [sg.x1, sg.z1]]) vbox(xx - GT / 2 - 0.06, 0, zz - GT / 2 - 0.06, xx + GT / 2 + 0.06, GWH + 0.05, zz + GT / 2 + 0.06, CREAM);
  }
  // Rückwand der Galerie: ebenfalls dunkelgrün mit Lambris
  vbox(galX0, 0, galZ1 - 0.02, galX1, GWH, galZ1, GALLERY);
  vbox(galX0, 0, galZ1 - 0.04, galX1, 0.95, galZ1 - 0.02, GALLERY_L);
  vbox(galX0, 0.93, galZ1 - 0.06, galX1, 0.98, galZ1 - 0.02, CREAM);
  vbox(galX0, GWH - 0.08, galZ1 - 0.09, galX1, GWH, galZ1 - 0.02, CREAM);
  // Sturz über dem großen Durchgang (mit Schild)
  vbox(galX1 - GT / 2, GWH - 0.5, rOpen[0], galX1 + GT / 2, GWH, rOpen[1], GALLERY);
  // Wandläufe zum Behängen: Startpunkt, Endpunkt, Normale (zeigt zum Betrachter)
  const run = (ax, az, bx, bz, nx, nz, label, kind = 'pic') => ({ a: new V3(ax, 0, az), b: new V3(bx, 0, bz), n: new V3(nx, 0, nz), label, kind, t: 0.15, cols: [] });
  const off = GT / 2 + 0.005, inset = GT / 2 + 0.2;
  const picRuns = [
    run(galX1 + off, galZ0 + 0.3, galX1 + off, rOpen[0] - 0.2, 1, 0, 'Galerie · Wand am Mittelgang, vorn', 'lamp'),
    run(galX1 + off, rOpen[1] + 0.2, galX1 + off, galZ1 - 0.3, 1, 0, 'Galerie · Wand am Mittelgang, hinten', 'lamp'),
    run(galX0 + inset, galZ1 - 0.025, galX1 - inset, galZ1 - 0.025, 0, -1, 'Galerie · Rückwand'),
    run(galX0 + off, galZ0 + inset, galX0 + off, galZ1 - 0.2, 1, 0, 'Galerie · linke Wand'),
    run(galX1 - off, galZ1 - 0.2, galX1 - off, rOpen[1] + 0.2, -1, 0, 'Galerie · rechte Wand, hinten'),
    run(galX1 - off, rOpen[0] - 0.2, galX1 - off, galZ0 + inset, -1, 0, 'Galerie · rechte Wand, vorn'),
    run(pOpen - 0.2, galZ0 + off, galX0 + inset, galZ0 + off, 0, 1, 'Galerie · Wand zu den Wohnaccessoires'),
  ];
  if (segsG.some((s) => s.name === 'C')) {
    picRuns.push(run(cx - off, galZ0 + 3.2, cx - off, galZ1 - 3.2, -1, 0, 'Galerie · Mittelwand, linke Seite'));
    picRuns.push(run(cx + off, galZ1 - 3.2, cx + off, galZ0 + 3.2, 1, 0, 'Galerie · Mittelwand, rechte Seite'));
  }
  picRuns.push(run(galX0 - off, galZ1 - 0.3, galX0 - off, galZ0 + 0.3, -1, 0, `Galerie · Außenwand am Gang ${aisles.length}`));
  const mirrorRuns = [run(galX0 + inset, galZ0 - off, pOpen - 0.15, galZ0 - off, 0, -1, 'Wohnaccessoires · Spiegelwand')];
  // Petersburger Hängung: Spalten aus bis zu drei Bildern übereinander, große Bilder allein
  const yMin = 1.05, yMax = GWH - 0.14, HMAX = yMax - yMin;
  function hangInto(runs, list, regMode) {
    const left = [...list];
    for (const r of runs) {
      const len = r.a.distanceTo(r.b);
      for (;;) {
        // nächste Spalte
        const fits = (p) => { const s = sizeOfModel(p); return s.h <= HMAX && r.t + s.w <= len - 0.1; };
        let i = regMode ? left.findIndex(fits) : -1, first = null;
        if (regMode) { if (i < 0) break; first = left.splice(i, 1)[0]; }
        else { for (let k = 0; k < 8 && !first; k++) { const p = list[Math.floor(R() * list.length)]; if (fits(p)) first = p; } if (!first) break; }
        const col = [first]; let w = sizeOfModel(first).w, sumH = sizeOfModel(first).h;
        while (col.length < 3 && sizeOfModel(col[0]).h <= 1.25) {
          const ok = (p) => { const s = sizeOfModel(p); return s.h <= 1.25 && sumH + 0.13 + s.h <= HMAX && r.t + Math.max(w, s.w) <= len - 0.1; };
          let nx = null;
          if (regMode) { const j = left.findIndex(ok); if (j >= 0) nx = left.splice(j, 1)[0]; }
          else for (let k = 0; k < 6 && !nx; k++) { const p = list[Math.floor(R() * list.length)]; if (ok(p)) nx = p; }
          if (!nx) break;
          col.push(nx); w = Math.max(w, sizeOfModel(nx).w); sumH += 0.13 + sizeOfModel(nx).h;
        }
        r.cols.push({ items: col, w, sumH, reg: regMode, t: r.t });
        r.t += w + 0.2 + (regMode ? 0.05 : R() * 0.1);
      }
    }
    return left;
  }
  function placeRuns(runs) {
    for (const r of runs) {
      const dir = r.b.clone().sub(r.a).normalize(), ry = Math.atan2(r.n.x, r.n.z);
      for (const c of r.cols) {
        const pos = r.a.clone().addScaledVector(dir, c.t + c.w / 2);
        const yc = c.items.length === 1 ? THREE.MathUtils.clamp(2.05, yMin + sizeOfModel(c.items[0]).h / 2, yMax - sizeOfModel(c.items[0]).h / 2) : (yMin + yMax) / 2 + 0.05;
        let top = Math.min(yMax, yc + c.sumH / 2);
        const regs = [];
        for (const p of c.items) {
          const s = sizeOfModel(p), y = top - s.h / 2;
          const v = c.reg ? p.variants[0] : repVariant(p), o = createObject(p, v);
          o.position.set(pos.x + r.n.x * 0.004, y, pos.z + r.n.z * 0.004); o.rotation.y = ry;
          show(p, v, o);
          if (c.reg) regs.push({ p, v, y });
          top -= s.h + 0.13;
        }
        regs.forEach(({ p, v, y }, j) => {
          const tp = pos.clone().addScaledVector(dir, (j - (regs.length - 1) / 2) * 0.2).addScaledVector(r.n, 0.035);
          tag(p, tp.x, 0.86, tp.z, ry, 0, 0.6);
          where(p, v, pos.clone().addScaledVector(r.n, 1.3), new V3(pos.x, y, pos.z), r.label.split(' · ')[0] + ' · Bilder & Wanddeko', r.label.split(' · ')[1] || '');
        });
      }
    }
  }
  const hangables = objs((p) => p.place === 'wall' && p.cat !== 'Spiegel' && !isPlanty(p));
  // Wandleuchten zuerst (an die Wand zum Mittelgang, gegenüber der Leuchtenabteilung), dann große vor kleinen Bildern
  hangables.sort((a, b) => (b.cat === 'Leuchten') - (a.cat === 'Leuchten') || sizeOfModel(b).h * sizeOfModel(b).w - sizeOfModel(a).h * sizeOfModel(a).w);
  const wallLeft = hangInto(picRuns, hangables, true);
  if (wallLeft.length) stats.wallMissing = wallLeft.length;
  {
    const st = canvasTex(1024, 160, (c, w, h) => {
      c.fillStyle = '#26382c'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#c9a24e'; c.lineWidth = 4; c.strokeRect(10, 10, w - 20, h - 20);
      c.fillStyle = '#f3ead8'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = 'italic bold 70px Georgia, serif'; c.fillText('Galerie', w / 2, h * 0.4);
      c.font = '30px Georgia, serif'; c.fillStyle = '#c9a24e'; c.fillText('Bilder · Bildersets · Wanddeko · Wandleuchten', w / 2, h * 0.78);
    });
    const sm = new THREE.MeshStandardMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.12 });
    for (const sd of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.5), sm);
      m.position.set(galX1 + sd * (GT / 2 + 0.01), GWH - 0.25, (rOpen[0] + rOpen[1]) / 2); m.rotation.y = sd * Math.PI / 2; group.add(m);
    }
  }
  // Spiegel (echte Spiegel, nicht gebacken) an der Spiegelwand; was nicht passt, an die Außenwand der Galerie
  {
    const mirrors = objs((p) => p.cat === 'Spiegel' && (p.place === 'wall' || p.place === 'floor'));
    mirrors.sort((a, b) => (b.place === 'floor') - (a.place === 'floor'));     // Standspiegel an die Spiegelwand, nicht in den Gang
    const runs = [...mirrorRuns, picRuns.at(-1)];    // was nicht passt: hinter den Bildern auf der Außenwand weiter
    let ri = 0;
    for (const p of mirrors) {
      const s = sizeOfModel(p), w = s.w + 0.35;
      while (ri < runs.length && runs[ri].t + w > runs[ri].a.distanceTo(runs[ri].b)) ri++;
      if (ri >= runs.length) { stats.mirrorMissing = (stats.mirrorMissing || 0) + 1; continue; }
      const r = runs[ri], dir = r.b.clone().sub(r.a).normalize(), ry = Math.atan2(r.n.x, r.n.z);
      const c = r.a.clone().addScaledVector(dir, r.t + w / 2);
      const v = p.variants[0], o = createObject(p, v);
      if (p.place === 'floor') o.position.set(c.x + r.n.x * (s.d / 2 + 0.06), 0.06, c.z + r.n.z * (s.d / 2 + 0.06));
      else o.position.set(c.x + r.n.x * 0.004, THREE.MathUtils.clamp(1.65, 1.05 + s.h / 2, GWH - 0.15 - s.h / 2), c.z + r.n.z * 0.004);
      o.rotation.y = ry;
      show(p, v, o, { bake: false });
      o.traverse((m) => { if (m.isMesh && m.name === 'mirrorSurface') mirrorSurfaces.push(m); });
      if (p.place === 'floor') collide(o.position.x - s.w / 2, o.position.x + s.w / 2, o.position.z - s.d / 2, o.position.z + s.d / 2, s.h);
      const tp = c.clone().addScaledVector(r.n, p.place === 'floor' ? 0.035 : 0.035).addScaledVector(dir, w / 2 - 0.12);
      tag(p, tp.x, 0.86, tp.z, ry, 0, 0.6);
      where(p, v, c.clone().addScaledVector(r.n, 1.5), new V3(o.position.x, p.place === 'floor' ? Math.min(1.5, s.h * 0.6) : o.position.y, o.position.z), r.label.split(' · ')[0] + ' · Spiegel', r.label.split(' · ')[1]);
      r.t += w;
    }
    stats.mirrors = mirrorSurfaces.length;
  }
  hangInto(picRuns, hangables.filter((p) => p.cat !== 'Leuchten' && sizeOfModel(p).h <= HMAX), false);
  placeRuns(picRuns);
  stats.pictures = picRuns.reduce((a, r) => a + r.cols.reduce((b, c) => b + c.items.length, 0), 0);

  // ============================================================== 4. Leuchten (rechts vorn): Regalreihen, darüber die Deckenleuchten
  const LX0 = MX1 + 0.45, LX1 = ST.x0 - 1.3, LZ0 = FRONT + 3.4, LZ1 = FRONT + 13.0;
  const RD = 1.0, RH = 1.12, RISER = 2.0, ROWP = 3.5;
  const rowsZ = [];
  for (let z = LZ0 + RD / 2; z + RD / 2 <= LZ1 + 0.01; z += ROWP) rowsZ.push(z);
  const lampRows = [];
  for (const rz of rowsZ) {
    // Gestell: Sockel, zwei Fachböden je Seite, Deckplatte, Mittelwand, Aufsatzbrett auf Stützen
    vbox(LX0, 0, rz - RD / 2 + 0.03, LX1, 0.1, rz + RD / 2 - 0.03, WOOD_D);
    vbox(LX0, 0.55, rz - RD / 2, LX1, 0.58, rz + RD / 2, WOOD);
    vbox(LX0 - 0.02, RH - 0.04, rz - RD / 2 - 0.02, LX1 + 0.02, RH, rz + RD / 2 + 0.02, WOOD);
    vbox(LX0, 0.1, rz - 0.02, LX1, RH - 0.04, rz + 0.02, PANEL);
    for (let x = LX0; x <= LX1 + 0.01; x += (LX1 - LX0) / Math.max(1, Math.round((LX1 - LX0) / 1.3))) {
      vbox(x - 0.03, 0, rz - RD / 2, x + 0.03, RH - 0.04, rz + RD / 2, WOOD_D);
      vbox(x - 0.02, RH, rz - 0.02, x + 0.02, RISER, rz + 0.02, WOOD_D);
    }
    vbox(LX0, RISER - 0.03, rz - 0.12, LX1, RISER, rz + 0.12, WOOD);
    collide(LX0, LX1, rz - RD / 2, rz + RD / 2, RH);
    // Fachböden: günstige Füllung (Kartons, Körbe, Decken, Bücher)
    for (const sd of [-1, 1]) for (const y of [0.1, 0.58]) for (let x = LX0 + 0.25; x < LX1 - 0.2; x += 0.34 + R() * 0.2) filler(x, y, rz + sd * 0.25, R() * 3, 0.3);
    const lane = (dz, y, maxH, ry) => ({ y, dz, maxH, ry, len: LX1 - LX0 - 0.2, items: [], fill: 0, rz });
    lampRows.push({ rz, lanes: [lane(-0.28, RH, 0.84, Math.PI), lane(0.28, RH, 0.84, 0), lane(0, RISER, 0.4, 0)] });
  }
  {
    // Tischleuchten (offiziell) auf die Deckplatten, dann Wiederholungen: Leuchten und Deko gemischt
    const lanes = lampRows.flatMap((r) => r.lanes);
    const wL = (p) => Math.max(0.2, Math.min(sizeOfModel(p).w, 0.8)) + 0.16;
    const left = [...tableLamps];
    for (const ln of lanes.filter((l) => l.y === RH)) for (let i = 0; i < left.length;) {
      const p = left[i], w = wL(p);
      if (ln.fill + w <= ln.len) { ln.items.push({ p, w, reg: true }); ln.fill += w; left.splice(i, 1); } else i++;
    }
    const mixed = [...tableLamps, ...tableLamps, ...decoPool];
    for (const ln of lanes) for (let n = 0; n < 200 && mixed.length; n++) {
      let ok = false;
      for (let k = 0; k < 6 && !ok; k++) {
        const p = mixed[Math.floor(R() * mixed.length)], w = wL(p) + R() * 0.25;
        if (ln.fill + w <= ln.len && sizeOfModel(p).h <= ln.maxH) { ln.items.push({ p, w, reg: false }); ln.fill += w; ok = true; }
      }
      if (!ok) break;
    }
    if (left.length) stats.tableLampMissing = left.length;
    lampRows.forEach((row, ri) => row.lanes.forEach((ln) => {
      // gleichmäßig über die Länge verteilt (Luft zwischen den Stücken)
      const gap = (ln.len - ln.fill) / (ln.items.length + 1);
      let x = LX0 + 0.1 + gap;
      for (const it of ln.items) {
        const p = it.p, v = it.reg ? p.variants[0] : repVariant(p), o = createObject(p, v), s = sizeOfModel(p);
        const cxl = x + it.w / 2;
        if (s.w > 0.8) o.scale.setScalar(0.8 / s.w);
        o.position.set(cxl, ln.y + 0.002, ln.rz + ln.dz); o.rotation.y = ln.ry + (it.reg ? 0 : (R() - 0.5) * 0.6);
        show(p, v, o);
        if (it.reg) {
          const sd = Math.sign(ln.dz) || 1;
          tag(p, cxl, RH - 0.06, ln.rz + sd * (RD / 2 + 0.023), sd > 0 ? 0 : Math.PI, 0, 0.75);
          where(p, v, new V3(cxl, 0, ln.rz + sd * (RD / 2 + 1.0)), new V3(cxl, ln.y + Math.min(0.4, s.h / 2), ln.rz + ln.dz), 'Leuchten · Tischleuchten', `Regalreihe ${ri + 1}, ${sd > 0 ? 'Rückseite' : 'Vorderseite'}`);
        }
        x += it.w + gap;
      }
    }));
  }
  // Deckenleuchten: längs über den Regalreihen, unregelmäßig verteilt und verschieden hoch
  const ceil = objs((p) => p.place === 'ceiling' && !isPlanty(p));
  if (ceil.length && lampRows.length) {
    vbox(LX0 - 0.5, SLAB_Y - 0.06, LZ0 - 0.6, LX1 + 0.5, SLAB_Y - 0.02, LZ1 + 0.6, 0x3b2f29);       // dunkles Deckenfeld
    // Reihen: über jedem Regal; reicht das nicht, zusätzlich über den Gängen
    const lines = rowsZ.map((z) => ({ z, list: [] }));
    for (let i = 0; i + 1 < rowsZ.length; i++) lines.push({ z: (rowsZ[i] + rowsZ[i + 1]) / 2, list: [], aisle: true });
    const cap = (LX1 - LX0 - 0.4);
    const wC = (p) => Math.max(0.45, sizeOfModel(p).w) + 0.45;
    const used = (l) => l.list.reduce((a, q) => a + wC(q), 0);
    const rowL = lines.filter((l) => !l.aisle), aisL = lines.filter((l) => l.aisle);
    let li = 0;
    for (const p of [...ceil].sort((a, b) => sizeOfModel(b).w - sizeOfModel(a).w)) {
      // reihum über die Regalreihen; sind sie voll, über die Gänge
      let target = null;
      for (let k = 0; k < rowL.length && !target; k++) { const l = rowL[(li + k) % rowL.length]; if (used(l) + wC(p) <= cap) { target = l; li = (li + k + 1) % rowL.length; } }
      if (!target) target = aisL.find((l) => used(l) + wC(p) <= cap);
      if (!target) { stats.ceilMissing = (stats.ceilMissing || 0) + 1; continue; }
      target.list.push(p);
    }
    lines.forEach((ln, i) => {
      if (!ln.list.length) return;
      // Reihenfolge mischen, damit große und kleine abwechseln
      const list = ln.list.map((p, k) => ({ p, k: (k * 7 + i * 3) % ln.list.length })).sort((a, b) => a.k - b.k).map((e) => e.p);
      const tot = list.reduce((a, p) => a + wC(p), 0), free = cap - tot;
      // unregelmäßige Abstände: Zufallsgewichte für die Lücken
      const wts = list.map(() => 0.4 + R()), wsum = wts.reduce((a, b) => a + b, 0) + 0.7;
      let x = LX0 + 0.2 + free * 0.35 / wsum;
      list.forEach((p, k) => {
        const s = sizeOfModel(p), cxl = x + wC(p) / 2, z = ln.z + (R() - 0.5) * 0.35;
        const lowest = ln.aisle ? 2.35 : RISER + 0.55;
        const top = THREE.MathUtils.clamp(SLAB_Y - 0.3 - R() * 0.9, Math.min(lowest + s.h, SLAB_Y - 0.1), SLAB_Y - 0.1);
        const v = p.variants[0], o = createObject(p, v);
        o.position.set(cxl, top, z); o.rotation.y = R() * Math.PI;
        show(p, v, o);
        if (top < SLAB_Y - 0.08) structure.push(colorize(new THREE.CylinderGeometry(0.006, 0.006, SLAB_Y - top, 5).translate(cxl, (SLAB_Y + top) / 2, z), 0x222222));
        const sz = ln.aisle ? z : ln.z - RD / 2 - 1.0;
        where(p, v, new V3(cxl, 0, sz), new V3(cxl, top - Math.min(s.h, 1.2) / 2, z), 'Leuchten · Deckenleuchten', ln.aisle ? `über dem Gang hinter Regalreihe ${i - rowsZ.length + 1}` : `über Regalreihe ${i + 1}`);
        x += wC(p) + free * wts[k] / wsum;
      });
    });
    stats.ceilingLamps = ceil.length;
  }
  hangSign((LX0 + LX1) / 2, 3.5, LZ0 - 0.9, 'Leuchten', 'Deckenleuchten · Tischleuchten · Lampenschirme', false);

  // ============================================================== 5. Teppiche (rechts hinten): eng an Kleiderstangen, sehr große als Rollen + Stapel
  const rugs = objs((p) => p.place === 'rug');
  const BIG = (p) => { const s = sizeOfModel(p); return Math.max(s.w, s.d) > 3.3 || s.w * s.d > 8; };
  const TZ0 = LZ1 + 1.0, TZ1 = Z1 - 4.0;               // dahinter: Türen-Musterwand
  const normal = rugs.filter((p) => !BIG(p)), big = rugs.filter(BIG);
  const RPITCH = 0.36, TILT = 0.62, BAR = 2.55, PX = 1.02, metal = 0x3b3f44, BRASS = 0xb8913f;
  const perRail = Math.max(1, Math.floor((TZ1 - TZ0 - 1.0) / RPITCH));
  const railXs = [];
  for (let x = MX1 + 0.6 + PX + 0.4; x + PX + 0.1 <= LX1 + 0.5; x += 2 * PX + 2.2) railXs.push(x);
  const nRails = Math.min(railXs.length, Math.max(big.length ? 1 : Math.min(2, railXs.length), Math.ceil(normal.length / perRail)));
  const per = Math.min(perRail, Math.ceil(normal.length / nRails));
  const rails = [];
  normal.forEach((p, i) => { const r = Math.floor(i / per); if (r >= nRails) { big.push(p); return; } (rails[r] ||= []).push(p); });
  rails.forEach((list, r) => {
    const rx = railXs[r], z0 = TZ0, z1 = z0 + 0.7 + list.length * RPITCH;
    for (const zz of [z0, z1]) {
      for (const sx of [-1, 1]) {
        vbox(rx + sx * PX - 0.03, 0, zz - 0.03, rx + sx * PX + 0.03, BAR + 0.12, zz + 0.03, metal);
        vbox(rx + sx * PX - 0.04, 0, zz - 0.32, rx + sx * PX + 0.04, 0.05, zz + 0.32, metal);
        structure.push(colorize(new THREE.SphereGeometry(0.045, 12, 8).translate(rx + sx * PX, BAR + 0.15, zz), BRASS));
      }
      vbox(rx - PX, BAR + 0.04, zz - 0.03, rx + PX, BAR + 0.1, zz + 0.03, metal);
    }
    structure.push(colorize(new THREE.CylinderGeometry(0.022, 0.022, z1 - z0 + 0.1, 12).rotateX(Math.PI / 2).translate(rx, BAR, (z0 + z1) / 2), BRASS));
    collide(rx - 1.06, rx + 1.06, z0 - 0.33, z1 + 0.33, BAR);
    list.forEach((p, i) => {
      const v = p.variants[0], o = createObject(p, v), s = sizeOfModel(p);
      const long = Math.max(s.w, s.d), short = Math.min(s.w, s.d), swap = s.w > s.d;
      const k = Math.min(1, 2.3 / long, 1.85 / short);
      const zc = z0 + 0.5 + i * RPITCH;
      o.rotation.set(-Math.PI / 2, TILT, swap ? Math.PI / 2 : 0, 'YXZ');
      o.scale.setScalar(k);
      o.position.set(rx, BAR - 0.1 - long * k / 2, zc);
      show(p, v, o, { minSize: 0.02 });
      const u = new V3(Math.cos(TILT), 0, -Math.sin(TILT));
      structure.push(colorize(new THREE.BoxGeometry(short * k + 0.04, 0.05, 0.03).rotateY(TILT).translate(rx, BAR - 0.1, zc), metal));
      structure.push(colorize(new THREE.BoxGeometry(0.012, 0.09, 0.012).translate(rx, BAR - 0.04, zc), metal));
      const tp = new V3(rx, BAR - 0.2, zc).addScaledVector(u, -(short * k) / 2 + 0.2);
      tag(p, tp.x - 0.02, tp.y, tp.z - 0.03, Math.PI + TILT, 0, 0.7);
      where(p, v, new V3(rx - 1.9, 0, zc - 0.3), new V3(rx - 0.4, 1.4, zc), 'Teppiche · an der Kleiderstange', `Stange ${r + 1}, ${i + 1}. Teppich von vorn`);
    });
  });
  // Sehr große Teppiche: Rollen in einem Holzgestell + ein aufgeschlagener Stapel am Boden
  if (big.length) {
    const bx0 = (rails.length ? railXs[rails.length - 1] + PX + 1.6 : MX1 + 1.0), bx1 = X1 - 0.2;
    const bz0 = Math.max(TZ0 - 0.6, ST.z1 + 0.4), bz1 = TZ1;
    const rugMatOf = (o) => { let best = null, area = -1; o.traverse((m) => { if (m.isMesh && m.material?.map) { const bb = new THREE.Box3().setFromObject(m), s = bb.getSize(new V3()); if (s.x * s.z > area) { area = s.x * s.z; best = m.material; } } }); return best; };
    // Rollen: liegend (entlang x), in Stapeln zu je 3–2–1 übereinander, nebeneinander entlang z
    const rollX0 = Math.max(bx0, bx1 - 3.4), rollLen = bx1 - rollX0 - 0.2;
    const dRoll = 0.3, rollStep = dRoll + 0.03;
    const order = [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [1, 2]];
    let zc = bz1 - 0.3, slot = 0;
    const cradle = [];
    big.forEach((p) => {
      if (slot >= order.length) { slot = 0; zc -= 3 * rollStep + 0.5; }
      if (slot === 0) cradle.push(zc);
      const [ix, iy] = order[slot++];
      const v = p.variants[0], src = createObject(p, v), m = rugMatOf(src), s = sizeOfModel(p);
      const len = Math.min(rollLen, Math.min(s.w, s.d)), r = dRoll / 2;
      const roll = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20, 1, false), m || new THREE.MeshStandardMaterial({ color: 0x9a6b4f }));
      body.rotation.z = Math.PI / 2; roll.add(body);
      const endM = new THREE.MeshStandardMaterial({ color: 0xe4d8c4, roughness: 1 });
      for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(r * 0.98, 20), endM); e.rotation.y = sx * Math.PI / 2; e.position.x = sx * (len / 2 + 0.001); roll.add(e); }
      const z = zc - ix * rollStep, y = 0.32 + r + iy * dRoll * 0.86;
      roll.position.set(rollX0 + 0.1 + len / 2, y, z);
      show(p, v, roll);
      if (iy === 0) tag(p, rollX0 + 0.07, 0.24, z, -Math.PI / 2, 0, 0.6);
      else tag(p, rollX0 + 0.1 + len / 2 - len / 2 - 0.002, y, z, -Math.PI / 2, 0, 0.45);
      where(p, v, new V3(rollX0 - 0.85, 0, z), new V3(rollX0 + 0.3, y, z), 'Teppiche · große Teppiche', 'als Rolle im Gestell');
    });
    // Gestell unter jedem Rollenstapel
    for (const z of cradle) {
      const za = z - 2 * rollStep - dRoll / 2 - 0.06, zb = z + dRoll / 2 + 0.06;
      vbox(rollX0, 0, za, rollX0 + rollLen + 0.2, 0.32, zb, WOOD);
      vbox(rollX0 - 0.02, 0.3, za - 0.02, rollX0 + rollLen + 0.22, 0.33, zb + 0.02, WOOD_D);
      collide(rollX0, rollX0 + rollLen + 0.2, za, zb, 1.3);
    }
    // aufgeschlagener Stapel: alle großen Teppiche flach übereinander auf einem niedrigen Podest, leicht verdreht
    const maxW = Math.max(...big.map((p) => sizeOfModel(p).w)), maxD = Math.max(...big.map((p) => sizeOfModel(p).d));
    const sx1 = rollX0 - 1.7, sx0 = Math.max(bx0, sx1 - maxW - 0.4), sz0 = bz0 + 0.2, sz1 = Math.min(bz1, sz0 + maxD + 0.4);
    if (sx1 - sx0 > 2.2 && sz1 - sz0 > 2.5) {
      const cxp = (sx0 + sx1) / 2, czp = (sz0 + sz1) / 2;
      vbox(sx0, 0, sz0, sx1, 0.12, sz1, WOOD_D);
      vbox(sx0 + 0.04, 0.12, sz0 + 0.04, sx1 - 0.04, 0.13, sz1 - 0.04, 0x8f6f52);
      collide(sx0, sx1, sz0, sz1, 0.3);
      const pile = [...big].sort((a, b) => sizeOfModel(a).w * sizeOfModel(a).d - sizeOfModel(b).w * sizeOfModel(b).d).reverse();
      pile.forEach((p, i) => {
        const s = sizeOfModel(p), v = p.variants[0], o = createObject(p, v);
        const k = Math.min(1, (sx1 - sx0 - 0.15) / s.w, (sz1 - sz0 - 0.15) / s.d);
        o.scale.set(k, 1, k);
        o.position.set(cxp + (R() - 0.5) * 0.15, 0.135 + i * 0.016, czp + (R() - 0.5) * 0.15); o.rotation.y = (R() - 0.5) * 0.12;
        if (i === pile.length - 1) show(p, v, o, { minSize: 0.02 });
        else { o.traverse((m) => { if (m.isMesh) m.castShadow = false; }); work.add(o); }
      });
      tag(pile.at(-1), cxp, 0.1, sz0 - 0.002, Math.PI, 0, 0.7);
    }
    hangSign((bx0 + bx1) / 2, 3.45, bz0 - 0.4, 'Große Teppiche', 'Zum Aufschlagen · als Rolle', true);
  }
  stats.rugs = rugs.length; stats.bigRugs = big.length;
  if (rails.length) hangSign((railXs[0] + railXs[rails.length - 1]) / 2, 3.45, TZ0 - 0.7, 'Teppiche', 'Zum Durchblättern', true);

  // ============================================================== 6. Türen-Musterwand (rechts hinten, parallel zur Rückwand)
  {
    const doors = objs((p) => p.place === 'door');
    if (doors.length) {
      const WZ = Z1 - 1.25, WD = 0.12, WH = 2.95, OW = 0.9, OT = 2.1;
      const ax = MX1 + 0.5, bx = X1 - 0.3;
      const PITCH = Math.min(2.25, Math.max(1.4, (bx - ax) / doors.length));
      const DX0 = bx - PITCH * doors.length;
      const fz = WZ - WD / 2;                          // Vorderseite (zeigt nach −z, in den Laden)
      const BACK = 0xe8e6e1, WALLS = [0xb5c2a9, 0xece3d0, 0xd8cfc2, 0xd9b6b0, 0xece3d0, 0xe6ddd0, 0xece3d0, 0x6e2e36, 0xdcdad6, 0xc9d2c0];
      const parts = [];
      const add = (x0, y0, z0, x1, y1, z1, hex) => parts.push(colorize(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex));
      doors.forEach((p, i) => {
        const xa = DX0 + i * PITCH, xb = xa + PITCH, xc = (xa + xb) / 2, col = WALLS[i % WALLS.length];
        const dark = new THREE.Color(col).getHSL({}).l < 0.4, trim = dark ? new THREE.Color(col).multiplyScalar(0.8).getHex() : 0xf6f3ec;
        for (const [x0, x1, y0] of [[xa, xc - OW / 2, 0.05], [xc + OW / 2, xb, 0.05], [xc - OW / 2, xc + OW / 2, OT]]) {
          add(x0, y0, WZ - WD / 2, x1, WH, WZ, col); add(x0, y0, WZ, x1, WH, WZ + WD / 2, BACK);
        }
        for (const [x0, x1] of [[xa, xc - OW / 2 - 0.1], [xc + OW / 2 + 0.1, xb]]) {
          if (x1 - x0 < 0.2) continue;
          add(x0, 0.88, fz - 0.03, x1, 0.93, fz, trim);
          add(x0, 0.05, fz - 0.022, x1, 0.17, fz, trim);
        }
        add(xa, WH - 0.1, fz - 0.06, xb, WH - 0.04, fz, trim);
        add(xa, WH - 0.04, fz - 0.035, xb, WH, fz, trim);
        const v = p.variants[0];
        const o = createObject(p, v, { width: OW, top: OT, depth: WD });
        o.position.set(xc, 0.05, WZ); o.rotation.y = Math.PI;             // Vorderseite der Tür zeigt in den Laden (−z)
        if (i === 2) { const leaf = o.getObjectByName('doorLeaf'); if (leaf) leaf.rotation.y = 0.55; }
        o.userData.product = p; o.userData.variant = v;
        pick.add(o);
        tag(p, xc - 0.7, 1.3, fz - 0.012, Math.PI, 0, 0.9);
        for (const vv of p.variants) where(p, vv, new V3(xc, 0, WZ - 1.9), new V3(xc, 1.3, WZ), 'Türenausstellung', `Musterwand hinten rechts, ${doors.length - i}. Tür von rechts`);
      });
      for (const x of [DX0 - 0.002, bx]) add(x, 0.05, WZ - WD / 2 - 0.06, x + 0.002, WH, WZ + WD / 2, BACK);
      const wall = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
      wall.receiveShadow = true; wall.castShadow = true;
      group.add(wall);
      collide(DX0, bx, WZ - WD / 2 - 0.06, WZ + WD / 2 + 0.06, WH);
      // Dielenboden vor der Musterwand
      const fl = new THREE.CanvasTexture(planks(256, { tone: [150, 104, 70], rows: 6, segs: 2, seed: 81 }));
      fl.colorSpace = THREE.SRGBColorSpace; fl.wrapS = fl.wrapT = THREE.RepeatWrapping;
      const len = bx - DX0, fg = new THREE.PlaneGeometry(len, 2.4), uv = fg.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * len / 1.2, uv.getY(k) * 2.4 / 1.2);
      const flm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: fl, roughness: 0.55 }));
      flm.rotation.x = -Math.PI / 2; flm.position.set((DX0 + bx) / 2, 0.058, fz - 1.2); flm.receiveShadow = true;
      group.add(flm);
      const st = canvasTex(1024, 160, (c, w, h) => {
        c.fillStyle = '#2b3a31'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#c9a24e'; c.lineWidth = 4; c.strokeRect(10, 10, w - 20, h - 20);
        c.fillStyle = '#f3ead8'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = 'italic bold 72px Georgia, serif'; c.fillText('Innentüren', w / 2, h * 0.4);
        c.font = '30px Georgia, serif'; c.fillStyle = '#c9a24e'; c.fillText(`Altbau · Stil · Landhaus · Glas — ${doors.length} Modelle`, w / 2, h * 0.78);
      });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.88), new THREE.MeshStandardMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.15 }));
      sign.position.set((DX0 + bx) / 2, WH + 0.55, fz - 0.01); sign.rotation.y = Math.PI;
      group.add(sign);
    }
  }

  // ============================================================== 7. Mittelgang: Schau-Arrangements, Kopf-Tische, Lichterketten
  const MC = (MX0 + MX1) / 2;
  const STRIP = 1.6;
  // links: entlang der Wohnaccessoires abwechselnd Podest und Tisch; rechts: Tische vor den Leuchtenregalen, Podeste vor den Teppichen
  const vigSlots = [];
  {
    const lx = MX0 + STRIP / 2;
    let z = accZ0 + 0.9;
    for (let k = 0; z + 2.6 <= accZ1 - 0.6; k++) {
      if (k % 2 === 0) { vigSlots.push({ x: lx, z: z + 1.3, face: 1 }); z += 2.6 + 1.3; }
      else { addTable(lx, z + 1.1, 2.2, 'Mittelgang · Deko & Wohnaccessoires', 'Tisch links am Mittelgang'); z += 2.2 + 1.3; }
    }
    const rx = MX1 - STRIP / 2;
    for (const rz of rowsZ) addTable(rx + 0.15, rz, 2.0, 'Mittelgang · Deko & Wohnaccessoires', 'Tisch vor den Leuchten', rx + 0.15 - TW / 2 - 0.8);
  }
  // Tische befüllen: erst alle Artikel (offiziell), dann voll mit Wiederholungen
  {
    const rowsAll = tables.flatMap((t) => t.rows);
    const left = fillRows(rowsAll, smalls, []);
    if (left.length) stats.decoMissing = left.length;
    fillRows(rowsAll, [], decoPool.length ? decoPool : smalls);
    placeTables();
    stats.tables = tables.length;
  }
  // Schau-Podeste: Teppich, Sessel, Beistelltisch mit Deko, Stehleuchte, Pflanze – in einem Farbthema
  const byRole = (r) => objs((p) => p.place === 'floor' && p.cat !== 'Spiegel' && !isPlanty(p) && roleOf(p) === r);
  const pools = { arm: [...byRole('armchair'), ...byRole('pouf')], side: [...byRole('side'), ...byRole('night')], lamp: byRole('lamp'),
    rug: rugs.filter((p) => !BIG(p)), deco: smalls.filter((p) => sizeOfModel(p).w < 0.4) };
  const nextOf = (k, i) => (pools[k].length ? pools[k][(i * 3 + (k === 'deco' ? 5 : 0)) % pools[k].length] : null);
  const VTHEMES = [1, 0, 3, 2, 4, 7, 5, 6];
  // PW = Tiefe (in Blickrichtung fa), PL = Breite quer dazu
  function vignette(px, pz, PW, PL, fa, i, big = false) {
    const theme = THEMES[VTHEMES[i % VTHEMES.length] % THEMES.length];
    const ry = fa, fx = Math.sin(fa), fz = Math.cos(fa), lx = fz, lz = -fx;
    const sx = Math.abs(fx) > 0.5 ? PW : PL, sz = Math.abs(fx) > 0.5 ? PL : PW;
    vbox(px - sx / 2, 0, pz - sz / 2, px + sx / 2, 0.12, pz + sz / 2, CREAM);
    vbox(px - sx / 2 - 0.02, 0, pz - sz / 2 - 0.02, px + sx / 2 + 0.02, 0.03, pz + sz / 2 + 0.02, WOOD_D);
    collide(px - sx / 2, px + sx / 2, pz - sz / 2, pz + sz / 2, 1.0);
    const at = (back, lat) => [px - fx * back + lx * lat, pz - fz * back + lz * lat];
    const place = (p, x, z, r, y = 0.12, fit = null) => {
      if (!p) return null;
      const v = themedVariant(p, theme), o = createObject(p, v), s = sizeOfModel(p);
      if (fit) o.scale.setScalar(Math.min(1, fit[0] / s.w, fit[1] / s.d));
      o.position.set(x, y + 0.002, z); o.rotation.y = r;
      show(p, v, o);
      return { o, s };
    };
    const rugP = nextOf('rug', i);
    if (rugP) place(rugP, px, pz, 0, 0.12, [sx - 0.15, sz - 0.2]);
    const n = big ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const dl = big ? (k ? 1 : -1) * PL * 0.25 : 0;
      place(nextOf('arm', i + k), ...at(PW * 0.12, -0.45 + dl), ry, 0.125);
      const sp = at(PW * 0.15, 0.55 + dl), side = place(nextOf('side', i + k), ...sp, ry, 0.125);
      if (side && side.s.h < 0.9) place(nextOf('deco', i + k), ...sp, ry, 0.125 + side.s.h);
    }
    place(nextOf('lamp', i), ...at(PW * 0.3, big ? 0 : PL / 2 - 0.35), ry, 0.125);
    plant(...at(PW / 2 - 0.3, -PL / 2 + 0.3), 1.0, 0.12, 0x6b4a3a);
  }
  vigSlots.forEach((sl, i) => vignette(sl.x, sl.z, STRIP, 2.6, sl.face * Math.PI / 2, i));
  stats.vignettes = vigSlots.length;
  // Lichterketten quer über den Mittelgang (durchhängend), dazu warme Glühbirnchen
  {
    const bulb = new THREE.IcosahedronGeometry(0.035, 0);
    for (let z = FRONT + 0.6; z < Z1 - 0.5; z += 2.4) {
      const a = new V3(MX0 + 0.1, 4.05, z), b = new V3(MX1 - 0.1, 4.05, z + 0.6), sag = 0.55, N = 26;
      let prev = null;
      for (let i = 0; i <= N; i++) {
        const t = i / N, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag;
        if (prev) wires.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
        prev = p;
        if (i % 2 === 1) glow.push(bulb.clone().translate(p.x, p.y - 0.05, p.z));
      }
    }
  }
  // Schau-Ecke am Ende des Mittelgangs: großes Podest mit Tapetenwand, zwei Sesselgruppen, Pflanzen
  {
    const hw = Math.min(2.6, (MX1 - MX0) / 2 - 2.0), hz1 = Z1 - 0.15, hz0 = hz1 - 2.6;
    const wallP = PRODUCTS.find((p) => p.kind === 'wall' && /damast|ornament/i.test(p.sub)) || PRODUCTS.find((p) => p.kind === 'wall');
    if (wallP) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw, 3.2), new THREE.MeshStandardMaterial({ color: 0xd9cfbf, roughness: 0.9 }));
      panel.position.set(MC, 1.72, Z1 - 0.01); panel.rotation.y = Math.PI; group.add(panel);
      panel.userData.product = wallP; pick.add(panel.clone());
      queue.push(() => { const t = new THREE.CanvasTexture(swatch(wallP)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2 * hw / (wallP.texMeters || 1), 3.2 / (wallP.texMeters || 1)); panel.material = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); });
      vbox(MC - hw - 0.05, 3.3, Z1 - 0.08, MC + hw + 0.05, 3.38, Z1, CREAM);
    }
    vignette(MC, (hz0 + hz1) / 2, hz1 - hz0, 2 * hw - 0.4, Math.PI, 3, true);
    plant(MC - hw + 0.3, hz0 + 0.4, 1.4); plant(MC + hw - 0.3, hz0 + 0.4, 1.4);
  }

  // ============================================================== 8. Gardinen an den Schaufenstern (links vom Eingang)
  {
    const curtains = objs((p) => p.place === 'curtain' || p.place === 'rod');
    const rodP = curtains.find((q) => q.place === 'rod');
    const wins = (L.windows || []).filter((w) => (w.x0 + w.x1) / 2 < L.entrance.x0).sort((a, b) => b.x0 - a.x0);
    curtains.forEach((p, i) => {
      const win = wins[i];
      if (!win) { stats.curtainMissing = (stats.curtainMissing || 0) + 1; return; }
      const x = (win.x0 + win.x1) / 2, z = Z0 + 0.02, W = win.x1 - win.x0 + 0.3, top = Math.min(SLAB_Y - 0.15, win.y1 + 0.2);
      const v = p.variants[0];
      const list = p.place === 'rod' ? [createObject(p, v, { width: W, top })]
        : [createObject(p, v, { width: W, top }), ...(rodP ? [createObject(rodP, rodP.variants[0], { width: W, top })] : [])];
      list.forEach((o, j) => { o.position.set(x, 0.05, z); o.rotation.y = 0; if (j === 0) show(p, v, o); else work.add(o); });
      tag(p, x + W / 2 - 0.25, 0.95, z + 0.2, 0, 0, 0.8);
      where(p, v, new V3(x, 0, z + 2.0), new V3(x, 1.9, z), 'Gardinen · an den Schaufenstern', `${i + 1}. Fenster links vom Eingang`);
    });
    if (curtains.length && wins.length) hangSign((wins[0].x0 + wins[Math.min(wins.length, curtains.length) - 1].x1) / 2, 3.6, Z0 + 1.6, 'Gardinen', 'Vorhänge · Stangen · direkt am Fenster', true);
  }

  // Pflanzen in Ecken und an den Abteilgrenzen (Deko)
  for (const [x, z, k] of [[MX0 + 0.4, FRONT + 0.3, 1.3], [MX1 - 0.4, FRONT + 0.3, 1.3], [LX1 + 0.6, LZ0 - 0.2, 1.1], [galX0 + 0.6, galZ1 - 0.6, 1.2],
    [galX1 - 0.6, galZ1 - 0.6, 1.2], [accX0 + 0.6, accZ1 - 0.5, 1.0], [MX1 - 0.4, TZ0 - 0.5, 1.2]]) plant(x, z, k);

  // ---- zusammenfassen
  stats.bakedDraws = bakeInto(work, group);
  const st = new THREE.Mesh(mergeGeometries(structure), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  st.receiveShadow = true; group.add(st);
  if (leaves.length) group.add(new THREE.Mesh(mergeGeometries(leaves.map(clean)), new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: 0.8 })));
  if (glow.length) group.add(new THREE.Mesh(mergeGeometries(glow.map(clean)), new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffc870, emissiveIntensity: 1.6 })));
  if (wires.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
    group.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2a2420 })));
  }
  for (const [list, ranges, mat] of [[listA, rangesA, matA], [listB, rangesB, matB]]) {
    if (!list.length) continue;
    const mesh = new THREE.Mesh(mergeGeometries(list), mat);
    mesh.userData.ranges = ranges;
    mesh.receiveShadow = true;
    pick.add(mesh);
  }
  return {
    stats, mirrorSurfaces, boulevard: { x0: MX0, x1: MX1, c: MC },
    // Texturen der Atlanten ab und zu hochladen
    flush() { for (const a of [atlasA, atlasB]) if (a.dirty) { a.tex.needsUpdate = true; a.dirty = false; } },
  };
}
