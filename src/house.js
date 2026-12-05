// Das Haus Nr. 24: zwei Etagen im Altbarock-Stil (rosa Putz, cremefarbener Stuck, Ecklisenen, Gesimse,
// Fensterfaschen mit Verdachungen), geschwungene Holztreppe, Erker über dem Portal, Mansarddach mit Gauben,
// kleiner Wintergarten mit feinen goldenen Sprossen und Laterne im Glasdach. Innenräume/Flächen: interior.js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';
import { buildInterior, FLOORS, WG, ERKER } from './interior.js';

const V3 = THREE.Vector3;
const SILL_OUT = 0.18;
const ARCH_TOP = 0.04;   // Mauerstreifen über dem Bogenscheitel   // so weit ragen die Fensterbänke innen in den Raum
export const HOUSE = { HX: 7, HZ0: -12, HZ1: 0, WT: 0.3, TOP: 6.35 };

// Treppe im Wohnzimmer: gerader Lauf an der linken Außenwand Richtung Straße, dann 90° nach rechts
// geschwungen bis ins Obergeschoss. Gerechnet wird in einem lokalen Rahmen (Lauf Richtung -z);
// in der Welt ist z gespiegelt (Welt-z = -z), der Lauf beginnt also hinten und endet an der Wand zur Küche.
const ST = { xo: -6.7, xi: -5.62, zb: 5.86, Rc: 1.2, n: 17, g: 0.26, gap: 0.15 };
ST.W = ST.xi - ST.xo; ST.Ri = ST.Rc - ST.W / 2;
ST.Cx = (ST.xo + ST.xi) / 2 + ST.Rc;                 // Mittelpunkt des Bogens
ST.rise = (FLOORS[1].y - FLOORS[0].y) / ST.n;
ST.L = (ST.n - 1) * ST.g;                             // Lauflänge (Auftritt g auf der Lauflinie)
ST.S = ST.L - ST.Rc * Math.PI / 2;                    // Länge des geraden Laufs
ST.Cz = ST.zb + ST.gap + ST.Rc + ST.W / 2;
ST.z0 = ST.Cz + ST.S;                                 // Antritt (lokal)
// Treppenloch im Obergeschoss (Welt-Koordinaten). Hinten bleibt die Decke über den ersten drei Stufen
// (80 cm Lauf) geschlossen, solange man dort noch Kopffreiheit hat; dort steht oben die Wand zur Schlafzimmer-Nische.
export const HOLE = { x0: ST.xo, x1: ST.Cx, z0: Math.round((0.8 - ST.z0) * 100) / 100, z1: -ST.zb };

