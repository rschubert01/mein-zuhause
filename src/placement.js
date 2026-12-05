// Aufstellen, Verschieben und Wegräumen von Objekten (Möbel, Deko, Spiegel, Gardinen …) im Haus.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { createObject } from './objects.js';
import { parseKey } from './products.js';
import { FLOORS, floorOf } from './interior.js';

// Bodenhöhe (Oberkante Belag) und Decke der Etage, in der ein Punkt liegt
const floorY = (y) => FLOORS[floorOf(y + 0.3)].y + 0.004;
const ceilAt = (y) => FLOORS[floorOf(y + 0.3)].ceil;
const _v2 = new THREE.Vector3();
const _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

export function placedRoot(obj) {
  for (let o = obj; o; o = o.parent) if (o.userData && o.userData.placed) return o;
  return null;
}
function worldYaw(o) { o.getWorldQuaternion(_q); return _e.setFromQuaternion(_q, 'YXZ').y; }
function footprint(x, z, ry, w, d) {
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
  const hw = c * w / 2 + s * d / 2, hd = s * w / 2 + c * d / 2;
  return { minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd };
}
const round = (v, step) => Math.round(v / step) * step;

// ---- Kollisionsprofil: die tatsächliche Form eines Möbels in Höhenschichten (je 20 cm) als lokale
// Rechtecke. So steht eine Stehlampe dicht an einer Kommode (Schirm schwebt darüber) und ein Hocker
// passt unter eine Tischkante. Geprüft wird gedreht (keine aufgeblähten Achsen-Rechtecke).
const BAND = 0.2, TOL_OBJ = 0.035, TOL_STATIC = 0.04;
const _m4 = new THREE.Matrix4(), _bb = new THREE.Box3();
function computeProfile(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const boxes = [];
  const walk = (o) => {
    if (o !== root && o.userData?.placed) return;            // daraufgestellte Deko gehört nicht dazu
    if (o.isMesh && o.geometry && !o.isReflector) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      boxes.push(_bb.copy(o.geometry.boundingBox).applyMatrix4(_m4.multiplyMatrices(inv, o.matrixWorld)).clone());
    }
    for (const c of o.children) walk(c);
  };
  walk(root);
  let top = 0;
  for (const b of boxes) top = Math.max(top, b.max.y);
  const bands = [];
  for (let y = 0; y < top; y += BAND) {
    let r = null;
    for (const b of boxes) {
      if (b.max.y <= y + 0.01 || b.min.y >= y + BAND - 0.01) continue;
      if (!r) r = { y0: y, y1: Math.min(top, y + BAND), x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z };
      else { r.x0 = Math.min(r.x0, b.min.x); r.x1 = Math.max(r.x1, b.max.x); r.z0 = Math.min(r.z0, b.min.z); r.z1 = Math.max(r.z1, b.max.z); }
    }
    if (r) bands.push(r);
  }
  // Radius für die Grobprüfung
  let rad = 0;
  for (const b of bands) rad = Math.max(rad, Math.hypot(Math.max(-b.x0, b.x1), Math.max(-b.z0, b.z1)));
  return { bands, rad };
}
// Rechteck in Weltkoordinaten (Mitte, Halbachsen, Drehung) für einen Profil-Streifen
function bandRect(b, x, z, ry, tol) {
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, c = Math.cos(ry), s = Math.sin(ry);
  return { x: x + cx * c + cz * s, z: z - cx * s + cz * c, hx: Math.max(0.005, (b.x1 - b.x0) / 2 - tol), hz: Math.max(0.005, (b.z1 - b.z0) / 2 - tol), ry };
}
// Trennachsen-Test zweier gedrehter Rechtecke
function rectsOverlap(a, b) {
  for (const ry of [a.ry, b.ry]) {
    const c = Math.cos(ry), s = Math.sin(ry);
    for (const [ux, uz] of [[c, -s], [s, c]]) {
      const proj = (r) => {
        const rc = Math.cos(r.ry), rs = Math.sin(r.ry);
        return r.hx * Math.abs(rc * ux - rs * uz) + r.hz * Math.abs(rs * ux + rc * uz);
      };
      const d = Math.abs((b.x - a.x) * ux + (b.z - a.z) * uz);
      if (d >= proj(a) + proj(b)) return false;
    }
  }
  return true;
}

