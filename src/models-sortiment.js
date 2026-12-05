// Sortiment „Wohnwelt modern“: organische, moderne Möbel (Bouclé, Kurven, Pilzfuß, Acryl, Stahlrohr, Pastell-Lack),
// Leuchten & Spiegel in Blob-/Wellenform, Kissen & Plaids in Rot-Rosa mit vielen Mustern, Vasen, Kerzen, Tabletts,
// Dekostapel & Kleinkram (Zeitschriften, Coffee-Table-Bücher, Aschenbecher, Streichhölzer, Untersetzer …).
// Außerdem: zusätzliche Farben & Muster für bestehende Artikel (extendVariants, läuft in products.js NACH diversify).
// Konvention wie models.js: Ursprung = Mitte unten (Wandobjekte: Mitte, Rückseite bei z = 0), Vorderseite nach +z, Meter.
import { H, pat, WOOD } from './models.js';
import * as P from './patterns.js';
import * as PL from './models-palettes.js';
import { mergeGeometries as mergeG } from 'three/addons/utils/BufferGeometryUtils.js';

const { THREE, mat, cached, tex, G, latheG, superLatheG, mesh, rbox, box, cyl, sph, tor, taperLeg, legs4, finish, mulberry, canvas2d,
  lighten, darken, flame, BRASS, GOLD, BLACKM } = H;
const { velvet, boucle, cord, linen, chenille, leather, lacquer, glaze, matteGlaze, wood, metal } = PL;
const R = P.rgb;
const css = (h) => '#' + h.toString(16).padStart(6, '0');
const TAU = Math.PI * 2;
const OAK = WOOD[0];
const CHROME = { id: 'chrom', hex: 0xf2f4f7, metal: true, rough: 0.04 };
const WHITE_CER = { id: 'sweiss', hex: 0xf6f4ef };

// ================================================================ Materialien
// farbiges Acryl/Plexiglas (durchscheinend)
const acryl = (v) => cached(`sacryl-${v.id}-${v.hex}`, () => new THREE.MeshPhysicalMaterial({ color: v.hex, roughness: 0.05, transparent: true, opacity: v.op ?? 0.6,
  clearcoat: 1, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide }));
const stone = (v) => mat.marble('s-' + v.id, v.stone[0], v.stone[1]);
// Material passend zur Variante: Stoff, Acryl, Stein, Metall, Holz/Lack, sonst Keramik/Glas
const vm = (v) => (v.acryl ? acryl(v) : v.stone ? stone(v) : v.velvet || v.leather || v.weave || v.pattern ? mat.fabric(v) : v.metal ? mat.metal(v)
  : v.paint || v.tone ? mat.wood(v) : mat.ceramic(v));
// leuchtendes Opalglas (nur emissiv)
const opal = (hex, k = 0.5) => cached(`sopal-${hex}-${k}`, () => new THREE.MeshPhysicalMaterial({ color: hex, emissive: lighten(hex, 0.3), emissiveIntensity: k, roughness: 0.3, clearcoat: 0.6 }));
const wax = (hex) => mat.matte(hex);

// ================================================================ Varianten-Bausteine
const AC = (id, name, hex, op = 0.6) => ({ id: 'acryl-' + id, name: 'Acryl ' + name, hex, acryl: true, op });
const ACRYL = [AC('rosa', 'Rosa', 0xf3a6bf), AC('kirsch', 'Kirschrot', 0xd8283c, 0.65), AC('orange', 'Orange', 0xf08a3c), AC('lila', 'Lila', 0xb48ae0), AC('blau', 'Blau', 0x4a7ad8),
  AC('mint', 'Mint', 0x8fd8bc), AC('gelb', 'Zitronengelb', 0xf2d84a), AC('rauch', 'Rauchgrau', 0x6a625c, 0.7), AC('klar', 'Klar', 0xe6f0f0, 0.3), AC('pink', 'Pink', 0xe8508f, 0.62)];
const GLAS = (id, name, hex, op = 0.5) => ({ id: 'glas-' + id, name, hex, glass: true, op });
const GLASSES = [GLAS('rosa', 'Roséglas', 0xf1a9b8, 0.45), GLAS('kirsch', 'Kirschrotes Glas', 0xc8283a, 0.55), GLAS('orange', 'Orangeglas', 0xf08a3c), GLAS('bernstein', 'Bernsteinglas', 0xd18a2e, 0.55),
  GLAS('flieder', 'Fliederglas', 0xb7a0d8, 0.45), GLAS('blau', 'Blauglas', 0x4a72b8), GLAS('gruen', 'Flaschengrünes Glas', 0x3f7a52, 0.55), GLAS('klar', 'Klarglas', 0xe6f0f0, 0.3),
  GLAS('rauch', 'Rauchglas', 0x6a625c, 0.55), GLAS('pink', 'Pinkes Glas', 0xe8508f, 0.5), GLAS('tuerkis', 'Türkisglas', 0x4aa3a0, 0.5)];
const glasses = (...ids) => ids.map((id) => GLASSES.find((g) => g.id === 'glas-' + id));
const STONES = [
  { id: 'carrara', name: 'Marmor Carrara', hex: 0xecebe8, stone: [[238, 236, 232], [150, 150, 156]] },
  { id: 'rosa', name: 'Marmor Rosa', hex: 0xe8c4bc, stone: [[234, 200, 192], [180, 120, 120]] },
  { id: 'nero', name: 'Marmor Nero', hex: 0x2a2a2c, stone: [[44, 44, 46], [180, 176, 170]] },
  { id: 'verde', name: 'Marmor Verde', hex: 0x2f5a48, stone: [[48, 88, 70], [196, 210, 196]] },
  { id: 'travertin', name: 'Travertin', hex: 0xd9c8aa, stone: [[222, 204, 172], [190, 168, 132]] },
  { id: 'rosso', name: 'Marmor Rosso', hex: 0x7a3a34, stone: [[124, 58, 52], [210, 190, 180]] },
];
const stones = (...ids) => ids.map((id) => STONES.find((s) => s.id === id));
// Farbschema mit mehreren Farben (Stapel, Sets): {id, name, hex, cols}
const sch = (id, name, cols) => ({ id, name, hex: cols[0], cols });
const SCHEMES = [
  sch('kirsch-rosa', 'Kirschrot & Rosa', [0xc8283a, 0xf2a7b8, 0xf6e8e0, 0xe8506a, 0x8e1c2c]),
  sch('bonbon', 'Bonbon', [0xf3a6bf, 0xf2d84a, 0x8fd8bc, 0xb48ae0, 0xf08a3c]),
  sch('pastell', 'Pastell', [0xe9d5c9, 0xc9d3dc, 0xe6dcc0, 0xd6cce0, 0xf1e9dc]),
  sch('kraeftig', 'Kräftig bunt', [0x2a4a9a, 0xe8506a, 0xf2b13a, 0x1e8a6a, 0xd8283c]),
  sch('erde', 'Terrakotta & Sand', [0xb8643f, 0xd6c3a3, 0x7a5e44, 0xc69a3e, 0xefe2c9]),
  sch('schwarzweiss', 'Schwarz-Weiß', [0x1d1d1f, 0xf4f3ef, 0x8c8b87, 0x2a2826, 0xe6e2da]),
  sch('lila-orange', 'Lila & Orange', [0x8a5ac8, 0xf08a3c, 0xf3c6a0, 0x5a3a8a, 0xf6e8e0]),
  sch('mint-kobalt', 'Mint & Kobalt', [0x8fd8bc, 0x2b4a8c, 0xf4f3ef, 0x5aaba8, 0xc7dbeb]),
];
const schemes = (...ids) => ids.map((id) => SCHEMES.find((s) => s.id === id));
// kuratierte Liste: diversify streicht hier nichts (Rot/Rosa ausdrücklich erwünscht), Nuancen pro Artikel gibt es trotzdem
const C = (...lists) => { const l = lists.flat(); l.curated = true; return l; };
const LQ = (...f) => f.map((x) => lacquer(x));
const GZ = (...f) => f.map((x) => glaze(x));
const MGZ = (...f) => f.map((x) => matteGlaze(x));
const MT = (...f) => f.map((x) => metal(x));
const WDV = (...f) => f.map((x) => wood(x));

// ================================================================ Muster (neu, dm-/Möbelhaus-Stil) – für neue Artikel und als Zusatz für bestehende
const NP = (id, name, hex, make, rep = 2.5) => pat('n-' + id, name, hex, make, rep);
export const NEW_PATTERNS = [
  // Karo
  NP('vichy-kirsch', 'Vichy Kirschrot', 0xe8a0a8, (S) => P.gingham(S, { bg: R(0xfbf3f0), fg: R(0xc8283a), n: 5 })),
  NP('vichy-pink-orange', 'Vichy Pink-Orange', 0xf2a07a, (S) => P.gingham(S, { bg: R(0xf8b8c8), fg: R(0xf08a3c), n: 5 })),
  NP('vichy-kobalt', 'Vichy Kobalt', 0x9aaad8, (S) => P.gingham(S, { bg: R(0xf4f3ef), fg: R(0x2b4a9a), n: 5 })),
  NP('karo-wellig-rosa', 'Welliges Karo Rosa-Rot', 0xe08890, (S) => P.wavyGingham(S, { bg: R(0xf6d6dc), fg: R(0xd8283c), n: 3 })),
  NP('karo-wellig-lila', 'Welliges Karo Flieder-Butter', 0xd6c8a8, (S) => P.wavyGingham(S, { bg: R(0xf2e2a0), fg: R(0x9a7ad0), n: 3 })),
  NP('fensterkaro-rot', 'Fensterkaro Rot auf Rosa', 0xf0b8c0, (S) => P.windowpane(S, { bg: R(0xf6c8d0), fg: R(0xc8283a), fg2: R(0xf6eee6), n: 3, lw: 0.07 })),
  NP('fensterkaro-gruen', 'Fensterkaro Grün-Creme', 0xd8dcc8, (S) => P.windowpane(S, { bg: R(0xf0ebdc), fg: R(0x2f6a46), n: 3, lw: 0.06 })),
  // Wellen
  NP('wellen-rosa-rot', 'Wellen Rot auf Rosa', 0xf0a8b0, (S) => P.waves(S, { bg: R(0xf7cdd4), fg: R(0xc8283a), n: 5, k: 2 })),
  NP('wellen-pink-orange', 'Wellen Pink-Orange', 0xf2a080, (S) => P.waves(S, { bg: R(0xfbe8dc), fg: R(0xe8508f), fg2: R(0xf08a3c), n: 6, k: 2 })),
  NP('wellen-kobalt', 'Wellen Kobalt-Mint', 0x8ab8c8, (S) => P.waves(S, { bg: R(0xc8ecdc), fg: R(0x2b4a9a), n: 5, k: 2 })),
  NP('wellen-lila', 'Wellen Lila-Creme', 0xc8b8e0, (S) => P.waves(S, { bg: R(0xf4efe6), fg: R(0x9a7ad0), n: 6, k: 3, amp: 0.3 })),
  NP('wellen-schoko', 'Wellen Schoko-Rosa', 0xb48a80, (S) => P.waves(S, { bg: R(0xf2c4cc), fg: R(0x5e3a2a), n: 5, k: 2 })),
  // Blumen
  NP('blumen-rosa-rot', 'Flower-Power Rosa auf Rot', 0xd8505a, (S) => P.daisies(S, { bg: R(0xc8283a), petal: R(0xf7c4d0), center: R(0xf2d84a), n: 9 })),
  NP('blumen-weiss-kobalt', 'Flower-Power Weiß auf Kobalt', 0x5a78b8, (S) => P.daisies(S, { bg: R(0x2b4a9a), petal: R(0xf6f2ea), center: R(0xf2b13a), n: 9 })),
  NP('blumen-orange-pink', 'Flower-Power Orange auf Pink', 0xf090a0, (S) => P.daisies(S, { bg: R(0xf6a6c2), petal: R(0xf08a3c), center: R(0xc8283a), n: 10 })),
  NP('blumen-butter-mint', 'Flower-Power Butter auf Mint', 0xc8e4c8, (S) => P.daisies(S, { bg: R(0xbfe4d0), petal: R(0xf6e6a0), center: R(0xf08a3c), petal2: R(0xf6f2ea), n: 10 })),
  NP('blumen-creme-bunt', 'Blüten bunt auf Creme', 0xf0dcc8, (S) => P.daisies(S, { bg: R(0xf6eee2), petal: R(0xe8506a), center: R(0xf2d84a), petal2: R(0x9a7ad0), n: 12, size: 0.8 })),
  // Streifen
  NP('streifen-kirsch-rosa', 'Streifen Kirsch-Rosa', 0xe07884, (S) => P.multiStripes(S, { colors: [R(0xc8283a), R(0xf6c8d0), R(0xf6eee6), R(0xf6c8d0)], widths: [2, 2, 1, 2] })),
  NP('streifen-bonbon', 'Bonbonstreifen bunt', 0xf2c0a0, (S) => P.multiStripes(S, { colors: [R(0xf3a6bf), R(0xf6eee6), R(0xf2d84a), R(0xf6eee6), R(0x8fd8bc), R(0xf6eee6)], widths: [2, 1, 2, 1, 2, 1] })),
  NP('streifen-orange-rot', 'Blockstreifen Orange-Rot', 0xe0583a, (S) => P.stripes(S, { a: R(0xf08a3c), b: R(0xc8283a), n: 5 })),
  NP('streifen-lila-gruen', 'Streifen Lila-Grün', 0x8a8aa0, (S) => P.multiStripes(S, { colors: [R(0x9a7ad0), R(0x2f6a46), R(0xf4efe6)], widths: [2, 1, 1] })),
  // Schachbrett
  NP('schach-rosa-rot', 'Welliges Schachbrett Rosa-Rot', 0xe07884, (S) => P.checker(S, { a: R(0xd8283c), b: R(0xf6c4cc), n: 2, wavy: 0.14 })),
  NP('schach-mint-lila', 'Welliges Schachbrett Mint-Flieder', 0xb8c8d0, (S) => P.checker(S, { a: R(0xb8a5d8), b: R(0xbfe4d0), n: 2, wavy: 0.14 })),
  NP('schach-orange-pink', 'Schachbrett Orange-Pink', 0xf09080, (S) => P.checker(S, { a: R(0xf08a3c), b: R(0xf6a6c2), n: 2, wavy: 0.06 })),
  NP('schach-schoko', 'Welliges Schachbrett Schoko-Creme', 0x9a8070, (S) => P.checker(S, { a: R(0x5e3a2a), b: R(0xf0e6d2), n: 2, wavy: 0.14 })),
  // organisch & verspielt
  NP('kiesel-rot-rosa', 'Kiesel Rot-Rosa auf Creme', 0xf0c8c0, (S) => P.blobs(S, { bg: R(0xf6eee2), colors: [R(0xc8283a), R(0xf2a7b8), R(0xe8506a)], n: 12 })),
  NP('kiesel-bunt', 'Kiesel bunt auf Pink', 0xf0a0b8, (S) => P.blobs(S, { bg: R(0xf6b8cc), colors: [R(0xf08a3c), R(0xc8283a), R(0xf6eee6), R(0x9a7ad0)], n: 14 })),
  NP('herzen-rot', 'Herzen Rot auf Rosa', 0xf0b0b8, (S) => P.hearts(S, { bg: R(0xf8d0d8), fg: R(0xc8283a), n: 16 })),
  NP('kirschen', 'Kirschen auf Creme', 0xf0dcd0, (S) => P.fruits(S, { bg: R(0xf6eee2), kind: 'kirschen', fruit: R(0xc8283a), leaf: R(0x2f6a46), n: 12 })),
  NP('boegen-rot-rosa', 'Bögen Rot-Rosa-Orange', 0xf0b098, (S) => P.archesPattern(S, { bg: R(0xf6eee2), colors: [R(0xc8283a), R(0xf2a7b8), R(0xf08a3c)], n: 3 })),
  NP('boegen-pastell', 'Bögen Pastell', 0xd8d0d8, (S) => P.archesPattern(S, { bg: R(0xf4efe6), colors: [R(0xb8a5d8), R(0xf2c4cc), R(0xbfe4d0)], n: 3 })),
  NP('kringel-bunt', 'Kringel & Punkte bunt', 0xf0e0d0, (S) => P.squiggles(S, { bg: R(0xf6eee2), colors: [R(0xe8506a), R(0x2b4a9a), R(0xf2b13a), R(0x1e8a6a)], n: 16 })),
  NP('kringel-rosa', 'Kringel Rot auf Rosa', 0xf0b8c0, (S) => P.squiggles(S, { bg: R(0xf7cdd4), colors: [R(0xc8283a), R(0xf6eee6)], n: 16 })),
];
const NPAT = Object.fromEntries(NEW_PATTERNS.map((v) => [v.id.slice(2), v]));
const pats = (...ids) => ids.map((id) => { if (!NPAT[id]) throw new Error('Muster fehlt: ' + id); return NPAT[id]; });

