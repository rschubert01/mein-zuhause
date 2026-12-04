// Erweiterung: Badewannen & Toiletten, Wand- und Tischleuchten, Dekostapel, große Pflanzenvitrinen & Pflanzenlampen.
// Konvention wie models.js: Ursprung = Mitte unten (Wandobjekte: Mitte, Rückseite bei z = 0), Vorderseite nach +z.
// Leuchtmittel sind nur emissiv (mat.glow) – keine echten Lichtquellen.
import { H } from './models.js';
import * as P from './patterns.js';
import { glaze, matteGlaze, lacquer, wood, metal, leather, enamel } from './models-palettes.js';

const { THREE, mat, cached, tex, G, latheG, superLatheG, superDiscG, mesh, rbox, box, cyl, sph, tor, taperLeg, legs4, knob, finish, mulberry, canvas2d,
  lighten, darken, flame, tubShell, clawFoot, tubTap, waterMat, shade, BOOK_COLORS, BRASS, GOLD } = H;
const XP = {};

// ---------------------------------------------------------------- Helfer
const WHITE_CER = { id: 'weiss', hex: 0xf4f2ee };
const chrome = () => mat.metal({ id: 'chrom', hex: 0xf2f4f7, metal: true, rough: 0.04 });
const bodyMat = (v) => (v.metal ? mat.metal(v) : v.tone || v.paint ? mat.wood(v) : mat.ceramic(v));
const metalOf = (v) => (v.metal || v.paint ? mat.metal(v) : v.tone ? mat.wood(v) : mat.ceramic(v));
const hx = (h) => '#' + h.toString(16).padStart(6, '0');
// Opal-/Milchglas, das leuchtet (Schirme, Kugeln) – opak
const opalMat = (hex = 0xf6f1e6, k = 0.55) => cached(`xopal-${hex}-${k}`, () => new THREE.MeshPhysicalMaterial({ color: hex, emissive: lighten(hex, 0.3), emissiveIntensity: k, roughness: 0.3, clearcoat: 0.6 }));
// satiniertes Glas als Regalboden: OPAK (beim Zielen treffbar), hell und glänzend
const frostMat = () => cached('xfrost', () => new THREE.MeshPhysicalMaterial({ color: 0xc9dbd6, roughness: 0.12, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5 }));
const glassMat = () => mat.glass(0xeaf4f0, 0.13);
const tube = (key, pts, r, seg = 24) => G('xtube' + key, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), seg, r, 8));
// Kegelschirm (offen) aus Metall mit leuchtender Unterseite
function coneShade(g, m, r0, r1, h, x, y, z, rx = 0, rz = 0) {
  const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.set(rx, 0, rz); g.add(s);
  mesh(G(`xcone${r0}|${r1}|${h}`, () => new THREE.CylinderGeometry(r1, r0, h, 24, 1, true)), dsMat(m), 0, 0, 0, s);
  mesh(G('xglowd' + r0, () => new THREE.CircleGeometry(r0 * 0.85, 18)), mat.glow(), 0, -h / 2 + 0.008, 0, s).rotation.x = Math.PI / 2;
  return s;
}
const dsMat = (m) => cached('xds-' + m.uuid, () => { const c = m.clone(); c.side = THREE.DoubleSide; return c; });

// ================================================================ BADEWANNEN
// Einbau-Wanne mit Fliesenschürze (Rückseite an die Wand); Variante = Fliesenfarbe
const tileMat = (v) => cached(`xtile-${v.id}-${v.hex}`, () => new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 0.6, envMapIntensity: 0.6,
  map: tex(`xtile-${v.id}-${v.hex}`, () => canvas2d(256, 256, (x, w) => {
    const c = new THREE.Color(v.hex), gr = '#' + c.clone().lerp(new THREE.Color(0xd8d4cc), 0.6).getHexString();
    x.fillStyle = gr; x.fillRect(0, 0, w, w);
    const r = mulberry(v.hex & 0xffff);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) {   // Metro-Fliesen 10×5 im Verband
      const off = (j % 2) * 32, k = 0.93 + r() * 0.12;
      x.fillStyle = '#' + c.clone().multiplyScalar(k).getHexString();
      x.fillRect(i * 64 + off + 2, j * 32 + 2, 60, 28); if (off) x.fillRect(off - 64 + 2 + i * 0, j * 32 + 2, 0, 0);
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(i * 64 + off + 4, j * 32 + 4, 50, 4);
    }
    for (let j = 1; j < 8; j += 2) { x.fillStyle = '#' + c.clone().multiplyScalar(0.97).getHexString(); x.fillRect(2, j * 32 + 2, 30, 28); }
  }), 2.5) }));
XP.tubTiled = (v) => {
  const g = new THREE.Group(), t = tileMat(v), cer = mat.ceramic(WHITE_CER), m = chrome();
  const W = 1.8, D = 0.82, Hh = 0.56;
  for (const s of [-1, 1]) { box(g, W, Hh, 0.06, t, 0, Hh / 2, s * (D / 2 - 0.03)); box(g, 0.06, Hh, D - 0.12, t, s * (W / 2 - 0.03), Hh / 2, 0); }
  // Ablage aus Fliesen ringsum, Wanne eingelassen
  box(g, W, 0.025, 0.1, cer, 0, Hh + 0.0125, D / 2 - 0.05); box(g, W, 0.025, 0.1, cer, 0, Hh + 0.0125, -D / 2 + 0.05);
  for (const s of [-1, 1]) box(g, 0.12, 0.025, D - 0.2, cer, s * (W / 2 - 0.06), Hh + 0.0125, 0);
  tubShell(g, cer, cer, { A: W / 2 - 0.1, B: D / 2 - 0.09, n: 5, H: Hh - 0.02, y0: 0.04, base: 0.04, wall: 0.03 });
  box(g, W - 0.04, 0.04, D - 0.04, t, 0, 0.02, 0);
  // Armatur & Handbrause auf der Ablage
  cyl(g, 0.016, 0.018, 0.12, m, W / 2 - 0.06, Hh + 0.085, -0.08, 10);
  const sp = tor(g, 0.05, 0.01, m, W / 2 - 0.11, Hh + 0.145, -0.08, 6, 12, Math.PI); sp.rotation.y = 0;
  for (const k of [0.02, 0.08]) cyl(g, 0.018, 0.018, 0.03, m, W / 2 - 0.06, Hh + 0.04, k, 12);
  rbox(g, 0.05, 0.025, 0.2, 0.01, m, W / 2 - 0.05, Hh + 0.04, 0.2);
  // Badezusatz & Handtuch
  mesh(latheG('xbottle', [[0, 0], [0.03, 0], [0.03, 0.12], [0.012, 0.15], [0.012, 0.17], [0, 0.17]], 14), mat.glass(0xd9b38a, 0.6), -W / 2 + 0.08, Hh + 0.025, 0.25, g);
  return finish(g, { w: W, d: D, h: Hh + 0.2, top: Hh + 0.025 });
};
// moderne, kantige Mineralguss-/Steinwanne (matt)
XP.tubStone = (v) => {
  const g = new THREE.Group(), s = mat.ceramic(v), inner = mat.ceramic({ id: 'stein-innen' + v.hex, hex: lighten(v.hex, 0.08), matte: true }), m = mat.metal({ id: 'schwarz', hex: 0x222224, metal: true, rough: 0.55 });
  const top = tubShell(g, s, inner, { A: 0.86, B: 0.4, n: 7, H: 0.55, y0: 0, base: 0.01, wall: 0.08 });
  // Bodenarmatur, schwarz matt, kantig
  box(g, 0.05, 0.94, 0.05, m, 1.0, 0.47, 0);
  box(g, 0.2, 0.04, 0.04, m, 0.92, 0.92, 0);
  box(g, 0.035, 0.08, 0.035, m, 0.84, 0.88, 0);
  box(g, 0.12, 0.01, 0.12, m, 1.0, 0.005, 0);
  return finish(g, { w: 2.06, d: 0.82, h: 0.96, top: null });
};
// runder Holz-Badezuber „Ofuro“ mit Messingreifen und Trittstufe
XP.tubOfuro = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), m = mat.metal(BRASS);
  const R = 0.62, Hh = 0.68;
  mesh(latheG('xofuro', [[0, 0], [R, 0], [R + 0.01, 0.02], [R + 0.02, Hh], [R - 0.05, Hh], [R - 0.06, 0.08], [0, 0.08]], 40), w, 0, 0, 0, g);
  // Fugen der Dauben
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; box(g, 0.004, Hh - 0.02, 0.012, mat.matte(darken(v.hex, 0.4)), Math.cos(a) * (R + 0.017), Hh / 2, Math.sin(a) * (R + 0.017)).rotation.y = -a; }
  for (const y of [0.12, Hh - 0.12]) { const r = tor(g, R + 0.022, 0.012, m, 0, y, 0, 6, 48); r.rotation.x = Math.PI / 2; }
  mesh(superDiscG(R - 0.07, R - 0.07, 2, 40), waterMat(), 0, Hh - 0.12, 0, g).castShadow = false;
  rbox(g, 0.5, 0.2, 0.28, 0.02, w, 0, 0.1, R + 0.2);
  rbox(g, 0.5, 0.025, 0.28, 0.01, w, 0, 0.2, R + 0.2);
  rbox(g, 0.36, 0.06, 0.14, 0.02, w, 0, Hh + 0.03, -R + 0.08);   // Nackenbrett
  return finish(g, { w: 2 * R + 0.06, d: 2 * R + 0.42, h: Hh + 0.06, top: null });
};
// Retro-Wanne auf Sockel mit Zierband
XP.tubPlinth = (v) => {
  const g = new THREE.Group(), o = mat.ceramic(v), inner = mat.ceramic(WHITE_CER), gold = mat.metal(GOLD);
  mesh(superLatheG('xplinth', 0.62, 0.26, 3, [[0.04, 0], [0, 0.03], [0, 0.11], [0.03, 0.14], [0.3, 0.14]], 48), o, 0, 0, 0, g);
  const top = tubShell(g, o, inner, { A: 0.84, B: 0.38, n: 2.6, H: 0.58, y0: 0.13, base: 0.22 });
  const band = mesh(superLatheG('xtubband', 0.86, 0.4, 2.6, [[0.02, 0], [0.012, 0.012], [0.02, 0.024]], 72), gold, 0, top - 0.08, 0, g);
  tubTap(g, gold, -0.82, top - 0.02, -1);
  return finish(g, { w: 1.72, d: 0.8, h: top + 0.24, top: null });
};
// gehämmerte Kupferwanne (Metall außen, Nickel/Weiß innen)
const hammerTex = () => tex('xhammer', () => canvas2d(256, 256, (x, w) => {
  x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, w, w);
  const r = mulberry(77);
  for (let i = 0; i < 260; i++) { const cx = r() * w, cy = r() * w, rr = 6 + r() * 9; const gd = x.createRadialGradient(cx - rr * 0.3, cy - rr * 0.3, 1, cx, cy, rr); gd.addColorStop(0, 'rgba(255,255,255,0.55)'); gd.addColorStop(0.7, 'rgba(160,160,160,0.25)'); gd.addColorStop(1, 'rgba(90,90,90,0.35)'); x.fillStyle = gd; x.beginPath(); x.arc(cx, cy, rr, 0, 6.3); x.fill(); }
}), 3);
XP.tubCopper = (v) => {
  const g = new THREE.Group();
  const o = cached('xhamm-' + v.id + v.hex, () => new THREE.MeshStandardMaterial({ color: v.hex, map: hammerTex(), metalness: 0.85, roughness: 0.3, envMapIntensity: 1.3 }));
  const inner = mat.metal({ id: 'nickel-innen', hex: 0xd8d4c8, metal: true, rough: 0.2 });
  const top = tubShell(g, o, inner, { A: 0.84, B: 0.4, n: 2.2, H: 0.6, y0: 0.02, slipper: 0.16, ends: 2, base: 0.06 });
  const m = mat.metal(v);
  cyl(g, 0.016, 0.016, 0.95, m, 0.98, 0.475, 0, 10);
  tor(g, 0.08, 0.012, m, 0.9, 0.95, 0, 6, 14, Math.PI);
  cyl(g, 0.05, 0.05, 0.01, m, 0.98, 0.005, 0, 16);
  return finish(g, { w: 2.06, d: 0.82, h: top + 0.2, top: null });
};