export class Placement {
  constructor(world, house, hooks) {
    this.world = world;
    this.house = house;   // { surfaces, placed } aus dem Spielstand
    this.hooks = hooks;   // { onMirror(reflector), scene }
    this.group = new THREE.Group();
    world.houseGroup.add(this.group);
    this.objects = new Map();
    this.ghost = null;
    this.ghostKey = '';
  }

  // ------------------------------------------------------------ Laden / Erzeugen
  restore() {
    const list = [...this.house.placed], done = new Set();
    for (let guard = 0; list.length && guard < 5000; guard++) {
      const i = list.findIndex((o) => !o.parent || done.has(o.parent));
      if (i < 0) break;
      const rec = list.splice(i, 1)[0];
      this.spawn(rec);
      done.add(rec.uid);
    }
  }

  spawn(rec) {
    const { p, variant } = parseKey(rec.key);
    const o = createObject(p, variant, { width: rec.w, top: rec.top, depth: rec.depth });
    o.userData.placed = rec;
    o.userData.product = p;
    o.userData.variant = variant;
    const parent = rec.parent ? this.objects.get(rec.parent) : null;
    (parent || this.group).add(o);
    o.position.set(rec.x, rec.y, rec.z);
    o.rotation.y = rec.ry;
    o.updateMatrixWorld(true);
    this.realMirrors(o);
    this.objects.set(rec.uid, o);
    this.addCollider(o);
    if (rec.opening) this.frameOf(rec.opening, false);
    if (rec.lamp) this.hangLamp(rec.lamp, o);
    return o;
  }

  // Deckenleuchte ersetzt die Standardlampe des Raums: Standardlampe ausblenden, Licht in die neue Leuchte
  hangLamp(id, o) {
    const l = (this.world.lamps || []).find((x) => x.id === id);
    if (!l) return null;
    if (l.fixture) l.fixture.visible = !o;
    if (l.light) {
      if (l.baseY === undefined) l.baseY = l.light.position.y;
      l.light.position.y = o ? l.ceilY + (o.userData.lightY ?? -0.45) : l.baseY;
    }
    return l;
  }

  // fest eingebaute Zarge einer Türöffnung ein-/ausblenden (gekaufte Türen bringen ihre eigene mit)
  frameOf(id, visible) {
    const op = this.world.openings.find((o) => o.id === id);
    if (op?.frame) op.frame.visible = visible;
    return op;
  }

  // Spiegelflächen im Haus spiegeln wirklich (auch die Spielfigur)
  realMirrors(o, size = 1024) {
    const found = [];
    o.traverse((m) => { if (m.name === 'mirrorSurface') found.push(m); });
    for (const m of found) {
      const r = new Reflector(m.geometry, { textureWidth: size, textureHeight: size, clipBias: 0.003, color: 0xdfe4e6 });
      r.position.copy(m.position); r.rotation.copy(m.rotation); r.scale.copy(m.scale);
      m.parent.add(r);
      this.hooks.onMirror(r, m);   // nur der nächste Spiegel spiegelt; sonst bleibt die Originalfläche sichtbar
    }
  }

  addCollider(o) {
    const p = o.userData.product;
    if (p.place !== 'floor' || o.parent !== this.group) return;
    const f = footprint(o.position.x, o.position.z, o.rotation.y, o.userData.w * 0.92, o.userData.d * 0.92);
    const c = { ...f, minY: o.position.y - 0.05, maxY: o.position.y + Math.max(0.5, o.userData.h), placed: true };
    o.userData.collider = c;
    this.world.colliders.push(c);
  }
  removeCollider(o) {
    const c = o.userData.collider;
    if (!c) return;
    const i = this.world.colliders.indexOf(c);
    if (i >= 0) this.world.colliders.splice(i, 1);
    o.userData.collider = null;
  }

  // ------------------------------------------------------------ Vorschau („Geist“)
  setGhost(p, variant, opts) {
    const key = `${p.id}:${variant.id}:${opts.width ?? ''}:${opts.top ?? ''}:${opts.depth ?? ''}`;
    if (this.ghost && this.ghostKey === key) return this.ghost;
    this.clearGhost();
    const g = createObject(p, variant, opts);
    g.traverse((m) => {
      if (!m.isMesh) return;
      m.material = m.material.clone();
      m.material.transparent = true;
      m.material.opacity = Math.min(m.material.opacity, 0.7);
      m.material.depthWrite = false;
      m.castShadow = false;
    });
    this.hooks.scene.add(g);
    this.ghost = g;
    this.ghostKey = key;
    return g;
  }
  clearGhost() {
    if (!this.ghost) return;
    this.ghost.removeFromParent();
    this.ghost.traverse((m) => { if (m.isMesh) m.material.dispose(); });
    this.ghost = null;
    this.ghostKey = '';
  }
  tintGhost(ok) {
    if (!this.ghost) return;
    this.ghost.traverse((m) => { if (m.isMesh && m.material.emissive) m.material.emissive.setHex(ok ? 0x000000 : 0x7a0000); });
  }