// ================================================================ Geometrie-Helfer
const shapeOf = (pts, sx, sy) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x * sx, y * sy) : s.moveTo(x * sx, y * sy))); s.closePath(); return s; };
const wavyCircle = (r, waves, amp, n = 96) => Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU, rr = r * (1 + amp * Math.sin(waves * a)); return [Math.cos(a) * rr, Math.sin(a) * rr]; });
// flach liegend (Dicke nach +y), Form in xz
const flatG = (key, make, depth, bev = 0) => G('sflat' + key, () => {
  const g = new THREE.ExtrudeGeometry(make(), { depth, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 24 });
  g.rotateX(-Math.PI / 2); return g;
});
// stehend (Dicke nach +z, mittig), Form in xy
const upG = (key, make, depth, bev = 0, segs = 3) => G('sup' + key, () => {
  const g = new THREE.ExtrudeGeometry(make(), { depth, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: segs, curveSegments: 24 });
  g.translate(0, 0, -depth / 2); return g;
});
// Drehkörper mit gewelltem Rand (Radius × (1 + amp·sin(waves·φ)), amp wächst mit der Höhe bis 'full')
const wavyLatheG = (key, pts, waves, amp, seg = 64, full = 1) => G('swl' + key, () => {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), p = g.attributes.position;
  const yMax = Math.max(...pts.map((q) => q[1])) || 1;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i), phi = Math.atan2(x, z), k = 1 + amp * Math.min(1, y / (yMax * full)) * Math.sin(waves * phi);
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.computeVertexNormals(); return g;
});
// gedrehte Kerze / Säule: Querschnitt mit Rippen, verdreht über die Höhe
const twistG = (key, r, h, ribs, turns, amp, segY = 40) => G('stw' + key, () => {
  const g = new THREE.CylinderGeometry(r, r, h, 48, segY), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i), rr = Math.hypot(x, z);
    if (rr < 1e-4) continue;
    const phi = Math.atan2(z, x), t = (y + h / 2) / h, k = 1 + amp * Math.cos(ribs * phi + t * turns * TAU);
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.translate(0, h / 2, 0); g.computeVertexNormals(); return g;
});
// Säule mit Wellen über die Höhe
const wavePillarG = (key, r, h, n, amp) => G('swp' + key, () => {
  const pts = [[0, 0]]; for (let k = 0; k <= 32; k++) { const y = (k / 32) * h; pts.push([r * (1 + amp * Math.sin((y / h) * n * TAU)), y]); } pts.push([0, h]);
  return new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 32);
});
const tube = (key, pts, r, seg = 48) => G('stube' + key, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'catmullrom', 0.1), seg, r, 8));
const capsuleG = (r, len) => G(`scap${r}|${len}`, () => new THREE.CapsuleGeometry(r, len, 6, 14));
// Ringsegment (Kurvensofa) flach: Radien r0…r1, Winkel um −z, Höhe h
const arcG = (key, r0, r1, a, h, bev = 0.02) => G('sarc' + key, () => {
  const s = new THREE.Shape(), a0 = Math.PI / 2 - a, a1 = Math.PI / 2 + a;
  s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bev, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 40 });
  g.translate(0, 0, bev); g.rotateX(-Math.PI / 2); return g;
});
// organische Umrisse aus patterns.js (Kiesel, Wolke, Blume, Herz …), y = oben
const outline = (kind, seed = 1) => P.rugOutline(kind, seed);

const M = {};
// ================================================================ SOFAS & SESSEL
// Bouclé-Sofa „Marshmallow“: dicke, runde Kissenwülste
M.sofaMarsh = (v) => {
  const g = new THREE.Group(), f = vm(v), W = 2.2, D = 0.98;
  mesh(superLatheG('ssmbase', W / 2 - 0.04, D / 2 - 0.04, 3.4, [[0.05, 0], [0.01, 0.03], [0, 0.1], [0, 0.24], [0.04, 0.28], [0.6, 0.28]], 48), f, 0, 0, 0, g);
  for (const s of [-1, 0, 1]) rbox(g, 0.64, 0.17, 0.62, 0.08, f, s * 0.6, 0.34, 0.1);
  for (const s of [-1, 0, 1]) sph(g, 0.3, f, s * 0.58, 0.55, -D / 2 + 0.2, 24).scale.set(1.12, 0.78, 0.55);
  for (const s of [-1, 1]) sph(g, 0.26, f, s * (W / 2 - 0.15), 0.4, 0.02, 24).scale.set(0.6, 0.72, 1.7);
  return finish(g, { w: W, d: D, h: 0.79, top: 0.43 });
};
// Kurvensofa „Halbmond“: Sitz und Lehne als Kreisbogen
M.sofaCrescent = (v) => {
  const g = new THREE.Group(), f = vm(v), a = 0.72, Ro = 1.65, Ri = 0.78, zc = 1.13;
  const p = new THREE.Group(); p.position.z = zc; g.add(p);
  mesh(arcG('crplinth', Ri + 0.06, Ro - 0.06, a - 0.02, 0.08, 0), mat.matte(darken(v.hex, 0.55)), 0, 0, 0, p);
  mesh(arcG('crbase', Ri, Ro, a, 0.3), f, 0, 0.06, 0, p);
  mesh(arcG('crseat', Ri + 0.02, Ro - 0.2, a - 0.03, 0.12, 0.04), f, 0, 0.35, 0, p);
  mesh(arcG('crback', Ro - 0.22, Ro, a, 0.42, 0.05), f, 0, 0.35, 0, p);
  return finish(g, { w: 2 * Ro * Math.sin(a) + 0.04, d: Ro - Ri * Math.cos(a) + 0.04, h: 0.77, top: 0.47 });
};
// Sessel „Bonbon“: runde Wanne mit umlaufendem Wulst (Wulst als Teil-Drehkörper, Enden mit Kugeln geschlossen)
M.chairBonbon = (v) => {
  const g = new THREE.Group(), f = vm(v), R = 0.31, t = 0.12, L = TAU * 0.64, y0 = 0.5;
  mesh(latheG('sbonbase', [[0, 0], [0.32, 0], [0.38, 0.05], [0.41, 0.18], [0.4, 0.32], [0.36, 0.4], [0, 0.4]], 40), f, 0, 0, 0, g);
  mesh(latheG('sbonseat', [[0, 0], [0.31, 0], [0.33, 0.04], [0.32, 0.09], [0.27, 0.12], [0, 0.125]], 36), f, 0, 0.37, 0.02, g);
  mesh(G('sbonring', () => new THREE.LatheGeometry(Array.from({ length: 17 }, (_, k) => { const a = -Math.PI / 2 + (k / 16) * TAU; return new THREE.Vector2(R + t * Math.cos(a), t * Math.sin(a)); }), 40, Math.PI - L / 2, L)), f, 0, y0, 0, g);
  for (const phi of [Math.PI - L / 2, Math.PI + L / 2]) sph(g, t, f, R * Math.sin(phi), y0, R * Math.cos(phi), 16);
  return finish(g, { w: 0.9, d: 0.9, h: 0.63, top: 0.5 });
};
// Muschelsessel „Perle“: Lehne aus fächerförmig gestellten Polsterröhren, drehbar
M.chairPearl = (v) => {
  const g = new THREE.Group(), f = vm(v), m = mat.metal(v.metalFoot ?? GOLD), r = 0.08;
  cyl(g, 0.26, 0.28, 0.02, m, 0, 0.01, 0, 32);
  mesh(latheG('sperlfoot', [[0, 0], [0.05, 0], [0.03, 0.08], [0.025, 0.24], [0.06, 0.28], [0, 0.28]], 20), m, 0, 0, 0, g);
  mesh(latheG('sperlseat', [[0, 0], [0.34, 0], [0.37, 0.04], [0.37, 0.11], [0.33, 0.15], [0, 0.16]], 36), f, 0, 0.27, 0.03, g);
  for (let k = 0; k < 7; k++) {
    const a = -1.2 + k * 0.4, len = 0.44 - Math.abs(k - 3) * 0.05, c = mesh(capsuleG(r, len), f, Math.sin(a) * 0.29, 0.4 + len / 2 + r * 0.4, -Math.cos(a) * 0.27 + 0.03, g);
    c.rotation.set(-0.22 * Math.cos(a), 0, -0.4 * Math.sin(a));
  }
  return finish(g, { w: 0.9, d: 0.84, h: 1.0, top: 0.43 });
};
// Modulsofa „Pasta“: drei dicke, rundliche Module
M.sofaPasta = (v) => {
  const g = new THREE.Group(), f = vm(v), mw = 0.9, D = 1.02;
  for (const s of [-1, 0, 1]) {
    rbox(g, mw - 0.01, 0.42, D, 0.14, f, s * mw, 0.21, 0);
    rbox(g, mw - 0.03, 0.36, 0.3, 0.14, f, s * mw, 0.56, -D / 2 + 0.16);
  }
  for (const s of [-1, 1]) rbox(g, 0.28, 0.24, D - 0.1, 0.12, f, s * (1.5 * mw - 0.15), 0.52, 0.03);
  return finish(g, { w: 3 * mw, d: D, h: 0.74, top: 0.42 });
};

// ================================================================ TISCHE
M.coffeeWave = (v) => {
  const g = new THREE.Group(), m = vm(v);
  mesh(flatG('cwtop', () => shapeOf(wavyCircle(0.46, 9, 0.05), 1, 1), 0.03, 0.008), m, 0, 0.36, 0, g);
  mesh(flatG('cwbase', () => shapeOf(wavyCircle(0.24, 7, 0.12), 1, 1), 0.34, 0.006), m, 0, 0.01, 0, g);
  return finish(g, { w: 1.0, d: 1.0, h: 0.4, top: 0.4 });
};
M.coffeeMushroom = (v) => {
  const g = new THREE.Group(), m = vm(v);
  mesh(latheG('scmush', [[0, 0], [0.3, 0], [0.31, 0.02], [0.18, 0.05], [0.13, 0.14], [0.12, 0.24], [0.16, 0.3], [0.42, 0.33], [0.45, 0.355], [0.44, 0.38], [0, 0.38]], 48), m, 0, 0, 0, g);
  return finish(g, { w: 0.9, d: 0.9, h: 0.38, top: 0.38 });
};
M.sideMushroom = (v) => {
  const g = new THREE.Group(), m = vm(v);
  mesh(latheG('ssmush', [[0, 0], [0.18, 0], [0.185, 0.02], [0.09, 0.05], [0.06, 0.2], [0.06, 0.38], [0.1, 0.44], [0.22, 0.47], [0.24, 0.49], [0.23, 0.51], [0, 0.51]], 40), m, 0, 0, 0, g);
  return finish(g, { w: 0.48, d: 0.48, h: 0.51, top: 0.51 });
};
M.coffeeAcryl = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 1.0, D = 0.52, Ht = 0.4, T = 0.022;
  rbox(g, W, T, D, 0.008, m, 0, Ht - T / 2, 0);
  for (const s of [-1, 1]) rbox(g, T, Ht - T, D, 0.008, m, s * (W / 2 - T / 2), (Ht - T) / 2, 0);
  rbox(g, W - 2 * T, T, D - 0.06, 0.006, m, 0, 0.12, 0);
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};
M.sideBeads = (v) => {
  const g = new THREE.Group(), m = vm(v);
  let y = 0;
  for (const r of [0.13, 0.11, 0.095, 0.085]) { sph(g, r, m, 0, y + r * 0.9, 0, 28).scale.set(1, 0.9, 1); y += r * 1.8 - 0.01; }
  cyl(g, 0.21, 0.21, 0.028, m, 0, y + 0.014, 0, 40);
  return finish(g, { w: 0.42, d: 0.42, h: y + 0.028, top: y + 0.028 });
};