// ================================================================ TOILETTEN & BIDET
function bowl(g, c, key, z = 0, y = 0.3, seat = null, lid = true) {
  mesh(latheG('xwcfoot' + key, [[0, 0], [0.12, 0], [0.11, 0.04], [0.085, 0.2], [0.11, y], [0, y]], 24), c, 0, 0, z - 0.03, g).scale.set(1, 1, 1.3);
  mesh(superLatheG('xwcbowl', 0.19, 0.25, 2.2, [[0.08, 0], [0.02, 0.06], [0, 0.11], [0.03, 0.12], [0.07, 0.08], [0.11, -0.02]], 40), c, 0, y, z, g);
  mesh(superDiscG(0.1, 0.15, 2.2), waterMat(), 0, y + 0.03, z, g);
  if (seat) {
    const rim = tor(g, 0.17, 0.02, seat, 0, y + 0.13, z + 0.01, 8, 32); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1.3, 1);
    if (lid) { const l = rbox(g, 0.36, 0.44, 0.02, 0.06, seat, 0, y + 0.36, z - 0.23); l.rotation.x = -0.12; }
  }
  return y + 0.13;
}
// modernes Wand-WC mit Vorwandelement und Drückerplatte (steht mit der Rückseite an der Wand)
XP.toiletWall = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), wall = mat.matte(0xe9e6df);
  rbox(g, 0.6, 1.12, 0.2, 0.01, wall, 0, 0.56, 0.1);
  rbox(g, 0.24, 0.16, 0.012, 0.008, chrome(), 0, 1.0, 0.205);
  for (const s of [-1, 1]) rbox(g, 0.1, 0.12, 0.008, 0.008, mat.matte(0xdedede), s * 0.055, 1.0, 0.213);
  // spülrandlose, kantig-runde Keramikschale an der Wand
  mesh(superLatheG('xwallwc', 0.18, 0.27, 3, [[0.05, 0], [0.01, 0.05], [0, 0.17], [0.03, 0.18], [0.07, 0.14], [0.11, 0.04]], 48), c, 0, 0.24, 0.47, g);
  mesh(superDiscG(0.17, 0.26, 3), c, 0, 0.241, 0.47, g).rotation.x = Math.PI;
  mesh(superDiscG(0.09, 0.14, 3), waterMat(), 0, 0.33, 0.47, g);
  rbox(g, 0.36, 0.025, 0.52, 0.012, c, 0, 0.432, 0.46);   // Sitz mit Deckel (zu)
  return finish(g, { w: 0.6, d: 0.74, h: 1.12, top: null });
};
// klassisches Stand-WC mit tiefem Spülkasten und Holzsitz
XP.toiletClassic = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), seat = mat.wood({ id: 'eiche-sitz', hex: 0xb98a5a, tone: [185, 138, 90] }), m = chrome();
  const y = bowl(g, c, 'c', 0.06, 0.3, seat, true);
  rbox(g, 0.44, 0.38, 0.18, 0.03, c, 0, 0.62, -0.18);
  rbox(g, 0.47, 0.04, 0.2, 0.015, c, 0, 0.83, -0.18);
  cyl(g, 0.02, 0.02, 0.02, m, -0.16, 0.76, -0.085, 10).rotation.x = Math.PI / 2;
  box(g, 0.06, 0.01, 0.012, m, -0.13, 0.76, -0.075);
  return finish(g, { w: 0.48, d: 0.72, h: 0.85, top: 0.85 });
};
// Vintage-WC mit Blumendekor und Messinggriff (Tiefspüler)
const floralCer = (v) => cached(`xflorcer-${v.id}-${v.hex}`, () => new THREE.MeshPhysicalMaterial({ roughness: 0.22, clearcoat: 0.7, envMapIntensity: 0.6,
  map: tex(`xflorcer-${v.id}-${v.hex}`, () => canvas2d(256, 128, (x, w, h) => {
    x.fillStyle = '#f7f4ee'; x.fillRect(0, 0, w, h);
    const ink = hx(v.hex), r = mulberry(5);
    x.strokeStyle = ink; x.fillStyle = ink; x.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const cx = 20 + i * 42, cy = 64 + Math.sin(i * 1.7) * 20;
      x.beginPath(); x.moveTo(cx - 20, cy + 26); x.quadraticCurveTo(cx, cy + 6, cx + 22, cy + 22); x.stroke();
      for (let k = 0; k < 5; k++) { const a = k * 1.256; x.beginPath(); x.ellipse(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, 5, 3, a, 0, 6.3); x.fill(); }
      for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 13, cy + 14, 7, 3, s * 0.6, 0, 6.3); x.fill(); }
      x.beginPath(); x.arc(cx + 18 * (r() - 0.5), cy - 22, 2.5, 0, 6.3); x.fill();
    }
    x.fillRect(0, 6, w, 3); x.fillRect(0, h - 9, w, 3);
  })) }));
