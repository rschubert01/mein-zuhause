// 3D-Modelle für Möbel, Leuchten, Textilien, Deko und Spiegel – jeweils mit Farbvarianten.
// Konvention: Ursprung = Mitte unten (Wandobjekte: Mitte hinten an der Wand), Vorderseite zeigt nach +z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as P from './patterns.js';

// ---------------------------------------------------------------- Farb-/Materialvarianten
// Die ersten Einträge jeder Liste sind die ursprünglichen (Indizes werden im Katalog benutzt) – Neues nur hinten anhängen.
// Pro Produkt stellt products.js daraus eigene, passende Paletten zusammen (pick()).
export const WOOD = [
  { id: 'eiche', name: 'Eiche hell', hex: 0xc49a6c, tone: [196, 154, 108] },
  { id: 'nussbaum', name: 'Nussbaum', hex: 0x6b4630, tone: [118, 78, 52] },
  { id: 'mahagoni', name: 'Mahagoni', hex: 0x5a2a1c, tone: [112, 50, 34] },
  { id: 'weiss', name: 'Weiß', hex: 0xf2f0ea, paint: true },
  { id: 'schwarz', name: 'Schwarz', hex: 0x1f1f21, paint: true },
  { id: 'creme', name: 'Creme', hex: 0xece1cc, paint: true },
  { id: 'salbei', name: 'Salbeigrün', hex: 0xa7b89f, paint: true },
  { id: 'altrosa', name: 'Altrosa', hex: 0xd6a6a5, paint: true },
  { id: 'dunkelgruen', name: 'Dunkelgrün', hex: 0x2d473a, paint: true },
  { id: 'esche', name: 'Esche natur', hex: 0xd9c29c, tone: [218, 196, 158] },
  { id: 'kiefer', name: 'Kiefer honig', hex: 0xd09a58, tone: [214, 156, 92] },
  { id: 'gekalkt', name: 'Eiche gekalkt', hex: 0xd8cbb6, tone: [222, 206, 182] },
  { id: 'kirsche', name: 'Kirschbaum', hex: 0x9a4f32, tone: [160, 84, 54] },
  { id: 'teak', name: 'Teak', hex: 0xa06a3c, tone: [164, 108, 62] },
  { id: 'raeuchereiche', name: 'Räuchereiche', hex: 0x5e4636, tone: [98, 72, 54] },
  { id: 'ebenholz', name: 'Ebenholz', hex: 0x2a1e18, tone: [50, 36, 30] },
  { id: 'taubenblau', name: 'Taubenblau', hex: 0x93a6b8, paint: true },
  { id: 'nachtblau', name: 'Nachtblau', hex: 0x27324c, paint: true },
  { id: 'bordeaux', name: 'Bordeaux', hex: 0x5e2230, paint: true },
  { id: 'senf', name: 'Senfgelb', hex: 0xc79a3c, paint: true },
  { id: 'puder', name: 'Puderrosa', hex: 0xecd0cf, paint: true },
  { id: 'lavendel', name: 'Lavendel', hex: 0xbfb0d4, paint: true },
  { id: 'grau', name: 'Steingrau', hex: 0x9a9893, paint: true },
  { id: 'mint', name: 'Mint', hex: 0xc5ddcf, paint: true },
  { id: 'oliv', name: 'Oliv', hex: 0x6c6c45, paint: true },
  { id: 'petrol', name: 'Petrol', hex: 0x2f5a61, paint: true },
];
export const FABRIC = [
  { id: 'gruen', name: 'Samt Dunkelgrün', hex: 0x2c5040, velvet: true },
  { id: 'bordeaux', name: 'Samt Bordeaux', hex: 0x6c1d2b, velvet: true },
  { id: 'altrosa', name: 'Samt Altrosa', hex: 0xd49ca0, velvet: true },
  { id: 'rosa', name: 'Samt Puderrosa', hex: 0xecc3c6, velvet: true },
  { id: 'senf', name: 'Samt Senfgelb', hex: 0xc79a2c, velvet: true },
  { id: 'nachtblau', name: 'Samt Nachtblau', hex: 0x22304e, velvet: true },
  { id: 'cognac', name: 'Leder Cognac', hex: 0x8a4e29, leather: true },
  { id: 'lederschwarz', name: 'Leder Schwarz', hex: 0x1c1c1e, leather: true },
  { id: 'boucle', name: 'Bouclé Creme', hex: 0xece4d6, weave: true, boucle: true },
  { id: 'leinen', name: 'Leinen Hellgrau', hex: 0xbab7af, weave: true },
  // weitere Samtfarben
  { id: 'smaragd', name: 'Samt Smaragd', hex: 0x17594a, velvet: true },
  { id: 'petrol', name: 'Samt Petrol', hex: 0x1d4d57, velvet: true },
  { id: 'pflaume', name: 'Samt Pflaume', hex: 0x4c2240, velvet: true },
  { id: 'terrakotta', name: 'Samt Terrakotta', hex: 0xa9573a, velvet: true },
  { id: 'samt-salbei', name: 'Samt Salbei', hex: 0x9cad91, velvet: true },
  { id: 'lavendel', name: 'Samt Lavendel', hex: 0xb4a2cc, velvet: true },
  { id: 'rost', name: 'Samt Rost', hex: 0x8c3f22, velvet: true },
  { id: 'mauve', name: 'Samt Mauve', hex: 0xa27884, velvet: true },
  { id: 'samt-creme', name: 'Samt Creme', hex: 0xe8dcc8, velvet: true },
  { id: 'samt-schwarz', name: 'Samt Schwarz', hex: 0x1e1b20, velvet: true },
  { id: 'oliv', name: 'Samt Oliv', hex: 0x5e6233, velvet: true },
  { id: 'eisblau', name: 'Samt Eisblau', hex: 0xa8bfd2, velvet: true },
  { id: 'koralle', name: 'Samt Koralle', hex: 0xe28c7c, velvet: true },
  { id: 'aubergine', name: 'Samt Aubergine', hex: 0x3a1d33, velvet: true },
  // Leder
  { id: 'dunkelbraun', name: 'Leder Dunkelbraun', hex: 0x4a2e1e, leather: true },
  { id: 'ochsenblut', name: 'Leder Ochsenblut', hex: 0x5c1a1d, leather: true },
  { id: 'karamell', name: 'Leder Karamell', hex: 0xb37a45, leather: true },
  { id: 'ledergruen', name: 'Leder Flaschengrün', hex: 0x24392b, leather: true },
  { id: 'lederrosa', name: 'Leder Nude', hex: 0xd9ad9a, leather: true },
  // Webstoffe, Cord, Wolle
  { id: 'leinen-natur', name: 'Leinen Natur', hex: 0xd6c8ae, weave: true },
  { id: 'leinen-salbei', name: 'Leinen Salbei', hex: 0xb2c0a6, weave: true },
  { id: 'leinen-rose', name: 'Leinen Rosé', hex: 0xe4c2bd, weave: true },
  { id: 'boucle-sand', name: 'Bouclé Sand', hex: 0xd6c3a8, weave: true, boucle: true },
  { id: 'boucle-rosa', name: 'Bouclé Rosé', hex: 0xebcfcb, weave: true, boucle: true },
  { id: 'cord-rost', name: 'Cord Rost', hex: 0xa3552f, weave: true, cord: true },
  { id: 'cord-oliv', name: 'Cord Oliv', hex: 0x6f6d3f, weave: true, cord: true },
  { id: 'cord-rosa', name: 'Cord Altrosa', hex: 0xd09a9a, weave: true, cord: true },
  { id: 'cord-creme', name: 'Cord Creme', hex: 0xe6dac3, weave: true, cord: true },
  { id: 'wolle-anthrazit', name: 'Wolle Anthrazit', hex: 0x4a4a4d, weave: true },
  { id: 'chenille-flieder', name: 'Chenille Flieder', hex: 0xc6b7d8, weave: true },
  { id: 'tweed', name: 'Tweed Braun', hex: 0x7a5e44, weave: true, tweed: true },
];
// Stoffe mit kleinem Muster (Sofas, Sessel, Kissen) – Muster aus patterns.js
export const pat = (id, name, hex, make, rep = 3) => withSwatch({ id, name, hex, pattern: make, rep, weave: true });
const prgb = P.rgb;
// v.swatch (lazy): Daten-URL eines kleinen Musterausschnitts (ca. 2 Rapporte) für den Farbknopf im Produktfenster
const swatchCache = new Map();
export function withSwatch(v) {
  Object.defineProperty(v, 'swatch', { enumerable: false, get() {
    if (!swatchCache.has(v.id + v.hex)) {
      const src = v.pattern(128), c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'), k = 64 / 1.6; for (let yy = 0; yy < 64; yy += k) for (let xx = 0; xx < 64; xx += k) x.drawImage(src, xx, yy, k, k);
      swatchCache.set(v.id + v.hex, c.toDataURL());
    }
    return swatchCache.get(v.id + v.hex);
  } });
  return v;
}
export const PATTERNED = [
  pat('bluemchen-rosa', 'Streublümchen Rosa', 0xf3e6e2, (S) => P.ditsy(S, { bg: prgb(0xf6ece6), colors: ['#e07f94', '#eaa3b2', '#86a375'], n: 55, seed: 3 }), 2),
  pat('bluemchen-blau', 'Streublümchen Blau', 0xe8edf3, (S) => P.ditsy(S, { bg: prgb(0xeef1f6), colors: ['#6f8fcc', '#a5b9e0', '#8fae80'], n: 55, seed: 4 }), 2),
  pat('bluemchen-creme', 'Streublümchen Creme-Gelb', 0xf2ead6, (S) => P.ditsy(S, { bg: prgb(0xf4eedd), colors: ['#e2b347', '#e695a0', '#8fae80'], n: 55, seed: 5 }), 2),
  pat('bluemchen-gruen', 'Blümchen auf Tannengrün', 0x2d4a3b, (S) => P.ditsy(S, { bg: prgb(0x2c463a), colors: ['#f0d9c8', '#e3a6ae', '#d9b86a'], n: 55, seed: 6 }), 2),
  pat('rosen-creme', 'Rosenmuster Creme', 0xefe2d8, (S) => P.floral(S, { bg: prgb(0xf3ebe1), petal: '#d98f9c', center: '#f1c66c', leaf: '#86a477', n: 5, size: 0.9, seed: 7 }), 2),
  pat('rosen-dunkel', 'Rosenmuster Schwarz', 0x231f1e, (S) => P.floral(S, { bg: prgb(0x221e1d), petal: '#a33a4c', center: '#d9a44c', leaf: '#4c6b4a', n: 5, size: 0.9, seed: 8 }), 2),
  pat('streifen-salbei', 'Streifen Salbei-Creme', 0xc8d2bd, (S) => P.stripes(S, { a: prgb(0xa9ba9c), b: prgb(0xf2eee2), n: 8 })),
  pat('streifen-rosa', 'Streifen Rosé-Creme', 0xf0d6d4, (S) => P.stripes(S, { a: prgb(0xe2aab0), b: prgb(0xf8f1ea), n: 8 })),
  pat('streifen-blau', 'Streifen Blau-Weiß', 0xc9d4e4, (S) => P.stripes(S, { a: prgb(0x7d96bf), b: prgb(0xf6f4ee), n: 10 })),
  pat('nadelstreifen', 'Nadelstreifen Bordeaux', 0x6e2a35, (S) => P.stripes(S, { a: prgb(0xe9dcc6), b: prgb(0x6a2532), n: 10, pin: true })),
  pat('karo-gruen', 'Schottenkaro Grün', 0x24402f, (S) => P.plaid(S, { bg: prgb(0x1f3a2c), c1: prgb(0x0f1f2a), c2: prgb(0x7a2430), c3: prgb(0xc9a24e) }), 2),
  pat('karo-rot', 'Schottenkaro Rot', 0x7a2430, (S) => P.plaid(S, { bg: prgb(0x8a2230), c1: prgb(0x2b1416), c2: prgb(0x1f3a2c), c3: prgb(0xe0cf9e) }), 2),
  pat('karo-beige', 'Glencheck Beige', 0xcbb79a, (S) => P.plaid(S, { bg: prgb(0xd2c0a3), c1: prgb(0x7a6048), c2: prgb(0x3a2a20), c3: prgb(0xf2e8d4) }), 2),
  pat('vichy-rosa', 'Vichy Rosa', 0xf1d9da, (S) => P.gingham(S, { bg: prgb(0xfbf5f2), fg: prgb(0xe0a1ab), n: 6 })),
  pat('vichy-salbei', 'Vichy Salbei', 0xdfe5d6, (S) => P.gingham(S, { bg: prgb(0xf6f6ee), fg: prgb(0x9fb393), n: 6 })),
  pat('toile-blau', 'Toile de Jouy Blau', 0xe6eaf0, (S) => P.toile(S, { bg: prgb(0xf2f3f4), fg: prgb(0x3e5f93) }), 2),
  pat('toile-rosa', 'Toile de Jouy Rosé', 0xf3e2df, (S) => P.toile(S, { bg: prgb(0xf7ece8), fg: prgb(0xbf6878) }), 2),
  pat('punkte-creme', 'Tupfen Creme-Schwarz', 0xece2d0, (S) => P.dots(S, { bg: prgb(0xf0e8d8), fg: prgb(0x2a2a2a), n: 10, r: 0.08 })),
  pat('damast-gruen', 'Damast Grün-Gold', 0x2a4535, (S) => P.damask(S, { bg: prgb(0x253e31), fg: prgb(0x9c8a4c) }), 2),
  pat('botanik-salbei', 'Blätter Salbei', 0xe9ebe0, (S) => P.botanical(S, { bg: prgb(0xeef0e6), leaf: prgb(0x8ea684), accent: prgb(0xc4a96a), n: 22 }), 2),
];
export const METAL = [
  { id: 'messing', name: 'Messing gebürstet', hex: 0xcaa86e, metal: true, rough: 0.36 },
  { id: 'gold', name: 'Gold glänzend', hex: 0xffc94a, metal: true, rough: 0.12 },
  { id: 'schwarz', name: 'Schwarz matt', hex: 0x222224, metal: true, rough: 0.55 },
  { id: 'silber', name: 'Silber', hex: 0xd8d8dc, metal: true, rough: 0.18 },
  { id: 'weiss', name: 'Weiß', hex: 0xf2f0ea, paint: true },
  { id: 'rosegold', name: 'Roségold', hex: 0xf4bfb0, metal: true, rough: 0.2 },
  { id: 'chrom', name: 'Chrom', hex: 0xf2f4f7, metal: true, rough: 0.04 },
  { id: 'kupfer', name: 'Kupfer', hex: 0xd27548, metal: true, rough: 0.26 },
  { id: 'bronze', name: 'Bronze antik', hex: 0x6f5235, metal: true, rough: 0.45 },
  { id: 'nickel', name: 'Nickel satiniert', hex: 0xbdb8ab, metal: true, rough: 0.34 },
  { id: 'creme-lack', name: 'Creme lackiert', hex: 0xece1cb, paint: true },
  { id: 'salbei-lack', name: 'Salbei lackiert', hex: 0xa5b79c, paint: true },
  { id: 'rosa-lack', name: 'Rosé lackiert', hex: 0xe6bcbd, paint: true },
  { id: 'gruen-lack', name: 'Tannengrün lackiert', hex: 0x2b4637, paint: true },
  { id: 'blau-lack', name: 'Nachtblau lackiert', hex: 0x26314b, paint: true },
];
export const COLORS = [   // Keramik, Glas, Farben für Deko
  { id: 'weiss', name: 'Weiß', hex: 0xf4f2ee }, { id: 'creme', name: 'Creme', hex: 0xeadfc8 },
  { id: 'altrosa', name: 'Altrosa', hex: 0xd7a3a4 }, { id: 'rosa', name: 'Rosa', hex: 0xf2c4cc },
  { id: 'flieder', name: 'Flieder', hex: 0xc3b1d6 }, { id: 'salbei', name: 'Salbeigrün', hex: 0xa6b89e },
  { id: 'dunkelgruen', name: 'Dunkelgrün', hex: 0x2d4a3b }, { id: 'terrakotta', name: 'Terrakotta', hex: 0xb8643f },
  { id: 'schwarz', name: 'Schwarz', hex: 0x1f1f21 }, { id: 'gold', name: 'Gold', hex: 0xf2c04a, metal: true },
  // Glasuren & Steingut
  { id: 'seladon', name: 'Seladon', hex: 0xb4cbb5 }, { id: 'kobalt', name: 'Kobaltblau', hex: 0x2b4a8c },
  { id: 'senf', name: 'Senf', hex: 0xcf9f3a }, { id: 'petrol', name: 'Petrol', hex: 0x2f5f66 },
  { id: 'bordeaux', name: 'Bordeaux', hex: 0x6a2030 }, { id: 'himmelblau', name: 'Himmelblau', hex: 0xb9d2e6 },
  { id: 'mint', name: 'Mint', hex: 0xc8e3d4 }, { id: 'honig', name: 'Honig', hex: 0xc5852e },
  { id: 'sand', name: 'Steingut Sand (matt)', hex: 0xd6c2a3, matte: true }, { id: 'steingrau', name: 'Steingrau (matt)', hex: 0x8e8a84, matte: true },
  { id: 'sprenkel', name: 'Gesprenkelt Creme', hex: 0xe9e0cf, speckle: true }, { id: 'perlmutt', name: 'Perlmutt', hex: 0xf3ede6, pearl: true },
  { id: 'kupfer', name: 'Kupfer', hex: 0xd27548, metal: true }, { id: 'silber', name: 'Silber', hex: 0xdcdce0, metal: true },
  { id: 'matt-schwarz', name: 'Schwarz matt', hex: 0x262427, matte: true }, { id: 'matt-weiss', name: 'Weiß matt', hex: 0xefede7, matte: true },
  { id: 'pfirsich', name: 'Pfirsich', hex: 0xf2c3a6 }, { id: 'lavendel', name: 'Lavendel', hex: 0xb7a6d6 },
];
// farbiges Glas (Vasen, Flaschen, Leuchten)
export const GLASS = [
  { id: 'glas-klar', name: 'Klarglas', hex: 0xe6f0f0, glass: true, op: 0.3 }, { id: 'glas-rauch', name: 'Rauchglas', hex: 0x6a625c, glass: true, op: 0.55 },
  { id: 'glas-bernstein', name: 'Bernsteinglas', hex: 0xd18a2e, glass: true, op: 0.55 }, { id: 'glas-rose', name: 'Roséglas', hex: 0xf1a9b8, glass: true, op: 0.45 },
  { id: 'glas-gruen', name: 'Flaschengrünes Glas', hex: 0x3f7a52, glass: true, op: 0.55 }, { id: 'glas-blau', name: 'Blauglas', hex: 0x4a72b8, glass: true, op: 0.5 },
  { id: 'glas-flieder', name: 'Fliederglas', hex: 0xb7a0d8, glass: true, op: 0.45 }, { id: 'glas-milch', name: 'Milchglas', hex: 0xf3f1ec, glass: true, op: 0.85 },
];
export const FLOWERS = [
  { id: 'rosa', name: 'Rosa', hex: 0xf09aae }, { id: 'weiss', name: 'Weiß', hex: 0xfaf7f0 },
  { id: 'rot', name: 'Rot', hex: 0xc4243a }, { id: 'gelb', name: 'Gelb', hex: 0xf2cf4a },
  { id: 'flieder', name: 'Flieder', hex: 0xb79ad8 },
  { id: 'pfirsich', name: 'Pfirsich', hex: 0xf6b28e }, { id: 'koralle', name: 'Koralle', hex: 0xf07a6a },
  { id: 'bordeaux', name: 'Bordeaux', hex: 0x6e1428 }, { id: 'blau', name: 'Blau', hex: 0x6f8fd8 },
  { id: 'creme', name: 'Creme', hex: 0xf4ead2 }, { id: 'magenta', name: 'Magenta', hex: 0xc23a7a },
  { id: 'orange', name: 'Orange', hex: 0xf08a2c }, { id: 'schwarz', name: 'Schwarzrot', hex: 0x3a0f1c },
  { id: 'lachs', name: 'Lachs', hex: 0xf4a08e },
];

// ---------------------------------------------------------------- Materialien (gecacht)
let envMap = null;
export function setEnvironment(tex) { envMap = tex; for (const m of matCache.values()) if (m.envMap === null && m.userData.wantsEnv) { m.envMap = tex; m.needsUpdate = true; } }
export const getEnvironment = () => envMap;

const matCache = new Map();
function cached(key, make) {
  if (!matCache.has(key)) {
    const m = make();
    m.userData.wantsEnv = true;
    m.envMap = envMap;
    matCache.set(key, m);
  }
  return matCache.get(key);
}
const texCache = new Map();
function tex(key, make, repeat = 1) {
  if (!texCache.has(key)) {
    const t = new THREE.CanvasTexture(make());
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.repeat.set(repeat, repeat);
    texCache.set(key, t);
  }
  return texCache.get(key);
}

// Stoffe mit Textur: UVs werden beim Erzeugen des Objekts in Metern neu berechnet (objects.js), Muster also maßstabsgerecht
const meterUV = (m) => { m.userData.meterUV = true; return m; };
export const mat = {
  wood: (v) => cached('wood-' + v.id + v.hex, () => (v.paint
    ? new THREE.MeshStandardMaterial({ color: v.hex, roughness: 0.42, envMapIntensity: 0.6 })
    : new THREE.MeshStandardMaterial({ map: tex('veneer-' + v.id + v.tone, () => P.veneer(256, { tone: v.tone })), roughness: 0.5, envMapIntensity: 0.5 }))),
  fabric: (v) => cached('fab-' + v.id + v.hex, () => {
    if (v.velvet) {
      const c = new THREE.Color(v.hex);
      return new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.85, sheen: 1, sheenRoughness: 0.35, sheenColor: c.clone().lerp(new THREE.Color(0xffffff), 0.35), envMapIntensity: 0.3 });
    }
    if (v.leather) return new THREE.MeshPhysicalMaterial({ color: v.hex, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.4, envMapIntensity: 0.5 });
    if (v.pattern) return meterUV(new THREE.MeshStandardMaterial({ map: tex('pat-' + v.id, () => v.pattern(256), v.rep || 3), roughness: 0.92, envMapIntensity: 0.2 }));
    const c = P.rgb(v.hex);
    const make = v.boucle ? () => P.boucle(128, { color: c }) : v.cord ? () => P.cord(128, { color: c }) : v.tweed ? () => P.tweed(128, { color: c }) : () => P.fabric(128, { color: c });
    return meterUV(new THREE.MeshStandardMaterial({ map: tex('weave-' + v.id + v.hex, make, v.cord ? 6 : 4), roughness: 0.95, envMapIntensity: 0.2 }));
  }),
  metal: (v) => cached('met-' + v.id + v.hex, () => (v.paint
    ? new THREE.MeshStandardMaterial({ color: v.hex, roughness: 0.4, envMapIntensity: 0.6 })
    : new THREE.MeshStandardMaterial({ color: v.hex, metalness: 1, roughness: v.rough ?? 0.3, envMapIntensity: v.rough > 0.4 ? 0.8 : 1.2 }))),
  ceramic: (v) => cached('cer-' + v.id + v.hex, () => {
    if (v.metal) return new THREE.MeshStandardMaterial({ color: v.hex, metalness: 1, roughness: v.rough ?? 0.2, envMapIntensity: 1.2 });
    if (v.glass) return new THREE.MeshPhysicalMaterial({ color: v.hex, roughness: 0.06, transparent: true, opacity: v.op ?? 0.4, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
    if (v.matte) return new THREE.MeshStandardMaterial({ color: v.hex, roughness: 0.82, envMapIntensity: 0.4 });
    if (v.speckle) return new THREE.MeshPhysicalMaterial({ map: tex('speckle-' + v.id + v.hex, () => P.speckle(128, { color: P.rgb(v.hex) }), 2), roughness: 0.5, clearcoat: 0.3, envMapIntensity: 0.5 });
    if (v.pearl) return new THREE.MeshPhysicalMaterial({ color: v.hex, roughness: 0.2, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 600], envMapIntensity: 0.9 });
    return new THREE.MeshPhysicalMaterial({ color: v.hex, roughness: 0.25, clearcoat: 0.6, envMapIntensity: 0.6 });
  }),
  matte: (hex) => cached('mat-' + hex, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85 })),
  shiny: (hex) => cached('shi-' + hex, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.3, envMapIntensity: 0.6 })),
  glass: (hex = 0xdfeef0, op = 0.3) => cached('gla-' + hex + op, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.05, metalness: 0.1, transparent: true, opacity: op, envMapIntensity: 1.2, depthWrite: false })),
  mirror: () => cached('mirror', () => new THREE.MeshStandardMaterial({ color: 0xdfe7ea, metalness: 0.85, roughness: 0.12, envMapIntensity: 2.4 })),
  glow: (hex = 0xfff1d6) => cached('glow-' + hex, () => new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.9, roughness: 0.8, side: THREE.DoubleSide })),
  marble: (key, base, vein) => cached('marb-' + key, () => new THREE.MeshPhysicalMaterial({ map: tex('marble-' + key, () => P.marble(256, { base, vein })), roughness: 0.15, clearcoat: 0.5, envMapIntensity: 0.7 })),
  canvasTex: (key, make, o = {}) => cached('ct-' + key, () => new THREE.MeshStandardMaterial({ map: tex(key, make), roughness: 0.9, ...o })),
};