// ================================================================ STÜHLE
M.chairTubePop = (v) => {
  const g = new THREE.Group(), m = vm(v), r = 0.012;
  for (const x of [-0.21, 0.21]) {
    mesh(tube('poptside' + x, [[x, 0, 0.21], [x, 0.3, 0.21], [x, 0.42, 0.205], [x, 0.455, 0.17], [x, 0.46, 0.0], [x, 0.455, -0.17], [x, 0.47, -0.205], [x, 0.62, -0.225], [x, 0.86, -0.25]], r, 64), m, 0, 0, 0, g);
    mesh(tube('poptback' + x, [[x, 0, -0.21], [x, 0.2, -0.207], [x, 0.44, -0.2]], r, 16), m, 0, 0, 0, g);
  }
  cyl(g, r, r, 0.42, m, 0, 0.86, -0.25, 8).rotation.z = Math.PI / 2;
  cyl(g, r * 0.8, r * 0.8, 0.42, m, 0, 0.12, 0.21, 8).rotation.z = Math.PI / 2;
  rbox(g, 0.46, 0.03, 0.42, 0.012, m, 0, 0.475, 0.0);
  const b = rbox(g, 0.44, 0.17, 0.022, 0.01, m, 0, 0.76, -0.24); b.rotation.x = -0.12;
  return finish(g, { w: 0.48, d: 0.48, h: 0.88, top: 0.49 });
};
M.barStoolRing = (v) => {
  const g = new THREE.Group(), f = vm(v), m = mat.metal(v.foot ?? BLACKM), H0 = 0.66;
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const l = cyl(g, 0.011, 0.011, H0 + 0.02, m, sx * 0.15, H0 / 2 + 0.01, sz * 0.15, 8); l.rotation.set(-sz * 0.1, 0, sx * 0.1);
  }
  tor(g, 0.19, 0.01, m, 0, 0.24, 0, 8, 40).rotation.x = Math.PI / 2;
  mesh(latheG('sbsring', [[0, 0], [0.19, 0], [0.205, 0.03], [0.2, 0.075], [0.17, 0.095], [0, 0.1]], 32), f, 0, H0, 0, g);
  return finish(g, { w: 0.44, d: 0.44, h: H0 + 0.1, top: H0 + 0.1 });
};

// ================================================================ SCHRÄNKE, KOMMODEN & REGALE
M.lowboardBonbon = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 1.6, D = 0.44, Hc = 0.44, L = 0.1, dk = mat.matte(darken(v.hex, 0.35));
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) sph(g, 0.05, m, sx * (W / 2 - 0.1), 0.05, sz * (D / 2 - 0.1), 16);
  rbox(g, W, Hc, D, 0.07, m, 0, L + Hc / 2, 0);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * (W / 3);
    rbox(g, W / 3 - 0.03, Hc - 0.07, 0.02, 0.05, m, x, L + Hc / 2, D / 2 + 0.002);
    cyl(g, 0.026, 0.026, 0.006, dk, x + (i === 2 ? -0.17 : 0.17), L + Hc / 2, D / 2 + 0.013, 24).rotation.x = Math.PI / 2;
  }
  return finish(g, { w: W, d: D, h: L + Hc, top: L + Hc });
};
const archShape = (w, h) => () => { const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2 - w / 2); s.absarc(0, h / 2 - w / 2, w / 2, 0, Math.PI, false); s.closePath(); return s; };
M.dresserArcade = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 1.2, D = 0.45, Hc = 0.78, L = 0.1, inlay = mat.wood({ ...v, id: v.id + '-hell', hex: lighten(v.hex, 0.25), paint: true }), gold = mat.metal(GOLD);
  legs4(g, W - 0.1, D - 0.1, 0.02, (x, z) => taperLeg(g, L + 0.01, 0.022, 0.016, m, x, z));
  rbox(g, W, Hc, D, 0.025, m, 0, L + Hc / 2, 0);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.38;
    mesh(upG('arcadedoor', archShape(0.3, 0.62), 0.016, 0.006), inlay, x, L + Hc / 2 - 0.02, D / 2 + 0.008, g);
    sph(g, 0.016, gold, x, L + Hc / 2 - 0.05, D / 2 + 0.026, 12);
  }
  return finish(g, { w: W, d: D, h: L + Hc, top: L + Hc });
};
M.dresserPebble = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 0.9, D = 0.45, Hc = 0.72, L = 0.14, kn = v.knob ? mat.metal(v.knob) : mat.metal(GOLD);
  legs4(g, W - 0.12, D - 0.12, 0.02, (x, z) => taperLeg(g, L + 0.01, 0.024, 0.015, m, x, z, 0.06));
  rbox(g, W, Hc, D, 0.05, m, 0, L + Hc / 2, 0);
  for (let i = 0; i < 3; i++) {
    const y = L + 0.13 + i * 0.235;
    rbox(g, W - 0.06, 0.205, 0.03, 0.04, m, 0, y, D / 2 - 0.004);
    sph(g, 0.03, kn, 0, y, D / 2 + 0.018, 14).scale.set(1.4, 0.85, 0.6);
  }
  return finish(g, { w: W, d: D, h: L + Hc, top: L + Hc });
};
// Wellenregal: geschwungene Seitenwangen
const ribbonShape = (h, amp, t, waves) => () => {
  const s = new THREE.Shape(), n = 48;
  for (let k = 0; k <= n; k++) { const y = (k / n) * h, x = amp * Math.sin((k / n) * waves * TAU) - t / 2; k ? s.lineTo(x, y) : s.moveTo(x, y); }
  for (let k = n; k >= 0; k--) { const y = (k / n) * h, x = amp * Math.sin((k / n) * waves * TAU) + t / 2; s.lineTo(x, y); }
  s.closePath(); return s;
};
M.shelfWave = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 0.82, D = 0.32, Ht = 1.62, amp = 0.035;
  for (const s of [-1, 1]) { const w = mesh(upG('wavewall', ribbonShape(Ht, amp, 0.026, 1.5), D), m, s * (W / 2 - 0.05), 0, 0, g); w.scale.x = s; }
  for (let i = 0; i < 5; i++) { const y = 0.04 + i * 0.385, dx = amp * Math.sin(((y + 0.012) / Ht) * 1.5 * TAU); rbox(g, +(W - 0.1 + 2 * dx).toFixed(3), 0.024, D - 0.01, 0.006, m, 0, y + 0.012, 0); }
  return finish(g, { w: W + 0.02, d: D, h: Ht, top: Ht - 0.02 });
};
M.shelfGrid = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 0.8, D = 0.34, Ht = 1.5, r = 0.009;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.02, Ht, 0.02, m, sx * (W / 2 - 0.01), Ht / 2, sz * (D / 2 - 0.01));
  for (let i = 1; i < 8; i++) box(g, r, Ht - 0.02, r, m, -W / 2 + (i * W) / 8, Ht / 2, -D / 2 + 0.01);
  for (let j = 1; j < 15; j++) box(g, W - 0.02, r, r, m, 0, (j * Ht) / 15, -D / 2 + 0.01);
  for (const sx of [-1, 1]) for (let j = 1; j < 15; j++) box(g, r, r, D - 0.02, m, sx * (W / 2 - 0.01), (j * Ht) / 15, 0);
  for (const y of [0.08, 0.5, 0.96, 1.49]) rbox(g, W - 0.01, 0.018, D - 0.01, 0.004, m, 0, y, 0);
  return finish(g, { w: W, d: D, h: Ht, top: Ht });
};

// ================================================================ BAD
M.vanityPebble = (v) => {
  const g = new THREE.Group(), m = vm(v), A = 0.42, B = 0.25, cer = mat.ceramic(WHITE_CER), chrome = mat.metal(v.tap ?? CHROME);
  mesh(superLatheG('svanplinth', A - 0.05, B - 0.05, 2.6, [[0, 0], [0, 0.08], [A, 0.08]], 40), mat.matte(darken(v.hex, 0.5)), 0, 0, 0, g);
  mesh(superLatheG('svanbody', A, B, 2.6, [[0.03, 0.08], [0, 0.12], [0, 0.8], [0.02, 0.82], [A, 0.82]], 48), m, 0, 0, 0, g);
  box(g, 0.004, 0.62, 0.01, mat.matte(darken(v.hex, 0.3)), 0, 0.45, B + 0.001);
  for (const s of [-1, 1]) sph(g, 0.016, chrome, s * 0.05, 0.62, B + 0.008, 12);
  mesh(latheG('svanbowl', [[0, 0], [0.13, 0], [0.18, 0.04], [0.2, 0.12], [0.185, 0.125], [0.17, 0.06], [0.12, 0.02], [0, 0.02]], 36), cer, 0.05, 0.82, 0.02, g);
  cyl(g, 0.014, 0.016, 0.2, chrome, -0.24, 0.92, -0.12, 12);
  const sp = cyl(g, 0.01, 0.01, 0.15, chrome, -0.19, 1.02, -0.07, 10); sp.rotation.set(Math.PI / 2, 0, -0.75);
  return finish(g, { w: 0.86, d: 0.52, h: 1.04, top: null });
};
M.bathTallFluted = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 0.42, D = 0.34, Hc = 1.5, L = 0.12;
  legs4(g, W - 0.08, D - 0.08, 0.02, (x, z) => taperLeg(g, L + 0.01, 0.018, 0.013, m, x, z));
  rbox(g, W, Hc, D, 0.02, m, 0, L + Hc / 2, 0);
  for (let i = 0; i < 7; i++) { const c = cyl(g, 0.026, 0.026, Hc - 0.12, m, -W / 2 + 0.05 + i * ((W - 0.1) / 6), L + Hc / 2, D / 2 - 0.006, 12); c.scale.z = 0.55; }
  sph(g, 0.02, mat.metal(GOLD), W / 2 - 0.06, L + Hc / 2, D / 2 + 0.02, 12);
  return finish(g, { w: W, d: D, h: L + Hc, top: L + Hc });
};
M.wcButler = (v) => {
  const g = new THREE.Group(), m = vm(v), paper = mat.matte(0xf8f6f0);
  mesh(latheG('swcbase', [[0, 0], [0.13, 0], [0.135, 0.015], [0.12, 0.025], [0, 0.025]], 32), m, 0, 0, 0, g);
  cyl(g, 0.012, 0.012, 0.68, m, -0.04, 0.36, 0, 10);
  const arm = cyl(g, 0.007, 0.007, 0.14, m, 0.025, 0.58, 0, 8); arm.rotation.z = Math.PI / 2;
  const roll = cyl(g, 0.055, 0.055, 0.1, paper, 0.05, 0.58, 0, 24); roll.rotation.z = Math.PI / 2;
  for (const y of [0.075, 0.18]) { const r2 = cyl(g, 0.055, 0.055, 0.1, paper, 0.06, y, 0.02, 24); r2.rotation.x = Math.PI / 2; }
  sph(g, 0.02, m, -0.04, 0.71, 0, 12);
  mesh(latheG('swcbrush', [[0, 0], [0.045, 0], [0.05, 0.12], [0.046, 0.13], [0, 0.125]], 24), m, -0.07, 0.025, 0.07, g);
  cyl(g, 0.006, 0.006, 0.2, m, -0.07, 0.2, 0.07, 8);
  sph(g, 0.012, m, -0.07, 0.3, 0.07, 10);
  return finish(g, { w: 0.3, d: 0.28, h: 0.73, top: null });
};

// ================================================================ LEUCHTEN
M.floorMushroom = (v) => {
  const g = new THREE.Group(), o = opal(v.hex, 0.5), base = mat.matte(darken(v.hex, 0.1));
  mesh(latheG('sflmbase', [[0, 0], [0.17, 0], [0.175, 0.015], [0.16, 0.03], [0, 0.03]], 32), base, 0, 0, 0, g);
  cyl(g, 0.018, 0.022, 1.3, o, 0, 0.67, 0, 14);
  mesh(latheG('sflmcap', [[0, 0], [0.08, 0.005], [0.22, 0.03], [0.26, 0.06], [0.25, 0.09], [0.18, 0.15], [0.08, 0.18], [0, 0.185]], 40), o, 0, 1.3, 0, g);
  return finish(g, { w: 0.52, d: 0.52, h: 1.49, top: null });
};
M.floorMoon = (v) => {
  const g = new THREE.Group(), m = mat.metal(v.metal ? v : BRASS), o = opal(0xfaf3e6, 0.55);
  mesh(latheG('sflbase', [[0, 0], [0.15, 0], [0.155, 0.02], [0.14, 0.035], [0, 0.035]], 32), v.metal ? m : vm(v), 0, 0, 0, g);
  cyl(g, 0.012, 0.012, 1.2, v.metal ? m : vm(v), 0, 0.62, 0, 10);
  sph(g, 0.2, o, 0, 1.4, 0, 32);
  return finish(g, { w: 0.4, d: 0.4, h: 1.6, top: null });
};
M.tableWavyMushroom = (v) => {
  const g = new THREE.Group(), o = opal(v.hex, 0.45);
  mesh(latheG('stwmbase', [[0, 0], [0.08, 0], [0.085, 0.012], [0.04, 0.03], [0.028, 0.12], [0.026, 0.2], [0, 0.2]], 28), o, 0, 0, 0, g);
  mesh(wavyLatheG('stwmcap', [[0, 0.17], [0.06, 0.18], [0.15, 0.2], [0.19, 0.225], [0.18, 0.25], [0.12, 0.3], [0.05, 0.33], [0, 0.335]], 12, 0.06, 72), o, 0, 0, 0, g);
  return finish(g, { w: 0.42, d: 0.42, h: 0.34, top: null });
};
M.tableBubble = (v) => {
  const g = new THREE.Group(), gl = mat.ceramic(v), o = opal(0xfff1d6, 0.9), base = mat.metal(BRASS);
  cyl(g, 0.07, 0.075, 0.03, base, 0, 0.015, 0, 24);
  sph(g, 0.1, gl, 0, 0.12, 0, 28); sph(g, 0.085, gl, 0, 0.27, 0, 28); sph(g, 0.065, gl, 0, 0.39, 0, 24);
  sph(g, 0.035, o, 0, 0.22, 0, 14);
  return finish(g, { w: 0.22, d: 0.22, h: 0.46, top: null });
};

