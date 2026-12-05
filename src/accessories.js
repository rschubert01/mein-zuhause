// Accessoires für Outfits (Goth): Nietengürtel tief auf der Hüfte, Ketten, Nieten-Halsband, Nieten-Armbänder.
// Die Teile werden in der Ruhestellung an die echte Körperform angepasst (Hose, Hals, Unterarm vermessen)
// und dann an die passenden Knochen gehängt – so gehen sie beim Laufen mit.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getEnvironment } from './models.js';

const BINS = 48;
const _v = new THREE.Vector3();

// Punkte eines (gehäuteten) Meshes in Modell-Koordinaten (Ruhestellung)
function meshPoints(model, name) {
  const root = model.getObjectByName(name);
  let mesh = null;
  root?.traverse((o) => { if (!mesh && o.isSkinnedMesh) mesh = o; });
  if (!mesh) return [];
  const pos = mesh.geometry.attributes.position, out = [];
  for (let i = 0; i < pos.count; i++) {
    mesh.getVertexPosition(i, _v);
    mesh.applyBoneTransform(i, _v);
    mesh.localToWorld(_v);
    model.worldToLocal(_v);
    out.push(_v.clone());
  }
  return out;
}

// Umriss in einer waagrechten Scheibe: Radius je Winkel (Winkel 0 = vorn/+z, π/2 = links/+x)
function contour(points, y0, y1, filter = () => true) {
  const sel = points.filter((p) => p.y >= y0 && p.y <= y1 && filter(p));
  const cx = sel.reduce((a, p) => a + p.x, 0) / sel.length, cz = sel.reduce((a, p) => a + p.z, 0) / sel.length;
  const r = new Array(BINS).fill(0);
  for (const p of sel) {
    const a = Math.atan2(p.x - cx, p.z - cz);
    const i = ((Math.round((a / (Math.PI * 2)) * BINS) % BINS) + BINS) % BINS;
    r[i] = Math.max(r[i], Math.hypot(p.x - cx, p.z - cz));
  }
  // Lücken füllen und glätten
  for (let pass = 0; pass < BINS; pass++) for (let i = 0; i < BINS; i++) if (!r[i]) r[i] = r[(i + BINS - 1) % BINS] || r[(i + 1) % BINS];
  const s = r.map((_, i) => Math.max(r[i], (r[(i + BINS - 1) % BINS] + r[i] * 2 + r[(i + 1) % BINS]) / 4));
  return { cx, cz, r: s, at: (a) => { const f = ((a / (Math.PI * 2)) * BINS % BINS + BINS) % BINS, i = Math.floor(f), t = f - i; return s[i] * (1 - t) + s[(i + 1) % BINS] * t; } };
}

// Band um einen Umriss (Außenseite + Ober-/Unterkante)
function band(c, y0, y1, off, thick = 0.004) {
  const pos = [], idx = [];
  const ring = (y, extra) => { for (let i = 0; i <= BINS; i++) { const a = (i / BINS) * Math.PI * 2, r = c.at(a) + off + extra; pos.push(c.cx + Math.sin(a) * r, y, c.cz + Math.cos(a) * r); } };
  ring(y0, -thick); ring(y0, 0); ring(y1, 0); ring(y1, -thick);
  const W = BINS + 1;
  for (let k = 0; k < 3; k++) for (let i = 0; i < BINS; i++) {
    const a = k * W + i, b = a + 1, c2 = a + W, d = c2 + 1;
    idx.push(a, b, d, a, d, c2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Niete (Pyramide) an Stelle p, Spitze zeigt nach außen (n)
const UP = new THREE.Vector3(0, 1, 0);
function stud(p, n, size = 0.0055) {
  const g = new THREE.ConeGeometry(size, size * 1.1, 4);
  g.rotateY(Math.PI / 4);
  g.translate(0, size * 0.55, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, n));
  g.translate(p.x, p.y, p.z);
  return g;
}
function bandPoint(c, a, y, off) {
  const r = c.at(a) + off;
  return { p: new THREE.Vector3(c.cx + Math.sin(a) * r, y, c.cz + Math.cos(a) * r), n: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)) };
}

// Kette entlang einer Kurve: abwechselnd gedrehte, längliche Glieder
function chain(curve, link = 0.011) {
  const len = curve.getLength(), n = Math.max(2, Math.floor(len / link)), parts = [];
  const t = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const p = curve.getPointAt(u);
    curve.getTangentAt(u, t).normalize();
    side.crossVectors(t, UP);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    up.crossVectors(side, t).normalize();
    // Glied liegt in der Ebene (t, side) bzw. (t, up), abwechselnd
    const a = i % 2 ? side : up, b = i % 2 ? up : side;
    m.makeBasis(t, a, b).setPosition(p);
    const g = new THREE.TorusGeometry(0.0042, 0.0012, 4, 10);
    g.scale(1.45, 1, 1);
    g.applyMatrix4(m);
    parts.push(g);
  }
  return mergeGeometries(parts);
}

// Teil (in Modell-Koordinaten gebaut) an einen Knochen hängen, ohne dass es springt
function hang(model, boneName, mesh) {
  const bone = model.getObjectByName(boneName);
  model.add(mesh);
  mesh.updateMatrixWorld(true);
  (bone || model).attach(mesh);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
}

