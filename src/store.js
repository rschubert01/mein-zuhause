// Möbelhaus „Heimelig“ (früher Baumarkt): Gebäude, Parkplatz, Erdgeschoss mit Abteilen (storehall.js), Treppe,
// Obergeschoss mit Wohnräumen (showroom.js). Kompakt: kein unnötiger freier Platz, alles eng und gemütlich.
// Jeder Artikel im Laden ist anklickbar (userData.product) → Produktfenster → ins Inventar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PRODUCTS, coverageText } from './products.js';
import { createObject } from './objects.js';
import { buildUpstairs } from './upstairs.js';
import { buildHall, colorize, canvasTex, wrapText } from './storehall.js';
import { planks } from './patterns.js';
import { buildFacade } from './storefacade.js';

// Lage: Fassade direkt an der Hauptstraße (hinter Gehweg und Pflasterstreifen), Parkplätze seitlich und dahinter
export const STORE = { x0: 120, x1: 165, z0: 27, z1: 59, h: 9 };
// Zwei Geschosse: Erdgeschoss (Regale) bis zur Zwischendecke, Obergeschoss = Möbel & Wohnwelten
export const SLAB = 4.6, UP = 4.9, OG_H = 3.35;      // OG_H: Raumhöhe oben (abgehängte Decke)
// Treppe (läuft nach +z, mit Podest in der Mitte)
const STAIR = { x0: STORE.x1 - 3.8, x1: STORE.x1 - 0.6, z0: STORE.z0 + 8.0, steps: 26, run: 0.3, landing: 1.5 };
STAIR.rise = (UP - 0.05) / STAIR.steps;
STAIR.z1 = STAIR.z0 + STAIR.steps * STAIR.run + STAIR.landing;      // Ende = Obergeschoss
const BRAND = '#c8352a';
const V3 = THREE.Vector3;