// ---------------------------------------------------------------- Geometrie-Helfer
const geoCache = new Map();
const G = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };
// Quader-UVs in Metern (Box-Projektion nach Hauptnormale): Muster, Maserung & Gewebe bleiben auf allen Seiten gleich groß statt pro Fläche gestreckt
function worldUV(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ax >= ay && ax >= az) uv.setXY(i, p.getZ(i) * Math.sign(n.getX(i)) + 0.5, p.getY(i) + 0.5);
    else if (ay >= az) uv.setXY(i, p.getX(i) + 0.5, p.getZ(i) * -Math.sign(n.getY(i)) + 0.5);
    else uv.setXY(i, p.getX(i) * Math.sign(n.getZ(i)) + 0.5, p.getY(i) + 0.5);
  }
  return geo;
}
const rboxG = (w, h, d, r) => G(`rb${w}|${h}|${d}|${r}`, () => worldUV(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2) * 0.999)));
const boxG = (w, h, d) => G(`b${w}|${h}|${d}`, () => worldUV(new THREE.BoxGeometry(w, h, d)));
const cylG = (rt, rb, h, s = 20) => G(`c${rt}|${rb}|${h}|${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
const sphG = (r, s = 16) => G(`s${r}|${s}`, () => new THREE.SphereGeometry(r, s, Math.max(8, s * 0.6)));
const latheG = (key, pts, s = 28) => G('l' + key, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), s));
// „Superellipsen-Drehkörper“: Profil [einzug, y] um eine (abgerundet-)rechteckige/ovale Grundform A×B (Halbachsen) geführt.
// n = 2 Ellipse, größer = eckiger. Profil von außen unten nach oben und innen wieder herunter → Wannen, Becken, Körbe, Kübel.
// warp(x, y, z) → y' optional (z.B. Pantoffelwanne: ein Ende höher).
function superLatheGeo(A, B, n, profile, seg = 64, warp = null) {
  const pos = [], uv = [], idx = [], e = 2 / n, cols = seg + 1;
  for (let i = 0; i < profile.length; i++) {
    const [ins, y] = profile[i];
    for (let j = 0; j <= seg; j++) {
      const t = (j / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const x = Math.max(0.001, A - ins) * Math.sign(c) * Math.abs(c) ** e, z = Math.max(0.001, B - ins) * Math.sign(s) * Math.abs(s) ** e;
      pos.push(x, warp ? warp(x, y, z) : y, z); uv.push(j / seg, i / (profile.length - 1));
    }
  }
  for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * cols + j, b = (i + 1) * cols + j, c = a + 1, d = b + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const superLatheG = (key, A, B, n, profile, seg, warp) => G('sl' + key, () => superLatheGeo(A, B, n, profile, seg, warp));
// flache Superellipsen-Scheibe (Boden, Wasser, Deckel) in der xz-Ebene, Normale nach oben
const superDiscG = (A, B, n, seg = 48) => G(`sd${A}|${B}|${n}|${seg}`, () => {
  const s = new THREE.Shape(), e = 2 / n;
  for (let j = 0; j < seg; j++) {
    const t = (j / seg) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
    const x = A * Math.sign(c) * Math.abs(c) ** e, y = B * Math.sign(sn) * Math.abs(sn) ** e;
    if (j) s.lineTo(x, y); else s.moveTo(x, y);
  }
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
});

function mesh(geo, m, x = 0, y = 0, z = 0, parent = null) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true; o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
const rbox = (p, w, h, d, r, m, x, y, z) => mesh(rboxG(w, h, d, r), m, x, y, z, p);
const box = (p, w, h, d, m, x, y, z) => mesh(boxG(w, h, d), m, x, y, z, p);
const cyl = (p, rt, rb, h, m, x, y, z, s) => mesh(cylG(rt, rb, h, s), m, x, y, z, p);
const sph = (p, r, m, x, y, z, s) => mesh(sphG(r, s), m, x, y, z, p);

// gedrechseltes Bein (Höhe h, Radius r)
function turnedLeg(p, h, r, m, x, z) {
  const pts = [[0, 0], [r * 0.55, 0], [r * 0.6, h * 0.06], [r * 0.45, h * 0.12], [r * 0.5, h * 0.4], [r * 0.9, h * 0.55],
    [r * 0.55, h * 0.68], [r * 0.75, h * 0.8], [r, h * 0.88], [r, h], [0, h]];
  return mesh(latheG(`tl${h}|${r}`, pts, 14), m, x, 0, z, p);
}
function taperLeg(p, h, r0, r1, m, x, z, splay = 0) {
  const o = mesh(cylG(r1, r0, h, 10), m, x, h / 2, z, p);
  if (splay) { o.rotation.z = -Math.sign(x) * splay; o.rotation.x = Math.sign(z) * splay; }
  return o;
}
function legs4(p, w, d, inset, fn) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) fn(sx * (w / 2 - inset), sz * (d / 2 - inset));
}
function knob(p, m, x, y, z, r = 0.018) { sph(p, r, m, x, y, z, 10); }
function handle(p, m, x, y, z, w = 0.12) {
  cyl(p, 0.007, 0.007, w, m, x, y, z, 8).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) cyl(p, 0.006, 0.006, 0.03, m, x + s * w / 2, y, z - 0.015, 6).rotation.x = Math.PI / 2;
}

function finish(g, info) {
  g.userData = { ...g.userData, ...info };
  return g;
}

const DARK_WOOD = WOOD[1], BRASS = METAL[0], GOLD = METAL[1], BLACKM = METAL[2];
const WHITE = 0xf6f4ef;

// ================================================================ MÖBEL
const B = {};

B.chesterfield = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), wd = mat.wood(DARK_WOOD), btn = mat.fabric(v);
  const W = 2.1, D = 0.92, L = 0.12;
  legs4(g, W - 0.1, D - 0.1, 0.05, (x, z) => turnedLeg(g, L, 0.035, wd, x, z));
  rbox(g, W - 0.34, 0.36, D - 0.12, 0.05, f, 0, L + 0.18, 0.02);
  rbox(g, W - 0.4, 0.13, D - 0.3, 0.05, f, 0, L + 0.42, 0.1);
  rbox(g, W, 0.42, 0.24, 0.07, f, 0, L + 0.5, -D / 2 + 0.12);
  for (const s of [-1, 1]) {
    rbox(g, 0.22, 0.5, D, 0.06, f, s * (W / 2 - 0.11), L + 0.25, 0);
    cyl(g, 0.13, 0.13, D, f, s * (W / 2 - 0.11), L + 0.55, 0, 20).rotation.x = Math.PI / 2;
  }
  cyl(g, 0.12, 0.12, W - 0.1, f, 0, L + 0.72, -D / 2 + 0.12, 20).rotation.z = Math.PI / 2;
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) {
    sph(g, 0.014, btn, -0.8 + i * 0.2 + (r % 2) * 0.1, L + 0.45 + r * 0.14, -D / 2 + 0.245, 8);
  }
  return finish(g, { w: W, d: D, h: 0.86, top: L + 0.49 });
};

B.sofaLounge = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), wd = mat.wood(WOOD[0]);
  const W = 2.2, D = 0.95, L = 0.16;
  legs4(g, W, D, 0.12, (x, z) => taperLeg(g, L, 0.025, 0.016, wd, x, z, 0.12));
  rbox(g, W, 0.2, D, 0.06, f, 0, L + 0.1, 0);
  for (const s of [-1, 1]) rbox(g, W / 2 - 0.2, 0.18, D - 0.25, 0.08, f, s * (W / 4 - 0.05), L + 0.29, 0.1);
  for (const s of [-1, 1]) rbox(g, W / 2 - 0.2, 0.42, 0.2, 0.09, f, s * (W / 4 - 0.05), L + 0.42, -D / 2 + 0.15);
  for (const s of [-1, 1]) rbox(g, 0.2, 0.42, D, 0.09, f, s * (W / 2 - 0.1), L + 0.3, 0);
  return finish(g, { w: W, d: D, h: 0.8, top: L + 0.38 });
};

B.wingback = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), wd = mat.wood(DARK_WOOD);
  const W = 0.86, D = 0.86, L = 0.16;
  legs4(g, W, D, 0.08, (x, z) => turnedLeg(g, L, 0.03, wd, x, z));
  rbox(g, W - 0.12, 0.2, D - 0.1, 0.05, f, 0, L + 0.1, 0.02);
  rbox(g, W - 0.2, 0.12, D - 0.25, 0.05, f, 0, L + 0.26, 0.08);
  rbox(g, W, 0.85, 0.16, 0.07, f, 0, L + 0.6, -D / 2 + 0.1);
  for (const s of [-1, 1]) {
    rbox(g, 0.12, 0.3, D - 0.1, 0.05, f, s * (W / 2 - 0.06), L + 0.32, 0.04);
    rbox(g, 0.12, 0.45, 0.32, 0.06, f, s * (W / 2 - 0.06), L + 0.7, -D / 2 + 0.2);   // Ohren
  }
  return finish(g, { w: W, d: D, h: 1.1, top: L + 0.32 });
};

// Rückenschale eines Schalensessels: Drehkörper über phiLen (um die Rückseite −z), oben zu den Armen hin abfallend,
// Enden mit dem Profil verschlossen. prof = [[r, y], …] von außen unten nach innen; über yCut wird um bis zu slope abgesenkt.
function shellBackG(key, prof, phiLen, yCut, slope, seg = 40) {
  return G('shell' + key, () => {
    const pts = prof.map(([r, y]) => new THREE.Vector2(r, y));
    const phi0 = Math.PI - phiLen / 2;
    const fac = (phi) => 1 - slope * Math.min(1, Math.abs(Math.atan2(Math.sin(phi - Math.PI), Math.cos(phi - Math.PI))) / (phiLen / 2)) ** 1.6;
    const warpY = (y, f) => (y > yCut ? yCut + (y - yCut) * f : y);
    const lathe = new THREE.LatheGeometry(pts, seg, phi0, phiLen);
    const p = lathe.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, warpY(p.getY(i), fac(Math.atan2(p.getX(i), p.getZ(i)))));
    lathe.computeVertexNormals();
    const caps = [phi0, phi0 + phiLen].map((phi, k) => {
      const s = new THREE.Shape(prof.map(([r, y]) => new THREE.Vector2(r, warpY(y, fac(phi)))));
      const cg = new THREE.ShapeGeometry(s);
      if (k) { const ix = cg.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } cg.scale(1, 1, -1); }
      return cg.rotateY(phi - Math.PI / 2);
    });
    return mergeGeometries([lathe, ...caps]);
  });
}

B.cocktail = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), m = mat.metal(GOLD);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    taperLeg(g, 0.21, 0.013, 0.01, m, Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.1);
    cyl(g, 0.016, 0.016, 0.02, m, Math.cos(a) * 0.255, 0.2, Math.sin(a) * 0.255, 10);
  }
  mesh(latheG('cockbase', [[0, 0], [0.3, 0], [0.33, 0.03], [0.34, 0.16], [0, 0.16]], 32), f, 0, 0.2, 0, g);
  // dicke Sitzpolsterung, bündig unter den Armen
  mesh(latheG('cockseat', [[0, 0], [0.31, 0], [0.325, 0.03], [0.322, 0.085], [0.29, 0.115], [0.15, 0.125], [0, 0.125]], 32), f, 0, 0.355, 0.015, g);
  // Rückenschale (vorne offen), Arme fallen nach vorne ab
  mesh(shellBackG('cocktail', [[0.335, 0], [0.37, 0.1], [0.385, 0.3], [0.372, 0.46], [0.345, 0.5], [0.315, 0.48], [0.298, 0.36], [0.292, 0.17]], Math.PI * 1.32, 0.24, 0.5), f, 0, 0.2, 0, g);
  return finish(g, { w: 0.78, d: 0.78, h: 0.71, top: 0.48 });
};

B.pouf = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v);
  // gewölbte, leicht eingezogene Sitzfläche mit Knopf in der Mitte und Keder am Rand
  mesh(latheG('pouf2', [[0, 0], [0.24, 0], [0.27, 0.04], [0.285, 0.2], [0.28, 0.36], [0.262, 0.405], [0.22, 0.428], [0.08, 0.44], [0.03, 0.432], [0, 0.428]], 32), f, 0, 0, 0, g);
  tor(g, 0.266, 0.009, f, 0, 0.398, 0, 6, 40).rotation.x = Math.PI / 2;
  tor(g, 0.272, 0.009, f, 0, 0.04, 0, 6, 40).rotation.x = Math.PI / 2;
  sph(g, 0.018, f, 0, 0.432, 0, 10).scale.set(1, 0.6, 1);
  return finish(g, { w: 0.58, d: 0.58, h: 0.45, top: 0.44 });
};

B.coffeeRound = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  mesh(cylG(0.45, 0.45, 0.04, 40), w, 0, 0.44, 0, g);
  mesh(cylG(0.43, 0.43, 0.06, 40), w, 0, 0.4, 0, g);
  for (let k = 0; k < 3; k++) { const a = k * 2.094; taperLeg(g, 0.38, 0.028, 0.018, w, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.1); }
  return finish(g, { w: 0.9, d: 0.9, h: 0.46, top: 0.46 });
};

const MARBLES = [
  { id: 'carrara', name: 'Marmor weiß / Messing', base: [238, 236, 232], vein: [150, 150, 156] },
  { id: 'nero', name: 'Marmor schwarz / Messing', base: [34, 34, 36], vein: [200, 200, 200] },
  { id: 'rosa', name: 'Marmor rosa / Messing', base: [232, 196, 190], vein: [176, 128, 124] },
  { id: 'gruen', name: 'Marmor grün / Messing', base: [46, 84, 66], vein: [196, 210, 196] },
  { id: 'calacatta', name: 'Calacatta (Goldader)', base: [244, 240, 234], vein: [186, 156, 108] },
  { id: 'travertin', name: 'Travertin', base: [222, 204, 176], vein: [184, 160, 128] },
  { id: 'emperador', name: 'Emperador braun', base: [112, 82, 62], vein: [206, 176, 146] },
  { id: 'azul', name: 'Azul blau', base: [72, 92, 130], vein: [200, 210, 226] },
  { id: 'rosso', name: 'Rosso Levanto', base: [112, 42, 48], vein: [222, 196, 192] },
];
B.coffeeMarble = (v) => {
  const g = new THREE.Group(), m = mat.metal(BRASS), s = mat.marble(v.id, v.base, v.vein);
  mesh(cylG(0.42, 0.42, 0.025, 40), s, 0, 0.42, 0, g);
  mesh(new THREE.TorusGeometry(0.42, 0.008, 6, 48), m, 0, 0.42, 0, g).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.36, 0.008, 6, 48), m, 0, 0.03, 0, g).rotation.x = Math.PI / 2;
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; cyl(g, 0.008, 0.008, 0.4, m, Math.cos(a) * 0.37, 0.21, Math.sin(a) * 0.37, 8); }
  return finish(g, { w: 0.84, d: 0.84, h: 0.43, top: 0.435 });
};

B.sideTable = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  mesh(cylG(0.24, 0.24, 0.03, 32), w, 0, 0.56, 0, g);
  mesh(latheG('sidepedestal', [[0.16, 0], [0.18, 0.02], [0.05, 0.06], [0.035, 0.3], [0.05, 0.42], [0.03, 0.5], [0.06, 0.55], [0, 0.55]], 18), w, 0, 0, 0, g);
  return finish(g, { w: 0.48, d: 0.48, h: 0.58, top: 0.575 });
};

B.diningTable = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  rbox(g, 1.6, 0.045, 0.9, 0.01, w, 0, 0.75, 0);
  box(g, 1.44, 0.1, 0.76, w, 0, 0.68, 0);
  legs4(g, 1.5, 0.8, 0.06, (x, z) => turnedLeg(g, 0.73, 0.04, w, x, z));
  return finish(g, { w: 1.6, d: 0.9, h: 0.77, top: 0.775, tuckable: true });
};

B.chairVintage = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  rbox(g, 0.44, 0.04, 0.42, 0.01, w, 0, 0.46, 0);
  legs4(g, 0.4, 0.38, 0.03, (x, z) => turnedLeg(g, 0.44, 0.022, w, x, z));
  for (const s of [-1, 1]) cyl(g, 0.016, 0.018, 0.5, w, s * 0.18, 0.72, -0.18, 10);
  rbox(g, 0.42, 0.08, 0.03, 0.01, w, 0, 0.95, -0.18);
  for (let i = -2; i <= 2; i++) cyl(g, 0.008, 0.008, 0.36, w, i * 0.06, 0.72, -0.18, 8);
  return finish(g, { w: 0.44, d: 0.44, h: 0.99, top: 0.48, chair: true });
};

B.chairVelvet = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), m = mat.metal(GOLD);
  legs4(g, 0.44, 0.44, 0.04, (x, z) => taperLeg(g, 0.44, 0.012, 0.01, m, x, z, 0.06));
  rbox(g, 0.48, 0.1, 0.46, 0.04, f, 0, 0.48, 0.01);
  const back = rbox(g, 0.46, 0.46, 0.08, 0.04, f, 0, 0.76, -0.2);
  back.rotation.x = -0.12;
  return finish(g, { w: 0.48, d: 0.48, h: 0.98, top: 0.53, chair: true });
};

function bedding(g, W, L, mattressY) {
  const sheet = mat.fabric({ id: 'bettweiss', hex: 0xf7f5f0, weave: true });
  const duvet = mat.fabric({ id: 'bettcreme', hex: 0xefe7da, weave: true });
  rbox(g, W - 0.06, 0.22, L - 0.08, 0.06, sheet, 0, mattressY + 0.11, 0.02);
  rbox(g, W - 0.02, 0.08, L * 0.62, 0.04, duvet, 0, mattressY + 0.25, L * 0.17);
  for (const s of [-1, 1]) rbox(g, W / 2 - 0.12, 0.13, 0.42, 0.06, sheet, s * (W / 4 - 0.02), mattressY + 0.29, -L / 2 + 0.3);
}

B.bedUpholstered = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), wd = mat.wood(DARK_WOOD);
  const W = 1.66, L = 2.1;
  legs4(g, W, L, 0.06, (x, z) => taperLeg(g, 0.1, 0.03, 0.025, wd, x, z));
  rbox(g, W, 0.3, L, 0.05, f, 0, 0.25, 0);
  const hb = rbox(g, W + 0.06, 1.1, 0.12, 0.06, f, 0, 0.62, -L / 2 + 0.03);
  hb.scale.set(1, 1, 1);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) sph(g, 0.014, f, -0.66 + i * 0.22 + (r % 2) * 0.11, 0.78 + r * 0.16, -L / 2 + 0.095, 8);
  bedding(g, W, L, 0.4);
  return finish(g, { w: W + 0.06, d: L, h: 1.17, top: 0.75 });
};

B.bedMetal = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  const W = 1.5, L = 2.05;
  for (const [z, hh] of [[-L / 2, 1.2], [L / 2, 0.85]]) {
    for (const s of [-1, 1]) { cyl(g, 0.025, 0.025, hh, m, s * W / 2, hh / 2, z, 12); sph(g, 0.04, m, s * W / 2, hh + 0.02, z, 12); }
    cyl(g, 0.014, 0.014, W, m, 0, hh - 0.08, z, 8).rotation.z = Math.PI / 2;
    cyl(g, 0.014, 0.014, W, m, 0, 0.42, z, 8).rotation.z = Math.PI / 2;
    for (let i = 1; i < 8; i++) cyl(g, 0.008, 0.008, hh - 0.5, m, -W / 2 + i * W / 8, (hh - 0.08 + 0.42) / 2, z, 6);
    const arc = mesh(new THREE.TorusGeometry(0.22, 0.01, 6, 24, Math.PI), m, 0, hh - 0.08, z, g);
    arc.scale.set(1.4, 0.6, 1);
  }
  for (const s of [-1, 1]) cyl(g, 0.016, 0.016, L, m, s * W / 2, 0.38, 0, 8).rotation.x = Math.PI / 2;
  box(g, W - 0.02, 0.06, L - 0.02, mat.matte(0x7b6a58), 0, 0.38, 0);
  bedding(g, W, L, 0.4);
  return finish(g, { w: W + 0.1, d: L + 0.05, h: 1.24, top: 0.75 });
};

function drawerFront(g, w, h, x, y, z, m, hm, style = 'handle') {
  rbox(g, w, h, 0.02, 0.005, m, x, y, z);
  if (style === 'knob') knob(g, hm, x, y, z + 0.02);
  else handle(g, hm, x, y, z + 0.035, Math.min(0.14, w * 0.3));
}

B.nightstand = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS);
  legs4(g, 0.44, 0.38, 0.03, (x, z) => taperLeg(g, 0.14, 0.018, 0.012, w, x, z, 0.08));
  rbox(g, 0.46, 0.4, 0.4, 0.01, w, 0, 0.34, 0);
  drawerFront(g, 0.4, 0.15, 0, 0.43, 0.205, w, hm, 'knob');
  drawerFront(g, 0.4, 0.15, 0, 0.25, 0.205, w, hm, 'knob');
  return finish(g, { w: 0.46, d: 0.42, h: 0.54, top: 0.54 });
};

B.dresser = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS);
  legs4(g, 1.0, 0.5, 0.04, (x, z) => { const l = turnedLeg(g, 0.14, 0.028, w, x, z); });
  rbox(g, 1.04, 0.05, 0.54, 0.015, w, 0, 0.88, 0);
  rbox(g, 1.0, 0.72, 0.5, 0.01, w, 0, 0.5, 0);
  for (let i = 0; i < 3; i++) drawerFront(g, 0.92, 0.2, 0, 0.27 + i * 0.23, 0.255, w, hm);
  return finish(g, { w: 1.04, d: 0.54, h: 0.905, top: 0.905 });
};

B.wardrobe = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS);
  rbox(g, 1.2, 1.9, 0.6, 0.01, w, 0, 1.03, 0);
  rbox(g, 1.28, 0.08, 0.66, 0.02, w, 0, 2.02, 0);
  box(g, 1.2, 0.08, 0.58, w, 0, 0.04, 0);
  for (const s of [-1, 1]) {
    const x = s * 0.3;
    rbox(g, 0.56, 1.8, 0.02, 0.005, w, x, 1.03, 0.305);
    rbox(g, 0.42, 0.7, 0.025, 0.005, w, x, 1.45, 0.31);
    rbox(g, 0.42, 0.7, 0.025, 0.005, w, x, 0.62, 0.31);
    knob(g, hm, x - s * 0.24, 1.05, 0.33, 0.016);
  }
  return finish(g, { w: 1.28, d: 0.66, h: 2.06, top: 2.06 });
};

const BOOK_COLORS = [0x5b2a2a, 0x2f4a3a, 0x24324f, 0x6e5232, 0xd8ccb2, 0x7a3a2a, 0x3d3d3d, 0x8a6a3a, 0x9c8f78];
B.bookshelf = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  const W = 0.92, D = 0.36, H = 2.0;
  for (const s of [-1, 1]) box(g, 0.03, H, D, w, s * (W / 2 - 0.015), H / 2, 0);
  box(g, W, 0.02, D, w, 0, H - 0.01, 0);
  box(g, W, H, 0.012, w, 0, H / 2, -D / 2 + 0.006);
  const r = mulberry(7);
  for (let i = 0; i < 5; i++) {
    const y = 0.08 + i * 0.39;
    box(g, W - 0.06, 0.025, D - 0.02, w, 0, y, 0);
    let x = -W / 2 + 0.05;
    while (x < W / 2 - 0.08) {
      const bw = 0.025 + r() * 0.03, bh = 0.2 + r() * 0.1;
      if (r() < 0.08) { x += 0.06; continue; }
      const b = box(g, bw, bh, 0.22 + r() * 0.06, mat.matte(BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)]), x + bw / 2, y + 0.0125 + bh / 2, 0.02);
      if (r() < 0.1) { b.rotation.z = 0.15; b.position.x += 0.01; }
      x += bw + 0.003;
    }
  }
  return finish(g, { w: W, d: D, h: H, top: H });
};

B.desk = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS);
  rbox(g, 1.2, 0.04, 0.6, 0.01, w, 0, 0.75, 0);
  for (const s of [-1, 1]) {
    rbox(g, 0.4, 0.58, 0.56, 0.01, w, s * 0.38, 0.44, 0);
    for (let i = 0; i < 3; i++) drawerFront(g, 0.36, 0.16, s * 0.38, 0.25 + i * 0.18, 0.285, w, hm, 'knob');
    legs4(g, 0.4, 0.56, 0.03, (x, z) => turnedLeg(g, 0.15, 0.022, w, x + s * 0.38, z));
  }
  return finish(g, { w: 1.2, d: 0.6, h: 0.77, top: 0.77, tuckable: true });
};

B.vanity = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(GOLD);
  rbox(g, 1.0, 0.04, 0.45, 0.01, w, 0, 0.75, 0);
  box(g, 0.94, 0.12, 0.4, w, 0, 0.67, 0);
  drawerFront(g, 0.5, 0.09, 0, 0.67, 0.205, w, hm);
  legs4(g, 0.94, 0.4, 0.03, (x, z) => turnedLeg(g, 0.61, 0.024, w, x, z));
  const frame = mesh(new THREE.TorusGeometry(0.32, 0.025, 10, 40), w, 0, 1.2, -0.17, g);
  frame.scale.set(0.8, 1, 1);
  const glassM = mesh(new THREE.CircleGeometry(0.31, 40), mat.mirror(), 0, 1.2, -0.168, g);
  glassM.scale.set(0.8, 1, 1); glassM.name = 'mirrorSurface';
  for (const s of [-1, 1]) cyl(g, 0.012, 0.012, 0.18, w, s * 0.2, 0.86, -0.17, 8);
  return finish(g, { w: 1.0, d: 0.45, h: 1.55, top: 0.77, tuckable: true });
};

B.vitrine = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS), gl = mat.glass();
  rbox(g, 0.92, 1.7, 0.42, 0.01, w, 0, 0.95, 0);
  rbox(g, 0.98, 0.06, 0.46, 0.02, w, 0, 1.83, 0);
  legs4(g, 0.9, 0.4, 0.04, (x, z) => turnedLeg(g, 0.1, 0.025, w, x, z));
  box(g, 0.86, 1.6, 0.4, mat.matte(0xf3efe6), 0, 0.95, -0.01);
  for (const s of [-1, 1]) {
    box(g, 0.42, 1.56, 0.012, gl, s * 0.215, 0.95, 0.215);
    knob(g, hm, s * 0.03, 1.0, 0.23);
  }
  for (let i = 0; i < 3; i++) box(g, 0.84, 0.015, 0.36, w, 0, 0.55 + i * 0.4, 0);
  const cups = mat.ceramic(COLORS[3]);
  for (let i = 0; i < 3; i++) for (let k = -2; k <= 2; k++) mesh(latheG('cup', [[0, 0], [0.03, 0], [0.04, 0.06], [0.042, 0.07], [0, 0.07]], 14), cups, k * 0.15, 0.56 + i * 0.4, 0, g);
  return finish(g, { w: 0.98, d: 0.46, h: 1.86, top: 1.86 });
};

B.sideboard = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS);
  legs4(g, 1.6, 0.44, 0.06, (x, z) => taperLeg(g, 0.2, 0.022, 0.014, w, x, z, 0.1));
  rbox(g, 1.6, 0.62, 0.45, 0.012, w, 0, 0.51, 0);
  for (let i = 0; i < 4; i++) {
    const x = -0.6 + i * 0.4;
    rbox(g, 0.38, 0.56, 0.02, 0.005, w, x, 0.51, 0.23);
    // Rillen-Optik
    for (let k = -3; k <= 3; k++) box(g, 0.012, 0.52, 0.006, w, x + k * 0.05, 0.51, 0.243);
  }
  return finish(g, { w: 1.6, d: 0.45, h: 0.82, top: 0.82 });
};

B.console = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  rbox(g, 1.1, 0.035, 0.34, 0.01, w, 0, 0.8, 0);
  box(g, 1.02, 0.08, 0.3, w, 0, 0.74, 0);
  legs4(g, 1.02, 0.3, 0.025, (x, z) => turnedLeg(g, 0.7, 0.022, w, x, z));
  box(g, 0.96, 0.02, 0.26, w, 0, 0.18, 0);
  return finish(g, { w: 1.1, d: 0.34, h: 0.82, top: 0.82 });
};

// Badewannen-Schale: Außenwand, gerollter Rand, Innenmulde mit Boden und etwas Wasser.
// o = { A, B, n, H, wall, y0, slipper, base } (Halbachsen, Rundung, Höhe, Wandstärke, Höhe über Boden, Pantoffel-Anhebung, Fuß-Einzug)
const waterMat = () => cached('water', () => new THREE.MeshPhysicalMaterial({ color: 0xbfe0e8, roughness: 0.02, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false }));
function tubShell(g, outer, inner, o) {
  const { A, B, n = 2.6, H = 0.6, wall = 0.05, y0 = 0, slipper = 0, ends = 1, base = 0.1, water = 0.62 } = o;
  const key = `${A}|${B}|${n}|${H}|${wall}|${slipper}|${ends}|${base}`;
  const warp = slipper ? (x, y) => y + slipper * Math.max(0, (ends === 2 ? Math.abs(x) : x) / A) ** 2 * Math.max(0, (y - H * 0.45) / (H * 0.55)) : null;
  const outP = [[base, 0], [base * 0.6, H * 0.08], [base * 0.25, H * 0.3], [0.004, H * 0.65], [0, H * 0.92], [-0.012, H]];
  const rimP = [[-0.012, H], [-0.016, H + 0.012], [-0.006, H + 0.022], [wall * 0.6, H + 0.016], [wall, H - 0.01]];
  const inP = [[wall, H - 0.01], [wall + 0.015, H * 0.6], [wall + 0.05, H * 0.25], [wall + 0.12, 0.06], [wall + 0.2, 0.045]];
  mesh(superLatheG('tubo' + key, A, B, n, outP, 72, warp), outer, 0, y0, 0, g);
  mesh(superLatheG('tubr' + key, A, B, n, rimP, 72, warp), inner, 0, y0, 0, g);
  mesh(superLatheG('tubi' + key, A, B, n, inP, 72, warp), inner, 0, y0, 0, g);
  mesh(superDiscG(A - wall - 0.2, B - wall - 0.2, n), inner, 0, y0 + 0.046, 0, g);
  mesh(superDiscG(A - base, B - base, n), outer, 0, y0 + 0.001, 0, g).rotation.x = Math.PI;
  if (!water) return y0 + H + 0.022;
  // Wasser leicht vertieft (unter dem Rand)
  const wy = H * water, wi = wall + 0.015 + (H * 0.6 - wy) / (H * 0.6 - H * 0.25) * 0.035;
  mesh(superDiscG(A - wi - 0.004, B - wi - 0.004, n), waterMat(), 0, y0 + wy, 0, g).castShadow = false;
  return y0 + H + 0.022;
}
function clawFoot(g, m, x, z) {
  const f = new THREE.Group(); f.position.set(x, 0, z); f.rotation.y = Math.atan2(x, z); g.add(f);
  sph(f, 0.045, m, 0, 0.04, 0.02, 12).scale.set(1, 0.8, 1.2);
  for (const s of [-1, 0, 1]) sph(f, 0.018, m, s * 0.025, 0.02, 0.055, 8);
  const leg = cyl(f, 0.022, 0.04, 0.12, m, 0, 0.11, 0.0, 10); leg.rotation.x = -0.35;
}
function tubTap(g, m, x, y, s = 1) {
  cyl(g, 0.014, 0.016, 0.2, m, x, y + 0.1, 0, 10);
  const sp = tor(g, 0.06, 0.011, m, x - s * 0.06, y + 0.2, 0, 6, 14, Math.PI); sp.scale.x = s;
  for (const k of [-1, 1]) { cyl(g, 0.01, 0.01, 0.06, m, x, y + 0.16, k * 0.05, 8).rotation.x = Math.PI / 2; sph(g, 0.02, mat.ceramic(COLORS[0]), x, y + 0.17, k * 0.085, 10); }
}
B.bathtub = (v) => {
  const g = new THREE.Group(), outer = mat.ceramic(v), inner = mat.ceramic(COLORS[0]), feet = mat.metal(GOLD);
  const top = tubShell(g, outer, inner, { A: 0.85, B: 0.39, n: 2.4, H: 0.62, y0: 0.13 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) clawFoot(g, feet, sx * 0.6, sz * 0.24);
  tubTap(g, feet, 0.84, top - 0.02);
  return finish(g, { w: 1.72, d: 0.8, h: top + 0.22, top: null });
};

function kitchenBase(v, kind) {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(v.id === 'schwarz' ? GOLD : BRASS);
  const top = mat.marble('kitchen', [226, 222, 214], [160, 156, 150]);
  box(g, 0.6, 0.1, 0.56, mat.matte(0x222222), 0, 0.05, -0.02);
  rbox(g, 0.6, 0.76, 0.58, 0.008, w, 0, 0.48, 0);
  rbox(g, 0.62, 0.04, 0.62, 0.006, top, 0, 0.88, 0.01);
  if (kind === 'schrank') {
    drawerFront(g, 0.56, 0.17, 0, 0.75, 0.3, w, hm);
    rbox(g, 0.56, 0.5, 0.02, 0.005, w, 0, 0.38, 0.3); handle(g, hm, 0, 0.58, 0.33);
  } else if (kind === 'spuele') {
    rbox(g, 0.56, 0.7, 0.02, 0.005, w, 0, 0.47, 0.3); handle(g, hm, 0, 0.75, 0.33);
    box(g, 0.44, 0.02, 0.36, mat.metal(METAL[3]), 0, 0.9, 0.04);
    const ch = mat.metal(hm === mat.metal(GOLD) ? GOLD : METAL[3]);
    cyl(g, 0.014, 0.016, 0.28, ch, 0, 1.04, -0.2, 10);
    const arm = cyl(g, 0.011, 0.011, 0.18, ch, 0, 1.17, -0.12, 10); arm.rotation.x = Math.PI / 2;
  } else {
    rbox(g, 0.56, 0.5, 0.02, 0.005, mat.shiny(0x1c1c1c), 0, 0.42, 0.3); handle(g, hm, 0, 0.7, 0.34, 0.4);
    box(g, 0.54, 0.008, 0.5, mat.shiny(0x111111), 0, 0.905, 0.01);
    for (const [x, z, r] of [[-0.13, -0.1, 0.09], [0.13, -0.1, 0.07], [-0.13, 0.13, 0.07], [0.13, 0.13, 0.09]]) {
      mesh(new THREE.TorusGeometry(r, 0.004, 4, 24), mat.matte(0x555555), x, 0.91, z, g).rotation.x = Math.PI / 2;
    }
  }
  return finish(g, { w: 0.62, d: 0.62, h: 0.9, top: 0.9 });
}
B.kitchenCabinet = (v) => kitchenBase(v, 'schrank');
B.kitchenSink = (v) => kitchenBase(v, 'spuele');
B.kitchenStove = (v) => kitchenBase(v, 'herd');

const PASTEL = [
  { id: 'rosa', name: 'Pastellrosa', hex: 0xf1c3c8 }, { id: 'mint', name: 'Mint', hex: 0xb9dccb },
  { id: 'creme', name: 'Creme', hex: 0xefe4cc }, { id: 'himmelblau', name: 'Himmelblau', hex: 0xb8d3e6 },
  { id: 'schwarz', name: 'Schwarz', hex: 0x202022 }, { id: 'rot', name: 'Kirschrot', hex: 0xb5202e },
  { id: 'butter', name: 'Buttergelb', hex: 0xf3de9c }, { id: 'flieder', name: 'Flieder', hex: 0xd3c3e5 },
  { id: 'salbei', name: 'Salbei', hex: 0xb8c7ac }, { id: 'pfirsich', name: 'Pfirsich', hex: 0xf5c4a5 },
  { id: 'tuerkis', name: 'Türkis', hex: 0x8ccfc6 }, { id: 'weiss', name: 'Weiß', hex: 0xf6f4ef },
  { id: 'flaschengruen', name: 'Flaschengrün', hex: 0x2c5240 },
];
B.fridge = (v) => {
  const g = new THREE.Group(), c = mat.shiny(v.hex), ch = mat.metal(METAL[3]);
  rbox(g, 0.62, 1.5, 0.64, 0.14, c, 0, 0.8, 0);
  box(g, 0.56, 0.006, 0.02, mat.matte(0x999999), 0, 1.08, 0.32);
  rbox(g, 0.04, 0.3, 0.05, 0.02, ch, 0.24, 1.25, 0.34);
  rbox(g, 0.04, 0.3, 0.05, 0.02, ch, 0.24, 0.85, 0.34);
  legs4(g, 0.5, 0.5, 0.02, (x, z) => cyl(g, 0.02, 0.02, 0.05, ch, x, 0.025, z, 8));
  return finish(g, { w: 0.62, d: 0.66, h: 1.55, top: 1.55 });
};

// ================================================================ LEUCHTEN
const SHADES = [
  { id: 'creme', name: 'Schirm Creme', hex: 0xf0e6d2 }, { id: 'altrosa', name: 'Schirm Altrosa', hex: 0xe2b4b2 },
  { id: 'salbei', name: 'Schirm Salbei', hex: 0xb8c6ae }, { id: 'schwarz', name: 'Schirm Schwarz', hex: 0x2a2a2a },
  { id: 'gruen', name: 'Schirm Samtgrün', hex: 0x2f5040, dark: true },
  { id: 'leinen', name: 'Schirm Leinen natur', hex: 0xddd0b8 }, { id: 'puder', name: 'Schirm Puderrosa', hex: 0xf3d6d6 },
  { id: 'flieder', name: 'Schirm Flieder', hex: 0xd2c4e2 }, { id: 'senf', name: 'Schirm Senf', hex: 0xd4a440 },
  { id: 'bordeaux', name: 'Schirm Bordeaux', hex: 0x6c2432, dark: true }, { id: 'nachtblau', name: 'Schirm Nachtblau', hex: 0x26324f, dark: true },
  { id: 'blumen', name: 'Schirm Blümchen', hex: 0xf4e9e2, pattern: (S) => P.ditsy(S, { bg: [246, 238, 230], colors: ['#e48ea0', '#f1b9c4', '#93ad83'], n: 60, seed: 9 }) },
  { id: 'streifen', name: 'Schirm Streifen Rosé', hex: 0xf0d6d4, pattern: (S) => P.stripes(S, { a: [226, 170, 176], b: [248, 241, 234], n: 12 }) },
  { id: 'toile', name: 'Schirm Toile Blau', hex: 0xe6eaf0, pattern: (S) => P.toile(S, { bg: [242, 243, 244], fg: [62, 95, 147] }) },
];
const shadeMat = (v) => cached('shade-' + v.id + v.hex, () => {
  const dark = v.dark || v.id === 'schwarz';
  return new THREE.MeshStandardMaterial({ color: v.pattern ? 0xffffff : v.hex, map: v.pattern ? tex('shadepat-' + v.id, () => v.pattern(128), 1) : null,
    roughness: 0.9, side: THREE.DoubleSide, emissive: dark ? 0x000000 : 0xffe9c4, emissiveIntensity: 0.25 });
});
function shade(g, v, r0, r1, h, y, pleated = false) {
  const geo = G(`shade${r0}|${r1}|${h}|${pleated}`, () => {
    const geo = new THREE.CylinderGeometry(r1, r0, h, pleated ? 48 : 32, 1, true);
    if (pleated) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.03 * Math.cos(a * 24);
        p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
      }
      geo.computeVertexNormals();
    }
    return geo;
  });
  mesh(geo, shadeMat(v), 0, y, 0, g);
  mesh(G('glowdisc' + r0, () => new THREE.CircleGeometry(r0 * 0.9, 20)), mat.glow(), 0, y - h / 2 + 0.01, 0, g).rotation.x = -Math.PI / 2;
}
B.floorLamp = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  cyl(g, 0.16, 0.17, 0.025, m, 0, 0.0125, 0, 32);
  cyl(g, 0.012, 0.012, 1.4, m, 0, 0.72, 0, 10);
  shade(g, SHADES[0], 0.24, 0.17, 0.3, 1.5);
  return finish(g, { w: 0.48, d: 0.48, h: 1.65, top: null });
};
B.tableLamp = (v) => {
  const g = new THREE.Group(), base = mat.ceramic(COLORS[v.id === 'schwarz' ? 8 : 0]);
  mesh(latheG('lampbase', [[0, 0], [0.07, 0], [0.11, 0.08], [0.12, 0.16], [0.08, 0.26], [0.03, 0.3], [0.02, 0.34], [0, 0.34]], 28), base, 0, 0, 0, g);
  cyl(g, 0.006, 0.006, 0.12, mat.metal(BRASS), 0, 0.38, 0, 6);
  shade(g, v, 0.17, 0.11, 0.2, 0.48, true);
  return finish(g, { w: 0.34, d: 0.34, h: 0.58, top: null });
};
B.bankerLamp = () => {
  const g = new THREE.Group(), m = mat.metal(BRASS);
  rbox(g, 0.26, 0.03, 0.15, 0.01, m, 0, 0.015, 0);
  cyl(g, 0.01, 0.01, 0.3, m, 0, 0.17, -0.03, 8);
  // halbe Röhre (grünes Glas), Öffnung nach unten, liegt quer
  const sh = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 24, 1, true, 0, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0x1f6a3d, roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide, emissive: 0x0a2a14, emissiveIntensity: 0.6 }), 0, 0.33, 0.01, g);
  sh.rotation.z = Math.PI / 2;
  mesh(new THREE.PlaneGeometry(0.28, 0.12), mat.glow(0xfff4d6), 0, 0.33, 0.01, g).rotation.x = Math.PI / 2;
  return finish(g, { w: 0.3, d: 0.18, h: 0.42, top: null });
};
// Wandleuchte: ovale Wandrosette (flach an der Wand), geschwungener Arm nach vorn und oben, Tülle mit Schirm
B.sconce = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  const plate = cyl(g, 0.045, 0.05, 0.018, m, 0, -0.04, 0.009, 24); plate.rotation.x = Math.PI / 2; plate.scale.set(1, 1, 1.5);
  sph(g, 0.014, m, 0, -0.04, 0.02, 10);
  const arm = G('sconcearm', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.04, 0.015), new THREE.Vector3(0, -0.045, 0.07), new THREE.Vector3(0, -0.02, 0.13), new THREE.Vector3(0, 0.03, 0.155), new THREE.Vector3(0, 0.07, 0.16)]), 24, 0.008, 8));
  mesh(arm, m, 0, 0, 0, g);
  mesh(latheG('sconcecup', [[0, 0], [0.012, 0], [0.03, 0.02], [0.032, 0.03], [0.014, 0.034], [0.014, 0.05], [0, 0.05]], 16), m, 0, 0.065, 0.16, g);
  sph(g, 0.022, mat.glow(0xfff1d6), 0, 0.14, 0.16, 12).scale.set(1, 1.3, 1);
  const sh = new THREE.Group(); sh.position.set(0, 0, 0.16); g.add(sh);
  shade(sh, SHADES[0], 0.085, 0.06, 0.13, 0.17);
  cyl(g, 0.004, 0.004, 0.07, m, 0, 0.14, 0.16, 6);
  return finish(g, { w: 0.18, d: 0.26, h: 0.32, top: null, wallY: 1.7 });
};

// ================================================================ TEXTILIEN
export const CURTAIN_FABRICS = {
  samt: [FABRIC[0], FABRIC[1], FABRIC[2], FABRIC[3], FABRIC[4], FABRIC[5]],
  leinen: [{ id: 'weiss', name: 'Leinen Weiß', hex: 0xf3f1ea, weave: true }, { id: 'natur', name: 'Leinen Natur', hex: 0xd9ccb4, weave: true },
    { id: 'salbei', name: 'Leinen Salbei', hex: 0xb4c2a8, weave: true }, { id: 'rose', name: 'Leinen Rosé', hex: 0xe6c3c0, weave: true },
    { id: 'grau', name: 'Leinen Grau', hex: 0xa9a7a2, weave: true }],
  voile: [{ id: 'weiss', name: 'Voile Weiß', hex: 0xffffff }, { id: 'creme', name: 'Voile Creme', hex: 0xf3ead8 }, { id: 'rose', name: 'Voile Rosé', hex: 0xf5d6d8 }],
};
function curtainPanel(width, length, m) {
  const geo = new THREE.PlaneGeometry(width, length, Math.max(8, Math.round(width * 30)), 4);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const t = (y + length / 2) / length;                   // 0 unten … 1 oben
    p.setZ(i, Math.sin(x / width * Math.PI * width * 9) * (0.035 + 0.01 * (1 - t)));
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, m);
}
function curtainBuilder(kind) {
  return (v, o = {}) => {
    const g = new THREE.Group();
    const W = o.width || 1.6, top = o.top || 2.72, len = top - 0.08;
    let m;
    if (kind === 'voile') m = new THREE.MeshStandardMaterial({ color: v.hex, roughness: 0.9, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    else { m = mat.fabric(v).clone(); m.side = THREE.DoubleSide; }
    const pw = kind === 'voile' ? W / 2 + 0.05 : Math.max(0.45, W * 0.28);
    for (const s of [-1, 1]) {
      const c = curtainPanel(pw, len, m);
      c.position.set(s * (W / 2 - pw / 2), top - len / 2, 0.09);
      c.castShadow = kind !== 'voile';
      g.add(c);
    }
    return finish(g, { w: W, d: 0.14, h: len, top: null, wallTop: top });
  };
}
B.curtainSamt = curtainBuilder('samt');
B.curtainLeinen = curtainBuilder('leinen');
B.curtainVoile = curtainBuilder('voile');
B.curtainRod = (v, o = {}) => {
  const g = new THREE.Group(), m = mat.metal(v);
  const W = (o.width || 1.6) + 0.3, top = o.top || 2.72;
  cyl(g, 0.012, 0.012, W, m, 0, top + 0.03, 0.1, 10).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    sph(g, 0.03, m, s * (W / 2 + 0.02), top + 0.03, 0.1, 12);
    cyl(g, 0.008, 0.008, 0.1, m, s * (W / 2 - 0.1), top + 0.03, 0.05, 6).rotation.x = Math.PI / 2;
    cyl(g, 0.02, 0.02, 0.01, m, s * (W / 2 - 0.1), top + 0.03, 0.005, 12).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 12; i++) mesh(new THREE.TorusGeometry(0.02, 0.003, 4, 12), m, -W / 2 + 0.15 + i * (W - 0.3) / 11, top + 0.03, 0.1, g).rotation.y = Math.PI / 2;
  return finish(g, { w: W, d: 0.14, h: 0.1, top: null, wallTop: top });
};

// Teppiche: Muster-Funktion → flache Platte
const rugTexCache = new Map();
export function rugMaterial(key, gen, S = 512) {
  if (!rugTexCache.has(key)) {
    const t = new THREE.CanvasTexture(gen(S));
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    rugTexCache.set(key, new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
  }
  return rugTexCache.get(key);
}
// Fransen: einzelne geknotete Wollfäden (Alpha-Textur)
const fringeMat = (hex) => cached('fringe-' + hex, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 1, alphaTest: 0.5, side: THREE.DoubleSide,
  map: tex('fringe', () => canvas2d(256, 64, (x) => {
    x.clearRect(0, 0, 256, 64);
    for (let i = 0; i < 64; i++) {
      const cx = 2 + i * 4, len = 52 + ((i * 37) % 9);
      x.strokeStyle = i % 2 ? '#f4efe6' : '#e2dccf'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx + ((i * 13) % 5) - 2, len); x.stroke();
      if (i % 4 === 0) { x.fillStyle = '#f8f4ec'; x.beginPath(); x.ellipse(cx + 6, 10, 7, 4, 0, 0, 6.3); x.fill(); }
    }
  }), 1) }));
// o.fringe: Fransen an den Schmalseiten, o.pile: Florhöhe, o.edge: Einfassung (runde Teppiche)
export function rugBuilder(w, d, round = false, o = {}) {
  const pile = o.pile ?? 0.012, fringe = o.fringe ?? !round;
  return (v) => {
    const g = new THREE.Group(), aspect = round ? 1 : d / w;
    // große Teppiche bekommen eine feinere Textur
    const S = Math.min(w, d) >= 2.4 ? 1024 : 512;
    const m = rugMaterial(v.rugKey + '|' + aspect.toFixed(3) + '|' + S, (S2) => v.gen(S2, aspect), S);
    const geo = round ? G(`rugr${w}|${pile}`, () => new THREE.CylinderGeometry(w / 2, w / 2, pile, 64)) : G(`rug${w}|${d}|${pile}`, () => new RoundedBoxGeometry(w, pile, d, 2, Math.min(0.005, pile / 2.2)));
    mesh(geo, m, 0, pile / 2, 0, g).castShadow = false;
    if (round && o.edge) tor(g, w / 2, pile * 0.55, mat.matte(o.edge), 0, pile / 2, 0, 6, 64).rotation.x = Math.PI / 2;
    if (fringe) for (const s of [-1, 1]) {
      const f = mesh(G(`fringe${w}`, () => new THREE.PlaneGeometry(w * 0.96, 0.075).rotateX(-Math.PI / 2)), fringeMat(o.fringeHex ?? 0xf0eadf), 0, 0.003, s * (d / 2 + 0.035), g);
      f.rotation.y = s > 0 ? 0 : Math.PI; f.castShadow = false;
    }
    return finish(g, { w, d: d + (fringe ? 0.14 : 0), h: pile, top: pile, rug: true });
  };
}

B.cushion = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v);
  const c = rbox(g, 0.42, 0.42, 0.14, 0.07, f, 0, 0.21, 0);
  c.rotation.x = -0.25;
  return finish(g, { w: 0.44, d: 0.24, h: 0.42, top: null });
};

// ================================================================ DEKO
const VASE_SHAPES = {
  amphore: [[0, 0], [0.06, 0], [0.09, 0.05], [0.11, 0.15], [0.09, 0.26], [0.05, 0.32], [0.045, 0.36], [0.06, 0.38], [0.055, 0.385], [0.04, 0.37], [0, 0.37]],
  bauch: [[0, 0], [0.07, 0], [0.12, 0.08], [0.12, 0.14], [0.06, 0.22], [0.045, 0.27], [0.06, 0.29], [0.05, 0.295], [0.035, 0.28], [0, 0.28]],
  zylinder: [[0, 0], [0.06, 0], [0.065, 0.02], [0.065, 0.3], [0.058, 0.3], [0.058, 0.03], [0, 0.03]],
  boden: [[0, 0], [0.12, 0], [0.17, 0.15], [0.16, 0.45], [0.1, 0.62], [0.08, 0.68], [0.1, 0.7], [0.085, 0.705], [0.07, 0.69], [0, 0.69]],
  krug: [[0, 0], [0.05, 0], [0.08, 0.06], [0.085, 0.12], [0.06, 0.2], [0.035, 0.24], [0.04, 0.26], [0.03, 0.262], [0, 0.25]],
  pokal: [[0, 0], [0.07, 0], [0.07, 0.015], [0.03, 0.03], [0.025, 0.07], [0.06, 0.1], [0.1, 0.15], [0.11, 0.2], [0.115, 0.21], [0.1, 0.21], [0.08, 0.16], [0, 0.13]],
};
function vase(g, shape, m, y = 0) {
  return mesh(latheG('vase' + shape, VASE_SHAPES[shape], 32), m, 0, y, 0, g);
}
B.vaseAmphore = (v) => { const g = new THREE.Group(); vase(g, 'amphore', mat.ceramic(v)); return finish(g, { w: 0.22, d: 0.22, h: 0.39, top: null }); };
B.vaseBauch = (v) => { const g = new THREE.Group(); vase(g, 'bauch', mat.ceramic(v)); return finish(g, { w: 0.24, d: 0.24, h: 0.3, top: null }); };
B.vaseKrug = (v) => {
  const g = new THREE.Group(), m = mat.ceramic(v); vase(g, 'krug', m);
  const h = mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 16, Math.PI * 1.2), m, 0.07, 0.16, 0, g); h.rotation.z = -1.2;
  return finish(g, { w: 0.2, d: 0.18, h: 0.26, top: null });
};
function stems(g, n, h, r, y0, m, spread = 0.03, seed = 3) {
  const rr = mulberry(seed);
  const tops = [];
  for (let i = 0; i < n; i++) {
    const a = rr() * 6.28, d = rr() * spread, tilt = 0.08 + rr() * 0.18;
    const st = cyl(g, 0.003, 0.003, h, m, Math.cos(a) * d, y0 + h / 2, Math.sin(a) * d, 5);
    st.rotation.z = Math.cos(a) * tilt; st.rotation.x = -Math.sin(a) * tilt;
    tops.push(new THREE.Vector3(Math.cos(a) * (d + Math.sin(tilt) * h), y0 + Math.cos(tilt) * h, Math.sin(a) * (d + Math.sin(tilt) * h)));
  }
  return tops;
}
B.tulips = (v) => {
  const g = new THREE.Group(), glass = mat.glass(0xdcecee, 0.35), stem = mat.matte(0x4f7f3a), petal = mat.shiny(v.hex);
  vase(g, 'zylinder', glass);
  for (const p of stems(g, 9, 0.32, 0.003, 0.05, stem, 0.035, 5)) {
    const t = mesh(latheG('tulip', [[0, 0], [0.018, 0.005], [0.024, 0.03], [0.02, 0.05], [0, 0.04]], 10), petal, p.x, p.y - 0.01, p.z, g);
  }
  return finish(g, { w: 0.24, d: 0.24, h: 0.42, top: null });
};
B.roses = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(COLORS[0]), stem = mat.matte(0x3f6a35), petal = mat.fabric({ id: 'rose' + v.id, hex: v.hex, velvet: true });
  // Porzellanpokal mit Goldrand und Rosen (Blüten mit eingerollter Mitte)
  vase(g, 'pokal', c);
  tor(g, 0.112, 0.005, mat.metal(GOLD), 0, 0.208, 0, 5, 36).rotation.x = Math.PI / 2;
  tor(g, 0.07, 0.004, mat.metal(GOLD), 0, 0.012, 0, 5, 28).rotation.x = Math.PI / 2;
  const inner = mat.fabric({ id: 'rosein' + v.id, hex: darken(v.hex, 0.18), velvet: true });
  for (const p of stems(g, 11, 0.2, 0.003, 0.15, stem, 0.05, 8)) {
    sph(g, 0.032, petal, p.x * 1.2, p.y, p.z * 1.2, 12).scale.set(1, 0.78, 1);
    tor(g, 0.016, 0.007, inner, p.x * 1.2, p.y + 0.02, p.z * 1.2, 5, 12, Math.PI * 1.6).rotation.x = Math.PI / 2;
    const leaf = sph(g, 0.02, stem, p.x * 0.8, p.y - 0.08, p.z * 0.8, 6); leaf.scale.set(1.6, 0.3, 0.8);
  }
  return finish(g, { w: 0.3, d: 0.3, h: 0.5, top: null });
};
B.pampas = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), stem = mat.matte(0xb9a27c), plume = mat.matte(0xe9dcc2);
  vase(g, 'boden', c);
  for (const p of stems(g, 9, 0.75, 0.003, 0.6, stem, 0.04, 11)) {
    const pl = mesh(cylG(0.035, 0.012, 0.32, 8), plume, p.x * 1.15, p.y + 0.1, p.z * 1.15, g);
    pl.rotation.z = -p.x * 2; pl.rotation.x = p.z * 2;
  }
  return finish(g, { w: 0.4, d: 0.4, h: 1.5, top: null, floorOk: true });
};
B.candles = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), wax = mat.matte(0xf7f1e4), flame = mat.glow(0xffc36b);
  mesh(latheG('candlebase', [[0, 0], [0.07, 0], [0.07, 0.015], [0.02, 0.03], [0.015, 0.2], [0.025, 0.22], [0, 0.22]], 18), m, 0, 0, 0, g);
  const arm = mesh(new THREE.TorusGeometry(0.11, 0.008, 6, 24, Math.PI), m, 0, 0.22, 0, g); arm.rotation.z = Math.PI;
  for (const x of [-0.11, 0, 0.11]) {
    const y = x === 0 ? 0.24 : 0.22;
    cyl(g, 0.02, 0.016, 0.02, m, x, y, 0, 12);
    cyl(g, 0.011, 0.011, 0.2, wax, x, y + 0.11, 0, 10);
    sph(g, 0.007, flame, x, y + 0.225, 0, 8).scale.set(1, 1.8, 1);
  }
  return finish(g, { w: 0.3, d: 0.08, h: 0.48, top: null });
};
B.books = () => {
  const g = new THREE.Group(), r = mulberry(4);
  let y = 0;
  for (let i = 0; i < 4; i++) {
    const h = 0.03 + r() * 0.02, b = box(g, 0.2 + r() * 0.06, h, 0.14 + r() * 0.04, mat.matte(BOOK_COLORS[i * 2 % BOOK_COLORS.length]), (r() - 0.5) * 0.02, y + h / 2, 0);
    b.rotation.y = (r() - 0.5) * 0.3; y += h;
  }
  return finish(g, { w: 0.26, d: 0.2, h: y, top: y });
};
B.globe = () => {
  const g = new THREE.Group(), wd = mat.wood(DARK_WOOD), m = mat.metal(BRASS);
  mesh(latheG('globebase', [[0, 0], [0.09, 0], [0.09, 0.02], [0.03, 0.04], [0.02, 0.12], [0, 0.12]], 18), wd, 0, 0, 0, g);
  const map = mat.canvasTex('globe', () => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const x = c.getContext('2d'); x.fillStyle = '#c9b892'; x.fillRect(0, 0, 256, 128);
    const r = mulberry(9); x.fillStyle = '#7d8a5a';
    for (let i = 0; i < 14; i++) { x.beginPath(); x.ellipse(r() * 256, 20 + r() * 88, 10 + r() * 25, 6 + r() * 16, r() * 3, 0, 6.3); x.fill(); }
    x.strokeStyle = 'rgba(80,60,40,0.4)';
    for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(0, i * 21); x.lineTo(256, i * 21); x.stroke(); }
    return c;
  }, { roughness: 0.4 });
  const s = sph(g, 0.13, map, 0, 0.27, 0, 28); s.rotation.z = 0.4;
  const ring = mesh(new THREE.TorusGeometry(0.145, 0.006, 6, 40), m, 0, 0.27, 0, g); ring.rotation.y = Math.PI / 2; ring.rotation.x = 0.4;
  return finish(g, { w: 0.3, d: 0.3, h: 0.42, top: null });
};
B.perfumeTray = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  rbox(g, 0.3, 0.015, 0.18, 0.006, m, 0, 0.0075, 0);
  const glass = mat.glass(0xf3c1cc, 0.55), cap = mat.metal(GOLD);
  [[-0.08, 'amphore', 0.32], [0.0, 'bauch', 0.42], [0.08, 'zylinder', 0.3]].forEach(([x, s, k]) => {
    const b = vase(g, s, glass, 0.015); b.position.x = x; b.scale.setScalar(k);
    sph(g, 0.012, cap, x, 0.015 + VASE_SHAPES[s].at(-2)[1] * k + 0.01, 0, 10);
  });
  return finish(g, { w: 0.3, d: 0.18, h: 0.16, top: null });
};
B.clock = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  mesh(new THREE.TorusGeometry(0.17, 0.02, 10, 40), m, 0, 0, 0.03, g);
  const face = mat.canvasTex('clockface', () => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'); x.fillStyle = '#f6f0e2'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#2a2a2a'; x.font = 'bold 26px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    ['XII', 'III', 'VI', 'IX'].forEach((t, i) => { const a = i * Math.PI / 2 - Math.PI / 2; x.fillText(t, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); });
    x.lineWidth = 6; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 60); x.stroke();
    x.lineWidth = 4; x.beginPath(); x.moveTo(128, 128); x.lineTo(185, 150); x.stroke();
    return c;
  });
  mesh(new THREE.CircleGeometry(0.16, 40), face, 0, 0, 0.025, g);
  return finish(g, { w: 0.4, d: 0.05, h: 0.4, top: null, wallY: 1.9 });
};
const ART = {
  blumen: (c, x) => {
    x.fillStyle = '#2a2622'; x.fillRect(0, 0, 256, 320);
    const r = mulberry(12);
    x.fillStyle = '#6d4c35'; x.beginPath(); x.ellipse(128, 260, 50, 30, 0, 0, 6.3); x.fill();
    for (let i = 0; i < 18; i++) {
      x.fillStyle = ['#e9a3ae', '#f4e3d3', '#c84a5c', '#e9c46a', '#b9a3d8'][i % 5];
      x.beginPath(); x.arc(70 + r() * 116, 80 + r() * 140, 14 + r() * 14, 0, 6.3); x.fill();
      x.fillStyle = '#4f6b3a'; x.beginPath(); x.ellipse(70 + r() * 116, 120 + r() * 120, 18, 6, r() * 3, 0, 6.3); x.fill();
    }
  },
  landschaft: (c, x) => {
    const gr = x.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#d8c8a8'); gr.addColorStop(0.6, '#e8dcc0'); gr.addColorStop(1, '#7a8a5a');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 320);
    x.fillStyle = '#8a9a7a'; x.beginPath(); x.moveTo(0, 200); x.quadraticCurveTo(80, 140, 160, 190); x.quadraticCurveTo(220, 220, 256, 180); x.lineTo(256, 320); x.lineTo(0, 320); x.fill();
    x.fillStyle = '#4f5f3f'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(30 + i * 50, 230 - (i % 2) * 10, 18, 0, 6.3); x.fill(); }
  },
  abstrakt: (c, x) => {
    x.fillStyle = '#f2e8dc'; x.fillRect(0, 0, 256, 320);
    x.fillStyle = '#d9a19c'; x.beginPath(); x.arc(100, 120, 70, 0, 6.3); x.fill();
    x.fillStyle = '#c9a44c'; x.beginPath(); x.arc(170, 210, 45, 0, 6.3); x.fill();
    x.strokeStyle = '#2a2a2a'; x.lineWidth = 4; x.beginPath(); x.moveTo(40, 260); x.quadraticCurveTo(140, 180, 220, 60); x.stroke();
  },
  botanik: (c, x) => {
    x.fillStyle = '#efe6d2'; x.fillRect(0, 0, 256, 320);
    x.strokeStyle = '#4f6b3a'; x.lineWidth = 3; x.beginPath(); x.moveTo(128, 290); x.quadraticCurveTo(110, 160, 128, 40); x.stroke();
    x.fillStyle = '#6a8a4f';
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { x.save(); x.translate(122 + i, 260 - i * 25); x.rotate(s * 0.9); x.beginPath(); x.ellipse(0, -18, 7, 20, 0, 0, 6.3); x.fill(); x.restore(); }
    x.fillStyle = '#3a3a3a'; x.font = 'italic 16px Georgia, serif'; x.textAlign = 'center'; x.fillText('Filix', 128, 310);
  },
};
export const ARTWORKS = Object.keys(ART);
B.frame = (v, o = {}) => {
  const g = new THREE.Group(), fm = v.metal ? mat.metal(v) : mat.wood(v);
  const art = o.art || 'blumen';
  const pic = mat.canvasTex('art-' + art, () => { const c = document.createElement('canvas'); c.width = 256; c.height = 320; ART[art](c, c.getContext('2d')); return c; });
  const W = 0.5, H = 0.62;
  for (const [w, h, x, y] of [[W, 0.05, 0, H / 2], [W, 0.05, 0, -H / 2], [0.05, H + 0.05, -W / 2, 0], [0.05, H + 0.05, W / 2, 0]]) rbox(g, w, h, 0.04, 0.01, fm, x, y, 0.02);
  box(g, W - 0.04, H - 0.04, 0.01, mat.matte(0xf4efe6), 0, 0, 0.01);
  mesh(new THREE.PlaneGeometry(W - 0.12, H - 0.14), pic, 0, 0, 0.016, g);
  return finish(g, { w: W + 0.05, d: 0.05, h: H + 0.05, top: null, wallY: 1.6 });
};

// ================================================================ SPIEGEL (Wand: Spiegelfläche heißt 'mirrorSurface')
function mirrorSurface(g, geo, z = 0.012, sx = 1, sy = 1) {
  const m = mesh(geo, mat.mirror(), 0, 0, z, g);
  m.name = 'mirrorSurface'; m.scale.set(sx, sy, 1); m.castShadow = false;
  return m;
}
B.mirrorRound = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  mesh(new THREE.TorusGeometry(0.35, 0.018, 10, 64), m, 0, 0, 0.02, g);
  mirrorSurface(g, new THREE.CircleGeometry(0.345, 48));
  return finish(g, { w: 0.74, d: 0.04, h: 0.74, top: null, wallY: 1.55 });
};
B.mirrorArch = (v) => {
  const g = new THREE.Group(), m = v.metal ? mat.metal(v) : mat.wood(v);
  const W = 0.6, H = 1.2;
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2, -H / 2); shape.lineTo(W / 2, -H / 2); shape.lineTo(W / 2, H / 2 - W / 2);
  shape.absarc(0, H / 2 - W / 2, W / 2, 0, Math.PI, false); shape.lineTo(-W / 2, -H / 2);
  const outer = shape;
  const frameGeo = new THREE.ExtrudeGeometry(outer, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 24 });
  mesh(frameGeo, m, 0, 0, 0, g).scale.set(1.08, 1.04, 1);
  mirrorSurface(g, new THREE.ShapeGeometry(shape, 24), 0.045);
  return finish(g, { w: 0.68, d: 0.06, h: 1.27, top: null, wallY: 1.45 });
};
B.mirrorBaroque = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  const W = 0.62, H = 0.86;
  const ring = mesh(new THREE.TorusGeometry(0.4, 0.035, 10, 48), m, 0, 0, 0.02, g); ring.scale.set(W / 0.8, H / 0.8, 1);
  const ring2 = mesh(new THREE.TorusGeometry(0.4, 0.015, 8, 48), m, 0, 0, 0.04, g); ring2.scale.set(W / 0.8 * 0.9, H / 0.8 * 0.92, 1);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2, x = Math.cos(a) * W / 2 * 1.08, y = Math.sin(a) * H / 2 * 1.08;
    const curl = mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14, Math.PI * 1.4), m, x, y, 0.025, g); curl.rotation.z = a;
  }
  sph(g, 0.05, m, 0, H / 2 + 0.08, 0.03, 12).scale.set(1.6, 1, 0.6);
  mirrorSurface(g, new THREE.CircleGeometry(0.4, 48), 0.015, W / 0.8 * 0.94, H / 0.8 * 0.95);
  return finish(g, { w: W + 0.15, d: 0.06, h: H + 0.2, top: null, wallY: 1.55 });
};
B.mirrorSun = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2, len = k % 2 ? 0.16 : 0.26;
    const ray = cyl(g, 0.004, 0.007, len, m, Math.cos(a) * (0.2 + len / 2), Math.sin(a) * (0.2 + len / 2), 0.015, 6);
    ray.rotation.z = a - Math.PI / 2;
  }
  mesh(new THREE.TorusGeometry(0.19, 0.015, 8, 40), m, 0, 0, 0.02, g);
  mirrorSurface(g, new THREE.CircleGeometry(0.185, 40));
  return finish(g, { w: 0.92, d: 0.04, h: 0.92, top: null, wallY: 1.6 });
};
B.mirrorStand = (v) => {
  const g = new THREE.Group(), m = v.metal ? mat.metal(v) : mat.wood(v);
  const inner = new THREE.Group(); inner.position.set(0, 0.95, 0); inner.rotation.x = -0.08; g.add(inner);
  const W = 0.6, H = 1.75;
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2, -H / 2); shape.lineTo(W / 2, -H / 2); shape.lineTo(W / 2, H / 2 - W / 2);
  shape.absarc(0, H / 2 - W / 2, W / 2, 0, Math.PI, false); shape.lineTo(-W / 2, -H / 2);
  mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 24 }), m, 0, 0, 0, inner).scale.set(1.08, 1.03, 1);
  mirrorSurface(g, new THREE.ShapeGeometry(shape, 24), 0.045).removeFromParent();
  const ms = mirrorSurface(inner, new THREE.ShapeGeometry(shape, 24), 0.045);
  for (const s of [-1, 1]) { const l = cyl(g, 0.012, 0.012, 0.55, m, s * 0.25, 0.25, -0.22, 8); l.rotation.x = 0.45; }
  return finish(g, { w: 0.7, d: 0.5, h: 1.85, top: null });
};

// ================================================================ ERWEITERUNG: romantisch, vintage, Dark Academia
const torG = (r, t, rs = 8, ts = 24, arc = Math.PI * 2) => G(`t${r}|${t}|${rs}|${ts}|${arc}`, () => new THREE.TorusGeometry(r, t, rs, ts, arc));
const tor = (p, r, t, m, x, y, z, rs, ts, arc) => mesh(torG(r, t, rs, ts, arc), m, x, y, z, p);
// Halbscheibe in der xy-Ebene (Rundung nach oben), Dicke entlang z
const halfDiscG = (r, t, s = 16) => G(`hd${r}|${t}|${s}`, () => new THREE.CylinderGeometry(r, r, t, s, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2));
const halfDisc = (p, r, t, m, x, y, z, s) => mesh(halfDiscG(r, t, s), m, x, y, z, p);
// Bogenschwung nach unten (Feston/Bogenkante), z.B. an Zargen
function scallops(p, n, width, r, t, m, y, z) {
  for (let i = 0; i < n; i++) mesh(halfDiscG(r, t, 10), m, -width / 2 + (i + 0.5) * width / n, y, z, p).rotation.z = Math.PI;
}
function canvas2d(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}
export const RATTAN = [
  { id: 'natur', name: 'Rattan natur', hex: 0xc9a46c }, { id: 'honig', name: 'Rattan honig', hex: 0xa0703c },
  { id: 'weiss', name: 'Rattan weiß', hex: 0xf0ebe0 }, { id: 'schwarz', name: 'Rattan schwarz', hex: 0x2c2926 },
  { id: 'gekalkt', name: 'Rattan gekalkt', hex: 0xc9c1b2 }, { id: 'walnuss', name: 'Rattan walnuss', hex: 0x6d4a2c },
  { id: 'rosa', name: 'Rattan rosé lasiert', hex: 0xe5bdb8 }, { id: 'salbei', name: 'Rattan salbei lasiert', hex: 0xb0bea2 },
];
// Seegras / Jute (Körbe)
export const SEAGRASS = [
  { id: 'seegras', name: 'Seegras natur', hex: 0xb7a46a, basket: 'sg' }, { id: 'jute', name: 'Jute', hex: 0xc6a77a, basket: 'sg' },
  { id: 'wasserhyazinthe', name: 'Wasserhyazinthe', hex: 0x8f7650, basket: 'sg' }, { id: 'sg-weiss', name: 'Seegras gebleicht', hex: 0xece6d8, basket: 'sg' },
  { id: 'sg-schwarz', name: 'Seegras schwarz', hex: 0x34302a, basket: 'sg' }, { id: 'sg-rosa', name: 'Seegras rosé gefärbt', hex: 0xd9a9a2, basket: 'sg' },
];
// Geflecht (Rattan) bzw. Wiener Geflecht (Stuhlsitz)
const rattanMat = (v) => cached('rat-' + v.id + v.hex, () => new THREE.MeshStandardMaterial({ roughness: 0.8, envMapIntensity: 0.3, side: THREE.DoubleSide,
  map: tex('rattan-' + v.id + v.hex, () => canvas2d(64, 64, (x) => {
    const c = new THREE.Color(v.hex), dk = '#' + c.clone().multiplyScalar(0.62).getHexString(), lt = '#' + c.clone().lerp(new THREE.Color(0xffffff), 0.18).getHexString();
    x.fillStyle = '#' + c.getHexString(); x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) {
      x.fillStyle = (i + k) % 2 ? dk : lt;
      if ((i + k) % 2) x.fillRect(i * 8 + 1, k * 8 + 3, 6, 2); else x.fillRect(i * 8 + 3, k * 8 + 1, 2, 6);
    }
  }), 6) }));
const caneMat = () => cached('cane', () => new THREE.MeshStandardMaterial({ roughness: 0.75, map: tex('cane', () => canvas2d(64, 64, (x) => {
  x.fillStyle = '#d9bf8a'; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#3a2a1c';
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(i * 16 + 8, k * 16 + 8, 5, 0, 6.3); x.fill(); }
  x.strokeStyle = '#b8955c'; x.lineWidth = 1.5;
  for (let i = -4; i < 8; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16 + 64, 64); x.stroke(); x.beginPath(); x.moveTo(i * 16 + 64, 0); x.lineTo(i * 16, 64); x.stroke(); }
}), 3) }));
const voileMat = () => cached('voile-weiss', () => new THREE.MeshStandardMaterial({ color: 0xfbf7f2, roughness: 0.9, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
const lighten = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color(0xffffff), k).getHex();
const darken = (hex, k) => new THREE.Color(hex).multiplyScalar(1 - k).getHex();
const flame = (p, x, y, z, s = 1) => sph(p, 0.008 * s, mat.glow(0xffc36b), x, y, z, 8).scale.set(1, 1.8, 1);

// ---------------------------------------------------------------- Möbel
B.bedCanopy = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), vo = voileMat();
  const W = 1.66, L = 2.12, H = 2.15;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (W / 2 - 0.03), z = sz * (L / 2 - 0.03);
    turnedLeg(g, 0.55, 0.05, w, x, z);
    cyl(g, 0.026, 0.03, H - 0.55, w, x, 0.55 + (H - 0.55) / 2, z, 10);
    sph(g, 0.04, w, x, H + 0.03, z, 10);
  }
  for (const s of [-1, 1]) {
    cyl(g, 0.02, 0.02, L, w, s * (W / 2 - 0.03), H - 0.03, 0, 8).rotation.x = Math.PI / 2;
    cyl(g, 0.02, 0.02, W, w, 0, H - 0.03, s * (L / 2 - 0.03), 8).rotation.z = Math.PI / 2;
  }
  rbox(g, W - 0.06, 0.24, L - 0.06, 0.02, w, 0, 0.31, 0);
  rbox(g, W - 0.06, 0.62, 0.05, 0.015, w, 0, 0.74, -L / 2 + 0.03);
  halfDisc(g, 0.4, 0.05, w, 0, 1.05, -L / 2 + 0.03).scale.set((W - 0.06) / 0.8, 0.6, 1);
  rbox(g, W - 0.06, 0.3, 0.05, 0.015, w, 0, 0.55, L / 2 - 0.03);
  bedding(g, W - 0.04, L - 0.04, 0.43);
  // Himmel aus Voile: Dach + gebundene Schals an den vier Pfosten
  mesh(G('canopyRoof', () => new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2)), vo, 0, H - 0.01, 0, g).castShadow = false;
  const drape = G('canopyDrape', () => curtainPanel(0.42, H - 0.1, vo).geometry);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const d = mesh(drape, vo, sx * (W / 2 - 0.02), H / 2 + 0.04, sz * (L / 2 - 0.24), g);
    d.rotation.y = Math.PI / 2; d.scale.set(1, 1, 0.6); d.castShadow = false;
    tor(g, 0.045, 0.008, mat.metal(GOLD), sx * (W / 2 - 0.02), 1.0, sz * (L / 2 - 0.12), 6, 14).rotation.y = Math.PI / 2;
  }
  return finish(g, { w: W + 0.02, d: L + 0.02, h: H + 0.07, top: 0.78 });
};

B.recamiere = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), wd = mat.wood(DARK_WOOD);
  const W = 1.75, D = 0.72, L = 0.16;
  legs4(g, W - 0.06, D - 0.06, 0.05, (x, z) => turnedLeg(g, L, 0.03, wd, x, z));
  rbox(g, W, 0.2, D, 0.05, f, 0, L + 0.1, 0);
  rbox(g, W - 0.3, 0.1, D - 0.08, 0.045, f, 0.12, L + 0.24, 0.02);
  // hochgerollte Kopfseite
  rbox(g, 0.18, 0.36, D, 0.06, f, -W / 2 + 0.1, L + 0.36, 0);
  cyl(g, 0.12, 0.12, D + 0.02, f, -W / 2 + 0.1, L + 0.55, 0, 18).rotation.x = Math.PI / 2;
  // niedrige Fußseite mit Rolle
  cyl(g, 0.085, 0.085, D + 0.02, f, W / 2 - 0.08, L + 0.3, 0, 16).rotation.x = Math.PI / 2;
  // abfallende Rückenlehne
  const back = rbox(g, W * 0.62, 0.36, 0.12, 0.05, f, -W * 0.17, L + 0.4, -D / 2 + 0.07);
  back.rotation.z = -0.16;
  cyl(g, 0.075, 0.075, D - 0.16, mat.fabric(FABRIC[8]), -W / 2 + 0.32, L + 0.37, 0.04, 14).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) sph(g, 0.02, mat.metal(GOLD), -W / 2 + 0.1, L + 0.55, s * (D / 2 + 0.01), 10);
  return finish(g, { w: W, d: D, h: L + 0.68, top: L + 0.29 });
};

B.daybed = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  const W = 2.0, D = 0.95, P = 0.82;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (W / 2 - 0.03), z = sz * (D / 2 - 0.03);
    turnedLeg(g, P, 0.04, w, x, z);
    sph(g, 0.04, w, x, P + 0.03, z, 10);
  }
  for (const s of [-1, 1]) {
    box(g, 0.04, 0.05, D - 0.06, w, s * (W / 2 - 0.03), P - 0.05, 0);
    for (let i = 1; i < 6; i++) cyl(g, 0.01, 0.01, P - 0.4, w, s * (W / 2 - 0.03), (P + 0.33) / 2, -D / 2 + i * D / 6, 6);
  }
  box(g, W - 0.06, 0.05, 0.04, w, 0, P - 0.05, -D / 2 + 0.03);
  for (let i = 1; i < 12; i++) cyl(g, 0.01, 0.01, P - 0.4, w, -W / 2 + i * W / 12, (P + 0.33) / 2, -D / 2 + 0.03, 6);
  rbox(g, W - 0.04, 0.12, D - 0.04, 0.01, w, 0, 0.3, 0);
  rbox(g, W - 0.1, 0.16, D - 0.1, 0.05, mat.fabric({ id: 'bettweiss', hex: 0xf7f5f0, weave: true }), 0, 0.44, 0);
  const pink = mat.fabric(FABRIC[3]), sage = mat.fabric({ id: 'kissen-salbei', hex: 0xa9b99f, velvet: true }), boucle = mat.fabric(FABRIC[8]);
  [[-0.58, pink], [0, boucle], [0.58, sage]].forEach(([x, m]) => { const c = rbox(g, 0.5, 0.42, 0.14, 0.07, m, x, 0.72, -D / 2 + 0.16); c.rotation.x = -0.22; });
  rbox(g, 0.8, 0.03, 0.7, 0.015, mat.fabric({ id: 'plaid-rosa', hex: 0xe9c9c4, weave: true }), 0.55, 0.535, 0.08).rotation.y = 0.08;
  return finish(g, { w: W, d: D, h: P + 0.07, top: 0.52 });
};

B.secretary = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS);
  const leather = mat.fabric({ id: 'leder-gruen', hex: 0x24432f, leather: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.07, 0.1, 0.07, w, sx * 0.44, 0.05, sz * 0.21);
  rbox(g, 0.95, 0.62, 0.48, 0.01, w, 0, 0.41, 0);
  for (let i = 0; i < 2; i++) drawerFront(g, 0.87, 0.24, 0, 0.26 + i * 0.28, 0.245, w, hm);
  // Schreibfach: Rückwand mit Fächern, ausgeklappte Schreibplatte
  rbox(g, 0.95, 0.3, 0.48, 0.01, w, 0, 0.87, 0);
  box(g, 0.87, 0.24, 0.006, mat.matte(darken(v.hex, 0.55)), 0, 0.88, 0.243);
  for (let i = 0; i < 4; i++) drawerFront(g, 0.19, 0.08, -0.33 + i * 0.22, 0.82, 0.25, w, hm, 'knob');
  for (let i = 0; i < 5; i++) box(g, 0.012, 0.14, 0.03, w, -0.435 + i * 0.2175, 0.93, 0.25);
  rbox(g, 0.95, 0.03, 0.32, 0.008, w, 0, 0.73, 0.4);
  box(g, 0.8, 0.004, 0.26, leather, 0, 0.747, 0.4);
  for (const s of [-1, 1]) box(g, 0.05, 0.05, 0.3, w, s * 0.4, 0.69, 0.36);
  // Aufsatz mit Glastüren und Büchern
  const hz = -0.08, hd = 0.32;
  box(g, 0.9, 0.95, 0.02, w, 0, 1.495, hz - hd / 2 + 0.01);
  box(g, 0.86, 0.91, 0.004, mat.matte(darken(v.hex, 0.45)), 0, 1.495, hz - hd / 2 + 0.022);
  for (const s of [-1, 1]) box(g, 0.03, 0.95, hd, w, s * 0.435, 1.495, hz);
  rbox(g, 1.0, 0.06, hd + 0.06, 0.015, w, 0, 2.0, hz);
  const r = mulberry(17);
  for (let k = 0; k < 2; k++) {
    const y = 1.08 + k * 0.42;
    box(g, 0.84, 0.02, hd - 0.04, w, 0, y, hz + 0.01);
    let x = -0.38;
    while (x < 0.33) {
      const bw = 0.05 + r() * 0.04, bh = 0.24 + r() * 0.08;
      box(g, bw, bh, 0.2, mat.matte(BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)]), x + bw / 2, y + 0.01 + bh / 2, hz + 0.02);
      x += bw + 0.01 + (r() < 0.15 ? 0.08 : 0);
    }
  }
  const gl = mat.glass();
  for (const s of [-1, 1]) {
    box(g, 0.42, 0.87, 0.01, gl, s * 0.215, 1.495, hz + hd / 2 + 0.01);
    for (const [bw, bh, x, y] of [[0.42, 0.03, 0, 0.42], [0.42, 0.03, 0, -0.42], [0.03, 0.87, -0.195, 0], [0.03, 0.87, 0.195, 0], [0.42, 0.02, 0, 0]]) box(g, bw, bh, 0.02, w, s * 0.215 + x, 1.495 + y, hz + hd / 2 + 0.01);
    knob(g, hm, s * 0.03, 1.5, hz + hd / 2 + 0.03, 0.012);
  }
  return finish(g, { w: 1.0, d: 0.6, h: 2.03, top: 2.03 });
};

B.peacockChair = (v) => {
  const g = new THREE.Group(), rt = rattanMat(RATTAN[0]), f = mat.fabric(v);
  mesh(latheG('peacockbase', [[0, 0], [0.27, 0], [0.27, 0.02], [0.13, 0.18], [0.1, 0.24], [0.13, 0.3], [0.3, 0.42], [0, 0.42]], 18), rt, 0, 0, 0, g);
  cyl(g, 0.36, 0.33, 0.06, rt, 0, 0.45, 0, 20);
  tor(g, 0.36, 0.022, rt, 0, 0.48, 0, 6, 24);
  cyl(g, 0.32, 0.32, 0.08, f, 0, 0.52, 0.02, 18);
  // Armlehne rund um den hinteren Sitz
  const arm = tor(g, 0.36, 0.03, rt, 0, 0.66, 0, 6, 20, Math.PI); arm.rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) cyl(g, 0.025, 0.025, 0.18, rt, s * 0.36, 0.57, 0, 8);
  // fächerförmige Rückenlehne
  const sh = new THREE.Shape();
  sh.moveTo(-0.3, 0); sh.bezierCurveTo(-0.5, 0.25, -0.68, 0.55, -0.6, 0.82);
  sh.bezierCurveTo(-0.5, 1.12, 0.5, 1.12, 0.6, 0.82);
  sh.bezierCurveTo(0.68, 0.55, 0.5, 0.25, 0.3, 0); sh.lineTo(-0.3, 0);
  const fan = mesh(G('peacockfan', () => new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 10 })), rt, 0, 0.47, -0.3, g);
  fan.rotation.x = -0.14;
  const rim = mesh(G('peacockrim', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sh.getSpacedPoints(40).slice(0, -1).map((p) => new THREE.Vector3(p.x, p.y, 0)), true), 60, 0.02, 5, true)), rt, 0, 0.47, -0.27, g);
  rim.rotation.x = -0.14;
  const pil = rbox(g, 0.42, 0.38, 0.12, 0.06, f, 0, 0.78, -0.17); pil.rotation.x = -0.2;
  return finish(g, { w: 1.3, d: 0.8, h: 1.52, top: 0.56 });
};

B.bedBench = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), wd = mat.wood(DARK_WOOD), gold = mat.metal(GOLD);
  const W = 1.2, D = 0.42;
  legs4(g, W, D, 0.05, (x, z) => { turnedLeg(g, 0.34, 0.03, wd, x, z); cyl(g, 0.02, 0.024, 0.03, gold, x, 0.015, z, 10); });
  rbox(g, W, 0.06, D, 0.01, wd, 0, 0.33, 0);
  rbox(g, W + 0.02, 0.13, D + 0.02, 0.05, f, 0, 0.42, 0);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) sph(g, 0.012, f, -0.44 + i * 0.22 + r * 0.11 - 0.055, 0.485, -0.08 + r * 0.16, 8);
  scallops(g, 6, W - 0.08, 0.1, 0.02, f, 0.36, D / 2 + 0.005);
  return finish(g, { w: W + 0.02, d: D + 0.04, h: 0.49, top: 0.49 });
};

B.diningRound = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  cyl(g, 0.6, 0.6, 0.04, w, 0, 0.755, 0, 36);
  cyl(g, 0.52, 0.52, 0.08, w, 0, 0.695, 0, 28);
  mesh(latheG('roundpedestal', [[0.14, 0.08], [0.12, 0.14], [0.08, 0.18], [0.09, 0.3], [0.07, 0.45], [0.1, 0.56], [0.08, 0.62], [0.13, 0.66], [0, 0.66]], 16), w, 0, 0, 0, g);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    const foot = rbox(g, 0.42, 0.08, 0.1, 0.03, w, Math.cos(a) * 0.2, 0.06, Math.sin(a) * 0.2); foot.rotation.y = -a;
    sph(g, 0.045, w, Math.cos(a) * 0.4, 0.045, Math.sin(a) * 0.4, 10);
  }
  return finish(g, { w: 1.2, d: 1.2, h: 0.775, top: 0.775, tuckable: true });
};

B.chairBentwood = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  cyl(g, 0.205, 0.205, 0.012, caneMat(), 0, 0.462, 0, 22);
  tor(g, 0.21, 0.02, w, 0, 0.455, 0, 6, 24).rotation.x = Math.PI / 2;
  tor(g, 0.17, 0.009, w, 0, 0.2, 0, 5, 20).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    taperLeg(g, 0.45, 0.016, 0.014, w, s * 0.15, 0.13, 0.05);
    const rl = cyl(g, 0.016, 0.014, 0.74, w, s * 0.15, 0.37, -0.17, 10); rl.rotation.x = -0.06;
  }
  const loop = tor(g, 0.15, 0.016, w, 0, 0.73, -0.19, 6, 18, Math.PI); loop.scale.set(1, 1.2, 1); loop.rotation.x = -0.06;
  const inner = tor(g, 0.1, 0.009, w, 0, 0.68, -0.19, 5, 14, Math.PI); inner.scale.set(1, 1.15, 1); inner.rotation.x = -0.06;
  return finish(g, { w: 0.44, d: 0.48, h: 0.92, top: 0.47, chair: true });
};

B.mantel = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), mb = mat.marble('carrara', MARBLES[0].base, MARBLES[0].vein), dark = mat.matte(0x1c1917);
  const zb = -0.06;
  for (const s of [-1, 1]) {
    rbox(g, 0.24, 0.98, 0.26, 0.01, w, s * 0.58, 0.53, zb);
    rbox(g, 0.28, 0.05, 0.3, 0.01, w, s * 0.58, 0.07, zb);
    rbox(g, 0.28, 0.04, 0.3, 0.01, w, s * 0.58, 0.88, zb);
    box(g, 0.14, 0.7, 0.02, w, s * 0.58, 0.47, zb + 0.135);
  }
  rbox(g, 1.4, 0.2, 0.26, 0.01, w, 0, 0.98, zb);
  rbox(g, 1.56, 0.05, 0.36, 0.01, w, 0, 1.115, zb + 0.01);
  rbox(g, 0.2, 0.12, 0.02, 0.01, w, 0, 0.98, zb + 0.135);
  scallops(g, 5, 0.9, 0.09, 0.02, w, 0.88, zb + 0.12);
  box(g, 0.94, 0.86, 0.02, dark, 0, 0.45, zb - 0.11);
  for (const s of [-1, 1]) box(g, 0.02, 0.86, 0.22, dark, s * 0.47, 0.45, zb);
  rbox(g, 1.5, 0.04, 0.42, 0.01, mb, 0, 0.02, 0.0);
  const wax = mat.matte(0xf7f1e4);
  [[-0.22, 0.26], [-0.06, 0.38], [0.12, 0.2], [0.26, 0.3]].forEach(([x, h], i) => {
    cyl(g, 0.045, 0.045, h, wax, x, 0.04 + h / 2, zb - 0.02 + (i % 2) * 0.06, 14);
    flame(g, x, 0.04 + h + 0.015, zb - 0.02 + (i % 2) * 0.06, 1.4);
  });
  return finish(g, { w: 1.56, d: 0.42, h: 1.14, top: 1.14 });
};

B.tallboy = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS);
  legs4(g, 0.78, 0.46, 0.04, (x, z) => turnedLeg(g, 0.16, 0.028, w, x, z));
  rbox(g, 0.8, 1.08, 0.48, 0.01, w, 0, 0.7, 0);
  rbox(g, 0.86, 0.045, 0.52, 0.015, w, 0, 1.262, 0);
  scallops(g, 5, 0.76, 0.06, 0.02, w, 0.16, 0.23);
  drawerFront(g, 0.35, 0.16, -0.185, 1.12, 0.245, w, hm, 'knob');
  drawerFront(g, 0.35, 0.16, 0.185, 1.12, 0.245, w, hm, 'knob');
  for (let i = 0; i < 4; i++) drawerFront(g, 0.72, 0.19, 0, 0.29 + i * 0.21, 0.245, w, hm);
  return finish(g, { w: 0.86, d: 0.52, h: 1.285, top: 1.285 });
};

B.ladderShelf = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  const H = 1.78, Z0 = 0.2, Z1 = -0.18, tilt = Math.atan((Z0 - Z1) / H);
  for (const s of [-1, 1]) {
    const rail = box(g, 0.04, H / Math.cos(tilt), 0.035, w, s * 0.31, H / 2, (Z0 + Z1) / 2); rail.rotation.x = -tilt;
  }
  const zAt = (y) => Z0 - (y / H) * (Z0 - Z1);
  const shelves = [[0.32, 0.38], [0.72, 0.32], [1.1, 0.26], [1.46, 0.2]];
  for (const [y, d] of shelves) box(g, 0.58, 0.025, d, w, 0, y, zAt(y) - d / 2 + 0.03);
  // etwas Deko auf den Brettern
  const r = mulberry(5);
  let x = -0.24;
  for (let i = 0; i < 6; i++) { const bw = 0.03 + r() * 0.02, bh = 0.18 + r() * 0.06; box(g, bw, bh, 0.16, mat.matte(BOOK_COLORS[i + 1]), x, 0.735 + bh / 2, zAt(0.72) - 0.13); x += bw + 0.004; }
  const pot = mat.ceramic(COLORS[7]);
  cyl(g, 0.055, 0.045, 0.1, pot, 0.14, 1.52, zAt(1.46) - 0.07, 14);
  sph(g, 0.08, mat.matte(0x5b7f45), 0.14, 1.62, zAt(1.46) - 0.07, 10).scale.set(1, 0.8, 1);
  cyl(g, 0.14, 0.12, 0.2, rattanMat(RATTAN[0]), 0.08, 0.435, zAt(0.32) - 0.16, 16);
  box(g, 0.12, 0.08, 0.1, mat.ceramic(COLORS[2]), 0.16, 1.15, zAt(1.1) - 0.1);
  return finish(g, { w: 0.66, d: 0.46, h: H, top: 1.475 });
};

B.screen = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), fr = v.velvet ? mat.metal(GOLD) : mat.wood(DARK_WOOD);
  const PW = 0.5, PH = 1.62, a = 0.5;
  const panel = (x, z, ry) => {
    const p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = ry; g.add(p);
    for (const s of [-1, 1]) cyl(p, 0.018, 0.018, PH + 0.06, fr, s * (PW / 2 - 0.018), (PH + 0.06) / 2, 0, 8);
    box(p, PW - 0.04, 0.03, 0.03, fr, 0, 0.14, 0);
    box(p, PW - 0.06, PH - 0.2, 0.015, f, 0, 0.15 + (PH - 0.2) / 2, 0);
    halfDisc(p, PW / 2 - 0.03, 0.015, f, 0, PH - 0.05, 0, 14);
    tor(p, PW / 2 - 0.018, 0.016, fr, 0, PH - 0.05, 0, 6, 14, Math.PI);
    for (const s of [-1, 1]) sph(p, 0.025, fr, s * (PW / 2 - 0.018), PH + 0.07, 0, 8);
  };
  panel(0, -0.08, 0);
  panel(-PW / 2 - Math.cos(a) * PW / 2, -0.08 + Math.sin(a) * PW / 2, a);
  panel(PW / 2 + Math.cos(a) * PW / 2, -0.08 + Math.sin(a) * PW / 2, -a);
  return finish(g, { w: PW + 2 * Math.cos(a) * PW + 0.04, d: Math.sin(a) * PW + 0.12, h: PH + 0.1, top: null });
};

B.washstand = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), gold = mat.metal(GOLD), mb = mat.marble('carrara', MARBLES[0].base, MARBLES[0].vein);
  legs4(g, 0.86, 0.48, 0.03, (x, z) => turnedLeg(g, 0.82, 0.026, w, x, z));
  rbox(g, 0.84, 0.2, 0.46, 0.01, w, 0, 0.72, 0);
  drawerFront(g, 0.6, 0.13, 0, 0.72, 0.235, w, gold);
  box(g, 0.8, 0.02, 0.42, w, 0, 0.18, 0);
  scallops(g, 4, 0.76, 0.05, 0.02, w, 0.62, 0.225);
  rbox(g, 0.94, 0.04, 0.54, 0.01, mb, 0, 0.84, 0);
  rbox(g, 0.94, 0.16, 0.03, 0.01, mb, 0, 0.94, -0.255);
  mesh(latheG('basin', [[0, 0], [0.08, 0], [0.16, 0.05], [0.2, 0.13], [0.19, 0.13], [0.15, 0.06], [0.07, 0.025], [0, 0.025]], 24), mat.ceramic(COLORS[0]), 0, 0.86, 0.03, g);
  cyl(g, 0.014, 0.018, 0.26, gold, 0, 0.99, -0.2, 10);
  const sp = cyl(g, 0.011, 0.011, 0.16, gold, 0, 1.11, -0.13, 8); sp.rotation.x = Math.PI / 2;
  cyl(g, 0.009, 0.012, 0.04, gold, 0, 1.09, -0.055, 8);
  for (const s of [-1, 1]) { cyl(g, 0.01, 0.01, 0.05, gold, s * 0.09, 0.885, -0.2, 8); sph(g, 0.02, mat.ceramic(COLORS[0]), s * 0.09, 0.915, -0.2, 8); }
  // Seife & Handtuch
  rbox(g, 0.08, 0.025, 0.05, 0.01, mat.ceramic(COLORS[3]), 0.33, 0.873, 0.1);
  rbox(g, 0.3, 0.2, 0.03, 0.012, mat.fabric({ id: 'handtuch', hex: 0xf3ece2, weave: true }), 0, 0.6, 0.27);
  return finish(g, { w: 0.94, d: 0.6, h: 1.13, top: 0.86 });
};

B.blanketChest = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS);
  legs4(g, 1.0, 0.45, 0.05, (x, z) => sph(g, 0.045, w, x, 0.045, z, 10));
  rbox(g, 1.0, 0.34, 0.45, 0.01, w, 0, 0.25, 0);
  rbox(g, 1.04, 0.04, 0.49, 0.012, w, 0, 0.44, 0);
  for (const s of [-1, 1]) {
    rbox(g, 0.4, 0.22, 0.02, 0.008, w, s * 0.24, 0.25, 0.23);
    const h = tor(g, 0.04, 0.007, hm, s * 0.505, 0.33, 0, 5, 12, Math.PI); h.rotation.set(0, Math.PI / 2, Math.PI);
  }
  rbox(g, 0.05, 0.07, 0.01, 0.004, hm, 0, 0.38, 0.23);
  rbox(g, 0.98, 0.07, 0.44, 0.035, mat.fabric(FABRIC[9]), 0, 0.495, 0);
  return finish(g, { w: 1.04, d: 0.49, h: 0.53, top: 0.53 });
};

B.barCart = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), gl = mat.glass(0xe8f0ee, 0.35);
  const W = 0.8, D = 0.44;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.01, 0.01, 0.78, m, sx * W / 2, 0.47, sz * D / 2, 8);
  for (const y of [0.3, 0.78]) {
    box(g, W, 0.008, D, gl, 0, y, 0);
    for (const s of [-1, 1]) { box(g, W, 0.025, 0.01, m, 0, y + 0.008, s * D / 2); box(g, 0.01, 0.025, D, m, s * W / 2, y + 0.008, 0); }
  }
  for (const s of [-1, 1]) {
    tor(g, 0.12, 0.012, m, -W / 2, 0.12, s * (D / 2 + 0.03), 6, 22);
    cyl(g, 0.012, 0.012, 0.04, m, -W / 2, 0.12, s * (D / 2 + 0.01), 6).rotation.x = Math.PI / 2;
    sph(g, 0.03, mat.matte(0x222222), W / 2, 0.06, s * D / 2, 10);
  }
  const hb = cyl(g, 0.012, 0.012, D + 0.04, m, W / 2 + 0.08, 0.86, 0, 8); hb.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const a = cyl(g, 0.008, 0.008, 0.12, m, W / 2 + 0.04, 0.83, s * D / 2, 6); a.rotation.z = Math.PI / 2 - 0.5; }
  const bottle = latheG('bottle', [[0, 0], [0.04, 0], [0.042, 0.02], [0.042, 0.17], [0.03, 0.2], [0.014, 0.23], [0.014, 0.28], [0, 0.28]], 14);
  [[-0.28, -0.06, 0x2e5a3c], [-0.18, 0.06, 0x8a4a1c], [-0.08, -0.08, 0xd9e6e4]].forEach(([x, z, c]) => mesh(bottle, mat.glass(c, 0.7), x, 0.788, z, g));
  const wine = latheG('coupe', [[0, 0], [0.03, 0], [0.004, 0.01], [0.004, 0.08], [0.045, 0.1], [0.05, 0.115], [0.0, 0.1]], 14);
  for (const [x, z] of [[0.12, -0.05], [0.22, 0.04]]) mesh(wine, mat.glass(0xf2f6f5, 0.45), x, 0.788, z, g);
  cyl(g, 0.11, 0.11, 0.015, m, 0.15, 0.796, 0, 20);
  return finish(g, { w: W + 0.16, d: D + 0.1, h: 0.9, top: 0.79 });
};

B.coatStand = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    const f = rbox(g, 0.3, 0.05, 0.05, 0.02, w, Math.cos(a) * 0.14, 0.05, Math.sin(a) * 0.14); f.rotation.y = -a; f.rotation.z = 0;
    sph(g, 0.03, w, Math.cos(a) * 0.28, 0.03, Math.sin(a) * 0.28, 8);
  }
  mesh(latheG('coatpole', [[0.05, 0], [0.06, 0.06], [0.035, 0.12], [0.028, 0.5], [0.04, 0.6], [0.026, 0.7], [0.024, 1.6], [0.035, 1.66], [0.025, 1.72], [0.04, 1.78], [0, 1.82]], 12), w, 0, 0, 0, g);
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3, y = k % 2 ? 1.52 : 1.68;
    const hk = cyl(g, 0.01, 0.01, 0.16, hm, Math.cos(a) * 0.07, y, Math.sin(a) * 0.07, 6);
    hk.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
    sph(g, 0.017, hm, Math.cos(a) * 0.135, y + 0.06, Math.sin(a) * 0.135, 8);
  }
  // Strohhut am Haken
  const straw = mat.matte(0xdcc28c);
  const hat = new THREE.Group(); hat.position.set(0.17, 1.62, 0.06); hat.rotation.set(0.3, 0, -1.1); g.add(hat);
  cyl(hat, 0.19, 0.19, 0.008, straw, 0, 0, 0, 20);
  cyl(hat, 0.085, 0.095, 0.09, straw, 0, 0.045, 0, 16);
  cyl(hat, 0.097, 0.097, 0.025, mat.fabric(FABRIC[3]), 0, 0.02, 0, 16);
  return finish(g, { w: 0.62, d: 0.62, h: 1.82, top: null });
};

B.clubChair = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), wd = mat.wood(DARK_WOOD), hm = mat.metal(BRASS);
  legs4(g, 0.82, 0.78, 0.06, (x, z) => turnedLeg(g, 0.09, 0.03, wd, x, z));
  rbox(g, 0.86, 0.3, 0.84, 0.05, f, 0, 0.24, 0);
  rbox(g, 0.58, 0.13, 0.62, 0.05, f, 0, 0.44, 0.08);
  rbox(g, 0.86, 0.44, 0.22, 0.1, f, 0, 0.58, -0.31);
  for (const s of [-1, 1]) {
    rbox(g, 0.17, 0.3, 0.84, 0.08, f, s * 0.345, 0.52, 0);
    for (let i = 0; i < 7; i++) sph(g, 0.007, hm, s * 0.432, 0.42, -0.36 + i * 0.12, 6);
  }
  return finish(g, { w: 0.86, d: 0.84, h: 0.8, top: 0.5 });
};

// ---------------------------------------------------------------- Spiegel
B.mirrorFacet = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  const sx = 0.6 / 0.8, sy = 0.86 / 0.8;
  tor(g, 0.4, 0.014, m, 0, 0, 0.012, 8, 48).scale.set(sx, sy, 1);
  const facet = mesh(G('facetband', () => new THREE.CylinderGeometry(0.33, 0.395, 0.012, 40, 1, true).rotateX(Math.PI / 2)), mat.mirror(), 0, 0, 0.018, g);
  facet.scale.set(sx, sy, 1); facet.castShadow = false;
  mirrorSurface(g, G('facetglass', () => new THREE.CircleGeometry(0.335, 40)), 0.025, sx, sy);
  sph(g, 0.022, m, 0, 0.4 * sy + 0.025, 0.015, 10).scale.set(1.3, 1, 0.6);
  return finish(g, { w: 0.64, d: 0.04, h: 0.92, top: null, wallY: 1.55 });
};

B.mirrorWoodRect = (v) => {
  const g = new THREE.Group(), w = mat.wood(v);
  const W = 0.62, H = 0.92, F = 0.08;
  for (const [bw, bh, x, y] of [[W, F, 0, H / 2 - F / 2], [W, F, 0, -H / 2 + F / 2], [F, H, -W / 2 + F / 2, 0], [F, H, W / 2 - F / 2, 0]]) rbox(g, bw, bh, 0.045, 0.012, w, x, y, 0.0225);
  for (const [bw, bh, x, y] of [[W - 2 * F, 0.015, 0, H / 2 - F - 0.0075], [W - 2 * F, 0.015, 0, -H / 2 + F + 0.0075], [0.015, H - 2 * F, -W / 2 + F + 0.0075, 0], [0.015, H - 2 * F, W / 2 - F - 0.0075, 0]]) box(g, bw, bh, 0.03, mat.metal(GOLD), x, y, 0.02);
  box(g, W - 0.04, H - 0.04, 0.01, w, 0, 0, 0.005);
  mirrorSurface(g, G('rectglass62', () => new THREE.PlaneGeometry(W - 2 * F - 0.03, H - 2 * F - 0.03)), 0.014);
  return finish(g, { w: W, d: 0.05, h: H, top: null, wallY: 1.5 });
};

B.mirrorRattan = (v) => {
  const g = new THREE.Group(), rt = rattanMat(v);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const p = sph(g, 0.1, rt, Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0.012, 12);
    p.scale.set(0.85, 1.45, 0.12); p.rotation.z = a - Math.PI / 2;
  }
  tor(g, 0.215, 0.022, rt, 0, 0, 0.022, 6, 36);
  tor(g, 0.25, 0.01, rt, 0, 0, 0.02, 5, 36);
  mirrorSurface(g, G('rattanglass', () => new THREE.CircleGeometry(0.21, 36)), 0.024);
  return finish(g, { w: 0.92, d: 0.05, h: 0.92, top: null, wallY: 1.55 });
};

function wavyShape(hw, hh, amp, n = 96) {
  const s = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
    // Superellipse (abgerundetes Rechteck) + Wellen
    const k = 1 + amp * Math.sin(a * 9) + amp * 0.5 * Math.sin(a * 4 + 1);
    const x = Math.sign(c) * Math.pow(Math.abs(c), 0.6) * hw * k, y = Math.sign(sn) * Math.pow(Math.abs(sn), 0.6) * hh * k;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  return s;
}
B.mirrorWavy = (v) => {
  const g = new THREE.Group(), m = mat.ceramic(v);
  mesh(G('wavyframe', () => new THREE.ExtrudeGeometry(wavyShape(0.34, 0.5, 0.045), { depth: 0.025, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.008, bevelSegments: 2 })), m, 0, 0, 0.008, g);
  mirrorSurface(g, G('wavyglass', () => new THREE.ShapeGeometry(wavyShape(0.28, 0.44, 0.04))), 0.043);
  return finish(g, { w: 0.76, d: 0.05, h: 1.1, top: null, wallY: 1.5 });
};

B.mirrorFloorGold = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  const W = 0.8, H = 1.8, F = 0.09;
  const inner = new THREE.Group(); inner.position.set(0, 0.02, 0.24); inner.rotation.x = -0.09; g.add(inner);
  for (const [bw, bh, x, y] of [[W, F, 0, H - F / 2], [W, F, 0, F / 2], [F, H, -W / 2 + F / 2, H / 2], [F, H, W / 2 - F / 2, H / 2]]) rbox(inner, bw, bh, 0.05, 0.018, m, x, y, 0);
  for (const [bw, bh, x, y] of [[W - 2 * F, 0.02, 0, H - F], [W - 2 * F, 0.02, 0, F], [0.02, H - 2 * F, -W / 2 + F, H / 2], [0.02, H - 2 * F, W / 2 - F, H / 2]]) box(inner, bw, bh, 0.06, m, x, y, 0);
  for (const sx of [-1, 1]) for (const y of [F / 2, H - F / 2]) sph(inner, 0.04, m, sx * (W / 2 - F / 2), y, 0.03, 10).scale.set(1, 1, 0.45);
  const crest = halfDisc(inner, 0.2, 0.04, m, 0, H - 0.01, 0, 16); crest.scale.set(1.2, 0.55, 1);
  sph(inner, 0.04, m, 0, H + 0.12, 0.0, 10).scale.set(1, 1.2, 0.6);
  for (const s of [-1, 1]) tor(inner, 0.06, 0.012, m, s * 0.18, H + 0.03, 0.02, 6, 14, Math.PI * 1.3).rotation.z = s > 0 ? -0.6 : Math.PI;
  box(inner, W - 0.06, H - 0.06, 0.01, mat.matte(0x3a3530), 0, H / 2, -0.026);
  mirrorSurface(inner, G('floorglass', () => new THREE.PlaneGeometry(W - 2 * F - 0.02, H - 2 * F - 0.02)), 0.026).position.y = H / 2;
  const strut = cyl(g, 0.014, 0.014, 1.18, m, 0, 0.55, -0.06, 8); strut.rotation.x = 0.36;
  return finish(g, { w: W + 0.04, d: 0.62, h: H + 0.18, top: null });
};

// ---------------------------------------------------------------- Deko
B.peonies = (v) => {
  const g = new THREE.Group(), stem = mat.matte(0x4b7240);
  const outer = mat.fabric({ id: 'peony' + v.id, hex: v.hex, velvet: true }), inner = mat.fabric({ id: 'peonyin' + v.id, hex: lighten(v.hex, 0.45), velvet: true });
  // Porzellanvase mit blauem Chinoiserie-Dekor
  vase(g, 'bauch', cached('chinoiserie', () => new THREE.MeshPhysicalMaterial({ map: tex('chinoiserie', () => P.floral(256, { bg: [246, 246, 242], petal: '#2f4f9a', center: '#1f3570', leaf: '#4a68b0', n: 3, size: 1.2, seed: 33 }), 1), roughness: 0.2, clearcoat: 0.7, envMapIntensity: 0.6 })));
  for (const [i, p] of stems(g, 7, 0.24, 0.003, 0.2, stem, 0.05, 21).entries()) {
    sph(g, 0.055, outer, p.x * 1.2, p.y, p.z * 1.2, 12).scale.set(1, 0.7, 1);
    sph(g, 0.035, inner, p.x * 1.2, p.y + 0.025, p.z * 1.2, 10).scale.set(1, 0.8, 1);
    if (i % 2) { const leaf = sph(g, 0.03, stem, p.x * 0.9, p.y - 0.08, p.z * 0.9, 6); leaf.scale.set(1.8, 0.3, 0.9); leaf.rotation.y = i; }
  }
  return finish(g, { w: 0.38, d: 0.38, h: 0.52, top: null });
};

B.lavender = (v) => {
  const g = new THREE.Group(), m = mat.ceramic(v), stem = mat.matte(0x7c8f63), lav = mat.matte(0x8b72b8);
  vase(g, 'krug', m);
  tor(g, 0.05, 0.01, m, 0.07, 0.16, 0, 6, 16, Math.PI * 1.2).rotation.z = -1.2;
  const spike = cylG(0.006, 0.011, 0.08, 6);
  for (const p of stems(g, 16, 0.28, 0.003, 0.2, stem, 0.03, 13)) {
    const s = mesh(spike, lav, p.x * 1.1, p.y + 0.02, p.z * 1.1, g);
    s.rotation.z = -p.x * 2.2; s.rotation.x = p.z * 2.2;
  }
  return finish(g, { w: 0.24, d: 0.22, h: 0.52, top: null });
};

B.teaSet = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), gold = mat.metal(GOLD);
  const tray = cyl(g, 0.2, 0.2, 0.012, gold, 0, 0.006, 0, 28); tray.scale.set(1, 1, 0.68);
  tor(g, 0.2, 0.006, gold, 0, 0.014, 0, 5, 32).rotation.x = Math.PI / 2; g.children.at(-1).scale.set(1, 0.68, 1);
  mesh(latheG('teapot', [[0, 0], [0.045, 0], [0.07, 0.025], [0.075, 0.06], [0.06, 0.1], [0.035, 0.115], [0.036, 0.122], [0, 0.124]], 18), c, -0.08, 0.012, 0, g);
  sph(g, 0.012, gold, -0.08, 0.142, 0, 8);
  const sp = cyl(g, 0.007, 0.014, 0.08, c, -0.15, 0.08, 0, 8); sp.rotation.z = 0.8;
  tor(g, 0.032, 0.007, c, -0.005, 0.075, 0, 5, 12, Math.PI * 1.4).rotation.z = -Math.PI * 0.7;
  const cup = latheG('teacup', [[0, 0], [0.018, 0], [0.032, 0.03], [0.035, 0.045], [0.031, 0.045], [0.0, 0.01]], 14);
  for (const [x, z] of [[0.08, -0.05], [0.11, 0.05]]) {
    cyl(g, 0.05, 0.045, 0.006, c, x, 0.015, z, 18);
    mesh(cup, c, x, 0.018, z, g);
    tor(g, 0.034, 0.003, gold, x, 0.063, z, 4, 16).rotation.x = Math.PI / 2;
    tor(g, 0.012, 0.004, c, x + 0.037, 0.04, z, 4, 10, Math.PI * 1.3).rotation.z = -Math.PI * 0.65;
  }
  return finish(g, { w: 0.42, d: 0.28, h: 0.15, top: null });
};

B.fruitBowl = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v);
  mesh(latheG('fruitbowl', [[0, 0], [0.06, 0], [0.06, 0.012], [0.025, 0.03], [0.025, 0.055], [0.13, 0.085], [0.17, 0.12], [0.158, 0.122], [0.12, 0.095], [0, 0.075]], 22), c, 0, 0, 0, g);
  const fruit = [[0.035, 0xc22f35, 0.04, 0.02], [0.034, 0x9cbf45, -0.05, 0.03], [0.038, 0xf08a24, 0.0, -0.05], [0.033, 0xb83235, -0.06, -0.04], [0.036, 0xe9c440, 0.07, -0.04]];
  for (const [r, col, x, z] of fruit) sph(g, r, mat.shiny(col), x, 0.1 + r * 0.7, z, 12);
  const grape = mat.shiny(0x5a2e5e);
  for (let i = 0; i < 7; i++) sph(g, 0.014, grape, 0.03 + (i % 3) * 0.022, 0.15 + Math.floor(i / 3) * 0.018, 0.06 - Math.floor(i / 3) * 0.008, 8);
  return finish(g, { w: 0.34, d: 0.34, h: 0.2, top: null });
};

B.lantern = (v) => {
  const g = new THREE.Group(), m = mat.metal(v);
  rbox(g, 0.17, 0.02, 0.17, 0.006, m, 0, 0.01, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.006, 0.006, 0.24, m, sx * 0.075, 0.14, sz * 0.075, 6);
  box(g, 0.145, 0.24, 0.145, mat.glass(0xf2f6f4, 0.18), 0, 0.14, 0);
  rbox(g, 0.17, 0.015, 0.17, 0.005, m, 0, 0.265, 0);
  const roof = cyl(g, 0.004, 0.125, 0.07, m, 0, 0.307, 0, 4); roof.rotation.y = Math.PI / 4;
  sph(g, 0.012, m, 0, 0.345, 0, 8);
  tor(g, 0.025, 0.004, m, 0, 0.375, 0, 4, 14);
  cyl(g, 0.03, 0.03, 0.1, mat.matte(0xf7f1e4), 0, 0.07, 0, 14);
  flame(g, 0, 0.135, 0, 1.3);
  return finish(g, { w: 0.17, d: 0.17, h: 0.4, top: null });
};

B.jewelryBox = (v) => {
  const g = new THREE.Group(), f = mat.fabric(v), gold = mat.metal(GOLD), satin = mat.shiny(0xf3e6dc);
  legs4(g, 0.22, 0.15, 0.015, (x, z) => sph(g, 0.012, gold, x, 0.012, z, 8));
  rbox(g, 0.22, 0.08, 0.15, 0.012, f, 0, 0.064, 0);
  box(g, 0.2, 0.004, 0.13, satin, 0, 0.103, 0);
  box(g, 0.224, 0.006, 0.154, gold, 0, 0.1, 0);
  const lid = new THREE.Group(); lid.position.set(0, 0.104, -0.075); lid.rotation.x = -1.9; g.add(lid);
  rbox(lid, 0.22, 0.03, 0.15, 0.012, f, 0, 0.015, 0.075);
  box(lid, 0.16, 0.003, 0.1, mat.mirror(), 0, -0.001, 0.075);
  const pearl = tor(g, 0.05, 0.006, mat.shiny(0xf7f2ea), 0.02, 0.108, 0.01, 6, 24); pearl.rotation.x = Math.PI / 2;
  pearl.scale.set(1, 0.7, 1);
  tor(g, 0.012, 0.003, gold, -0.06, 0.11, 0.03, 4, 12).rotation.x = Math.PI / 2;
  sph(g, 0.007, mat.shiny(0xc2203a), -0.06, 0.116, 0.042, 8);
  return finish(g, { w: 0.24, d: 0.2, h: 0.22, top: null });
};

B.bust = (v) => {
  const g = new THREE.Group(), m = v.metal ? mat.metal(GOLD) : mat.shiny(v.hex), plinth = mat.marble('nero', MARBLES[1].base, MARBLES[1].vein);
  rbox(g, 0.15, 0.07, 0.15, 0.008, plinth, 0, 0.035, 0);
  cyl(g, 0.035, 0.05, 0.04, m, 0, 0.09, 0, 14);
  sph(g, 0.1, m, 0, 0.15, 0, 16).scale.set(1.3, 0.65, 0.7);
  cyl(g, 0.03, 0.035, 0.08, m, 0, 0.23, 0, 12);
  sph(g, 0.06, m, 0, 0.305, 0.005, 16).scale.set(0.88, 1.12, 1);
  sph(g, 0.038, m, 0, 0.33, -0.05, 10);
  sph(g, 0.012, m, 0, 0.3, 0.058, 8).scale.set(0.6, 1.3, 0.9);
  return finish(g, { w: 0.26, d: 0.18, h: 0.37, top: null });
};

B.typewriter = (v) => {
  const g = new THREE.Group(), body = mat.shiny(v.hex), black = mat.shiny(0x1c1c1c), chrome = mat.metal(METAL[3]);
  rbox(g, 0.32, 0.07, 0.26, 0.02, body, 0, 0.045, 0.0);
  rbox(g, 0.32, 0.07, 0.11, 0.025, body, 0, 0.1, -0.075);
  legs4(g, 0.28, 0.22, 0.02, (x, z) => cyl(g, 0.01, 0.01, 0.012, black, x, 0.006, z, 8));
  const keys = mat.canvasTex('typekeys', () => canvas2d(128, 64, (x) => {
    x.fillStyle = '#2a2624'; x.fillRect(0, 0, 128, 64);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 10 - (r === 3 ? 4 : 0); i++) {
      x.fillStyle = '#efe8da'; x.beginPath(); x.arc(9 + i * 12 + r * 3 + (r === 3 ? 30 : 0), 9 + r * 15, 4.5, 0, 6.3); x.fill();
      x.strokeStyle = '#8a8a8a'; x.lineWidth = 1; x.stroke();
    }
  }), { roughness: 0.4 });
  const kb = mesh(new THREE.PlaneGeometry(0.28, 0.13), keys, 0, 0.085, 0.055, g); kb.rotation.x = -Math.PI / 2 + 0.35;
  box(g, 0.14, 0.008, 0.015, black, 0, 0.065, 0.12);
  const roll = cyl(g, 0.025, 0.025, 0.36, black, 0, 0.16, -0.08, 14); roll.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const kn = cyl(g, 0.02, 0.02, 0.02, chrome, s * 0.19, 0.16, -0.08, 12); kn.rotation.z = Math.PI / 2; }
  const lever = cyl(g, 0.005, 0.005, 0.1, chrome, -0.2, 0.18, -0.03, 6); lever.rotation.x = Math.PI / 2 - 0.3;
  const paper = mesh(G('typepaper', () => new THREE.PlaneGeometry(0.2, 0.2)), mat.canvasTex('typepaper', () => canvas2d(64, 64, (x) => {
    x.fillStyle = '#fbf8f1'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#6a6a6a';
    for (let i = 0; i < 6; i++) x.fillRect(8, 40 + i * 4, 30 + (i * 13) % 20, 1.5);
  }), { side: THREE.DoubleSide }), 0, 0.27, -0.11, g);
  paper.rotation.x = -0.25;
  return finish(g, { w: 0.42, d: 0.28, h: 0.37, top: null });
};

B.hourglass = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), sand = mat.matte(0xd9b77a);
  cyl(g, 0.065, 0.065, 0.016, w, 0, 0.008, 0, 18);
  cyl(g, 0.065, 0.065, 0.016, w, 0, 0.204, 0, 18);
  for (let k = 0; k < 3; k++) { const a = k * 2.094; cyl(g, 0.006, 0.006, 0.18, w, Math.cos(a) * 0.052, 0.106, Math.sin(a) * 0.052, 6); }
  mesh(latheG('hourglass', [[0, 0], [0.038, 0], [0.042, 0.02], [0.036, 0.065], [0.006, 0.09], [0.036, 0.115], [0.042, 0.16], [0.038, 0.18], [0, 0.18]], 16), mat.glass(0xf0f6f6, 0.3), 0, 0.016, 0, g);
  cyl(g, 0.004, 0.036, 0.04, sand, 0, 0.036, 0, 14);
  cyl(g, 0.03, 0.006, 0.025, sand, 0, 0.12, 0, 14);
  return finish(g, { w: 0.13, d: 0.13, h: 0.212, top: null });
};

B.gramophone = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), brass = cached('brass-ds', () => new THREE.MeshStandardMaterial({ color: BRASS.hex, metalness: 1, roughness: 0.3, envMapIntensity: 1.1, side: THREE.DoubleSide }));
  rbox(g, 0.3, 0.13, 0.3, 0.01, w, 0, 0.065, 0);
  box(g, 0.31, 0.015, 0.31, w, 0, 0.005, 0);
  cyl(g, 0.12, 0.12, 0.01, mat.fabric({ id: 'filz-gruen', hex: 0x24432f, velvet: true }), 0, 0.135, 0.02, 24);
  cyl(g, 0.11, 0.11, 0.004, mat.shiny(0x111111), 0, 0.142, 0.02, 24);
  cyl(g, 0.035, 0.035, 0.005, mat.matte(0xb5202e), 0, 0.143, 0.02, 14);
  const crank = cyl(g, 0.006, 0.006, 0.08, brass, 0.17, 0.07, 0.04, 6); crank.rotation.z = Math.PI / 2;
  sph(g, 0.012, w, 0.21, 0.07, 0.04, 8);
  cyl(g, 0.012, 0.016, 0.1, brass, 0.1, 0.18, -0.1, 10);
  const arm = cyl(g, 0.008, 0.008, 0.14, brass, 0.06, 0.2, -0.04, 8); arm.rotation.set(0.9, 0, 0.5);
  const horn = mesh(latheG('horn', [[0.014, 0], [0.018, 0.08], [0.03, 0.17], [0.06, 0.24], [0.12, 0.29], [0.18, 0.31]], 18), brass, 0.1, 0.22, -0.1, g);
  horn.rotation.set(1.0, 0, 0.2);
  return finish(g, { w: 0.4, d: 0.5, h: 0.62, top: null });
};

B.crystalCandle = (v) => {
  const g = new THREE.Group(), m = mat.metal(v), crystal = mat.glass(0xffffff, 0.55);
  mesh(latheG('crystalstick', [[0, 0], [0.065, 0], [0.065, 0.012], [0.02, 0.04], [0.016, 0.1], [0.03, 0.13], [0.014, 0.16], [0.014, 0.24], [0.025, 0.26], [0, 0.26]], 16), m, 0, 0, 0, g);
  cyl(g, 0.065, 0.06, 0.008, crystal, 0, 0.262, 0, 18);
  const drop = G('crystaldrop', () => new THREE.OctahedronGeometry(0.011));
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    mesh(drop, crystal, Math.cos(a) * 0.058, 0.235, Math.sin(a) * 0.058, g).scale.set(1, 1.9, 1);
    cyl(g, 0.0012, 0.0012, 0.012, m, Math.cos(a) * 0.058, 0.256, Math.sin(a) * 0.058, 4);
  }
  cyl(g, 0.012, 0.012, 0.2, mat.matte(0xf7f1e4), 0, 0.366, 0, 10);
  flame(g, 0, 0.481, 0);
  return finish(g, { w: 0.14, d: 0.14, h: 0.5, top: null });
};

B.driedFlowers = (v) => {
  const g = new THREE.Group(), stem = mat.matte(0xa58f62);
  const b = vase(g, 'amphore', mat.ceramic(v)); b.scale.setScalar(0.75);
  const tails = mat.matte(0xf1e6d0), statice = mat.matte(0xd99aa8), seeds = mat.matte(0xc9a55a);
  const tops = stems(g, 12, 0.3, 0.003, 0.24, stem, 0.035, 31);
  tops.forEach((p, i) => {
    const q = [p.x * 1.15, p.y, p.z * 1.15];
    if (i % 3 === 0) sph(g, 0.018, tails, ...q, 8).scale.set(1, 1.8, 1);
    else if (i % 3 === 1) sph(g, 0.025, statice, ...q, 8).scale.set(1.2, 0.5, 1.2);
    else mesh(cylG(0.012, 0.004, 0.06, 6), seeds, q[0], q[1] + 0.02, q[2], g);
  });
  return finish(g, { w: 0.28, d: 0.28, h: 0.58, top: null });
};

B.cakeStand = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), gold = mat.metal(GOLD);
  cyl(g, 0.006, 0.006, 0.36, gold, 0, 0.18, 0, 8);
  tor(g, 0.022, 0.004, gold, 0, 0.385, 0, 4, 14);
  const macs = [0xf2b8c6, 0xbfe0cf, 0xcdb9e2, 0xf3df9a, 0xf6efe4].map((h) => mat.matte(h));
  const mac = cylG(0.02, 0.02, 0.018, 12);
  [[0.15, 0.01, 6], [0.11, 0.14, 5], [0.075, 0.26, 3]].forEach(([r, y, n], t) => {
    cyl(g, r, r * 0.6, 0.012, c, 0, y + 0.006, 0, 24);
    tor(g, r, 0.004, gold, 0, y + 0.012, 0, 4, 28).rotation.x = Math.PI / 2;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t;
      mesh(mac, macs[(i + t) % macs.length], Math.cos(a) * (r - 0.035), y + 0.022, Math.sin(a) * (r - 0.035), g);
    }
  });
  return finish(g, { w: 0.3, d: 0.3, h: 0.4, top: null });
};

// Wanddeko (Ursprung: Mitte, Rückseite an der Wand)
B.wallPlates = (v) => {
  const g = new THREE.Group(), c = mat.ceramic(v), white = mat.ceramic(COLORS[0]), gold = mat.metal(GOLD);
  const decals = ['rosa', 'blau', 'salbei'].map((k, i) => mat.canvasTex('plate-' + k, () => P.floral(128, {
    bg: [250, 246, 240], petal: ['#d97b8f', '#7d9fd6', '#e8a3ac'][i], center: '#f2c45a', leaf: '#7fa36a', n: 2, size: 1.3, seed: 5 + i,
  }), { roughness: 0.3 }));
  [[0, 0, 0.15], [-0.25, 0.13, 0.095], [0.25, 0.13, 0.095], [-0.23, -0.15, 0.08], [0.23, -0.15, 0.08]].forEach(([x, y, r], i) => {
    const p = cyl(g, r, r * 0.9, 0.014, c, x, y, 0.007, 24); p.rotation.x = Math.PI / 2;
    mesh(G('platedisc' + r, () => new THREE.CircleGeometry(r * 0.72, 24)), i === 0 ? white : decals[i % 3], x, y, 0.0145, g);
    if (i === 0) mesh(G('platedisc' + r * 0.6, () => new THREE.CircleGeometry(r * 0.6, 24)), decals[0], x, y, 0.0148, g);
    tor(g, r * 0.73, 0.0025, gold, x, y, 0.0145, 4, 28);
  });
  return finish(g, { w: 0.68, d: 0.03, h: 0.52, top: null, wallY: 1.6 });
};

B.macrame = (v) => {
  const g = new THREE.Group(), wd = mat.wood(WOOD[0]);
  const m = cached('macrame-' + v.id + v.hex, () => new THREE.MeshStandardMaterial({ color: v.hex, roughness: 1, alphaTest: 0.5, side: THREE.DoubleSide,
    map: tex('macrame', () => canvas2d(128, 256, (x) => {
      x.clearRect(0, 0, 128, 256);
      const N = 14, end = (i) => 200 + 50 * (1 - Math.abs((i + 0.5) / N - 0.5) * 2);
      for (let i = 0; i < N; i++) {
        const cx = 6 + i * (116 / (N - 1));
        x.strokeStyle = '#d8d2c8'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx, end(i)); x.stroke();
        x.strokeStyle = '#ffffff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx - 1, 0); x.lineTo(cx - 1, end(i)); x.stroke();
      }
      x.fillStyle = '#f4f0ea';
      for (let r = 0; r < 9; r++) {
        const y = 12 + r * 18, off = r % 2 ? 0 : 8.5;
        const w = Math.abs(4 - r) * 9;               // Rautenform: Knoten außen, innen frei
        for (let i = 0; i < 7; i++) {
          const kx = 6 + off + i * 17;
          if (Math.abs(kx - 64) < 60 - w * 0.2 && (r < 2 || r > 6 || Math.abs(kx - 64) > 50 - w)) { x.beginPath(); x.ellipse(kx, y, 7, 5, 0, 0, 6.3); x.fill(); }
        }
      }
      for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(64 + (i - 1.5) * 14, 175 + Math.abs(i - 1.5) * -6, 6, 6, 0, 0, 6.3); x.fill(); }
    }), 1) }));
  const rodL = 0.62;
  cyl(g, 0.014, 0.014, rodL, wd, 0, 0.4, 0.03, 10).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    sph(g, 0.02, wd, s * (rodL / 2 + 0.01), 0.4, 0.03, 8);
    const str = cyl(g, 0.003, 0.003, 0.36, mat.matte(v.hex), s * 0.14, 0.53, 0.025, 4); str.rotation.z = s * 1.0;
  }
  mesh(G('macrameplane', () => new THREE.PlaneGeometry(0.5, 0.86)), m, 0, -0.03, 0.03, g).castShadow = false;
  return finish(g, { w: 0.66, d: 0.05, h: 1.0, top: null, wallY: 1.55 });
};

const HERBS = [
  ['Rosa canina', (x) => { x.strokeStyle = '#6b7a4a'; x.lineWidth = 2; x.beginPath(); x.moveTo(64, 150); x.quadraticCurveTo(58, 90, 66, 40); x.stroke();
    x.fillStyle = '#7f8f5a'; for (const [lx, ly, a] of [[52, 110, -0.8], [76, 90, 0.8], [54, 72, -0.7]]) { x.beginPath(); x.ellipse(lx, ly, 10, 5, a, 0, 6.3); x.fill(); }
    x.fillStyle = '#d98b9a'; for (let i = 0; i < 5; i++) { const a = i * 1.257; x.beginPath(); x.ellipse(66 + Math.cos(a) * 9, 40 + Math.sin(a) * 9, 8, 6, a, 0, 6.3); x.fill(); }
    x.fillStyle = '#e8c35a'; x.beginPath(); x.arc(66, 40, 4, 0, 6.3); x.fill(); }],
  ['Lavandula', (x) => { x.strokeStyle = '#7b8a62'; x.lineWidth = 1.5;
    for (const dx of [-14, 0, 14]) { x.beginPath(); x.moveTo(64, 155); x.quadraticCurveTo(64 + dx * 0.5, 100, 64 + dx, 50); x.stroke();
      x.fillStyle = '#8b72b8'; for (let k = 0; k < 7; k++) { x.beginPath(); x.ellipse(64 + dx + (k % 2 ? 2 : -2), 30 + k * 4, 3, 2.4, 0, 0, 6.3); x.fill(); } } }],
  ['Filix mas', (x) => { x.strokeStyle = '#4f6b3a'; x.lineWidth = 2; x.beginPath(); x.moveTo(64, 155); x.quadraticCurveTo(60, 90, 64, 25); x.stroke();
    x.fillStyle = '#5f7f45'; for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { x.save(); x.translate(63 + i * 0.2, 145 - i * 11); x.rotate(s * 1.1); x.beginPath(); x.ellipse(0, -10 + i * 0.4, 3, 12 - i * 0.8, 0, 0, 6.3); x.fill(); x.restore(); } }],
];
B.herbarium = (v) => {
  const g = new THREE.Group(), fm = v.metal ? mat.metal(v) : mat.wood(v);
  HERBS.forEach(([label, draw], i) => {
    const x = (i - 1) * 0.27;
    rbox(g, 0.23, 0.31, 0.025, 0.006, fm, x, 0, 0.0125);
    const pic = mat.canvasTex('herb-' + i, () => canvas2d(128, 176, (c) => {
      c.fillStyle = '#efe6d0'; c.fillRect(0, 0, 128, 176); draw(c);
      c.fillStyle = '#4a3f33'; c.font = 'italic 12px Georgia, serif'; c.textAlign = 'center'; c.fillText(label, 64, 168);
    }));
    mesh(G('herbpaper', () => new THREE.PlaneGeometry(0.19, 0.27)), pic, x, 0, 0.026, g);
  });
  return finish(g, { w: 0.78, d: 0.03, h: 0.31, top: null, wallY: 1.6 });
};

B.wallShelf = (v) => {
  const g = new THREE.Group(), w = mat.wood(v), hm = mat.metal(BRASS);
  rbox(g, 0.82, 0.03, 0.2, 0.008, w, 0, 0.085, 0.1);
  box(g, 0.78, 0.07, 0.015, w, 0, 0.04, 0.0075);
  const br = G('shelfbracket', () => new THREE.CylinderGeometry(0.15, 0.15, 0.022, 10, 1, false, Math.PI * 1.5, Math.PI / 2).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) mesh(br, w, s * 0.3, 0.07, 0, g);
  for (const x of [-0.15, 0, 0.15]) { cyl(g, 0.006, 0.006, 0.05, hm, x, 0.02, 0.035, 6).rotation.x = Math.PI / 2; sph(g, 0.012, hm, x, 0.02, 0.062, 8); }
  return finish(g, { w: 0.82, d: 0.2, h: 0.2, top: 0.1, wallY: 1.4 });
};

// ================================================================ TÜREN (Innentüren mit Zarge, Bekleidung und Türblatt)
// Ursprung = Mitte unten in der Maueröffnung, mittig in der Wand; Wandebene x/y, Normale ±z.
// o.width = lichte Breite, o.top = Höhe der Öffnung, o.depth = Wandstärke.
// Das Türblatt liegt in der Gruppe 'doorLeaf' (Ursprung = Drehachse an der Bandseite bei x = −w/2 + 0,02).
export const DOOR = [
  { id: 'weiss', name: 'Weiß lackiert', hex: 0xf3f1ea },
  { id: 'creme', name: 'Cremeweiß', hex: 0xebe1cb },
  { id: 'rose', name: 'Rosé', hex: 0xe0b3b2 },
  { id: 'salbei', name: 'Salbeigrün', hex: 0xa7b89f },
  { id: 'hellblau', name: 'Hellblau', hex: 0xb6c9d8 },
  { id: 'eiche', name: 'Eiche hell', hex: 0xc49a6c, tone: [196, 154, 108] },
  { id: 'nussbaum', name: 'Nussbaum dunkel', hex: 0x4c3324, tone: [92, 60, 40] },
  { id: 'schwarz', name: 'Schwarz', hex: 0x1f1f21 },
  { id: 'bordeaux', name: 'Bordeaux', hex: 0x5e1f2b },
  { id: 'dunkelgruen', name: 'Dunkelgrün', hex: 0x2b4638 },
];
const doorMat = (v) => cached('door-' + v.id, () => (v.tone
  ? new THREE.MeshStandardMaterial({ map: tex('doorveneer-' + v.id, () => P.veneer(256, { tone: v.tone, seed: 57 })), roughness: 0.42, envMapIntensity: 0.55 })
  : new THREE.MeshPhysicalMaterial({ color: v.hex, roughness: 0.36, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.6 })));
const crystalMat = () => cached('crystal', () => new THREE.MeshPhysicalMaterial({ color: 0xf2f6f8, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.6, clearcoat: 1, envMapIntensity: 2.2, flatShading: true }));
const keyholeMat = () => mat.matte(0x0d0b0a);
// geätztes Glas: matt mit klaren Ornamenten (Rand, Ecken, Medaillon)
const etchedMat = () => cached('etched', () => new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 1.2, side: THREE.DoubleSide,
  map: tex('etched', () => canvas2d(256, 512, (x, w, h) => {
    x.fillStyle = 'rgba(236,240,242,0.82)'; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-out';
    x.strokeStyle = 'rgba(0,0,0,0.85)'; x.fillStyle = 'rgba(0,0,0,0.85)'; x.lineWidth = 3;
    x.strokeRect(14, 14, w - 28, h - 28); x.lineWidth = 1.5; x.strokeRect(22, 22, w - 44, h - 44);
    const curl = (cx, cy, sx, sy) => { x.save(); x.translate(cx, cy); x.scale(sx, sy); x.lineWidth = 2.5;
      x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(30, 0, 44, 16, 38, 34); x.bezierCurveTo(34, 46, 18, 44, 20, 32); x.stroke();
      x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(0, 30, 16, 44, 34, 38); x.stroke();
      x.beginPath(); x.ellipse(10, 10, 5, 9, -0.8, 0, 6.3); x.fill(); x.restore(); };
    curl(26, 26, 1, 1); curl(w - 26, 26, -1, 1); curl(26, h - 26, 1, -1); curl(w - 26, h - 26, -1, -1);
    // Medaillon mit Blüte und Ranken
    const cx = w / 2, cy = h * 0.42;
    x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy, 70, 96, 0, 0, 6.3); x.stroke();
    x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx, cy, 62, 88, 0, 0, 6.3); x.stroke();
    for (let k = 0; k < 8; k++) { x.save(); x.translate(cx, cy); x.rotate(k * Math.PI / 4); x.beginPath(); x.ellipse(0, -22, 9, 20, 0, 0, 6.3); x.fill(); x.restore(); }
    x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(236,240,242,0.82)'; x.beginPath(); x.arc(cx, cy, 8, 0, 6.3); x.fill();
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.85)';
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(cx + s * (28 + k * 3), cy + 50 + k * 12, 4, 9, s * (0.6 + k * 0.15), 0, 6.3); x.fill(); x.beginPath(); x.ellipse(cx + s * (28 + k * 3), cy - 50 - k * 12, 4, 9, -s * (0.6 + k * 0.15), 0, 6.3); x.fill(); }
    // Blattranke unten
    x.lineWidth = 2; x.beginPath(); x.moveTo(cx, h - 40); x.bezierCurveTo(cx - 60, h - 70, cx - 70, h - 120, cx - 30, h - 140); x.moveTo(cx, h - 40); x.bezierCurveTo(cx + 60, h - 70, cx + 70, h - 120, cx + 30, h - 140); x.stroke();
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * (20 + k * 8), h - 50 - k * 16, 3.5, 8, s * 0.9, 0, 6.3); x.fill(); }
  })) }));

// Umriss eines Felds r = {x0, y0, x1, y1, arch} um d nach innen versetzt; arch: 'round' Rundbogen, 'seg' Segmentbogen (Stich r.rise)
function outline(r, d = 0, path = new THREE.Shape()) {
  const x0 = r.x0 + d, x1 = r.x1 - d, y0 = r.y0 + d, y1 = r.y1 - d, cx = (r.x0 + r.x1) / 2, hw = (r.x1 - r.x0) / 2;
  path.moveTo(x0, y0); path.lineTo(x1, y0);
  if (r.arch === 'round') {
    const cy = r.y1 - hw;
    path.lineTo(x1, cy); path.absarc(cx, cy, hw - d, 0, Math.PI, false);
  } else if (r.arch === 'seg') {
    const rise = r.rise ?? hw * 0.35, R = (hw * hw + rise * rise) / (2 * rise), cy = r.y1 - R, Rd = R - d;
    const a0 = Math.acos(Math.min(1, (x1 - cx) / Rd));
    path.lineTo(x1, cy + Rd * Math.sin(a0)); path.absarc(cx, cy, Rd, a0, Math.PI - a0, false);
  } else { path.lineTo(x1, y1); path.lineTo(x0, y1); }
  path.lineTo(x0, y0);
  return path;
}
// Extrusion mittig um z = 0, Gesamtdicke t (inkl. Fase); Fasenbreite bs, Fasentiefe bt
function ext(shape, t, bs = 0, bt = bs, seg = 2, curve = 20) {
  const depth = Math.max(0.0005, t - 2 * bt);
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bs > 0, bevelSize: bs, bevelThickness: bt, bevelSegments: seg, curveSegments: curve }).translate(0, 0, -depth / 2);
}
// U-förmige Bekleidung (Streifen zwischen Abstand a und b von der Öffnungskante), unten offen
function uShape(w, top, a, b, bev) {
  const s = new THREE.Shape(), A = a + bev, Bb = b - bev;
  s.moveTo(-w / 2 - Bb, bev); s.lineTo(-w / 2 - Bb, top + Bb); s.lineTo(w / 2 + Bb, top + Bb); s.lineTo(w / 2 + Bb, bev);
  s.lineTo(w / 2 + A, bev); s.lineTo(w / 2 + A, top + A); s.lineTo(-w / 2 - A, top + A); s.lineTo(-w / 2 - A, bev); s.lineTo(-w / 2 - Bb, bev);
  return s;
}
// alle Meshes einer Gruppe nach Material zu wenigen Meshes zusammenfassen (Transformationen eingebacken)
function bakeGroup(src) {
  src.updateMatrixWorld(true);
  const lists = new Map();
  src.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    g.applyMatrix4(o.matrixWorld);
    if (o.matrixWorld.determinant() < 0) {     // gespiegelt: Dreiecke umdrehen
      for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let c = 0; c < a.itemSize; c++) { const t = a.array[(i + 1) * a.itemSize + c]; a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c]; a.array[(i + 2) * a.itemSize + c] = t; }
    }
    if (!lists.has(o.material)) lists.set(o.material, []);
    lists.get(o.material).push(g);
  });
  const out = [];
  for (const [m, geos] of lists) {
    const me = new THREE.Mesh(mergeGeometries(geos), m);
    me.castShadow = !m.transparent; me.receiveShadow = true;
    out.push(me);
  }
  return out;
}
// geschnitzte Rosette (Blüte) auf einer Fläche bei z, nach +z
function rosette(p, m, x, y, z, r, petals = 8) {
  sph(p, r * 0.32, m, x, y, z + r * 0.12, 10).scale.set(1, 1, 0.7);
  for (let k = 0; k < petals; k++) {
    const a = k / petals * Math.PI * 2;
    const pe = sph(p, r * 0.36, m, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, z, 8);
    pe.scale.set(1.25, 0.7, 0.45); pe.rotation.z = a;
  }
}
// erhabene Füllung (Kassette mit schräger Abplattung)
function raisedPanel(p, m, f, t = 0.026, slope = 0.03) { mesh(ext(outline(f, slope - 0.006), t, slope, 0.006, 1), m, 0, 0, 0, p); }
// profilierte Leiste rings um ein Feld (wächst um bw nach außen), ragt um proud über die Blattfläche
function moulding(p, m, f, bw, T, proud = 0.007) { const b = Math.min(0.006, bw / 2.5); const s = outline(f, -bw + b); s.holes.push(outline(f, -b, new THREE.Path())); mesh(ext(s, T + proud * 2, b, b, 3), m, 0, 0, 0, p); }
// innenliegender Ring (z.B. Glashalteleiste / Goldlinie) von Feldkante bis bw nach innen
function innerRing(p, m, f, bw, t, b = 0.003) { const s = outline(f, -0.003 + b); s.holes.push(outline(f, bw - b, new THREE.Path())); mesh(ext(s, t, b, b, 2), m, 0, 0, 0, p); }
function glassPane(p, f, gm) { mesh(ext(outline(f, -0.006), 0.006, 0), gm, 0, 0, 0, p).castShadow = false; }

function handleSet(lc, type, hm, x, y, T) {
  const hg = new THREE.Group(); hg.position.set(x, y, T / 2);
  const rz = (o) => { o.rotation.x = Math.PI / 2; return o; };
  const lever = (z, len = 0.125, r = 0.0085) => {
    rz(cyl(hg, r, r * 1.1, z, hm, 0, 0, z / 2, 10));
    sph(hg, r * 1.25, hm, 0, 0, z, 10);
    const bar = cyl(hg, r * 0.9, r * 1.05, len, hm, -len / 2, 0, z, 10); bar.rotation.z = Math.PI / 2;
    sph(hg, r * 1.35, hm, -len, 0, z, 10).scale.set(1.3, 0.9, 0.9);
  };
  const keyhole = (yy, zz) => { box(hg, 0.005, 0.009, 0.002, keyholeMat(), 0, yy + 0.003, zz); cyl(hg, 0.0045, 0.0045, 0.002, keyholeMat(), 0, yy + 0.008, zz, 8).rotation.x = Math.PI / 2; };
  if (type === 'lever' || type === 'knob' || type === 'glass') {
    rz(cyl(hg, 0.027, 0.03, 0.008, hm, 0, 0, 0.004, 24));
    rz(cyl(hg, 0.019, 0.022, 0.008, hm, 0, 0, 0.011, 20));
    if (type === 'lever') lever(0.058);
    else if (type === 'knob') { rz(cyl(hg, 0.008, 0.011, 0.04, hm, 0, 0, 0.034, 10)); sph(hg, 0.026, hm, 0, 0, 0.068, 16).scale.set(1, 1, 0.85); }
    else { rz(cyl(hg, 0.008, 0.011, 0.035, hm, 0, 0, 0.032, 10)); sph(hg, 0.03, crystalMat(), 0, 0, 0.072, 8); sph(hg, 0.01, hm, 0, 0, 0.044, 8); }
    rz(cyl(hg, 0.016, 0.019, 0.006, hm, 0, -0.1, 0.003, 18)); keyhole(-0.1, 0.0065);
  } else if (type === 'langschild' || type === 'baroque' || type === 'iron') {
    const s = new THREE.Shape(), n = 40, H = type === 'iron' ? 0.24 : 0.27;
    const hw = (t) => (type === 'iron' ? 0.023 : type === 'baroque' ? 0.021 + 0.009 * Math.cos(t * Math.PI * 5) ** 2 : 0.022 + 0.004 * Math.cos(t * Math.PI * 3));
    for (let i = 0; i <= n; i++) { const t = i / n - 0.5; s[i ? 'lineTo' : 'moveTo'](hw(t), t * H); }
    s.absarc(0, H / 2, hw(0.5), 0, Math.PI, false);
    for (let i = n; i >= 0; i--) { const t = i / n - 0.5; s.lineTo(-hw(t), t * H); }
    s.absarc(0, -H / 2, hw(-0.5), Math.PI, Math.PI * 2, false);
    mesh(ext(s, 0.007, 0.002, 0.002, 1, 12), hm, 0, -0.035, 0.0035, hg);
    if (type === 'baroque') { sph(hg, 0.008, hm, 0, -0.035 + H / 2 + 0.012, 0.006, 8); sph(hg, 0.008, hm, 0, -0.035 - H / 2 - 0.012, 0.006, 8); }
    rz(cyl(hg, 0.014, 0.016, 0.006, hm, 0, 0, 0.009, 14));
    lever(0.058, type === 'iron' ? 0.115 : 0.13, type === 'iron' ? 0.008 : 0.0085);
    keyhole(-0.12, 0.0075);
  } else if (type === 'modern') {
    rbox(hg, 0.052, 0.052, 0.008, 0.003, hm, 0, 0, 0.004);
    box(hg, 0.016, 0.016, 0.05, hm, 0, 0, 0.033);
    rbox(hg, 0.135, 0.018, 0.014, 0.004, hm, -0.06, 0, 0.062);
    rbox(hg, 0.04, 0.04, 0.006, 0.003, hm, 0, -0.1, 0.003); box(hg, 0.012, 0.004, 0.002, keyholeMat(), 0, -0.1, 0.0065);
  } else if (type === 'push') {
    rbox(hg, 0.1, 0.34, 0.004, 0.0018, hm, 0, 0.1, 0.002);
  }
  lc.add(hg);
  const back = hg.clone(); back.position.z = -T / 2; back.scale.z = -1; lc.add(back);
}

// Bekleidung (beidseitig) + Zarge + ggf. Sockelklötze, Eckrosetten, Verdachung
function doorFrame(g, m, w, top, d, cas, T) {
  const J = 0.022;
  // Zarge (Futter in der Laibung) mit Anschlag
  box(g, J, top, d, m, -w / 2 + J / 2, top / 2, 0); box(g, J, top, d, m, w / 2 - J / 2, top / 2, 0); box(g, w, J, d, m, 0, top - J / 2, 0);
  for (const x of [-w / 2 + J + 0.006, w / 2 - J - 0.006]) box(g, 0.012, top - J, 0.012, m, x, (top - J) / 2, -T / 2 - 0.006);
  box(g, w - 2 * J, 0.012, 0.012, m, 0, top - J - 0.006, -T / 2 - 0.006);
  const f = new THREE.Group(); f.position.z = d / 2;
  const layer = (a, b, t, bev, seg = 2) => mesh(ext(uShape(w, top, a, b, bev), t, bev, bev, seg), m, 0, 0, t / 2, f);
  let cw = 0.08, crownH = 0;
  if (cas.type === 'flat') { cw = 0.065; layer(0, cw, 0.014, 0.002); }
  else if (cas.type === 'rustic') {
    cw = 0.1; layer(0, cw, 0.022, 0.005);
    rbox(f, w + 2 * cw + 0.12, 0.13, 0.03, 0.006, m, 0, top + cw + 0.065, 0.015); crownH = 0.13;
  } else if (cas.type === 'classic') {
    cw = 0.08; layer(0, cw, 0.016, 0.003); layer(0, 0.028, 0.025, 0.007, 3); layer(0.064, cw, 0.024, 0.006, 3);
  } else {      // 'altbau' / 'barock': breit, mehrfach profiliert
    cw = 0.095; layer(0, cw, 0.018, 0.003); layer(0, 0.03, 0.028, 0.008, 3); layer(0.04, 0.046, 0.024, 0.0025, 2); layer(0.07, cw, 0.036, 0.01, 3);
  }
  const W = w + 2 * cw;
  if (cas.plinth) for (const s of [-1, 1]) {
    rbox(f, cw + 0.012, 0.24, 0.042, 0.006, m, s * (w / 2 + cw / 2), 0.12, 0.021);
    rbox(f, cw + 0.004, 0.02, 0.046, 0.006, m, s * (w / 2 + cw / 2), 0.235, 0.023);
  }
  if (cas.corners) for (const s of [-1, 1]) {
    const x = s * (w / 2 + cw / 2), y = top + cw / 2;
    rbox(f, cw + 0.006, cw + 0.006, 0.04, 0.005, m, x, y, 0.02);
    tor(f, cw * 0.32, 0.006, m, x, y, 0.04, 8, 24);
    rosette(f, cas.gild ? mat.metal(GOLD) : m, x, y, 0.04, cw * 0.32);
  }
  if (cas.crown) {
    const y0 = top + cw, gm = cas.gild ? mat.metal(GOLD) : m;
    box(f, W + 0.02, 0.15, 0.024, m, 0, y0 + 0.075, 0.012);                          // Fries
    if (cas.crown === 'barock') { rosette(f, gm, 0, y0 + 0.075, 0.024, 0.045, 10); for (const s of [-1, 1]) { const c = tor(f, 0.035, 0.007, gm, s * 0.11, y0 + 0.075, 0.026, 6, 20, Math.PI * 1.3); c.rotation.z = s > 0 ? Math.PI * 0.85 : -Math.PI * 0.15; c.scale.set(s, 1, 1); const c2 = tor(f, 0.022, 0.006, gm, s * 0.19, y0 + 0.075, 0.026, 6, 16, Math.PI * 1.3); c2.rotation.z = s > 0 ? -Math.PI * 0.15 : Math.PI * 0.85; } }
    rbox(f, W + 0.04, 0.024, 0.034, 0.008, m, 0, y0 + 0.16, 0.017);                // Perlstab
    for (let x = -W / 2 - 0.01; x <= W / 2 + 0.011; x += 0.04) box(f, 0.022, 0.026, 0.042, m, x, y0 + 0.185, 0.021);   // Zahnschnitt
    rbox(f, W + 0.1, 0.032, 0.056, 0.01, m, 0, y0 + 0.214, 0.028);
    rbox(f, W + 0.14, 0.036, 0.072, 0.012, m, 0, y0 + 0.246, 0.036);
    rbox(f, W + 0.15, 0.014, 0.078, 0.006, m, 0, y0 + 0.268, 0.039);
    crownH = 0.275;
    if (cas.crown === 'barock') {       // Segmentgiebel mit Muschel
      const hw = W / 2 + 0.06, rise = 0.2, R = (hw * hw + rise * rise) / (2 * rise), cy = y0 + 0.275 - R + rise, a0 = Math.asin(hw / R);
      const s = new THREE.Shape(); s.absarc(0, cy, R, Math.PI / 2 - a0, Math.PI / 2 + a0, false); s.absarc(0, cy, R - 0.07, Math.PI / 2 + a0, Math.PI / 2 - a0, true);
      mesh(ext(s, 0.06, 0.012, 0.01, 3, 40), m, 0, 0, 0.03, f);
      const shell = new THREE.Group(); shell.position.set(0, y0 + 0.285, 0.03); f.add(shell);
      for (let k = 0; k < 11; k++) { const a = (k / 10 - 0.5) * 2.4, r = cyl(shell, 0.008, 0.004, 0.13, gm, Math.sin(a) * 0.065, Math.cos(a) * 0.065, 0.01, 6); r.rotation.z = -a; }
      halfDisc(shell, 0.14, 0.012, m, 0, 0, 0, 24);
      sph(shell, 0.022, gm, 0, 0.004, 0.012, 10).scale.set(1.4, 0.8, 0.6);
      crownH = 0.275 + rise + 0.04;
    }
  }
  g.add(f);
  const b = f.clone(); b.position.z = -d / 2; b.scale.z = -1; g.add(b);
  return { cw, crownH };
}

function fitsch(lc, hm, x, top, T, n = 2) {
  const ys = n === 3 ? [0.28, top * 0.5, top - 0.32] : [0.28, top - 0.32];
  for (const y of ys) {
    cyl(lc, 0.009, 0.009, 0.13, hm, x, y, T / 2 - 0.002, 12);
    for (const s of [-1, 1]) { sph(lc, 0.009, hm, x, y + s * 0.065, T / 2 - 0.002, 10); cyl(lc, 0.0035, 0.0075, 0.018, hm, x, y + s * 0.078, T / 2 - 0.002, 8).rotation.z = s > 0 ? 0 : Math.PI; }
  }
}

const DOOR_STYLES = {};
function doorBuilder(style) {
  return (v, o = {}) => {
    const w = o.width ?? 0.9, top = o.top ?? 2.1, d = o.depth ?? 0.12, T = 0.04, S = DOOR_STYLES[style];
    const hv = S.metal || BRASS, m = doorMat(v), hm = mat.metal({ ...hv, id: hv.id + '-satin', rough: Math.max(0.38, hv.rough ?? 0.3) });
    const hx = -w / 2 + 0.02;
    const L = { x0: -w / 2 + 0.025, x1: w / 2 - 0.025, y0: 0.008, y1: top - 0.025 };
    const frame = new THREE.Group(), lc = new THREE.Group();
    const { cw, crownH } = doorFrame(frame, m, w, top, d, S.casing, T);
    S.leaf(lc, { w, top, T, L, m, hm, hx, v });
    if (S.hinges !== 0) fitsch(lc, hm, hx + 0.004, top, T, S.hinges || 2);
    const hy = S.handleY ?? 1.05;
    handleSet(lc, S.handle, hm, L.x1 - 0.062, hy, T);
    const g = new THREE.Group();
    for (const me of bakeGroup(frame)) g.add(me);
    const leaf = new THREE.Group(); leaf.name = 'doorLeaf'; leaf.position.x = hx;
    for (const me of bakeGroup(lc)) { me.geometry.translate(-hx, 0, 0); leaf.add(me); }
    g.add(leaf);
    return finish(g, { w: w + 2 * cw + (crownH ? 0.15 : 0), h: top + cw + crownH, d: d + 0.08, top: null, door: { width: w, top, depth: d, hinge: hx } });
  };
}
// Feldaufteilung: Fries/Rahmen
const STILE = 0.115, RAIL_T = 0.115, RAIL_B = 0.21;
const colsOf = (L, n, mid = 0.1) => { const x0 = L.x0 + STILE, x1 = L.x1 - STILE, cwid = (x1 - x0 - mid * (n - 1)) / n; return Array.from({ length: n }, (_, i) => [x0 + i * (cwid + mid), x0 + i * (cwid + mid) + cwid]); };
function slabWith(lc, c, fields, b = 0.005) {
  const s = outline(c.L, b);
  for (const f of fields) s.holes.push(outline(f, -b, new THREE.Path()));
  mesh(ext(s, c.T, b, b, 2), c.m, 0, 0, 0, lc);
}

DOOR_STYLES.altbau = { casing: { type: 'altbau', plinth: true, crown: 'altbau' }, handle: 'langschild', hinges: 2,
  leaf(lc, c) {
    const { L, m, T } = c, F = [];
    for (const [x0, x1] of colsOf(L, 2)) { F.push({ x0, x1, y0: L.y0 + RAIL_B, y1: 0.93 }, { x0, x1, y0: 1.12, y1: L.y1 - RAIL_T }); }
    slabWith(lc, c, F);
    for (const f of F) { raisedPanel(lc, m, f); moulding(lc, m, f, 0.02, T); }
  } };
DOOR_STYLES.panel2 = { casing: { type: 'classic' }, handle: 'lever',
  leaf(lc, c) {
    const { L, m, T } = c, [[x0, x1]] = colsOf(L, 1);
    const F = [{ x0, x1, y0: L.y0 + RAIL_B, y1: 0.95 }, { x0, x1, y0: 1.13, y1: L.y1 - RAIL_T }];
    slabWith(lc, c, F);
    for (const f of F) { raisedPanel(lc, m, f, 0.024, 0.04); innerRing(lc, m, f, 0.012, T - 0.004, 0.004); }
  } };
DOOR_STYLES.muntin = { casing: { type: 'classic', plinth: true }, handle: 'lever',
  leaf(lc, c) {
    const { L, m, T } = c, [[x0, x1]] = colsOf(L, 1, 0);
    const lo = { x0, x1, y0: L.y0 + RAIL_B, y1: 0.9 }, gl = { x0, x1, y0: 1.08, y1: L.y1 - RAIL_T };
    slabWith(lc, c, [lo, gl]);
    raisedPanel(lc, m, lo); moulding(lc, m, lo, 0.014, T, 0.005);
    glassPane(lc, gl, mat.glass(0xe4f0f2, 0.22));
    innerRing(lc, m, gl, 0.014, 0.032);
    const ix0 = x0 + 0.014, ix1 = x1 - 0.014, iy0 = gl.y0 + 0.014, iy1 = gl.y1 - 0.014;
    for (let i = 1; i < 2; i++) rbox(lc, 0.022, iy1 - iy0, 0.028, 0.006, m, ix0 + (ix1 - ix0) * i / 2, (iy0 + iy1) / 2, 0);
    for (let i = 1; i < 4; i++) rbox(lc, ix1 - ix0, 0.022, 0.028, 0.006, m, (ix0 + ix1) / 2, iy0 + (iy1 - iy0) * i / 4, 0);
  } };
DOOR_STYLES.etched = { casing: { type: 'classic', plinth: true, corners: true }, handle: 'langschild', metal: GOLD, hinges: 3,
  leaf(lc, c) {
    const { L, m, T } = c, x0 = L.x0 + 0.105, x1 = L.x1 - 0.105;
    const gl = { x0, x1, y0: L.y0 + 0.24, y1: L.y1 - 0.12 };
    slabWith(lc, c, [gl]);
    moulding(lc, m, gl, 0.018, T);
    mesh(ext(outline(gl, -0.006), 0.006, 0), etchedMat(), 0, 0, 0, lc).castShadow = false;
    // UV der Glasfläche auf 0..1 bringen (Ornament genau einmal)
    const geo = lc.children[lc.children.length - 1].geometry, uv = geo.attributes.uv, pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - gl.x0) / (gl.x1 - gl.x0), (pos.getY(i) - gl.y0) / (gl.y1 - gl.y0));
    innerRing(lc, m, gl, 0.012, 0.03);
  } };
DOOR_STYLES.plank = { casing: { type: 'rustic' }, handle: 'iron', metal: BLACKM, hinges: 0,
  leaf(lc, c) {
    const { L, m, T, hm } = c, n = 6, bw = (L.x1 - L.x0) / n, H = L.y1 - L.y0;
    for (let i = 0; i < n; i++) rbox(lc, bw - 0.002, H, T * 0.8, 0.007, m, L.x0 + bw * (i + 0.5), L.y0 + H / 2, 0);
    // Rückseite: Querleisten und Strebe (Z)
    const zb = -T * 0.4 - 0.012, ly = [L.y0 + 0.28, L.y1 - 0.28], lw = L.x1 - L.x0 - 0.1;
    for (const y of ly) rbox(lc, lw, 0.12, 0.024, 0.006, m, 0, y, zb);
    const dy = ly[1] - ly[0] - 0.12, dx = lw - 0.12, len = Math.hypot(dx, dy);
    rbox(lc, 0.11, len, 0.022, 0.006, m, 0, (ly[0] + ly[1]) / 2, zb).rotation.z = -Math.atan2(dx, dy);   // Strebe steigt von der Bandseite auf
    // Vorderseite: geschmiedete Langbänder mit Nagelköpfen
    for (const y of ly) {
      rbox(lc, 0.5, 0.036, 0.006, 0.002, hm, L.x0 + 0.25, y, T * 0.4 + 0.003);
      cyl(lc, 0.03, 0.03, 0.006, hm, L.x0 + 0.5, y, T * 0.4 + 0.003, 16).rotation.x = Math.PI / 2;
      for (const x of [0.08, 0.2, 0.33, 0.48]) sph(lc, 0.006, hm, L.x0 + x + (x > 0.4 ? 0.02 : 0), y, T * 0.4 + 0.006, 6);
      cyl(lc, 0.011, 0.011, 0.11, hm, c.hx - 0.004, y, T * 0.4 + 0.004, 10);
    }
  } };
DOOR_STYLES.louvre = { casing: { type: 'classic' }, handle: 'knob', handleY: 1.04,
  leaf(lc, c) {
    const { L, m, T } = c, [[x0, x1]] = colsOf(L, 1);
    const F = [{ x0, x1, y0: L.y0 + RAIL_B, y1: 0.95 }, { x0, x1, y0: 1.13, y1: L.y1 - RAIL_T }];
    slabWith(lc, c, F);
    for (const f of F) {
      innerRing(lc, m, f, 0.01, T - 0.006);
      for (let y = f.y0 + 0.03; y < f.y1 - 0.02; y += 0.034) box(lc, f.x1 - f.x0 + 0.004, 0.042, 0.007, m, (f.x0 + f.x1) / 2, y, 0).rotation.x = 0.75;
    }
  } };
DOOR_STYLES.arch = { casing: { type: 'altbau', plinth: true, corners: true }, handle: 'glass', hinges: 2,
  leaf(lc, c) {
    const { L, m, T } = c, [[x0, x1]] = colsOf(L, 1);
    const lo = { x0, x1, y0: L.y0 + RAIL_B, y1: 0.93 }, up = { x0, x1, y0: 1.13, y1: L.y1 - RAIL_T, arch: 'round' };
    slabWith(lc, c, [lo, up]);
    for (const f of [lo, up]) { raisedPanel(lc, m, f); moulding(lc, m, f, 0.02, T); }
    // Fächer-Ornament im Bogen (beidseitig) und Rosetten in den Zwickeln
    const R = (x1 - x0) / 2, cy = up.y1 - R;
    for (const s of [-1, 1]) {
      const zf = s * 0.013, fan = new THREE.Group(); fan.position.set(0, cy, zf); if (s < 0) fan.scale.z = -1; lc.add(fan);
      for (let k = 0; k < 9; k++) { const a = (k / 8) * Math.PI * 0.9 + Math.PI * 0.05, r = cyl(fan, 0.009, 0.004, R * 0.62, m, Math.cos(a) * R * 0.42, Math.sin(a) * R * 0.42, 0.004, 6); r.rotation.z = a - Math.PI / 2; }
      halfDisc(fan, R * 0.13, 0.016, m, 0, 0, 0.002, 16);
      sph(fan, R * 0.06, m, 0, R * 0.02, 0.01, 10);
      for (const sx of [-1, 1]) { const rg = new THREE.Group(); rg.position.set(sx * (x1 - 0.03), L.y1 - 0.06, s * T / 2); if (s < 0) rg.scale.z = -1; lc.add(rg); rosette(rg, m, 0, 0, 0, 0.026, 6); }
      // Blattranke auf der unteren Füllung
      const rk = new THREE.Group(); rk.position.set(0, (lo.y0 + lo.y1) / 2, s * 0.013); if (s < 0) rk.scale.z = -1; lc.add(rk);
      rosette(rk, m, 0, 0, 0, 0.04);
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const l = sph(rk, 0.018, m, sx * (0.06 + k * 0.045), Math.sin(k * 1.4) * 0.02, 0, 8); l.scale.set(1.6, 0.6, 0.35); l.rotation.z = sx * (0.4 - k * 0.5); }
    }
  } };
DOOR_STYLES.baroque = { casing: { type: 'barock', plinth: true, corners: true, crown: 'barock', gild: true }, handle: 'baroque', metal: GOLD, hinges: 3,
  leaf(lc, c) {
    const { L, m, T } = c, gold = mat.metal(GOLD), [[x0, x1]] = colsOf(L, 1);
    const lo = { x0, x1, y0: L.y0 + RAIL_B, y1: 0.86 }, mid = { x0, x1, y0: 1.06, y1: L.y1 - RAIL_T - 0.36, arch: 'seg', rise: 0.09 }, tp = { x0, x1, y0: L.y1 - RAIL_T - 0.26, y1: L.y1 - RAIL_T };
    slabWith(lc, c, [lo, mid, tp]);
    for (const f of [lo, mid, tp]) { raisedPanel(lc, m, f, 0.026, 0.035); moulding(lc, m, f, 0.022, T, 0.008); }
    for (const s of [-1, 1]) {
      const side = new THREE.Group(); side.position.z = s * 0.013; if (s < 0) side.scale.z = -1; lc.add(side);
      // Goldlinien auf den Feldern
      for (const f of [lo, mid]) innerRing(side, gold, { ...f, x0: f.x0 + 0.055, x1: f.x1 - 0.055, y0: f.y0 + 0.055, y1: f.y1 - 0.055, rise: f.rise ? f.rise * 0.9 : undefined }, 0.006, 0.004, 0.0015);
      // Kartusche im oberen Feld, Rosetten auf dem Mittelfeld
      const cy = (tp.y0 + tp.y1) / 2;
      rosette(side, gold, 0, cy, 0.002, 0.045, 10);
      for (const sx of [-1, 1]) { const cu = tor(side, 0.04, 0.007, gold, sx * 0.1, cy, 0.002, 6, 20, Math.PI * 1.4); cu.rotation.z = sx > 0 ? Math.PI * 0.8 : -Math.PI * 0.2; cu.scale.x = sx; const cu2 = tor(side, 0.025, 0.006, gold, sx * 0.18, cy + 0.01, 0.002, 6, 16, Math.PI * 1.4); cu2.rotation.z = sx > 0 ? -Math.PI * 0.2 : Math.PI * 0.8; }
      const my = (mid.y0 + mid.y1) / 2 - 0.03;
      rosette(side, m, 0, my, 0.002, 0.07, 12); tor(side, 0.075, 0.006, gold, 0, my, 0.002, 6, 32);
      for (const sy of [-1, 1]) { const lf = sph(side, 0.03, m, 0, my + sy * 0.15, 0.0, 8); lf.scale.set(0.5, 1.6, 0.3); }
      rosette(side, gold, 0, (lo.y0 + lo.y1) / 2, 0.002, 0.04, 8);
    }
  } };
DOOR_STYLES.modern = { casing: { type: 'flat' }, handle: 'modern', metal: BLACKM, hinges: 0,
  leaf(lc, c) {
    const { L, m, T, hm } = c;
    rbox(lc, L.x1 - L.x0, L.y1 - L.y0, T, 0.004, m, (L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2, 0);
    for (const y of [0.3, c.top - 0.35]) rbox(lc, 0.022, 0.1, 0.012, 0.003, hm, c.hx + 0.004, y, T / 2 - 0.003);
  } };
DOOR_STYLES.swing = { casing: { type: 'classic', plinth: true }, handle: 'push', hinges: 0,
  leaf(lc, c) {
    const { L, m, T, hm } = c, R = 0.17, cy = 1.52;
    const s = outline(L, 0.005); const hole = new THREE.Path(); hole.absarc(0, cy, R + 0.005, 0, Math.PI * 2, true); s.holes.push(hole);
    mesh(ext(s, T, 0.005, 0.005, 2, 40), m, 0, 0, 0, lc);
    cyl(lc, R + 0.004, R + 0.004, 0.006, mat.glass(0xe4f0f2, 0.22), 0, cy, 0, 40).rotation.x = Math.PI / 2;
    for (const z of [-1, 1]) {
      tor(lc, R + 0.004, 0.012, hm, 0, cy, z * (T / 2 + 0.002), 10, 48);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; sph(lc, 0.0045, hm, Math.cos(a) * (R + 0.004), cy + Math.sin(a) * (R + 0.004), z * (T / 2 + 0.013), 6); }
      rbox(lc, L.x1 - L.x0 - 0.04, 0.22, 0.004, 0.0015, hm, 0, L.y0 + 0.13, z * (T / 2 + 0.002));
    }
  } };
B.doorAltbau = doorBuilder('altbau');
B.doorPanel2 = doorBuilder('panel2');
B.doorMuntin = doorBuilder('muntin');
B.doorEtched = doorBuilder('etched');
B.doorPlank = doorBuilder('plank');
B.doorLouvre = doorBuilder('louvre');
B.doorArch = doorBuilder('arch');
B.doorBaroque = doorBuilder('baroque');
B.doorModern = doorBuilder('modern');
B.doorSwing = doorBuilder('swing');

export const BUILDERS = B;
export const VARIANTS = { WOOD, FABRIC, PATTERNED, METAL, COLORS, GLASS, FLOWERS, PASTEL, SHADES, MARBLES, RATTAN, SEAGRASS, DOOR };

// kleiner deterministischer Zufall
function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Bausteine für die Erweiterungs-Module (models-*.js)
export const H = {
  THREE, mat, cached, tex, G, rboxG, boxG, cylG, sphG, latheG, torG, superLatheG, superDiscG, shellBackG, halfDiscG,
  mesh, rbox, box, cyl, sph, tor, halfDisc, scallops, turnedLeg, taperLeg, legs4, knob, handle, drawerFront, finish,
  mirrorSurface, canvas2d, mulberry, lighten, darken, flame, shade, shadeMat, crystalMat, rattanMat, caneMat, bedding, curtainPanel, tubShell, clawFoot, tubTap, waterMat, bakeGroup,
  BOOK_COLORS, BRASS, GOLD, BLACKM, DARK_WOOD, WHITE,
};
