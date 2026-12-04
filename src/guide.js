// Wegweiser im Möbelhaus: schlanke dunkelrote Pfeile am Boden auf dem ganzen Weg bis zum Artikel,
// am Ziel nur ein dezenter flacher Querbalken (kein Ring, keine Markierung in der Luft).
// Die Pfeile werden einmal beim Fragen ausgelegt und bleiben liegen (auch wenn man vom Weg abkommt).
// Sie verschwinden, wenn man den Artikel anklickt, den Markt verlässt oder Lena erneut fragt.
import * as THREE from 'three';
import { createNav } from './nav.js';

const MAX = 200, SPACING = 2.6, FLOOR_Y = 0.068;
const FILL = 0x7c1620, EDGE = 0xf3e6d6;          // Dunkelrot mit feiner, heller Kontur
const floorOf = (y) => (y > 2.5 ? 1 : 0);

// langer, schlanker Pfeil (1,1 m): dünner Schaft, schmale Spitze; grow = Kontur
function arrowShape(grow = 0) {
  const s = new THREE.Shape(), g = grow;
  const tip = 0.56 + g * 2.2, base = 0.22 - g, head = 0.13 + g * 1.6, shaft = 0.032 + g, tail = -0.54 - g;
  s.moveTo(0, tip); s.lineTo(head, base); s.lineTo(shaft, base + 0.05); s.lineTo(shaft, tail);
  s.lineTo(-shaft, tail); s.lineTo(-shaft, base + 0.05); s.lineTo(-head, base); s.closePath();
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);     // liegt flach, Spitze zeigt nach -z
}