  // ------------------------------------------------------------ Position bestimmen
  // hits: Raycast-Treffer (sortiert). Gibt { ok, reason, pos (Welt), ry, parent, opts } zurück.
  // allHits: alle Treffer inkl. Glas; rayDir: Blickrichtung
  computePose(allHits, p, ry, moving = null, ray = null) {
    const rayDir = ray?.direction;
    const usable = allHits.filter((x) => !(moving && placedRoot(x.object) && isInside(placedRoot(x.object), moving)));
    const hits = usable.filter((x) => { const m = x.object.material; return !(m && !Array.isArray(m) && m.transparent); });
    if (p.place === 'rod') return this.curtainPose(usable, rayDir);
    if (p.place === 'curtain') return this.hangOnRod(this.curtainPose(usable, rayDir), moving);
    if (p.place === 'door') return this.doorPose(hits, moving, ray);
    if (p.place === 'ceiling') return (moving ? moving.userData : this.protoSize(p)).lightY === undefined ? this.ceilingPose(hits, ry) : this.lampPose(hits, moving, ray, ry);
    const h = hits[0];
    if (!h) return { ok: false, reason: 'Ziele auf eine Stelle im Haus.' };
    const surf = h.object.userData.surface;
    const root = placedRoot(h.object);
    _n.copy(h.face.normal).transformDirection(h.object.matrixWorld);
    const onFloor = surf?.kind === 'floor' || (root && root.userData.product.place === 'rug');
    const FY = floorY(h.point.y), CEIL = ceilAt(h.point.y);

    if (p.place === 'floor' || p.place === 'rug') {
      const proto = moving ? moving.userData : this.protoSize(p);
      let pos;
      let tucked = null;
      const aimTable = proto.chair && root && root.userData.tuckable;   // Stuhl: auch direkt auf den Tisch zielen
      if (onFloor || aimTable) {
        const y = p.place === 'rug' ? FY + 0.002 + this.rugCount(h.point) * 0.002 : FY;
        pos = new THREE.Vector3(h.point.x, y, h.point.z);
        if (proto.chair && (tucked = this.tuckChair(pos, proto))) { pos = tucked.pos; ry = tucked.ry; }
      } else if (p.place === 'floor' && surf?.kind === 'wall' && Math.abs(_n.y) < 0.3) {
        // auf eine Wand gezielt → direkt davor stellen, Vorderseite in den Raum
        ry = Math.atan2(_n.x, _n.z);
        const wy = surf.room?.y != null ? surf.room.y + 0.004 : FY;
        pos = new THREE.Vector3(h.point.x, wy, h.point.z).addScaledVector(_n.setY(0).normalize(), proto.d / 2 + 0.02);
      } else return { ok: false, reason: 'Das kommt auf den Boden.' };
      if (p.place === 'floor' && this.blocked(pos, ry, moving ? this.profileOf(moving) : this.protoProfile(p), moving, tucked?.table)) {
        return { ok: false, reason: 'Hier ist kein Platz.', pos, ry };
      }
      return { ok: true, pos, ry, parent: null, opts: {}, tucked: !!tucked };
    }

    if (p.place === 'top') {
      if (root && root.userData.top != null && _n.y > 0.6 && root.userData.product.place !== 'rug') {
        return { ok: true, pos: h.point.clone(), ry, parent: root, opts: {} };
      }
      if (onFloor) return { ok: true, pos: new THREE.Vector3(h.point.x, FY + (root ? 0.014 : 0), h.point.z), ry, parent: null, opts: {} };
      if (h.object.userData.sill && _n.y > 0.6) return { ok: true, pos: h.point.clone(), ry, parent: null, opts: {}, sill: true };
      return { ok: false, reason: 'Stell es auf ein Möbelstück, eine Fensterbank oder den Boden.' };
    }

    // Wandobjekte (Bilder, Spiegel, Wandleuchten …): frei über die ganze Wand verteilt, auch übereinander
    let wh = h, wsurf = surf;
    if (p.place === 'wall' && root && root.userData.product.place === 'wall') {
      // auf ein hängendes Bild gezielt → die Wand dahinter nehmen
      const behind = hits.find((x) => x.object.userData.surface?.kind === 'wall');
      if (behind) { wh = behind; wsurf = behind.object.userData.surface; _n.copy(behind.face.normal).transformDirection(behind.object.matrixWorld); }
    }
    if (wsurf?.kind !== 'wall' || Math.abs(_n.y) > 0.3) return { ok: false, reason: 'Das kommt an eine Wand.' };
    const wry = Math.atan2(_n.x, _n.z);
    if (p.place === 'wall') {
      const proto = moving ? moving.userData : this.protoSize(p);
      const pos = wh.point.clone().addScaledVector(_n, 0.004);
      const base = wsurf.room?.y ?? FY;
      pos.y = THREE.MathUtils.clamp(pos.y, base + proto.h / 2 + 0.12, (wsurf.room?.ceil ?? CEIL) - proto.h / 2 - 0.03);
      if (this.wallOverlap(pos, wry, proto, moving)) return { ok: false, reason: 'Da hängt schon etwas.', pos, ry: wry };
      return { ok: true, pos, ry: wry, parent: null, opts: {} };
    }
    return { ok: false, reason: 'Das kommt an eine Wand.' };
  }