export function buildHouse({ scene, group, box, part, smoothParts, colliders, M, tex, worldUV }) {
  const { HX, HZ0, HZ1, WT, TOP } = HOUSE;
  const [EG, OG] = FLOORS;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });
  Object.assign(M, {
    gilt: std({ color: 0xd2b26a, metalness: 0.85, roughness: 0.3 }),
    wgFrame: std({ color: 0xd9c08e, metalness: 0.3, roughness: 0.4 }),
    oak: std({ map: tex.wood, color: 0xe2bf94, roughness: 0.55 }),
    walnut: std({ map: tex.wood, color: 0x6b4630, roughness: 0.45 }),
    paint: std({ color: 0xf6f3ec, roughness: 0.6 }),
    sill: std({ color: 0xf1ede6, roughness: 0.3 }),
    copper: std({ color: 0x6ea48e, roughness: 0.55, metalness: 0.35 }),
    doorGreen: std({ color: 0x23453a, roughness: 0.45 }),
  });
  const STUCCO = 0xf4ebd9, WHITE = 0xf8f6f0, GREY = 0x8d8781, ZINC = 0x9aa3a6;
  const glassParts = [], sillParts = [];
  const openings = [];

  // cremefarbene Stuck-/Rahmenteile: alle in einem Mesh (wenige Zeichenaufrufe)
  function deco(x0, y0, z0, x1, y1, z1, color = STUCCO) {
    const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    smoothParts.push(part(g, color, new V3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)));
  }
  // Box entlang einer Wandachse: p = entlang, c = quer
  const along = (axis, p0, p1, y0, y1, c0, c1) => (axis === 'x' ? [p0, y0, c0, p1, y1, c1] : [c0, y0, p0, c1, y1, p1]);
  const decoA = (axis, p0, p1, y0, y1, c0, c1, color) => deco(...along(axis, Math.min(p0, p1), Math.max(p0, p1), y0, y1, Math.min(c0, c1), Math.max(c0, c1)), color);
  const glassA = (axis, p0, p1, y0, y1, c0, c1) => {
    const [x0, ya, z0, x1, yb, z1] = along(axis, p0, p1, y0, y1, c0, c1);
    const g = new THREE.BoxGeometry(x1 - x0, yb - ya, z1 - z0);
    g.translate((x0 + x1) / 2, (ya + yb) / 2, (z0 + z1) / 2);
    glassParts.push(g.toNonIndexed());
  };

  // ------------------------------------------------------------ Wände mit Öffnungen
  // inside: Index der Innenseite (+x, -x, +y, -y, +z, -z) oder 'both' (Innenwand)
  const wallMats = (inside, hiHole, loHole, axis) => {
    if (inside === 'both') return M.plaster;
    const a = [M.pink, M.pink, M.plaster, M.plaster, M.pink, M.pink];
    a[inside] = M.plaster;
    const [iHi, iLo] = axis === 'x' ? [0, 1] : [4, 5];
    if (hiHole) a[iHi] = M.plaster;
    if (loHole) a[iLo] = M.plaster;
    return a;
  };
  // Wandflächen werden nach Material gesammelt und am Ende zu wenigen Meshes zusammengefasst
  const wallBuckets = new Map();
  function wallFaces([x0, y0, z0, x1, y1, z1], mats) {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    worldUV(g);
    const idx = g.index.array, P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array;
    for (let f = 0; f < 6; f++) {
      const m = Array.isArray(mats) ? mats[f] : mats;
      if (!wallBuckets.has(m)) wallBuckets.set(m, { p: [], n: [], u: [] });
      const bk = wallBuckets.get(m);
      for (let k = f * 6; k < f * 6 + 6; k++) { const v = idx[k]; bk.p.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); bk.n.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); bk.u.push(U[v * 2], U[v * 2 + 1]); }
    }
  }
  // beliebige Geometrie (mit Normalen) in einen Wand-Eimer legen
  function wallGeo(geo, m) {
    const g = worldUV(geo.index ? geo.toNonIndexed() : geo);
    if (!wallBuckets.has(m)) wallBuckets.set(m, { p: [], n: [], u: [] });
    const bk = wallBuckets.get(m);
    bk.p.push(...g.attributes.position.array); bk.n.push(...g.attributes.normal.array); bk.u.push(...g.attributes.uv.array);
  }
  function flushWalls() {
    for (const [m, bk] of wallBuckets) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(bk.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(bk.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(bk.u, 2));
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  function wall(axis, a0, a1, c0, c1, ops, inside, yb = 0, yt = TOP) {
    const cuts = [...new Set([a0, a1, ...ops.flatMap((o) => [o.a0, o.a1])])].filter((v) => v >= a0 - 1e-6 && v <= a1 + 1e-6).sort((m, n) => m - n);
    const holesIn = (u, v) => ops.filter((o) => o.a0 <= u + 1e-6 && o.a1 >= v - 1e-6);
    for (let k = 0; k < cuts.length - 1; k++) {
      const p = cuts[k], q = cuts[k + 1];
      if (q - p < 0.001) continue;
      const here = holesIn(p, q).sort((m, n) => m.y0 - n.y0);
      const hi = k + 2 < cuts.length && holesIn(cuts[k + 1], cuts[k + 2]).length > 0;
      const lo = k > 0 && holesIn(cuts[k - 1], cuts[k]).length > 0;
      let y = yb;
      const piece = (ya, yc) => {
        if (yc - ya < 0.001) return;
        const b = along(axis, p, q, ya, yc, c0, c1);
        colliders.push(toBox(b));
        wallFaces(b, wallMats(inside, hi, lo, axis));
      };
      for (const o of here) { piece(y, Math.max(y, o.y0)); y = Math.max(y, o.y1); }
      piece(y, yt);
    }
    for (const o of ops) {
      const rec = {
        axis, c: (c0 + c1) / 2, a0: o.a0, a1: o.a1, y0: o.y0, y1: o.y1, window: !!o.window, door: !!o.door,
        interior: !!o.interior, depth: c1 - c0, floor: o.y0 > 2.4 ? 1 : 0,
      };
      // offener Bogen: interior bleibt false, damit dort keine gekaufte Tür eingebaut werden kann
      if (o.arch) rec.arch = { spring: o.arch, rise: o.y1 - ARCH_TOP - o.arch };
      rec.id = `${axis}${rec.c.toFixed(2)}:${o.a0.toFixed(2)}:${rec.floor}`;
      openings.push(rec);
      if (o.window) windowIn(axis, o, c0, c1, inside !== 'both');
      if (o.interior) rec.frame = doorFrame(axis, o, c0, c1, rec);
      if (o.arch) archway(axis, o, c0, c1, rec.arch);
      if (o.window || o.solid) colliders.push(toBox(along(axis, o.a0, o.a1, o.y0, o.y1, c0, c1)));
    }
  }
  const toBox = ([x0, y0, z0, x1, y1, z1]) => ({ minX: x0, minY: y0, minZ: z0, maxX: x1, maxY: y1, maxZ: z1 });

  // Fenster: breite weiße Rahmen, Flügel mit Sprossen, Oberlicht; innen eine Fensterbank zum Dekorieren,
  // außen Stuckfaschen, Verdachung (EG) bzw. Schlussstein (OG) und Brüstungsfeld
  function windowIn(axis, o, c0, c1, exterior) {
    const out = o.outward, t = c1 - c0, cm = (c0 + c1) / 2;
    const fz = cm + out * (t / 2 - 0.09);
    const f0 = fz - 0.05, f1 = fz + 0.05, fw = 0.11;
    const W = o.a1 - o.a0, H = o.y1 - o.y0;
    const F = (p0, p1, y0, y1, d0 = f0, d1 = f1) => decoA(axis, p0, p1, y0, y1, d0, d1, WHITE);
    F(o.a0, o.a1, o.y0, o.y0 + fw); F(o.a0, o.a1, o.y1 - fw, o.y1);
    F(o.a0, o.a0 + fw, o.y0, o.y1); F(o.a1 - fw, o.a1, o.y0, o.y1);
    const transom = H > 1.4 ? o.y1 - Math.min(0.55, H * 0.27) : null;
    if (transom) F(o.a0, o.a1, transom - 0.05, transom + 0.05);
    const n = W > 1.5 ? 3 : W > 0.7 ? 2 : 1;
    const lowTop = transom ?? o.y1;
    for (let i = 1; i < n; i++) { const p = o.a0 + (W * i) / n; F(p - 0.05, p + 0.05, o.y0, o.y1); }
    // Flügelrahmen (etwas schmaler, innen vorstehend) und Sprossen
    for (let i = 0; i < n; i++) {
      const p0 = o.a0 + (W * i) / n + (i ? 0.05 : fw), p1 = o.a0 + (W * (i + 1)) / n - (i < n - 1 ? 0.05 : fw);
      const s0 = fz - out * 0.05, s1 = fz - out * 0.075;
      F(p0, p1, o.y0 + fw, o.y0 + fw + 0.05, s0, s1); F(p0, p1, lowTop - 0.1, lowTop - 0.05, s0, s1);
      F(p0, p0 + 0.05, o.y0 + fw, lowTop - 0.05, s0, s1); F(p1 - 0.05, p1, o.y0 + fw, lowTop - 0.05, s0, s1);
      if (lowTop - o.y0 > 1.0) { const ym = (o.y0 + lowTop) / 2; F(p0, p1, ym - 0.018, ym + 0.018, fz - 0.02, fz + 0.02); }
    }
    glassA(axis, o.a0 + 0.02, o.a1 - 0.02, o.y0 + 0.02, o.y1 - 0.02, fz - 0.006, fz + 0.006);
    const outer = out > 0 ? c1 : c0, inner = out > 0 ? c0 : c1;
    // Fensterbank außen (Sandstein)
    decoA(axis, o.a0 - 0.07, o.a1 + 0.07, o.y0 - 0.07, o.y0, fz, outer + out * 0.07, 0xe0d8c8);
    // Fensterbank innen (Marmor, breit und tief, ragt in den Raum – zum Dekorieren)
    if (!o.erker) {
      const lip = inner - out * SILL_OUT;
      const [x0, y0, z0, x1, y1, z1] = along(axis, o.a0 - 0.12, o.a1 + 0.12, o.y0 - 0.04, o.y0 + 0.015, Math.min(fz, lip), Math.max(fz, lip));
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
      g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      sillParts.push(worldUV(g.toNonIndexed()));
    }
    if (!exterior || o.erker) return;
    // Faschen (Stuckrahmen) um das Fenster
    const b = 0.16, pr = outer + out * 0.03;
    decoA(axis, o.a0 - b, o.a0, o.y0 - 0.07, o.y1 + b, outer, pr);
    decoA(axis, o.a1, o.a1 + b, o.y0 - 0.07, o.y1 + b, outer, pr);
    decoA(axis, o.a0 - b, o.a1 + b, o.y1, o.y1 + b, outer, pr);
    // „Ohren“ oben an den Ecken
    decoA(axis, o.a0 - b - 0.06, o.a0, o.y1 + b - 0.16, o.y1 + b, outer, pr);
    decoA(axis, o.a1, o.a1 + b + 0.06, o.y1 + b - 0.16, o.y1 + b, outer, pr);
    if (o.y0 < 2.4) {
      // Erdgeschoss: Verdachung (kleines Gesims über dem Fenster)
      decoA(axis, o.a0 - b - 0.12, o.a1 + b + 0.12, o.y1 + b, o.y1 + b + 0.06, outer, outer + out * 0.1);
      decoA(axis, o.a0 - b - 0.16, o.a1 + b + 0.16, o.y1 + b + 0.06, o.y1 + b + 0.12, outer, outer + out * 0.14);
      // Brüstungsfeld mit Rahmen
      const py0 = 0.55, py1 = o.y0 - 0.12;
      if (py1 - py0 > 0.12) {
        decoA(axis, o.a0, o.a1, py0, py0 + 0.04, outer, outer + out * 0.02);
        decoA(axis, o.a0, o.a1, py1 - 0.04, py1, outer, outer + out * 0.02);
        decoA(axis, o.a0, o.a0 + 0.04, py0, py1, outer, outer + out * 0.02);
        decoA(axis, o.a1 - 0.04, o.a1, py0, py1, outer, outer + out * 0.02);
      }
    } else {
      // Obergeschoss: Schlussstein und Blütengirlande-Andeutung unter der Bank
      const m = (o.a0 + o.a1) / 2;
      decoA(axis, m - 0.1, m + 0.1, o.y1 - 0.06, o.y1 + b + 0.1, outer, outer + out * 0.06);
      decoA(axis, m - 0.14, m + 0.14, o.y1 + b + 0.06, o.y1 + b + 0.12, outer, outer + out * 0.075);
      decoA(axis, o.a0 + 0.05, o.a1 - 0.05, o.y0 - 0.2, o.y0 - 0.07, outer, outer + out * 0.03);
      for (const f of [0.18, 0.5, 0.82]) {
        const pp = o.a0 + W * f;
        decoA(axis, pp - 0.05, pp + 0.05, o.y0 - 0.32, o.y0 - 0.2, outer, outer + out * 0.04);
      }
    }
  }

  // Offener Durchgang mit Korbbogen: gemauerte Bogenzwickel, Stuck-Archivolte mit Schlussstein,
  // Pilaster mit Basis und Kämpfergesims auf beiden Wandseiten
  function archway(axis, o, c0, c1, { spring: ys, rise: ry }) {
    const am = (o.a0 + o.a1) / 2, rx = (o.a1 - o.a0) / 2, N = 32;
    // halbe Ellipse von links nach rechts
    const ell = (ex, ey) => Array.from({ length: N + 1 }, (_, i) => { const t = Math.PI * (1 - i / N); return [am + ex * Math.cos(t), ys + ey * Math.sin(t)]; });
    // Umriss im (entlang, y)-System → Prisma quer zur Wand von d0 bis d1
    const prism = (pts, d0, d1) => {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v))), { depth: d1 - d0, bevelEnabled: false, curveSegments: 1 });
      if (axis === 'x') g.translate(0, 0, d0);
      else { g.rotateY(-Math.PI / 2); g.translate(d1, 0, 0); }
      return g;   // ExtrudeGeometry ist schon nicht indiziert
    };
    // Bogenzwickel (Mauerwerk, gleiches Material wie die Wand)
    wallGeo(prism([[o.a0, o.y1], ...ell(rx, ry), [o.a1, o.y1]], c0, c1), M.plaster);
    const st = (g) => smoothParts.push(part(g, STUCCO, new V3()));
    const top = ys + ry;
    for (const s of [-1, 1]) {
      const f = s > 0 ? c1 : c0, P = (d) => (s > 0 ? [f, f + d] : [f - d, f]);
      const bx = (p0, p1, y0, y1, d) => decoA(axis, p0, p1, y0, y1, ...P(d));
      // Archivolte: breites Band und feiner Rundstab außen
      st(prism([...ell(rx, ry), ...ell(rx + 0.12, ry + 0.12).reverse()], ...P(0.03)));
      st(prism([...ell(rx + 0.11, ry + 0.11), ...ell(rx + 0.16, ry + 0.16).reverse()], ...P(0.05)));
      // Schlussstein mit Deckplatte
      st(prism([[am - 0.075, top - 0.03], [am + 0.075, top - 0.03], [am + 0.12, top + 0.2], [am - 0.12, top + 0.2]], ...P(0.065)));
      bx(am - 0.15, am + 0.15, top + 0.2, top + 0.25, 0.08);
      // Pilaster links und rechts
      for (const [p0, p1] of [[o.a0 - 0.22, o.a0], [o.a1, o.a1 + 0.22]]) {
        const out = p0 < o.a0 ? -1 : 1, e = (w) => (out < 0 ? [p0 - w, p1] : [p0, p1 + w]);
        bx(...e(0.05), EG.y, EG.y + 0.1, 0.055);                 // Basis
        bx(...e(0.025), EG.y + 0.1, EG.y + 0.2, 0.045);
        bx(p0, p1, EG.y + 0.2, ys - 0.15, 0.025);                // Schaft
        bx(p0 + 0.05, p1 - 0.05, EG.y + 0.42, ys - 0.36, 0.038); // Spiegel
        bx(...e(0.025), ys - 0.15, ys - 0.08, 0.045);            // Kämpfergesims
        bx(...e(0.06), ys - 0.08, ys, 0.07);
      }
    }
    // Kämpfer auch in der Leibung
    decoA(axis, o.a0, o.a0 + 0.035, ys - 0.08, ys, c0 - 0.07, c1 + 0.07);
    decoA(axis, o.a1 - 0.035, o.a1, ys - 0.08, ys, c0 - 0.07, c1 + 0.07);
  }

  // Zarge + Bekleidung (weiß) einer Innentür; wird ausgeblendet, sobald dort eine gekaufte Tür eingebaut ist
  const frameMat = std({ color: WHITE, roughness: 0.5 });
  function doorFrame(axis, o, c0, c1) {
    const parts = [];
    const add = (p0, p1, y0, y1, d0, d1) => {
      const [x0, ya, z0, x1, yb, z1] = along(axis, p0, p1, y0, y1, d0, d1);
      const g = new THREE.BoxGeometry(x1 - x0, yb - ya, z1 - z0);
      g.translate((x0 + x1) / 2, (ya + yb) / 2, (z0 + z1) / 2);
      parts.push(g);
    };
    const cw = 0.075, y0 = o.y0, y1 = o.y1;
    // Zarge in der Leibung
    add(o.a0, o.a0 + 0.02, y0, y1, c0 - 0.004, c1 + 0.004); add(o.a1 - 0.02, o.a1, y0, y1, c0 - 0.004, c1 + 0.004);
    add(o.a0, o.a1, y1 - 0.02, y1, c0 - 0.004, c1 + 0.004);
    // Bekleidung auf beiden Wandseiten
    for (const [d0, d1] of [[c0 - 0.018, c0], [c1, c1 + 0.018]]) {
      add(o.a0 - cw, o.a0, y0, y1 + cw, d0, d1); add(o.a1, o.a1 + cw, y0, y1 + cw, d0, d1);
      add(o.a0 - cw, o.a1 + cw, y1, y1 + cw, d0, d1);
    }
    const m = new THREE.Mesh(mergeGeometries(parts), frameMat);
    m.castShadow = m.receiveShadow = true;
    m.userData.doorFrame = true;
    group.add(m);
    return m;
  }

  // ------------------------------------------------------------ Öffnungen
  const E = (a0, a1, outward, small) => ({ a0, a1, y0: small ? 1.55 : 0.85, y1: 2.7, window: true, outward });
  const O = (a0, a1, outward, small) => ({ a0, a1, y0: small ? 4.65 : 4.05, y1: 5.85, window: true, outward });
  // offener Bogen: Kämpfer (Bogenansatz) auf Höhe arch, Scheitel ARCH_TOP unter der Oberkante y1
  const A = (a0, a1, spring = 2.0, apex = 2.6) => ({ a0, a1, y0: EG.y, y1: apex + ARCH_TOP, arch: spring });
  const D = (a0, a1, fl = 0, w = 2.1) => ({ a0, a1, y0: FLOORS[fl].y, y1: FLOORS[fl].y + w, door: true, interior: true });

  // Außenwände (beide Etagen in einem Stück)
  wall('x', -HX, HX, HZ1 - WT, HZ1, [
    E(-6.0, -4.8, 1), E(-3.3, -2.2, 1), { a0: -0.65, a1: 0.65, y0: 0, y1: 2.75, door: true }, E(2.2, 3.3, 1), E(4.8, 6.0, 1),
    O(-6.0, -4.8, 1), O(-3.3, -2.2, 1), { a0: -ERKER.EX, a1: ERKER.EX, y0: OG.y, y1: OG.ceil }, O(2.2, 3.3, 1), O(4.8, 6.0, 1),
  ], 5);
  // hinten: Wohnzimmer (Fenster hinter dem Treppenantritt, Wintergarten), Esszimmer mit einem großen dreiflügeligen Fenster
  wall('x', -HX, HX, HZ0, HZ0 + WT, [
    { a0: WG.cx - 1.6, a1: WG.cx + 1.6, y0: 0, y1: 2.3, door: true }, E(-6.0, -4.8, -1), E(0.1, 0.9, -1), { ...E(2.9, 6.0, -1), y0: 0.6 },
    O(-6.0, -4.8, -1), O(-3.3, -2.2, -1), O(-0.4, 0.6, -1), O(1.6, 2.5, -1), O(4.8, 6.0, -1),
  ], 4);
  // links: oben ein Fenster ins Treppenhaus; rechts: das Pflanzenzimmer bekommt zwei Seitenfenster
  wall('z', HZ0 + WT, HZ1 - WT, -HX, -HX + WT, [E(-4.0, -2.8, -1), O(-4.0, -2.8, -1), O(-8.5, -7.2, -1)], 0);
  wall('z', HZ0 + WT, HZ1 - WT, HX - WT, HX, [E(-4.0, -2.8, 1), O(-4.6, -3.5, 1), O(-2.3, -1.2, 1), O(-7.6, -6.6, 1, true), O(-10.9, -10.0, 1)], 1);

  // Innenwände Erdgeschoss (12 cm). Erreichbar ist alles über die Diele; Küche und Arbeitszimmer haben
  // keine Türen mehr zum Wohn- bzw. Esszimmer, dorthin führt ein offener Bogen (siehe unten).
  const egW = (axis, a0, a1, c, ops) => wall(axis, a0, a1, c - 0.06, c + 0.06, ops, 'both', 0, EG.ceil);
  egW('z', -5.8, -0.3, -2, [D(-1.4, -0.5)]);                                  // Küche | Diele
  egW('z', -6.6, -0.3, 1.2, [D(-2.4, -1.5), D(-5.4, -4.5)]);                  // Diele | Gästebad, Arbeitszimmer
  egW('x', -6.7, 1.26, -5.8, [D(-0.05, 1.0)]);                                // Küche, Diele | Wohnzimmer (Treppe lehnt links daran)
  egW('x', 1.14, 6.7, -6.6, []);                                              // Arbeitszimmer | Wohnzimmer, Esszimmer
  egW('x', 1.26, 3.66, -3.2, []);                                             // Gästebad | Nische
  egW('z', -3.2, -0.3, 3.6, []);                                              // Gästebad | Arbeitszimmer
  egW('z', -11.7, -6.6, 2.2, [A(-10.43, -7.93)]);                             // Wohnzimmer | Esszimmer: 2,5 m breiter Korbbogen
  // Innenwände Obergeschoss
  const ogW = (axis, a0, a1, c, ops) => wall(axis, a0, a1, c - 0.06, c + 0.06, ops, 'both', OG.y - 0.3, OG.ceil);
  ogW('z', -5.8, -0.3, -3.6, []);                                             // Atelier | Bibliothek
  ogW('z', -5.8, -0.3, 1.7, []);                                              // Bibliothek | Pflanzenzimmer
  ogW('x', -6.7, 6.7, -5.8, [D(-4.6, -3.75, 1), D(-1.0, -0.1, 1), D(1.95, 2.8, 1)]);   // Atelier, Bibliothek, Pflanzenzimmer | Flur, Bad
  ogW('x', -3.6, 3.06, -7.6, [D(-0.4, 0.5, 1)]);                              // Flur | Schlafzimmer
  ogW('z', HOLE.z0 - 0.06, -7.6, -3.6, []);                                   // Galerie | Schlafzimmer
  ogW('x', -6.7, -3.6, HOLE.z0 - 0.06, []);                                   // Treppenhaus | Schlafzimmer-Nische
  ogW('z', -9.0, -5.8, 3.0, [D(-7.2, -6.3, 1)]);                              // Flur | Bad
  ogW('x', 3.0, 6.7, -9.0, []);                                               // Bad | Ankleide
  ogW('z', -11.7, -9.0, 3.0, [D(-10.9, -10.0, 1)]);                           // Schlafzimmer | Ankleide

  // ------------------------------------------------------------ Böden, Decken, Erker
  box(-HX + WT, 0, HZ0 + WT, HX - WT, EG.y, HZ1 - WT, M.screed, { cast: false });
  box(-0.65, 0, HZ1 - WT, 0.65, EG.y, HZ1, M.stone, { cast: false });
  box(WG.cx - 1.6, 0, HZ0, WG.cx + 1.6, EG.y, HZ0 + WT, M.stone, { cast: false });
  // Geschossdecke mit Treppenloch
  const slab = (x0, x1, z0, z1) => { if (x1 - x0 > 0.001 && z1 - z0 > 0.001) box(x0, EG.ceil, z0, x1, OG.y, z1, M.plaster); };
  slab(-HX + WT, HOLE.x0, HZ0 + WT, HZ1 - WT);
  slab(HOLE.x1, HX - WT, HZ0 + WT, HZ1 - WT);
  slab(HOLE.x0, HOLE.x1, HOLE.z1, HZ1 - WT);
  slab(HOLE.x0, HOLE.x1, HZ0 + WT, HOLE.z0);
  box(-HX + WT, OG.ceil, HZ0 + WT, HX - WT, TOP, HZ1 - WT, M.plaster);

  // Erker über dem Portal (Leseerker der Bibliothek): Boden, drei Wände mit Fenstern, Decke, gemauerte Sitzbank
  const { EX, ED } = ERKER, EW = 0.15, BENCH = 0.45;
  box(-EX, EG.ceil, HZ1, EX, OG.y, ED, M.plaster);
  box(-EX - EW, OG.ceil, HZ1, EX + EW, OG.ceil + 0.1, ED + EW, M.plaster);
  const EY0 = OG.y + BENCH + 0.05, EY1 = OG.y + 2.45;
  wall('x', -EX - EW, EX + EW, ED, ED + EW, [{ a0: -(EX - 0.4), a1: EX - 0.4, y0: EY0, y1: EY1, window: true, outward: 1, erker: true }], 5, EG.ceil, OG.ceil + 0.1);
  wall('z', HZ1, ED, -EX - EW, -EX, [{ a0: 0.2, a1: ED - 0.16, y0: EY0, y1: EY1, window: true, outward: -1, erker: true }], 0, EG.ceil, OG.ceil + 0.1);
  wall('z', HZ1, ED, EX, EX + EW, [{ a0: 0.2, a1: ED - 0.16, y0: EY0, y1: EY1, window: true, outward: 1, erker: true }], 1, EG.ceil, OG.ceil + 0.1);
  // Sitzbank im Erker (U-förmig, gemauert wie die Wand, Sitzplatte mit kleinem Überstand) – eigene Wandfläche
  const benchParts = [];
  {
    const bx = (x0, y0, z0, x1, y1, z1) => {
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      benchParts.push(worldUV(g.toNonIndexed()));
    };
    const y0 = OG.y, yt = OG.y + BENCH, yp = yt - 0.04, d = 0.52, sw = 0.5, ov = 0.025;
    bx(-EX, y0, ED - d, EX, yp, ED); bx(-EX, yp, ED - d - ov, EX, yt, ED);                               // vorne
    for (const s of [-1, 1]) {
      const xa = s < 0 ? -EX : EX - sw, xb = s < 0 ? -EX + sw : EX;
      bx(xa, y0, HZ1, xb, yp, ED - d);
      bx(s < 0 ? xa : xa - ov, yp, HZ1 - ov, s < 0 ? xb + ov : xb, yt, ED - d - ov);                       // Seiten
      colliders.push(toBox([xa, y0, HZ1, xb, yt, ED - d]));
    }
    colliders.push(toBox([-EX, y0, ED - d, EX, yt, ED]));
  }
  {
    // Konsolen und Sockelprofil unter dem Erker
    deco(-EX - EW - 0.06, EG.ceil - 0.12, HZ1, EX + EW + 0.06, EG.ceil, ED + EW + 0.06);
    deco(-EX - EW + 0.04, EG.ceil - 0.22, HZ1, EX + EW - 0.04, EG.ceil - 0.12, ED + EW - 0.04);
    for (const sx of [-1, 1]) {
      const x0 = sx * (EX - 0.1) - 0.15, x1 = sx * (EX - 0.1) + 0.15, k = ED + EW;
      [[2.1, 2.3, 0.14], [2.3, 2.48, 0.3], [2.48, 2.64, 0.5], [2.64, 2.78, 0.72]].forEach(([y0, y1, d]) => deco(x0, y0, HZ1, x1, y1, HZ1 + d * k));
      deco(x0 + 0.03, 2.0, HZ1, x1 - 0.03, 2.1, HZ1 + 0.08);
    }
    // Brüstungsfelder am Erker
    const pz = ED + EW;
    const bw = EX - 0.2;
    deco(-bw, OG.y + 0.05, pz, bw, OG.y + 0.1, pz + 0.02); deco(-bw, EY0 - 0.15, pz, bw, EY0 - 0.1, pz + 0.02);
    deco(-bw, OG.y + 0.05, pz, -bw + 0.05, EY0 - 0.1, pz + 0.02); deco(bw - 0.05, OG.y + 0.05, pz, bw, EY0 - 0.1, pz + 0.02);
    deco(-0.25, OG.y + 0.16, pz, 0.25, EY0 - 0.2, pz + 0.035);
    for (const sx of [-1, 1]) deco(sx * 0.75 - 0.12, OG.y + 0.19, pz, sx * 0.75 + 0.12, EY0 - 0.23, pz + 0.03);
    // Gesims oben + Kupferhaube
    deco(-EX - EW - 0.05, OG.ceil + 0.1, HZ1, EX + EW + 0.05, OG.ceil + 0.18, ED + EW + 0.05);
    deco(-EX - EW - 0.1, OG.ceil + 0.18, HZ1, EX + EW + 0.1, OG.ceil + 0.26, ED + EW + 0.1);
    const yb = OG.ceil + 0.26, rz = ED + EW + 0.1, ry = 0.95;
    const sh = new THREE.Shape();
    sh.moveTo(0, yb);
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; sh.lineTo(-rz * Math.cos(a), yb + ry * Math.sin(a)); }
    sh.lineTo(0, yb);
    const hood = new THREE.ExtrudeGeometry(sh, { depth: 2 * (EX + EW + 0.1), bevelEnabled: false });
    hood.rotateY(Math.PI / 2);
    hood.translate(-(EX + EW + 0.1), 0, 0);
    const hm = new THREE.Mesh(hood, M.copper);
    hm.castShadow = hm.receiveShadow = true;
    scene.add(hm);
    deco(-0.03, yb + ry - 0.05, 0, 0.03, yb + ry + 0.25, 0.06, 0xc9a24a);   // kleine Spitze
  }

  // ------------------------------------------------------------ Portal mit Flügeltür, Oberlicht, Laternen, Hausnummer
  const front = { leaves: [] };
  {
    const z = HZ1;
    deco(-0.85, 0, z, -0.65, 2.95, z + 0.05); deco(0.65, 0, z, 0.85, 2.95, z + 0.05);
    deco(-0.9, 2.75, z, 0.9, 2.97, z + 0.07);
    deco(-0.12, 2.68, z, 0.12, 3.0, z + 0.1);
    deco(-0.92, 0, z, -0.62, 0.3, z + 0.08, 0xd8d0c0); deco(0.62, 0, z, 0.92, 0.3, z + 0.08, 0xd8d0c0);
    // Oberlicht mit Kämpfer und Fächer-Sprossen
    deco(-0.65, 2.14, z - 0.1, 0.65, 2.24, z - 0.02, 0x2a4a3f);
    glassA('x', -0.63, 0.63, 2.24, 2.73, z - 0.07, z - 0.06);
    for (let i = 1; i < 6; i++) {
      const a = (i / 6) * Math.PI, len = 0.45;
      const g = new THREE.BoxGeometry(0.025, len, 0.03);
      g.translate(0, len / 2, 0); g.rotateZ(Math.PI / 2 - a);
      smoothParts.push(part(g, 0xc9a24a, new V3(0, 2.25, z - 0.06)));
    }
    // Türflügel (öffnen sich, wenn man davor steht)
    const leafW = 0.63, leafH = 2.08, th = 0.06;
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.645, EG.y, z - 0.09);
      const leaf = new THREE.Group();
      const dir = -side;   // Flügel liegt vom Scharnier aus Richtung Mitte
      const pb = (w, h, d, x, y, zz, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, zz); b.castShadow = true; leaf.add(b); };
      pb(leafW, leafH, th, dir * leafW / 2, leafH / 2, 0, M.doorGreen);
      for (const s of [1, -1]) {
        pb(leafW - 0.16, 0.5, 0.015, dir * leafW / 2, 0.38, s * (th / 2 + 0.006), M.doorGreen);
        pb(leafW - 0.16, 1.05, 0.015, dir * leafW / 2, 1.38, s * (th / 2 + 0.006), M.doorGreen);
        pb(leafW - 0.26, 0.85, 0.008, dir * leafW / 2, 1.38, s * (th / 2 + 0.015), M.doorGreen);
        pb(0.03, 0.2, 0.03, dir * (leafW - 0.07), 1.05, s * (th / 2 + 0.02), M.gilt);
      }
      pb(0.12, 0.14, 0.015, dir * leafW / 2, 1.62, th / 2 + 0.02, M.gilt);   // Klopfer-Platte
      pivot.add(leaf);
      group.add(pivot);
      front.leaves.push({ pivot, side, angle: 0 });
    }
    // Laternen und Hausnummer
    const lampGlass = new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffcf7a, emissiveIntensity: 0.9, roughness: 0.2 });
    for (const sx of [-1.75, 1.75]) {
      deco(sx - 0.03, 2.28, z, sx + 0.03, 2.34, z + 0.22, 0x2b2b2b);
      deco(sx - 0.1, 2.0, z + 0.12, sx + 0.1, 2.02, z + 0.32, 0x2b2b2b);
      const g = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.3, 0.17), lampGlass);
      g.position.set(sx, 2.17, z + 0.22);
      scene.add(g);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.14, 4), M.gilt);
      cap.position.set(sx, 2.39, z + 0.22); cap.rotation.y = Math.PI / 4;
      scene.add(cap);
    }
    const nt = T.sign(['24'], { w: 256, h: 192, bg: '#1d3d6b', fg: '#ffffff', border: '#d9c08a' });
    const plate = new THREE.Mesh(new THREE.CircleGeometry(0.17, 40), new THREE.MeshStandardMaterial({ map: nt, roughness: 0.3 }));
    plate.scale.set(1, 0.75, 1);
    plate.position.set(1.75, 1.68, z + 0.012);
    scene.add(plate);
    deco(1.56, 1.535, z, 1.94, 1.825, z + 0.008, 0xd9c08a);
    // Podest vor der Tür
    box(-1.3, 0, HZ1, 1.3, EG.y, HZ1 + 1.0, M.stone, { cast: false });
  }

  // ------------------------------------------------------------ Fassade: Sockel, Ecklisenen, Gesimse
  {
    const P = 0.03;
    deco(-HX - P, 0, HZ1, -0.92, 0.5, HZ1 + P, GREY); deco(0.92, 0, HZ1, HX + P, 0.5, HZ1 + P, GREY);
    deco(-HX - P, 0, HZ0 - P, WG.cx - WG.R - 0.1, 0.5, HZ0, GREY); deco(WG.cx + WG.R + 0.1, 0, HZ0 - P, HX + P, 0.5, HZ0, GREY);
    deco(-HX - P, 0, HZ0, -HX, 0.5, HZ1, GREY); deco(HX, 0, HZ0, HX + P, 0.5, HZ1, GREY);
    // Eckquader, abwechselnd lang und kurz
    for (const sx of [-1, 1]) for (const [zf, out] of [[HZ1, 1], [HZ0, -1]]) {
      let k = 0;
      for (let y = 0.55; y < 5.9; y += 0.42, k++) {
        if (y + 0.36 > 2.98 && y < 3.36) continue;
        const la = k % 2 ? 0.34 : 0.6, lb = k % 2 ? 0.6 : 0.34;
        deco(sx > 0 ? HX - la : -HX - 0.025, y, zf, sx > 0 ? HX + 0.025 : -HX + la, y + 0.36, zf + out * 0.025);
        deco(sx > 0 ? HX : -HX - 0.025, y, out > 0 ? zf - lb : zf, sx > 0 ? HX + 0.025 : -HX, y + 0.36, out > 0 ? zf : zf + lb);
      }
    }
    // Gesims ringsum: Liste von Lagen [y0, y1, Vorsprung]; Lücke am Erker
    const band = (layers, gapX) => {
      for (const [y0, y1, p] of layers) {
        if (gapX) { deco(-HX - p, y0, HZ1, -gapX, y1, HZ1 + p); deco(gapX, y0, HZ1, HX + p, y1, HZ1 + p); } else deco(-HX - p, y0, HZ1, HX + p, y1, HZ1 + p);
        deco(-HX - p, y0, HZ0 - p, HX + p, y1, HZ0);
        deco(-HX - p, y0, HZ0, -HX, y1, HZ1); deco(HX, y0, HZ0, HX + p, y1, HZ1);
      }
    };
    band([[3.0, 3.08, 0.04], [3.08, 3.22, 0.09], [3.22, 3.3, 0.05]], EX + EW + 0.06);
    band([[5.96, 6.04, 0.05], [6.04, 6.18, 0.1], [6.18, 6.35, 0.27]], EX + EW + 0.1);
    // Zahnschnitt unter dem Traufgesims
    const dent = (x0, x1, z, out) => { for (let x = x0; x < x1 - 0.05; x += 0.17) deco(x, 6.1, z, x + 0.07, 6.18, z + out * 0.17); };
    dent(-HX, -EX - EW - 0.12, HZ1, 1); dent(EX + EW + 0.14, HX, HZ1, 1); dent(-HX, HX, HZ0, -1);
    for (let z = HZ0; z < HZ1 - 0.05; z += 0.17) { deco(-HX - 0.17, 6.1, z, -HX, 6.18, z + 0.07); deco(HX, 6.1, z, HX + 0.17, 6.18, z + 0.07); }
    // Lisenen zwischen den Fensterachsen (flache Pilaster)
    for (const x of [-4.05, 4.05]) {
      for (const [zf, out] of [[HZ1, 1], [HZ0, -1]]) {
        // hinten unten: dort sind der Wintergarten und das große Esszimmerfenster
        if (out > 0) {
          deco(x - 0.2, 0.5, zf, x + 0.2, 2.98, zf + out * 0.025);
          deco(x - 0.26, 2.84, zf, x + 0.26, 2.98, zf + out * 0.05);
        }
        deco(x - 0.2, 3.32, zf, x + 0.2, 5.96, zf + out * 0.025);
        deco(x - 0.26, 5.82, zf, x + 0.26, 5.96, zf + out * 0.05);
      }
    }
  }

  // ------------------------------------------------------------ Mansarddach mit Gauben und Schornsteinen
  {
    const o = 0.3, inset = 0.85, y0 = TOP, y1 = TOP + 2.0, y2 = TOP + 2.95;
    const ex0 = -HX - o, ex1 = HX + o, ez0 = HZ0 - o, ez1 = HZ1 + o;
    const bx0 = ex0 + inset, bx1 = ex1 - inset, bz0 = ez0 + inset, bz1 = ez1 - inset;
    const zc = (bz0 + bz1) / 2, rl = (bx1 - bx0) / 2 - (bz1 - bz0) / 2;
    const center = new V3(0, TOP, (HZ0 + HZ1) / 2);
    const pos = [], uv = [];
    const face = (pts) => {
      // Normale nach außen ausrichten, UV: u entlang der unteren Kante, v die Schräge hinauf
      const [a, b, c] = pts;
      const n = new V3().subVectors(b, a).cross(new V3().subVectors(c, a));
      const mid = pts.reduce((s, p) => s.add(p), new V3()).multiplyScalar(1 / pts.length);
      if (n.dot(mid.clone().sub(center)) < 0) pts = [...pts].reverse();
      const u = new V3().subVectors(pts[1], pts[0]).normalize();
      const nn = new V3().subVectors(pts[1], pts[0]).cross(new V3().subVectors(pts[2], pts[0])).normalize();
      const v = new V3().crossVectors(nn, u);
      const tri = (p, q, r) => { for (const s of [p, q, r]) { pos.push(s.x, s.y, s.z); const d = s.clone().sub(pts[0]); uv.push(d.dot(u), d.dot(v)); } };
      for (let i = 1; i < pts.length - 1; i++) tri(pts[0], pts[i], pts[i + 1]);
    };
    const E0 = new V3(ex0, y0, ez1), E1 = new V3(ex1, y0, ez1), E2 = new V3(ex1, y0, ez0), E3 = new V3(ex0, y0, ez0);
    const B0 = new V3(bx0, y1, bz1), B1 = new V3(bx1, y1, bz1), B2 = new V3(bx1, y1, bz0), B3 = new V3(bx0, y1, bz0);
    const R0 = new V3(-rl, y2, zc), R1 = new V3(rl, y2, zc);
    face([E0, E1, B1, B0]); face([E1, E2, B2, B1]); face([E2, E3, B3, B2]); face([E3, E0, B0, B3]);
    face([B0, B1, R1, R0]); face([B2, B3, R0, R1]); face([B1, B2, R1]); face([B3, B0, R0]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const roofMat = M.roof.clone();
    roofMat.side = THREE.DoubleSide;
    const roof = new THREE.Mesh(g, roofMat);
    roof.castShadow = roof.receiveShadow = true;
    scene.add(roof);
    // Dachrinne und Knickleiste
    deco(ex0, y0 - 0.06, ez1, ex1, y0 + 0.06, ez1 + 0.1, ZINC); deco(ex0, y0 - 0.06, ez0 - 0.1, ex1, y0 + 0.06, ez0, ZINC);
    deco(ex0 - 0.1, y0 - 0.06, ez0, ex0, y0 + 0.06, ez1, ZINC); deco(ex1, y0 - 0.06, ez0, ex1 + 0.1, y0 + 0.06, ez1, ZINC);
    deco(bx0, y1 - 0.03, bz1, bx1, y1 + 0.05, bz1 + 0.06, ZINC); deco(bx0, y1 - 0.03, bz0 - 0.06, bx1, y1 + 0.05, bz0, ZINC);
    // Gauben auf dem steilen Dachteil
    const slopeZ = (y, out) => (out > 0 ? ez1 - ((y - y0) / (y1 - y0)) * inset : ez0 + ((y - y0) / (y1 - y0)) * inset);
    const dormer = (x, out) => {
      const zf = out > 0 ? ez1 - 0.22 : ez0 + 0.22, yb = y0 + (0.22 / inset) * (y1 - y0), yt = yb + 1.1, back = slopeZ(yt, out) - out * 0.4;
      const zA = Math.min(zf, back), zB = Math.max(zf, back);
      deco(x - 0.58, yb, zA, x + 0.58, yt, zB, 0xdcbab4);
      deco(x - 0.4, yb + 0.18, zf, x + 0.4, yt - 0.14, zf + out * 0.03, WHITE);
      glassParts.push(new THREE.BoxGeometry(0.66, 0.66, 0.01).translate(x, (yb + yt) / 2 + 0.02, zf + out * 0.035).toNonIndexed());
      deco(x - 0.015, yb + 0.2, zf + out * 0.03, x + 0.015, yt - 0.16, zf + out * 0.045, WHITE);
      deco(x - 0.64, yt, zA - 0.05, x + 0.64, yt + 0.07, zB + 0.05, STUCCO);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, zB - zA + 0.12, 20, 1, false, -Math.PI / 2, Math.PI), M.copper);
      cap.rotation.x = -Math.PI / 2; cap.scale.set(1, 1, 0.55);
      cap.position.set(x, yt + 0.07, (zA + zB) / 2);
      cap.castShadow = true;
      scene.add(cap);
    };
    for (const x of [-4.05, 4.05]) dormer(x, 1);
    for (const x of [-4.05, 0, 4.05]) dormer(x, -1);
    // Schornsteine
    for (const x of [-3.2, 3.2]) {
      box(x - 0.35, y1 - 0.5, -6.4, x + 0.35, y2 + 0.9, -5.7, M.brick, { collide: false });
      box(x - 0.42, y2 + 0.9, -6.47, x + 0.42, y2 + 1.02, -5.63, M.stone, { collide: false });
    }
  }

  // ------------------------------------------------------------ Treppe
  const stairs = buildStairs();

  // ------------------------------------------------------------ Wintergarten (feine goldene Sprossen, Glasdach mit Laterne)
  {
    const { cx, R, z0, zc } = WG;
    const GW0 = 0.5, GW1 = 2.25, EAVE = GW1 + 0.045;
    // Laterne (Oberlicht-Aufsatz) in der Dachmitte: Umriss mit Radius LR, Glasband LB..LT, Kupferhaube bis CAP
    const LR = 0.8, LB = 2.6, LT = LB + 0.24, CAP = LT + 0.2;
    const KNEE = 0xdcbab4;
    const fr = [];   // goldene Profile
    const frBox = (geo, pos, rot = 0) => fr.push(part(geo, 0xffffff, pos, rot));
    const frBar = (a, b, t) => {
      const len = a.distanceTo(b);
      const up = Math.abs(b.y - a.y) > 0.99 * len ? new V3(1, 0, 0) : new V3(0, 1, 0);
      const m = new THREE.Matrix4().lookAt(a, b, up);
      m.setPosition(new V3().addVectors(a, b).multiplyScalar(0.5));
      fr.push(new THREE.BoxGeometry(t, t, len).applyMatrix4(m).toNonIndexed());
    };
    box(cx - R, 0, zc, cx + R, EG.y, z0, M.screed, { cast: false });
    {
      const g = new THREE.CircleGeometry(R, 40, 0, Math.PI);
      g.rotateX(-Math.PI / 2); g.translate(cx, EG.y, zc);
      const p = g.attributes.position, uvs = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uvs.setXY(i, p.getX(i), p.getZ(i));
      const m = new THREE.Mesh(g, M.screed);
      m.receiveShadow = true;
      group.add(m);
      colliders.push({ minX: cx - R, maxX: cx + R, minY: 0, maxY: EG.y, minZ: zc - R, maxZ: zc });
    }
    const segs = [];
    const side = (x, za, zb, n, doorIdx = -1) => {
      for (let i = 0; i < n; i++) segs.push([new V3(x, 0, za + ((zb - za) * i) / n), new V3(x, 0, za + ((zb - za) * (i + 1)) / n), i === doorIdx]);
    };
    side(cx - R, z0, zc, 2);
    const N = 10;
    for (let i = 0; i < N; i++) {
      const a0 = Math.PI - (i / N) * Math.PI, a1 = Math.PI - ((i + 1) / N) * Math.PI;
      segs.push([new V3(cx + R * Math.cos(a0), 0, zc - R * Math.sin(a0)), new V3(cx + R * Math.cos(a1), 0, zc - R * Math.sin(a1)), false]);
    }
    side(cx + R, zc, z0, 1, 0);
    for (const [p, q, door] of segs) {
      const len = p.distanceTo(q), rot = Math.atan2(-(q.z - p.z), q.x - p.x);
      const mid = new V3().addVectors(p, q).multiplyScalar(0.5);
      const at = (y) => new V3(mid.x, y, mid.z);
      if (!door) {
        smoothParts.push(part(new THREE.BoxGeometry(len + 0.02, GW0, 0.2), KNEE, at(GW0 / 2), rot));
        smoothParts.push(part(new THREE.BoxGeometry(len + 0.02, 0.04, 0.24), 0xf2ece2, at(GW0 + 0.02), rot));
        glassParts.push(part(new THREE.BoxGeometry(len, GW1 - GW0, 0.012), 0xffffff, at((GW0 + GW1) / 2), rot));
        frBox(new THREE.BoxGeometry(len, 0.02, 0.026), at(GW1 - 0.62), rot);
        frBox(new THREE.BoxGeometry(len, 0.024, 0.03), at(GW0 + 0.05), rot);
        const steps = Math.ceil(len / 0.2);
        for (let k = 0; k <= steps; k++) {
          const x = p.x + ((q.x - p.x) * k) / steps, z = p.z + ((q.z - p.z) * k) / steps;
          colliders.push({ minX: x - 0.1, maxX: x + 0.1, minY: 0, maxY: GW1, minZ: z - 0.1, maxZ: z + 0.1 });
        }
      } else {
        // Gartentür, steht nach außen offen
        smoothParts.push(part(new THREE.BoxGeometry(len, 0.03, 0.22), 0xcfcac2, at(0.015), rot));
        const lh = GW1 - 0.08, lc = new V3(p.x + 0.42, lh / 2, p.z - 0.04);
        frBox(new THREE.BoxGeometry(0.84, 0.035, 0.03), new V3(lc.x, 0.03, lc.z));
        frBox(new THREE.BoxGeometry(0.84, 0.035, 0.03), new V3(lc.x, lh - 0.03, lc.z));
        frBox(new THREE.BoxGeometry(0.035, lh, 0.03), new V3(p.x + 0.02, lc.y, lc.z));
        frBox(new THREE.BoxGeometry(0.035, lh, 0.03), new V3(p.x + 0.82, lc.y, lc.z));
        frBox(new THREE.BoxGeometry(0.78, 0.018, 0.022), new V3(lc.x, GW1 - 0.62, lc.z));
        glassParts.push(part(new THREE.BoxGeometry(0.76, lh - 0.1, 0.012), 0xffffff, lc));
        colliders.push({ minX: p.x, maxX: p.x + 0.84, minY: 0, maxY: GW1, minZ: lc.z - 0.03, maxZ: lc.z + 0.03 });
      }
      frBox(new THREE.BoxGeometry(len + 0.03, 0.04, 0.045), at(GW1 + 0.02), rot);
      frBox(new THREE.BoxGeometry(0.028, EAVE, 0.028), new V3(p.x, EAVE / 2, p.z));
    }
    frBox(new THREE.BoxGeometry(0.028, EAVE, 0.028), new V3(cx + R, EAVE / 2, z0));

    // Glasdach: Umriss an der Traufe und an der Laterne mit gleicher Unterteilung (gerade Seiten + Halbrund)
    const outline = (rad, y) => {
      const pts = [], NS = 2;
      for (let i = 0; i <= NS; i++) pts.push(new V3(cx - rad, y, z0 + ((zc - z0) * i) / NS));
      for (let i = 1; i <= N; i++) { const a = Math.PI - (i / N) * Math.PI; pts.push(new V3(cx + rad * Math.cos(a), y, zc - rad * Math.sin(a))); }
      for (let i = 1; i <= NS; i++) pts.push(new V3(cx + rad, y, zc + ((z0 - zc) * i) / NS));
      return pts;
    };
    const outer = outline(R, EAVE), inner = outline(LR, LB), lanTop = outline(LR, LT);
    const pos = [];
    const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    for (let i = 0; i < outer.length - 1; i++) {
      quad(outer[i], outer[i + 1], inner[i + 1], inner[i]);          // Dachfläche
      quad(inner[i], inner[i + 1], lanTop[i + 1], lanTop[i]);         // Glasband der Laterne
    }
    const roofGeo = new THREE.BufferGeometry();
    roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    roofGeo.computeVertexNormals();
    const roofGlass = M.glass.clone();
    roofGlass.side = THREE.DoubleSide; roofGlass.opacity = 0.2;
    scene.add(new THREE.Mesh(roofGeo, roofGlass));
    // Sprossen: Sparren von der Traufe zur Laterne (parallel an den geraden Seiten), Pfette auf halber Höhe
    const lerp = (a, b, t) => new V3().lerpVectors(a, b, t);
    // im Halbrund nur jeder zweite Sparren – die Felder werden breiter, nichts läuft sternförmig zusammen
    for (let i = 0; i < outer.length; i++) if (i <= 2 || i >= outer.length - 3 || (i - 2) % 2 === 0) frBar(outer[i], inner[i], 0.024);
    for (let i = 0; i < outer.length - 1; i++) {
      frBar(outer[i], outer[i + 1], 0.04);
      frBar(lerp(outer[i], inner[i], 0.5), lerp(outer[i + 1], inner[i + 1], 0.5), 0.02);
      frBar(inner[i], inner[i + 1], 0.03);
      frBar(lanTop[i], lanTop[i + 1], 0.03);
      frBar(inner[i], lanTop[i], 0.022);
    }
    frBar(inner[inner.length - 1], lanTop[lanTop.length - 1], 0.022);
    // Kupferhaube auf der Laterne (First in der Mitte, hinten rund) mit goldener Spitze
    {
      const rim = outline(LR + 0.06, LT - 0.01), ridge = outline(0, CAP);
      const cp = [];
      for (let i = 0; i < rim.length - 1; i++) {
        for (const v of [rim[i], rim[i + 1], ridge[i + 1], rim[i], ridge[i + 1], ridge[i]]) cp.push(v.x, v.y, v.z);
      }
      const cg = new THREE.BufferGeometry();
      cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
      cg.computeVertexNormals();
      const cm = M.copper.clone(); cm.side = THREE.DoubleSide;
      const cap = new THREE.Mesh(cg, cm);
      cap.castShadow = true;
      scene.add(cap);
      // von innen: helle Laternendecke mit goldenem Ring
      const lp = [], c0 = new V3(cx, LT - 0.004, (z0 + zc) / 2);
      for (let i = 0; i < lanTop.length; i++) {
        const a = lanTop[i], b = lanTop[(i + 1) % lanTop.length];
        lp.push(c0.x, c0.y, c0.z, b.x, LT - 0.004, b.z, a.x, LT - 0.004, a.z);
      }
      const lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      lg.computeVertexNormals();
      const lm = M.paint.clone(); lm.side = THREE.DoubleSide; lm.emissive.set(0x6a6256);
      scene.add(new THREE.Mesh(lg, lm));
      const ringG = new THREE.TorusGeometry(0.28, 0.012, 6, 40).rotateX(Math.PI / 2).translate(cx, LT - 0.02, zc + 0.15);
      fr.push(ringG.toNonIndexed());
      smoothParts.push(part(new THREE.SphereGeometry(0.045, 12, 8), 0xc9a24a, new V3(cx, CAP + 0.04, zc)));
      smoothParts.push(part(new THREE.ConeGeometry(0.018, 0.16, 8), 0xc9a24a, new V3(cx, CAP + 0.15, zc)));
      // Zierleiste am Haus entlang des Dachprofils
      deco(cx - R - 0.04, EAVE - 0.03, z0 - 0.05, cx - LR, EAVE + 0.03, z0, 0xc6ad7c);
      deco(cx + LR, EAVE - 0.03, z0 - 0.05, cx + R + 0.04, EAVE + 0.03, z0, 0xc6ad7c);
    }
    const fm = new THREE.Mesh(mergeGeometries(fr.map((g) => { const h = g.clone(); if (h.attributes.color) h.deleteAttribute('color'); if (h.attributes.uv) h.deleteAttribute('uv'); return h; }), false), M.wgFrame);
    fm.castShadow = true;
    scene.add(fm);
    box(cx + R + 0.1, 0, zc - 0.2, cx + R + 0.8, 0.05, z0 - 0.2, M.stone, { collide: false, cast: false });
  }

  // ------------------------------------------------------------ zusammengefasste Meshes
  const glass = new THREE.Mesh(mergeGeometries(glassParts.map((g) => { const h = g.index ? g.toNonIndexed() : g; if (h.attributes.color) h.deleteAttribute('color'); if (h.attributes.uv) h.deleteAttribute('uv'); return h; }), false), M.glass);
  group.add(glass);
  const sills = new THREE.Mesh(mergeGeometries(sillParts, false), M.sill);
  sills.userData.sill = true;
  sills.castShadow = sills.receiveShadow = true;
  group.add(sills);

  flushWalls();
  const interior = buildInterior({ scene, group, box, M, openings, worldUV, hole: HOLE, bench: mergeGeometries(benchParts, false) });

  // Haustür öffnet sich, wenn man davor steht (innen oder außen)
  function update(dt, playerPos, others = []) {
    const at = (p) => Math.abs(p.x) < 1.6 && p.z > -2.2 && p.z < 2.2 && p.y < 1;
    const near = at(playerPos) || others.some(at);
    for (const l of front.leaves) {
      l.angle += ((near ? 1.45 : 0) - l.angle) * Math.min(1, dt * 4);
      l.pivot.rotation.y = -l.side * l.angle;
    }
  }

  return { interior, openings, update, stairs, sills };

  // ---------------------------------------------------------------- Treppe (Funktion, nutzt Hilfen oben)
  function buildStairs() {
    const { xo, xi, z0, Rc, Ri, Cx, Cz, S, L, g, n, zb, rise } = ST;
    const y0 = EG.y;
    // lokal → Welt (z gespiegelt)
    const W2 = ([x, z]) => [x, -z];
    const WB = (b) => ({ ...b, minZ: -b.maxZ, maxZ: -b.minZ });
    // Punkt auf der Innen- (0) oder Außenkante (1) bei Lauflänge s (lokal)
    const P = (s, side) => {
      if (s <= S) return [side ? xo : xi, z0 - s];
      const th = Math.PI + (s - S) / Rc, c = Math.cos(th), sn = Math.sin(th);
      if (!side) return [Cx + Ri * c, Cz + Ri * sn];
      const tx = c < -1e-6 ? (xo - Cx) / c : Infinity, tz = sn < -1e-6 ? (zb - Cz) / sn : Infinity;
      const t = Math.min(tx, tz);
      return [Cx + t * c, Cz + t * sn];
    };
    const tangent = (s) => { if (s <= S) return [0, -1]; const th = Math.PI + (s - S) / Rc; return [-Math.sin(th), Math.cos(th)]; };
    const sCorner = S + Math.atan2(Cz - zb, Cx - xo) * Rc;   // Außenkante erreicht die Ecke
    // Prisma aus lokalen Punkten (ExtrudeGeometry richtet die Umlaufrichtung selbst aus)
    const prism = (pts, ya, yb) => {
      const sh = new THREE.Shape(pts.map(W2).map(([x, z]) => new THREE.Vector2(x, -z)));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: yb - ya, bevelEnabled: false, curveSegments: 1 });
      geo.rotateX(-Math.PI / 2); geo.translate(0, ya, 0);
      return worldUV(geo.index ? geo.toNonIndexed() : geo);
    };
    const bodies = [], treads = [], stairCols = [];
    const top = (i) => y0 + (i + 1) * rise;
    for (let i = 0; i < n - 1; i++) {
      const sa = i * g, sb = (i + 1) * g;
      const inner = [], outer = [];
      const ss = [sa];
      const sub = sa >= S ? 3 : 1;
      for (let k = 1; k < sub; k++) ss.push(sa + ((sb - sa) * k) / sub);
      if (S > sa && S < sb) ss.push(S);
      ss.push(sb); ss.sort((p, q) => p - q);
      for (const s of ss) inner.push(P(s, 0));
      const so = [sa, sb, ...(S > sa && S < sb ? [S] : []), ...(sCorner > sa && sCorner < sb ? [sCorner] : [])].sort((p, q) => p - q);
      for (const s of so) outer.push(P(s, 1));
      const poly = [...inner, ...outer.reverse()];
      bodies.push(prism(poly, 0, top(i) - 0.04));
      // Trittstufe mit Vorderkante (Nase) 3 cm über die Setzstufe
      const [tx, tz] = tangent(sa);
      const nose = poly.map(([x, z], k) => {
        const atFront = (k === 0) || (k === poly.length - 1);
        return atFront ? [x - tx * 0.03, z - tz * 0.03] : [x, z];
      });
      treads.push(prism(nose, top(i) - 0.04, top(i)));
      // Kollision: Raster aus kleinen Kästen über die Stufe
      for (const u of [0.25, 0.75]) {
        const s = sa + (sb - sa) * u, a = P(s, 0), b = P(s, 1);
        const w = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(2, Math.ceil(w / 0.3));
        for (let j = 0; j <= k; j++) {
          const x = a[0] + ((b[0] - a[0]) * j) / k, z = a[1] + ((b[1] - a[1]) * j) / k;
          stairCols.push(WB({ minX: x - 0.17, maxX: x + 0.17, minY: 0, maxY: top(i), minZ: z - 0.17, maxZ: z + 0.17 }));
        }
      }
    }
    // Antrittsstufe mit Rundung
    const [nx, nz] = W2([xi + 0.02, z0 - 0.14]);
    const disc = new THREE.CylinderGeometry(0.24, 0.24, top(0) - 0.04 - y0, 28).translate(nx, (top(0) - 0.04 + y0) / 2, nz);
    bodies.push(worldUV(disc.toNonIndexed()));
    treads.push(worldUV(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 28).translate(nx, top(0) - 0.02, nz).toNonIndexed()));
    stairCols.push({ minX: nx - 0.2, maxX: nx + 0.24, minY: 0, maxY: top(0), minZ: nz - 0.2, maxZ: nz + 0.2 });
    const bodyMesh = new THREE.Mesh(mergeGeometries(bodies, false), M.paint);
    const treadMesh = new THREE.Mesh(mergeGeometries(treads, false), M.oak);
    for (const m of [bodyMesh, treadMesh]) { m.castShadow = m.receiveShadow = true; group.add(m); }
    colliders.push(...stairCols);

    // Wange (Holzband) entlang der geschwungenen Innenkante
    const pitch = (s) => y0 + rise + (rise * s) / g;
    {
      const pos = [];
      const V = (p, y) => { const [x, z] = W2(p); return [x, y, z]; };
      const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...b, ...d, ...c);
      let prev = null;
      for (let s = 0; s <= L + 1e-6; s += Math.min(0.1, L - s || 0.1)) {
        const [x, z] = P(s, 0), [tx, tz] = tangent(s);
        const nx2 = -tz, nz2 = tx;   // nach außen (ins Wohnzimmer)
        const cur = { in: [x, z], out: [x + nx2 * 0.04, z + nz2 * 0.04], lo: pitch(s) - 0.3, hi: pitch(s) + 0.04 };
        if (prev) {
          quad(V(prev.out, prev.lo), V(cur.out, cur.lo), V(prev.out, prev.hi), V(cur.out, cur.hi));
          quad(V(prev.in, prev.hi), V(prev.out, prev.hi), V(cur.in, cur.hi), V(cur.out, cur.hi));
        }
        prev = cur;
        if (s >= L) break;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      const wm = M.walnut.clone(); wm.side = THREE.DoubleSide;
      const m = new THREE.Mesh(geo, wm);
      m.castShadow = true;
      group.add(m);
    }

    // Geländer ganz aus Nussbaum: gedrechselte Stäbe, Handlauf, Volute am Antritt, Galerie oben
    const RAIL = 0.88;
    const baluster = new THREE.LatheGeometry([
      [0.028, 0], [0.028, 0.08], [0.02, 0.1], [0.016, 0.18], [0.026, 0.3], [0.03, 0.38], [0.022, 0.46], [0.013, 0.62],
      [0.013, 0.84], [0.022, 0.9], [0.022, 0.96], [0.018, 1],
    ].map(([r, y]) => new THREE.Vector2(r, y)), 10);
    const bal = [];
    const inPt = (s, d = 0.05) => { const [x, z] = P(s, 0), [tx, tz] = tangent(s); return W2([x + tz * d, z - tx * d]); };
    for (let i = 0; i < n - 1; i++) for (const u of [0.3, 0.78]) {
      const s = (i + u) * g, [x, z] = inPt(s);
      bal.push([x, top(i), z, pitch(s) + RAIL - top(i)]);
    }
    // Galerie: entlang der rechten Lochkante vom Treppenende bis zur Wand der Schlafzimmer-Nische
    const gx = HOLE.x1 + 0.05, gz0 = -(Cz - Ri) - 0.05, gz1 = HOLE.z0 + 0.04;
    const gallery = [[gx, gz0], [gx, gz1]];
    for (let k = 0; k < gallery.length - 1; k++) {
      const [ax, az] = gallery[k], [bx, bz] = gallery[k + 1], len = Math.hypot(bx - ax, bz - az), m = Math.round(len / 0.13);
      for (let j = 1; j <= m; j++) bal.push([ax + ((bx - ax) * j) / m, OG.y, az + ((bz - az) * j) / m, RAIL]);
      colliders.push({ minX: Math.min(ax, bx) - 0.05, maxX: Math.max(ax, bx) + 0.05, minY: OG.y, maxY: OG.y + 1.0, minZ: Math.min(az, bz) - 0.05, maxZ: Math.max(az, bz) + 0.05 });
    }
    const im = new THREE.InstancedMesh(baluster, M.walnut, bal.length);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion();
    bal.forEach(([x, y, z, h], i) => im.setMatrixAt(i, mtx.compose(new V3(x, y, z), q, new V3(1, h, 1))));
    im.castShadow = true;
    group.add(im);
    // Handlauf: Volute → Treppe → Galerie
    const pts = [];
    const [vx, vz] = [nx, nz];
    for (let k = 0; k <= 14; k++) {
      const a = Math.PI * 1.25 - (k / 14) * Math.PI * 1.25, r = 0.06 + (k / 14) * 0.1;
      const [px, pz] = W2([xi + 0.02 + 0.02 + Math.cos(a) * r * 0.9, z0 - 0.14 + 0.02 + Math.sin(a) * r * 0.9]);
      pts.push(new V3(px, top(0) + RAIL + 0.03, pz));
    }
    for (let s = 0.22; s <= L; s += 0.12) { const [x, z] = inPt(s); pts.push(new V3(x, pitch(s) + RAIL + 0.03, z)); }
    { const [x, z] = inPt(L); pts.push(new V3(x, OG.y + RAIL + 0.03, z)); }
    const railGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.033, 8);
    const galPts = gallery.map(([x, z]) => new V3(x, OG.y + RAIL + 0.03, z));
    galPts.unshift(pts[pts.length - 1].clone());
    const galGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(galPts, false, 'catmullrom', 0.05), 80, 0.033, 8);
    const railMat = M.walnut.clone(); railMat.side = THREE.DoubleSide;
    for (const geo of [railGeo, galGeo]) { const m = new THREE.Mesh(geo, railMat); m.castShadow = true; group.add(m); }
    // Antrittspfosten und Pfosten oben
    const post = new THREE.LatheGeometry([[0.06, 0], [0.06, 0.12], [0.045, 0.16], [0.04, 0.5], [0.055, 0.62], [0.04, 0.7], [0.04, 0.86], [0.06, 0.9], [0.05, 0.96], [0.03, 1.0], [0, 1.03]].map(([r, y]) => new THREE.Vector2(r, y)), 14);
    for (const [x, y, z, h] of [[vx, top(0), vz, RAIL + 0.08], [gx, OG.y, gz0, RAIL + 0.12], [gx, OG.y, gz1, RAIL + 0.12]]) {
      const m = new THREE.Mesh(post, M.walnut);
      m.position.set(x, y, z); m.scale.set(1, h, 1); m.castShadow = true;
      group.add(m);
    }
    // Kollision Geländer (vom Treppenlauf nicht seitlich herunterfallen)
    for (let i = 0; i < n - 1; i++) for (const u of [0.25, 0.75]) {
      const [x, z] = inPt((i + u) * g, -0.02);
      colliders.push({ minX: x - 0.05, maxX: x + 0.05, minY: top(i), maxY: top(i) + 1.0, minZ: z - 0.05, maxZ: z + 0.05 });
    }
    const topAt = (x, z) => {
      for (let i = n - 2; i >= 0; i--) for (const c of stairCols) if (c.maxY === top(i) && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return top(i);
      return null;
    };
    return { topAt, ST };
  }
}