XP.toiletFloral = (v) => {
  const g = new THREE.Group(), c = floralCer(v), plain = mat.ceramic(WHITE_CER), seat = mat.wood({ id: 'mahagoni-sitz', hex: 0x5a2a1c, tone: [112, 50, 34] }), m = mat.metal(BRASS);
  const y = bowl(g, c, 'f', 0.06, 0.3, seat, true);
  mesh(latheG('xvtank', [[0, 0], [0.2, 0], [0.22, 0.05], [0.22, 0.3], [0.24, 0.33], [0.24, 0.36], [0, 0.36]], 32), c, 0, 0.5, -0.2, g).scale.set(1, 1, 0.45);
  rbox(g, 0.5, 0.03, 0.22, 0.012, plain, 0, 0.875, -0.2);
  const lever = box(g, 0.1, 0.012, 0.012, m, -0.2, 0.8, -0.1); lever.rotation.z = 0.2; sph(g, 0.014, mat.ceramic(WHITE_CER), -0.25, 0.81, -0.1, 8);
  return finish(g, { w: 0.5, d: 0.72, h: 0.9, top: 0.9 });
};
// WC mit Mittelhoch-Spülkasten im Holzkasten und Zugkette
XP.toiletCabinet = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), c = mat.ceramic(WHITE_CER), m = mat.metal(BRASS);
  const zb = -0.26;
  bowl(g, c, 'h', 0.04, 0.3, w, true);
  rbox(g, 0.5, 0.42, 0.2, 0.01, w, 0, 1.32, zb + 0.1);
  for (const [bw, bh, y] of [[0.42, 0.3, 1.32]]) rbox(g, bw, bh, 0.01, 0.006, w, 0, y, zb + 0.205);
  rbox(g, 0.54, 0.04, 0.23, 0.01, w, 0, 1.55, zb + 0.11);
  for (const s of [-1, 1]) { const br = box(g, 0.025, 0.14, 0.14, w, s * 0.2, 1.06, zb + 0.07); }
  cyl(g, 0.018, 0.018, 0.68, m, 0, 0.78, zb + 0.05, 10);
  const bend = tor(g, 0.07, 0.018, m, 0, 0.45, zb + 0.12, 8, 12, Math.PI / 2); bend.rotation.set(0, Math.PI / 2, Math.PI);
  for (let i = 0; i < 14; i++) tor(g, 0.007, 0.002, m, 0.2, 1.08 - i * 0.022, zb + 0.16, 4, 8).rotation.y = (i % 2) * Math.PI / 2;
  mesh(latheG('xwcgrip', [[0, 0], [0.012, 0.005], [0.014, 0.05], [0.006, 0.07], [0, 0.07]], 10), mat.wood(v), 0.2, 0.73, zb + 0.16, g);
  return finish(g, { w: 0.54, d: 0.62, h: 1.57, top: null });
};
// Bidet (Stand-Bidet mit Standarmatur)
XP.bidet = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), m = chrome();
  mesh(latheG('xbidfoot', [[0, 0], [0.13, 0], [0.12, 0.04], [0.09, 0.2], [0.13, 0.3], [0, 0.3]], 24), c, 0, 0, 0, g).scale.set(1, 1, 1.4);
  mesh(superLatheG('xbidbowl', 0.18, 0.26, 2.3, [[0.08, 0], [0.02, 0.05], [0, 0.1], [0.03, 0.11], [0.07, 0.07], [0.12, 0.0]], 40), c, 0, 0.3, 0.02, g);
  mesh(superDiscG(0.07, 0.12, 2.3), mat.ceramic(WHITE_CER), 0, 0.31, 0.03, g);
  cyl(g, 0.012, 0.014, 0.08, m, 0, 0.45, -0.17, 10);
  const sp = tor(g, 0.04, 0.009, m, 0, 0.49, -0.13, 6, 12, Math.PI); sp.rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) sph(g, 0.016, m, s * 0.06, 0.43, -0.18, 8);
  return finish(g, { w: 0.38, d: 0.56, h: 0.5, top: null });
};

