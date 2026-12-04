// Obergeschoss des Möbelhauses „Heimelig“: abgetrennte Wohnräume (echte Wände, großer Durchgang zum Flur):
// Wohnzimmer, Arbeitszimmer & Bibliothek, Pflanzenwelt, Schlafzimmer & Ankleide, Esszimmer & Küche, Bad.
// Jedes Möbelstück steht (mindestens) einmal in seinem Raum – in einer Farbe, die zum Farbthema der Gruppe passt;
// alle anderen Farben wählt man im Produktfenster. Neue Artikel werden nach cat/sub/place/room einsortiert.
// In jedem Raum: Möbelgruppen an den Wänden und in der Mitte (Vorlagen wie „Sofa + Couchtisch + Sessel“), was übrig
// bleibt, steht an den freien Wandstücken; der Rest auf Podesten im Flur. Jeder Raum hat eine Tapete und einen Boden
// aus dem Sortiment. Für flüssiges Spielen werden alle Modelle pro Material zu wenigen großen Meshes zusammengefasst;
// angeklickt wird über unsichtbare Kästen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PRODUCTS, swatch } from './products.js';
import { createObject } from './objects.js';

const V3 = THREE.Vector3;
const KW = 6.1, KD = 4.0;                    // Möbelgruppe: Breite, Tiefe

// ---------------------------------------------------------------- Rollen (wo ein Möbel in einer Gruppe hinkommt)
const size = new Map();
function sizeOf(p) {
  if (!size.has(p.id)) { const u = createObject(p, p.variants[0]).userData; size.set(p.id, { w: u.w, d: u.d, h: u.h, top: u.top, chair: !!u.chair, tuckable: !!u.tuckable }); }
  return size.get(p.id);
}
const ROLE_OVERRIDE = { pfauensessel: 'armchair', paravent: 'storage', barwagen: 'side', sideboard: 'storage' };
export function roleOf(p) {
  const s = sizeOf(p), id = p.id;
  if (p.cat === 'Leuchten') return 'lamp';
  if (p.cat !== 'Möbel') return 'accent';                       // Bodenvasen, Körbe, Poufs, Pflanzen …
  if (ROLE_OVERRIDE[id]) return ROLE_OVERRIDE[id];
  if (p.sub === 'TV & Medien') return 'tv';
  if (p.sub === 'Bad & Küche' || p.sub === 'Badmöbel' || p.room === 'bad' || p.room === 'kueche') {
    if (/kuech|kueh|herd|spuel/.test(id) || p.room === 'kueche') return s.chair ? 'chair' : 'kitchen';
    if (/wanne/.test(id) || (s.w >= 1.4 && s.d >= 0.6 && s.h < 1.4)) return 'tub';
    if (/wc|toilet|klo|bidet/.test(id)) return 'wc';
    if (/wasch|becken/.test(id)) return 'basin';
    if (s.h < 0.65 && s.w < 0.75) return 'pouf';
    return 'bathstore';
  }
  if (p.sub === 'Schränke & Kommoden') return 'storage';
  if (s.chair) return 'chair';
  if (s.d >= 1.8 && s.w >= 1.2) return 'bed';
  if (s.tuckable) return p.sub === 'Tische' || p.room === 'essen' ? 'dtable' : p.sub === 'Schlafzimmer' || p.room === 'schlafen' ? 'vanity' : 'desk';
  if (p.sub === 'Sofas & Sessel') return s.w >= 1.3 ? 'sofa' : s.h < 0.55 ? 'pouf' : 'armchair';
  if (p.sub === 'Tische') return s.h < 0.5 ? 'coffee' : s.w > 0.8 ? 'storage' : 'side';
  if (p.sub === 'Schlafzimmer' && s.h < 0.7 && s.w < 0.7) return 'night';
  if (s.w >= 1.3 && s.h < 1.1 && s.d < 1.2) return 'sofa';
  if (s.h < 0.55) return 'pouf';
  return s.h > 0.8 || s.w > 0.8 ? 'storage' : 'side';
}
// Pflanzen und Pflanzenlampen gehören in die Pflanzenwelt
const isPlanty = (p) => p.sub === 'Zimmerpflanzen' || /pflanzenlamp|pflanzenleucht|growlight|grow-light/i.test(p.id + ' ' + p.name + ' ' + p.sub);
// In welchen Raum gehört ein Möbel?
export function roomOf(p) {
  const id = p.id, r = p.room, sub = p.sub, role = roleOf(p);
  if (role === 'tv') return 'wohnen';
  if (isPlanty(p) || /pflanz|gewaechs/i.test(sub + ' ' + id) || (p.cat === 'Deko' && sub === 'Vasen & Blumen')) return 'pflanzen';
  if (role === 'kitchen' || r === 'kueche' || r === 'essen' || role === 'dtable' || sub === 'Stühle') return 'essen';
  if (r === 'bad' || sub === 'Badmöbel' || /^bad/i.test(sub) || ['tub', 'wc', 'basin', 'bathstore'].includes(role)) return 'bad';
  if (r === 'arbeiten' || role === 'desk' || sub === 'Arbeiten' || sub === 'Schreibtischstühle' || /buecher|sekretaer|leiterregal|wandregal/.test(id)) return 'arbeiten';
  if (r === 'flur' || role === 'vanity' || /kleider|kommode|truhe|garderob|paravent/.test(id)) return 'ankleide';
  if (r === 'schlafen' || sub === 'Schlafzimmer' || role === 'night' || (role === 'bed' && r !== 'wohnen')) return 'schlafen';
  if (sub === 'Schränke & Kommoden') return /kleider|kommode|truhe|garderob|schrank/.test(id) ? 'ankleide' : 'wohnen';
  return 'wohnen';
}

// Gruppen-Vorlagen: Stellplätze in Gruppen-Koordinaten (x quer, z von der Wand nach vorn, ry = Drehung).
// at: 'wall' = mit der Rückseite an die Wand; 'front' = Rücken zum Raum; sonst Mittelpunkt bei z.
const TEMPLATES = {
  wohnen: { title: 'Sitzgruppe', rug: [0, 2.0], slots: [
    { role: 'sofa', x: 0, at: 'wall', top: true },
    { role: 'sofa', x: -2.3, z: 2.15, ry: Math.PI / 2, alt: 'armchair' },
    { role: 'sofa', x: 2.3, z: 2.15, ry: -Math.PI / 2, alt: 'armchair' },
    { role: 'coffee', x: 0, z: 2.1, top: true, alt: 'side' },
    { role: 'armchair', x: 0, at: 'front', ry: Math.PI, alt: 'pouf' },
    { role: 'side', x: -1.55, at: 'wall', top: 'lamp' },
    { role: 'storage', x: -2.5, at: 'wall', maxW: 1.05, top: true },
    { role: 'lamp', x: 1.6, at: 'wall' },
    { role: 'storage', x: 2.5, at: 'wall', maxW: 1.05, top: true },
    { role: 'accent', x: 2.6, at: 'front', maxW: 0.9 },
  ], wall: [0] },
  medien: { title: 'Fernsehecke', rug: [0, 2.2], slots: [
    { role: 'tv', x: 0, at: 'wall', maxW: 2.6, top: true },
    { role: 'sofa', x: 0, at: 'front', ry: Math.PI },
    { role: 'armchair', x: -2.4, z: 2.0, ry: Math.PI / 2, alt: 'pouf' },
    { role: 'coffee', x: 0, z: 2.0, alt: 'side', top: true },
    { role: 'tv', x: 2.3, at: 'wall', maxW: 1.4 },
    { role: 'storage', x: -2.3, at: 'wall', maxW: 1.2, top: true },
    { role: 'lamp', x: 2.7, z: 2.6 },
    { role: 'accent', x: -2.6, at: 'front', maxW: 0.9 },
  ], wall: [-2.3] },
  schlafen: { title: 'Schlafecke', rug: [0, 2.9], slots: [
    { role: 'night', x: 0, at: 'wall', id: 'n', top: 'lamp' },
    { role: 'bed', nextTo: 'n', side: -1, id: 'bedA' },
    { role: 'bed', nextTo: 'n', side: 1, id: 'bedB' },
    { role: 'storage', x: -2.62, at: 'wall', maxW: 0.85 },
    { role: 'lamp', x: 2.7, at: 'wall', alt: 'accent' },
    { role: 'pouf', under: 'bedA', alt: 'armchair' },
    { role: 'pouf', under: 'bedB', alt: 'armchair' },
  ], wall: [0] },
  essen: { title: 'Essplatz', rug: [-1.2, 2.15], slots: [
    { role: 'dtable', x: -1.25, z: 2.15, id: 't1', top: true },
    { role: 'chair', tuck: 't1', side: -1, n: 2 },
    { role: 'chair', tuck: 't1', side: 1, n: 2 },
    { role: 'dtable', x: 1.95, z: 2.3, id: 't2', top: true },
    { role: 'chair', tuck: 't2', side: -1, n: 1 },
    { role: 'chair', tuck: 't2', side: 1, n: 1 },
    { role: 'storage', x: -2.2, at: 'wall', maxW: 1.6, top: true },
    { role: 'storage', x: 0.0, at: 'wall', maxW: 1.3, top: true },
    { role: 'side', x: 2.2, at: 'wall', maxW: 1.5, top: true, alt: 'storage' },
  ], wall: [0] },
  arbeiten: { title: 'Schreibecke', rug: [1.6, 2.7], slots: [
    { role: 'desk', x: 0.7, at: 'wall', id: 'desk', top: 'desk' },
    { role: 'chair', tuck: 'desk', side: 1, n: 1 },
    { role: 'storage', x: -1.5, at: 'wall', maxW: 1.0 },
    { role: 'storage', x: -2.55, at: 'wall', maxW: 0.95 },
    { role: 'storage', x: 2.5, at: 'wall', maxW: 1.0 },
    { role: 'armchair', x: 2.25, z: 2.95, ry: -Math.PI * 0.75 },
    { role: 'coffee', x: 1.05, z: 3.05, alt: 'side', top: true },
    { role: 'armchair', x: -1.6, z: 2.8, ry: Math.PI * 0.8, alt: 'pouf' },
  ], wall: [0.7] },
  kueche: { title: 'Küche', rug: [0.2, 2.5], pack: true, slots: [
    { role: 'kitchen', n: 7 },
    { role: 'dtable', x: 0.6, z: 2.8, id: 'table', alt: 'side', top: true },
    { role: 'chair', tuck: 'table', side: -1, n: 1 },
    { role: 'chair', tuck: 'table', side: 1, n: 1 },
  ], wall: [2.2] },
  bad: { title: 'Badezimmer', rug: [-1.2, 2.9], slots: [
    { role: 'tub', x: -1.2, z: 1.75, id: 'tub' },
    { role: 'basin', x: 1.75, at: 'wall', top: true },
    { role: 'wc', x: 0.5, at: 'wall' },
    { role: 'bathstore', x: -2.65, at: 'wall', maxW: 0.75 },
    { role: 'bathstore', x: 2.75, at: 'wall', maxW: 0.6 },
    { role: 'pouf', x: 0.6, z: 3.0, alt: 'accent' },
  ], wall: [-1.2, 1.75] },
  flur: { title: 'Ankleide', rug: [0, 2.3], slots: [
    { role: 'storage', x: -1.9, at: 'wall', maxW: 1.6, top: true },
    { role: 'storage', x: 0.3, at: 'wall', maxW: 1.6, top: true },
    { role: 'storage', x: 2.3, at: 'wall', maxW: 1.3 },
    { role: 'vanity', x: -2.3, z: 2.6, ry: Math.PI / 2, alt: 'armchair', top: true },
    { role: 'pouf', x: 0.2, at: 'front', alt: 'armchair' },
    { role: 'accent', x: 2.2, at: 'front', ry: Math.PI },
  ], wall: [-1.9, 0.3] },
};
// Räume: Gruppen-Vorlagen, Tapete und Boden (nach Unterkategorie aus dem Sortiment gewählt)
const ROOMS = {
  wohnen: { title: 'Wohnzimmer', vig: ['wohnen', 'medien'], wall: /damast|ornament/i, floor: /fischgr|parkett/i, theme: [0, 3, 4, 6, 1, 5] },
  arbeiten: { title: 'Arbeitszimmer & Bibliothek', vig: ['arbeiten'], wall: /paneel|kassett/i, floor: /fischgr|parkett|diele/i, theme: [0, 6, 3] },
  pflanzen: { title: 'Pflanzenwelt', vig: [], wall: /botanik/i, floor: /zement|fliese/i, theme: [2] },
  schlafen: { title: 'Schlafzimmer', vig: ['schlafen'], wall: /blumen/i, floor: /landhaus|diele/i, theme: [1, 7, 2, 4] },
  ankleide: { title: 'Ankleide & Diele', vig: ['flur'], wall: /punkte|streublum/i, floor: /landhaus|diele|parkett/i, theme: [4, 1, 7] },
  essen: { title: 'Esszimmer & Küche', vig: ['essen', 'kueche'], wall: /streifen|karo/i, floor: /zement|fliese/i, theme: [2, 4, 3, 5] },
  bad: { title: 'Bad', vig: ['bad'], wall: /paneel|kassett|streifen/i, floor: /fliese/i, theme: [5, 1, 2] },
};

