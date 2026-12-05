// Werkzeugkasten für das Möbelhaus (beide Geschosse): Regale, Wandregale, Vorratsstapel, Etiketten, rote
// Kategorieschilder, Bilderwände, Teppichständer, Möbelreihen. Alles wird pro Abteilung („Zone“) und Material
// zusammengebacken (wenige Draw-Calls, gutes Wegschneiden außerhalb des Blickfelds); angeklickt wird über
// unsichtbare Kästen bzw. Dreiecks-Bereiche.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { swatch, coverageText } from './products.js';
import { createObject } from './objects.js';

const V3 = THREE.Vector3;
export const UPV = new V3(0, 1, 0);

// ---------------------------------------------------------------- kleine Helfer (auch von store.js / storefacade.js benutzt)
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
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const ni = (g) => (g.index ? g.toNonIndexed() : g);
export const clean = (g) => { g = ni(g); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };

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
// Pflanzen-Kleinkram (Grünzeug kommt zur Deko)
export const isPlanty = (p) => p.sub === 'Zimmerpflanzen' || /pflanzenlamp|pflanzenleucht|growlight|grow-light/i.test(p.id + ' ' + p.name + ' ' + p.sub);

// ---------------------------------------------------------------- Zusammenfassen nach Material
// Alle Meshes unter root werden pro Material zu wenigen großen Meshes verschmolzen (in parent eingehängt).
// Einfarbige Materialien ohne Texturen werden zusätzlich nach Glanz/Metall gebündelt und ihre Farbe als
// Eckenfarbe eingebacken – so kosten hunderte einfarbige Deko-Stücke nur eine Handvoll Draw-Calls.
const plainBuckets = new Map();
const r1 = (x, k = 10) => Math.round((x ?? 0) * k);
const hasTex = (m) => !!(m.normalMap || m.roughnessMap || m.metalnessMap || m.alphaMap || m.emissiveMap || m.aoMap || m.bumpMap || m.lightMap || m.displacementMap
  || m.clearcoatMap || m.clearcoatNormalMap || m.sheenColorMap || m.transmissionMap || m.thicknessMap || m.iridescenceMap || m.specularColorMap || m.specularIntensityMap);