// ================================================================ SPIEGEL (Wand: Ursprung Mitte, Rückseite z = 0)
function mirrorPane(g, geo, z) { const m = mesh(geo, mat.mirror(), 0, 0, z, g); m.name = 'mirrorSurface'; m.castShadow = false; return m; }
const blobMirror = (kind, seed, W, Hh, frame = 0.05) => (v) => {
  const g = new THREE.Group(), m = vm(v), pts = outline(kind, seed);
  mesh(upG(`bm${kind}${seed}${W}${Hh}`, () => shapeOf(pts, W, Hh), 0.025, 0.008), m, 0, 0, 0.02, g);
  mirrorPane(g, G(`bmg${kind}${seed}${W}${Hh}`, () => new THREE.ShapeGeometry(shapeOf(pts, W - 2 * frame, Hh - 2 * frame), 24)), 0.042);
  return finish(g, { w: W + 0.02, d: 0.05, h: Hh + 0.02, top: null, wallY: Math.max(1.45, 1.1 + Hh / 2) });
};
// Standspiegel mit Wellenrahmen (angelehnt)
M.mirrorStandWave = (v) => {
  const g = new THREE.Group(), m = vm(v), W = 0.62, Hh = 1.7;
  const wavyRect = (w, h, amp) => () => { const s = new THREE.Shape(), n = 160, pts = [];
    for (let k = 0; k < n; k++) { const t = k / n; let x, y; if (t < 0.25) { x = -w / 2 + (t / 0.25) * w; y = -h / 2; } else if (t < 0.5) { x = w / 2; y = -h / 2 + ((t - 0.25) / 0.25) * h; } else if (t < 0.75) { x = w / 2 - ((t - 0.5) / 0.25) * w; y = h / 2; } else { x = -w / 2; y = h / 2 - ((t - 0.75) / 0.25) * h; }
      const o = amp * Math.sin(t * TAU * 14); pts.push([x + Math.sign(x) * o * (Math.abs(x) > w / 2 - 1e-6 ? 1 : 0), y + Math.sign(y) * o * (Math.abs(y) > h / 2 - 1e-6 ? 1 : 0)]); }
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
  const inner = new THREE.Group(); inner.position.set(0, Hh / 2 + 0.02, 0.16); inner.rotation.x = -0.09; g.add(inner);
  mesh(upG('mswframe', wavyRect(W, Hh, 0.02), 0.03, 0.01), m, 0, 0, 0, inner);
  mirrorPane(inner, G('mswglass', () => new THREE.ShapeGeometry(wavyRect(W - 0.1, Hh - 0.1, 0.012)(), 24)), 0.027);
  const st = cyl(g, 0.012, 0.012, 1.1, m, 0, 0.52, -0.06, 8); st.rotation.x = 0.36;
  return finish(g, { w: W + 0.06, d: 0.5, h: Hh + 0.08, top: null });
};

// ================================================================ KISSEN (place 'top')
const cushionShape = (kind, seed, W, Hh, T = 0.07) => (v) => {
  const g = new THREE.Group(), f = vm(v), pts = outline(kind, seed);
  const c = mesh(upG(`cush${kind}${seed}${W}${Hh}`, () => shapeOf(pts, W - 0.06, Hh - 0.06), T, 0.03, 4), f, 0, Hh / 2 + 0.03, 0, g);
  c.rotation.x = -0.25;
  return finish(g, { w: W, d: 0.24, h: Hh, top: null });
};
M.cushionKnot = (v) => {
  const g = new THREE.Group(), f = vm(v);
  mesh(G('sknot', () => new THREE.TorusKnotGeometry(0.095, 0.052, 120, 14, 2, 3)), f, 0, 0.2, 0, g).rotation.x = -0.3;
  return finish(g, { w: 0.36, d: 0.3, h: 0.38, top: null });
};
M.cushionLumbar = (v) => {
  const g = new THREE.Group(), f = vm(v);
  rbox(g, 0.52, 0.3, 0.13, 0.06, f, 0, 0.16, 0).rotation.x = -0.22;
  return finish(g, { w: 0.54, d: 0.22, h: 0.31, top: null });
};
M.cushionPompom = (v) => {
  const g = new THREE.Group(), f = vm(v), pg = new THREE.Group(); pg.position.y = 0.25; pg.rotation.x = -0.25; g.add(pg);
  rbox(pg, 0.42, 0.42, 0.13, 0.065, f, 0, 0, 0);
  const pm = mat.fabric({ id: 'pompom-' + (v.pom ?? 0xf6eee6), hex: v.pom ?? 0xf6eee6, weave: true, boucle: true });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) sph(pg, 0.032, pm, sx * 0.215, sy * 0.215, 0, 12);
  return finish(g, { w: 0.5, d: 0.26, h: 0.46, top: null });
};

// ================================================================ DECKEN & PLAIDS
function folded(g, f, w, d, layers, y0 = 0, rot = 0) {
  const p = new THREE.Group(); p.position.y = y0; p.rotation.y = rot; g.add(p);
  for (let i = 0; i < layers; i++) rbox(p, w - i * 0.004, 0.022, d - i * 0.006, 0.01, f, i * 0.003, 0.011 + i * 0.02, 0);
  rbox(p, 0.03, 0.02 * layers + 0.004, d - 0.004, 0.012, f, -w / 2 + 0.012, 0.01 * layers + 0.002, 0);
  return y0 + 0.02 * layers + 0.004;
}
M.throwFringe = (v) => {
  const g = new THREE.Group(), f = vm(v), y = folded(g, f, 0.44, 0.32, 4);
  const fr = mat.matte(v.fringe ?? lighten(v.hex, 0.15));
  mesh(G('sfringe', () => { const parts = []; for (let i = 0; i < 22; i++) { const c = new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 4); c.rotateX(Math.PI / 2); c.translate(-0.2 + i * 0.019, 0, 0.18); parts.push(c); } return mergeG(parts); }), fr, 0, 0.012, 0, g);
  return finish(g, { w: 0.46, d: 0.42, h: y, top: y });
};
M.throwRoll = (v) => {
  const g = new THREE.Group(), f = vm(v);
  const r = cyl(g, 0.075, 0.075, 0.42, f, 0, 0.075, 0, 24); r.rotation.z = Math.PI / 2;
  rbox(g, 0.42, 0.012, 0.12, 0.005, f, 0, 0.012, 0.09).rotation.x = 0.15;
  const band = tor(g, 0.078, 0.006, mat.fabric({ id: 'sband', hex: 0xc9a46c, weave: true }), 0.1, 0.075, 0, 6, 24); band.rotation.y = Math.PI / 2;
  return finish(g, { w: 0.44, d: 0.2, h: 0.15, top: null });
};
M.throwStack = (v) => {
  const g = new THREE.Group(); let y = 0;
  v.cols.forEach((c, i) => { y = folded(g, mat.fabric(c), 0.42 - i * 0.02, 0.3 - i * 0.015, 2, y, (i - 1) * 0.12); });
  return finish(g, { w: 0.46, d: 0.36, h: y, top: y });
};
M.blanketBasket = (v) => {
  const g = new THREE.Group(), basket = mat.fabric({ id: 'skorbgeflecht', hex: 0xc8a878, weave: true, cord: true });
  mesh(latheG('sblbasket', [[0, 0], [0.2, 0], [0.22, 0.02], [0.24, 0.42], [0.25, 0.44], [0.235, 0.44], [0.225, 0.04], [0, 0.04]], 32), basket, 0, 0, 0, g);
  v.cols.forEach((c, i) => {
    const a = (i / v.cols.length) * TAU, r = cyl(g, 0.07, 0.07, 0.55, mat.fabric(c), Math.cos(a) * 0.09, 0.32, Math.sin(a) * 0.09, 20);
    r.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
  });
  return finish(g, { w: 0.5, d: 0.5, h: 0.62, top: null });
};

// ================================================================ VASEN
M.vaseBubble = (v) => {
  const g = new THREE.Group();
  mesh(latheG('svbub', [[0, 0], [0.05, 0], [0.075, 0.025], [0.08, 0.055], [0.058, 0.09], [0.072, 0.12], [0.078, 0.15], [0.06, 0.185], [0.04, 0.205], [0.046, 0.22], [0.04, 0.226], [0, 0.22]], 36), vm(v), 0, 0, 0, g);
  return finish(g, { w: 0.17, d: 0.17, h: 0.23, top: null });
};
M.vaseDonut = (v) => {
  const g = new THREE.Group(), m = vm(v);
  tor(g, 0.1, 0.05, m, 0, 0.17, 0, 16, 40);
  rbox(g, 0.08, 0.03, 0.08, 0.012, m, 0, 0.015, 0);
  cyl(g, 0.022, 0.026, 0.05, m, 0, 0.29, 0, 16);
  return finish(g, { w: 0.3, d: 0.11, h: 0.32, top: null });
};
M.vaseWavyGlass = (v) => {
  const g = new THREE.Group();
  mesh(wavyLatheG('svwg', [[0, 0], [0.06, 0], [0.075, 0.05], [0.07, 0.12], [0.055, 0.2], [0.06, 0.24], [0.066, 0.25], [0, 0.245]], 7, 0.12, 64, 0.6), vm(v), 0, 0, 0, g);
  const st = mat.matte(0x4f7a3a), bl = [0xf2a7b8, 0xc8283a, 0xf6d6dc];
  [[-0.02, 0.18, 0.2], [0.03, -0.15, 0.24], [0.0, 0.05, 0.28]].forEach(([x, a, h], i) => {
    const s = cyl(g, 0.003, 0.003, h, st, x + Math.sin(a) * h / 2, 0.12 + h / 2, 0, 5); s.rotation.z = -a;
    sph(g, 0.03, mat.shiny(bl[i]), x + Math.sin(a) * h, 0.12 + h * Math.cos(a), 0, 12).scale.set(1, 0.85, 1);
  });
  return finish(g, { w: 0.2, d: 0.18, h: 0.44, top: null });
};
const faceMat = (v) => cached(`sface-${v.id}-${v.hex}`, () => new THREE.MeshPhysicalMaterial({ roughness: v.matte ? 0.8 : 0.3, clearcoat: v.matte ? 0 : 0.5,
  map: tex(`sface-${v.id}-${v.hex}`, () => canvas2d(512, 256, (x, w, h) => {
    x.fillStyle = css(v.hex); x.fillRect(0, 0, w, h);
    const ink = v.ink ?? (((v.hex >> 16) & 255) + ((v.hex >> 8) & 255) + (v.hex & 255) > 380 ? '#1d1a18' : '#f6eee6');
    x.strokeStyle = ink; x.lineWidth = 3.2; x.lineCap = 'round'; const cx = w / 2;
    x.beginPath(); x.arc(cx - 26, 104, 13, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
    x.beginPath(); x.arc(cx + 26, 104, 13, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
    x.beginPath(); x.moveTo(cx - 2, 96); x.quadraticCurveTo(cx - 12, 136, cx + 6, 140); x.stroke();
    x.beginPath(); x.moveTo(cx - 16, 160); x.quadraticCurveTo(cx, 152, cx + 16, 160); x.quadraticCurveTo(cx, 172, cx - 16, 160); x.stroke();
    x.beginPath(); x.moveTo(cx - 52, 86); x.quadraticCurveTo(cx - 26, 70, cx - 8, 84); x.moveTo(cx + 52, 86); x.quadraticCurveTo(cx + 26, 70, cx + 8, 84); x.stroke();
  })) }));
M.vaseFace = (v) => {
  const g = new THREE.Group();
  mesh(latheG('svface', [[0, 0], [0.055, 0], [0.075, 0.03], [0.085, 0.09], [0.08, 0.15], [0.06, 0.2], [0.035, 0.23], [0.032, 0.26], [0.04, 0.27], [0, 0.265]], 40), faceMat(v), 0, 0, 0, g).rotation.y = Math.PI;
  return finish(g, { w: 0.18, d: 0.18, h: 0.27, top: null });
};

// ================================================================ KERZEN, TABLETTS & SCHALEN
M.candleSpheres = (v) => {
  const g = new THREE.Group(), w = wax(v.hex);
  mesh(latheG('scsplate', [[0, 0], [0.12, 0], [0.13, 0.012], [0.12, 0.014], [0, 0.008]], 32), mat.ceramic(WHITE_CER), 0, 0, 0, g);
  for (const [x, z, r] of [[-0.05, 0.02, 0.05], [0.045, -0.02, 0.042], [0.03, 0.06, 0.032]]) { sph(g, r, w, x, 0.012 + r * 0.95, z, 20); flame(g, x, 0.012 + r * 1.95 + 0.012, z); }
  return finish(g, { w: 0.26, d: 0.26, h: 0.13, top: null });
};
M.candleTwist = (v) => {
  const g = new THREE.Group(), w = wax(v.hex), h = mat.metal(v.holder ?? BRASS);
  [[-0.06, 0.24], [0, 0.29], [0.06, 0.2]].forEach(([x, hh], i) => {
    mesh(latheG('sctwh', [[0, 0], [0.032, 0], [0.034, 0.008], [0.014, 0.02], [0.012, 0.05], [0.022, 0.058], [0, 0.058]], 18), h, x, 0, (i % 2) * 0.03, g);
    mesh(twistG(`ctw${hh}`, 0.012, hh, 4, 2.5, 0.22), w, x, 0.056, (i % 2) * 0.03, g);
    flame(g, x, 0.056 + hh + 0.014, (i % 2) * 0.03);
  });
  return finish(g, { w: 0.2, d: 0.1, h: 0.37, top: null });
};
M.candleWave = (v) => {
  const g = new THREE.Group(), w = wax(v.hex);
  [[-0.045, 0, 0.16], [0.04, 0.02, 0.11], [0.0, -0.04, 0.07]].forEach(([x, z, h]) => { mesh(wavePillarG(`cwp${h}`, 0.032, h, 3, 0.12), w, x, 0, z, g); flame(g, x, h + 0.014, z); });
  return finish(g, { w: 0.16, d: 0.12, h: 0.19, top: null });
};
M.candleBubble = (v) => {
  const g = new THREE.Group();
  mesh(G('scbub', () => { const parts = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const s = new THREE.SphereGeometry(0.026, 12, 8); s.translate((i - 1) * 0.04, 0.026 + j * 0.04, (k - 1) * 0.04); parts.push(s); } return mergeG(parts); }), wax(v.hex), 0, 0, 0, g);
  flame(g, 0, 0.118, 0);
  return finish(g, { w: 0.13, d: 0.13, h: 0.13, top: null });
};
M.trayWave = (v) => {
  const g = new THREE.Group(), m = vm(v);
  mesh(flatG('trayw', () => { const s = shapeOf(wavyCircle(0.2, 10, 0.05), 1, 1); return s; }, 0.008, 0.003), m, 0, 0, 0, g);
  mesh(flatG('traywrim', () => { const s = shapeOf(wavyCircle(0.2, 10, 0.05), 1, 1); s.holes.push(shapeOf(wavyCircle(0.185, 10, 0.05).reverse(), 1, 1)); return s; }, 0.025, 0.002), m, 0, 0, 0, g);
  return finish(g, { w: 0.42, d: 0.42, h: 0.03, top: 0.012 });
};
M.bowlWave = (v) => {
  const g = new THREE.Group();
  mesh(wavyLatheG('sbowlw', [[0, 0], [0.06, 0], [0.12, 0.03], [0.16, 0.07], [0.165, 0.075], [0.15, 0.072], [0.11, 0.035], [0.055, 0.01], [0, 0.01]], 9, 0.07, 72), vm(v), 0, 0, 0, g);
  return finish(g, { w: 0.36, d: 0.36, h: 0.08, top: null });
};

// ================================================================ DEKOSTAPEL & KLEINKRAM
const WORDS = ['FORM', 'BLÜTE', 'LICHT', 'HOME', 'FARBE', 'MUSE', 'ATELIER', 'SALON', 'GARTEN', 'REISE'];
// Titelseite einer Zeitschrift / eines Bildbands
const coverMat = (key, bg, fg, accent, word, kind = 'mag') => cached('scover-' + key, () => new THREE.MeshStandardMaterial({ roughness: 0.55,
  map: tex('scover-' + key, () => canvas2d(128, 170, (x, w, h) => {
    x.fillStyle = css(bg); x.fillRect(0, 0, w, h);
    if (kind === 'mag') {
      x.fillStyle = css(accent); x.beginPath(); x.ellipse(w * 0.55, h * 0.6, w * 0.32, h * 0.26, 0.3, 0, TAU); x.fill();
      x.fillStyle = css(fg); x.beginPath(); x.arc(w * 0.4, h * 0.5, w * 0.15, 0, TAU); x.fill();
      x.font = 'bold 26px Georgia, serif'; x.textAlign = 'center'; x.fillStyle = css(fg); x.fillText(word, w / 2, 30);
      x.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 3; i++) x.fillRect(10, h - 34 + i * 9, 40 + i * 9, 4);
    } else {
      x.strokeStyle = css(fg); x.lineWidth = 3; x.strokeRect(10, 10, w - 20, h - 20);
      x.fillStyle = css(accent); x.beginPath(); x.arc(w / 2, h * 0.48, w * 0.22, Math.PI, 0); x.fill();
      x.font = 'bold 20px Georgia, serif'; x.textAlign = 'center'; x.fillStyle = css(fg); x.fillText(word, w / 2, h * 0.78);
    }
  })) }));