export function addAccessories(model, list) {
  model.updateMatrixWorld(true);
  const env = getEnvironment();
  const leather = new THREE.MeshStandardMaterial({ color: 0x121115, roughness: 0.42, metalness: 0, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ color: 0xdfe2e8, roughness: 0.22, metalness: 1, envMap: env, envMapIntensity: 1.3 });
  const body = list.some((x) => x === 'choker' || x === 'cuffs') ? meshPoints(model, 'Body') : [];

  if (list.includes('belt')) {
    // tief auf der Hüfte, unter dem T-Shirt-Saum
    const jeans = meshPoints(model, 'Jeans');
    const y0 = 0.895, y1 = 0.932, c = contour(jeans, y0 - 0.01, y1 + 0.01);
    hang(model, 'pelvis', new THREE.Mesh(band(c, y0, y1, 0.006), leather));
    const studs = [];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.22) continue;   // Platz für die Schnalle
      const { p, n } = bandPoint(c, a, (y0 + y1) / 2, 0.006);
      studs.push(stud(p, n));
    }
    // Schnalle vorn: Rahmen aus vier Stäben
    const f = bandPoint(c, 0, (y0 + y1) / 2, 0.009), w = 0.046, h = 0.034, b = 0.005;
    for (const [sx, sy, px, py] of [[w, b, 0, h / 2], [w, b, 0, -h / 2], [b, h, w / 2, 0], [b, h, -w / 2, 0], [b * 0.6, h * 0.9, -0.004, 0]]) {
      const g = new THREE.BoxGeometry(sx, sy, 0.004);
      g.translate(f.p.x + px, f.p.y + py, f.p.z);
      studs.push(g);
    }
    // Ketten: links von vorn nach hinten durchhängend, etwas abstehend
    const yb = y0 + 0.004;
    for (const [a0, a1, sag, out] of list.includes('chains') ? [[0.75, 2.05, 0.085, 0.022], [0.95, 1.85, 0.135, 0.03]] : []) {
      const A = bandPoint(c, a0, yb, 0.008).p, B = bandPoint(c, a1, yb, 0.008).p;
      const M = bandPoint(c, (a0 + a1) / 2, yb - sag, 0.008 + out).p;
      const Q1 = bandPoint(c, a0 + (a1 - a0) * 0.25, yb - sag * 0.75, 0.008 + out * 0.8).p;
      const Q3 = bandPoint(c, a0 + (a1 - a0) * 0.75, yb - sag * 0.75, 0.008 + out * 0.8).p;
      studs.push(chain(new THREE.CatmullRomCurve3([A, Q1, M, Q3, B])));
    }
    hang(model, 'pelvis', new THREE.Mesh(mergeGeometries(studs.map((g) => g.index ? g.toNonIndexed() : g)), metal));
  }

  if (list.includes('choker')) {
    const y0 = 1.462, y1 = 1.486, c = contour(body, y0 - 0.006, y1 + 0.006, (p) => Math.abs(p.x) < 0.08);
    hang(model, 'neck_01', new THREE.Mesh(band(c, y0, y1, 0.003, 0.003), leather));
    const parts = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.9) continue;     // hinten unter den Haaren keine
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.15) continue;    // vorn hängt der Ring
      const { p, n } = bandPoint(c, a, (y0 + y1) / 2, 0.003);
      parts.push(stud(p, n, 0.0035));
    }
    const f = bandPoint(c, 0, y0 - 0.006, 0.006);
    const ring = new THREE.TorusGeometry(0.0085, 0.0017, 6, 18);
    ring.translate(f.p.x, f.p.y, f.p.z);
    parts.push(ring);
    hang(model, 'neck_01', new THREE.Mesh(mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g)), metal));
  }

  if (list.includes('cuffs')) {
    for (const side of ['l', 'r']) {
      const elbow = model.getObjectByName('lowerarm_' + side), hand = model.getObjectByName('hand_' + side);
      if (!elbow || !hand) continue;
      const e = model.worldToLocal(elbow.getWorldPosition(new THREE.Vector3()));
      const h = model.worldToLocal(hand.getWorldPosition(new THREE.Vector3()));
      const axis = h.clone().sub(e).normalize();
      const center = h.clone().addScaledVector(axis, -0.045);
      // Radius des Unterarms an dieser Stelle
      let r = 0.025;
      for (const p of body) {
        const d = p.clone().sub(center), along = d.dot(axis);
        if (Math.abs(along) < 0.02) { const radial = d.addScaledVector(axis, -along).length(); if (radial < 0.06) r = Math.max(r, radial); }
      }
      const q = new THREE.Quaternion().setFromUnitVectors(UP, axis);
      const cuff = new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.05, 20, 1, true);
      cuff.applyQuaternion(q); cuff.translate(center.x, center.y, center.z);
      hang(model, 'lowerarm_' + side, new THREE.Mesh(cuff, leather));
      const parts = [];
      for (const row of [-0.012, 0.012]) for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + (row > 0 ? Math.PI / 10 : 0);
        const n = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).applyQuaternion(q);
        const p = center.clone().addScaledVector(axis, row).addScaledVector(n, r + 0.004);
        parts.push(stud(p, n, 0.0045));
      }
      hang(model, 'lowerarm_' + side, new THREE.Mesh(mergeGeometries(parts.map((g) => g.toNonIndexed())), metal));
    }
  }
}