  // Überlappt ein Wandobjekt (Mitte pos, Blickrichtung ry) ein anderes an derselben Wand?
  wallOverlap(pos, ry, proto, moving) {
    const tx = Math.cos(ry), tz = -Math.sin(ry);            // waagrechte Richtung entlang der Wand
    const w = proto.w ?? 0.4, hh = proto.h ?? 0.4;
    for (const o of this.objects.values()) {
      if (o === moving || o.userData.product.place !== 'wall' || !o.visible) continue;
      const q = o.getWorldPosition(_v2);
      const dry = Math.atan2(Math.sin(worldYaw(o) - ry), Math.cos(worldYaw(o) - ry));
      if (Math.abs(dry) > 0.2) continue;
      const nx = Math.sin(ry), nz = Math.cos(ry);
      if (Math.abs((q.x - pos.x) * nx + (q.z - pos.z) * nz) > 0.08) continue;   // andere Wand
      const along = Math.abs((q.x - pos.x) * tx + (q.z - pos.z) * tz), up = Math.abs(q.y - pos.y);
      if (along < (w + (o.userData.w ?? 0.4)) / 2 - 0.01 && up < (hh + (o.userData.h ?? 0.4)) / 2 - 0.01) return true;
    }
    return false;
  }

  // Gardinenstange / Vorhang: auf eine Wand oder direkt aufs Fenster zielen → am Fenster einrasten
  curtainPose(hits, rayDir) {
    for (const h of hits) {
      const surf = h.object.userData.surface;
      let axis, c, inward;
      if (surf?.kind === 'wall') {
        ({ axis, c, inward } = surf);
      } else {
        // Fensterglas oder -rahmen getroffen?
        const o = this.world.openings.find((w) => w.window && (w.axis === 'x'
          ? Math.abs(h.point.z - w.c) < 0.3 && h.point.x > w.a0 - 0.2 && h.point.x < w.a1 + 0.2
          : Math.abs(h.point.x - w.c) < 0.3 && h.point.z > w.a0 - 0.2 && h.point.z < w.a1 + 0.2) && h.point.y > w.y0 - 0.3 && h.point.y < w.y1 + 0.3);
        if (!o) { if (h.object.userData.surface || placedRoot(h.object)) break; continue; }
        axis = o.axis;
        const dirComp = rayDir ? (axis === 'x' ? rayDir.z : rayDir.x) : -1;
        inward = dirComp > 0 ? -1 : 1;                 // Vorhang hängt auf der Seite, von der man schaut
        c = o.c + inward * o.depth / 2;                 // Innenkante der Wand
      }
      const along = axis === 'x' ? h.point.x : h.point.z;
      let best = null, bestD = 1.6;
      for (const o of this.world.openings) {
        if (!o.window || o.axis !== axis || Math.abs(o.c - c) > 0.25 || o.floor !== floorOf(h.point.y + 0.3)) continue;
        const d = Math.abs((o.a0 + o.a1) / 2 - along);
        if (d < bestD) { best = o; bestD = d; }
      }
      const fl = floorOf(h.point.y + 0.3);
      const base = FLOORS[fl].y;   // Stange/Vorhang: Höhe relativ zum Boden der Etage
      let center = along, width = 1.6, top = 2.66;
      if (best) { center = (best.a0 + best.a1) / 2; width = round(best.a1 - best.a0 + 0.3, 0.05); top = round(Math.min(best.y1 + 0.14, FLOORS[fl].ceil - 0.12) - base, 0.01); }
      const n = axis === 'x' ? new THREE.Vector3(0, 0, inward) : new THREE.Vector3(inward, 0, 0);
      const pos = new THREE.Vector3(axis === 'x' ? center : c, base, axis === 'x' ? c : center).addScaledVector(n, 0.004);
      return { ok: true, pos, ry: Math.atan2(n.x, n.z), parent: null, opts: { width, top }, snapped: !!best };
    }
    return { ok: false, reason: 'Ziele auf ein Fenster oder eine Wand.' };
  }