// Eigenschaften, die (außer Farbe und Bild) gleich sein müssen, damit Meshes ein Material teilen können
function sharedKey(m) {
  if (!m.isMeshStandardMaterial || hasTex(m) || m.vertexColors || m.wireframe || m.alphaTest > 0 || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return null;
  const e = m.emissive ? m.emissive.getHexString() + '*' + r1(m.emissiveIntensity) : '-';
  const tr = m.transparent || m.opacity < 1 ? 't' + r1(m.opacity, 20) + (m.depthWrite ? 'w' : '') : 'o';
  const ph = m.isMeshPhysicalMaterial ? [r1(m.clearcoat), r1(m.clearcoatRoughness), r1(m.sheen), m.sheenColor?.getHexString(), r1(m.sheenRoughness), r1(m.transmission), r1(m.ior), r1(m.thickness), r1(m.iridescence), r1(m.specularIntensity), m.specularColor?.getHexString(), r1(m.reflectivity)].join(',') : 'std';
  return [r1(m.roughness), r1(m.metalness), m.envMap ? m.envMap.uuid : '-', r1(m.envMapIntensity ?? 1), m.side, m.flatShading ? 1 : 0, e, tr, ph].join('|');
}
function makeShared(src, extra) {
  const M = src.isMeshPhysicalMaterial ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const m = new M();
  m.copy(src);
  m.color.set(0xffffff); m.map = null; m.vertexColors = true; m.name = 'gebündelt';
  Object.assign(m, extra);
  return m;
}
// Sammeltexturen für Bild-Texturen (Bilder, Muster mit UVs innerhalb 0…1): viele Bilder → wenige Materialien
const ATLAS = { size: 4096, cell: 512, pages: [], byTex: new Map() };
function atlasCell(tex) {
  if (ATLAS.byTex.has(tex.uuid)) return ATLAS.byTex.get(tex.uuid);
  const img = tex.image;
  if (!img || !(img.width > 0) || img.width > 2048 || img.height > 2048) return null;
  const per = ATLAS.size / ATLAS.cell;
  let page = ATLAS.pages.at(-1);
  if (!page || page.next >= per * per) {
    const c = document.createElement('canvas'); c.width = c.height = ATLAS.size;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    page = { c, x: c.getContext('2d'), tex: t, next: 0, id: ATLAS.pages.length };
    ATLAS.pages.push(page);
  }
  const i = page.next++, cs = ATLAS.cell, pad = 4, px = (i % per) * cs, py = Math.floor(i / per) * cs;
  try { page.x.drawImage(img, px + pad, py + pad, cs - 2 * pad, cs - 2 * pad); } catch { return null; }
  // Ränder auffüllen (gegen Farbsäume bei Mipmaps)
  page.x.drawImage(page.c, px + pad, py + pad, cs - 2 * pad, 1, px + pad, py, cs - 2 * pad, pad);
  page.x.drawImage(page.c, px + pad, py + cs - pad - 1, cs - 2 * pad, 1, px + pad, py + cs - pad, cs - 2 * pad, pad);
  page.tex.needsUpdate = true;
  const S = ATLAS.size, cell = { page, u0: (px + pad) / S, u1: (px + cs - pad) / S, v0: 1 - (py + cs - pad) / S, v1: 1 - (py + pad) / S };
  ATLAS.byTex.set(tex.uuid, cell);
  return cell;
}
// UVs (mit Textur-Versatz/Wiederholung) ins Feld der Sammeltextur umrechnen – nur wenn sie in 0…1 liegen
function toAtlas(g, tex, cell) {
  const uv = g.attributes.uv, n = uv.count, ox = tex.offset.x, oy = tex.offset.y, rx = tex.repeat.x, ry = tex.repeat.y;
  if (tex.rotation) return false;
  const flip = !tex.flipY;
  const out = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    let u = uv.getX(i) * rx + ox, v = uv.getY(i) * ry + oy;
    if (u < -0.002 || u > 1.002 || v < -0.002 || v > 1.002) return false;
    u = Math.min(1, Math.max(0, u)); v = Math.min(1, Math.max(0, v));
    if (flip) v = 1 - v;
    out[i * 2] = cell.u0 + u * (cell.u1 - cell.u0); out[i * 2 + 1] = cell.v0 + v * (cell.v1 - cell.v0);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(out, 2));
  return true;
}
const sharedMats = new Map();
function sharedMaterial(key, src, page) {
  const k = key + (page ? '@' + page.id : '');
  if (!sharedMats.has(k)) sharedMats.set(k, makeShared(src, page ? { map: page.tex } : {}));
  return sharedMats.get(k);
}
const colorAttr = (g, c) => { const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); };
export function bakeInto(root, parent) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  root.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    if (Array.isArray(o.material)) { const c = o.clone(); c.applyMatrix4(o.matrixWorld); c.castShadow = false; parent.add(c); return; }
    const src = o.geometry, g = new THREE.BufferGeometry();
    g.setAttribute('position', src.attributes.position.clone());
    if (src.attributes.normal) g.setAttribute('normal', src.attributes.normal.clone()); else g.computeVertexNormals();
    g.setAttribute('uv', src.attributes.uv ? src.attributes.uv.clone() : new THREE.BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (src.index) g.setIndex(src.index.clone());
    else g.setIndex([...Array(src.attributes.position.count).keys()]);
    g.applyMatrix4(o.matrixWorld);
    if (o.matrixWorld.determinant() < 0) { const idx = g.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 2]; idx[i + 2] = t; } }
    let mat = o.material;
    const key = sharedKey(mat);
    if (key && !mat.map) {                      // einfarbig: Farbe als Eckenfarbe
      colorAttr(g, mat.color);
      mat = sharedMaterial(key, mat, null);
    } else if (key && mat.map && !mat.map.isVideoTexture && src.attributes.uv) {
      const cell = atlasCell(mat.map);          // Bild: in die Sammeltextur
      if (cell && toAtlas(g, mat.map, cell)) { colorAttr(g, mat.color); mat = sharedMaterial(key, mat, cell.page); }
    }
    if (!groups.has(mat)) groups.set(mat, []);
    groups.get(mat).push(g);
  });
  let draws = 0;
  for (const [m, list] of groups) {
    // in Blöcken zusammenfassen, damit einzelne Meshes nicht riesig werden
    for (let i = 0; i < list.length; i += 400) {
      const mesh = new THREE.Mesh(mergeGeometries(list.slice(i, i + 400)), m);
      mesh.receiveShadow = true; mesh.castShadow = false;
      parent.add(mesh); draws++;
    }
  }
  return draws;
}

// Varianten für Vorrat/Wiederholungen: über die ganze Farbliste verteilt (viel Abwechslung, aber begrenzt,
// damit nicht jede Farbe ein eigenes Material und damit einen eigenen Draw-Call kostet)
export function spreadVariants(p, n) {
  const vs = p.variants, out = [];
  if (vs.length <= n) return [...vs];
  for (let i = 0; i < n; i++) out.push(vs[Math.floor((i * vs.length) / n)]);
  return out;
}