// ---------------------------------------------------------------- Farbthemen
// Jede Gruppe bekommt ein Thema; jedes Möbel wird in der dazu passenden Farbe gezeigt (sonst in seiner ersten).
export const THEMES = [
  { name: 'Dark Academia', fabric: /smaragd|dunkelgrun|flaschengrun|karo-gruen|gruen/, wood: /nussbaum|mahagoni|raeucher/ },
  { name: 'Rosé', fabric: /altrosa|puder|rose|rosa|nude/, wood: /weiss|creme|puder|gekalkt/ },
  { name: 'Salbei & Leinen', fabric: /salbei|leinen/, wood: /eiche|esche|weiss|salbei/ },
  { name: 'Bordeaux', fabric: /bordeaux|ochsenblut|nadelstreifen|pflaume/, wood: /nussbaum|mahagoni|kirsch/ },
  { name: 'Bouclé & Natur', fabric: /boucle|leinen-natur|samt-creme|cord-creme|creme/, wood: /eiche|esche|gekalkt|kiefer/ },
  { name: 'Nachtblau', fabric: /nachtblau|petrol|eisblau|blau/, wood: /nussbaum|weiss|nachtblau|taubenblau/ },
  { name: 'Cognac', fabric: /cognac|karamell|tweed|dunkelbraun|rost/, wood: /nussbaum|teak|eiche/ },
  { name: 'Lavendel', fabric: /lavendel|flieder|mauve|chenille/, wood: /weiss|lavendel|creme|puder/ },
];
const vnorm = (v) => (v.id + ' ' + v.name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const isFabric = (v) => !!(v.velvet || v.leather || v.weave || v.pattern);
export function themedVariant(p, theme) {
  if (!p.variants || p.variants.length < 2 || !theme) return p.variants?.[0];
  return p.variants.find((v) => (isFabric(v) ? theme.fabric : theme.wood).test(vnorm(v))) || p.variants[0];
}

// ---------------------------------------------------------------- Sammel-Textur für die Bodenschilder
class SignAtlas {
  constructor(w, h, cw, ch) {
    this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h;
    this.x = this.c.getContext('2d'); this.x.fillStyle = '#fff'; this.x.fillRect(0, 0, w, h);
    this.w = w; this.h = h; this.cw = cw; this.ch = ch; this.cols = w / cw; this.next = 0;
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
  }
  alloc() {
    const i = this.next++, x = (i % this.cols) * this.cw, y = Math.floor(i / this.cols) * this.ch;
    if (y + this.ch > this.h) return null;
    return { x, y, u0: (x + 2) / this.w, u1: (x + this.cw - 2) / this.w, v0: 1 - (y + this.ch - 2) / this.h, v1: 1 - (y + 2) / this.h };
  }
}

// ---------------------------------------------------------------- Zusammenfassen nach Material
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
    if (!groups.has(o.material)) groups.set(o.material, []);
    groups.get(o.material).push(g);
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

// Boden-/Wandmaterial für die Räume: nutzt das kleine Muster, das fürs Regal ohnehin erzeugt wird (kein Ruckeln)
const lowCache = new Map();
function lowMaterial(p) {
  if (!lowCache.has(p.id)) {
    const t = new THREE.CanvasTexture(swatch(p));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    t.repeat.set(1 / p.texMeters, 1 / p.texMeters);
    lowCache.set(p.id, new THREE.MeshStandardMaterial({ map: t, roughness: p.roughness ?? 0.8 }));
  }
  return lowCache.get(p.id);
}
// UVs in Metern (für Boden-/Wandmaterialien aus dem Sortiment)
function planeM(w, h) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
  return g;
}