const PAGES = () => mat.matte(0xf3efe6);
function magazine(g, cover, col, w, d, y, ry, x = 0, z = 0) {
  const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = ry; g.add(p);
  box(p, w, 0.008, d, PAGES(), 0, 0.004, 0);
  const c = box(p, w + 0.002, 0.001, d + 0.002, cover || mat.matte(col), 0, 0.0085, 0);
  box(p, 0.004, 0.009, d + 0.002, mat.matte(col), -w / 2, 0.0045, 0);
  return c;
}
M.magStack = (v) => {
  const g = new THREE.Group(), r = mulberry(5); let y = 0;
  for (let i = 0; i < 6; i++) {
    const col = v.cols[i % v.cols.length], top = i === 5;
    magazine(g, top ? coverMat(`mag-${v.id}`, col, v.cols[(i + 2) % v.cols.length], v.cols[(i + 1) % v.cols.length], WORDS[0]) : null, col, 0.22, 0.29, y, (r() - 0.5) * 0.25);
    y += 0.0095;
  }
  return finish(g, { w: 0.3, d: 0.34, h: y, top: y });
};
M.magFan = (v) => {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const col = v.cols[i % v.cols.length], p = new THREE.Group(); p.position.set(-0.08, i * 0.0095, -0.1); p.rotation.y = -0.15 + i * 0.22; g.add(p);
    magazine(p, i >= 3 ? coverMat(`magf-${v.id}-${i}`, col, v.cols[(i + 2) % v.cols.length], v.cols[(i + 1) % v.cols.length], WORDS[i + 1]) : null, col, 0.22, 0.29, 0, 0, 0.09, 0.13);
  }
  return finish(g, { w: 0.42, d: 0.42, h: 0.05, top: null });
};
function bigBook(g, col, w, d, h, y, ry, cover = null) {
  const p = new THREE.Group(); p.position.y = y; p.rotation.y = ry; g.add(p);
  rbox(p, w, h, d, 0.004, mat.matte(col), 0, h / 2, 0);
  box(p, w - 0.012, h - 0.008, d - 0.006, PAGES(), 0.006, h / 2, 0);
  if (cover) box(p, w - 0.004, 0.001, d - 0.004, cover, 0, h + 0.0005, 0);
  return y + h;
}
M.coffeeBooks = (v) => {
  const g = new THREE.Group(), r = mulberry(9); let y = 0;
  for (let i = 0; i < 4; i++) {
    const col = v.cols[i % v.cols.length], top = i === 3;
    y = bigBook(g, col, 0.34 - i * 0.03, 0.27 - i * 0.02, 0.035 + r() * 0.012, y, (r() - 0.5) * 0.2, top ? coverMat(`cb-${v.id}`, col, 0xf6f2ea, v.cols[(i + 1) % v.cols.length], WORDS[5], 'book') : null);
  }
  return finish(g, { w: 0.36, d: 0.3, h: y, top: y });
};
M.booksSphere = (v) => {
  const g = new THREE.Group(); let y = 0;
  v.cols.slice(0, 3).forEach((c, i) => { y = bigBook(g, c, 0.3 - i * 0.03, 0.23 - i * 0.02, 0.04, y, (i - 1) * 0.08); });
  const m = mat.metal(BRASS);
  mesh(latheG('sbsstand', [[0, 0], [0.04, 0], [0.04, 0.006], [0.015, 0.02], [0, 0.02]], 20), m, 0.05, y, 0, g);
  sph(g, 0.055, mat.ceramic({ id: 'sbs-' + v.id, hex: v.cols[3] ?? 0xf6eee6 }), 0.05, y + 0.07, 0, 24);
  mesh(latheG('sbsbowl', [[0, 0], [0.025, 0], [0.04, 0.02], [0.036, 0.022], [0.022, 0.006], [0, 0.006]], 20), mat.ceramic({ id: 'sbsb-' + v.id, hex: v.cols[1] }), -0.07, y, 0.04, g);
  return finish(g, { w: 0.32, d: 0.26, h: y + 0.13, top: null });
};
M.booksCandleJar = (v) => {
  const g = new THREE.Group(); let y = 0;
  v.cols.slice(0, 2).forEach((c, i) => { y = bigBook(g, c, 0.28 - i * 0.03, 0.22 - i * 0.02, 0.045, y, i * 0.12); });
  cyl(g, 0.04, 0.04, 0.08, mat.glass(0xe0c0b0, 0.55), -0.04, y + 0.04, 0, 20);
  cyl(g, 0.036, 0.036, 0.05, wax(v.cols[2] ?? 0xf3ead6), -0.04, y + 0.026, 0, 20); flame(g, -0.04, y + 0.064, 0);
  rbox(g, 0.05, 0.015, 0.035, 0.003, mat.matte(v.cols[3] ?? 0xc8283a), 0.07, y + 0.0075, 0.03);
  return finish(g, { w: 0.3, d: 0.24, h: y + 0.09, top: null });
};
M.ashGlass = (v) => {
  const g = new THREE.Group(), m = vm(v);
  mesh(latheG('sashg', [[0, 0], [0.072, 0], [0.078, 0.008], [0.076, 0.036], [0.06, 0.038], [0.054, 0.016], [0, 0.016]], 32), m, 0, 0, 0, g);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; box(g, 0.022, 0.012, 0.014, m, Math.sin(a) * 0.072, 0.034, Math.cos(a) * 0.072).rotation.y = a; }
  return finish(g, { w: 0.16, d: 0.16, h: 0.04, top: null });
};
M.ashWave = (v) => {
  const g = new THREE.Group();
  mesh(wavyLatheG('sashw', [[0, 0], [0.06, 0], [0.075, 0.012], [0.08, 0.032], [0.072, 0.034], [0.062, 0.016], [0, 0.014]], 8, 0.1, 64), vm(v), 0, 0, 0, g);
  return finish(g, { w: 0.18, d: 0.18, h: 0.035, top: null });
};
M.ashMarble = (v) => {
  const g = new THREE.Group();
  mesh(latheG('sashm', [[0, 0], [0.07, 0], [0.072, 0.03], [0.068, 0.034], [0.05, 0.034], [0.044, 0.014], [0, 0.014]], 40), vm(v), 0, 0, 0, g);
  return finish(g, { w: 0.15, d: 0.15, h: 0.035, top: null });
};
M.ashFlower = (v) => {
  const g = new THREE.Group(), m = vm(v), fl = outline('blume', 3);
  mesh(flatG('sashfl', () => { const s = shapeOf(fl, 0.17, 0.17); s.holes.push(shapeOf([...wavyCircle(0.05, 6, 0.0)].reverse(), 1, 1)); return s; }, 0.026, 0.004), m, 0, 0, 0, g);
  mesh(flatG('sashflb', () => shapeOf(fl, 0.16, 0.16), 0.01, 0.002), m, 0, 0, 0, g);
  return finish(g, { w: 0.18, d: 0.18, h: 0.032, top: null });
};
M.matchJar = (v) => {
  const g = new THREE.Group(), gl = vm(v), stick = mat.matte(0xe2c79a), head = mat.matte(v.head ?? 0xc8283a), r = mulberry(13);
  cyl(g, 0.035, 0.035, 0.11, gl, 0, 0.055, 0, 20);
  cyl(g, 0.036, 0.036, 0.008, mat.metal(BRASS), 0, 0.004, 0, 20);
  for (let i = 0; i < 14; i++) {
    const a = r() * TAU, d = r() * 0.022, x = Math.cos(a) * d, z = Math.sin(a) * d, t = 0.04 + r() * 0.04;
    const s = cyl(g, 0.0022, 0.0022, 0.14, stick, x, 0.08, z, 4); s.rotation.set(Math.sin(a) * t, 0, -Math.cos(a) * t);
    sph(g, 0.0042, head, x - Math.cos(a) * t * 0.07, 0.151, z + Math.sin(a) * t * 0.07, 6).scale.set(1, 1.4, 1);
  }
  rbox(g, 0.05, 0.004, 0.05, 0.002, mat.matte(0x3a3530), 0.07, 0.002, 0.02);
  return finish(g, { w: 0.15, d: 0.1, h: 0.16, top: null });
};
M.coasters = (v) => {
  const g = new THREE.Group(), m = vm(v), hold = mat.wood(OAK);
  rbox(g, 0.12, 0.012, 0.12, 0.004, hold, 0, 0.006, 0);
  for (const s of [-1, 1]) rbox(g, 0.012, 0.06, 0.012, 0.004, hold, s * 0.05, 0.04, s * 0.05);
  for (let i = 0; i < 4; i++) cyl(g, 0.05, 0.05, 0.008, m, (i % 2) * 0.004, 0.016 + i * 0.009, 0, 32);
  cyl(g, 0.05, 0.05, 0.008, m, 0.12, 0.004, 0.04, 32);
  return finish(g, { w: 0.24, d: 0.16, h: 0.06, top: null });
};
M.jewelDish = (v) => {
  const g = new THREE.Group(), gold = mat.metal(GOLD);
  mesh(wavyLatheG('sjewel', [[0, 0], [0.05, 0], [0.085, 0.015], [0.09, 0.018], [0.08, 0.017], [0.045, 0.006], [0, 0.006]], 7, 0.12, 64), vm(v), 0, 0, 0, g);
  for (const [x, z] of [[-0.02, 0.01], [0.025, -0.015]]) tor(g, 0.012, 0.0025, gold, x, 0.012, z, 6, 18).rotation.x = Math.PI / 2;
  sph(g, 0.005, mat.ceramic({ id: 'sperle', hex: 0xf6f0e8, pearl: true }), 0.02, 0.012, 0.03, 8);
  tor(g, 0.03, 0.0015, gold, 0.0, 0.009, 0.0, 4, 32).rotation.x = Math.PI / 2;
  return finish(g, { w: 0.2, d: 0.2, h: 0.03, top: null });
};
M.boxTrio = (v) => {
  const g = new THREE.Group();
  [[0.055, 0.05, -0.06, 0], [0.045, 0.045, 0.05, 0.02], [0.035, 0.035, 0.0, 0.07]].forEach(([r, h, x, z], i) => {
    const body = mat.ceramic({ id: `sdose-${v.id}-${i}`, hex: v.cols[i] }), lid = mat.ceramic({ id: `sdosel-${v.id}-${i}`, hex: v.cols[i + 1] ?? v.cols[0] });
    cyl(g, r, r, h, body, x, h / 2, z, 28);
    mesh(latheG(`sdoselid${r}`, [[0, 0], [r + 0.003, 0], [r + 0.003, 0.012], [r * 0.6, 0.02], [0.008, 0.024], [0.008, 0.032], [0, 0.032]], 28), lid, x, h, z, g);
  });
  return finish(g, { w: 0.24, d: 0.18, h: 0.09, top: null });
};
M.tinTrio = (v) => {
  const g = new THREE.Group(), tin = mat.metal(v.tin ?? { id: 'sweissblech', hex: 0xd8d8dc, metal: true, rough: 0.25 });
  [[-0.06, 0], [0.01, 0.03], [0.07, -0.02]].forEach(([x, z], i) => {
    cyl(g, 0.038, 0.038, 0.05, tin, x, 0.025, z, 24);
    cyl(g, 0.0385, 0.0385, 0.03, mat.matte(v.cols[i]), x, 0.022, z, 24);
    cyl(g, 0.034, 0.034, 0.004, wax(0xf3ead6), x, 0.049, z, 24); flame(g, x, 0.062, z, 0.9);
  });
  return finish(g, { w: 0.22, d: 0.12, h: 0.07, top: null });
};
M.incense = (v) => {
  const g = new THREE.Group(), m = vm(v);
  mesh(flatG('sincense', () => shapeOf(outline('ei', 2), 0.26, 0.06), 0.012, 0.004), m, 0, 0, 0, g);
  const s = cyl(g, 0.0015, 0.0015, 0.24, mat.matte(0x5a3a2a), 0.06, 0.06, 0, 4); s.rotation.z = 1.0;
  sph(g, 0.002, mat.glow(0xff7a3a), 0.06 - Math.sin(1.0) * 0.12, 0.06 + Math.cos(1.0) * 0.12, 0, 6);
  return finish(g, { w: 0.28, d: 0.08, h: 0.13, top: null });
};
const diceMat = () => cached('sdice', () => new THREE.MeshStandardMaterial({ roughness: 0.4, map: tex('sdice', () => canvas2d(64, 64, (x) => {
  x.fillStyle = '#f6f2ea'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#1d1a18';
  for (const [a, b] of [[18, 18], [46, 18], [32, 32], [18, 46], [46, 46]]) { x.beginPath(); x.arc(a, b, 6, 0, TAU); x.fill(); }
})) }));
M.diceCup = (v) => {
  const g = new THREE.Group(), f = vm(v), r = mulberry(4);
  mesh(latheG('sdicecup', [[0, 0], [0.04, 0], [0.046, 0.1], [0.042, 0.1], [0.036, 0.006], [0, 0.006]], 24), f, -0.04, 0, 0, g);
  for (let i = 0; i < 5; i++) mesh(G('sdie', () => new THREE.BoxGeometry(0.018, 0.018, 0.018)), diceMat(), 0.02 + (i % 3) * 0.025, 0.009, -0.03 + Math.floor(i / 3) * 0.035 + r() * 0.01, g).rotation.y = r() * 1.5;
  return finish(g, { w: 0.16, d: 0.12, h: 0.1, top: null });
};
const cardMat = (v) => cached(`scard-${v.id}`, () => new THREE.MeshStandardMaterial({ roughness: 0.5, map: tex(`scard-${v.id}`, () => canvas2d(64, 96, (x, w, h) => {
  x.fillStyle = '#f6f2ea'; x.fillRect(0, 0, w, h); x.fillStyle = css(v.cols[0]); x.fillRect(4, 4, w - 8, h - 8);
  x.strokeStyle = css(v.cols[1]); x.lineWidth = 2; for (let k = -6; k < 12; k++) { x.beginPath(); x.moveTo(k * 10, 0); x.lineTo(k * 10 + 60, h); x.stroke(); }
  x.fillStyle = css(v.cols[2] ?? 0xf6f2ea); x.beginPath(); x.arc(w / 2, h / 2, 12, 0, TAU); x.fill();
})) }));
M.cards = (v) => {
  const g = new THREE.Group(), cm = cardMat(v);
  rbox(g, 0.065, 0.022, 0.095, 0.003, mat.matte(v.cols[0]), -0.06, 0.011, 0);
  box(g, 0.064, 0.001, 0.094, cm, -0.06, 0.0225, 0);
  for (let i = 0; i < 5; i++) { const p = new THREE.Group(); p.position.set(0.05, 0.001 + i * 0.0012, 0.03); p.rotation.y = -0.6 + i * 0.3; g.add(p); box(p, 0.06, 0.001, 0.09, cm, 0, 0, -0.035); }
  return finish(g, { w: 0.22, d: 0.16, h: 0.025, top: null });
};
M.glassesBook = (v) => {
  const g = new THREE.Group(), y = bigBook(g, v.hex, 0.24, 0.17, 0.035, 0, 0.1), fr = mat.matte(v.frame ?? 0x1d1a18), lens = mat.glass(0xeaf2f4, 0.25);
  for (const s of [-1, 1]) {
    tor(g, 0.026, 0.003, fr, s * 0.032, y + 0.012, 0.02, 6, 24).rotation.x = Math.PI / 2 - 0.4;
    cyl(g, 0.024, 0.024, 0.001, lens, s * 0.032, y + 0.012, 0.02, 20).rotation.x = -0.4;
    const t = box(g, 0.003, 0.003, 0.12, fr, s * 0.058, y + 0.006, -0.04); t.rotation.y = s * 0.08;
  }
  box(g, 0.014, 0.003, 0.003, fr, 0, y + 0.02, 0.02);
  return finish(g, { w: 0.26, d: 0.2, h: y + 0.04, top: null });
};
M.shellBowl = (v) => {
  const g = new THREE.Group(), r = mulberry(21);
  mesh(latheG('sshbowl', [[0, 0], [0.05, 0], [0.11, 0.035], [0.12, 0.05], [0.112, 0.05], [0.1, 0.038], [0.045, 0.01], [0, 0.01]], 40), vm(v), 0, 0, 0, g);
  const cols = [0xf6e6dc, 0xf2c4c0, 0xe8d6b8, 0xf6f0e8];
  for (let i = 0; i < 6; i++) { const a = r() * TAU, d = r() * 0.06; const s = sph(g, 0.022, mat.ceramic({ id: 'sshell' + (i % 2), hex: cols[i % 2] }), Math.cos(a) * d, 0.025 + r() * 0.012, Math.sin(a) * d, 10); s.scale.set(1, 0.5, 0.8 + r() * 0.4); s.rotation.y = r() * 3; }
  return finish(g, { w: 0.25, d: 0.25, h: 0.06, top: null });
};
M.votives = (v) => {
  const g = new THREE.Group();
  [[-0.06, 0, 0.065], [0.0, 0.03, 0.08], [0.06, -0.01, 0.06]].forEach(([x, z, h], i) => {
    const gv = v.cols ? { id: `svot-${v.id}-${i}`, hex: v.cols[i], glass: true, op: 0.55 } : v;
    mesh(latheG(`svot${h}`, [[0, 0], [0.026, 0], [0.03, h], [0.027, h], [0.023, 0.006], [0, 0.006]], 24), mat.ceramic(gv), x, 0, z, g);
    cyl(g, 0.018, 0.018, 0.012, wax(0xf6f0e6), x, 0.012, z, 16); flame(g, x, 0.026, z, 0.9);
  });
  return finish(g, { w: 0.2, d: 0.12, h: 0.09, top: null });
};
const discoMat = (v) => cached(`sdisco-${v.id}-${v.hex}`, () => new THREE.MeshStandardMaterial({ color: v.hex, metalness: 0.8, roughness: 0.22, envMapIntensity: 1.8, emissive: v.hex, emissiveIntensity: 0.18,
  map: tex('sdisco', () => canvas2d(128, 64, (x) => { const r = mulberry(7); for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) { const k = 150 + Math.floor(r() * 105); x.fillStyle = `rgb(${k},${k},${k})`; x.fillRect(i * 4, j * 4, 3.4, 3.4); } })) }));
