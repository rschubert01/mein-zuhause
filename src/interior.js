// Innenausbau: Räume (zwei Etagen, auch verwinkelt) mit anklickbaren Boden-, Wand- und Deckenflächen,
// austauschbaren Deckenlampen, Erkerbank, Bad mit Spiegel. Wandflächen werden aus den Raum-Rechtecken automatisch berechnet.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

// Etagen: Oberkante Estrich (y) und Decke
export const FLOORS = [{ y: 0.06, ceil: 3.0 }, { y: 3.3, ceil: 6.1 }];
export const floorOf = (y) => (y > 2.4 ? 1 : 0);

// Leseerker der Bibliothek über dem Portal: halbe Innenbreite EX, Tiefe ED vor der Fassade (z = 0)
export const ERKER = { EX: 1.4, ED: 1.2 };

// Wintergarten (hinten am Wohnzimmer): Rechteck z0..zc, dahinter Halbrund mit Radius R um (cx, zc)
export const WG = { cx: -2.9, R: 2.6, z0: -12, zc: -13.8 };

// Räume: Rechtecke = Innenkanten der Wände [x0, x1, z0, z1]. Mehrere Rechtecke = verwinkelter Raum.
// pieces: Bodenflächen (sonst vier Viertel des ersten Rechtecks).
export const ROOMS = [
  // ---------------- Erdgeschoss
  { id: 'kueche', name: 'Küche', floor: 0, rects: [[-6.7, -2.06, -5.74, -0.3]] },
  { id: 'flur', name: 'Diele', floor: 0, rects: [[-1.94, 1.14, -5.74, -0.3]] },
  { id: 'gaestebad', name: 'Gästebad', floor: 0, rects: [[1.26, 3.54, -3.14, -0.3]] },
  {
    id: 'arbeitszimmer', name: 'Arbeitszimmer', floor: 0, rects: [[3.66, 6.7, -6.54, -0.3], [1.26, 3.66, -6.54, -3.26]],
    pieces: [[3.66, 6.7, -3.4, -0.3, 'vorne'], [5.2, 6.7, -6.54, -3.4, 'hinten rechts'], [3.66, 5.2, -6.54, -3.4, 'hinten Mitte'], [1.26, 3.66, -6.54, -3.26, 'Nische']],
    lamp: [4.6, -3.6],
  },
  // Wohnzimmer mit der geschwungenen Treppe (vorne links an der Außenwand), offener Bogen zum Esszimmer
  {
    id: 'wohnzimmer', name: 'Wohnzimmer', floor: 0, rects: [[-6.7, 2.14, -11.7, -6.66], [-6.7, 1.14, -6.66, -5.86]],
    pieces: [[-6.7, -2.3, -11.7, -8.8, 'hinten links'], [-2.3, 2.14, -11.7, -8.8, 'hinten rechts'], [-6.7, -2.3, -8.8, -5.86, 'vorne links'],
      [-2.3, 2.14, -8.8, -6.66, 'vorne rechts', [[-2.3, 1.14, -6.66, -5.86]]]],
    lamp: [-1.4, -8.8],
  },
  { id: 'esszimmer', name: 'Esszimmer', floor: 0, rects: [[2.26, 6.7, -11.7, -6.66]] },
  // ---------------- Obergeschoss
  {
    id: 'flur-og', name: 'Flur oben', floor: 1,
    rects: [[-6.7, -3.66, -9.22, -5.86], [-3.66, 2.94, -7.54, -5.86]],
    // Treppenloch (x -6.7..-4.96, z -9.22..-5.86) bleibt frei; daneben die Galerie
    pieces: [[-4.96, -3.66, -9.22, -5.86, 'Galerie'], [-3.66, -0.4, -7.54, -5.86, 'Mitte'], [-0.4, 2.94, -7.54, -5.86, 'rechts']],
    lamp: [-1.4, -6.7],
  },
  { id: 'atelier', name: 'Atelier', floor: 1, rects: [[-6.7, -3.66, -5.74, -0.3]] },
  {
    id: 'bibliothek', name: 'Bibliothek', floor: 1, rects: [[-3.54, 1.64, -5.74, -0.3], [-ERKER.EX, ERKER.EX, -0.3, ERKER.ED]],
    pieces: [[-3.54, -0.95, -5.74, -3.0, 'hinten links'], [-0.95, 1.64, -5.74, -3.0, 'hinten rechts'], [-3.54, -0.95, -3.0, -0.3, 'vorne links'], [-0.95, 1.64, -3.0, -0.3, 'vorne rechts'], [-ERKER.EX, ERKER.EX, -0.3, ERKER.ED, 'Erker']],
    lamp: [-0.95, -3.0],
  },
  { id: 'pflanzenzimmer', name: 'Pflanzenzimmer', floor: 1, rects: [[1.76, 6.7, -5.74, -0.3]] },
  { id: 'bad', name: 'Bad', floor: 1, rects: [[3.06, 6.7, -8.94, -5.86]] },
  {
    // die Nische hinter dem Treppenloch ist jetzt fast 2,4 m tief statt eines schmalen Schlauchs
    id: 'schlafzimmer', name: 'Schlafzimmer', floor: 1, rects: [[-3.54, 2.94, -11.7, -7.66], [-6.7, -3.54, -11.7, -9.34]],
    pieces: [[-3.54, -0.3, -11.7, -7.66, 'links'], [-0.3, 2.94, -11.7, -7.66, 'rechts'], [-6.7, -3.54, -11.7, -9.34, 'Nische']],
    lamp: [-0.3, -9.7],
  },
  { id: 'ankleide', name: 'Ankleide', floor: 1, rects: [[3.06, 6.7, -11.7, -9.06]] },
];

