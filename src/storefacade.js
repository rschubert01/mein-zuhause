// Außenansicht des Möbelhauses „Heimelig“: Klinkerfassade mit hellen Sandstein-Lisenen, Gesimsen und Sockel,
// große Sprossenfenster mit Markisen im Erdgeschoss, Blendfenster oben, geschwungener Giebel mit Schild
// über dem Eingang, Glasvordach, Wandlaternen und Pflanzkübel. Alles Kleinteilige ist zu wenigen Meshes zusammengefasst.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { colorize, canvasTex } from './storehall.js';

const STONE = 0xeadcc2, STONE_D = 0xd8c6a6, PLINTH = 0x5d5853, FRAME = 0x23382c, IRON = 0x1d1f21;

// kleiner Zufallsgenerator (immer gleiches Ziegelbild)
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function buildFacade(ctx) {
  const { scene, box, colliders, S, T0, brand, inner, glassInside } = ctx;
  const out = new THREE.Group(); scene.add(out);
  const trim = [], frames = [], panes = [], dark = [], lamps = [], awn = [];
  const vb = (list, x0, y0, z0, x1, y1, z1, hex) => list.push(colorize(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex));
  const collide = (x0, x1, z0, z1, y1 = 4) => colliders.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minY: 0, maxY: y1, minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) });

  // ---- Klinker: warme, leicht unregelmäßige Ziegel mit hellen Fugen (2 m × 2 m pro Kachel)
  const brickTex = canvasTex(512, 512, (x, w, h) => {
    const r = rng(7), rows = 24, cols = 8, bh = h / rows, bw = w / cols;
    x.fillStyle = '#d6c8b4'; x.fillRect(0, 0, w, h);
    const pal = [[154, 59, 42], [168, 69, 47], [142, 53, 38], [176, 80, 58], [127, 47, 34], [162, 68, 50], [150, 72, 52]];
    for (let j = 0; j < rows; j++) {
      const off = (j % 2) * bw / 2;
      for (let i = -1; i <= cols; i++) {
        const c = pal[Math.floor(r() * pal.length)], k = 0.9 + r() * 0.18;
        x.fillStyle = `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`;
        x.fillRect(i * bw + off + 2, j * bh + 2, bw - 4, bh - 3.5);
        // etwas Struktur im Stein
        x.fillStyle = 'rgba(0,0,0,0.08)';
        for (let n = 0; n < 6; n++) x.fillRect(i * bw + off + 3 + r() * (bw - 8), j * bh + 3 + r() * (bh - 7), 2, 1.5);
        x.fillStyle = 'rgba(255,230,200,0.06)'; x.fillRect(i * bw + off + 2, j * bh + 2, bw - 4, 2);
      }
    }
  });
  brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping; brickTex.repeat.set(0.5, 0.5); brickTex.anisotropy = 8;
  const brick = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });
  const wall = (x0, y0, z0, x1, y1, z1, insideIdx, opts) => {
    const m = box(x0, y0, z0, x1, y1, z1, brick, opts);
    if (insideIdx >= 0) { const a = [brick, brick, brick, brick, brick, brick]; a[insideIdx] = inner; m.material = a; }
    return m;
  };

  // ---- Fassadenraster: Lisenen symmetrisch zum Eingang
  const EX0 = 139.6, EX1 = 145.4, EC = (EX0 + EX1) / 2, ENT_H = 4.1, WIN_Y0 = 0.75, WIN_Y1 = 4.1;
  const bays = 5, pitchL = (EX0 - 0.6 - S.x0) / bays, pitchR = (S.x1 - EX1 - 0.6) / bays;
  const pil = [];
  for (let k = 0; k <= bays; k++) { pil.push(EX0 - 0.3 - k * pitchL); pil.push(EX1 + 0.3 + k * pitchR); }
  pil.sort((a, b) => a - b);
  const z0 = S.z0;                                     // Vorderseite (zeigt nach −z)
  // Öffnungen im Erdgeschoss: Fenster zwischen den Lisenen, Eingang in der Mitte
  const openings = [];
  for (let i = 0; i < pil.length - 1; i++) {
    const a = pil[i] + 0.3, b = pil[i + 1] - 0.3;
    if (b - a < 1) continue;
    if (a < EC && b > EC) openings.push({ x0: EX0, x1: EX1, y0: 0, y1: ENT_H, door: true });
    else openings.push({ x0: a + 0.55, x1: b - 0.55, y0: WIN_Y0, y1: WIN_Y1 });
  }
  // Vorderwand: oben durchgehend, unten Pfeiler + Brüstungen
  wall(S.x0, WIN_Y1, z0, S.x1, S.h, z0 + T0, 4);
  let px = S.x0;
  for (const o of openings) {
    if (o.x0 > px) wall(px, 0, z0, o.x0, WIN_Y1, z0 + T0, 4);
    if (o.y0 > 0) wall(o.x0, 0, z0, o.x1, o.y0, z0 + T0, 4);
    px = o.x1;
  }
  wall(px, 0, z0, S.x1, WIN_Y1, z0 + T0, 4);
  // Seiten- und Rückwand
  wall(S.x0, 0, S.z1 - T0, S.x1, S.h, S.z1, 5);
  wall(S.x0, 0, S.z0, S.x0 + T0, S.h, S.z1, 0);
  wall(S.x1 - T0, 0, S.z0, S.x1, S.h, S.z1, 1);
  // Dach
  box(S.x0 - 0.2, S.h, S.z0 - 0.2, S.x1 + 0.2, S.h + 0.35, S.z1 + 0.2, new THREE.MeshStandardMaterial({ color: 0x4a4744, roughness: 0.9 }), { collide: false });

  // ---- Sandstein: Sockel, Gurtgesims, Kranzgesims rundum; Lisenen mit Basis und Kapitell
  const ring = (y0, y1, d, hex, skipDoor = false) => {
    if (skipDoor) { vb(trim, S.x0 - d, y0, z0 - d, EX0, y1, z0, hex); vb(trim, EX1, y0, z0 - d, S.x1 + d, y1, z0, hex); }
    else vb(trim, S.x0 - d, y0, z0 - d, S.x1 + d, y1, z0, hex);
    vb(trim, S.x0 - d, y0, S.z1, S.x1 + d, y1, S.z1 + d, hex);
    vb(trim, S.x0 - d, y0, z0, S.x0, y1, S.z1, hex);
    vb(trim, S.x1, y0, z0, S.x1 + d, y1, S.z1, hex);
  };
  ring(0, 0.6, 0.07, PLINTH, true);
  ring(4.3, 4.55, 0.12, STONE);
  ring(4.55, 4.62, 0.16, STONE_D);
  ring(S.h - 0.75, S.h - 0.55, 0.14, STONE);
  ring(S.h - 0.18, S.h + 0.12, 0.3, STONE);
  ring(S.h - 0.3, S.h - 0.18, 0.2, STONE_D);
  const pilaster = (x, zf, nz, axis) => {
    // axis 'x': Lisene auf einer Wand mit Normale ±z bei z = zf; 'z': auf Seitenwand (Normale ±x) bei x = zf
    const add = (a0, a1, y0, y1, d, hex) => {
      if (axis === 'x') vb(trim, x + a0, y0, Math.min(zf, zf + nz * d), x + a1, y1, Math.max(zf, zf + nz * d), hex);
      else vb(trim, Math.min(zf, zf + nz * d), y0, x + a0, Math.max(zf, zf + nz * d), y1, x + a1, hex);
    };
    add(-0.3, 0.3, 0.6, S.h - 0.75, 0.13, STONE);
    add(-0.38, 0.38, 0, 0.75, 0.18, STONE_D);
    add(-0.36, 0.36, S.h - 1.0, S.h - 0.75, 0.18, STONE_D);
  };
  for (const x of pil) { pilaster(x, z0, -1, 'x'); collide(x - 0.38, x + 0.38, z0 - 0.18, z0, 1); }
  const sideBays = 6;
  for (let k = 0; k <= sideBays; k++) {
    const z = S.z0 + k * (S.z1 - S.z0) / sideBays;
    pilaster(z, S.x0, -1, 'z'); pilaster(z, S.x1, 1, 'z');
  }
  for (const x of pil) pilaster(x, S.z1, 1, 'x');

  // ---- Fenster im Erdgeschoss: dunkelgrüne Rahmen, Sprossen, Oberlicht, Sandsteinbank, Schlussstein, Markise
  const stripes = canvasTex(64, 8, (x, w, h) => { x.fillStyle = brand; x.fillRect(0, 0, w / 2, h); x.fillStyle = '#f4ead9'; x.fillRect(w / 2, 0, w / 2, h); });
  stripes.wrapS = THREE.RepeatWrapping;
  const zf = z0;                                       // Außenfläche
  for (const o of openings) {
    const w = o.x1 - o.x0, h = o.y1 - o.y0, cx = (o.x0 + o.x1) / 2;
    // Laibung (Sandstein) + Schlussstein
    vb(trim, o.x0 - 0.18, o.y1, zf - 0.06, o.x1 + 0.18, o.y1 + 0.18, zf + 0.02, STONE);
    vb(trim, cx - 0.2, o.y1 - 0.05, zf - 0.1, cx + 0.2, o.y1 + 0.3, zf, STONE_D);
    for (const xx of [o.x0 - 0.14, o.x1]) vb(trim, xx, o.y0, zf - 0.04, xx + 0.14, o.y1, zf + 0.02, STONE);
    if (o.door) {
      // Eingang: Rahmen, Oberlicht mit Sprossen, offene Schiebetüren
      vb(frames, o.x0, o.y0, zf + 0.08, o.x0 + 0.12, o.y1, zf + 0.2, FRAME);
      vb(frames, o.x1 - 0.12, o.y0, zf + 0.08, o.x1, o.y1, zf + 0.2, FRAME);
      vb(frames, o.x0, 3.1, zf + 0.08, o.x1, 3.22, zf + 0.2, FRAME);
      vb(frames, o.x0, o.y1 - 0.1, zf + 0.08, o.x1, o.y1, zf + 0.2, FRAME);
      for (let i = 1; i < 6; i++) vb(frames, o.x0 + i * w / 6 - 0.025, 3.22, zf + 0.1, o.x0 + i * w / 6 + 0.025, o.y1 - 0.1, zf + 0.18, FRAME);
      panes.push(new THREE.PlaneGeometry(w - 0.24, o.y1 - 3.32).rotateY(Math.PI).translate(cx, (3.22 + o.y1 - 0.1) / 2, zf + 0.14));
      for (const [a, b] of [[o.x0 - 1.0, o.x0 + 0.55], [o.x1 - 0.55, o.x1 + 1.0]]) {
        // offene Schiebetüren (innen vor der Wand)
        vb(frames, a, 0.05, zf + T0 + 0.02, b, 0.12, zf + T0 + 0.08, IRON);
        vb(frames, a, 3.0, zf + T0 + 0.02, b, 3.08, zf + T0 + 0.08, IRON);
        panes.push(new THREE.PlaneGeometry(b - a, 2.88).translate((a + b) / 2, 1.56, zf + T0 + 0.05));
      }
      continue;
    }
    // Fensterbank
    vb(trim, o.x0 - 0.22, o.y0 - 0.08, zf - 0.14, o.x1 + 0.22, o.y0, zf + 0.02, STONE);
    // Rahmen, Kämpfer (Oberlicht), Sprossen
    const n = Math.max(2, Math.round(w / 1.05)), ty = o.y1 - 0.85;
    vb(frames, o.x0, o.y0, zf + 0.06, o.x1, o.y0 + 0.1, zf + 0.18, FRAME);
    vb(frames, o.x0, o.y1 - 0.1, zf + 0.06, o.x1, o.y1, zf + 0.18, FRAME);
    vb(frames, o.x0, o.y0, zf + 0.06, o.x0 + 0.1, o.y1, zf + 0.18, FRAME);
    vb(frames, o.x1 - 0.1, o.y0, zf + 0.06, o.x1, o.y1, zf + 0.18, FRAME);
    vb(frames, o.x0, ty - 0.05, zf + 0.06, o.x1, ty + 0.05, zf + 0.18, FRAME);
    for (let i = 1; i < n; i++) vb(frames, o.x0 + i * w / n - 0.04, o.y0, zf + 0.07, o.x0 + i * w / n + 0.04, o.y1, zf + 0.17, FRAME);
    for (let i = 0; i < n * 2; i++) vb(frames, o.x0 + (i + 0.5) * w / (n * 2) - 0.015, ty, zf + 0.1, o.x0 + (i + 0.5) * w / (n * 2) + 0.015, o.y1 - 0.1, zf + 0.15, FRAME);
    vb(frames, o.x0, ty + 0.4, zf + 0.1, o.x1, ty + 0.43, zf + 0.15, FRAME);
    panes.push(new THREE.PlaneGeometry(w - 0.2, h - 0.2).rotateY(Math.PI).translate(cx, (o.y0 + o.y1) / 2, zf + 0.12));
    colliders.push({ minX: o.x0, maxX: o.x1, minY: 0, maxY: o.y1, minZ: zf, maxZ: zf + T0 });
    // Markise: gestreift, schräg, mit Volant
    const aw = w + 0.5, depth = 1.15, drop = 0.55, top = o.y1 + 0.45;
    const g = new THREE.PlaneGeometry(aw, Math.hypot(depth, drop));
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * aw / 0.5);
    g.rotateX(Math.PI / 2 + Math.atan2(drop, depth)).rotateY(Math.PI).translate(cx, top - drop / 2, zf - depth / 2);
    awn.push(g);
    const val = new THREE.PlaneGeometry(aw, 0.24), vuv = val.attributes.uv;
    for (let i = 0; i < vuv.count; i++) vuv.setX(i, vuv.getX(i) * aw / 0.5);
    awn.push(val.rotateY(Math.PI).translate(cx, top - drop - 0.12, zf - depth));
    for (const sx of [-1, 1]) vb(frames, cx + sx * aw / 2 - 0.02, top - drop, zf - depth, cx + sx * aw / 2 + 0.02, top, zf, IRON);
  }

  // ---- Blendfenster im Obergeschoss (vorne, seitlich, hinten): dunkles Glas, Rahmen, Sohlbank, Verdachung
  const blind = (cx, y0, y1, w, face) => {
    // face: { axis: 'z' | 'x', at, n } – Wand mit Normale n (±1) entlang z bzw. x
    const P = (u0, v0, d0, u1, v1, d1, hex, list = frames) => {
      if (face.axis === 'z') vb(list, cx + u0, v0, Math.min(face.at + face.n * d0, face.at + face.n * d1), cx + u1, v1, Math.max(face.at + face.n * d0, face.at + face.n * d1), hex);
      else vb(list, Math.min(face.at + face.n * d0, face.at + face.n * d1), v0, cx + u0, Math.max(face.at + face.n * d0, face.at + face.n * d1), v1, cx + u1, hex);
    };
    const h = y1 - y0, g = new THREE.PlaneGeometry(w, h);
    if (face.axis === 'z') g.rotateY(face.n < 0 ? Math.PI : 0).translate(cx, (y0 + y1) / 2, face.at + face.n * 0.012);
    else g.rotateY(face.n * Math.PI / 2).translate(face.at + face.n * 0.012, (y0 + y1) / 2, cx);
    dark.push(g);
    P(-w / 2, y0, 0, w / 2, y0 + 0.08, 0.06, FRAME); P(-w / 2, y1 - 0.08, 0, w / 2, y1, 0.06, FRAME);
    P(-w / 2, y0, 0, -w / 2 + 0.08, y1, 0.06, FRAME); P(w / 2 - 0.08, y0, 0, w / 2, y1, 0.06, FRAME);
    P(-0.03, y0, 0, 0.03, y1, 0.05, FRAME);
    for (const yy of [y0 + h * 0.36, y0 + h * 0.68]) P(-w / 2, yy - 0.02, 0, w / 2, yy + 0.02, 0.05, FRAME);
    P(-w / 2 - 0.12, y0 - 0.1, 0, w / 2 + 0.12, y0, 0.12, STONE, trim);
    P(-w / 2 - 0.15, y1, 0, w / 2 + 0.15, y1 + 0.12, 0.12, STONE, trim);
    P(-w / 2 - 0.08, y1 + 0.12, 0, w / 2 + 0.08, y1 + 0.2, 0.08, STONE_D, trim);
  };
  const GX0 = EC - 6.4, GX1 = EC + 6.4;               // Giebel über dem Eingang
  for (let i = 0; i < pil.length - 1; i++) {
    const a = pil[i] + 0.3, b = pil[i + 1] - 0.3, c = (a + b) / 2;
    if (c > GX0 - 0.5 && c < GX1 + 0.5) continue;
    for (const s of [-1, 1]) blind(c + s * (b - a) / 4, 5.4, 7.8, Math.min(1.5, (b - a) / 2 - 0.6), { axis: 'z', at: z0, n: -1 });
  }
  for (let k = 0; k < sideBays; k++) {
    const zc = S.z0 + (k + 0.5) * (S.z1 - S.z0) / sideBays;
    blind(zc, 5.4, 7.8, 1.6, { axis: 'x', at: S.x0, n: -1 });
    blind(zc, 5.4, 7.8, 1.6, { axis: 'x', at: S.x1, n: 1 });
  }

  // ---- Giebel über dem Eingang mit geschwungenem Abschluss und Schild
  const GTOP = S.h + 2.9, GBASE = S.h - 0.75;
  const gShape = new THREE.Shape();
  gShape.moveTo(GX0, GBASE); gShape.lineTo(GX1, GBASE); gShape.lineTo(GX1, S.h + 0.6);
  gShape.quadraticCurveTo(GX1 - 1.2, S.h + 0.9, GX1 - 2.2, S.h + 1.7);
  gShape.quadraticCurveTo(EC, GTOP + 0.9, GX0 + 2.2, S.h + 1.7);
  gShape.quadraticCurveTo(GX0 + 1.2, S.h + 0.9, GX0, S.h + 0.6); gShape.closePath();
  const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.45, bevelEnabled: false, curveSegments: 24 });
  { const p = gGeo.attributes.position, uv = gGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + p.getZ(i), p.getY(i)); }
  gGeo.translate(0, 0, z0 - 0.45);
  const gable = new THREE.Mesh(gGeo, brick); gable.castShadow = true; gable.receiveShadow = true; out.add(gable);
  // Sandstein-Abdeckung entlang der Kurve
  const pts = gShape.getPoints(24).filter((p) => p.y > S.h + 0.5);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 0.01) continue;
    const g = new THREE.BoxGeometry(len + 0.06, 0.18, 0.6).rotateZ(Math.atan2(b.y - a.y, b.x - a.x)).translate((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.05, z0 - 0.25);
    trim.push(colorize(g, STONE));
  }
  for (const x of [GX0, GX1]) vb(trim, x - 0.35, GBASE, z0 - 0.6, x + 0.35, S.h + 0.75, z0 - 0.3, STONE);
  // Schild: cremefarben mit Goldrand, roter Schriftzug
  const logo = canvasTex(1024, 320, (x, w, h) => {
    x.fillStyle = '#f6eedf'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#b8913f'; x.lineWidth = 10; x.strokeRect(14, 14, w - 28, h - 28);
    x.lineWidth = 3; x.strokeRect(30, 30, w - 60, h - 60);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#2b4334'; x.font = '600 40px Georgia, serif';
    x.fillText('M Ö B E L H A U S', w / 2, h * 0.2);
    x.fillStyle = brand; x.font = 'italic bold 150px Georgia, "Times New Roman", serif'; x.fillText('Heimelig', w / 2, h * 0.53);
    x.fillStyle = '#2b4334'; x.font = 'italic 38px Georgia, serif'; x.fillText('Wohnen · Schlafen · Deko · Leuchten', w / 2, h * 0.84);
  });
  const logoMat = new THREE.MeshStandardMaterial({ map: logo, roughness: 0.5, emissive: 0xffffff, emissiveMap: logo, emissiveIntensity: 0.18 });
  const logoMesh = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 3.0), logoMat);
  logoMesh.position.set(EC, S.h + 0.95, z0 - 0.535); logoMesh.rotation.y = Math.PI; out.add(logoMesh);
  // Schwelle aus Sandstein unter dem Eingang
  vb(trim, EX0, 0, z0 - 0.3, EX1, 0.055, z0 + T0 + 0.05, STONE_D);
  vb(trim, EC - 4.95, S.h + 0.95 - 1.65, z0 - 0.52, EC + 4.95, S.h + 0.95 + 1.65, z0 - 0.45, STONE_D);

  // ---- Glasvordach über dem Eingang (an Zugstangen), rote Blende
  const CX0 = EX0 - 1.6, CX1 = EX1 + 1.6, CD = 2.8, CY = 4.0;
  vb(frames, CX0, CY, z0 - CD, CX1, CY + 0.06, z0 - CD + 0.08, IRON);
  vb(frames, CX0, CY, z0 - CD, CX0 + 0.08, CY + 0.06, z0, IRON);
  vb(frames, CX1 - 0.08, CY, z0 - CD, CX1, CY + 0.06, z0, IRON);
  for (let x = CX0 + 1.2; x < CX1 - 0.6; x += 1.2) vb(frames, x - 0.03, CY, z0 - CD, x + 0.03, CY + 0.05, z0, IRON);
  panes.push(new THREE.PlaneGeometry(CX1 - CX0, CD).rotateX(-Math.PI / 2).translate((CX0 + CX1) / 2, CY + 0.07, z0 - CD / 2));
  const fascia = canvasTex(1024, 64, (x, w, h) => {
    x.fillStyle = brand; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fbf3e6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic bold 40px Georgia, serif';
    x.fillText('Willkommen · Herzlich willkommen · Willkommen', w / 2, h / 2 + 2);
  });
  const fas = new THREE.Mesh(new THREE.PlaneGeometry(CX1 - CX0, 0.32), new THREE.MeshStandardMaterial({ map: fascia, roughness: 0.6 }));
  fas.position.set((CX0 + CX1) / 2, CY - 0.1, z0 - CD - 0.005); fas.rotation.y = Math.PI; out.add(fas);
  vb(frames, CX0, CY - 0.26, z0 - CD, CX1, CY + 0.06, z0 - CD + 0.004, 0x8d241d);
  for (const x of [CX0 + 0.4, CX1 - 0.4]) {
    const a = new THREE.Vector3(x, CY + 0.06, z0 - CD + 0.1), b = new THREE.Vector3(x, CY + 1.9, z0);
    const d = b.clone().sub(a), g = new THREE.CylinderGeometry(0.025, 0.025, d.length(), 8);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    frames.push(colorize(g, IRON));
  }

  // ---- Wandlaternen an den Lisenen, Pflanzkübel mit Buchskugeln, Gehweg
  const lantern = (x, y, z) => {
    vb(frames, x - 0.03, y - 0.02, z - 0.35, x + 0.03, y + 0.03, z, IRON);
    vb(frames, x - 0.14, y - 0.32, z - 0.5, x + 0.14, y - 0.28, z - 0.22, IRON);
    vb(frames, x - 0.16, y + 0.12, z - 0.52, x + 0.16, y + 0.16, z - 0.2, IRON);
    lamps.push(new THREE.BoxGeometry(0.24, 0.4, 0.24).translate(x, y - 0.08, z - 0.36));
    frames.push(colorize(new THREE.ConeGeometry(0.2, 0.18, 4).rotateY(Math.PI / 4).translate(x, y + 0.25, z - 0.36), IRON));
  };
  for (const x of pil) if (x > S.x0 + 1 && x < S.x1 - 1) lantern(x, 3.35, z0 - 0.13);
  const leaf = [], pots = [];
  const R = rng(3);
  const planter = (x0, x1, zc) => {
    vb(pots, x0, 0, zc - 0.3, x1, 0.55, zc + 0.3, 0x3a3f3c);
    vb(pots, x0 - 0.03, 0.55, zc - 0.33, x1 + 0.03, 0.6, zc + 0.33, 0x2e3230);
    for (let x = x0 + 0.35; x < x1 - 0.2; x += 0.62) leaf.push(new THREE.IcosahedronGeometry(0.3 + R() * 0.06, 1).translate(x + (R() - 0.5) * 0.1, 0.85, zc));
    collide(x0, x1, zc - 0.33, zc + 0.33, 0.6);
  };
  for (const o of openings) if (!o.door) planter(o.x0 + 0.2, o.x1 - 0.2, z0 - 0.75);
  // zwei große Kübel mit Formbäumchen neben dem Eingang
  for (const x of [EX0 - 1.0, EX1 + 1.0]) {
    pots.push(colorize(new THREE.CylinderGeometry(0.42, 0.32, 0.8, 20).translate(x, 0.4, z0 - 0.75), 0x3a3f3c));
    frames.push(colorize(new THREE.CylinderGeometry(0.04, 0.05, 1.3, 8).translate(x, 1.4, z0 - 0.75), 0x5a3e2a));
    leaf.push(new THREE.IcosahedronGeometry(0.55, 2).translate(x, 2.15, z0 - 0.75), new THREE.IcosahedronGeometry(0.36, 1).translate(x, 1.0, z0 - 0.75));
    collide(x - 0.42, x + 0.42, z0 - 1.17, z0 - 0.33, 1.0);
  }
  // Gehweg aus hellen Platten vor dem Haus
  const pave = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#b9b1a4'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#d8d0c2' : '#cfc6b6'; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
  });
  pave.wrapS = pave.wrapT = THREE.RepeatWrapping;
  const pg = new THREE.PlaneGeometry(S.x1 - S.x0 + 1.0, 1.8), puv = pg.attributes.uv;
  for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) * (S.x1 - S.x0 + 1.0) / 1.2, puv.getY(i) * 1.8 / 1.2);
  const pm = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: pave, roughness: 0.8 }));
  pm.rotation.x = -Math.PI / 2; pm.position.set((S.x0 + S.x1) / 2, 0.03, z0 - 0.9); pm.receiveShadow = true; out.add(pm);

  // ---- zusammenfassen
  const add = (list, mat, cast = true) => {
    if (!list.length) return;
    const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = cast; m.receiveShadow = true; out.add(m);
  };
  const clean = (l) => l.map((g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; });
  add(trim, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
  add(frames, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2 }));
  add(pots, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
  add(clean(leaf), new THREE.MeshStandardMaterial({ color: 0x3f6a34, roughness: 0.85 }));
  add(clean(panes), glassInside, false);
  add(clean(dark), new THREE.MeshStandardMaterial({ color: 0x2b3640, roughness: 0.12, metalness: 0.7, envMapIntensity: 1.4 }), false);
  add(clean(lamps), new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffd58a, emissiveIntensity: 0.9, roughness: 0.3 }), false);
  add(clean(awn), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.85, side: THREE.DoubleSide }));
  return { group: out, entrance: { x0: EX0, x1: EX1 }, windows: openings.filter((o) => !o.door) };
}