  // Vorhänge hängen immer an einer Gardinenstange (übernehmen deren Breite/Höhe, wandern mit ihr)
  hangOnRod(pose, moving) {
    if (!pose.ok) return pose;
    let rod = null, best = Infinity;
    for (const o of this.objects.values()) {
      if (o.userData.product.place !== 'rod' || o.parent !== this.group) continue;
      const dyaw = Math.abs(Math.atan2(Math.sin(o.rotation.y - pose.ry), Math.cos(o.rotation.y - pose.ry)));
      const d = Math.hypot(o.position.x - pose.pos.x, o.position.z - pose.pos.z);
      if (dyaw < 0.1 && Math.abs(o.position.y - pose.pos.y) < 1 && d < Math.max(0.9, (o.userData.placed.w || 1.6) / 2) && d < best) { rod = o; best = d; }
    }
    if (!rod) return { ...pose, ok: false, reason: 'Häng zuerst eine Gardinenstange auf – der Vorhang kommt daran.' };
    const hanging = rod.children.filter((c) => c.userData.placed && c !== moving).length;
    if (hanging >= 2) return { ...pose, ok: false, reason: 'An dieser Stange hängen schon zwei Vorhänge.' };
    const n = new THREE.Vector3(Math.sin(rod.rotation.y), 0, Math.cos(rod.rotation.y));
    const rec = rod.userData.placed;
    return { ok: true, pos: rod.position.clone().addScaledVector(n, 0.035 * hanging), ry: rod.rotation.y, parent: rod, opts: { width: rec.w, top: rec.top }, snapped: true, rod: true };
  }

  // Hängedeko ohne Licht (z. B. Blumenampel): frei an jede Stelle der Decke
  ceilingPose(hits, ry) {
    const h = hits[0];
    const surf = h?.object.userData.surface;
    if (surf?.kind !== 'ceiling') return { ok: false, reason: 'Das kommt an die Decke.' };
    return { ok: true, pos: h.point.clone().setY(surf.room?.ceil ?? h.point.y), ry, parent: null, opts: {} };
  }

  // Deckenleuchte: an die Decke eines Raums zielen → rastet am Lampenanschluss des Raums ein
  lampPose(hits, moving, ray, ry = 0) {
    const lamps = this.world.lamps || [];
    if (!ray || !lamps.length) return { ok: false, reason: 'Ziele an die Decke eines Raums.' };
    const first = hits.find((h) => !(moving && isInside(h.object, moving)) && !(placedRoot(h.object)?.userData.product.place === 'ceiling'));
    let best = null, bestT = 9;
    for (const l of lamps) {
      if (ray.direction.y < 0.05) break;
      const t = (l.ceilY - ray.origin.y) / ray.direction.y;
      if (t < 0.2 || t > bestT || (first && first.distance < t - 0.4)) continue;
      const x = ray.origin.x + ray.direction.x * t, z = ray.origin.z + ray.direction.z * t;
      const rects = l.room?.rects || [];
      if (!rects.some(([x0, x1, z0, z1]) => x > x0 - 0.05 && x < x1 + 0.05 && z > z0 - 0.05 && z < z1 + 0.05)) continue;
      best = l; bestT = t;
    }
    if (!best) return { ok: false, reason: 'Ziele an die Decke eines Raums – die Leuchte kommt an den Lampenanschluss.' };
    const pos = new THREE.Vector3(best.x, best.ceilY, best.z);
    const taken = [...this.objects.values()].find((o) => o !== moving && o.userData.placed.lamp === best.id);
    if (taken) return { ok: false, reason: 'Hier hängt schon eine Leuchte – nimm sie erst ab (anklicken, Entf).', pos, ry: 0 };
    return { ok: true, pos, ry, parent: null, opts: {}, lamp: best.id };
  }