// ================================================================ WANDLEUCHTEN (place 'wall')
// Messing-Gelenkarm mit Stoffschirm
XP.wallSwing = (v) => {
  const g = new THREE.Group(), m = metalOf(v);
  rbox(g, 0.07, 0.14, 0.025, 0.01, m, 0, 0, 0.0125);
  cyl(g, 0.01, 0.01, 0.12, m, 0.0, 0, 0.04, 8);
  const a1 = cyl(g, 0.008, 0.008, 0.3, m, 0, 0.0, 0.18, 8); a1.rotation.x = Math.PI / 2;
  sph(g, 0.016, m, 0, 0, 0.33, 10);
  const a2 = cyl(g, 0.008, 0.008, 0.22, m, 0, 0.06, 0.4, 8); a2.rotation.x = 0.9;
  cyl(g, 0.006, 0.006, 0.06, m, 0, 0.13, 0.47, 6);
  shade(g, { id: 'xleinen', name: 'Leinen', hex: 0xece2cc }, 0.11, 0.075, 0.15, 0.2);
  g.children[g.children.length - 2].position.z = 0.47; g.children[g.children.length - 1].position.z = 0.47;
  return finish(g, { w: 0.24, d: 0.6, h: 0.42, top: null, wallY: 1.6 });
};
// Opalglaskugel auf runder Rosette
XP.wallGlobe = (v) => {
  const g = new THREE.Group(), m = metalOf(v);
  cyl(g, 0.06, 0.06, 0.02, m, 0, 0, 0.01, 24).rotation.x = Math.PI / 2;
  const arm = cyl(g, 0.012, 0.012, 0.12, m, 0, 0, 0.08, 10); arm.rotation.x = Math.PI / 2;
  cyl(g, 0.035, 0.03, 0.04, m, 0, 0.0, 0.16, 16).rotation.x = 0;
  sph(g, 0.1, opalMat(), 0, 0.1, 0.16, 24);
  return finish(g, { w: 0.22, d: 0.28, h: 0.32, top: null, wallY: 1.75 });
};
// Muschel-/Fächerleuchte (Art déco), Licht strahlt nach oben
XP.wallShell = (v) => {
  const g = new THREE.Group(), m = metalOf(v);
  const geo = G('xshell', () => {
    const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.01 + Math.sin(t * Math.PI / 2) * 0.17, -0.12 + t * 0.2 + Math.sin(t * Math.PI) * 0.02)); }
    const l = new THREE.LatheGeometry(pts, 24, -Math.PI / 2, Math.PI);
    const p = l.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.05 * Math.cos(a * 18); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    l.computeVertexNormals(); return l;
  });
  mesh(geo, dsMat(m), 0, 0, 0.004, g);
  mesh(G('xshellglow', () => new THREE.CircleGeometry(0.15, 20, 0, Math.PI)), mat.glow(0xfff0d0), 0, 0.075, 0.01, g).rotation.x = Math.PI / 2;
  sph(g, 0.02, m, 0, -0.12, 0.02, 10);
  return finish(g, { w: 0.36, d: 0.2, h: 0.24, top: null, wallY: 1.8 });
};
// zweiarmiger Kerzen-Wandleuchter mit Kristalltropfen
XP.wallCandles = (v) => {
  const g = new THREE.Group(), m = metalOf(v), wax = mat.matte(0xf6f0e2);
  mesh(latheG('xbackplate', [[0, -0.1], [0.025, -0.09], [0.035, 0], [0.025, 0.09], [0, 0.11]], 16), m, 0, 0, 0, g).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    mesh(tube('candarm' + s, [[0, -0.02, 0.02], [s * 0.06, -0.06, 0.07], [s * 0.13, -0.02, 0.1], [s * 0.15, 0.04, 0.1]], 0.007, 20), m, 0, 0, 0, g);
    mesh(latheG('xcandcup', [[0, 0], [0.015, 0], [0.032, 0.02], [0.035, 0.03], [0.012, 0.03], [0, 0.03]], 14), m, s * 0.15, 0.03, 0.1, g);
    cyl(g, 0.012, 0.012, 0.13, wax, s * 0.15, 0.125, 0.1, 10);
    flame(g, s * 0.15, 0.205, 0.1, 1.2);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; mesh(G('xdrop', () => new THREE.OctahedronGeometry(0.008)), H.crystalMat(), s * 0.15 + Math.cos(a) * 0.033, 0.015, 0.1 + Math.sin(a) * 0.033, g).scale.set(1, 1.8, 1); }
  }
  return finish(g, { w: 0.36, d: 0.14, h: 0.34, top: null, wallY: 1.7 });
};
// Laternen-Wandleuchte (Glaslaterne an geschwungenem Arm)
XP.wallLantern = (v) => {
  const g = new THREE.Group(), m = metalOf(v), gl = glassMat();
  rbox(g, 0.08, 0.2, 0.02, 0.008, m, 0, 0, 0.01);
  mesh(tube('lanternarm', [[0, -0.05, 0.02], [0, -0.03, 0.12], [0, 0.04, 0.17], [0, 0.12, 0.18]], 0.008, 20), m, 0, 0, 0, g);
  const L = new THREE.Group(); L.position.set(0, -0.12, 0.18); g.add(L);
  box(L, 0.14, 0.015, 0.14, m, 0, 0, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(L, 0.01, 0.2, 0.01, m, sx * 0.065, 0.1, sz * 0.065);
  for (const [w, d, x, z] of [[0.12, 0.003, 0, 0.065], [0.12, 0.003, 0, -0.065], [0.003, 0.12, 0.065, 0], [0.003, 0.12, -0.065, 0]]) box(L, w, 0.19, d, gl, x, 0.1, z);
  mesh(G('xlanroof', () => new THREE.ConeGeometry(0.11, 0.08, 4).rotateY(Math.PI / 4)), m, 0, 0.24, 0, L);
  tor(L, 0.02, 0.004, m, 0, 0.3, 0, 5, 12);
  cyl(L, 0.012, 0.012, 0.06, mat.matte(0xf6f0e2), 0, 0.045, 0, 10); flame(L, 0, 0.09, 0, 1.4);
  sph(L, 0.03, mat.glow(0xffe2a8), 0, 0.09, 0, 10).scale.set(1, 1.3, 1);
  return finish(g, { w: 0.2, d: 0.28, h: 0.48, top: null, wallY: 1.75 });
};
// Bilderleuchte (Picture Light) – kommt über ein Bild
XP.pictureLight = (v) => {
  const g = new THREE.Group(), m = metalOf(v);
  rbox(g, 0.1, 0.05, 0.02, 0.008, m, 0, 0, 0.01);
  for (const s of [-1, 1]) { const a = cyl(g, 0.006, 0.006, 0.14, m, s * 0.035, 0.03, 0.07, 8); a.rotation.x = 1.2; }
  const hd = new THREE.Group(); hd.position.set(0, 0.075, 0.14); g.add(hd);
  const sh = mesh(G('xpicsh', () => new THREE.CylinderGeometry(0.035, 0.035, 0.5, 20, 1, true, Math.PI, Math.PI).rotateZ(Math.PI / 2)), dsMat(m), 0, 0, 0, hd); sh.rotation.x = 0.7;
  for (const s of [-1, 1]) cyl(hd, 0.035, 0.035, 0.008, m, s * 0.25, 0, 0, 16).rotation.z = Math.PI / 2;
  box(hd, 0.46, 0.01, 0.03, mat.glow(0xfff0d0), 0, -0.012, 0.012).rotation.x = 0.7;
  return finish(g, { w: 0.52, d: 0.2, h: 0.14, top: null, wallY: 2.0 });
};

// ================================================================ TISCH- & SCHREIBTISCHLEUCHTEN (place 'top')
// Gelenk-Schreibtischlampe mit Federn
XP.deskArticulated = (v) => {
  const g = new THREE.Group(), m = metalOf(v), st = chrome();
  cyl(g, 0.09, 0.1, 0.03, m, 0, 0.015, 0, 28);
  cyl(g, 0.02, 0.02, 0.04, m, 0, 0.05, 0, 10);
  const a1 = cyl(g, 0.008, 0.008, 0.36, m, 0.06, 0.22, 0, 8); a1.rotation.z = -0.35;
  const s1 = cyl(g, 0.004, 0.004, 0.28, st, 0.08, 0.2, 0.012, 6); s1.rotation.z = -0.35;
  sph(g, 0.014, m, 0.12, 0.39, 0, 8);
  const a2 = cyl(g, 0.008, 0.008, 0.34, m, 0.0, 0.47, 0, 8); a2.rotation.z = 1.1;
  const s2 = cyl(g, 0.004, 0.004, 0.26, st, 0.0, 0.46, 0.012, 6); s2.rotation.z = 1.1;
  coneShade(g, m, 0.075, 0.03, 0.13, -0.17, 0.5, 0, 0, -0.9);
  return finish(g, { w: 0.4, d: 0.2, h: 0.62, top: null });
};
// Pilzlampe (Mushroom Lamp) aus Opalglas
XP.deskMushroom = (v) => {
  const g = new THREE.Group(), o = opalMat(v.hex, 0.45);
  mesh(latheG('xmushbase', [[0, 0], [0.09, 0], [0.095, 0.012], [0.05, 0.03], [0.035, 0.12], [0.03, 0.2], [0, 0.2]], 28), o, 0, 0, 0, g);
  mesh(latheG('xmushcap', [[0, 0.17], [0.06, 0.18], [0.15, 0.2], [0.18, 0.225], [0.17, 0.25], [0.12, 0.3], [0.05, 0.33], [0, 0.335]], 32), o, 0, 0.0, 0, g);
  return finish(g, { w: 0.36, d: 0.36, h: 0.34, top: null });
};
// Doppel-Bankerlampe mit farbigem Emailleschirm
XP.deskBanker = (v) => {
  const g = new THREE.Group(), m = mat.metal(BRASS), sh = cached('xbank-' + v.hex, () => new THREE.MeshPhysicalMaterial({ color: v.hex, roughness: 0.18, clearcoat: 1, side: THREE.DoubleSide, emissive: darken(v.hex, 0.6), emissiveIntensity: 0.5 }));
  rbox(g, 0.4, 0.03, 0.17, 0.012, m, 0, 0.015, 0);
  cyl(g, 0.01, 0.01, 0.28, m, 0, 0.17, -0.03, 8);
  const bar = cyl(g, 0.008, 0.008, 0.36, m, 0, 0.31, -0.01, 8); bar.rotation.z = Math.PI / 2;
  const s = mesh(G('xbankshade', () => new THREE.CylinderGeometry(0.075, 0.075, 0.42, 24, 1, true, 0, Math.PI)), sh, 0, 0.33, 0.015, g); s.rotation.z = Math.PI / 2;
  mesh(G('xbankglow', () => new THREE.PlaneGeometry(0.4, 0.11)), mat.glow(0xfff4d6), 0, 0.33, 0.015, g).rotation.x = Math.PI / 2;
  cyl(g, 0.004, 0.004, 0.08, m, 0.1, 0.23, 0.04, 4);
  return finish(g, { w: 0.44, d: 0.19, h: 0.42, top: null });
};
// Kugelleuchte: Opalkugel auf Sockel
XP.deskGlobe = (v) => {
  const g = new THREE.Group(), m = metalOf(v);
  mesh(latheG('xglobase', [[0, 0], [0.07, 0], [0.075, 0.015], [0.04, 0.03], [0.03, 0.08], [0.045, 0.1], [0, 0.1]], 24), m, 0, 0, 0, g);
  sph(g, 0.13, opalMat(0xf7f2e8, 0.6), 0, 0.22, 0, 28);
  return finish(g, { w: 0.26, d: 0.26, h: 0.35, top: null });
};
// Messing-Bogen-Tischlampe mit hängender Glaskugel
XP.deskArc = (v) => {
  const g = new THREE.Group(), m = metalOf(v);
  rbox(g, 0.16, 0.025, 0.12, 0.01, mat.marble('xnero', [40, 40, 42], [200, 200, 200]), -0.1, 0.0125, 0);
  mesh(tube('deskarc', [[-0.1, 0.02, 0], [-0.1, 0.25, 0], [-0.06, 0.42, 0], [0.05, 0.47, 0], [0.12, 0.42, 0]], 0.007, 30), m, 0, 0, 0, g);
  cyl(g, 0.002, 0.002, 0.08, m, 0.12, 0.38, 0, 4);
  sph(g, 0.07, opalMat(0xf6efe0, 0.55), 0.12, 0.28, 0, 20);
  cyl(g, 0.02, 0.018, 0.02, m, 0.12, 0.345, 0, 12);
  return finish(g, { w: 0.4, d: 0.14, h: 0.5, top: null });
};
// Tiffany-Lampe mit Libellen-Bleiglasschirm
const tiffanyMat = () => cached('xtiffany', () => {
  const t = tex('xtiffany', () => canvas2d(512, 128, (x, w, h) => {
    const cols = ['#d99a3a', '#c8862c', '#e6b24c', '#8a9a4a', '#4f7a5a', '#3f5a7a', '#b8573a'];
    const r = mulberry(31);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 24; i++) { x.fillStyle = cols[Math.floor(r() * 3) + (j > 2 ? 3 : 0)]; x.fillRect(i * w / 24, j * h / 4, w / 24, h / 4); }
    // Libellen
    for (let k = 0; k < 6; k++) {
      const cx = (k + 0.5) * w / 6, cy = h * 0.55;
      x.fillStyle = '#3a6a8a'; for (const s of [-1, 1]) for (const dy of [-6, 6]) { x.beginPath(); x.ellipse(cx + s * 16, cy + dy, 16, 6, s * (dy < 0 ? -0.3 : 0.3), 0, 6.3); x.fill(); }
      x.fillStyle = '#2a2a3a'; x.fillRect(cx - 2, cy - 18, 4, 40);
    }
    x.strokeStyle = '#2b2620'; x.lineWidth = 2;
    for (let i = 0; i <= 24; i++) { x.beginPath(); x.moveTo(i * w / 24, 0); x.lineTo(i * w / 24, h); x.stroke(); }
    for (let j = 0; j <= 4; j++) { x.beginPath(); x.moveTo(0, j * h / 4); x.lineTo(w, j * h / 4); x.stroke(); }
  }));
  return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.3, side: THREE.DoubleSide });
});
XP.deskTiffany = (v) => {
  const g = new THREE.Group(), m = metalOf(v);
  mesh(latheG('xtifbase', [[0, 0], [0.1, 0], [0.1, 0.02], [0.05, 0.05], [0.025, 0.1], [0.018, 0.36], [0, 0.36]], 24), m, 0, 0, 0, g);
  mesh(latheG('xtifshade', [[0.21, 0.32], [0.2, 0.36], [0.16, 0.44], [0.08, 0.5], [0.03, 0.52]], 32), tiffanyMat(), 0, 0, 0, g);
  sph(g, 0.02, m, 0, 0.525, 0, 8);
  sph(g, 0.045, mat.glow(0xffe2b0), 0, 0.37, 0, 10);
  return finish(g, { w: 0.42, d: 0.42, h: 0.55, top: null });
};
// Kerzenlampe: Leuchterfuß mit kleinem Faltenschirm
XP.deskCandle = (v) => {
  const g = new THREE.Group(), m = metalOf(v);
  mesh(latheG('xclbase', [[0, 0], [0.065, 0], [0.065, 0.012], [0.03, 0.03], [0.02, 0.07], [0.03, 0.09], [0.012, 0.12], [0.014, 0.28], [0.022, 0.29], [0, 0.3]], 20), m, 0, 0, 0, g);
  cyl(g, 0.011, 0.011, 0.07, mat.matte(0xf6f0e2), 0, 0.33, 0, 10);
  shade(g, { id: 'xplissee-' + v.id, name: 'Plissee', hex: 0xf1e6d2 }, 0.09, 0.05, 0.12, 0.39, true);
  return finish(g, { w: 0.18, d: 0.18, h: 0.45, top: null });
};