export function buildStore(ctx) {
  const { scene, box, colliders, M, markBuilt } = ctx;
  const S = STORE;
  const group = new THREE.Group(); scene.add(group);
  const pick = new THREE.Group(); group.add(pick);
  const queue = [];     // Texturen werden nach und nach erzeugt (kein langes Laden)

  // ------------------------------------------------------------ Materialien
  const inner = new THREE.MeshStandardMaterial({ color: 0xefe5d6, roughness: 0.9 });
  // helle Holzdielen im Erdgeschoss
  const floorTex = canvasTex(1024, 1024, (x, w, h) => {
    // 8 Dielenreihen à 2 Bretter (Kachel 2,8 m → Bretter 35 cm × 1,4 m), versetzte Stöße, feine Maserung
    let sd = 41; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
    const rows = 8, bh = h / rows;
    for (let j = 0; j < rows; j++) {
      const off = r() * w;
      for (let k = -1; k < 2; k++) {
        const x0 = (off + k * w / 2) % w, base = [224 + (r() - 0.5) * 22, 192 + (r() - 0.5) * 20, 150 + (r() - 0.5) * 18];
        for (const xx of [x0, x0 - w]) {
          x.fillStyle = `rgb(${base[0] | 0},${base[1] | 0},${base[2] | 0})`; x.fillRect(xx, j * bh, w / 2, bh);
          for (let g = 0; g < 14; g++) {
            const y = j * bh + 3 + r() * (bh - 6), a = 0.04 + r() * 0.06;
            x.strokeStyle = `rgba(120,80,40,${a})`; x.lineWidth = 1 + r() * 1.5;
            x.beginPath(); x.moveTo(xx, y); x.bezierCurveTo(xx + w / 6, y + (r() - 0.5) * 8, xx + w / 3, y + (r() - 0.5) * 8, xx + w / 2, y + (r() - 0.5) * 4); x.stroke();
          }
          x.fillStyle = 'rgba(90,60,35,0.55)'; x.fillRect(xx, j * bh, 2, bh);
        }
      }
      x.fillStyle = 'rgba(90,60,35,0.6)'; x.fillRect(0, j * bh, w, 2);
    }
  });
  floorTex.anisotropy = 8; floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(1 / 2.8, 1 / 2.8);                 // der Boden hat Welt-UVs in Metern
  const concrete = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xbcd6e0, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide });
  const vcol = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });

  // ------------------------------------------------------------ Gebäude: Klinkerfassade mit Giebel, Sprossenfenstern, Markisen (storefacade.js)
  const T0 = 0.3;
  const facade = buildFacade({ scene, box, colliders, S, T0, brand: BRAND, inner, glassInside: glass });
  // Parkplätze: links und rechts neben dem Haus (Einfahrt von der Hauptstraße) und dahinter
  const LOTS = [[98, 25.2, S.x0 - 1.5, S.z1 + 1.5], [S.x1 + 1.5, 25.2, 190, S.z1 + 1.5], [98, S.z1 + 1.5, 190, S.z1 + 24]];
  const lineParts = [], hedge = [];
  for (const [x0, z0, x1, z1] of LOTS) {
    box(x0, 0, z0, x1, 0.02, z1, M.asphalt, { collide: false, cast: false });
    markBuilt(x0, z0, x1, z1);
    const wide = x1 - x0 > z1 - z0;
    if (wide) {   // Reihen entlang x (hinterer Parkplatz), Stellplätze 2,75 m
      for (const [za, zb] of [[z0 + 1, z0 + 6], [z1 - 6, z1 - 1]]) for (let x = x0 + 2; x <= x1 - 2; x += 2.75) lineParts.push(new THREE.BoxGeometry(0.12, 0.01, zb - za).translate(x, 0.025, (za + zb) / 2));
    } else {      // seitliche Parkplätze: Reihen entlang z, Fahrgasse in der Mitte
      for (const [xa, xb] of [[x0 + 1, x0 + 6], [x1 - 6, x1 - 1]]) for (let z = z0 + 4; z <= z1 - 1; z += 2.75) lineParts.push(new THREE.BoxGeometry(xb - xa, 0.01, 0.12).translate((xa + xb) / 2, 0.025, z));
    }
  }
  // niedrige Hecke zwischen Gehweg und seitlichen Parkplätzen (mit Einfahrt in der Mitte)
  for (const [x0, , x1] of LOTS.slice(0, 2)) {
    const cx = (x0 + x1) / 2;
    for (const [a, b] of [[x0, cx - 3.5], [cx + 3.5, x1]]) { hedge.push(colorize(new THREE.BoxGeometry(b - a, 0.9, 0.7).translate((a + b) / 2, 0.45, 25.6), 0x3f6b35)); colliders.push({ minX: a, maxX: b, minY: 0, maxY: 0.9, minZ: 25.25, maxZ: 25.95 }); }
  }
  scene.add(new THREE.Mesh(mergeGeometries(hedge), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })));
  const pl = new THREE.Mesh(mergeGeometries(lineParts.map((g) => colorize(g, 0xf2f2f2))), vcol); pl.receiveShadow = true; scene.add(pl);
  // Vorplatz zwischen Gehweg und Fassade
  box(S.x0 - 1.5, 0, 25.0, S.x1 + 1.5, 0.12, S.z0, M.paving, { cast: false });
  markBuilt(S.x0 - 1.5, 25.0, S.x1 + 1.5, S.z0); markBuilt(S.x0 - 0.5, S.z0, S.x1 + 0.5, S.z1 + 1);

  // ------------------------------------------------------------ Innenraum: Boden, Decke, Licht
  box(S.x0 + T0, 0, S.z0 + T0, S.x1 - T0, 0.05, S.z1 - T0, concrete, { cast: false });
  // Zwischendecke mit Treppenloch; oben heller Holzboden
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xe6dccb, roughness: 0.9 });
  const upTex = new THREE.CanvasTexture(planks(512, { tone: [200, 162, 118], rows: 8, segs: 2, seed: 77 }));
  upTex.colorSpace = THREE.SRGBColorSpace; upTex.anisotropy = 8;
  upTex.wrapS = upTex.wrapT = THREE.RepeatWrapping;
  const upFloor = new THREE.MeshStandardMaterial({ map: upTex, roughness: 0.45 });
  const holes = [[S.x0 + T0, S.z0 + T0, S.x1 - T0, STAIR.z0], [S.x0 + T0, STAIR.z1, S.x1 - T0, S.z1 - T0],
    [S.x0 + T0, STAIR.z0, STAIR.x0, STAIR.z1], [STAIR.x1, STAIR.z0, S.x1 - T0, STAIR.z1]];
  for (const [ax, az, bx, bz] of holes) {
    box(ax, SLAB, az, bx, UP - 0.01, bz, slabMat, { cast: false });
    const g = new THREE.PlaneGeometry(bx - ax, bz - az), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (ax + uv.getX(i) * (bx - ax)) / 2.4, (az + uv.getY(i) * (bz - az)) / 2.4);
    const m = new THREE.Mesh(g, upFloor); m.rotation.x = -Math.PI / 2; m.position.set((ax + bx) / 2, UP, (az + bz) / 2); m.receiveShadow = true;
    group.add(m);
  }
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(S.x1 - S.x0, S.z1 - S.z0), new THREE.MeshStandardMaterial({ color: 0x6a625a, roughness: 0.9 }));
  ceiling.rotation.x = Math.PI / 2; ceiling.position.set((S.x0 + S.x1) / 2, S.h - 0.02, (S.z0 + S.z1) / 2);
  group.add(ceiling);
  const structParts = [];
  for (let x = S.x0 + 5; x < S.x1; x += 8) {
    structParts.push(colorize(new THREE.BoxGeometry(0.3, 0.5, S.z1 - S.z0).translate(x, S.h - 0.3, (S.z0 + S.z1) / 2), 0x8a9096));
  }
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8ea, emissiveIntensity: 1.2 });
  const strips = [];
  for (let x = S.x0 + 6; x < S.x1 - 2; x += 4.6) for (let z = S.z0 + 4; z < S.z1 - 3; z += 8) {
    strips.push(new THREE.BoxGeometry(0.2, 0.04, 5).translate(x, UP + OG_H - 0.04, z + 2.5));            // Obergeschoss
    if (!(x > STAIR.x0 - 0.5 && x < STAIR.x1 + 0.5 && z + 5 > STAIR.z0 && z < STAIR.z1)) strips.push(new THREE.BoxGeometry(0.2, 0.06, 5).translate(x, SLAB - 0.05, z + 2.5));   // Erdgeschoss
  }
  group.add(new THREE.Mesh(mergeGeometries(strips), lightMat));
  // je zwei Lampen pro Geschoss (Punktlichter direkt in der Szene: Ein-/Ausblenden würde sonst alle Shader neu übersetzen)
  const qx = (S.x1 - S.x0) / 4, cz = (S.z0 + S.z1) / 2;
  for (const [x, y, z, k] of [[S.x0 + qx, 3.9, cz, 20], [S.x1 - qx, 3.9, cz, 20], [S.x0 + qx, UP + OG_H - 0.4, cz, 22], [S.x1 - qx, UP + OG_H - 0.4, cz, 22]]) {
    const l = new THREE.PointLight(0xffe9cf, k, 40, 1.2);
    l.position.set(x, y, z);
    scene.add(l);
  }

  group.add(new THREE.Mesh(mergeGeometries(structParts), vcol));
  // abgehängte Decke im Obergeschoss (gemütliche Raumhöhe, verdeckt Träger und Hallendach)
  const ogCeil = new THREE.Mesh(new THREE.PlaneGeometry(S.x1 - S.x0 - 2 * T0, S.z1 - S.z0 - 2 * T0), new THREE.MeshStandardMaterial({ color: 0xf6efe4, emissive: 0x3a332a, roughness: 0.95 }));
  ogCeil.rotation.x = Math.PI / 2; ogCeil.position.set((S.x0 + S.x1) / 2, UP + OG_H, (S.z0 + S.z1) / 2);
  group.add(ogCeil);

  // Standorte aller Artikel (für die Wegbeschreibung der Angestellten): Produkt-ID → {stand, look, place, detail}
  // Jedes Produkt steht genau einmal im Laden; „ID:Farbe“ nur dort, wo eine bestimmte Farbe ausgestellt ist.
  const where = new Map();
  const register = (p, v, stand, look, place, detail = '') => {
    const rec = { stand: new V3(stand.x, stand.y > 2 ? UP : 0.05, stand.z), look, place, detail };
    if (!where.has(p.id)) where.set(p.id, rec);
    if (v && !where.has(`${p.id}:${v.id}`)) where.set(`${p.id}:${v.id}`, rec);
  };

  // Gangschild: Nummer + Warengruppe, zweiseitig
  function aisleSign(x, y, z, no, title, subtitle) {
    const t = canvasTex(512, 160, (c, w, h) => {
      c.fillStyle = '#fffaf3'; c.fillRect(0, 0, w, h);
      c.fillStyle = BRAND; c.fillRect(0, 0, 130, h);
      c.fillStyle = '#ffffff'; c.font = 'bold 96px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(no, 65, h / 2 + 4);
      c.fillStyle = '#1d2b24'; c.textAlign = 'left';
      let fs = 48; c.font = `bold ${fs}px system-ui`;
      while (c.measureText(title).width > w - 165 && fs > 26) { fs -= 2; c.font = `bold ${fs}px system-ui`; }
      c.fillText(title, 150, 62);
      c.font = '26px system-ui'; c.fillStyle = '#4b5b55';
      let s = subtitle; while (c.measureText(s).width > w - 165 && s.length > 6) s = s.slice(0, -2);
      c.fillText(s === subtitle ? s : s + '…', 150, 118);
    });
    const sm = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.15 });
    for (const ry of [Math.PI, 0]) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.94), sm);
      s.position.set(x, y, z + (ry ? -0.01 : 0.01)); s.rotation.y = ry;
      group.add(s);
    }
    for (const dx of [-1.3, 1.3]) {
      const rodM = new THREE.Mesh(new THREE.BoxGeometry(0.02, SLAB - y - 0.47, 0.02), M.plinth);
      rodM.position.set(x + dx, (SLAB + y + 0.47) / 2, z); group.add(rodM);
    }
  }

  // ------------------------------------------------------------ Treppe ins Obergeschoss
  buildStairs();
  hangSign((STAIR.x0 + STAIR.x1) / 2 - 0.3, 3.45, STAIR.z0 - 1.2, '1. OG  ↑', 'Möbel · Sofas · Betten · Bad · Küche', false);

  // zweiseitiges Hängeschild in Markenfarbe
  function hangSign(x, y, z, title, subtitle, small) {
    const t = canvasTex(768, 200, (c, w, h) => {
      c.fillStyle = BRAND; c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = 'bold 92px system-ui, sans-serif'; c.fillText(title, w / 2, h * 0.38);
      c.font = '600 40px system-ui, sans-serif'; c.fillText(subtitle, w / 2, h * 0.8);
    });
    const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.2 });
    const w = small ? 3.0 : 3.6, h = w * 200 / 768;
    for (const ry of [0, Math.PI]) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      pl.position.set(x, y, z + (ry ? 0.01 : -0.01)); pl.rotation.y = ry; group.add(pl);
    }
    const top = y > UP ? UP + OG_H : SLAB;
    for (const dx of [-w / 2 + 0.2, w / 2 - 0.2]) {
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.02, top - y - h / 2, 0.02), M.plinth);
      rod.position.set(x + dx, (top + y + h / 2) / 2, z); group.add(rod);
    }
  }

  function buildStairs() {
    const { x0, x1, z0, run, rise, landing, steps } = STAIR, cx = (x0 + x1) / 2, W = x1 - x0;
    const oak = new THREE.MeshStandardMaterial({ color: 0xb98b5c, roughness: 0.42 });
    const whiteM = new THREE.MeshStandardMaterial({ color: 0xf2f0eb, roughness: 0.6 });
    const runnerM = new THREE.MeshStandardMaterial({ color: 0x7a2335, roughness: 0.95 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xc9a14a, metalness: 0.9, roughness: 0.28 });
    const glassM = new THREE.MeshStandardMaterial({ color: 0xd6ecf2, transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
    const half = 13, LY = 0.05 + half * rise;
    const zOf = (i) => z0 + i * run + (i >= half ? landing : 0);
    const bodies = [], treads = [], runners = [], metal = [], glass = [];
    for (let i = 0; i < steps; i++) {
      const top = 0.05 + (i + 1) * rise, za = zOf(i), zb = za + run + (i === half - 1 ? landing : 0);
      bodies.push(new THREE.BoxGeometry(W, top - 0.04, zb - za).translate(cx, (top - 0.04) / 2, (za + zb) / 2));
      treads.push(new THREE.BoxGeometry(W + 0.04, 0.04, zb - za + 0.03).translate(cx, top - 0.02, (za + zb) / 2 - 0.015));
      runners.push(new THREE.BoxGeometry(1.3, 0.01, zb - za + 0.035).translate(cx, top + 0.004, (za + zb) / 2 - 0.015));
      if (i < steps - 1) runners.push(new THREE.BoxGeometry(1.3, rise, 0.01).translate(cx, top + rise / 2, zb - 0.03));
      colliders.push({ minX: x0, maxX: x1, minY: 0, maxY: top, minZ: za, maxZ: zb });
      colliders.push({ minX: x0 - 0.1, maxX: x0, minY: 0, maxY: top + 1.0, minZ: za, maxZ: zb });
      colliders.push({ minX: x1, maxX: x1 + 0.1, minY: 0, maxY: top + 1.0, minZ: za, maxZ: zb });
    }
    // Glasgeländer + Messing-Handlauf (Treppenlauf, Podest, Treppenlauf)
    const segs = [[z0, 0.05 + rise * 0.5, z0 + half * run, LY], [z0 + half * run, LY, z0 + half * run + landing, LY], [z0 + half * run + landing, LY, STAIR.z1, UP]];
    const rodBetween = (a, b, r) => {
      const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 10);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      metal.push(g);
    };
    for (const sx of [x0 - 0.05, x1 + 0.05]) {
      for (const [za, ya, zb, yb] of segs) {
        const sh = new THREE.Shape([new THREE.Vector2(za, ya + 0.06), new THREE.Vector2(zb, yb + 0.06), new THREE.Vector2(zb, yb + 0.92), new THREE.Vector2(za, ya + 0.92)]);
        glass.push(new THREE.ShapeGeometry(sh).rotateY(-Math.PI / 2).translate(sx, 0, 0));
        rodBetween(new V3(sx, ya + 0.98, za), new V3(sx, yb + 0.98, zb), 0.025);
        rodBetween(new V3(sx, ya + 0.02, za), new V3(sx, ya + 0.98, za), 0.02);
      }
      rodBetween(new V3(sx, UP + 0.02, STAIR.z1), new V3(sx, UP + 0.98, STAIR.z1), 0.02);
      // Wange (seitliche Verkleidung) im Treppenprofil
      const prof = new THREE.Shape();
      prof.moveTo(z0, 0); prof.lineTo(z0, 0.05 + rise);
      for (let i = 0; i < steps; i++) { const top = 0.05 + (i + 1) * rise, za = zOf(i), zb = za + run + (i === half - 1 ? landing : 0); prof.lineTo(za, top); prof.lineTo(zb, top); }
      prof.lineTo(STAIR.z1, 0); prof.closePath();
      bodies.push(new THREE.ExtrudeGeometry(prof, { depth: 0.04, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(sx + 0.02, 0, 0));
    }
    // Geländer oben rund um das Treppenloch
    for (const [ax, az, bx, bz] of [[x0 - 0.05, z0, x0 - 0.05, STAIR.z1], [x1 + 0.05, z0, x1 + 0.05, STAIR.z1], [x0 - 0.05, z0 - 0.05, x1 + 0.05, z0 - 0.05]]) {
      const len = Math.hypot(bx - ax, bz - az);
      const g = new THREE.PlaneGeometry(len, 0.9);
      g.rotateY(ax === bx ? Math.PI / 2 : 0).translate((ax + bx) / 2, UP + 0.5, (az + bz) / 2);
      glass.push(g);
      rodBetween(new V3(ax, UP + 0.98, az), new V3(bx, UP + 0.98, bz), 0.025);
      for (let t = 0; t <= len + 0.01; t += len / Math.max(1, Math.round(len / 1.6))) {
        const px = ax + (bx - ax) * t / len, pz = az + (bz - az) * t / len;
        rodBetween(new V3(px, UP, pz), new V3(px, UP + 0.98, pz), 0.02);
      }
      colliders.push({ minX: Math.min(ax, bx) - 0.06, maxX: Math.max(ax, bx) + 0.06, minY: UP, maxY: UP + 1.05, minZ: Math.min(az, bz) - 0.06, maxZ: Math.max(az, bz) + 0.06 });
    }
    // Pflanzen am Treppenfuß
    const leaf = new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: 0.8 });
    const pot = new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: 0.5 });
    const leaves = [], pots = [];
    for (const px of [x0 - 0.8, x1 + 0.8]) {
      pots.push(new THREE.CylinderGeometry(0.32, 0.25, 0.6, 20).translate(px, 0.35, z0 - 0.2));
      metal.push(new THREE.CylinderGeometry(0.03, 0.04, 1.2, 8).translate(px, 1.2, z0 - 0.2));
      for (let k = 0; k < 7; k++) leaves.push(new THREE.IcosahedronGeometry(0.32 + (k % 3) * 0.06, 1).translate(px + Math.sin(k * 2.4) * 0.3, 1.75 + Math.cos(k * 1.7) * 0.25, z0 - 0.2 + Math.cos(k * 2.4) * 0.3));
      colliders.push({ minX: px - 0.33, maxX: px + 0.33, minY: 0, maxY: 1.0, minZ: z0 - 0.53, maxZ: z0 + 0.13 });
    }
    const toNI = (l) => l.map((g) => (g.index ? g.toNonIndexed() : g));
    for (const [list, m] of [[bodies, whiteM], [treads, oak], [runners, runnerM], [metal, brass], [glass, glassM], [leaves, leaf], [pots, pot]]) {
      const mesh = new THREE.Mesh(mergeGeometries(toNI(list).map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; })), m);
      mesh.receiveShadow = true; mesh.castShadow = m !== glassM;
      group.add(mesh);
    }
  }
  // ------------------------------------------------------------ Erdgeschoss: Ware je Produktklasse (storehall.js)
  // Ware je Geschoss in eigenen Gruppen: was man gerade nicht sehen kann, wird nicht gezeichnet
  const egGroup = new THREE.Group(), ogGroup = new THREE.Group();
  group.add(egGroup, ogGroup);
  const EC = (facade.entrance.x0 + facade.entrance.x1) / 2;
  const L = { MX0: EC - 4.0, MX1: EC + 4.0, front: S.z0 + T0 + 4.4, stair: STAIR, windows: facade.windows, entrance: facade.entrance };
  const hall = buildHall({ scene, group: egGroup, pick, colliders, register, queue, brand: BRAND, S, T0, hangSign, aisleSign, L });
  console.info('Erdgeschoss:', JSON.stringify(hall.stats));

  // ------------------------------------------------------------ Eingangsbereich: Info-Theke, Wagen, Schilder
  // Info-Theke: Ring mit Durchgang nach hinten, innen steht die Angestellte
  const DESK = new V3(EC + 4.1, 0.05, S.z0 + 2.9);          // rechts neben dem Eingang
  const ringShape = (r0, r1) => {
    const s = new THREE.Shape(), a0 = -Math.PI / 4, a1 = Math.PI * 1.25;   // offen nach hinten (+z)
    s.absarc(0, 0, r1, a0, a1, false);
    s.absarc(0, 0, r0, a1, a0, true);
    return s;
  };
  const ringGeo = (r0, r1, h) => new THREE.ExtrudeGeometry(ringShape(r0, r1), { depth: h, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2);
  const counter = new THREE.Mesh(ringGeo(0.95, 1.4, 1.0), new THREE.MeshStandardMaterial({ color: 0xc8352a, roughness: 0.5 }));
  counter.position.copy(DESK); counter.receiveShadow = true; group.add(counter);
  const counterTop = new THREE.Mesh(ringGeo(0.88, 1.5, 0.05), new THREE.MeshStandardMaterial({ color: 0xd8c3a0, roughness: 0.45 }));
  counterTop.position.set(DESK.x, DESK.y + 1.0, DESK.z); group.add(counterTop);
  const stripe = new THREE.Mesh(ringGeo(1.4, 1.41, 0.12), new THREE.MeshStandardMaterial({ color: 0xd9b26a, roughness: 0.4, metalness: 0.5 }));
  stripe.position.set(DESK.x, DESK.y + 0.7, DESK.z); group.add(stripe);
  // Bildschirm (zur Angestellten gedreht)
  box(DESK.x + 1.12, 1.1, DESK.z - 0.28, DESK.x + 1.17, 1.4, DESK.z + 0.28, new THREE.MeshStandardMaterial({ color: 0x15181c, emissive: 0x1a3a5a, emissiveIntensity: 0.5 }), { collide: false });
  colliders.push({ minX: DESK.x - 1.5, maxX: DESK.x + 1.5, minY: 0, maxY: 1.1, minZ: DESK.z - 1.5, maxZ: DESK.z + 1.5 });
  const infoSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.6), new THREE.MeshStandardMaterial({
    map: canvasTex(512, 140, (x, w, h) => { x.fillStyle = '#c8352a'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = 'bold 72px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ⓘ Information', w / 2, h / 2); }),
  }));
  infoSign.position.set(DESK.x, 3.2, DESK.z); infoSign.rotation.y = Math.PI; group.add(infoSign);
  const infoSign2 = infoSign.clone(); infoSign2.rotation.y = 0; infoSign2.position.z += 0.01; group.add(infoSign2);
  const welcome = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.2), new THREE.MeshStandardMaterial({
    map: canvasTex(1024, 140, (x, w, h) => { x.fillStyle = '#f7efe4'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8352a'; x.fillRect(0, h - 10, w, 10); x.fillStyle = '#8a221b'; x.font = 'italic bold 50px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; { const t = 'Willkommen im Möbelhaus Heimelig! Heute ist alles gratis.'; let fs = 50; while (fs > 20 && x.measureText(t).width > w - 40) { fs -= 2; x.font = `italic bold ${fs}px Georgia, serif`; } x.fillText(t, w / 2, h / 2); } }),
    roughness: 0.8,
  }));
  welcome.material.emissive.set(0xffffff); welcome.material.emissiveMap = welcome.material.map; welcome.material.emissiveIntensity = 0.45;
  welcome.position.set(EC, 4.0, L.front + 1.0); welcome.scale.setScalar(0.75); welcome.rotation.y = Math.PI; group.add(welcome);
  const welcome2 = welcome.clone(); welcome2.rotation.y = 0; welcome2.position.z += 0.01; group.add(welcome2);
  // Einkaufswagen
  const cartParts = [];
  for (let i = 0; i < 5; i++) {
    const x = EC - 5.1 + i * 0.25, z = S.z0 + 1.6;
    cartParts.push(colorize(new THREE.BoxGeometry(0.55, 0.45, 0.8).translate(x, 0.7, z), 0xb8bec4));
    cartParts.push(colorize(new THREE.BoxGeometry(0.6, 0.04, 0.04).translate(x, 1.05, z + 0.45), 0xc8352a));
  }
  group.add(new THREE.Mesh(mergeGeometries(cartParts), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.35, transparent: true, opacity: 0.85 })));
  colliders.push({ minX: EC - 5.5, maxX: EC - 3.7, minY: 0, maxY: 1.1, minZ: S.z0 + 1.1, maxZ: S.z0 + 2.1 });

  // ------------------------------------------------------------ Obergeschoss: Wohnräume (showroom.js)
  // Flur in der Mitte (dort kommt die Treppe an), davor und dahinter abgetrennte Räume mit großem Durchgang
  const area = { x0: S.x0 + T0, x1: S.x1 - T0, z0: S.z0 + T0, z1: S.z1 - T0 };
  const upstairs = buildUpstairs({ group: ogGroup, pick, colliders, register, queue, base: UP, brand: BRAND, area, stair: STAIR, height: OG_H });
  const showroom = upstairs.stats;
  console.info('Obergeschoss:', JSON.stringify(showroom));
  // Schild oben an der Treppe
  hangSign(STAIR.x0 - 2.6, UP + 2.55, STAIR.z1 + 0.9, 'Möbel', 'Kojen · Kommoden · Tische · Stühle · Bad', true);

  // ------------------------------------------------------------ Standplätze prüfen: liegt einer in einem Hindernis, rückt er zur nächsten freien Stelle
  {
    const floorsY = [0.05, UP], hole = [STAIR.x0 - 0.6, STAIR.z0 - 0.6, STAIR.x1 + 0.6, STAIR.z1 + 0.05];
    const ix0 = S.x0 + T0 + 0.5, ix1 = S.x1 - T0 - 0.5, iz0 = S.z0 + T0 + 0.5, iz1 = S.z1 - T0 - 0.5;
    const seen = new Set();
    let moved = 0;
    for (const rec of where.values()) {
      if (seen.has(rec)) continue; seen.add(rec);
      const s = rec.stand, y = floorsY[s.y > 2.5 ? 1 : 0];
      const near = colliders.filter((c) => c.maxY > y + 0.25 && c.minY < y + 1.6 && c.maxX > s.x - 4 && c.minX < s.x + 4 && c.maxZ > s.z - 4 && c.minZ < s.z + 4);
      const bad = (x, z) => x < ix0 || x > ix1 || z < iz0 || z > iz1 || (y > 2.5 && x > hole[0] && x < hole[2] && z > hole[1] && z < hole[3]) ||
        near.some((c) => x > c.minX - 0.5 && x < c.maxX + 0.5 && z > c.minZ - 0.5 && z < c.maxZ + 0.5);
      if (!bad(s.x, s.z)) continue;
      let best = null, bd = Infinity;
      for (let r = 0.2; r <= 3.0 && !best; r += 0.2) for (let a = 0; a < 32; a++) {
        const x = s.x + Math.cos(a / 32 * Math.PI * 2) * r, z = s.z + Math.sin(a / 32 * Math.PI * 2) * r;
        if (bad(x, z)) continue;
        const d = Math.hypot(x - rec.look.x, z - rec.look.z);
        if (d < bd) { bd = d; best = [x, z]; }
      }
      if (best) { s.x = best[0]; s.z = best[1]; moved++; }
    }
    if (moved) console.info('Standplätze verschoben:', moved);
  }

  // ------------------------------------------------------------ Laufzeit
  let atlasTimer = 0;
  const _dir = new V3();
  const inside = (x, z) => x > S.x0 && x < S.x1 && z > S.z0 && z < S.z1;
  function update(dt, camera, playerPos) {
    // Texturen nach und nach erzeugen; schneller, wenn man in der Nähe ist
    const MXC = (S.x0 + S.x1) / 2, MZC = (S.z0 + S.z1) / 2;
    const near = Math.hypot(playerPos.x - MXC, playerPos.z - MZC) < 90;
    const budget = inside(playerPos.x, playerPos.z) ? 16 : near ? 10 : 3, t0 = performance.now();
    while (queue.length && performance.now() - t0 < budget) queue.shift()();
    atlasTimer -= dt;
    if (atlasTimer <= 0) { hall.flush(); upstairs.flush(); atlasTimer = 0.5; }
    const c = camera.position, d = Math.hypot(c.x - MXC, c.z - MZC);
    group.visible = d < 160;
    // durchs Treppenloch sieht man das andere Geschoss; von außen nur das Erdgeschoss (durch die Schaufenster)
    // (oben nur direkt am Treppenloch oder mit Blick dorthin, sonst wird unnötig das ganze Erdgeschoss mitgezeichnet)
    const nearHole = (m) => c.x > STAIR.x0 - m && c.x < STAIR.x1 + m && c.z > STAIR.z0 - m && c.z < STAIR.z1 + m;
    let hole = nearHole(c.y > SLAB ? 1.0 : 6);
    if (!hole && c.y > SLAB && nearHole(5)) {
      camera.getWorldDirection(_dir);
      const hx = (STAIR.x0 + STAIR.x1) / 2 - c.x, hz = (STAIR.z0 + STAIR.z1) / 2 - c.z, hl = Math.hypot(hx, hz) || 1;
      hole = (_dir.x * hx + _dir.z * hz) / hl > 0.35 || _dir.y < -0.5;
    }
    const ins = inside(c.x, c.z);
    egGroup.visible = ins ? c.y < SLAB + 0.3 || hole : d < 75;
    if (egGroup.visible) hall.cull(c);
    if (ins) upstairs.cull(c);
    ogGroup.visible = ins && (c.y > SLAB - 0.3 || hole);
  }

  const stairCx = (STAIR.x0 + STAIR.x1) / 2, landingY = 0.05 + 13 * STAIR.rise, landingZ = STAIR.z0 + 13 * STAIR.run;
  return {
    pick, inside, update, queue, where, desk: DESK, group, bounds: S, showroom,
    // Spiegelflächen an der Spiegelwand (mesh.name === 'mirrorSurface'): main.js macht daraus echte Spiegel
    mirrorSurfaces: hall.mirrorSurfaces,
    placeAt: (x, z, y = 0) => (inside(x, z) ? (y > 2.5 ? 'Möbelhaus Heimelig · 1. OG Möbel' : 'Möbelhaus Heimelig') : null),
    // für die Wegbeschreibung: Geschosse und Treppe
    floors: [{ y: 0.05, blocked: [] }, { y: UP, blocked: [[STAIR.x0 - 0.1, STAIR.z0 - 0.1, STAIR.x1 + 0.1, STAIR.z1 - 0.05]] }],
    stairs: {
      x0: STAIR.x0, x1: STAIR.x1, z0: STAIR.z0, z1: STAIR.z1,
      // Oberkante der Stufe an einer Stelle (oder null, wenn nicht auf der Treppe)
      topAt(x, z) {
        if (x < STAIR.x0 || x > STAIR.x1 || z < STAIR.z0 || z > STAIR.z1) return null;
        const l = z - STAIR.z0, f1 = 13 * STAIR.run;
        const i = l < f1 ? Math.floor(l / STAIR.run) : l < f1 + STAIR.landing ? 12 : 13 + Math.floor((l - f1 - STAIR.landing) / STAIR.run);
        return 0.05 + (Math.min(i, STAIR.steps - 1) + 1) * STAIR.rise;
      },
      path: [new V3(stairCx, 0.05, STAIR.z0 - 0.8), new V3(stairCx, 0.05 + STAIR.rise, STAIR.z0 + 0.15), new V3(stairCx, landingY, landingZ - 0.15),
        new V3(stairCx, landingY, landingZ + STAIR.landing * 0.5), new V3(stairCx, landingY + STAIR.rise, landingZ + STAIR.landing + 0.15),
        new V3(stairCx, UP, STAIR.z1 - 0.15), new V3(stairCx, UP, STAIR.z1 + 0.9)],
    },
  };
}