const QUARTER_NAMES = ['hinten links', 'hinten rechts', 'vorne links', 'vorne rechts'];
// Blick von der Haustür ins Haus (Richtung -z): links = -x, rechts = +x, vorne = Straßenseite
const wallName = (axis, inward) => (axis === 'x' ? (inward > 0 ? 'Hintere Wand' : 'Vordere Wand') : (inward > 0 ? 'Linke Wand' : 'Rechte Wand'));

// Rand eines Raums aus Rechtecken: Wandstücke {axis, c, a0, a1, inward}
// axis = Richtung, in der die Wand verläuft; c = Lage der Wandfläche; inward = Richtung in den Raum
function boundary(rects) {
  const edges = [];
  for (const [x0, x1, z0, z1] of rects) {
    edges.push({ axis: 'x', c: z0, a0: x0, a1: x1, inward: 1 }, { axis: 'x', c: z1, a0: x0, a1: x1, inward: -1 },
      { axis: 'z', c: x0, a0: z0, a1: z1, inward: 1 }, { axis: 'z', c: x1, a0: z0, a1: z1, inward: -1 });
  }
  const out = [];
  for (const e of edges) {
    let parts = [[e.a0, e.a1]];
    // Kanten, an denen ein anderes Rechteck desselben Raums anliegt, sind keine Wand
    for (const o of edges) {
      if (o === e || o.axis !== e.axis || o.inward === e.inward || Math.abs(o.c - e.c) > 0.001) continue;
      parts = parts.flatMap(([p, q]) => {
        if (o.a1 <= p || o.a0 >= q) return [[p, q]];
        return [[p, Math.max(p, o.a0)], [Math.min(q, o.a1), q]].filter(([m, n]) => n - m > 0.001);
      });
    }
    for (const [p, q] of parts) out.push({ ...e, a0: p, a1: q });
  }
  // gerade aneinanderstoßende Stücke zusammenfassen
  out.sort((m, n) => (m.axis + m.c + m.inward).localeCompare(n.axis + n.c + n.inward) || m.a0 - n.a0);
  const merged = [];
  for (const s of out) {
    const last = merged[merged.length - 1];
    if (last && last.axis === s.axis && last.inward === s.inward && Math.abs(last.c - s.c) < 0.001 && Math.abs(last.a1 - s.a0) < 0.001) last.a1 = s.a1;
    else merged.push({ ...s });
  }
  return merged.filter((s) => s.a1 - s.a0 > 0.1);
}

// Rechteck minus Rechteck (für Decken über dem Treppenloch) → bis zu vier Rechtecke
function rectMinus([x0, x1, z0, z1], h) {
  if (!h || h.x1 <= x0 || h.x0 >= x1 || h.z1 <= z0 || h.z0 >= z1) return [[x0, x1, z0, z1]];
  const hx0 = Math.max(x0, h.x0), hx1 = Math.min(x1, h.x1), hz0 = Math.max(z0, h.z0), hz1 = Math.min(z1, h.z1);
  return [[x0, hx0, z0, z1], [hx1, x1, z0, z1], [hx0, hx1, z0, hz0], [hx0, hx1, hz1, z1]].filter(([a, b, c, d]) => b - a > 0.01 && d - c > 0.01);
}