// ================================================================ DEKOSTAPEL (place 'top')
const SCHEMES = {
  dunkel: [0x5b2a2a, 0x2f4a3a, 0x24324f, 0x6e5232, 0x3d3d3d],
  leinen: [0xd8ccb2, 0xc9b896, 0xe8dfcc, 0xb8a68a, 0xf0e8da],
  pastell: [0xe9d5c9, 0xc9d3dc, 0xe6dcc0, 0xd6cce0, 0xf1e9dc],
  schwarzgold: [0x1f1f21, 0x2a2826, 0x3a3634, 0x1b1a1e, 0x26221f],
  erde: [0xa8603c, 0x7a5e44, 0xc69a3e, 0x5e4636, 0xd6c3a3],
  ozean: [0x1d4d57, 0x93a6b8, 0x22304e, 0xa8bfd2, 0x3f6270],
};
const scheme = (id, name, hex) => ({ id, name, hex, books: SCHEMES[id] });
function bookStack(g, cols, n, y0 = 0, seed = 3, gild = true) {
  const r = mulberry(seed); let y = y0;
  for (let i = 0; i < n; i++) {
    const h = 0.03 + r() * 0.025, w = 0.2 + r() * 0.07, d = 0.14 + r() * 0.04, col = cols[i % cols.length];
    const b = new THREE.Group(); b.position.set((r() - 0.5) * 0.02, y, 0); b.rotation.y = (r() - 0.5) * 0.35; g.add(b);
    rbox(b, w, h, d, 0.004, mat.matte(col), 0, h / 2, 0);
    box(b, w - 0.012, h - 0.008, d - 0.004, mat.matte(0xefe6d2), 0.006, h / 2, 0);
    if (gild) box(b, 0.004, h * 0.4, d * 0.9, mat.metal(GOLD), -w / 2 - 0.001, h / 2, 0);
    y += h;
  }
  return y;
}
const BOOKVARS = [scheme('dunkel', 'Antik dunkel', 0x5b2a2a), scheme('leinen', 'Leinen natur', 0xd8ccb2), scheme('schwarzgold', 'Schwarz-Gold', 0x1f1f21), scheme('erde', 'Erdtöne', 0xa8603c), scheme('ozean', 'Blau-Petrol', 0x1d4d57)];
const BOOKVARS2 = [scheme('pastell', 'Pastell', 0xe9d5c9), scheme('leinen', 'Leinen natur', 0xd8ccb2), scheme('dunkel', 'Antik dunkel', 0x5b2a2a), scheme('ozean', 'Blau-Petrol', 0x1d4d57)];
XP.stackBooksCandle = (v) => {
  const g = new THREE.Group(), y = bookStack(g, v.books, 4, 0, 11);
  const brass = mat.metal(BRASS);
  mesh(latheG('xcholder', [[0, 0], [0.05, 0], [0.05, 0.008], [0.02, 0.02], [0.016, 0.05], [0.03, 0.06], [0, 0.06]], 16), brass, 0.04, y, 0.0, g);
  cyl(g, 0.022, 0.022, 0.14, mat.matte(0xf3ead6), 0.04, y + 0.13, 0, 14); flame(g, 0.04, y + 0.215, 0, 1.3);
  return finish(g, { w: 0.28, d: 0.2, h: y + 0.24, top: null });
};
XP.stackBooksVase = (v) => {
  const g = new THREE.Group(), y = bookStack(g, v.books, 3, 0, 17, false);
  const vase = mat.ceramic({ id: 'xbudvase', hex: 0xece6da, matte: true });
  mesh(latheG('xbud', [[0, 0], [0.035, 0], [0.045, 0.04], [0.035, 0.09], [0.012, 0.12], [0.016, 0.14], [0, 0.13]], 18), vase, -0.04, y, 0, g);
  const st = mat.matte(0x5f7a3a);
  for (const [a, h] of [[0.15, 0.2], [-0.25, 0.17], [0.4, 0.15]]) { const s = cyl(g, 0.002, 0.002, h, st, -0.04 + Math.sin(a) * h / 2, y + 0.12 + h / 2, 0, 4); s.rotation.z = -a; sph(g, 0.016, mat.shiny([0xf3e6c8, 0xe6b8a0, 0xd9c8e6][Math.abs(Math.round(a * 10)) % 3]), -0.04 + Math.sin(a) * h, y + 0.12 + Math.cos(a) * h, 0, 8); }
  sph(g, 0.03, mat.matte(0xb8a07a), 0.08, y + 0.025, 0.03, 10).scale.set(1, 0.6, 1);
  return finish(g, { w: 0.28, d: 0.2, h: y + 0.34, top: null });
};
// Hutschachteln (drei runde Schachteln mit Mustern & Bändern)
const HATS = {
  toile: [(S) => P.toile(S, { bg: [242, 243, 244], fg: [42, 62, 100] }), (S) => P.stripes(S, { a: [42, 62, 100], b: [242, 240, 234], n: 10 }), (S) => P.dots(S, { bg: [240, 236, 228], fg: [42, 62, 100], n: 10, r: 0.1 })],
  schwarz: [(S) => P.stripes(S, { a: [30, 30, 32], b: [238, 232, 220], n: 12 }), (S) => P.damask(S, { bg: [30, 30, 32], fg: [168, 138, 72] }), (S) => P.dots(S, { bg: [238, 232, 220], fg: [30, 30, 32], n: 8, r: 0.12 })],
  blumen: [(S) => P.ditsy(S, { bg: [244, 238, 226], colors: ['#d9a24a', '#c96f4a', '#8a9a6a'], n: 60, seed: 4 }), (S) => P.gingham(S, { bg: [244, 240, 230], fg: [196, 150, 90], n: 6 }), (S) => P.floral(S, { bg: [238, 226, 204], petal: '#c9784a', center: '#f2c45a', leaf: '#7a8a5a', n: 3, seed: 5 })],
  lavendel: [(S) => P.trellis(S, { bg: [236, 230, 242], fg: [150, 128, 186] }), (S) => P.stripes(S, { a: [180, 164, 210], b: [246, 242, 248], n: 10 }), (S) => P.ditsy(S, { bg: [246, 242, 248], colors: ['#9f8cc0', '#c3b1d6', '#8fae80'], n: 60, seed: 6 })],
  terra: [(S) => P.artdeco(S, { bg: [184, 100, 63], fg: [242, 226, 200] }), (S) => P.stripes(S, { a: [184, 100, 63], b: [240, 228, 210], n: 8 }), (S) => P.dots(S, { bg: [240, 228, 210], fg: [120, 70, 40], n: 9, r: 0.1 })],
};
const hatMat = (key, k) => cached(`xhat-${key}-${k}`, () => new THREE.MeshStandardMaterial({ map: tex(`xhat-${key}-${k}`, () => HATS[key][k](128), 2), roughness: 0.85 }));
XP.stackHatboxes = (v) => {
  const g = new THREE.Group(); let y = 0;
  [[0.21, 0.17], [0.17, 0.14], [0.13, 0.11]].forEach(([r, h], i) => {
    const m = hatMat(v.id, i), lid = hatMat(v.id, (i + 1) % 3);
    const b = new THREE.Group(); b.position.y = y; b.rotation.y = i * 0.7; g.add(b);
    cyl(b, r, r, h - 0.03, m, 0, (h - 0.03) / 2, 0, 32);
    cyl(b, r + 0.006, r + 0.006, 0.04, lid, 0, h - 0.02, 0, 32);
    const band = tor(b, r + 0.008, 0.004, mat.matte(v.hex), 0, h - 0.04, 0, 4, 40); band.rotation.x = Math.PI / 2;
    if (i === 2) { const bow = sph(b, 0.03, mat.matte(v.hex), 0, h + 0.008, 0, 10); bow.scale.set(1.6, 0.4, 0.8); }
    y += h;
  });
  return finish(g, { w: 0.44, d: 0.44, h: y + 0.02, top: y });
};
// Holzkisten-Stapel (Obstkisten)
function crate(g, w, x, y, z, W, D, Hh, ry = 0) {
  const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = ry; g.add(c);
  for (const s of [-1, 1]) { box(c, 0.018, Hh, D, w, s * (W / 2 - 0.009), Hh / 2, 0); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(c, W - 0.036, Hh * 0.22, 0.012, w, 0, Hh * (0.15 + k * 0.33), s * (D / 2 - 0.006));
  for (let k = 0; k < 4; k++) box(c, W - 0.036, 0.012, D / 4 - 0.01, w, 0, 0.006, -D / 2 + (k + 0.5) * D / 4);
  box(c, 0.08, 0.025, 0.004, mat.matte(0x2a2420), 0, Hh * 0.5, D / 2 + 0.001);
}
XP.stackCrates = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  crate(g, w, 0, 0, 0, 0.5, 0.34, 0.28);
  crate(g, w, 0.03, 0.28, 0, 0.42, 0.3, 0.24, 0.12);
  // Inhalt: Äpfel/Wolle, kleine Pflanze
  for (let i = 0; i < 5; i++) sph(g, 0.035, mat.shiny([0xc9784a, 0xd9a24a, 0xb8473a][i % 3]), -0.12 + i * 0.06, 0.3, 0.03 * ((i % 2) * 2 - 1), 10);
  return finish(g, { w: 0.5, d: 0.36, h: 0.52, top: 0.52 });
};
// Tablett-Stapel mit Tasse & Kerze
XP.stackTrays = (v) => {
  const g = new THREE.Group(), m = bodyMat(v);
  let y = 0;
  for (const [w, d] of [[0.42, 0.3], [0.34, 0.24], [0.26, 0.18]]) {
    rbox(g, w, 0.01, d, 0.004, m, 0, y + 0.005, 0);
    for (const s of [-1, 1]) { rbox(g, w, 0.025, 0.008, 0.003, m, 0, y + 0.017, s * (d / 2 - 0.004)); rbox(g, 0.008, 0.025, d, 0.003, m, s * (w / 2 - 0.004), y + 0.017, 0); }
    y += 0.03;
  }
  const cer = mat.ceramic({ id: 'xcup', hex: 0xf4f0e8 });
  cyl(g, 0.055, 0.05, 0.008, cer, -0.05, y + 0.004, 0, 18);
  mesh(latheG('xcupb', [[0, 0], [0.028, 0], [0.04, 0.05], [0.038, 0.05], [0.026, 0.006], [0, 0.006]], 18), cer, -0.05, y + 0.008, 0, g);
  tor(g, 0.014, 0.004, cer, -0.012, y + 0.035, 0, 5, 10);
  cyl(g, 0.034, 0.034, 0.003, mat.matte(0x6a4a32), -0.05, y + 0.05, 0, 14);
  cyl(g, 0.03, 0.03, 0.07, mat.glass(0xe0c89a, 0.5), 0.07, y + 0.035, 0, 14); cyl(g, 0.027, 0.027, 0.04, mat.matte(0xf3ead6), 0.07, y + 0.022, 0, 14); flame(g, 0.07, y + 0.05, 0);
  return finish(g, { w: 0.42, d: 0.3, h: y + 0.1, top: null });
};
// Vintage-Koffer-Stapel (place 'floor')
XP.stackSuitcases = (v) => {
  const g = new THREE.Group(), l = mat.fabric(v), brass = mat.metal(BRASS), strap = mat.fabric({ id: 'xstrap', hex: 0x3a2a1e, leather: true });
  let y = 0;
  [[0.72, 0.22, 0.46, 0], [0.62, 0.2, 0.4, 0.15], [0.5, 0.17, 0.34, -0.1]].forEach(([w, h, d, ry], i) => {
    const c = new THREE.Group(); c.position.y = y; c.rotation.y = ry; g.add(c);
    const m = i === 1 ? mat.fabric({ ...v, id: v.id + '-2', hex: darken(v.hex, 0.18) }) : l;
    rbox(c, w, h, d, 0.025, m, 0, h / 2, 0);
    rbox(c, w + 0.004, 0.012, d + 0.004, 0.005, strap, 0, h * 0.62, 0);
    for (const s of [-1, 1]) { rbox(c, 0.035, h + 0.006, d + 0.006, 0.008, strap, s * w * 0.3, h / 2, 0); box(c, 0.03, 0.03, 0.01, brass, s * w * 0.3, h * 0.62, d / 2 + 0.006); }
    const hd = tor(c, 0.04, 0.008, strap, 0, h * 0.62, d / 2 + 0.01, 5, 12, Math.PI); hd.rotation.x = -Math.PI / 2;
    y += h;
  });
  return finish(g, { w: 0.74, d: 0.48, h: y, top: y });
};
// Kerzengruppe auf Büchern
XP.stackCandles = (v) => {
  const g = new THREE.Group(), y = bookStack(g, SCHEMES[v.books || 'leinen'], 2, 0, 23, false);
  rbox(g, 0.24, 0.012, 0.16, 0.006, mat.metal(BRASS), 0, y + 0.006, 0);
  const wax = mat.matte(v.hex);
  for (const [x, z, h, r] of [[-0.07, 0.02, 0.18, 0.03], [0.0, -0.03, 0.12, 0.028], [0.07, 0.025, 0.08, 0.026]]) { cyl(g, r, r, h, wax, x, y + 0.012 + h / 2, z, 16); flame(g, x, y + 0.012 + h + 0.015, z, 1.2); }
  return finish(g, { w: 0.28, d: 0.2, h: y + 0.23, top: null });
};