  // Tür: auf eine Türöffnung (Innenwand) zielen → passt sich Breite, Höhe und Wandstärke an
  doorPose(hits, moving, ray) {
    if (!ray) return { ok: false, reason: 'Ziele auf eine Türöffnung im Haus.' };
    const first = hits.find((h) => !h.object.userData.doorFrame && !(moving && isInside(h.object, moving)));
    let best = null, bestT = 6;
    for (const o of this.world.openings) {
      if (!o.interior) continue;
      const d = o.axis === 'x' ? ray.direction.z : ray.direction.x;
      if (Math.abs(d) < 1e-4) continue;
      const t = (o.c - (o.axis === 'x' ? ray.origin.z : ray.origin.x)) / d;
      if (t < 0.2 || t > bestT || (first && first.distance < t - 0.5)) continue;   // etwas steht davor
      const a = o.axis === 'x' ? ray.origin.x + ray.direction.x * t : ray.origin.z + ray.direction.z * t;
      const y = ray.origin.y + ray.direction.y * t;
      if (a < o.a0 - 0.35 || a > o.a1 + 0.35 || y < o.y0 - 0.2 || y > o.y1 + 0.6) continue;
      best = o; bestT = t;
    }
    if (!best) return { ok: false, reason: 'Ziele auf eine Türöffnung im Haus.' };
    const mid = (best.a0 + best.a1) / 2;
    const pos = new THREE.Vector3(best.axis === 'x' ? mid : best.c, best.y0, best.axis === 'x' ? best.c : mid);
    const ry = best.axis === 'x' ? 0 : Math.PI / 2;
    const opts = { width: round(best.a1 - best.a0, 0.01), top: round(best.y1 - best.y0, 0.01), depth: round(best.depth, 0.01) };
    const taken = [...this.objects.values()].find((o) => o !== moving && o.userData.placed.opening === best.id);
    if (taken) return { ok: false, reason: 'In dieser Öffnung ist schon eine Tür.', pos, ry, opts };
    return { ok: true, pos, ry, parent: null, opts, opening: best.id, door: true };
  }

  // Türen gehen auf, wenn man davorsteht (immer von einem weg)
  // Türen gehen auf, wenn jemand davorsteht (others: Positionen der anderen Personen)
  update(dt, pos, others = []) {
    for (const o of this.objects.values()) {
      if (o.userData.product.place !== 'door' || !o.visible) continue;
      if (o.userData.leaf === undefined) o.userData.leaf = o.getObjectByName('doorLeaf') || null;
      const leaf = o.userData.leaf;
      if (!leaf) continue;
      const st = o.userData.swing || (o.userData.swing = { a: 0, dir: 1 });
      const by = [pos, ...others].find((q) => Math.hypot(q.x - o.position.x, q.z - o.position.z) < 1.8 && Math.abs(q.y - o.position.y) < 1.2);
      const near = !!by;
      if (near && st.a < 0.05) st.dir = o.worldToLocal(by.clone()).z > 0 ? 1 : -1;
      st.a += ((near ? 1.55 : 0) - st.a) * Math.min(1, dt * 5);
      leaf.rotation.y = st.dir * st.a;
    }
  }