// ================================================================ Aufbau
// area: Innenmaße des Geschosses, stair: Treppenloch, height: Raumhöhe bis zur Decke
export function buildShowroom(ctx) {
  const { group, pick, colliders, register, queue, base, area, brand, stair, height } = ctx;
  const Y = base, WH = height - 0.02, WT = 0.16;
  const work = new THREE.Group();        // alles Statische, wird am Ende zusammengefasst
  const signs = new SignAtlas(2048, 4096, 256, 64);
  const signGeos = [], signBodies = [], walls = [], leaves = [];
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const placeholder = new THREE.MeshStandardMaterial({ color: 0xd9cfbf, roughness: 0.9 });
  const stats = { rooms: 0, groups: 0, items: 0, missing: 0 };
  let seed = 5; const R = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const vbox = (x0, y0, z0, x1, y1, z1, hex) => { const g = new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); walls.push({ g, hex }); };
  const collide = (x0, x1, z0, z1, y1 = Y + 2.6) => colliders.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minY: Y, maxY: y1, minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) });

  // ---- Möbel je Raum (jedes einmal)
  const furniture = PRODUCTS.filter((p) => p.kind === 'object' && p.variants?.length && p.place === 'floor' && p.cat !== 'Spiegel');
  const byRoom = {};
  for (const p of furniture) { const r = roomOf(p); ((byRoom[r] ||= {})[roleOf(p)] ||= []).push({ p, done: false, n: 0 }); }
  for (const r of Object.values(byRoom)) for (const q of Object.values(r)) q.sort((a, b) => a.p.id.localeCompare(b.p.id));
  // Wandmöbel (Hängeschränke, Wandregale, TV an der Wand) und Pflanzen-Kleinkram
  const wallFurniture = PRODUCTS.filter((p) => p.kind === 'object' && p.variants?.length && p.place === 'wall' && p.cat === 'Möbel');
  const plantTops = PRODUCTS.filter((p) => p.kind === 'object' && p.variants?.length && isPlanty(p) && p.place === 'top');
  const plantHangs = PRODUCTS.filter((p) => p.kind === 'object' && p.variants?.length && isPlanty(p) && (p.place === 'ceiling' || p.place === 'wall'));

  // Deko (Tisch-Deko, Tischlampen, Wandbilder, Teppiche) schmückt die Räume – reihum, in der ersten Farbe
  // (die Materialien teilt sie sich mit den Stücken im Erdgeschoss → wenige Draw-Calls)
  const cyc = (list) => { let i = 0; return () => { if (!list.length) return null; const p = list[i++ % list.length]; return { p, v: p.variants[0] }; }; };
  const objs = (f) => PRODUCTS.filter((p) => p.kind === 'object' && p.variants?.length && f(p));
  const few = (list, n) => (list.length <= n ? list : list.filter((_, i) => i % Math.ceil(list.length / n) === 0));
  const nextLamp = cyc(few(objs((p) => p.place === 'top' && p.cat === 'Leuchten' && !isPlanty(p)), 8));
  const nextDeko = cyc(few(objs((p) => p.place === 'top' && p.cat !== 'Leuchten' && !isPlanty(p) && sizeOf(p).h < 0.7), 18));
  const PICS = few(objs((p) => p.place === 'wall' && p.cat !== 'Spiegel' && p.cat !== 'Leuchten' && p.cat !== 'Möbel' && !isPlanty(p) && sizeOf(p).w < 1.4 && sizeOf(p).h < 1.3), 18);
  const nextWall = cyc(PICS);
  const nextRug = cyc(few(objs((p) => p.place === 'rug' && Math.max(sizeOf(p).w, sizeOf(p).d) < 3.4), 10));
  const nextPlantTop = cyc(plantTops);
  const nextCeil = cyc(few(objs((p) => p.place === 'ceiling' && !isPlanty(p) && sizeOf(p).h < 1.4), 7));
  // steht hier schon etwas (Collider im Obergeschoss in der Nähe)?
  const blockedNear = (x, z, m = 0.3, h = 0.3) => colliders.some((c) => c.minY >= Y - 0.1 && c.maxY > Y + h && c.maxY - Y < WH - 0.1 && x > c.minX - m && x < c.maxX + m && z > c.minZ - m && z < c.maxZ + m);
  // höchstes Möbel direkt vor einer Wandstelle
  const heightNear = (x, z, m) => colliders.reduce((h, c) => (c.minY >= Y - 0.1 && c.minY < Y + 2.5 && c.maxY - Y < WH - 0.1 && x > c.minX - m && x < c.maxX + m && z > c.minZ - m && z < c.maxZ + m ? Math.max(h, c.maxY - Y) : h), 0);

  // ---- Objekt stellen (lokale Gruppen-Koordinaten → Welt); reg = offizieller Standort für Lena
  function put(koje, p, v, lx, lz, lry, opts = {}) {
    const o = createObject(p, v, opts.build || {});
    const c = Math.cos(koje.ry), s = Math.sin(koje.ry);
    const wx = koje.x + lx * c + lz * s, wz = koje.z - lx * s + lz * c;
    o.position.set(wx, (opts.y ?? 0) + Y + 0.012, wz);
    o.rotation.y = koje.ry + lry;
    work.add(o);
    o.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(o);
    const sz = bb.getSize(new V3()), ct = bb.getCenter(new V3());
    const hb = new THREE.Mesh(boxGeo, hidden);
    if (p.place !== 'rug') { hb.position.copy(ct); hb.scale.set(Math.max(0.15, sz.x), Math.max(0.15, sz.y), Math.max(0.15, sz.z)); }
    else { hb.position.set(ct.x, Y + 0.02, ct.z); hb.scale.set(sz.x, 0.04, sz.z); hb.userData.flat = true; }
    hb.userData.product = p; hb.userData.variant = v;
    pick.add(hb);
    if (p.place === 'floor' && !opts.noCollide) colliders.push({ minX: bb.min.x + 0.05, maxX: bb.max.x - 0.05, minY: Y, maxY: Math.max(Y + 0.5, bb.max.y), minZ: bb.min.z + 0.05, maxZ: bb.max.z - 0.05 });
    const standL = opts.standL || new V3(THREE.MathUtils.clamp(lx, -KW / 2 + 0.6, KW / 2 - 0.6), 0, KD + 0.8);
    const stand = opts.stand || new V3(koje.x + standL.x * c + standL.z * s, Y, koje.z - standL.x * s + standL.z * c);
    const look = new V3(ct.x, Math.min(bb.max.y, Y + 1.6) + 0.1, ct.z);
    register(p, v, stand, look, `1. OG · ${koje.room}`, opts.detail || koje.detail);
    roomStands.push(stand);
    stats.items++;
    return { o, bb, ud: o.userData, lx, lz, lry };
  }

  // Bodenschild (schräg) vor einem Möbel
  function sign(koje, lx, lz, title, line2, line3 = 'Linksklick: ansehen') {
    const r = signs.alloc();
    if (!r) return;
    const x = signs.x;
    x.save(); x.translate(r.x, r.y);
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 64);
    x.fillStyle = brand; x.fillRect(0, 0, 7, 64);
    x.fillStyle = '#1d2b24'; x.font = 'bold 19px system-ui, sans-serif'; x.textBaseline = 'top';
    let t = title; while (x.measureText(t).width > 238 && t.length > 4) t = t.slice(0, -2) + '…';
    x.fillText(t, 14, 6);
    x.fillStyle = '#5b4a3a'; x.font = '15px system-ui, sans-serif';
    let t2 = line2; while (x.measureText(t2).width > 238 && t2.length > 4) t2 = t2.slice(0, -2) + '…';
    x.fillText(t2, 14, 29);
    x.fillStyle = '#9a2a22'; x.font = '600 12px system-ui, sans-serif'; x.fillText(line3, 14, 47);
    x.restore();
    const c = Math.cos(koje.ry), s = Math.sin(koje.ry);
    const wx = koje.x + lx * c + lz * s, wz = koje.z - lx * s + lz * c;
    const m = new THREE.Matrix4().compose(new V3(wx, Y + 0.012, wz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, koje.ry, 0)), new V3(1, 1, 1));
    const plate = new THREE.PlaneGeometry(0.42, 0.105);
    const uv = plate.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, r.u0 + uv.getX(i) * (r.u1 - r.u0), r.v0 + uv.getY(i) * (r.v1 - r.v0));
    const tilt = -Math.PI / 2 + 0.95, ny = Math.cos(0.95), nz = Math.sin(0.95);
    plate.rotateX(tilt).translate(0, 0.24, 0);
    signGeos.push(plate.applyMatrix4(m));
    const back = new THREE.BoxGeometry(0.45, 0.012, 0.125).rotateX(0.95).translate(0, 0.24 - ny * 0.008, -nz * 0.008);
    const stem = new THREE.BoxGeometry(0.025, 0.21, 0.025).translate(0, 0.105, -0.01);
    const foot = new THREE.BoxGeometry(0.22, 0.012, 0.14).translate(0, 0.006, -0.01);
    signBodies.push(back.applyMatrix4(m), stem.applyMatrix4(m), foot.applyMatrix4(m));
  }
  const signFor = (koje, e, lx, lz) => sign(koje, lx, lz, e.p.name, e.p.variants.length > 1 ? `${e.p.variants.length} Farben · hier: ${e.v.name}` : e.v.name, e.p.variants.length > 1 ? 'Linksklick: Farbe wählen' : 'Linksklick: ansehen');
  function plant(x, z, k = 1) {
    vbox(x - 0.18 * k, Y, z - 0.18 * k, x + 0.18 * k, Y + 0.34 * k, z + 0.18 * k, [0xd9c9b0, 0x6b4a3a, 0x8f9a7a][Math.floor(R() * 3)]);
    for (let i = 0; i < 6; i++) leaves.push(new THREE.IcosahedronGeometry((0.2 + (i % 3) * 0.06) * k, 1).translate(x + Math.sin(i * 2.4) * 0.18 * k, Y + (0.6 + (i % 2) * 0.28) * k, z + Math.cos(i * 2.4) * 0.18 * k));
  }

  // ---- eine Möbelgruppe aus einer Vorlage aufstellen (ohne eigene Wände)
  let groupNo = 0;
  let roomStands = [];
  // Rechteck in Gruppen-Koordinaten → Welt (achsparallel)
  function worldRect(koje, ax, az, bx, bz) {
    const c = Math.cos(koje.ry), sn = Math.sin(koje.ry), pts = [[ax, az], [bx, az], [ax, bz], [bx, bz]].map(([lx, lz]) => [koje.x + lx * c + lz * sn, koje.z - lx * sn + lz * c]);
    return [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
  }
  function buildGroup(koje, type, room, take) {
    if (koje.reserved) koje.reserved.push(worldRect(koje, -KW / 2 - 0.1, koje.wall ? 0 : -GAP + 0.2, KW / 2 + 0.1, KD + 1.1));
    const T = TEMPLATES[type];
    const theme = THEMES[room.theme[groupNo++ % room.theme.length] % THEMES.length];
    koje.detail = `${T.title}${koje.where ? ' · ' + koje.where : ''}`;
    const rug = nextRug(theme);
    if (rug && T.rug) put(koje, rug.p, rug.v, T.rug[0], T.rug[1], 0, { detail: `${T.title} · Teppich` });
    const placed = {}, tops = [], signed = new Set(), signXs = [];
    let packX = -KW / 2 + 0.15;
    for (const slot of T.slots) {
      const n = slot.n || 1;
      for (let k = 0; k < n; k++) {
        const maxW = slot.maxW ?? (slot.role === 'sofa' ? KW - 1.6 : KW - 0.4);
        const e = take(slot.role, theme, maxW, !!slot.id && (slot.role === 'dtable' || slot.role === 'desk')) || (slot.alt && take(slot.alt, theme, maxW));
        if (!e) continue;
        const sz = sizeOf(e.p);
        let lx = slot.x ?? 0, lz = slot.z ?? KD / 2, lry = slot.ry ?? 0;
        if (T.pack && slot.role === 'kitchen') {
          if (packX + sz.w > KW / 2 - 0.15) { e.untake(); continue; }
          lx = packX + sz.w / 2; packX += sz.w; lz = sz.d / 2 + 0.02;
        } else if (slot.nextTo) {
          const ref = placed[slot.nextTo];
          if (!ref) { e.untake(); continue; }
          lx = ref.lx + slot.side * (ref.ud.w / 2 + sz.w / 2 + 0.06); lz = sz.d / 2 + 0.03;
        } else if (slot.under) {
          const ref = placed[slot.under];
          if (!ref) { e.untake(); continue; }
          lx = ref.lx; lz = Math.min(KD - sz.d / 2 - 0.12, ref.lz + ref.ud.d / 2 + sz.d / 2 + 0.12);
        } else if (slot.tuck) {
          const ref = placed[slot.tuck];
          if (!ref) { e.untake(); continue; }
          const hd = ref.ud.d / 2, along = n > 1 ? (k - (n - 1) / 2) * Math.min(0.75, ref.ud.w / n) : 0;
          lx = ref.lx + along; lz = ref.lz + slot.side * (hd + sz.d / 2 - 0.22); lry = slot.side > 0 ? Math.PI : 0;
        } else if (slot.at === 'wall') lz = sz.d / 2 + 0.03;
        else if (slot.at === 'front') lz = KD - sz.d / 2 - 0.15;
        if (!slot.tuck && !slot.nextTo && !slot.under) lx = THREE.MathUtils.clamp(lx, -KW / 2 + 0.1 + (Math.abs(Math.sin(lry)) > 0.5 ? sz.d : sz.w) / 2, KW / 2 - 0.1 - (Math.abs(Math.sin(lry)) > 0.5 ? sz.d : sz.w) / 2);
        const r = put(koje, e.p, e.v, lx, lz, lry);
        if (slot.id) placed[slot.id] = r;
        if (slot.top && r.ud.top && r.ud.top < 1.3) tops.push({ r, kind: slot.top });
        if (!signed.has(e.p.id)) {
          signed.add(e.p.id);
          let sx = THREE.MathUtils.clamp(lx, -KW / 2 + 0.3, KW / 2 - 0.3);
          while (signXs.some((q) => Math.abs(q - sx) < 0.48) && sx < KW / 2 - 0.3) sx += 0.48;
          if (sx <= KW / 2 - 0.25) { signXs.push(sx); signFor(koje, e, sx, KD - 0.12); }
        }
      }
    }
    for (const { r, kind } of tops) decorate(koje, r, kind, theme);
    if (koje.wall) for (const wx of T.wall || []) hangPicture(koje, wx, placed, theme);
    // Pflanzen in die hinteren Ecken, ein Kronleuchter über der Gruppe
    const c = Math.cos(koje.ry), sn = Math.sin(koje.ry);
    for (const lx of [-KW / 2 + 0.35, KW / 2 - 0.35]) {
      const wx = koje.x + lx * c + 0.35 * sn, wz = koje.z - lx * sn + 0.35 * c;
      if (!blockedNear(wx, wz, 0.32)) plant(wx, wz, 0.9 + R() * 0.6);
    }
    const ch = nextCeil();
    if (ch && type !== 'bad') {
      const cs = sizeOf(ch.p), top = Y + WH - 0.05 - Math.max(0, Math.min(0.5, 1.2 - cs.h));
      put(koje, ch.p, ch.v, 0, KD * 0.5, 0, { y: top - Y - 0.012, noCollide: true, detail: `${koje.room} · Deckenleuchte` });
      if (top < Y + WH - 0.06) { const wx = koje.x + KD * 0.5 * sn, wz = koje.z + KD * 0.5 * c; vbox(wx - 0.005, top, wz - 0.005, wx + 0.005, Y + WH, wz + 0.005, 0x333333); }
    }
    stats.groups++;
    return Object.keys(placed).length + tops.length;
  }
  // Deko auf einem Möbel
  function decorate(koje, r, kind, theme) {
    const d = kind === 'lamp' ? nextLamp(theme) : nextDeko(theme);
    if (!d) return;
    const dz = sizeOf(d.p);
    if (dz.w > r.ud.w * 0.9 || dz.d > r.ud.d * 0.95) return;
    const off = kind === 'desk' ? -r.ud.w * 0.28 : 0;
    put(koje, d.p, d.v, r.lx + off * Math.cos(r.lry), r.lz - off * Math.sin(r.lry), r.lry, { y: r.ud.top - 0.012 + 0.002, detail: `${koje.room} · Deko` });
    if (kind === 'desk' || r.ud.w > 1.2) { const d2 = nextDeko(theme); if (d2 && sizeOf(d2.p).w < r.ud.w * 0.35) put(koje, d2.p, d2.v, r.lx + r.ud.w * 0.3 * Math.cos(r.lry), r.lz - r.ud.w * 0.3 * Math.sin(r.lry), r.lry, { y: r.ud.top - 0.01, detail: `${koje.room} · Deko` }); }
  }
  // Bild an der Wand (über niedrigen Möbeln)
  function hangPicture(koje, wx, placed, theme) {
    const w = nextWall(theme);
    if (!w) return;
    const ws = sizeOf(w.p);
    const below = Object.values(placed).filter((r) => r && r.ud && Math.abs(r.lx - wx) < 0.8 && r.lz < 1.4).reduce((m, r) => Math.max(m, r.ud.h), 0.9);
    const y = Math.min(3.1 - ws.h / 2, Math.max(below + 0.25 + ws.h / 2, 1.6));
    if (y - ws.h / 2 < below + 0.05) return;
    put(koje, w.p, w.v, wx, 0.005, 0, { y: y - 0.012, detail: `${koje.room} · Wand`, noCollide: true });
  }

  // ---- Grundriss: Flur in der Mitte (dort kommt die Treppe an), Räume davor und dahinter
  const { x0, x1, z0, z1 } = area;
  const cz0 = stair.z1 - 3.3, cz1 = stair.z1 + 1.7;        // Flur
  const sx0 = stair.x0 - 0.6;                                // links vom Treppenloch
  const bands = [
    { z0, z1: cz0, far: z0, door: cz0, x0, x1: sx0, rooms: ['wohnen', 'arbeiten', 'pflanzen'] },
    { z0: cz1, z1, far: z1, door: cz1, x0, x1, rooms: ['schlafen', 'ankleide', 'essen', 'bad'] },
  ];
  // Platzbedarf je Raum (Grundfläche der Möbel) → Breiten verteilen
  const needOf = (key) => {
    let a = 0;
    for (const q of Object.values(byRoom[key] || {})) for (const e of q) { const s = sizeOf(e.p); a += (s.w + 0.6) * (s.d + 1.1); }
    return a + 18;
  };
  const rooms = [];
  for (const b of bands) {
    const D = Math.abs(b.door - b.far), W = b.x1 - b.x0;
    const needs = b.rooms.map((k) => Math.max(needOf(k) / D * 1.25, 7.0));
    const sum = needs.reduce((a, c) => a + c, 0);
    let x = b.x0;
    b.rooms.forEach((k, i) => {
      const w = i === b.rooms.length - 1 ? b.x1 - x : Math.round(needs[i] / sum * W * 10) / 10;
      rooms.push({ key: k, ...ROOMS[k], x0: x, x1: x + w, far: b.far, door: b.door, sgn: Math.sign(b.door - b.far), band: b });
      x += w;
    });
  }
  // Wände der Räume: Trennwände, Flurwände mit großem Durchgang; Innenseiten bekommen Tapete
  const usedSurf = new Set();
  const pickSurf = (kind, re) => {
    const list = PRODUCTS.filter((p) => p.kind === kind && !usedSurf.has(p) && (kind !== 'floor' || p.sub !== 'Teppichboden') && (kind !== 'wall' || p.sub !== 'Wandfarbe'));
    const p = list.find((q) => re.test(q.sub)) || list[0] || PRODUCTS.find((q) => q.kind === kind);
    if (p) usedSurf.add(p);
    return p;
  };
  const CORR = 0xf1e8da, TRIM = 0xfbf6ef, DARK = 0x6e4a30;
  const DOOR = 3.4, DOOR_H = 2.7;
  const surfFaces = [];     // { p, geo(world) } für Tapete/Boden
  const wallFace = (p, ax, az, bx, bz, nx, nz, y0 = Y, y1 = Y + WH) => {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.05) return;
    const g = planeM(len, y1 - y0).rotateY(Math.atan2(nx, nz)).translate((ax + bx) / 2 + nx * 0.002, (y0 + y1) / 2, (az + bz) / 2 + nz * 0.002);
    surfFaces.push({ p, g });
  };
  for (const r of rooms) {
    r.wallP = pickSurf('wall', r.wall); r.floorP = pickSurf('floor', r.floor);
    r.zFar = r.far; r.zDoor = r.door - r.sgn * WT;            // Innenkante der Flurwand
    r.zLo = Math.min(r.zFar, r.zDoor); r.zHi = Math.max(r.zFar, r.zDoor);
    r.doorX = [(r.x0 + r.x1) / 2 - DOOR / 2, (r.x0 + r.x1) / 2 + DOOR / 2];
  }
  // Pflanzenwelt (vorn rechts) reicht bis vor die Treppe: Erweiterung neben dem Treppenloch
  const plantsRoom = rooms.find((r) => r.key === 'pflanzen');
  const ext = plantsRoom && plantsRoom.x1 === sx0 ? { x0: sx0, x1, z0, z1: stair.z0 - 0.55 } : null;
  for (const r of rooms) {
    const zw = r.door - r.sgn * WT / 2;                         // Flurwand-Mitte
    // Flurwand mit Durchgang (+ Sturz)
    for (const [a, b] of [[r.x0, r.doorX[0]], [r.doorX[1], r.x1]]) { vbox(a, Y, zw - WT / 2, b, Y + WH, zw + WT / 2, CORR); collide(a, b, zw - WT / 2, zw + WT / 2, Y + WH); }
    vbox(r.doorX[0], Y + DOOR_H, zw - WT / 2, r.doorX[1], Y + WH, zw + WT / 2, CORR);
    // Türrahmen (Holz) und Sockelleisten im Flur
    for (const xx of r.doorX) vbox(xx - 0.06, Y, zw - WT / 2 - 0.03, xx + 0.06, Y + DOOR_H + 0.06, zw + WT / 2 + 0.03, DARK);
    vbox(r.doorX[0] - 0.06, Y + DOOR_H, zw - WT / 2 - 0.03, r.doorX[1] + 0.06, Y + DOOR_H + 0.12, zw + WT / 2 + 0.03, DARK);
    const cs = r.sgn;                                           // Flurseite liegt in Richtung +sgn
    for (const [a, b] of [[r.x0, r.doorX[0] - 0.06], [r.doorX[1] + 0.06, r.x1]]) vbox(a, Y, zw + cs * WT / 2, b, Y + 0.12, zw + cs * (WT / 2 + 0.02), TRIM);
    // Tapete innen an der Flurwand
    const zi = zw - cs * WT / 2;
    for (const [a, b] of [[r.x0, r.doorX[0]], [r.doorX[1], r.x1]]) wallFace(r.wallP, a, zi, b, zi, 0, -cs);
    wallFace(r.wallP, r.doorX[0], zi, r.doorX[1], zi, 0, -cs, Y + DOOR_H, Y + WH);
    // Außenwand (Fassade) innen
    const isLast = r === plantsRoom && ext;
    wallFace(r.wallP, r.x0, r.far + r.sgn * 0.001, r.x1, r.far + r.sgn * 0.001, 0, r.sgn);
    // Trennwand rechts (außer am Rand)
    const rightEdge = r.x1 >= r.band.x1 - 0.01;
    if (!rightEdge) { vbox(r.x1 - WT / 2, Y, r.zLo, r.x1 + WT / 2, Y + WH, r.zHi, CORR); collide(r.x1 - WT / 2, r.x1 + WT / 2, r.zLo, r.zHi, Y + WH); }
    // Tapete an den Seitenwänden innen
    const xl = r.x0 + (r.x0 <= r.band.x0 + 0.01 ? 0 : WT / 2), xr = r.x1 - (rightEdge && !isLast ? 0 : WT / 2);
    wallFace(r.wallP, xl, r.zLo, xl, r.zHi, 1, 0);
    if (!isLast) wallFace(r.wallP, xr, r.zHi, xr, r.zLo, -1, 0);
    r.xl = xl; r.xr = xr;
    // Boden aus dem Sortiment
    const fw = xr - xl, fd = r.zHi - r.zLo;
    surfFaces.push({ p: r.floorP, g: planeM(fw, fd).rotateX(-Math.PI / 2).translate((xl + xr) / 2, Y + 0.006, (r.zLo + r.zHi) / 2), floor: true });
    // Raumschild über dem Durchgang (Flurseite)
    roomSign(r, (r.doorX[0] + r.doorX[1]) / 2, Y + DOOR_H + 0.33, zw + cs * (WT / 2 + 0.01), cs > 0 ? 0 : Math.PI);
    stats.rooms++;
  }
  if (ext) {
    const r = plantsRoom;
    // Wand zwischen Raum und Treppenloch: längs (bei x = sx0) bis zur Flurwand und quer vor dem Treppenloch
    vbox(sx0 - WT / 2, Y, ext.z1, sx0 + WT / 2, Y + WH, r.zHi, CORR); collide(sx0 - WT / 2, sx0 + WT / 2, ext.z1, r.zHi, Y + WH);
    vbox(sx0 - WT / 2, Y, ext.z1 - WT / 2, x1, Y + WH, ext.z1 + WT / 2, CORR); collide(sx0, x1, ext.z1 - WT / 2, ext.z1 + WT / 2, Y + WH);
    wallFace(r.wallP, sx0 - WT / 2, r.zHi, sx0 - WT / 2, ext.z1 + WT / 2, -1, 0);
    wallFace(r.wallP, x1, ext.z1 - WT / 2, sx0 - WT / 2, ext.z1 - WT / 2, 0, -1);
    wallFace(r.wallP, sx0, z0 + 0.001, x1, z0 + 0.001, 0, 1);
    wallFace(r.wallP, x1 - 0.001, z0, x1 - 0.001, ext.z1 - WT / 2, -1, 0);
    surfFaces.push({ p: r.floorP, g: planeM(x1 - sx0, ext.z1 - WT / 2 - z0).rotateX(-Math.PI / 2).translate((sx0 + x1) / 2, Y + 0.006, (z0 + ext.z1 - WT / 2) / 2), floor: true });
  }
  // Tapeten/Böden: je Produkt ein Mesh; echtes Material, sobald erzeugt; Anklickfläche unsichtbar
  {
    const bySurf = new Map();
    for (const f of surfFaces) { if (!bySurf.has(f.p)) bySurf.set(f.p, []); bySurf.get(f.p).push(f.g); }
    for (const [p, list] of bySurf) {
      const g = mergeGeometries(list);
      const m = new THREE.Mesh(g, placeholder); m.receiveShadow = true; group.add(m);
      const pm = new THREE.Mesh(g, hidden); pm.userData.product = p; pick.add(pm);
      queue.push(() => { m.material = lowMaterial(p); });
    }
    for (const r of rooms) {
      const zc = (r.zLo + r.zHi) / 2, xc = (r.x0 + r.x1) / 2;
      register(r.wallP, null, new V3(xc, Y, zc), new V3(xc, Y + 1.6, r.far), `1. OG · ${r.title}`, 'Tapete an den Wänden');
      register(r.floorP, null, new V3(xc, Y, zc), new V3(xc, Y + 0.1, zc), `1. OG · ${r.title}`, 'Boden im ganzen Raum');
    }
  }
  function roomSign(r, x, y, z, ry) {
    const t = document.createElement('canvas'); t.width = 1024; t.height = 160;
    const c = t.getContext('2d');
    c.fillStyle = '#2b3a31'; c.fillRect(0, 0, 1024, 160);
    c.strokeStyle = '#c9a24e'; c.lineWidth = 5; c.strokeRect(10, 10, 1004, 140);
    c.fillStyle = '#f3ead8'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let fs = 74; c.font = `italic bold ${fs}px Georgia, serif`;
    while (c.measureText(r.title).width > 960 && fs > 30) { fs -= 2; c.font = `italic bold ${fs}px Georgia, serif`; }
    c.fillText(r.title, 512, 82);
    const tex = new THREE.CanvasTexture(t); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.5), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.15 }));
    m.position.set(x, y, z); m.rotation.y = ry; group.add(m);
  }

  // ---- Stellplätze je Raum: Gruppen an der Außenwand, an den Seitenwänden und (wenn Platz) in der Mitte;
  // freie Wandstücke für einzelne Möbel
  const GAP = 1.4;
  function layoutRoom(r) {
    const W = r.xr - r.xl, D = r.zHi - r.zLo, s = r.sgn;
    const zAt = (v) => r.zFar + s * v;                         // Tiefe v ab Außenwand
    const ryFar = s > 0 ? 0 : Math.PI;                         // Gruppe öffnet zum Flur
    const groups = [], runs = [];
    const nF = Math.max(0, Math.floor((W - 0.3) / (KW + 0.15)));
    const offF = (W - nF * (KW + 0.15) + 0.15) / 2;
    for (let i = 0; i < nF; i++) {
      const a = r.xl + offF + i * (KW + 0.15);
      groups.push({ x: a + KW / 2, z: zAt(0), ry: ryFar, wall: true, where: 'an der Fensterwand', seg: { a: new V3(a, 0, zAt(0)), b: new V3(a + KW, 0, zAt(0)), n: new V3(0, 0, s) } });
    }
    // freie Enden der Außenwand
    if (offF > 1.0) { runs.push({ a: new V3(r.xl + 0.15, 0, zAt(0)), b: new V3(r.xl + offF - 0.1, 0, zAt(0)), n: new V3(0, 0, s) }); runs.push({ a: new V3(r.xr - offF + 0.1, 0, zAt(0)), b: new V3(r.xr - 0.15, 0, zAt(0)), n: new V3(0, 0, s) }); }
    // Seitenwände
    // Seitengruppen beginnen erst hinter dem Gang vor den Gruppen an der Außenwand und reichen bis in die Ecken an der Flurwand
    // schmale Räume: statt Seitengruppen eine Gruppe in der Raummitte (die Seitenwände bekommen Einzelmöbel und Bilder)
    const useSides = W >= 2 * (KD + GAP) + KW + 0.6;
    const v0 = KD + GAP, v1 = D - 0.3, nS = useSides ? Math.max(0, Math.floor((v1 - v0) / (KW + 0.15))) : 0;
    const sides = [];
    for (const [xw, ry, nx, label] of [[r.xl, Math.PI / 2, 1, 'linke Wand'], [r.xr, -Math.PI / 2, -1, 'rechte Wand']]) {
      if (W < 2 * KD + 2.0) { if (xw === r.xr) break; }       // schmale Räume: nur eine Seite
      const used = [];
      for (let i = 0; i < nS; i++) {
        const va = v0 + (v1 - v0 - nS * (KW + 0.15) + 0.15) / 2 + i * (KW + 0.15), vc = va + KW / 2;
        groups.push({ x: xw, z: zAt(vc), ry: ry, wall: true, where: `an der ${label}`, seg: { a: new V3(xw, 0, zAt(va)), b: new V3(xw, 0, zAt(va + KW)), n: new V3(nx, 0, 0) } });
        used.push([va, va + KW]);
      }
      sides.push(xw);
      // Rest der Seitenwand für Einzelmöbel
      const ends = used.length ? [[KD + 0.3, used[0][0] - 0.1], [used.at(-1)[1] + 0.1, D - 0.2]] : [[KD + 0.3, D - 0.2]];
      for (const [p0, p1] of ends) if (p1 - p0 > 1.2) runs.push({ a: new V3(xw, 0, zAt(p0)), b: new V3(xw, 0, zAt(p1)), n: new V3(nx, 0, 0) });
    }
    // Mitte
    const hasL = sides.includes(r.xl) && nS > 0, hasR = sides.includes(r.xr) && nS > 0;
    const cu0 = r.xl + (hasL ? KD + GAP : 1.4), cu1 = r.xr - (hasR ? KD + GAP : 1.4);
    const cv0 = (nF ? KD : 0) + GAP, cv1 = D - 0.8 - GAP;
    const nC = cu1 - cu0 >= KW && cv1 - cv0 >= KD ? Math.floor((cu1 - cu0 + 0.6) / (KW + 0.6)) : 0;
    for (let i = 0; i < nC; i++) {
      const xc = (cu0 + cu1) / 2 + (i - (nC - 1) / 2) * (KW + 0.6), vb = cv0 + (cv1 - cv0 - KD) / 2;
      groups.push({ x: xc, z: zAt(vb), ry: ryFar, wall: false, where: 'in der Raummitte' });
    }
    // Flurwand (beidseits des Durchgangs)
    const zd = r.zDoor;
    const dl = r.xl + (hasL ? KD + 0.5 : 0.2), dr = r.xr - (hasR ? KD + 0.5 : 0.2);
    if (r.doorX[0] - 0.3 - dl > 0.8) runs.push({ a: new V3(r.doorX[0] - 0.3, 0, zd), b: new V3(dl, 0, zd), n: new V3(0, 0, -s) });
    if (dr - r.doorX[1] - 0.3 > 0.8) runs.push({ a: new V3(dr, 0, zd), b: new V3(r.doorX[1] + 0.3, 0, zd), n: new V3(0, 0, -s) });
    return { groups, runs, center: { u0: cu0, u1: cu1, v0: cv0, v1: cv1, zAt }, nC };
  }

  // ---- Räume einrichten
  const fillers = few(objs((p) => p.place === 'floor' && p.cat !== 'Möbel' && p.cat !== 'Spiegel' && !isPlanty(p) && sizeOf(p).w < 0.9), 8);
  const vitrines = [];
  for (const r of rooms) {
    const Q = byRoom[r.key] || {};
    const remaining = (role) => (Q[role] || []).filter((e) => !e.done).length;
    const take = (role, theme, maxW = Infinity, anchor = false) => {
      const q = Q[role];
      if (!q || !q.length) return null;
      const fits = (x) => sizeOf(x.p).w <= maxW;
      let e = q.find((x) => !x.done && fits(x)), rep = false;
      // Tische/Schreibtische dürfen sich wiederholen, damit noch nicht gezeigte Stühle einen Platz finden
      if (!e && ((anchor && remaining('chair') > 0) || repeatMode)) { e = q.filter((x) => x.done && x.n < (repeatMode ? 2 : 3) && fits(x)).sort((a, b) => a.n - b.n)[0]; rep = true; }
      if (!e) return null;
      e.done = true; e.n++;
      return { p: e.p, v: themedVariant(e.p, theme), entry: e, rep, untake() { e.n--; if (!rep) e.done = false; } };
    };
    const demand = (type) => {
      const need = {};
      let gain = 0;
      for (const sl of TEMPLATES[type].slots) {
        const role = remaining(sl.role) ? sl.role : sl.alt && remaining(sl.alt) ? sl.alt : null;
        if (!role) continue;
        const free = remaining(role) - (need[role] || 0), g = Math.min(sl.n || 1, free);
        need[role] = (need[role] || 0) + g; gain += g + (['sofa', 'bed', 'dtable', 'desk', 'tub', 'tv', 'kitchen'].includes(role) ? 1 : 0);
      }
      return gain;
    };
    const L = layoutRoom(r);
    const freeRuns = [...L.runs];
    let repeatMode = false, rot = 0;
    // erst Gruppen mit noch nicht gezeigten Möbeln; danach füllen Wiederholungen (in anderen Themenfarben) die übrigen Plätze
    const pending = [];
    roomStands = [];
    const reserved = [[r.doorX[0] - 0.3, Math.min(r.zDoor, r.zDoor - r.sgn * 2.6), r.doorX[1] + 0.3, Math.max(r.zDoor, r.zDoor - r.sgn * 2.6)]];
    for (const g of L.groups) g.reserved = reserved;
    for (const g of L.groups) {
      g.room = r.title;
      let best = null, bd = 0;
      for (const t of r.vig) { const d = demand(t); if (d > bd) { bd = d; best = t; } }
      if (!best || bd < 3) { pending.push(g); continue; }
      buildGroup(g, best, r, take);
    }
    repeatMode = true;
    for (const g of pending) {
      if (!r.vig.length || !g.wall && L.groups.length < 3) { if (g.seg) freeRuns.push(g.seg); else g.unused = true; continue; }
      const n0 = stats.items;
      // Vorlage mit dem größten Bedarf (noch nicht gezeigte Möbel zuerst), sonst reihum
      let best = null, bd = 0;
      for (const t of r.vig) { const d = demand(t); if (d > bd) { bd = d; best = t; } }
      buildGroup(g, best || r.vig[rot++ % r.vig.length], r, take);
      if (stats.items - n0 < 3 && g.seg) freeRuns.push(g.seg);
      stats.repeatGroups = (stats.repeatGroups || 0) + 1;
    }
    repeatMode = false;
    stats.dbg = (stats.dbg || []).concat(`${r.key}:${L.groups.length}g/${L.groups.filter((g) => g.wall).length}w/${pending.length}p/${L.nC}c`);
    // übrige Möbel an die freien Wandstücke (Rücken zur Wand), große zuerst
    const left = Object.values(Q).flat().filter((e) => !e.done).sort((a, b) => sizeOf(b.p).w - sizeOf(a.p).w);
    const extraRuns = r === plantsRoom && ext ? [
      { a: new V3(sx0 + 0.3, 0, z0), b: new V3(x1 - 0.2, 0, z0), n: new V3(0, 0, 1) },
      { a: new V3(x1, 0, z0 + 0.3), b: new V3(x1, 0, ext.z1 - 0.3), n: new V3(-1, 0, 0) },
    ] : [];
    const runs = [...freeRuns, ...extraRuns].map((q) => ({ ...q, t: 0.1, len: q.a.distanceTo(q.b) }));
    const theme = THEMES[r.theme[0] % THEMES.length];
    for (const e of left) {
      const s = sizeOf(e.p), w = s.w + 0.3;
      const run = runs.find((q) => q.len - q.t >= w);
      if (!run) continue;
      const dir = run.b.clone().sub(run.a).normalize(), c = run.a.clone().addScaledVector(dir, run.t + w / 2);
      const koje = { x: c.x, z: c.z, ry: Math.atan2(run.n.x, run.n.z), room: r.title, detail: 'an der Wand' };
      const v = themedVariant(e.p, theme);
      e.done = true; e.n++;
      const rr = put(koje, e.p, v, 0, s.d / 2 + 0.03, 0, { standL: new V3(0, 0, s.d + 1.0) });
      if (r.key === 'pflanzen' && /vitrine|gewaechs/.test(e.p.id)) vitrines.push({ rr, koje, s });
      if (rr.ud.top && rr.ud.top < 1.3 && s.w > 0.45) decorate(koje, rr, R() < 0.4 ? 'lamp' : 'top', theme);
      else if (s.h < 1.4 && s.w > 0.5) hangPicture(koje, 0, { a: rr }, theme);
      signFor(koje, { p: e.p, v }, 0, s.d + 0.35);
      reserved.push(worldRect(koje, -s.w / 2, 0, s.w / 2, s.d + 1.2));
      run.t += w;
    }
    // was an keine Wand passt: frei in den Raum stellen (Gänge und Durchgang bleiben frei)
    freePlace(r, left.filter((e) => !e.done), reserved, theme);
    // Wandmöbel dieses Raums an freie Wandstücke (oberhalb), sonst an die Außenwand
    for (const p of wallFurniture.filter((q) => roomOf({ ...q, place: 'floor' }) === r.key || (r.key === 'wohnen' && !rooms.some((x) => x.key === roomOf({ ...q, place: 'floor' }))))) {
      const s = sizeOf(p), w = s.w + 0.3;
      const run = runs.find((q) => q.len - q.t >= w);
      if (!run) continue;
      const dir = run.b.clone().sub(run.a).normalize(), c = run.a.clone().addScaledVector(dir, run.t + w / 2);
      const koje = { x: c.x, z: c.z, ry: Math.atan2(run.n.x, run.n.z), room: r.title, detail: 'an der Wand' };
      put(koje, p, themedVariant(p, theme), 0, 0.005, 0, { y: THREE.MathUtils.clamp(1.6, 0.4 + s.h / 2, 2.9 - s.h / 2), standL: new V3(0, 0, 1.3), noCollide: true });
      run.t += w;
      p._shown = true;
    }
    // Pflanzenwelt: Pflanzen-Tisch mit Topfpflanzen und Pflanzenlampen in der Mitte, Hängepflanzen von der Decke
    if (r.key === 'pflanzen') furnishPlants(r, L, runs);
    // Rest der Wandstücke: Wiederholungen von Kommoden/Regalen/Körben aus diesem Raum, dazwischen Pflanzen
    {
      const pool = r.key === 'pflanzen' ? Object.values(Q).flat().map((e) => e.p).filter((p) => sizeOf(p).d < 0.9)
        : Object.values(Q).flat().filter((e) => ['storage', 'side', 'accent', 'lamp', 'bathstore', 'night', 'pouf'].includes(roleOf(e.p)) && sizeOf(e.p).d < 0.8).map((e) => e.p).concat(fillers);
      for (const run of runs) {
        for (let k = 0; k < 12 && pool.length; k++) {
          const left = run.len - run.t;
          if (left < 0.7) break;
          const cand = pool.filter((p) => sizeOf(p).w + 0.3 <= left);
          if (!cand.length) { if (left > 0.6) { const c = run.a.clone().addScaledVector(run.b.clone().sub(run.a).normalize(), run.t + 0.3); plant(c.x + run.n.x * 0.35, c.z + run.n.z * 0.35, 1.0); } break; }
          const p = cand[Math.floor(R() * cand.length)], s = sizeOf(p), w = s.w + 0.3;
          const dir = run.b.clone().sub(run.a).normalize(), c = run.a.clone().addScaledVector(dir, run.t + w / 2);
          const koje = { x: c.x, z: c.z, ry: Math.atan2(run.n.x, run.n.z), room: r.title, detail: 'an der Wand' };
          const rr = put(koje, p, themedVariant(p, THEMES[(k + r.theme[0]) % THEMES.length]), 0, s.d / 2 + 0.03, 0, { standL: new V3(0, 0, s.d + 1.0) });
          if (r.key === 'pflanzen' && /vitrine|gewaechs/.test(p.id)) vitrines.push({ rr, koje, s });
          if (rr.ud.top && rr.ud.top < 1.3 && s.w > 0.45) decorate(koje, rr, R() < 0.5 ? 'lamp' : 'top', theme);
          else if (s.h < 1.4 && s.w > 0.5) hangPicture(koje, 0, { a: rr }, theme);
          run.t += w;
          if (R() < 0.35 && run.len - run.t > 0.7) { const c2 = run.a.clone().addScaledVector(dir, run.t + 0.35); plant(c2.x + run.n.x * 0.35, c2.z + run.n.z * 0.35, 0.9 + R() * 0.5); run.t += 0.7; }
        }
      }
    }
    if (r.key === 'pflanzen') fillVitrines(r);
    salonWalls(r);
    // Deko: Pflanzen in die Ecken, Teppich in eine leere Mitte
    for (const [xx, zz] of [[r.xl + 0.45, r.zFar + r.sgn * 0.45], [r.xr - 0.45, r.zFar + r.sgn * 0.45], [r.doorX[0] - 0.45, r.zDoor - r.sgn * 0.45], [r.doorX[1] + 0.45, r.zDoor - r.sgn * 0.45]]) {
      if (!colliders.some((c) => xx > c.minX - 0.3 && xx < c.maxX + 0.3 && zz > c.minZ - 0.3 && zz < c.maxZ + 0.3 && c.maxY > Y + 0.1 && c.minY < Y + 2)) plant(xx, zz, 1.1 + R() * 0.4);
    }
    if (r.key !== 'pflanzen' && (!L.nC || L.groups.some((g) => g.unused))) {
      const rug = nextRug(theme), c = L.center;
      if (rug && c.u1 - c.u0 > 2.5 && c.v1 - c.v0 > 2) {
        const zc = c.zAt((c.v0 + c.v1) / 2), s = sizeOf(rug.p);
        const k = Math.min(1, (c.u1 - c.u0 - 0.6) / s.w, (c.v1 - c.v0 - 0.4) / s.d);
        const o = createObject(rug.p, rug.v); o.scale.set(k, 1, k); o.position.set((c.u0 + c.u1) / 2, Y + 0.012, zc); work.add(o);
      }
    }
  }
  // Möbel frei im Raum aufstellen: Rasterplätze, die weder Hindernisse noch reservierte Gänge berühren; davor bleibt ein Standplatz frei
  // Rasterprüfung: sind vom Durchgang aus alle Standplätze des Raums erreichbar (mit einem zusätzlichen Hindernis)?
  function reachCheck(r) {
    const cell = 0.25, rad = 0.4, gx0 = r.xl, gz0 = r.zLo, nx = Math.ceil((r.xr - r.xl) / cell), nz = Math.ceil((r.zHi - r.zLo) / cell);
    const base = new Uint8Array(nx * nz);
    const mark = (g, a) => {
      const i0 = Math.max(0, Math.floor((a[0] - rad - gx0) / cell)), i1 = Math.min(nx - 1, Math.floor((a[2] + rad - gx0) / cell));
      const j0 = Math.max(0, Math.floor((a[1] - rad - gz0) / cell)), j1 = Math.min(nz - 1, Math.floor((a[3] + rad - gz0) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) g[j * nx + i] = 1;
    };
    const refresh = () => { base.fill(0); for (const c of colliders) if (c.minY < Y + 1.6 && c.maxY > Y + 0.25 && c.maxX > gx0 && c.minX < r.xr && c.maxZ > gz0 && c.minZ < r.zHi) mark(base, [c.minX, c.minZ, c.maxX, c.maxZ]); };
    const cellOf = (x, z) => [Math.floor((x - gx0) / cell), Math.floor((z - gz0) / cell)];
    return {
      refresh,
      ok(extra, points) {
        const g = base.slice(); if (extra) mark(g, extra);
        const [si, sj] = cellOf((r.doorX[0] + r.doorX[1]) / 2, r.zDoor - r.sgn * 0.45);
        if (si < 0 || sj < 0 || si >= nx || sj >= nz || g[sj * nx + si]) return true;          // Durchgang nicht prüfbar → nicht blockieren
        const seen = new Uint8Array(nx * nz), st = [sj * nx + si]; seen[st[0]] = 1;
        while (st.length) { const k = st.pop(), i = k % nx, j = (k - i) / nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const q = b * nx + a; if (!seen[q] && !g[q]) { seen[q] = 1; st.push(q); } } }
        return points.every((p) => {
          const [i, j] = cellOf(p.x, p.z);
          if (i < 0 || j < 0 || i >= nx || j >= nz) return true;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < nx && b < nz && seen[b * nx + a]) return true; }
          // vorher schon unerreichbar? dann zählt er nicht
          return !base[j * nx + i] && false;
        });
      },
    };
  }
  function freePlace(r, items, reserved, theme) {
    if (!items.length) return;
    const rc = reachCheck(r); rc.refresh();
    const before = roomStands.filter((p) => rc.ok(null, [p]));          // nur Standplätze, die jetzt erreichbar sind, müssen es bleiben
    const ox0 = r.xl + 0.15, ox1 = r.xr - 0.15, oz0 = r.zLo + 0.15, oz1 = r.zHi - 0.15;
    const near = () => colliders.filter((c) => c.minY >= Y - 0.1 && c.maxY > Y + 0.3 && c.maxX > ox0 - 1 && c.minX < ox1 + 1 && c.maxZ > oz0 - 1 && c.minZ < oz1 + 1);
    const hit = (list, a) => list.some((c) => a[0] < c.maxX && a[2] > c.minX && a[1] < c.maxZ && a[3] > c.minZ);
    const hitR = (a) => reserved.some((q) => a[0] < q[2] && a[2] > q[0] && a[1] < q[3] && a[3] > q[1]);
    const ryFar = r.sgn > 0 ? 0 : Math.PI;
    for (const e of items.sort((a, b) => sizeOf(b.p).w * sizeOf(b.p).d - sizeOf(a.p).w * sizeOf(a.p).d)) {
      const sz = sizeOf(e.p), cols = near();
      let done = false;
      for (const ry of [ryFar, Math.PI / 2, -Math.PI / 2, ryFar + Math.PI]) {
        const turned = Math.abs(Math.sin(ry)) > 0.5, fx = turned ? sz.d : sz.w, fz = turned ? sz.w : sz.d;
        const f = [Math.sin(ry), Math.cos(ry)];
        for (let z = oz0 + fz / 2 + 0.1; z <= oz1 - fz / 2 - 0.1 && !done; z += 0.35) for (let x = ox0 + fx / 2 + 0.1; x <= ox1 - fx / 2 - 0.1 && !done; x += 0.35) {
          const foot = [x - fx / 2 - 0.12, z - fz / 2 - 0.12, x + fx / 2 + 0.12, z + fz / 2 + 0.12];
          if (hit(cols, foot) || hitR(foot)) continue;
          const reach = (turned ? sz.w : sz.d) / 2;        // halbe Tiefe in Blickrichtung
          const sx = x + f[0] * (reach + 0.85), sz2 = z + f[1] * (reach + 0.85);
          if (sx < ox0 + 0.45 || sx > ox1 - 0.45 || sz2 < oz0 + 0.45 || sz2 > oz1 - 0.45) continue;
          const zone = [Math.min(x, sx) - 0.5, Math.min(z, sz2) - 0.5, Math.max(x, sx) + 0.5, Math.max(z, sz2) + 0.5];
          const front = [Math.min(x + f[0] * reach, sx) - 0.45, Math.min(z + f[1] * reach, sz2) - 0.45, Math.max(x + f[0] * reach, sx) + 0.45, Math.max(z + f[1] * reach, sz2) + 0.45];
          if (hit(cols, front)) continue;
          if (!rc.ok(foot, [...before, { x: sx, z: sz2 }])) continue;
          const koje = { x, z, ry, room: r.title, detail: 'im Raum' };
          const v = themedVariant(e.p, theme);
          e.done = true; e.n++;
          const rr = put(koje, e.p, v, 0, 0, 0, { stand: new V3(sx, Y, sz2) });
          if (rr.ud.top && rr.ud.top < 1.3 && sz.w > 0.45 && R() < 0.6) decorate(koje, rr, R() < 0.4 ? 'lamp' : 'top', theme);
          signFor(koje, { p: e.p, v }, 0, reach + 0.3);
          reserved.push(zone);
          rc.refresh(); before.push(new V3(sx, Y, sz2));
          done = true;
          stats.free = (stats.free || 0) + 1;
        }
        if (done) break;
      }
    }
  }
  // Bilder dicht an alle freien Wandflächen eines Raums: über niedrigen Möbeln, nicht hinter Schränken
  function salonWalls(r) {
    const pics = PICS;
    if (!pics.length) return;
    const s = r.sgn, fz = r.zFar + s * 0.004, dz = r.zDoor - s * 0.004;
    const faces = [
      { a: new V3(r.xl + 0.3, 0, fz), b: new V3(r.xr - 0.3, 0, fz), n: new V3(0, 0, s) },
      { a: new V3(r.xl + 0.004, 0, r.zFar + s * 0.3), b: new V3(r.xl + 0.004, 0, r.zDoor - s * 0.3), n: new V3(1, 0, 0) },
      { a: new V3(r.xr - 0.004, 0, r.zFar + s * 0.3), b: new V3(r.xr - 0.004, 0, r.zDoor - s * 0.3), n: new V3(-1, 0, 0) },
      { a: new V3(r.xl + 0.3, 0, dz), b: new V3(r.doorX[0] - 0.35, 0, dz), n: new V3(0, 0, -s) },
      { a: new V3(r.doorX[1] + 0.35, 0, dz), b: new V3(r.xr - 0.3, 0, dz), n: new V3(0, 0, -s) },
    ];
    let k = Math.floor(R() * pics.length);
    for (const fc of faces) {
      const len = fc.a.distanceTo(fc.b), dir = fc.b.clone().sub(fc.a).normalize(), ry = Math.atan2(fc.n.x, fc.n.z);
      let t = 0.2 + R() * 0.4;
      while (t < len - 0.3) {
        const p = pics[k++ % pics.length], ps = sizeOf(p);
        if (t + ps.w > len - 0.1) break;
        const c = fc.a.clone().addScaledVector(dir, t + ps.w / 2), probe = c.clone().addScaledVector(fc.n, 0.45);
        const below = heightNear(probe.x, probe.z, Math.max(0.35, ps.w / 2));
        if (below > 1.75) { t += 0.5; continue; }               // hinter hohen Schränken nichts
        const y0 = Math.max(below + 0.25, 1.15), y1 = WH - 0.15;
        if (y1 - y0 < ps.h) { t += 0.4; continue; }
        // ein Bild, darüber evtl. ein zweites (Petersburger Hängung)
        const yA = y0 + ps.h / 2 + Math.min(0.3, (y1 - y0 - ps.h) * 0.3);
        const koje = { x: c.x, z: c.z, ry, room: r.title, detail: 'an der Wand' };
        put(koje, p, p.variants[0], 0, 0.004, 0, { y: yA - 0.012, noCollide: true, standL: new V3(0, 0, 1.2) });
        const q = pics[(k * 7) % pics.length], qs = sizeOf(q);
        if (qs.w <= ps.w + 0.2 && yA + ps.h / 2 + 0.14 + qs.h <= y1) put(koje, q, q.variants[0], 0, 0.004, 0, { y: yA + ps.h / 2 + 0.14 + qs.h / 2 - 0.012, noCollide: true, standL: new V3(0, 0, 1.2) });
        t += ps.w + 0.25 + R() * 0.35;
        stats.salon = (stats.salon || 0) + 1;
      }
    }
  }
  // Glasböden einer Vitrine finden (Strahl von oben nach unten durch das Modell) und mit Topfpflanzen/Pflanzenlampen bestücken
  function fillVitrines(r) {
    const theme = THEMES[2];
    for (const { rr, koje, s } of vitrines) {
      const o = rr.o; o.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(o), c = Math.cos(koje.ry), sn = Math.sin(koje.ry), lz = rr.lz;
      const ys = [];
      for (const lx of [-s.w * 0.25, s.w * 0.25]) {
        const wx = koje.x + lx * c + lz * sn, wz = koje.z - lx * sn + lz * c;
        const rc = new THREE.Raycaster(new V3(wx, bb.max.y - 0.1, wz), new V3(0, -1, 0), 0, bb.max.y - bb.min.y);
        for (const h of rc.intersectObject(o, true)) {
          if (!h.face) continue;
          const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
          if (n.y > 0.7 && h.point.y > bb.min.y + 0.12 && !ys.some((y) => Math.abs(y - h.point.y) < 0.1)) ys.push(h.point.y);
        }
      }
      ys.sort((a, b) => a - b);
      ys.forEach((y, i) => {
        const gap = (ys[i + 1] ?? bb.max.y - 0.06) - y - 0.05;
        let x = -s.w / 2 + 0.1;
        for (let n = 0; n < 8; n++) {
          const reg = plantTops.find((p) => !p._onTable && sizeOf(p).h <= gap && sizeOf(p).d <= s.d - 0.06 && sizeOf(p).w <= s.w - 0.2);
          const p = reg || [...plantTops].sort(() => R() - 0.5).find((q) => sizeOf(q).h <= gap && sizeOf(q).d <= s.d - 0.06 && sizeOf(q).w <= s.w / 2 - 0.1);
          if (!p) break;
          const w = sizeOf(p).w + 0.06;
          if (x + w > s.w / 2 - 0.08) break;
          p._onTable = true;
          put(koje, p, reg ? p.variants[0] : themedVariant(p, theme), x + w / 2, lz, 0, { y: y - Y - 0.012 + 0.003, detail: 'in der Glasvitrine', standL: new V3(x + w / 2, 0, lz + s.d / 2 + 0.9), noCollide: true });
          x += w + 0.04;
        }
      });
    }
    // was nirgends Platz fand: als Topfgruppe auf den Boden an die Enden des Pflanzentischs
    let k = 0;
    for (const p of plantTops) {
      if (p._onTable) continue;
      const t = r.plantTable;
      if (!t) { stats.missing++; stats.missingIds = (stats.missingIds || []).concat(p.id); continue; }
      const side = k % 2 ? 1 : -1, lx = side * (t.TL / 2 + 0.35 + Math.floor(k / 2) * 0.5);
      p._onTable = true; k++;
      put(t.koje, p, p.variants[0], lx, 0, 0, { detail: 'neben dem Pflanzentisch', standL: new V3(lx, 0, 1.3), noCollide: true });
    }
  }
  // Pflanzenwelt einrichten
  function furnishPlants(r, L, runs) {
    const D = r.zHi - r.zLo, zAt = (v) => r.zFar + r.sgn * v;
    const c = { u0: r.xl + 1.8, u1: r.xr - 1.8, v0: 2.0, v1: D - 2.2, zAt }, theme = THEMES[2];
    const cx = (c.u0 + c.u1) / 2, czv = (c.v0 + c.v1) / 2, cz = c.zAt(czv);
    // Pflanzentisch: lange Holzplatte auf Böcken, darunter Töpfe – längs zur größeren Richtung des freien Raums
    const along = c.v1 - c.v0 > c.u1 - c.u0;
    const TL = Math.min(6.0, (along ? c.v1 - c.v0 : c.u1 - c.u0) - 0.4), TD = 1.0, TH = 0.8;
    const koje = { x: cx, z: cz, ry: along ? Math.PI / 2 : (r.sgn > 0 ? 0 : Math.PI), room: r.title, detail: 'auf dem Pflanzentisch' };
    r.plantTable = { koje, TL };
    const lbox = (ax, ay, az, bx, by, bz, hex) => { const q = worldRect(koje, ax, az, bx, bz); vbox(q[0], Y + ay, q[1], q[2], Y + by, q[3], hex); return q; };
    if (TL > 1.5) {
      const q = lbox(-TL / 2, TH - 0.05, -TD / 2, TL / 2, TH, TD / 2, 0xa77b4f);
      for (const sx of [-1, 1]) lbox(sx * (TL / 2 - 0.2) - 0.04, 0, -TD / 2 + 0.05, sx * (TL / 2 - 0.2) + 0.04, TH - 0.05, TD / 2 - 0.05, 0x6e4a30);
      lbox(-TL / 2 + 0.2, 0.25, -TD / 2 + 0.1, TL / 2 - 0.2, 0.28, TD / 2 - 0.1, 0x6e4a30);
      collide(q[0], q[2], q[1], q[3], Y + TH);
      for (let i = 0; i < Math.floor(TL / 0.7); i++) { const lx = -TL / 2 + 0.45 + i * 0.7, p = worldRect(koje, lx, 0, lx, 0); plant(p[0], p[1], 0.55); }
      // offizielle Topfpflanzen + Pflanzenlampen, dann Wiederholungen
      for (const lane of [-0.22, 0.22]) {
        let x = -TL / 2 + 0.2;
        for (let n = 0; n < 30; n++) {
          const room = TL / 2 - 0.1 - x;
          const reg = plantTops.find((q) => !q._onTable && Math.min(0.9, sizeOf(q).w) + 0.1 <= room && sizeOf(q).d < 0.5);
          const cand = plantTops.filter((q) => Math.min(0.9, sizeOf(q).w) + 0.1 <= room && sizeOf(q).d < 0.5);
          const p = reg || cand[Math.floor(R() * cand.length)];
          if (!p) break;
          const w = Math.min(0.9, sizeOf(p).w) + 0.1;
          p._onTable = true;
          put(koje, p, reg ? p.variants[0] : themedVariant(p, theme), x + w / 2, lane, Math.PI * (n % 3) / 3, { y: TH, detail: 'auf dem Pflanzentisch', standL: new V3(x + w / 2, 0, lane > 0 ? TD / 2 + 0.9 : -TD / 2 - 0.9), noCollide: true });
          if (reg) sign(koje, x + w / 2, lane > 0 ? TD / 2 + 0.35 : -TD / 2 - 0.35, p.name, p.variants.length > 1 ? `${p.variants.length} Ausführungen` : p.sub, 'Linksklick: ansehen');
          x += w;
        }
      }
    }
    // Hängepflanzen/Pflanzenlampen von der Decke über dem Tisch, an Wänden: Wandpflanzen
    // Wiederholungen der Hängepflanzen in einem lockeren Raster über dem Raum
    const ceilP = plantHangs.filter((p) => p.place === 'ceiling');
    if (ceilP.length) {
      let k = 0;
      for (let u = r.xl + 1.2; u < r.xr - 0.8; u += 1.7) for (let v = 1.2; v < (r.zHi - r.zLo) - 1.0; v += 2.1) {
        const p = ceilP[k++ % ceilP.length], z = c.zAt(v) + (R() - 0.5) * 0.6, x = u + (R() - 0.5) * 0.5, top = Y + WH - 0.3 - R() * 0.5;
        const o = createObject(p, p.variants[0]); o.position.set(x, top, z); o.rotation.y = R() * 6; work.add(o);
        vbox(x - 0.005, top, z - 0.005, x + 0.005, Y + WH, z + 0.005, 0x333333);
      }
    }
    let hx = c.u0 + 0.6;
    for (const p of plantHangs) {
      const s = sizeOf(p);
      if (p.place === 'ceiling') {
        const kj = { x: hx, z: c.zAt(czv + (TL > 1.5 ? 1.4 : 0)), ry: 0, room: r.title, detail: 'hängt von der Decke' };
        const top = Y + 3.3;
        put(kj, p, p.variants[0], 0, 0, 0, { y: top - Y - 0.012, noCollide: true, standL: new V3(0, 0, 0.9) });
        vbox(hx - 0.005, top, kj.z - 0.005, hx + 0.005, Y + WH, kj.z + 0.005, 0x333333);
        hx += Math.max(0.6, s.w + 0.5);
      } else {
        const run = runs.find((q) => q.len - q.t >= s.w + 0.3);
        if (!run) { stats.missing++; continue; }
        const dir = run.b.clone().sub(run.a).normalize(), cc = run.a.clone().addScaledVector(dir, run.t + (s.w + 0.3) / 2);
        put({ x: cc.x, z: cc.z, ry: Math.atan2(run.n.x, run.n.z), room: r.title, detail: 'an der Wand' }, p, p.variants[0], 0, 0.005, 0, { y: 1.7, noCollide: true, standL: new V3(0, 0, 1.3) });
        run.t += s.w + 0.3;
      }
    }
  }

  // ---- Flur: Läufer, Bänke, Pflanzen, und Podeste für alles, was in keinen Raum passte
  {
    const fz0 = cz0 + 0.1, fz1 = cz1 - 0.1, fx0 = x0 + 0.3, fx1 = sx0 - 0.3;
    // Läufer (Deko) in der Flurmitte
    const runner = new THREE.Mesh(new THREE.PlaneGeometry(fx1 - fx0 - 2, 1.6), new THREE.MeshStandardMaterial({ color: 0x7a2335, roughness: 0.95 }));
    runner.rotation.x = -Math.PI / 2; runner.position.set((fx0 + fx1) / 2, Y + 0.008, (fz0 + fz1) / 2); runner.receiveShadow = true; group.add(runner);
    const border = new THREE.Mesh(new THREE.PlaneGeometry(fx1 - fx0 - 1.8, 1.8), new THREE.MeshStandardMaterial({ color: 0xc9a24e, roughness: 0.9 }));
    border.rotation.x = -Math.PI / 2; border.position.set((fx0 + fx1) / 2, Y + 0.007, (fz0 + fz1) / 2); group.add(border);
    // Podeste an den Flurwänden zwischen den Durchgängen
    const doors = rooms.flatMap((r) => [{ z: r.door, a: r.doorX[0] - 0.5, b: r.doorX[1] + 0.5 }]);
    const spots = [];
    for (const [zw, face] of [[cz0 + 0.1, 1], [cz1 - 0.1, -1]]) {
      const blocks = doors.filter((d) => Math.abs(d.z - zw) < 0.5 || Math.abs(d.z - (zw - face * 0.1)) < 0.5).map((d) => [d.a, d.b]).sort((a, b) => a[0] - b[0]);
      let xa = fx0 + 0.3;
      for (const [a, b] of [...blocks, [fx1, fx1]]) { if (a - xa > 1.6) spots.push({ x0: xa, x1: a - 0.2, z: zw, face }); xa = Math.max(xa, b); }
    }
    const left = Object.values(byRoom).flatMap((r) => Object.values(r).flat()).filter((e) => !e.done).sort((a, b) => Math.hypot(sizeOf(b.p).w, sizeOf(b.p).d) - Math.hypot(sizeOf(a.p).w, sizeOf(a.p).d));
    // flache Podeste an der Flurwand (Rücken zur Wand; sehr tiefe Stücke quer)
    for (const e of left) {
      const p = e.p, sz = sizeOf(p), turn = sz.d > 1.7 && sz.w < sz.d;
      const along = (turn ? sz.d : sz.w) + 0.4, depth = (turn ? sz.w : sz.d) + 0.4;
      const sp = depth <= 2.5 && spots.find((q) => q.x1 - q.x0 >= along);
      if (!sp) { stats.missing++; stats.missingIds = (stats.missingIds || []).concat(p.id); continue; }
      const cx = sp.x0 + along / 2, cz = sp.z + sp.face * (depth / 2 + 0.05);
      sp.x0 += along + 0.4;
      e.done = true;
      stats.podeste = (stats.podeste || []).concat(p.id);
      vbox(cx - along / 2, Y, cz - depth / 2, cx + along / 2, Y + 0.1, cz + depth / 2, 0x8a6a4c);
      colliders.push({ minX: cx - along / 2, maxX: cx + along / 2, minY: Y, maxY: Y + 0.1, minZ: cz - depth / 2, maxZ: cz + depth / 2 });
      const pk = { x: cx, z: cz, ry: sp.face > 0 ? 0 : Math.PI, room: 'Flur', detail: `Podest ${p.name}` };
      put(pk, p, p.variants[0], 0, 0, turn ? Math.PI / 2 : 0, { y: 0.1, stand: new V3(cx, Y, cz + sp.face * (depth / 2 + 0.8)) });
      sign(pk, 0, depth / 2 + 0.2, p.name, p.variants.length > 1 ? `${p.variants.length} Farben` : p.sub, p.variants.length > 1 ? 'Linksklick: Farbe wählen' : 'Linksklick: ansehen');
    }
    // was an Wandmöbeln noch fehlt: an die Flurwände
    for (const p of wallFurniture.filter((q) => !q._shown)) {
      const sp = spots.find((q) => q.x1 - q.x0 >= sizeOf(p).w + 0.4);
      if (!sp) { stats.missing++; continue; }
      const s = sizeOf(p), cx = sp.x0 + s.w / 2 + 0.2; sp.x0 += s.w + 0.6;
      put({ x: cx, z: sp.z, ry: sp.face > 0 ? 0 : Math.PI, room: 'Flur', detail: 'an der Flurwand' }, p, p.variants[0], 0, 0.005, 0, { y: 1.5, noCollide: true, standL: new V3(0, 0, 1.3) });
    }
    // Pflanzen in die übrigen Lücken
    for (const sp of spots) for (let x = sp.x0 + 0.4; x < sp.x1 - 0.3; x += 1.6 + R()) plant(x, sp.z + sp.face * 0.35, 0.9 + R() * 0.5);
  }
  for (const p of wallFurniture) delete p._shown;
  for (const p of plantTops) delete p._onTable;

  // ---- zusammenfassen
  const draws = bakeInto(work, group);
  if (walls.length) {
    const ws = new THREE.Mesh(mergeGeometries(walls.map(({ g, hex }) => { const gg = g.toNonIndexed(); const col = new THREE.Color(hex), n = gg.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } gg.setAttribute('color', new THREE.BufferAttribute(a, 3)); return gg; })), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
    ws.receiveShadow = true; group.add(ws);
  }
  if (leaves.length) group.add(new THREE.Mesh(mergeGeometries(leaves.map((g) => g.toNonIndexed())), new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: 0.8 })));
  if (signGeos.length) {
    const sm = new THREE.Mesh(mergeGeometries(signGeos), new THREE.MeshStandardMaterial({ map: signs.tex, roughness: 0.5 }));
    const sb = new THREE.Mesh(mergeGeometries(signBodies), new THREE.MeshStandardMaterial({ color: 0x3a3f44, roughness: 0.4, metalness: 0.4 }));
    group.add(sm, sb);
  }
  stats.draws = draws + 4;
  stats.layout = rooms.map((r) => `${r.key}:${r.x0.toFixed(1)}-${r.x1.toFixed(1)}`).join(' ');
  return stats;
}