// Sammeltextur: viele Muster/Etiketten in einer Textur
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
export function remap(geo, r, i0 = 0, i1 = geo.attributes.uv.count) {
  const uv = geo.attributes.uv;
  for (let i = i0; i < i1; i++) uv.setXY(i, r.u0 + uv.getX(i) * (r.u1 - r.u0), r.v0 + uv.getY(i) * (r.v1 - r.v0));
  return geo;
}
export function boxUV(w, h, d, front, other) {
  const g = new THREE.BoxGeometry(w, h, d);
  for (let f = 0; f < 6; f++) remap(g, f === 4 ? front : other, f * 4, f * 4 + 4);
  return g;
}
export const subR = (r, a0, a1, b0, b1) => ({ u0: r.u0 + (r.u1 - r.u0) * a0, u1: r.u0 + (r.u1 - r.u0) * a1, v0: r.v0 + (r.v1 - r.v0) * b0, v1: r.v0 + (r.v1 - r.v0) * b1 });
const hexStr = (h) => '#' + (h ?? 0xcccccc).toString(16).padStart(6, '0');

// Strecke (Regalboden, Wand, Möbelreihe): a → b, n zeigt zum Betrachter. Lokale Koordinaten:
// u entlang der Strecke (ab a), y Höhe, w zum Betrachter (0 = Rückseite/Wand)
export class Run {
  constructor(a, b, n, extra = {}) {
    this.a = a.clone(); this.b = b.clone(); this.n = n.clone().normalize();
    this.dir = b.clone().sub(a).normalize(); this.len = a.distanceTo(b);
    this.ry = Math.atan2(this.n.x, this.n.z);
    Object.assign(this, extra);
  }
  at(u, y, w) { return this.a.clone().addScaledVector(this.dir, u).addScaledVector(this.n, w).setY(y); }
}