  // Stuhl in der Nähe eines Tisches → an die nächste Tischkante schieben (halb darunter, zum Tisch gedreht)
  tuckChair(pos, chair) {
    let best = null, bestD = Infinity;
    for (const t of this.objects.values()) {
      if (!t.userData.tuckable || t.parent !== this.group) continue;
      const c = Math.cos(t.rotation.y), s = Math.sin(t.rotation.y);
      const dx = pos.x - t.position.x, dz = pos.z - t.position.z;
      const lx = dx * c - dz * s, lz = dx * s + dz * c;          // in Tisch-Koordinaten
      const hw = t.userData.w / 2, hd = t.userData.d / 2;
      const ox = Math.abs(lx) - hw, oz = Math.abs(lz) - hd;       // wie weit außerhalb der Tischkante
      if (ox > 0.6 || oz > 0.6) continue;
      const d = Math.max(ox, oz, 0) + (ox < 0 && oz < 0 ? 0 : 0.01);
      if (d >= bestD) continue;
      const out = (chair.d / 2) - 0.22;                           // Sitzfläche ragt 22 cm unter den Tisch
      let px, pz, lry;
      if (oz >= ox) {
        const sz = Math.sign(lz) || 1;
        px = THREE.MathUtils.clamp(lx, -hw + chair.w / 2, hw - chair.w / 2); pz = sz * (hd + out);
        lry = sz > 0 ? Math.PI : 0;
      } else {
        const sx = Math.sign(lx) || 1;
        pz = THREE.MathUtils.clamp(lz, -hd + chair.w / 2, hd - chair.w / 2); px = sx * (hw + out);
        lry = -sx * Math.PI / 2;
      }
      // zurück in Weltkoordinaten
      const wx = t.position.x + px * c + pz * s, wz = t.position.z - px * s + pz * c;
      best = { pos: new THREE.Vector3(wx, pos.y, wz), ry: t.rotation.y + lry, table: t };
      bestD = d;
    }
    return best;
  }

  profileOf(o) {
    return o.userData.prof || (o.userData.prof = computeProfile(o));
  }
  protoProfile(p) {
    if (!this._profs) this._profs = new Map();
    if (!this._profs.has(p.id)) this._profs.set(p.id, computeProfile(createObject(p, p.variants[0], {})));
    return this._profs.get(p.id);
  }

  // Würde ein Möbel mit diesem Profil an pos/ry etwas anderes schneiden?
  blocked(pos, ry, prof, moving, ignore) {
    // feste Hindernisse (Wände, Treppe, Wintergartenglas …): achsparallele Kisten
    for (const c of this.world.colliders) {
      if (c.placed || c.maxY < pos.y + 0.1 || c.minY > pos.y + 2.6) continue;
      if (Math.hypot(Math.max(c.minX - pos.x, 0, pos.x - c.maxX), Math.max(c.minZ - pos.z, 0, pos.z - c.maxZ)) > prof.rad) continue;
      const cr = { x: (c.minX + c.maxX) / 2, z: (c.minZ + c.maxZ) / 2, hx: (c.maxX - c.minX) / 2, hz: (c.maxZ - c.minZ) / 2, ry: 0 };
      for (const b of prof.bands) {
        if (Math.min(pos.y + b.y1, c.maxY) - Math.max(pos.y + b.y0, c.minY) < 0.03) continue;
        if (rectsOverlap(bandRect(b, pos.x, pos.z, ry, TOL_STATIC), cr)) return true;
      }
    }
    // andere aufgestellte Möbel: Schicht für Schicht vergleichen
    for (const o of this.objects.values()) {
      if (o === moving || o === ignore || o.parent !== this.group || o.userData.product.place !== 'floor') continue;
      const q = this.profileOf(o);
      if (Math.hypot(o.position.x - pos.x, o.position.z - pos.z) > prof.rad + q.rad || Math.abs(o.position.y - pos.y) > 2) continue;
      for (const b of prof.bands) {
        const ra = bandRect(b, pos.x, pos.z, ry, TOL_OBJ);
        for (const bb of q.bands) {
          if (Math.min(pos.y + b.y1, o.position.y + bb.y1) - Math.max(pos.y + b.y0, o.position.y + bb.y0) < 0.03) continue;
          if (rectsOverlap(ra, bandRect(bb, o.position.x, o.position.z, o.rotation.y, TOL_OBJ))) return true;
        }
      }
    }
    return false;
  }

  rugCount(point) {
    let n = 0;
    for (const o of this.objects.values()) if (o.userData.product.place === 'rug' && o.position.distanceTo(point) < 1.5) n++;
    return n;
  }
  protoSize(p) {
    if (!this._sizes) this._sizes = new Map();
    if (!this._sizes.has(p.id)) { const o = createObject(p, p.variants[0], {}); this._sizes.set(p.id, o.userData); }
    return this._sizes.get(p.id);
  }

  // ------------------------------------------------------------ Aktionen
  showGhost(pose, p, variant) {
    if (!pose || !pose.pos) { this.clearGhost(); return; }
    const g = this.setGhost(p, variant, pose.opts || {});
    g.position.copy(pose.pos);
    g.rotation.set(0, pose.ry, 0);
    this.tintGhost(pose.ok);
  }