M.discoBall = (v) => {
  const g = new THREE.Group(), m = mat.metal(v.stand ?? { id: 'sdiscostand', hex: 0xdcdde2, metal: true, rough: 0.2 });
  cyl(g, 0.04, 0.045, 0.012, m, 0, 0.006, 0, 20); cyl(g, 0.006, 0.006, 0.04, m, 0, 0.03, 0, 8);
  sph(g, 0.065, discoMat(v), 0, 0.11, 0, 24);
  return finish(g, { w: 0.14, d: 0.14, h: 0.18, top: null });
};
M.photoBox = (v) => {
  const g = new THREE.Group(), b = mat.matte(v.hex), r = mulberry(31);
  rbox(g, 0.16, 0.08, 0.12, 0.004, b, -0.05, 0.04, 0);
  rbox(g, 0.164, 0.025, 0.124, 0.004, b, 0.09, 0.0125, 0.06).rotation.y = 0.5;
  const white = mat.matte(0xf8f6f0), cols = v.cols ?? [0xe8a0a8, 0x8fb8d8, 0xf2d84a];
  for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set(0.09 + (r() - 0.5) * 0.02, 0.026 + i * 0.002, 0.05 + (r() - 0.5) * 0.02); p.rotation.y = 0.5 + (r() - 0.5) * 0.6; g.add(p); box(p, 0.08, 0.0015, 0.095, white, 0, 0, 0); box(p, 0.066, 0.0005, 0.066, mat.matte(cols[i % cols.length]), 0, 0.001, -0.006); }
  return finish(g, { w: 0.3, d: 0.22, h: 0.08, top: null });
};
M.coffeeSet = (v) => {
  const g = new THREE.Group(), m = vm(v);
  rbox(g, 0.42, 0.012, 0.28, 0.006, m, 0, 0.006, 0);
  for (const s of [-1, 1]) { rbox(g, 0.42, 0.03, 0.01, 0.004, m, 0, 0.02, s * 0.135); rbox(g, 0.01, 0.03, 0.28, 0.004, m, s * 0.205, 0.02, 0); }
  let y = 0.012; y = bigBook(g, v.book ?? 0xc8283a, 0.22, 0.17, 0.03, y, 0.15); y = bigBook(g, 0xf2c4cc, 0.19, 0.15, 0.025, y, 0.05);
  cyl(g, 0.03, 0.03, 0.1, wax(0xf6eee6), 0.13, 0.062, -0.04, 18); flame(g, 0.13, 0.126, -0.04);
  mesh(latheG('scsvase', [[0, 0], [0.025, 0], [0.035, 0.04], [0.02, 0.09], [0.024, 0.1], [0, 0.098]], 20), mat.ceramic({ id: 'scsv', hex: 0xf6f0e6, matte: true }), 0.13, 0.012, 0.06, g);
  return finish(g, { w: 0.42, d: 0.3, h: 0.16, top: null });
};

// ================================================================ KATALOG
const mk = (cat, sub, place, extra = {}) => (id, name, style, variants, build, more = {}) => ({ id, cat, sub, place, name, style, variants, build, ...extra, ...more });
const SOFA = mk('Möbel', 'Sofas & Sessel', 'floor', { room: 'wohnen' });
const TISCH = mk('Möbel', 'Tische', 'floor', { room: 'wohnen' });
const STUHL = mk('Möbel', 'Stühle', 'floor', { room: 'essen' });
const SCHRANK = mk('Möbel', 'Schränke & Kommoden', 'floor', { room: 'wohnen' });
const REGAL = mk('Möbel', 'Regale', 'floor', { room: 'wohnen' });
const BADM = mk('Möbel', 'Badmöbel', 'floor', { room: 'bad' });
const STEH = mk('Leuchten', 'Leuchten', 'floor');
const TISCHL = mk('Leuchten', 'Tischleuchten', 'top');
const SPIEGEL = mk('Spiegel', 'Spiegel', 'wall');
const KISSEN = mk('Textilien', 'Kissen', 'top');
const PLAID = mk('Textilien', 'Decken & Plaids', 'top');
const VASE = mk('Deko', 'Vasen & Blumen', 'top');
const ACC = mk('Deko', 'Kerzen & Accessoires', 'top');
const STAPEL = mk('Deko', 'Dekostapel', 'top');

// kräftige & zarte Lackfarben (Pastell-Lack, Rot-Rosa, Bonbon)
const LACK_POP = LQ('rosa', 'kirschrot', 'butter', 'lavendel', 'mint', 'aprikose', 'kobalt', 'tuerkis', 'lachs', 'weiss', 'schwarz', 'altrosa');
const LACK_PASTELL = LQ('rosa', 'butter', 'lavendel', 'mint', 'aprikose', 'himmelblau', 'elfenbein', 'lachs', 'eisblau', 'altrosa', 'kirschrot', 'kitt');
const GLASUR_POP = GZ('kirschrot', 'rosa', 'lachs', 'butter', 'kobalt', 'tuerkis', 'lavendel', 'mint', 'aprikose', 'ocker', 'smaragd', 'weiss', 'schwarz');
const LEINEN = (...f) => f.map((x) => linen(x));
const plaidCols = (id, name, list) => ({ id, name, hex: list[0].hex, cols: list });