// ================================================================ Werkzeugkasten
// ctx: { group, pick, colliders, register, queue, brand, base (Bodenhöhe), ceil (Deckenhöhe) }
export function createKit(ctx) {
  const { group, pick, colliders, register, queue, brand } = ctx;
  const base = ctx.base ?? 0;
  const zones = new Map();                     // Name → Gruppe ausgestellter Modelle (wird gebacken)
  const structure = [], leaves = [], glow = [];
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const stats = { shown: 0, regs: 0, missing: 0 };
  const R = rng(ctx.seed ?? 11);
  const kit = { R, stats, structure, leaves, glow, base };

  kit.vbox = (x0, y0, z0, x1, y1, z1, hex) => structure.push(colorize(new THREE.BoxGeometry(Math.max(0.001, Math.abs(x1 - x0)), Math.max(0.001, y1 - y0), Math.max(0.001, Math.abs(z1 - z0))).translate((x0 + x1) / 2, base + (y0 + y1) / 2, (z0 + z1) / 2), hex));   // y relativ zum Geschossboden
  kit.geo = (g, hex) => structure.push(colorize(g, hex));
  kit.collide = (x0, x1, z0, z1, y1 = 2.4, y0 = 0) => colliders.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minY: base + y0, maxY: base + y1, minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) });
  kit.zone = (name) => { if (!zones.has(name)) { const g = new THREE.Group(); zones.set(name, g); } return zones.get(name); };

  // ---- Atlanten: Muster/Packungen (A) und Etiketten (B)
  const atlasA = new Atlas(4096, 2048, 128, 128, '#d8d4cc');
  const atlasB = new Atlas(2048, 4096, 256, 64, '#ffffff');
  const matA = new THREE.MeshStandardMaterial({ map: atlasA.tex, roughness: 0.7 });
  const matB = new THREE.MeshStandardMaterial({ map: atlasB.tex, roughness: 0.6 });
  kit.solid = (hex) => { const r = atlasA.alloc(); atlasA.draw(r, (x, w, h) => { x.fillStyle = hex; x.fillRect(0, 0, w, h); }); return r; };
  kit.CARD = kit.solid('#c69c6d'); kit.BUCKET = kit.solid('#eeeae4');
  const cells = new Map();
  kit.cellsOf = (p) => {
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
  };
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
  const tagCell = (p) => {
    if (!tagCells.has(p.id)) { const r = atlasB.alloc(); tagCells.set(p.id, r); queue.push(() => atlasB.draw(r, (x, w, h) => drawTag(x, w, h, p))); }
    return tagCells.get(p.id);
  };
  const listA = [], rangesA = [], listB = [], rangesB = [];
  let triA = 0, triB = 0;
  kit.pushA = (geo, p) => { geo = clean(geo); const n = geo.attributes.position.count / 3; listA.push(geo); rangesA.push({ start: triA, end: triA + n, p }); triA += n; };
  const pushB = (geo, p) => { geo = clean(geo); const n = geo.attributes.position.count / 3; listB.push(geo); rangesB.push({ start: triB, end: triB + n, p }); triB += n; };
  // Etikett (0.3 × 0.075); ry = Blickrichtung
  kit.tag = (p, x, y, z, ry, rx = 0, s = 1) => pushB(remap(new THREE.PlaneGeometry(0.3 * s, 0.075 * s), tagCell(p)).rotateX(rx).rotateY(ry).translate(x, y, z), p);

  // ---- Modell ausstellen: wird in seiner Zone gebacken; unsichtbarer, mitgedrehter Kasten zum Anklicken
  kit.show = (p, v, o, { zone = 'misc', bake = true, minSize = 0.12, pickable = true } = {}) => {
    stats.shown++;
    if (pickable) {
      const pos = o.position.clone(), rot = o.rotation.clone(), sc = o.scale.clone();
      o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(o);
      o.position.copy(pos); o.rotation.copy(rot); o.scale.copy(sc); o.updateMatrixWorld(true);
      const holder = new THREE.Group(); holder.position.copy(pos); holder.rotation.copy(rot); holder.scale.copy(sc);
      const hb = new THREE.Mesh(BOX, hidden);
      bb.getCenter(hb.position); bb.getSize(hb.scale);
      hb.scale.set(Math.max(minSize / Math.abs(sc.x), hb.scale.x), Math.max(minSize / Math.abs(sc.y), hb.scale.y), Math.max(minSize / Math.abs(sc.z), hb.scale.z));
      hb.userData.product = p; hb.userData.variant = v;
      holder.add(hb);
      pick.add(holder);
    }
    o.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    if (bake) kit.zone(zone).add(o);
    else { o.userData.product = p; o.userData.variant = v; group.add(o); }
    return o;
  };
  // offizieller Standort (für Lena): stand = wo man steht, look = wohin man schaut
  kit.where = (p, v, stand, look, place, detail = '') => { stats.regs++; register(p, v, new V3(stand.x, base + 0.05, stand.z), look, place, detail); };

  // Objekt so hinstellen, dass seine Unterseite auf y liegt und es mittig über (x, z) steht (nach Drehung/Skalierung)
  kit.setOn = (o, x, y, z) => {
    o.position.set(0, 0, 0); o.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(o), c = bb.getCenter(new V3());
    o.position.set(x - c.x, y - bb.min.y + 0.002, z - c.z);
    return bb.getSize(new V3());
  };

  // ---- Deko-Grün (keine Ware)
  kit.plant = (x, z, k = 1, y = 0, potHex = 0xd9c9b0) => {
    structure.push(colorize(new THREE.CylinderGeometry(0.2 * k, 0.15 * k, 0.36 * k, 14).translate(x, base + y + 0.18 * k, z), potHex));
    for (let i = 0; i < 6; i++) leaves.push(new THREE.IcosahedronGeometry((0.18 + (i % 3) * 0.05) * k, 1).translate(x + Math.sin(i * 2.4) * 0.17 * k, base + y + (0.55 + (i % 2) * 0.22) * k, z + Math.cos(i * 2.4) * 0.17 * k));
  };

  // ---- Rotes Kategorieschild (zweiseitig, hängt von der Decke). ry: Ausrichtung der Schildfläche
  const signMats = new Map();
  kit.redSign = (x, y, z, ry, title, subtitle = '', w = 2.4, ceil = ctx.ceil) => {
    const key = title + '|' + subtitle;
    if (!signMats.has(key)) {
      const t = canvasTex(768, 220, (c, W, H) => {
        c.fillStyle = brand; c.fillRect(0, 0, W, H);
        c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 5; c.strokeRect(12, 12, W - 24, H - 24);
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        let fs = 92; c.font = `bold ${fs}px system-ui, sans-serif`;
        while (c.measureText(title).width > W - 60 && fs > 40) { fs -= 4; c.font = `bold ${fs}px system-ui, sans-serif`; }
        c.fillText(title, W / 2, subtitle ? H * 0.4 : H / 2);
        if (subtitle) {
          let fs2 = 38; c.font = `600 ${fs2}px system-ui, sans-serif`;
          while (c.measureText(subtitle).width > W - 60 && fs2 > 22) { fs2 -= 2; c.font = `600 ${fs2}px system-ui, sans-serif`; }
          c.fillText(subtitle, W / 2, H * 0.76);
        }
      });
      signMats.set(key, new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 }));
    }
    const m = signMats.get(key), h = w * 220 / 768;
    for (const s of [1, -1]) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      pl.position.set(x + Math.sin(ry) * 0.012 * s, base + y, z + Math.cos(ry) * 0.012 * s);
      pl.rotation.y = ry + (s < 0 ? Math.PI : 0);
      group.add(pl);
    }
    kit.vbox(x - Math.cos(ry) * w / 2 - Math.sin(ry) * 0.01, y - h / 2 - 0.02, z + Math.sin(ry) * w / 2 - Math.cos(ry) * 0.01,
      x + Math.cos(ry) * w / 2 + Math.sin(ry) * 0.01, y - h / 2, z - Math.sin(ry) * w / 2 + Math.cos(ry) * 0.01, 0x8a221b);
    for (const s of [-1, 1]) {
      const px = x + Math.cos(ry) * s * (w / 2 - 0.15), pz = z - Math.sin(ry) * s * (w / 2 - 0.15);
      structure.push(colorize(new THREE.CylinderGeometry(0.008, 0.008, ceil - (y + h / 2), 5).translate(px, base + (ceil + y + h / 2) / 2, pz), 0x2a2a2a));
    }
  };

  // ================================================================ Regale
  // Regal entlang einer Strecke (a → b), Fächer zeigen nach n. levels: Höhen der Fachböden (Oberkante).
  // back: Rückwand (Farbe), double: zweiseitig (Gondel) → zweite Seite zeigt nach −n.
  // Liefert die Fachstrecken (Run mit y, depth, maxH, side) – erst unten, dann nach oben, Seite für Seite.
  kit.shelf = (a, b, n, { depth = 0.45, levels = [0.12, 0.6, 1.05, 1.5], height = 1.95, double = false, wood = 0xd9bf94, frame = 0xebe6dc, back = 0x32493b, topLane = false, capColor = null } = {}) => {
    const lanes = [];
    const sides = double ? [1, -1] : [1];
    const dir = b.clone().sub(a).normalize(), len = a.distanceTo(b), nn = n.clone().normalize();
    const box = (u0, u1, y0, y1, w0, w1, hex) => {
      const c = a.clone().addScaledVector(dir, (u0 + u1) / 2).addScaledVector(nn, (w0 + w1) / 2);
      const g = new THREE.BoxGeometry(Math.abs(u1 - u0), y1 - y0, Math.abs(w1 - w0));
      g.rotateY(Math.atan2(nn.x, nn.z)).translate(c.x, base + (y0 + y1) / 2, c.z);
      structure.push(colorize(g, hex));
    };
    const BT = 0.03;
    box(0, len, 0, height, -BT / 2, BT / 2, back);                             // Rückwand (Mitte)
    for (const s of sides) {
      const w0 = s * BT / 2, w1 = s * (BT / 2 + depth);
      box(0, len, 0, levels[0] - 0.015, Math.min(w0, w1), Math.max(w0, w1), frame);    // Sockel
      for (let i = 1; i < levels.length; i++) box(0, len, levels[i] - 0.03, levels[i], Math.min(w0, w1), Math.max(w0, w1), wood);
      // Seitenwangen + Zwischenstützen
      const nUp = Math.max(1, Math.round(len / 1.25));
      for (let k = 0; k <= nUp; k++) {
        const u = Math.min(len - 0.02, Math.max(0.02, (k * len) / nUp));
        box(u - 0.02, u + 0.02, 0, height, Math.min(w0, w1), Math.max(w0, w1), frame);
      }
      levels.forEach((y, i) => {
        const top = i + 1 < levels.length ? levels[i + 1] - 0.03 : height;
        const sideN = nn.clone().multiplyScalar(s);
        const aa = a.clone().addScaledVector(nn, s * BT / 2), bb = b.clone().addScaledVector(nn, s * BT / 2);
        // Strecke so gedreht, dass n zum Betrachter zeigt und u von links nach rechts läuft
        const run = s > 0 ? new Run(aa, bb, sideN) : new Run(bb, aa, sideN);
        run.y = y; run.depth = depth; run.maxH = top - y - 0.04; run.side = s; run.level = i;
        if (i === levels.length - 1 && !topLane) return;
        lanes.push(run);
      });
    }
    box(-0.01, len + 0.01, height, height + 0.04, -(double ? depth + BT / 2 : BT / 2), depth + BT / 2, capColor ?? frame);   // Deckplatte
    // Kollision (Achsen-Rechteck um das Regal)
    const corners = [];
    for (const u of [0, len]) for (const w of [double ? -(depth + BT / 2) : -BT / 2, depth + BT / 2]) corners.push(a.clone().addScaledVector(dir, u).addScaledVector(nn, w));
    kit.collide(Math.min(...corners.map((c) => c.x)), Math.max(...corners.map((c) => c.x)), Math.min(...corners.map((c) => c.z)), Math.max(...corners.map((c) => c.z)), height + 0.05);
    return lanes;
  };

  // ================================================================ Ware in Fächer räumen (mit Vorrat)
  // Wie wird ein Artikel bevorratet? flach stapeln (Kissen, Decken, Zeitschriften), hintereinander in Reihen
  // (Vasen, Kerzen, Lampen) oder nebeneinander.
  const _bs = new V3();
  // flach stapeln: Kissen, Decken, Handtücher (dünn im Verhältnis zur Höhe)
  const flatStack = (p, s) => { const b = s.bb.getSize(_bs); return /kissen|decke|plaid|handt|tuch/i.test(p.sub + ' ' + p.id) && b.y < 0.7 && b.z < 0.3 && b.z < b.y * 0.6; };
  // Platzbedarf eines Artikels in einem Fach: Spaltenbreite und wie er dargestellt wird
  function plan(p, lane, extra = 0) {
    const s = sizeOfModel(p);
    const flat = flatStack(p, s) || s.h < 0.09;
    const b = s.bb.getSize(new V3()), rot = flat && b.y >= 0.09;
    // liegend: echte Maße aus der Hülle (Höhe ↔ Tiefe getauscht)
    let w = rot ? b.x : s.w, d = rot ? b.y : s.d, h = rot ? b.z : s.h;
    let k = Math.min(1, (lane.maxH - 0.02) / h, (lane.depth - 0.04) / Math.max(d, 0.02), 0.95 / w);
    if (k < 0.35) return null;
    w *= k; d *= k; h *= k;
    const nStack = flat ? Math.max(1, Math.min(4, Math.floor((lane.maxH - 0.03) / (h + 0.004)))) : 1;
    const nDeep = flat ? 1 : Math.max(1, Math.min(2, Math.floor((lane.depth - 0.03) / (d + 0.03))));
    const cols = Math.max(1, Math.min(w < 0.3 ? 4 : 3, (w < 0.22 ? 2 : 1) + extra));
    return { p, s, k, w, d, h, flat, rot, nStack, nDeep, cols, width: cols * (w + 0.035) + 0.05 };
  }
  // geschätzter Platzbedarf (laufende Meter Fach) für eine Artikelliste in Fächern dieser Art
  kit.need = (items, proto = { maxH: 0.4, depth: 0.55 }) => items.reduce((a, p) => a + (plan(p, proto)?.width ?? 0.5), 0);
  // items: Artikel in Anzeigereihenfolge. opts: { zone, place, detail(run, u), variants (max. Farben je Artikel) }
  // Liefert die Artikel, die nicht mehr hineingepasst haben.
  kit.fillLanes = (lanes, items, { zone = 'misc', place = '', detail = () => '', variants = 4, standDist = 1.1, onPlace = null } = {}) => {
    const left = [...items];
    const slots = lanes.map(() => []);
    // Anteil: so viel von jedem Fach belegen, dass die Ware gleichmäßig über alle Fächer verteilt ist
    const cap = lanes.reduce((a, l) => a + l.len - 0.06, 0);
    const need = items.reduce((a, p) => a + (plan(p, lanes[0] || { maxH: 1, depth: 0.4 })?.width ?? 0.4), 0);
    const share = Math.min(1, Math.max(0.15, (need / Math.max(cap, 0.01)) * 1.08));
    // 1. Durchgang: jeden Artikel einmal unterbringen (erst passende Höhe suchen)
    for (let pass = 0; pass < 2 && left.length; pass++) {
      for (let li = 0; li < lanes.length && left.length; li++) {
        const ln = lanes[li], limit = pass ? ln.len - 0.06 : Math.max(0.6, (ln.len - 0.06) * share);
        let used = slots[li].reduce((a, q) => a + q.width, 0);
        for (let i = 0; i < left.length;) {
          const q = plan(left[i], ln);
          if (q && used + q.width <= limit) { slots[li].push(q); used += q.width; left.splice(i, 1); }
          else if (!q) i++;
          else break;          // Reihenfolge erhalten: nächstes Fach
        }
      }
    }
    // 2. freie Breite: mehr Vorrat (zusätzliche Spalten), reihum
    lanes.forEach((ln, li) => {
      const list = slots[li];
      if (!list.length) return;
      for (let guard = 0; guard < 80; guard++) {
        const used = list.reduce((a, q) => a + q.width, 0);
        let grew = false;
        for (let j = 0; j < list.length; j++) {
          const q = list[j], more = plan(q.p, ln, q.cols - (q.w < 0.22 ? 2 : 1) + 1);
          if (more && more.cols > q.cols && used - q.width + more.width <= ln.len - 0.06) { list[j] = more; grew = true; break; }
        }
        if (!grew) break;
      }
    });
    // 3. aufstellen
    lanes.forEach((ln, li) => {
      const list = slots[li];
      if (!list.length) return;
      const used = list.reduce((a, q) => a + q.width, 0), gap = (ln.len - used) / (list.length + 1);
      let u = gap;
      for (const q of list) {
        const vs = spreadVariants(q.p, variants);
        let vi = 0, first = null;
        for (let c = 0; c < q.cols; c++) {
          const uc = u + 0.025 + c * (q.w + 0.035) + q.w / 2;
          for (let dk = 0; dk < q.nDeep; dk++) for (let st = 0; st < q.nStack; st++) {
            const v = vs[vi++ % vs.length];
            const o = createObject(q.p, v);
            o.scale.setScalar(q.k);
            if (q.rot) o.rotation.set(-Math.PI / 2, ln.ry + (st % 2 ? 0.04 : -0.03), 0, 'YXZ');
            else o.rotation.y = ln.ry + (dk ? (R() - 0.5) * 0.25 : 0);
            const w = ln.depth - 0.02 - q.d / 2 - dk * (q.d + 0.03);
            const pos = ln.at(uc, 0, w + 0.015);
            kit.setOn(o, pos.x, base + ln.y + st * (q.h + 0.004), pos.z);
            const reg = !first;
            kit.show(q.p, v, o, { zone, pickable: reg || dk === 0 });
            if (reg) first = { v, pos: o.position.clone(), uc };
          }
        }
        // Etikett an der Fachkante, Standort für Lena
        const tp = ln.at(u + q.width / 2, 0, ln.depth + 0.004);
        kit.tag(q.p, tp.x, base + ln.y - 0.045, tp.z, ln.ry, 0, Math.min(1, q.width / 0.32));
        const stand = ln.at(u + q.width / 2, 0, ln.depth + standDist);
        kit.where(q.p, first.v, stand, new V3(first.pos.x, base + ln.y + Math.min(0.3, q.h / 2), first.pos.z), typeof place === 'function' ? place(q.p) : place, detail(ln, u + q.width / 2));
        onPlace?.(q.p, ln);
        u += q.width + gap;
      }
    });
    stats.missing += left.length;
    return left;
  };

  // ================================================================ Möbel in einer Reihe (an Rückwand/Regal)
  // run: Strecke am Boden, n zum Gang. Jeder Artikel einmal (offiziell) + weitere Exemplare in anderen Farben,
  // solange Platz ist. Liefert nicht untergebrachte Artikel.
  kit.floorRow = (run, items, { zone = 'misc', place = '', detail = () => '', copies = 2, gap = 0.18, variants = 4, maxD = 1.6, onTop = null } = {}) => {
    const fit = items.map((p) => { const s = sizeOfModel(p); return { p, s, n: 1 }; }).filter((e) => e.s.d <= maxD + 0.3);
    const width = (e) => e.n * (e.s.w + gap);
    const left = [];
    let used = 0;
    const take = [];
    for (const e of fit) { if (used + width(e) <= run.len) { take.push(e); used += width(e); } else left.push(e.p); }
    for (const p of items) if (!fit.find((e) => e.p === p)) left.push(p);
    // mehr Exemplare, solange Platz ist
    for (let round = 1; round < copies + 1; round++) for (const e of take) {
      if (e.n > round) continue;
      if (used + e.s.w + gap <= run.len) { e.n++; used += e.s.w + gap; }
    }
    const free = (run.len - used) / (take.length + 1);
    let u = free;
    take.forEach((e, ti) => {
      // Startfarbe wechselt von Möbel zu Möbel (bunte Reihe statt lauter erster Farben)
      const vs = spreadVariants(e.p, variants), v0 = vs.length > 1 ? (ti * 2 + 1) % vs.length : 0;
      for (let k = 0; k < e.n; k++) {
        const v = vs[(k + v0) % vs.length], o = createObject(e.p, v);
        const uc = u + gap / 2 + e.s.w / 2;
        const pos = run.at(uc, 0, e.s.d / 2 + 0.06);
        o.rotation.y = run.ry;
        kit.setOn(o, pos.x, base + (run.y ?? 0), pos.z);
        kit.show(e.p, v, o, { zone });
        onTop?.(e.p, v, o, e.s);
        if (k === 0) {
          const tp = run.at(uc - e.s.w / 2 + 0.2, 0, e.s.d + 0.12);
          kit.tagStand(e.p, tp, run.ry);
          kit.where(e.p, v, run.at(uc, 0, e.s.d + 1.3), new V3(o.position.x, base + Math.min(1.0, e.s.h * 0.6), o.position.z), place, detail(run, uc));
        }
        u += e.s.w + gap;
      }
      u += free;
    });
    stats.missing += left.length;
    return left;
  };
  // Bodenschild (schräges Pult) vor einem Möbel
  kit.tagStand = (p, pos, ry) => {
    const g = new THREE.BoxGeometry(0.04, 0.42, 0.04).translate(pos.x, base + 0.21, pos.z);
    structure.push(colorize(g, 0x3a3a3a));
    kit.tag(p, pos.x + Math.sin(ry) * 0.02, base + 0.47, pos.z + Math.cos(ry) * 0.02, ry, -0.5, 0.9);
  };

  // ================================================================ Bilderwand (Petersburger Hängung bis unter die Decke)
  // runs: Run mit y0/y1 (Hängebereich). list: Bilder. Erst jedes Bild einmal, dann Wiederholungen bis die Wand voll ist.
  kit.pictureWall = (runs, list, { zone = 'bilder', place = 'Bilder & Kunst', fill = true } = {}) => {
    const left = [...list];
    const cols = (r, regMode, pool) => {
      r.t = r.t ?? 0.15; r.cols = r.cols ?? [];
      const HM = r.y1 - r.y0;
      for (;;) {
        const fits = (p) => { const s = sizeOfModel(p); return s.h <= HM && r.t + s.w <= r.len - 0.1; };
        let first = null;
        if (regMode) { const i = pool.findIndex(fits); if (i < 0) break; first = pool.splice(i, 1)[0]; }
        else { for (let k = 0; k < 10 && !first; k++) { const p = pool[Math.floor(R() * pool.length)]; if (fits(p)) first = p; } if (!first) break; }
        const col = [first]; let w = sizeOfModel(first).w, sumH = sizeOfModel(first).h;
        for (;;) {
          const ok = (p) => { const s = sizeOfModel(p); return sumH + 0.12 + s.h <= HM && s.w <= w * 1.6 + 0.2 && r.t + Math.max(w, s.w) <= r.len - 0.1; };
          let nx = null;
          if (regMode) { const j = pool.findIndex(ok); if (j >= 0) nx = pool.splice(j, 1)[0]; }
          else for (let k = 0; k < 8 && !nx; k++) { const p = pool[Math.floor(R() * pool.length)]; if (ok(p)) nx = p; }
          if (!nx) break;
          col.push(nx); w = Math.max(w, sizeOfModel(nx).w); sumH += 0.12 + sizeOfModel(nx).h;
        }
        r.cols.push({ items: col, w, sumH, reg: regMode, t: r.t });
        r.t += w + 0.16 + R() * 0.08;
      }
    };
    for (const r of runs) cols(r, true, left);
    if (fill && list.length) for (const r of runs) cols(r, false, list);
    for (const r of runs) {
      for (const c of r.cols) {
        const uc = c.t + c.w / 2;
        // Spalte vertikal mittig im Hängebereich verteilen
        const spare = r.y1 - r.y0 - c.sumH, gapY = c.items.length > 1 ? Math.min(0.35, spare / (c.items.length + 1)) : 0;
        let top = (r.y0 + r.y1) / 2 + (c.sumH + gapY * (c.items.length - 1)) / 2;
        for (const p of c.items) {
          const s = sizeOfModel(p), y = top - s.h / 2;
          const v = p.variants[0];
          const o = createObject(p, v), pos = r.at(uc, 0, 0.004);
          o.position.set(pos.x, base + y, pos.z); o.rotation.y = r.ry;
          kit.show(p, v, o, { zone });
          if (c.reg) {
            const tp = r.at(uc, 0, 0.03);
            kit.tag(p, tp.x, base + Math.max(0.35, y - s.h / 2 - 0.06), tp.z, r.ry, 0, 0.6);
            kit.where(p, v, r.at(uc, 0, 1.4), new V3(pos.x, base + y, pos.z), place, r.label || '');
          }
          top -= s.h + 0.12 + gapY;
        }
      }
    }
    stats.missing += left.length;
    return left;
  };

  // ================================================================ zusammenfassen
  kit.finalize = () => {
    let draws = 0;
    stats.zones = {};
    for (const [name, g] of zones) {
      // jede Abteilung in eine eigene Gruppe: weit entfernte Abteilungen werden nicht gezeichnet (cull)
      const zg = new THREE.Group(); zg.name = 'zone:' + name; group.add(zg);
      const d = bakeInto(g, zg); stats.zones[name] = d; draws += d;
      const box = new THREE.Box3().setFromObject(zg);
      const far = ctx.farOf?.(name) ?? 24;
      containers.push({ zg, box, far });
    }
    const st = new THREE.Mesh(mergeGeometries(structure), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
    st.receiveShadow = true; group.add(st);
    if (leaves.length) group.add(new THREE.Mesh(mergeGeometries(leaves.map(clean)), new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: 0.8 })));
    if (glow.length) group.add(new THREE.Mesh(mergeGeometries(glow.map(clean)), new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffc870, emissiveIntensity: 1.6 })));
    for (const [list, ranges, mat] of [[listA, rangesA, matA], [listB, rangesB, matB]]) {
      if (!list.length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(list), mat);
      mesh.userData.ranges = ranges;
      mesh.receiveShadow = true;
      pick.add(mesh);
    }
    stats.bakedDraws = draws;
    return stats;
  };
  // Abteilungen außerhalb ihrer Sichtweite ausblenden (Abstand Kamera → Hülle der Abteilung)
  const containers = [];
  kit.cull = (cam) => { for (const c of containers) c.zg.visible = c.box.distanceToPoint(cam) < c.far; };
  kit.flush = () => { for (const a of [atlasA, atlasB]) if (a.dirty) { a.tex.needsUpdate = true; a.dirty = false; } };
  return kit;
}