  // Pose (aus computePose, mit Objekten der Szene) → reine Daten, die sich speichern und verschicken lassen
  poseFields(pose) {
    const f = { parent: null, ry: pose.ry, lamp: pose.lamp || null };
    if (pose.parent) {
      const local = pose.parent.worldToLocal(pose.pos.clone());
      f.parent = pose.parent.userData.placed.uid;
      f.x = local.x; f.y = local.y; f.z = local.z;
      f.ry = pose.ry - worldYaw(pose.parent);
    } else {
      f.x = pose.pos.x; f.y = pose.pos.y; f.z = pose.pos.z;
    }
    if (pose.opts.width !== undefined) { f.w = pose.opts.width; f.top = pose.opts.top; }
    if (pose.opts.depth !== undefined) f.depth = pose.opts.depth;
    if (pose.door) f.opening = pose.opening;
    return f;
  }
  newRecord(key, fields) {
    const rec = { uid: `o${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, key, parent: null, w: undefined, top: undefined };
    applyFields(rec, fields);
    return rec;
  }

  // Objekt ins Haus aufnehmen und aufbauen (rec aus newRecord); null, wenn es nicht geht
  add(rec) {
    if (!parseKey(rec.key) || this.objects.has(rec.uid) || (rec.parent && !this.objects.has(rec.parent))) return null;
    this.house.placed.push(rec);
    return this.spawn(rec);
  }

  // Verschieben abschließen; fields aus poseFields
  moveTo(uid, fields) {
    const o = this.objects.get(uid);
    if (!o || (fields.parent && (!this.objects.has(fields.parent) || isInside(this.objects.get(fields.parent), o)))) return null;
    const rec = o.userData.placed;
    const sizeChanged = 'w' in fields && (fields.w !== rec.w || fields.top !== rec.top || (fields.depth ?? rec.depth) !== rec.depth);
    if (rec.opening) this.frameOf(rec.opening, true);
    if (rec.lamp) this.hangLamp(rec.lamp, null);
    applyFields(rec, fields);
    this.removeCollider(o);
    if (sizeChanged) {
      // Gardinen/Stangen mit neuer Breite neu bauen; Vorhänge an der Stange passen sich an
      this.despawn(o);
      const n = this.spawn(rec);
      for (const child of this.house.placed.filter((r) => r.parent === rec.uid)) {
        if (parseKey(child.key).p?.place === 'curtain') { child.w = rec.w; child.top = rec.top; }
        this.spawn(child);
      }
      return n;
    }
    const parent = rec.parent ? this.objects.get(rec.parent) : this.group;
    parent.add(o);
    o.position.set(rec.x, rec.y, rec.z);
    o.rotation.set(0, rec.ry, 0);
    o.visible = true;
    o.updateMatrixWorld(true);
    this.addCollider(o);
    if (rec.opening) this.frameOf(rec.opening, false);
    if (rec.lamp) this.hangLamp(rec.lamp, o);
    return o;
  }

  // Objekt (und alles, was darauf steht) aus dem Haus nehmen; liefert die entfernten Datensätze
  remove(uid) {
    const o = this.objects.get(uid);
    if (!o) return [];
    const recs = this.despawn(o);
    const gone = new Set(recs);
    this.house.placed = this.house.placed.filter((r) => !gone.has(r));
    return recs;
  }

  // alles aus der Szene nehmen (Mehrspieler: Haus neu übernehmen)
  clear() {
    for (const o of [...this.group.children]) if (o.userData?.placed) this.despawn(o);
    this.objects.clear();
  }

  // nur aus der Szene nehmen (die Datensätze bleiben im Haus)
  despawn(o) {
    const recs = [];
    o.traverse((c) => {
      if (!c.userData?.placed) return;
      const rec = c.userData.placed;
      recs.push(rec);
      this.removeCollider(c);
      if (rec.opening) this.frameOf(rec.opening, true);
      if (rec.lamp) this.hangLamp(rec.lamp, null);
      this.objects.delete(rec.uid);
    });
    o.removeFromParent();
    return recs;
  }
}

function applyFields(rec, f) {
  rec.parent = f.parent || null;
  rec.x = f.x; rec.y = f.y; rec.z = f.z;
  rec.ry = f.ry;
  if ('w' in f) { rec.w = f.w; rec.top = f.top; }
  if ('depth' in f) rec.depth = f.depth;
  if ('opening' in f) rec.opening = f.opening;
  rec.lamp = f.lamp || undefined;
}

function isInside(obj, ancestor) {
  for (let o = obj; o; o = o.parent) if (o === ancestor) return true;
  return false;
}