export const SORTIMENT_PRODUCTS = [
  // ---------------------------------------------------------------- Sofas & Sessel
  SOFA('sofa-marshmallow', 'Bouclé-Sofa „Marshmallow“', ['Modern', 'Gemütlich', 'Romantisch'],
    C(['elfenbein', 'rosa', 'altrosa', 'kirschrot', 'lachs', 'butter', 'lavendel', 'mint', 'kitt', 'mokka', 'kornblume', 'anthrazit'].map((f) => boucle(f))), M.sofaMarsh),
  SOFA('sofa-halbmond', 'Kurvensofa „Halbmond“ aus Samt', ['Modern', 'Romantisch'],
    C(['kirschrot', 'rosa', 'altrosa', 'bordeaux', 'kobalt', 'smaragd', 'ocker', 'lavendel', 'petrol', 'aprikose', 'tuerkis'].map((f) => velvet(f)), boucle('elfenbein'), boucle('sand')), M.sofaCrescent),
  SOFA('sessel-bonbon', 'Runder Sessel „Bonbon“', ['Modern', 'Gemütlich', 'Whimsy'],
    C(boucle('elfenbein'), boucle('rosa'), boucle('butter'), boucle('mint'), velvet('kirschrot'), velvet('lachs'), velvet('kobalt'), velvet('lavendel'), velvet('ocker'), velvet('tuerkis'), pats('schach-rosa-rot', 'karo-wellig-rosa', 'blumen-orange-pink')), M.chairBonbon),
  SOFA('sessel-perle', 'Muschelsessel „Perle“ drehbar', ['Modern', 'Romantisch'],
    C(['rosa', 'kirschrot', 'altrosa', 'smaragd', 'kobalt', 'butter', 'lavendel', 'aprikose', 'pflaume', 'elfenbein'].map((f) => velvet(f)), boucle('elfenbein')), M.chairPearl),
  SOFA('sofa-pasta', 'Modulsofa „Pasta“ (3 Module)', ['Modern', 'Gemütlich'],
    C(['elfenbein', 'rosa', 'ocker', 'kirschrot', 'tuerkis', 'lavendel', 'greige', 'mokka'].map((f) => chenille(f)), cord('rost'), cord('lachs'), cord('kornblume')), M.sofaPasta),
  // ---------------------------------------------------------------- Tische
  TISCH('couchtisch-welle', 'Couchtisch „Welle“ Ø100', ['Modern', 'Whimsy'], C(LACK_POP), M.coffeeWave),
  TISCH('couchtisch-pilz', 'Couchtisch „Pilz“ Ø90', ['Modern', 'Mid-Century'], C(LACK_PASTELL, WDV('eiche', 'nussbaum')), M.coffeeMushroom),
  TISCH('couchtisch-acryl', 'Acryl-Couchtisch „Bonbon“', ['Modern', 'Whimsy'], C(ACRYL), M.coffeeAcryl),
  TISCH('beistelltisch-pilz', 'Beistelltisch „Pilzchen“ Ø48', ['Modern', 'Whimsy'], C(LACK_PASTELL, WDV('eiche')), M.sideMushroom),
  TISCH('beistelltisch-kugeln', 'Beistelltisch „Perlenkette“', ['Modern', 'Whimsy', 'Romantisch'], C(LACK_POP.slice(0, 9), MT('messing', 'chrom'), WDV('eiche', 'nussbaum')), M.sideBeads),
  // ---------------------------------------------------------------- Stühle
  STUHL('stuhl-stahlrohr-pop', 'Stahlrohrstuhl „Pop“', ['Modern', 'Industrial'], C(LQ('kirschrot', 'rosa', 'butter', 'kobalt', 'mint', 'lavendel', 'aprikose', 'tuerkis', 'schwarz', 'weiss', 'smaragd'), MT('chrom')), M.chairTubePop),
  STUHL('barhocker-kringel', 'Barhocker „Kringel“ mit Fußring', ['Modern'],
    C(boucle('elfenbein'), boucle('rosa'), velvet('kirschrot'), velvet('kobalt'), velvet('butter'), velvet('smaragd'), velvet('lavendel'), leather('cognac'), leather('schwarz'), pats('streifen-kirsch-rosa', 'vichy-kirsch')), M.barStoolRing),
  // ---------------------------------------------------------------- Schränke, Kommoden & Regale
  SCHRANK('lowboard-bonbon', 'Lowboard „Bonbon“ in Pastell-Lack 160 cm', ['Modern', 'Whimsy'], C(LACK_PASTELL), M.lowboardBonbon),
  SCHRANK('kommode-arkade', 'Bogenkommode „Arkade“ 120 cm', ['Modern', 'Romantisch'], C(LQ('rosa', 'kirschrot', 'salbei', 'butter', 'lavendel', 'kobalt', 'terrakotta', 'elfenbein', 'schwarz', 'mint', 'aprikose', 'bordeaux')), M.dresserArcade),
  SCHRANK('kommode-kiesel', 'Kommode „Kiesel“ mit 3 Schubladen', ['Modern', 'Romantisch', 'Whimsy'], C(LACK_PASTELL), M.dresserPebble),
  REGAL('regal-welle', 'Wellenregal „Ondulé“', ['Modern', 'Whimsy'], C(LACK_POP, WDV('eiche', 'esche')), M.shelfWave),
  REGAL('regal-gitter', 'Gitterregal „Raster“ aus Metall', ['Modern', 'Industrial'], C(LQ('kirschrot', 'rosa', 'butter', 'kobalt', 'mint', 'lavendel', 'weiss', 'schwarz', 'tuerkis', 'aprikose'), MT('chrom', 'messing')), M.shelfGrid),
  // ---------------------------------------------------------------- Bad
  BADM('waschtisch-kiesel', 'Waschtisch „Kiesel“ mit rundem Aufsatzbecken', ['Modern', 'Romantisch'], C(LACK_PASTELL.slice(0, 10), WDV('eiche', 'nussbaum')), M.vanityPebble),
  BADM('bad-hochschrank-rillen', 'Bad-Hochschrank mit Rillentür', ['Modern', 'Romantisch'], C(LACK_PASTELL.slice(0, 10), WDV('eiche')), M.bathTallFluted),
  BADM('wc-butler', 'WC-Butler mit Bürste & Ersatzrollen', ['Modern'], C(LQ('rosa', 'kirschrot', 'butter', 'mint', 'lavendel', 'weiss', 'schwarz', 'kobalt'), MT('chrom', 'messing', 'gold')), M.wcButler),
  // ---------------------------------------------------------------- Leuchten
  STEH('stehleuchte-pilz', 'Pilz-Stehleuchte aus Opalglas', ['Modern', 'Whimsy'], C(GZ('elfenbein', 'rosa', 'lachs', 'butter', 'aprikose', 'lavendel', 'mint', 'kirschrot', 'tuerkis', 'eisblau')), M.floorMushroom),
  STEH('stehleuchte-mond', 'Stehleuchte „Mond“ mit Opalkugel', ['Modern', 'Romantisch'], C(MT('messing', 'chrom', 'gold'), LQ('rosa', 'kirschrot', 'schwarz', 'weiss', 'butter', 'kobalt', 'lavendel')), M.floorMoon),
  TISCHL('tischleuchte-wellenpilz', 'Wellen-Pilzleuchte', ['Modern', 'Whimsy', 'Romantisch'], C(GZ('rosa', 'kirschrot', 'lachs', 'butter', 'mint', 'lavendel', 'elfenbein', 'aprikose', 'tuerkis', 'kobalt')), M.tableWavyMushroom),
  TISCHL('tischleuchte-blasen', 'Blasen-Glasleuchte', ['Modern', 'Whimsy'], C(glasses('rosa', 'kirsch', 'orange', 'bernstein', 'flieder', 'blau', 'klar', 'rauch', 'pink', 'tuerkis')), M.tableBubble),
  // ---------------------------------------------------------------- Spiegel
  SPIEGEL('spiegel-pfuetze', 'Blob-Spiegel „Pfütze“ 70×100', ['Modern', 'Whimsy'], C(LACK_POP, MT('gold', 'chrom')), blobMirror('pfuetze', 4, 0.7, 1.0)),
  SPIEGEL('spiegel-wolke', 'Wolkenspiegel 90×60', ['Modern', 'Whimsy', 'Romantisch'], C(LACK_PASTELL, MT('gold')), blobMirror('wolke', 2, 0.9, 0.6, 0.045)),
  SPIEGEL('spiegel-kiesel-gross', 'Großer Kieselspiegel 80×150', ['Modern'], C(LQ('rosa', 'kirschrot', 'butter', 'lavendel', 'kobalt', 'mint', 'schwarz', 'weiss', 'terrakotta'), MT('gold', 'messing', 'chrom')), blobMirror('kiesel', 7, 0.8, 1.5, 0.045)),
  SPIEGEL('standspiegel-welle', 'Standspiegel mit Wellenrahmen 62×170', ['Modern', 'Romantisch', 'Whimsy'], C(LACK_POP, MT('gold')), M.mirrorStandWave, { place: 'floor', room: 'schlafen' }),
  // ---------------------------------------------------------------- Kissen
  KISSEN('kissen-bluete', 'Blütenkissen', ['Romantisch', 'Whimsy', 'Modern'],
    C(velvet('rosa'), velvet('kirschrot'), velvet('butter'), velvet('lavendel'), boucle('elfenbein'), boucle('lachs'), velvet('mint'), velvet('kobalt'), pats('vichy-kirsch', 'wellen-rosa-rot', 'blumen-creme-bunt', 'schach-rosa-rot')), cushionShape('blume', 1, 0.46, 0.46)),
  KISSEN('kissen-knoten', 'Knotenkissen', ['Modern', 'Gemütlich'], C(['rosa', 'kirschrot', 'altrosa', 'butter', 'kobalt', 'smaragd', 'lavendel', 'ocker', 'elfenbein', 'tuerkis', 'lachs'].map((f) => velvet(f)), boucle('elfenbein'), boucle('rosa')), M.cushionKnot),
  KISSEN('kissen-wolke', 'Wolkenkissen', ['Whimsy', 'Romantisch'], C(boucle('elfenbein'), boucle('rosa'), boucle('himmelblau'), boucle('butter'), velvet('lavendel'), velvet('kirschrot'), pats('karo-wellig-lila', 'kiesel-rot-rosa', 'herzen-rot')), cushionShape('wolke', 2, 0.56, 0.38)),
  KISSEN('kissen-herz', 'Herzkissen', ['Romantisch', 'Whimsy'], C(velvet('kirschrot'), velvet('rosa'), velvet('altrosa'), velvet('bordeaux'), boucle('rosa'), boucle('elfenbein'), velvet('lachs'), pats('vichy-kirsch', 'herzen-rot', 'kirschen', 'fensterkaro-rot')), cushionShape('herz', 1, 0.44, 0.4)),
  KISSEN('kissen-lende', 'Rechteckkissen 30×50 gemustert', ['Modern', 'Romantisch', 'Boho'],
    C(pats('wellen-rosa-rot', 'wellen-pink-orange', 'wellen-kobalt', 'blumen-rosa-rot', 'blumen-weiss-kobalt', 'streifen-kirsch-rosa', 'streifen-bonbon', 'schach-mint-lila', 'kiesel-bunt', 'boegen-rot-rosa', 'fensterkaro-gruen', 'kringel-bunt'), velvet('kirschrot'), boucle('rosa')), M.cushionLumbar),
  KISSEN('kissen-bommel', 'Kissen mit Bommeln', ['Boho', 'Romantisch', 'Whimsy'],
    C(pats('vichy-pink-orange', 'karo-wellig-rosa', 'wellen-lila', 'blumen-orange-pink', 'blumen-butter-mint', 'streifen-orange-rot', 'streifen-lila-gruen', 'schach-orange-pink', 'schach-schoko', 'boegen-pastell', 'kringel-rosa', 'wellen-schoko'), boucle('elfenbein'), velvet('rosa')), M.cushionPompom),
  // ---------------------------------------------------------------- Decken & Plaids (neue Unterkategorie)
  PLAID('plaid-fransen', 'Plaid mit Fransen, gefaltet', ['Gemütlich', 'Boho', 'Romantisch'],
    C(pats('vichy-kirsch', 'karo-wellig-rosa', 'wellen-rosa-rot', 'streifen-kirsch-rosa', 'streifen-bonbon', 'schach-rosa-rot', 'blumen-creme-bunt', 'fensterkaro-gruen', 'vichy-kobalt', 'wellen-lila'), LEINEN('rosa', 'kirschrot', 'ocker', 'salbei'), boucle('elfenbein')), M.throwFringe),
  PLAID('decke-gerollt', 'Wolldecke gerollt mit Band', ['Gemütlich', 'Landhaus', 'Modern'],
    C(pats('vichy-pink-orange', 'schach-schoko', 'streifen-orange-rot', 'wellen-kobalt', 'karo-wellig-lila', 'kiesel-rot-rosa'), ['kirschrot', 'rosa', 'senf', 'kobalt', 'creme', 'mokka'].map((f) => PL.wool(f))), M.throwRoll),
  PLAID('plaid-stapel', 'Plaid-Stapel (3 Decken)', ['Gemütlich', 'Romantisch', 'Modern'], C([
    plaidCols('kirsch-rosa', 'Kirschrot, Rosa & Karo', [linen('kirschrot'), linen('rosa'), NPAT['vichy-kirsch']]),
    plaidCols('bonbon', 'Bonbon bunt', [NPAT['streifen-bonbon'], linen('butter'), linen('mint')]),
    plaidCols('wellen', 'Wellen & Pink', [NPAT['wellen-pink-orange'], boucle('rosa'), linen('aprikose')]),
    plaidCols('natur', 'Natur & Rost', [linen('sand'), cord('rost'), linen('elfenbein')]),
    plaidCols('blau', 'Kobalt & Weiß', [NPAT['vichy-kobalt'], linen('kobalt'), linen('weiss')]),
    plaidCols('lila', 'Lila & Butter', [NPAT['karo-wellig-lila'], linen('lavendel'), linen('butter')]),
    plaidCols('schoko', 'Schoko & Rosa', [NPAT['schach-schoko'], linen('mokka'), linen('rosa')]),
  ]), M.throwStack),
  PLAID('deckenkorb', 'Deckenkorb mit gerollten Plaids', ['Gemütlich', 'Boho', 'Landhaus'], C([
    plaidCols('rot-rosa', 'Rot & Rosa', [linen('kirschrot'), NPAT['vichy-kirsch'], linen('rosa')]),
    plaidCols('bunt', 'Bunt', [NPAT['streifen-bonbon'], linen('kobalt'), linen('ocker')]),
    plaidCols('natur', 'Natur', [linen('sand'), linen('elfenbein'), cord('rost')]),
    plaidCols('pastell', 'Pastell', [linen('lavendel'), linen('mint'), NPAT['boegen-pastell']]),
    plaidCols('schoko', 'Schoko & Pink', [NPAT['wellen-schoko'], linen('mokka'), linen('rosa')]),
  ]), M.blanketBasket, { place: 'floor' }),
  // ---------------------------------------------------------------- Vasen
  VASE('vase-bubble', 'Bubble-Vase', ['Modern', 'Whimsy'], C(GLASUR_POP, MGZ('weiss', 'rosa', 'sand')), M.vaseBubble),
  VASE('vase-donut', 'Donut-Vase', ['Modern'], C(GLASUR_POP.slice(0, 11), MGZ('weiss', 'schwarz', 'sand')), M.vaseDonut),
  VASE('vase-wellenglas', 'Wellenglas-Vase mit Ranunkeln', ['Modern', 'Romantisch'], C(glasses('rosa', 'kirsch', 'orange', 'bernstein', 'flieder', 'blau', 'gruen', 'klar', 'pink', 'tuerkis')), M.vaseWavyGlass),
  VASE('vase-gesicht', 'Gesichtsvase mit Linienzeichnung', ['Modern', 'Boho'], C(MGZ('weiss', 'rosa', 'sand', 'schwarz', 'terrakotta'), GZ('kirschrot', 'lachs', 'butter', 'kobalt', 'lavendel')), M.vaseFace),
  // ---------------------------------------------------------------- Kerzen, Tabletts & Schalen
  ACC('kerzen-kugel', 'Kugelkerzen auf Teller (3 Stück)', ['Modern', 'Gemütlich'], C([['Rosa', 0xf2b8c4], ['Kirschrot', 0xc8283a], ['Creme', 0xf3ead6], ['Butter', 0xf2dc96], ['Flieder', 0xc8b4e2], ['Mint', 0xbfe4d0], ['Pfirsich', 0xf4bc98], ['Kobalt', 0x2b4a9a], ['Schwarz', 0x232124]].map(([n, h]) => ({ id: 'wachs-' + n.toLowerCase(), name: n, hex: h }))), M.candleSpheres),
  ACC('kerzen-twist', 'Twist-Kerzen in Messinghaltern (3 Stück)', ['Modern', 'Romantisch'], C([['Rosa', 0xf2b8c4], ['Kirschrot', 0xc8283a], ['Pink', 0xe8508f], ['Orange', 0xf08a3c], ['Butter', 0xf2dc96], ['Flieder', 0xc8b4e2], ['Mint', 0xbfe4d0], ['Kobalt', 0x2b4a9a], ['Creme', 0xf3ead6], ['Bordeaux', 0x6a1e2a], ['Tannengrün', 0x2c4a3a]].map(([n, h]) => ({ id: 'wachs-' + n.toLowerCase().replace('ü', 'ue'), name: n, hex: h }))), M.candleTwist),
  ACC('kerzen-welle', 'Wellenkerzen (3 Stück)', ['Modern', 'Whimsy'], C([['Rosa', 0xf2b8c4], ['Kirschrot', 0xc8283a], ['Salbei', 0xb8c8a8], ['Butter', 0xf2dc96], ['Flieder', 0xc8b4e2], ['Terrakotta', 0xc8744e], ['Creme', 0xf3ead6], ['Himmelblau', 0xbcd6ec], ['Schoko', 0x5e3a2a]].map(([n, h]) => ({ id: 'wachs-' + n.toLowerCase(), name: n, hex: h }))), M.candleWave),
  ACC('kerze-blasen', 'Blasenkerze (Würfel)', ['Modern', 'Whimsy'], C([['Rosa', 0xf2b8c4], ['Kirschrot', 0xc8283a], ['Creme', 0xf3ead6], ['Lila', 0xb48ae0], ['Mint', 0xbfe4d0], ['Pfirsich', 0xf4bc98], ['Schwarz', 0x232124], ['Butter', 0xf2dc96]].map(([n, h]) => ({ id: 'wachs-' + n.toLowerCase(), name: n, hex: h }))), M.candleBubble),
  ACC('tablett-welle', 'Wellentablett rund', ['Modern', 'Romantisch'], C(LACK_POP.slice(0, 10), ACRYL.slice(0, 5), MT('messing')), M.trayWave),
  ACC('schale-welle', 'Wellenschale aus Keramik', ['Modern', 'Romantisch', 'Landhaus'], C(GLASUR_POP.slice(0, 11), MGZ('weiss', 'sand')), M.bowlWave, { sub: 'Vasen & Blumen' }),
  // ---------------------------------------------------------------- Dekostapel & Kleinkram
  STAPEL('stapel-zeitschriften', 'Zeitschriftenstapel (6 Hefte)', ['Modern', 'Gemütlich'], C(SCHEMES), M.magStack),
  STAPEL('zeitschriften-faecher', 'Zeitschriften aufgefächert', ['Modern'], C(schemes('kirsch-rosa', 'kraeftig', 'pastell', 'schwarzweiss', 'lila-orange', 'mint-kobalt')), M.magFan),
  STAPEL('stapel-bildbaende', 'Coffee-Table-Bildbände (4 Stück)', ['Modern', 'Gemütlich'], C(SCHEMES), M.coffeeBooks),
  STAPEL('stapel-buecher-kugel', 'Bücher mit Dekokugel & Schälchen', ['Modern', 'Romantisch'], C(schemes('kirsch-rosa', 'bonbon', 'pastell', 'erde', 'schwarzweiss', 'mint-kobalt')), M.booksSphere),
  STAPEL('stapel-buecher-duftkerze', 'Bücher mit Duftkerze & Streichholzschachtel', ['Gemütlich', 'Modern'], C(schemes('kirsch-rosa', 'kraeftig', 'erde', 'lila-orange', 'pastell', 'schwarzweiss')), M.booksCandleJar),
  STAPEL('aschenbecher-glas', 'Aschenbecher aus Pressglas', ['Vintage', 'Modern'], C(glasses('klar', 'rauch', 'bernstein', 'rosa', 'kirsch', 'gruen', 'blau', 'orange', 'flieder')), M.ashGlass),
  STAPEL('aschenbecher-welle', 'Aschenbecher „Welle“ aus Keramik', ['Modern', 'Whimsy'], C(GLASUR_POP.slice(0, 11)), M.ashWave),
  STAPEL('aschenbecher-marmor', 'Aschenbecher aus Marmor', ['Modern', 'Romantisch', 'Dark Academia'], C(STONES), M.ashMarble),
  STAPEL('aschenbecher-bluete', 'Aschenbecher „Blüte“', ['Romantisch', 'Whimsy'], C(GZ('rosa', 'kirschrot', 'butter', 'lavendel', 'mint', 'lachs', 'weiss', 'schwarz', 'kobalt')), M.ashFlower),
  STAPEL('streichholzglas', 'Glas mit langen Streichhölzern', ['Gemütlich', 'Modern'], C(glasses('klar', 'rosa', 'bernstein', 'rauch', 'gruen', 'flieder', 'kirsch')), M.matchJar),
  STAPEL('untersetzer-set', 'Untersetzer-Set im Halter (5 Stück)', ['Modern'], C(stones('carrara', 'rosa', 'nero', 'travertin', 'verde'), GZ('kirschrot', 'rosa', 'butter', 'kobalt', 'lavendel')), M.coasters),
  STAPEL('schmuckschale', 'Schmuckschälchen mit Ringen', ['Romantisch', 'Modern'], C(GZ('rosa', 'kirschrot', 'perlmutt', 'butter', 'lavendel', 'mint', 'lachs', 'schwarz', 'weiss')), M.jewelDish),
  STAPEL('dosen-trio', 'Kleine Keramikdosen (3 Stück)', ['Romantisch', 'Modern', 'Whimsy'], C(SCHEMES), M.boxTrio),
  STAPEL('duftkerzen-trio', 'Duftkerzen in Dosen (3 Stück)', ['Gemütlich', 'Modern'], C(SCHEMES), M.tinTrio),
  STAPEL('raeucherstaebchen-halter', 'Räucherstäbchenhalter mit Stäbchen', ['Boho', 'Modern'], C(GZ('rosa', 'kirschrot', 'terrakotta', 'butter', 'lavendel', 'schwarz', 'weiss', 'mint'), WDV('eiche', 'nussbaum')), M.incense),
  STAPEL('wuerfelbecher', 'Würfelbecher mit 5 Würfeln', ['Dark Academia', 'Vintage', 'Modern'], C(['cognac', 'schwarz', 'mokka', 'ziegel', 'taupe', 'nachtblau'].map((f) => leather(f)), velvet('kirschrot'), velvet('smaragd')), M.diceCup),
  STAPEL('spielkarten', 'Kartenspiel mit Schachtel', ['Gemütlich', 'Vintage', 'Modern'], C(schemes('kirsch-rosa', 'kraeftig', 'schwarzweiss', 'mint-kobalt', 'lila-orange', 'erde')), M.cards),
  STAPEL('lesebrille-buch', 'Lesebrille auf Buch', ['Dark Academia', 'Gemütlich'], C([['Kirschrot', 0xc8283a], ['Rosa', 0xf2a7b8], ['Kobalt', 0x2b4a9a], ['Tannengrün', 0x2c4a3a], ['Senf', 0xc8952e], ['Leinen', 0xd8ccb2], ['Schwarz', 0x232124]].map(([n, h]) => ({ id: 'buch-' + n.toLowerCase().replace('ü', 'ue'), name: 'Einband ' + n, hex: h }))), M.glassesBook),
  STAPEL('muschelschale', 'Schale mit Muscheln', ['Landhaus', 'Romantisch', 'Boho'], C(GZ('weiss', 'rosa', 'himmelblau', 'butter', 'lachs', 'kobalt', 'mint'), MGZ('sand')), M.shellBowl),
  STAPEL('teelichter-trio', 'Teelichtgläser (3 Stück)', ['Romantisch', 'Gemütlich'], C(glasses('rosa', 'kirsch', 'orange', 'bernstein', 'flieder', 'blau', 'gruen', 'klar', 'rauch', 'pink'), schemes('bonbon', 'kirsch-rosa', 'kraeftig')), M.votives),
  STAPEL('discokugel-mini', 'Kleine Discokugel auf Fuß', ['Whimsy', 'Modern'], C([['silber', 'Silber', 0xe8e8ec], ['gold', 'Gold', 0xf2c860], ['rose', 'Roségold', 0xf4bfb0], ['pink', 'Pink', 0xf090c0], ['lila', 'Lila', 0xc0a0f0], ['blau', 'Blau', 0x90b8f0]].map(([id, name, hex]) => ({ id: 'disco-' + id, name, hex }))), M.discoBall),
  STAPEL('fotokiste', 'Fotokiste mit Sofortbildern', ['Gemütlich', 'Whimsy'], C([['Rosa', 0xf2b8c4], ['Kirschrot', 0xc8283a], ['Butter', 0xf2dc96], ['Mint', 0xbfe4d0], ['Kobalt', 0x2b4a9a], ['Schwarz', 0x232124], ['Kraft', 0xb8946a]].map(([n, h]) => ({ id: 'karton-' + n.toLowerCase(), name: 'Karton ' + n, hex: h }))), M.photoBox),
  STAPEL('coffeetable-set', 'Coffee-Table-Set: Tablett, Bücher, Kerze & Vase', ['Modern', 'Gemütlich', 'Romantisch'], C(MT('messing', 'gold', 'chrom'), WDV('eiche', 'nussbaum'), LQ('rosa', 'kirschrot', 'schwarz', 'weiss', 'butter'), ACRYL.slice(0, 3)), M.coffeeSet),
];