export class Guide {
  constructor(scene, world, ui, toast) {
    this.world = world;
    this.store = world.store;
    this.ui = ui;            // { panel, title, info }
    this.toast = toast;
    this.navs = null;        // wird beim ersten Gebrauch gebaut (alle Collider sind dann da)
    this.active = null;      // { p, loc, variant }
    this.path = null;

    // zwei Lagen: helle Kontur darunter, rote Fläche darüber (beide fest, ohne Animation)
    const edgeMat = new THREE.MeshBasicMaterial({ color: EDGE, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const fillMat = new THREE.MeshBasicMaterial({ color: FILL, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    edgeMat.opacity = 0.7;
    this.edges = new THREE.InstancedMesh(arrowShape(0.018), edgeMat, MAX);
    this.arrows = new THREE.InstancedMesh(arrowShape(), fillMat, MAX);
    for (const m of [this.edges, this.arrows]) { m.count = 0; m.frustumCulled = false; scene.add(m); }
    this.edges.renderOrder = 2; this.arrows.renderOrder = 3;

    // Ziel: dezenter flacher Querbalken am Boden, quer zur letzten Laufrichtung
    this.ring = new THREE.Group();
    const bar = (w, d, m, y) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); b.position.y = y; b.renderOrder = m === fillMat ? 3 : 2; this.ring.add(b); };
    bar(0.66, 0.11, edgeMat, 0); bar(0.62, 0.07, fillMat, 0.002);
    this.ring.visible = false;
    scene.add(this.ring);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
    this.lastFrom = new THREE.Vector3(1e9, 0, 0);
    this.repath = 0;
    this.arrived = false;
    // Lena erneut fragen → alter Weg verschwindet (das Suchfenster meldet sich per Ereignis)
    addEventListener('bauwelt:ask', () => { if (this.active) this.stop(); });
  }

  // Standort eines Artikels (jedes Produkt steht genau einmal im Laden)
  locate(p, variant) {
    return (variant && this.store.where.get(`${p.id}:${variant.id}`)) || this.store.where.get(p.id);
  }

  start(p, playerPos, variant = null) {
    const loc = this.locate(p, variant);
    if (!loc) return false;
    if (!this.navs) {
      // ein Raster pro Geschoss (alle Collider sind jetzt vorhanden)
      const b = this.store.bounds;
      this.navs = this.store.floors.map((f) => createNav({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }, this.world.colliders, { cell: 0.25, radius: 0.4, base: f.y, blocked: f.blocked }));
    }
    this.active = { p, loc, variant };
    // gewünschte Farbe merken: das Produktfenster wählt sie dann vor
    this.store.wanted = { p, variant };
    this.arrived = false;
    this.lastFrom.set(1e9, 0, 0);
    this.repath = 0;
    this.ring.position.set(loc.stand.x, loc.stand.y + FLOOR_Y - 0.04, loc.stand.z);
    this.ring.rotation.y = Math.atan2(loc.look.x - loc.stand.x, loc.look.z - loc.stand.z);
    this.ring.visible = true;
    this.ui.panel.hidden = false;
    this.ui.title.textContent = variant && p.variants && p.variants.length > 1 ? `${p.name} · ${variant.name}` : p.name;
    // den ganzen Weg einmal auslegen
    this.path = this.route(playerPos, loc.stand);
    this.layArrows(this.path);
    this.update(0, playerPos);
    return true;
  }

  stop() {
    this.active = null;
    this.path = null;
    this.store.wanted = null;
    this.arrows.count = this.edges.count = 0;
    this.ring.visible = false;
    this.ui.panel.hidden = true;
  }

  // Länge eines Weges
  static length(path) { let d = 0; for (let i = 1; i < path.length; i++) d += path[i - 1].distanceTo(path[i]); return d; }

  update(dt, playerPos) {
    if (!this.active) return;
    const { p, loc } = this.active;
    if (!this.store.inside(playerPos.x, playerPos.z)) { this.stop(); return; }

    const sameFloor = floorOf(playerPos.y) === floorOf(loc.stand.y);
    const here = sameFloor && Math.hypot(playerPos.x - loc.stand.x, playerPos.z - loc.stand.z) < 1.4;
    if (here) {
      if (!this.arrived) {
        this.arrived = true;
        this.toast(`Da ist es: ${p.name}! Schau dich um – Linksklick zum Ansehen.`);
      }
      this.ui.info.textContent = `${loc.place} · ${loc.detail} · Du bist da!`;
      return;
    }
    // Restweg nur für die Anzeige berechnen (die Pfeile bleiben, wo sie liegen)
    this.repath -= dt;
    if (this.repath <= 0 && this.lastFrom.distanceToSquared(playerPos) > 0.5) {
      const r = this.route(playerPos, loc.stand);
      this.left = Guide.length(r);
      this.lastFrom.copy(playerPos);
      this.repath = 0.5;
    }
    const left = this.left ?? playerPos.distanceTo(loc.stand);
    const stairsFirst = !sameFloor ? (floorOf(loc.stand.y) ? ' · die Treppe hoch' : ' · die Treppe runter') : '';
    this.ui.info.textContent = `${loc.place} · ${loc.detail}${stairsFirst} · noch ${Math.max(0, Math.round(left))} m`;
  }

  // Weg über beide Geschosse: Raster-Weg im Geschoss, dazwischen die Treppe
  route(from, to) {
    const st = this.store.stairs, floors = this.store.floors;
    const fp = floorOf(from.y), ft = floorOf(to.y);
    const navPath = (f, a, b) => {
      const r = this.navs[f].findPath(a, b);
      return (r || [a, b]).map((v) => new THREE.Vector3(v.x, floors[f].y, v.z));
    };
    const seq = (up) => (up ? st.path : [...st.path].reverse());
    const onStairs = from.x > st.x0 - 0.3 && from.x < st.x1 + 0.3 && from.z > st.z0 - 0.2 && from.z < st.z1 && from.y > 0.25 && from.y < floors[1].y - 0.1;
    if (onStairs) {
      const up = ft === 1, s = seq(up).filter((q) => (up ? q.z > from.z : q.z < from.z));
      return [from.clone(), ...s, ...navPath(ft, s.at(-1), to).slice(1)];
    }
    if (fp === ft) return navPath(fp, from, to);
    const s = seq(ft > fp);
    return [...navPath(fp, from, s[0]), ...s.slice(1, -1), ...navPath(ft, s.at(-1), to)];
  }

  // Pfeile in gleichmäßigen Abständen entlang des Weges (einmalig)
  layArrows(path) {
    if (!path || path.length < 2) { this.arrows.count = this.edges.count = 0; return; }
    const total = Guide.length(path);
    let n = 0, d = 0, next = 1.6;             // erster Pfeil etwas vor den Füßen
    for (let i = 1; i < path.length && n < MAX; i++) {
      const a = path[i - 1], b = path[i], seg = a.distanceTo(b);
      if (seg < 1e-4) continue;
      const yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      while (next <= d + seg && n < MAX) {
        const t = (next - d) / seg;
        if (total - next < 1.1) break;        // nicht über den Zielbalken
        const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        const st = this.store.stairs.topAt(x, z);       // auf der Treppe: auf der Stufe liegen
        this._v.set(x, (st ?? (a.y + (b.y - a.y) * t)) + FLOOR_Y - 0.05, z);
        this._q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
        this._m.compose(this._v, this._q, this._s);
        this.edges.setMatrixAt(n, this._m);
        this.arrows.setMatrixAt(n++, this._m);
        next += SPACING;
      }
      d += seg;
    }
    this.arrows.count = this.edges.count = n;
    this.arrows.instanceMatrix.needsUpdate = this.edges.instanceMatrix.needsUpdate = true;
  }
}