// ================================================================ PFLANZENVITRINEN (leer, mit LED-Leiste; Böden opak = treffbar)
// W×D×Ht, levels = Oberkanten der Böden, doors = Anzahl Glastüren, frame = 'metall' | 'holz'
function plantCabinet(v, { W, D, Ht, legs = 0.1, levels, doors, muntins = false, crown = false }) {
  const g = new THREE.Group(), fm = v.tone || (v.paint && !v.metalFrame) ? mat.wood(v) : mat.metal(v), gl = glassMat(), fr = frostMat();
  const F = v.tone ? 0.035 : 0.022, y0 = legs;
  // Füße
  legs4(g, W, D, F / 2, (x, z) => (v.tone ? taperLeg(g, legs, F * 0.6, F * 0.45, fm, x, z) : cyl(g, F * 0.45, F * 0.45, legs, fm, x, legs / 2, z, 8)));
  // Pfosten
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, F, Ht - y0, F, fm, sx * (W / 2 - F / 2), y0 + (Ht - y0) / 2, sz * (D / 2 - F / 2));
  // Rahmen unten/oben
  for (const y of [y0 + F / 2, Ht - F / 2]) { for (const sz of [-1, 1]) box(g, W, F, F, fm, 0, y, sz * (D / 2 - F / 2)); for (const sx of [-1, 1]) box(g, F, F, D, fm, sx * (W / 2 - F / 2), y, 0); }
  // Boden unten (opak) und Deckel
  box(g, W - 2 * F, 0.012, D - 2 * F, fr, 0, y0 + F - 0.006, 0);
  box(g, W, 0.02, D, fm, 0, Ht + 0.01, 0);
  if (crown) rbox(g, W + 0.06, 0.04, D + 0.04, 0.012, fm, 0, Ht + 0.04, 0);
  // Zwischenböden: satiniertes Glas (opak, treffbar) mit schmalen Auflageleisten
  for (const y of levels) {
    box(g, W - 2 * F, 0.008, D - 2 * F, fr, 0, y - 0.004, 0);
    for (const sx of [-1, 1]) box(g, 0.012, 0.012, D - 2 * F, fm, sx * (W / 2 - F - 0.006), y - 0.014, 0);
  }
  // Seiten & Rückwand: Klarglas
  const gh = Ht - y0 - 2 * F;
  for (const sx of [-1, 1]) box(g, 0.004, gh, D - 2 * F, gl, sx * (W / 2 - F / 2), y0 + F + gh / 2, 0);
  box(g, W - 2 * F, gh, 0.004, gl, 0, y0 + F + gh / 2, -D / 2 + F / 2);
  // Glastüren mit schmalem Rahmen (nur senkrechte Profile → beim Zielen nicht im Weg)
  const dw = (W - 2 * F) / doors, zf = D / 2 - F / 2 + 0.003;
  for (let i = 0; i < doors; i++) {
    const cx = -W / 2 + F + (i + 0.5) * dw;
    box(g, dw - 0.006, gh, 0.004, gl, cx, y0 + F + gh / 2, zf + 0.004);
    for (const s of [-1, 1]) box(g, 0.016, gh, 0.012, fm, cx + s * (dw / 2 - 0.008), y0 + F + gh / 2, zf + 0.006);
    if (muntins) for (let k = 0; k < levels.length; k++) {   // Sprossen genau auf Bodenhöhe (verdecken die Bodenkante, nicht den Blick)
      box(g, dw - 0.02, 0.012, 0.01, fm, cx, levels[k] - 0.006, zf + 0.007);
    }
    const hx2 = cx + (i % 2 ? -1 : 1) * (dw / 2 - 0.03);
    cyl(g, 0.006, 0.006, 0.1, mat.metal(GOLD), hx2, y0 + F + gh * 0.5, zf + 0.022, 8);
  }
  // LED-Pflanzenleiste unter dem Deckel (leuchtet)
  box(g, W - 2 * F - 0.06, 0.016, 0.03, mat.metal({ id: 'xled', hex: 0xd8d8dc, metal: true, rough: 0.3 }), 0, Ht - F - 0.012, 0.02);
  box(g, W - 2 * F - 0.08, 0.004, 0.022, mat.glow(0xfff2e0), 0, Ht - F - 0.022, 0.02);
  return finish(g, { w: W + (crown ? 0.06 : 0), d: D + 0.03, h: Ht + (crown ? 0.06 : 0.02), top: Ht + (crown ? 0.06 : 0.02) });
}
// Gewächshausschrank im Ikea-Hack-Stil: Metallrahmen, zwei Glastüren, vier Ebenen
XP.cabinetMetal = (v) => plantCabinet(v, { W: 1.2, D: 0.48, Ht: 1.9, legs: 0.08, levels: [0.56, 1.02, 1.47], doors: 2 });
// Vitrine mit Holzrahmen, Sprossen und Kranzprofil
XP.cabinetWood = (v) => plantCabinet(v, { W: 1.0, D: 0.45, Ht: 1.86, legs: 0.16, levels: [0.62, 1.06, 1.48], doors: 2, muntins: true, crown: true });
// schmale Turmvitrine
XP.cabinetTower = (v) => plantCabinet(v, { W: 0.52, D: 0.44, Ht: 1.92, legs: 0.08, levels: [0.52, 0.96, 1.42], doors: 1 });