// ================================================================ MEHR FARBEN & MUSTER FÜR BESTEHENDE ARTIKEL
// Läuft NACH diversify (products.js): Varianten werden nur angehängt; vorhandene IDs bleiben unangetastet.
// War eine Farbe schon einmal im Sortiment (p.legacy), kommt genau diese Variante zurück (gleiche ID, gleiches Aussehen).
const FAB_TK = { samt: velvet, boucle, cord, leinen: linen, chenille, wolle: PL.wool, tweed: PL.tweed };
const POP_FAMS = ['kirschrot', 'rosa', 'lachs', 'kobalt', 'tuerkis', 'butter', 'lavendel', 'mint', 'aprikose', 'kornblume', 'smaragd', 'altrosa', 'ocker', 'bordeaux'];
const pick = (list, key, n) => list.map((x) => [PL.hashOf(key + '|' + (x.id || x)), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map((e) => e[1]);
export function extendVariants(products, skip = new Set()) {
  let added = 0;
  const addTo = (p, list) => {
    const ids = new Set(p.variants.map((v) => v.id)), used = new Set(), out = [...p.variants];
    for (const nv of list) {
      if (!nv || ids.has(nv.id)) continue;
      const old = p.legacy?.find((v) => v.id === nv.id);
      if (old) { p.legacy = p.legacy.filter((v) => v !== old); out.push(old); }
      else out.push(nv.pattern || nv.rugKey ? nv : PL.tuneVariant(nv, p.id, used));
      ids.add(nv.id); added++;
    }
    out.curated = p.variants.curated; if (p.variants.legacy) out.legacy = p.variants.legacy;
    p.variants = out;
  };
  for (const p of products) {
    if (skip.has(p.id) || p.kind !== 'object' || !p.variants || p.variants.length < 2 || p.place === 'door' || p.place === 'rug' || p.place === 'curtain') continue;
    const fams = new Set(p.variants.map((v) => PL.famOf(v)?.fam));
    const tks = {}; for (const v of p.variants) { const f = PL.famOf(v); if (f) tks[f.tk] = (tks[f.tk] || 0) + 1; }
    const fabric = p.variants.filter((v) => v.velvet || v.leather || (v.weave && !v.pattern) || v.pattern).length >= 3 && (p.cat === 'Möbel' || p.cat === 'Textilien');
    const fresh = (n) => pick(POP_FAMS.filter((f) => !fams.has(f)), p.id, n);
    if (fabric) {
      const tk = Object.entries(tks).filter(([k]) => FAB_TK[k]).sort((a, b) => b[1] - a[1])[0]?.[0] || 'samt';
      const kissen = p.sub === 'Kissen';
      addTo(p, [...fresh(kissen ? 4 : 3).map((f) => FAB_TK[tk](f)), ...pick(NEW_PATTERNS, p.id + 'muster', kissen ? 12 : p.sub === 'Sofas & Sessel' ? 5 : 4)]);
    } else if (p.cat === 'Möbel' && (tks.lack || 0) + p.variants.filter((v) => v.paint && !PL.famOf(v)).length >= 2) {
      addTo(p, fresh(3).map((f) => lacquer(f)));
    } else if (p.cat === 'Deko' && (tks.glasur || 0) + (tks.matt || 0) >= 3) {
      addTo(p, fresh(3).map((f) => glaze(f)));
    } else if ((p.cat === 'Leuchten' || p.cat === 'Spiegel') && (tks.lack || 0) + (tks.emaille || 0) >= 2) {
      addTo(p, fresh(2).map((f) => (tks.emaille > (tks.lack || 0) ? PL.enamel(f) : lacquer(f))));
    }
  }
  return added;
}