// Bogenzwickel (Rechteck über dem Bogen minus halbe Ellipse) als ebene Fläche auf der Wandseite w
function spandrel(o, w, off, worldUV) {
  const { spring, rise } = o.arch, am = (o.a0 + o.a1) / 2, rx = (o.a1 - o.a0) / 2, N = 32;
  // u-Richtung so wählen, dass die Fläche nach dem Drehen (wie bei den Wandstücken) in den Raum zeigt
  const s = w.axis === 'x' ? (w.inward > 0 ? 1 : -1) : (w.inward > 0 ? -1 : 1);
  const pts = [[o.a0, o.y1]];
  for (let i = 0; i <= N; i++) { const t = Math.PI * (1 - i / N); pts.push([am + rx * Math.cos(t), spring + rise * Math.sin(t)]); }
  pts.push([o.a1, o.y1]);
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, y]) => new THREE.Vector2(s * a, y))), 1);
  if (w.axis === 'x') {
    if (w.inward < 0) g.rotateY(Math.PI);
    g.translate(0, 0, off);
  } else {
    g.rotateY(w.inward > 0 ? Math.PI / 2 : -Math.PI / 2);
    g.translate(off, 0, 0);
  }
  return worldUV(g);
}

// hole: Treppenloch {x0, x1, z0, z1} in der Geschossdecke; bench: Geometrie der Erkerbank (Bibliothek)
export function buildInterior({ scene, group, box, M, openings, worldUV, hole = null, bench = null }) {
  const surfaces = [];
  const lamps = [];
  const surfaceMat = (base) => {
    const m = base.clone();
    m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2;
    return m;
  };
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 1.5 });
  const lampGeo = new THREE.CylinderGeometry(0.2, 0.24, 0.06, 24);
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 });
  const rosette = new THREE.CylinderGeometry(0.32, 0.36, 0.03, 32);
  const ringGeo = new THREE.TorusGeometry(0.22, 0.012, 6, 32);

  const floorRect = (x0, x1, z0, z1, y, down = false) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    g.rotateX(down ? Math.PI / 2 : -Math.PI / 2);
    g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    return worldUV(g);
  };

  for (const room of ROOMS) {
    const F = FLOORS[room.floor];
    room.y = F.y; room.ceil = F.ceil;
    room.floorSurfaces = [];
    room.wallSurfaces = [];
    room.ceilSurfaces = [];
    const FY = F.y + 0.004;

    // ---- Bodenflächen
    const [rx0, rx1, rz0, rz1] = room.rects[0];
    const xm = (rx0 + rx1) / 2, zm = (rz0 + rz1) / 2;
    const pieces = room.pieces || [
      [rx0, xm, rz0, zm, QUARTER_NAMES[0]], [xm, rx1, rz0, zm, QUARTER_NAMES[1]],
      [rx0, xm, zm, rz1, QUARTER_NAMES[2]], [xm, rx1, zm, rz1, QUARTER_NAMES[3]],
    ];
    pieces.forEach(([a0, a1, b0, b1, name, extra = []], i) => {
      const g = mergeGeometries([floorRect(a0, a1, b0, b1, FY), ...extra.map(([c0, c1, d0, d1]) => floorRect(c0, c1, d0, d1, FY))]);
      const m = new THREE.Mesh(g, surfaceMat(M.screed));
      m.receiveShadow = true;
      m.userData.surface = {
        kind: 'floor', room, index: i, id: `${room.id}-boden-${i}`,
        label: room.pieces ? `Boden · ${name}` : `Boden · Viertel ${name}`, material: 'Estrich (roh)',
      };
      group.add(m);
      room.floorSurfaces.push(m);
      surfaces.push(m);
    });

    // ---- Wandflächen (mit Aussparungen für Türen/Fenster dieser Etage)
    const used = {};
    boundary(room.rects).forEach((w, wi) => {
      const ops = openings
        .filter((o) => o.axis === w.axis && Math.abs(o.c - w.c) < 0.2 && o.a1 > w.a0 && o.a0 < w.a1 && o.y1 > F.y + 0.1 && o.y0 < F.ceil - 0.1)
        .sort((p, q) => p.a0 - q.a0);
      const pieces2 = [];
      const add = (p0, p1, y0, y1) => { if (p1 - p0 > 0.005 && y1 - y0 > 0.005) pieces2.push([p0, p1, y0, y1]); };
      // oben am Treppenloch reicht die Wand bis zur Unterkante der Geschossdecke hinunter
      const atHole = room.floor === 1 && hole && (w.axis === 'x'
        ? w.c >= hole.z0 - 0.01 && w.c <= hole.z1 + 0.01 && w.a0 < hole.x1 && w.a1 > hole.x0
        : w.c >= hole.x0 - 0.01 && w.c <= hole.x1 + 0.01 && w.a0 < hole.z1 && w.a1 > hole.z0);
      const yb = atHole ? FLOORS[0].ceil : F.y;
      let cur = w.a0;
      for (const o of ops) {
        const oa0 = Math.max(o.a0, w.a0), oa1 = Math.min(o.a1, w.a1);
        add(cur, oa0, yb, F.ceil); add(oa0, oa1, yb, Math.max(yb, o.y0)); add(oa0, oa1, Math.min(F.ceil, o.y1), F.ceil);
        cur = oa1;
      }
      add(cur, w.a1, yb, F.ceil);
      const off = w.c + w.inward * 0.004;
      const arches = ops.filter((o) => o.arch);
      const geos = pieces2.map(([p0, p1, y0, y1]) => {
        const g = new THREE.PlaneGeometry(p1 - p0, y1 - y0);
        if (w.axis === 'x') {
          if (w.inward < 0) g.rotateY(Math.PI);
          g.translate((p0 + p1) / 2, (y0 + y1) / 2, off);
        } else {
          g.rotateY(w.inward > 0 ? Math.PI / 2 : -Math.PI / 2);
          g.translate(off, (y0 + y1) / 2, (p0 + p1) / 2);
        }
        return worldUV(g);
      });
      // Bogenzwickel eines offenen Durchgangs gehören zur Wandfläche (werden mit tapeziert/gestrichen)
      for (const o of arches) geos.push(spandrel(o, w, off, worldUV));
      if (!geos.length) return;
      const m = new THREE.Mesh(mergeGeometries(geos), surfaceMat(M.plaster));
      m.receiveShadow = true;
      const base = wallName(w.axis, w.inward);
      used[base] = (used[base] || 0) + 1;
      m.userData.surface = {
        kind: 'wall', room, id: `${room.id}-wand-${wi}`, axis: w.axis, c: w.c, inward: w.inward, a0: w.a0, a1: w.a1,
        label: base, material: 'Putz (roh)',
      };
      group.add(m);
      room.wallSurfaces.push(m);
      surfaces.push(m);
    });
    // gleich benannte Wände durchnummerieren
    const count = {};
    for (const m of room.wallSurfaces) {
      const s = m.userData.surface;
      if (used[s.label] > 1) { count[s.label] = (count[s.label] || 0) + 1; s.label = `${s.label} ${count[s.label]}`; }
    }

    // ---- Deckenfläche (streich-/tapezierbar), im Erdgeschoss am Treppenloch ausgespart
    {
      const parts = room.rects.flatMap((r) => (room.floor === 0 ? rectMinus(r, hole) : [r]));
      const g = mergeGeometries(parts.map(([a0, a1, b0, b1]) => floorRect(a0, a1, b0, b1, F.ceil - 0.004, true)));
      const m = new THREE.Mesh(g, surfaceMat(M.plaster));
      m.receiveShadow = true;
      m.userData.surface = { kind: 'ceiling', room, id: `${room.id}-decke-0`, label: 'Decke', material: 'Putz (roh)' };
      group.add(m);
      room.ceilSurfaces.push(m);
      surfaces.push(m);
    }

    // ---- Deckenlampe (Standardleuchte, austauschbar) mit Stuckrosette
    const [lx, lz] = room.lamp || [xm, zm];
    const light = new THREE.PointLight(0xfff0d8, 2.4, 9, 1.6);
    light.position.set(lx, F.ceil - 0.45, lz);
    scene.add(light);
    const fixture = new THREE.Group();
    const lamp = new THREE.Mesh(lampGeo, lampMat);
    lamp.position.set(lx, F.ceil - 0.06, lz);
    const ring = new THREE.Mesh(ringGeo, brass);
    ring.rotation.x = Math.PI / 2; ring.position.set(lx, F.ceil - 0.09, lz);
    fixture.add(lamp, ring);
    const ros = new THREE.Mesh(rosette, M.frame);
    ros.position.set(lx, F.ceil - 0.004 - 0.016, lz);   // knapp unter der Deckenfläche
    group.add(fixture, ros);
    lamps.push({ id: `${room.id}-lampe`, room, floor: room.floor, x: lx, z: lz, ceilY: F.ceil, fixture, light });
  }

  // ---- Erkerbank (Bibliothek): gemauert, eigene Wandfläche; die Sitzfläche dient auch als Ablage
  if (bench) {
    const room = ROOMS.find((r) => r.id === 'bibliothek');
    const m = new THREE.Mesh(bench, surfaceMat(M.plaster));
    m.castShadow = m.receiveShadow = true;
    m.userData.surface = {
      kind: 'wall', room, id: 'bibliothek-erkerbank', axis: 'x', c: ERKER.ED, inward: -1, a0: -ERKER.EX, a1: ERKER.EX,
      label: 'Erkerbank', material: 'Putz (roh)',
    };
    m.userData.sill = true;
    group.add(m);
    room.wallSurfaces.push(m);
    surfaces.push(m);
  }

  // ---- Wintergarten: 4 Bodenflächen (Rechteck links/rechts, Halbrund links/rechts)
  const wg = { id: 'wintergarten', name: 'Wintergarten', floor: 0, y: FLOORS[0].y, ceil: 2.3, floorSurfaces: [], wallSurfaces: [], ceilSurfaces: [] };
  {
    const { cx, R, z0, zc } = WG, FY = FLOORS[0].y + 0.004;
    const rect = (x0, x1) => floorRect(x0, x1, zc, z0, FY);
    const sector = (start) => {
      const g = new THREE.CircleGeometry(R, 20, start, Math.PI / 2);
      g.rotateX(-Math.PI / 2);
      g.translate(cx, FY, zc);
      return worldUV(g);
    };
    [['am Haus links', rect(cx - R, cx)], ['am Haus rechts', rect(cx, cx + R)],
      ['Halbrund links', sector(Math.PI / 2)], ['Halbrund rechts', sector(0)]].forEach(([name, g], i) => {
      const m = new THREE.Mesh(g, surfaceMat(M.screed));
      m.receiveShadow = true;
      m.userData.surface = {
        kind: 'floor', room: wg, index: i, id: `wintergarten-boden-${i}`, label: `Boden · ${name}`, material: 'Estrich (roh)',
      };
      group.add(m);
      wg.floorSurfaces.push(m);
      surfaces.push(m);
    });
  }

  // ---- Bad (oben): Ganzkörperspiegel + Waschtisch an der hinteren Wand
  const bad = ROOMS.find((r) => r.id === 'bad');
  const wz = bad.rects[0][2] + 0.005, by = bad.y;
  const mx = 4.1, mw = 1.0, mh = 1.8, my0 = by + 0.3;
  const mirror = new Reflector(new THREE.PlaneGeometry(mw, mh), {
    textureWidth: 1024, textureHeight: Math.round(1024 * mh / mw), color: 0xdfe4e6, clipBias: 0.003,
  });
  mirror.position.set(mx, my0 + mh / 2, wz + 0.03);
  group.add(mirror);
  const fr = 0.07, fd = 0.04;
  box(mx - mw / 2 - fr, my0 - fr, wz, mx + mw / 2 + fr, my0, wz + fd, M.gilt, { collide: false });
  box(mx - mw / 2 - fr, my0 + mh, wz, mx + mw / 2 + fr, my0 + mh + fr, wz + fd, M.gilt, { collide: false });
  box(mx - mw / 2 - fr, my0, wz, mx - mw / 2, my0 + mh, wz + fd, M.gilt, { collide: false });
  box(mx + mw / 2, my0, wz, mx + mw / 2 + fr, my0 + mh, wz + fd, M.gilt, { collide: false });
  // Waschtisch
  const wx0 = 5.2, wx1 = 6.4;
  box(wx0, by, wz, wx1, by + 0.82, wz + 0.5, M.frame);
  box(wx0 - 0.02, by + 0.82, wz, wx1 + 0.02, by + 0.86, wz + 0.52, M.stone, { collide: false });
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xf8f8f8, roughness: 0.15 });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.12, 24), ceramic);
  basin.position.set((wx0 + wx1) / 2, by + 0.92, wz + 0.28);
  basin.castShadow = true;
  group.add(basin);
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd8c08a, metalness: 1, roughness: 0.25 });
  const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.22, 12), chrome);
  tap.position.set((wx0 + wx1) / 2, by + 0.99, wz + 0.06);
  const spout = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.14), chrome);
  spout.position.set((wx0 + wx1) / 2, by + 1.09, wz + 0.12);
  group.add(tap, spout);

  // In welchem Raum steht man gerade?
  function roomAt(x, z, y = 0) {
    const fl = floorOf(y + 0.3);
    for (const r of ROOMS) {
      if (r.floor !== fl) continue;
      for (const [x0, x1, z0, z1] of r.rects) if (x >= x0 - 0.06 && x <= x1 + 0.06 && z >= z0 - 0.06 && z <= z1 + 0.06) return r.name;
    }
    if (fl === 0 && z < WG.z0 && z > WG.zc - WG.R - 0.1 && Math.abs(x - WG.cx) < WG.R + 0.1) return 'Wintergarten';
    return null;
  }

  return { rooms: [...ROOMS, wg], surfaces, mirror, roomAt, lamps };
}