// ================================================================ PFLANZENLAMPEN (place 'top', leuchtend)
const GROW = { warm: 0xfff0d8, violett: 0xe0a8ff };
const growVar = (id, name, frame, light) => { const { fam, tk, ...f } = frame; return { ...f, id, name, glow: GROW[light] }; };   // ohne fam: Name bleibt fest
const growFrame = (v) => (v.metal ? mat.metal(v) : mat.metal({ ...v, paint: true }));
// LED-Leiste auf Füßchen (überspannt Pflanzen)
XP.growBar = (v) => {
  const g = new THREE.Group(), m = growFrame(v);
  const W = 0.6, Hh = 0.34;
  for (const s of [-1, 1]) { box(g, 0.012, Hh, 0.012, m, s * (W / 2 - 0.01), Hh / 2, 0); rbox(g, 0.05, 0.008, 0.1, 0.003, m, s * (W / 2 - 0.01), 0.004, 0); }
  rbox(g, W, 0.02, 0.05, 0.006, m, 0, Hh + 0.01, 0);
  box(g, W - 0.04, 0.004, 0.036, mat.glow(v.glow), 0, Hh - 0.001, 0);
  return finish(g, { w: W, d: 0.1, h: Hh + 0.02, top: Hh + 0.02 });
};
// Schwanenhals-Pflanzenlampe auf beschwertem Fuß
XP.growGooseneck = (v) => {
  const g = new THREE.Group(), m = growFrame(v);
  cyl(g, 0.06, 0.065, 0.02, m, 0, 0.01, 0, 20);
  mesh(tube('gooseneck', [[0, 0.02, 0], [0, 0.18, 0], [0.02, 0.32, 0], [0.09, 0.38, 0], [0.16, 0.35, 0]], 0.006, 30), mat.metal({ id: 'xgoose', hex: 0x2a2a2c, metal: true, rough: 0.5 }), 0, 0, 0, g);
  const hd = cyl(g, 0.045, 0.04, 0.03, m, 0.17, 0.335, 0, 18); hd.rotation.z = -0.4;
  const gd = mesh(G('xgrowdisc', () => new THREE.CircleGeometry(0.036, 18)), mat.glow(v.glow), 0.175, 0.319, 0, g); gd.rotation.set(Math.PI / 2, 0.4, 0); gd.rotation.order = 'ZXY'; gd.rotation.z = -0.4;
  return finish(g, { w: 0.24, d: 0.13, h: 0.4, top: null });
};
// Halo-Ring auf Stab (zum Hinstellen neben die Pflanze)
XP.growHalo = (v) => {
  const g = new THREE.Group(), m = growFrame(v);
  cyl(g, 0.05, 0.055, 0.015, m, 0, 0.0075, 0, 18);
  cyl(g, 0.005, 0.005, 0.42, m, 0, 0.21, 0, 6);
  const arm = cyl(g, 0.004, 0.004, 0.09, m, 0.045, 0.42, 0, 6); arm.rotation.z = Math.PI / 2;
  const ring = tor(g, 0.09, 0.012, m, 0.13, 0.42, 0, 8, 32); ring.rotation.x = Math.PI / 2;
  const glow = tor(g, 0.09, 0.006, mat.glow(v.glow), 0.13, 0.41, 0, 6, 32); glow.rotation.x = Math.PI / 2;
  return finish(g, { w: 0.34, d: 0.2, h: 0.44, top: null });
};
// Kuppel-Pflanzenleuchte an Bogenarm
XP.growDome = (v) => {
  const g = new THREE.Group(), m = growFrame(v);
  rbox(g, 0.14, 0.02, 0.14, 0.008, m, -0.12, 0.01, 0);
  mesh(tube('growdome', [[-0.12, 0.02, 0], [-0.12, 0.3, 0], [-0.08, 0.42, 0], [0.04, 0.45, 0], [0.1, 0.42, 0]], 0.007, 30), m, 0, 0, 0, g);
  mesh(latheG('xgrowdome', [[0.11, 0], [0.105, 0.03], [0.08, 0.065], [0.03, 0.085], [0, 0.088]], 24), dsMat(m), 0.1, 0.32, 0, g);
  mesh(G('xgrowdomedisc', () => new THREE.CircleGeometry(0.09, 24)), mat.glow(v.glow), 0.1, 0.33, 0, g).rotation.x = Math.PI / 2;
  return finish(g, { w: 0.36, d: 0.22, h: 0.47, top: null });
};

// ================================================================ KATALOG
const BAD = (o) => ({ cat: 'Möbel', sub: 'Badmöbel', room: 'bad', place: 'floor', ...o });
const WL = (o) => ({ cat: 'Leuchten', sub: 'Wandleuchten', place: 'wall', ...o });
const TL = (o) => ({ cat: 'Leuchten', sub: 'Tischleuchten', place: 'top', ...o });
const ST = (o) => ({ cat: 'Deko', sub: 'Dekostapel', place: 'top', ...o });
const PV = (o) => ({ cat: 'Möbel', sub: 'Pflanzenregale & Vitrinen', place: 'floor', ...o });
const PL = (o) => ({ cat: 'Leuchten', sub: 'Pflanzenlampen', place: 'top', ...o });
const M = (...f) => f.map((x) => metal(x));
const LQ = (...f) => f.map((x) => lacquer(x));
const GZ = (...f) => f.map((x) => glaze(x));
const MG = (...f) => f.map((x) => matteGlaze(x));
const WD = (...f) => f.map((x) => wood(x));

export const EXTRA_PRODUCTS = [
  // Badewannen
  BAD({ id: 'wanne-einbau', name: 'Einbauwanne mit Metro-Fliesenschürze', style: ['Landhaus', 'Vintage', 'Modern'], variants: GZ('weiss', 'himmelblau', 'taubenblau', 'sand', 'anthrazit', 'terrakotta', 'petrol', 'elfenbein', 'schwarz'), build: XP.tubTiled }),
  BAD({ id: 'wanne-stein', name: 'Mineralguss-Wanne „Monolith“ kantig', style: ['Modern'], variants: MG('weiss', 'kitt', 'greige', 'anthrazit', 'sand', 'schwarz', 'taupe'), build: XP.tubStone }),
  BAD({ id: 'wanne-ofuro', name: 'Runder Holz-Badezuber „Ofuro“', style: ['Modern', 'Landhaus', 'Boho'], variants: WD('eiche', 'teak', 'esche', 'raeuchereiche', 'kiefer', 'nussbaum'), build: XP.tubOfuro }),
  BAD({ id: 'wanne-sockel', name: 'Retro-Wanne auf Sockel mit Goldband', style: ['Vintage', 'Romantisch'], variants: GZ('elfenbein', 'taubenblau', 'nachtblau', 'petrol', 'ocker', 'schwarz', 'butter', 'kobalt', 'mauve'), build: XP.tubPlinth }),
  BAD({ id: 'wanne-kupfer', name: 'Gehämmerte Metallwanne „Bateau“', style: ['Vintage', 'Boho', 'Dark Academia'], variants: M('kupfer', 'messing', 'nickel', 'bronze', 'silber'), build: XP.tubCopper }),
  // Toiletten & Bidet
  BAD({ id: 'wc-wand', name: 'Wand-WC spülrandlos mit Drückerplatte', style: ['Modern'], variants: [...GZ('weiss', 'schwarz', 'anthrazit'), ...MG('kitt', 'greige', 'taubenblau', 'sand')], build: XP.toiletWall }),
  BAD({ id: 'wc-klassik', name: 'Stand-WC klassisch mit Eichensitz', style: ['Landhaus', 'Klassisch'], variants: GZ('weiss', 'elfenbein', 'creme', 'grau', 'himmelblau', 'schwarz'), build: XP.toiletClassic }),
  BAD({ id: 'wc-blumendekor', name: 'Vintage-WC mit Blumendekor', style: ['Vintage', 'Romantisch', 'Cottagecore'], variants: [
    { id: 'delfter-blau', name: 'Dekor Delfter Blau', hex: 0x3f62a0 }, { id: 'kobalt', name: 'Dekor Kobalt', hex: 0x2b4a8c }, { id: 'sepia', name: 'Dekor Sepia', hex: 0x7a5038 },
    { id: 'mauve', name: 'Dekor Mauve', hex: 0x93708a }, { id: 'schwarz', name: 'Dekor Schwarz', hex: 0x252527 }, { id: 'moos', name: 'Dekor Moosgrün', hex: 0x5a6e44 }], build: XP.toiletFloral }),
  BAD({ id: 'wc-holzkasten', name: 'WC mit Spülkasten im Holzgehäuse & Zugkette', style: ['Vintage', 'Dark Academia'], variants: WD('nussbaum', 'mahagoni', 'eiche', 'kirsche', 'ebenholz', 'raeuchereiche'), build: XP.toiletCabinet }),
  BAD({ id: 'bidet', name: 'Stand-Bidet mit Armatur', style: ['Vintage', 'Klassisch'], variants: GZ('weiss', 'elfenbein', 'creme', 'himmelblau', 'schwarz', 'anthrazit', 'taubenblau'), build: XP.bidet }),
  // Wandleuchten
  WL({ id: 'wandlampe-gelenkarm', name: 'Wandleuchte mit Gelenkarm & Leinenschirm', style: ['Modern', 'Vintage'], variants: [...M('messing', 'nickel', 'eisen', 'bronze'), ...LQ('weiss', 'ocker', 'petrol')], build: XP.wallSwing }),
  WL({ id: 'wandlampe-opalkugel', name: 'Wandleuchte Opalglaskugel', style: ['Vintage', 'Modern', 'Romantisch'], variants: M('messing', 'gold', 'chrom', 'eisen', 'kupfer', 'nickel'), build: XP.wallGlobe }),
  WL({ id: 'wandlampe-muschel', name: 'Art-déco-Muschelleuchte', style: ['Vintage', 'Romantisch'], variants: [...M('gold', 'messing', 'silber', 'rosegold'), ...LQ('elfenbein', 'schwarz')], build: XP.wallShell }),
  WL({ id: 'wandlampe-kerzen', name: 'Kerzen-Wandleuchter zweiarmig mit Kristallen', style: ['Romantisch', 'Goth', 'Dark Academia'], variants: M('gold', 'messing', 'silber', 'bronze', 'eisen'), build: XP.wallCandles }),
  WL({ id: 'wandlampe-laterne', name: 'Laternen-Wandleuchte', style: ['Landhaus', 'Vintage', 'Goth'], variants: [...M('eisen', 'messing', 'bronze', 'kupfer'), ...LQ('weiss', 'taubenblau')], build: XP.wallLantern }),
  WL({ id: 'wandlampe-bilder', name: 'Bilderleuchte (über Bildern)', style: ['Dark Academia', 'Vintage'], variants: M('messing', 'gold', 'nickel', 'bronze', 'eisen', 'chrom'), build: XP.pictureLight }),
  // Tisch- & Schreibtischleuchten
  TL({ id: 'tischlampe-gelenk', name: 'Gelenk-Schreibtischlampe mit Federn', style: ['Modern', 'Vintage', 'Dark Academia'], variants: [...LQ('schwarz', 'weiss', 'ocker', 'petrol', 'taubenblau', 'kitt'), ...M('messing', 'chrom')], build: XP.deskArticulated }),
  TL({ id: 'tischlampe-pilz', name: 'Pilzlampe aus Opalglas', style: ['Modern', 'Cottagecore', 'Boho'], variants: GZ('elfenbein', 'butter', 'aprikose', 'lachs', 'lavendel', 'eisblau', 'ocker', 'taupe', 'mokka'), build: XP.deskMushroom }),
  TL({ id: 'tischlampe-bankier-doppel', name: 'Doppel-Bankerlampe mit Emailleschirm', style: ['Dark Academia', 'Vintage'], variants: [enamel('tannengruen'), enamel('nachtblau'), enamel('bordeaux'), enamel('ocker'), enamel('schwarz'), enamel('petrol'), enamel('elfenbein')], build: XP.deskBanker }),
  TL({ id: 'tischlampe-kugel', name: 'Kugelleuchte Opal auf Messingfuß', style: ['Modern', 'Romantisch'], variants: [...M('messing', 'chrom', 'kupfer'), ...LQ('schwarz', 'kitt', 'terrakotta')], build: XP.deskGlobe }),
  TL({ id: 'tischlampe-bogen', name: 'Bogen-Tischlampe mit Glaskugel', style: ['Modern', 'Vintage'], variants: M('messing', 'gold', 'eisen', 'nickel', 'rosegold'), build: XP.deskArc }),
  TL({ id: 'tischlampe-tiffany', name: 'Tiffany-Lampe „Libelle“', style: ['Vintage', 'Dark Academia', 'Romantisch'], variants: M('bronze', 'messing', 'eisen', 'kupfer'), build: XP.deskTiffany }),
  TL({ id: 'tischlampe-kerze', name: 'Kerzenleuchter-Lampe mit Plisseeschirm', style: ['Romantisch', 'Vintage'], variants: [...M('silber', 'gold', 'messing', 'bronze'), ...LQ('elfenbein', 'schwarz')], build: XP.deskCandle }),
  // Dekostapel
  ST({ id: 'stapel-buecher-kerze', name: 'Bücherstapel mit Kerze', style: ['Dark Academia', 'Vintage'], variants: BOOKVARS, build: XP.stackBooksCandle }),
  ST({ id: 'stapel-buecher-vase', name: 'Bücherstapel mit Blumenvase', style: ['Romantisch', 'Landhaus', 'Cottagecore'], variants: BOOKVARS2, build: XP.stackBooksVase }),
  ST({ id: 'stapel-hutschachteln', name: 'Hutschachtel-Stapel (3 Stück)', style: ['Romantisch', 'Vintage'], variants: [
    { id: 'toile', name: 'Toile Blau', hex: 0x2a3e64 }, { id: 'schwarz', name: 'Schwarz-Creme', hex: 0x1e1e20 }, { id: 'blumen', name: 'Blümchen Ocker', hex: 0xc69a3e },
    { id: 'lavendel', name: 'Lavendel', hex: 0x9f8cc0 }, { id: 'terra', name: 'Terrakotta Art déco', hex: 0xb8643f }], build: XP.stackHatboxes }),
  ST({ id: 'stapel-kisten', name: 'Holzkisten-Stapel mit Äpfeln', style: ['Landhaus', 'Cottagecore', 'Boho'], variants: WD('kiefer', 'eiche', 'gekalkt', 'teak', 'raeuchereiche'), build: XP.stackCrates }),
  ST({ id: 'stapel-tabletts', name: 'Tablett-Stapel mit Tasse & Kerze', style: ['Modern', 'Gemütlich'], variants: [...M('messing', 'eisen'), ...WD('eiche', 'nussbaum'), ...LQ('kitt', 'terrakotta', 'taubenblau')], build: XP.stackTrays }),
  ST({ id: 'stapel-koffer', name: 'Vintage-Kofferstapel (3 Stück)', style: ['Vintage', 'Dark Academia'], place: 'floor', variants: [leather('cognac'), leather('mokka'), leather('haselnuss'), leather('schwarz'), leather('ziegel'), leather('taupe')], build: XP.stackSuitcases }),
  ST({ id: 'stapel-kerzen', name: 'Kerzengruppe auf Büchern', style: ['Romantisch', 'Goth', 'Gemütlich'], variants: [
    { id: 'elfenbein', name: 'Elfenbein', hex: 0xf1e8d6 }, { id: 'schwarz', name: 'Schwarz', hex: 0x232124, books: 'schwarzgold' }, { id: 'aubergine', name: 'Aubergine', hex: 0x4a1f3a, books: 'dunkel' },
    { id: 'ocker', name: 'Ocker', hex: 0xc8952e, books: 'erde' }, { id: 'taubenblau', name: 'Taubenblau', hex: 0x93a6b8, books: 'ozean' }, { id: 'aprikose', name: 'Aprikose', hex: 0xeab08a, books: 'pastell' }], build: XP.stackCandles }),
  // Pflanzenvitrinen (leer – Pflanzen auf die Glasböden stellen)
  PV({ id: 'pflanzenvitrine-metall', name: 'Pflanzen-Glasvitrine „Orangerie“ 120 cm mit LED', style: ['Modern', 'Landhaus', 'Dark Academia'], variants: [...M('eisen', 'messing', 'gold', 'bronze'), ...LQ('weiss', 'anthrazit', 'taubenblau').map((x) => ({ ...x, metalFrame: true }))], build: XP.cabinetMetal }),
  PV({ id: 'pflanzenvitrine-holz', name: 'Pflanzenvitrine mit Holzrahmen & Sprossen', style: ['Landhaus', 'Vintage', 'Romantisch'], variants: [...WD('eiche', 'nussbaum', 'gekalkt', 'mahagoni', 'kiefer'), ...LQ('elfenbein', 'schwarz', 'taubenblau')], build: XP.cabinetWood }),
  PV({ id: 'pflanzenvitrine-turm', name: 'Schmale Pflanzenvitrine „Turm“ mit LED', style: ['Modern', 'Boho'], variants: [...M('eisen', 'messing', 'chrom'), ...LQ('weiss', 'kitt', 'petrol').map((x) => ({ ...x, metalFrame: true }))], build: XP.cabinetTower }),
  // Pflanzenlampen
  PL({ id: 'pflanzenlampe-leiste', name: 'Pflanzenlampe LED-Leiste auf Füßchen', style: ['Modern'], variants: [
    growVar('schwarz-warm', 'Schwarz · Warmweiß', metal('eisen'), 'warm'), growVar('weiss-warm', 'Weiß · Warmweiß', lacquer('weiss'), 'warm'), growVar('messing-warm', 'Messing · Warmweiß', metal('messing'), 'warm'),
    growVar('schwarz-violett', 'Schwarz · Vollspektrum violett', metal('eisen'), 'violett'), growVar('weiss-violett', 'Weiß · Vollspektrum violett', lacquer('weiss'), 'violett')], build: XP.growBar }),
  PL({ id: 'pflanzenlampe-schwanenhals', name: 'Pflanzenlampe mit Schwanenhals', style: ['Modern', 'Boho'], variants: [
    growVar('schwarz-warm', 'Schwarz · Warmweiß', metal('eisen'), 'warm'), growVar('kitt-warm', 'Kitt · Warmweiß', lacquer('kitt'), 'warm'), growVar('kupfer-warm', 'Kupfer · Warmweiß', metal('kupfer'), 'warm'),
    growVar('schwarz-violett', 'Schwarz · Vollspektrum violett', metal('eisen'), 'violett')], build: XP.growGooseneck }),
  PL({ id: 'pflanzenlampe-halo', name: 'Halo-Pflanzenlicht auf Stab', style: ['Modern', 'Boho'], variants: [
    growVar('gold-warm', 'Gold · Warmweiß', metal('gold'), 'warm'), growVar('schwarz-warm', 'Schwarz · Warmweiß', metal('eisen'), 'warm'), growVar('weiss-violett', 'Weiß · Vollspektrum violett', lacquer('weiss'), 'violett'),
    growVar('gold-violett', 'Gold · Vollspektrum violett', metal('gold'), 'violett')], build: XP.growHalo }),
  PL({ id: 'pflanzenlampe-kuppel', name: 'Pflanzenleuchte Kuppel an Bogenarm', style: ['Vintage', 'Modern'], variants: [
    growVar('messing-warm', 'Messing · Warmweiß', metal('messing'), 'warm'), growVar('petrol-warm', 'Petrol · Warmweiß', lacquer('petrol'), 'warm'), growVar('schwarz-warm', 'Schwarz · Warmweiß', metal('eisen'), 'warm'),
    growVar('messing-violett', 'Messing · Vollspektrum violett', metal('messing'), 'violett')], build: XP.growDome }),
];
export { XP };
