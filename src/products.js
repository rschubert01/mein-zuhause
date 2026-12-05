// Produktkatalog (mehrere hundert Artikel). Böden & Wände sind Flächenbeläge, alles andere sind 3D-Objekte.
//   kind 'floor' | 'wall'  → Einheit Viertel bzw. Wand, perPack Einheiten pro Packung
//   kind 'object'          → place: 'floor' | 'top' | 'wall' | 'rug' | 'curtain' | 'rod', variants = Farbauswahl
import * as THREE from 'three';
import * as P from './patterns.js';
import { BUILDERS as B, VARIANTS as V, CURTAIN_FABRICS, rugBuilder, ARTWORKS } from './models.js';
import { L, PAPER, ENAMEL } from './models-lights.js';
import { BA, TOWELS } from './models-bath.js';
import { LV, KNIT, TV_FRAMES } from './models-living.js';
import { DK, MOTIFS, GEMS } from './models-deko.js';
import * as PL from './models-palettes.js';
import { patternsFor } from './models-fabrics.js';
import { MODERN_PRODUCTS } from './models-modern.js';
import { ART_PRODUCTS } from './models-art.js';
import { EXTRA_PRODUCTS } from './models-extra.js';
import { SORTIMENT_PRODUCTS, extendVariants } from './models-sortiment.js';
import { KUNST_PRODUCTS, RUG_PRODUCTS, extendRugs } from './models-kunst.js';

const rgb = P.rgb;
export const PRODUCTS = [];
const add = (p) => { PRODUCTS.push(p); return p; };

// ---------------------------------------------------------------- Farbpaletten pro Produkt
// Jedes Produkt bekommt eine eigene, passende Auswahl (nicht überall dieselbe Liste).
// Varianten-IDs bleiben stabil (Spielstand-Schlüssel „Produkt:Variante“).
const lib = (...lists) => Object.fromEntries(lists.flat().map((v) => [v.id, v]));
const picker = (L) => (...ids) => ids.map((id) => { if (!L[id]) throw new Error('Variante fehlt: ' + id); return L[id]; });
const WD = picker(lib(V.WOOD)), FB = picker(lib(V.FABRIC, V.PATTERNED)), MT = picker(lib(V.METAL)), CE = picker(lib(V.COLORS)), GL = picker(lib(V.GLASS));
const FL = picker(lib(V.FLOWERS)), PA = picker(lib(V.PASTEL)), RT = picker(lib(V.RATTAN)), SG = picker(lib(V.SEAGRASS)), MB = picker(lib(V.MARBLES)), SH = picker(lib(V.SHADES));
// Kuratiert: nur diese alten IDs behalten (Rest → p.legacy für alte Spielstände), dazu eigene neue Töne; keine automatischen Ergänzungen
const cur = (old, keep, add = []) => {
  const out = [...keep.map((id) => { const v = old.find((x) => x.id === id); if (!v) throw new Error('Variante fehlt: ' + id); return v; }), ...add];
  out.legacy = old.filter((v) => !keep.includes(v.id)); out.curated = true;
  return out;
};
const MW = picker(lib(V.METAL.filter((m) => m.id !== 'weiss' && m.id !== 'schwarz'), V.WOOD.filter((w) => w.id !== 'schwarz')));   // Rahmen: Metall oder Holz
// Holz
const W_DARK = WD('nussbaum', 'mahagoni', 'raeuchereiche', 'kirsche', 'ebenholz', 'eiche', 'teak', 'schwarz', 'dunkelgruen', 'nachtblau', 'bordeaux', 'petrol', 'creme', 'weiss', 'salbei', 'altrosa');
const W_LAND = WD('eiche', 'kiefer', 'esche', 'gekalkt', 'nussbaum', 'kirsche', 'mahagoni', 'weiss', 'creme', 'salbei', 'taubenblau', 'mint', 'grau', 'altrosa', 'dunkelgruen', 'schwarz');
const W_ROM = WD('weiss', 'creme', 'puder', 'altrosa', 'lavendel', 'mint', 'salbei', 'taubenblau', 'eiche', 'gekalkt', 'nussbaum', 'mahagoni', 'kirsche', 'schwarz', 'dunkelgruen');
const W_MOD = WD('eiche', 'esche', 'teak', 'nussbaum', 'raeuchereiche', 'schwarz', 'weiss', 'grau', 'oliv', 'senf', 'petrol', 'salbei', 'altrosa', 'creme', 'mahagoni', 'dunkelgruen');
const W_KITCHEN = WD('eiche', 'salbei', 'weiss', 'creme', 'kiefer', 'mint', 'taubenblau', 'nachtblau', 'dunkelgruen', 'grau', 'schwarz', 'altrosa', 'bordeaux', 'nussbaum', 'mahagoni');
const W_SMALL = WD('eiche', 'nussbaum', 'mahagoni', 'schwarz', 'kirsche', 'ebenholz', 'teak', 'raeuchereiche');
// Stoffe
const F_VELVET = FB('gruen', 'bordeaux', 'altrosa', 'rosa', 'senf', 'nachtblau', 'smaragd', 'petrol', 'pflaume', 'terrakotta', 'samt-salbei', 'lavendel', 'rost', 'mauve', 'samt-creme', 'samt-schwarz', 'oliv', 'eisblau', 'koralle', 'aubergine');
const F_LEATHER = FB('cognac', 'lederschwarz', 'dunkelbraun', 'ochsenblut', 'karamell', 'ledergruen', 'lederrosa');
const F_WEAVE = FB('boucle', 'leinen', 'boucle-sand', 'boucle-rosa', 'leinen-natur', 'leinen-salbei', 'leinen-rose', 'cord-rost', 'cord-oliv', 'cord-rosa', 'cord-creme', 'wolle-anthrazit', 'chenille-flieder', 'tweed');
const F_PATTERN = V.PATTERNED;
const F_CHESTER = FB('cognac', 'lederschwarz', 'dunkelbraun', 'ochsenblut', 'karamell', 'ledergruen', 'gruen', 'bordeaux', 'nachtblau', 'smaragd', 'pflaume', 'senf', 'altrosa', 'rosa', 'aubergine', 'boucle', 'leinen', 'tweed', 'karo-gruen');
const F_LOUNGE = FB('boucle', 'leinen', 'boucle-sand', 'boucle-rosa', 'leinen-natur', 'leinen-salbei', 'leinen-rose', 'cord-rost', 'cord-oliv', 'cord-rosa', 'cord-creme', 'wolle-anthrazit', 'chenille-flieder', 'gruen', 'bordeaux', 'altrosa', 'rosa', 'senf', 'nachtblau', 'eisblau', 'terrakotta', 'cognac', 'lederschwarz');
const F_WING = FB('gruen', 'bordeaux', 'senf', 'nachtblau', 'smaragd', 'rost', 'cognac', 'lederschwarz', 'ochsenblut', 'tweed', 'karo-gruen', 'karo-rot', 'karo-beige', 'rosen-dunkel', 'nadelstreifen', 'damast-gruen', 'altrosa', 'rosa', 'boucle', 'leinen');
const F_ROMANTIC = FB('rosa', 'altrosa', 'mauve', 'lavendel', 'samt-salbei', 'eisblau', 'samt-creme', 'koralle', 'senf', 'gruen', 'bordeaux', 'nachtblau', 'smaragd', 'pflaume', 'boucle', 'boucle-rosa', 'cognac', 'lederschwarz', 'leinen');
const F_SEAT = [...F_VELVET, ...FB('boucle', 'boucle-sand', 'boucle-rosa', 'leinen', 'cord-rosa', 'cord-rost', 'cognac', 'lederschwarz', 'karamell')];
const F_SOFTPAT = FB('leinen', 'leinen-natur', 'boucle', 'bluemchen-rosa', 'bluemchen-blau', 'bluemchen-creme', 'vichy-rosa', 'vichy-salbei', 'streifen-salbei', 'streifen-rosa', 'streifen-blau', 'toile-blau', 'toile-rosa', 'rosen-creme', 'leinen-salbei', 'leinen-rose',
  'gruen', 'bordeaux', 'altrosa', 'rosa', 'senf', 'nachtblau', 'cognac', 'lederschwarz');
const F_CLUB = FB('cognac', 'lederschwarz', 'dunkelbraun', 'ochsenblut', 'karamell', 'ledergruen', 'gruen', 'bordeaux', 'nachtblau', 'smaragd', 'senf', 'altrosa', 'rosa', 'tweed', 'boucle', 'leinen', 'cord-rost');
const F_BED = FB('leinen', 'leinen-natur', 'leinen-salbei', 'leinen-rose', 'boucle', 'boucle-sand', 'boucle-rosa', 'cord-creme', 'cord-rosa', 'chenille-flieder', 'rosa', 'altrosa', 'mauve', 'lavendel', 'samt-salbei', 'eisblau', 'gruen', 'bordeaux', 'senf', 'nachtblau', 'smaragd', 'samt-schwarz', 'cognac', 'lederschwarz', 'vichy-rosa', 'toile-rosa');
const F_SCREEN = FB('rosa', 'altrosa', 'gruen', 'bordeaux', 'senf', 'nachtblau', 'mauve', 'samt-salbei', 'toile-blau', 'toile-rosa', 'rosen-creme', 'rosen-dunkel', 'bluemchen-rosa', 'damast-gruen', 'botanik-salbei', 'leinen-natur', 'cognac', 'lederschwarz', 'boucle', 'leinen');
const F_CUSHION = [...F_VELVET, ...F_PATTERN, ...FB('boucle', 'boucle-sand', 'boucle-rosa', 'leinen', 'leinen-natur', 'leinen-salbei', 'leinen-rose', 'cord-rost', 'cord-oliv', 'cord-rosa', 'cord-creme', 'chenille-flieder', 'wolle-anthrazit', 'tweed', 'cognac', 'lederschwarz')];
// Metalle
const M_LAMP = MT('messing', 'gold', 'schwarz', 'silber', 'weiss', 'rosegold', 'chrom', 'kupfer', 'bronze', 'nickel', 'gruen-lack', 'salbei-lack', 'rosa-lack');
const M_BED = MT('messing', 'gold', 'schwarz', 'silber', 'weiss', 'creme-lack', 'salbei-lack', 'rosa-lack', 'gruen-lack', 'blau-lack', 'bronze', 'rosegold');
const M_FINE = MT('gold', 'messing', 'silber', 'rosegold', 'chrom', 'kupfer', 'bronze', 'schwarz');
// Keramik
const C_ALL = V.COLORS;

// ================================================================ BÖDEN
const WOODS = [
  ['eiche-hell', 'Eiche hell', [204, 164, 116], {}], ['eiche-natur', 'Eiche natur', [176, 126, 78], {}],
  ['nussbaum', 'Nussbaum', [112, 72, 46], { style: ['Dark Academia', 'Vintage'] }], ['kirsche', 'Kirschbaum', [158, 86, 54], { style: ['Vintage'] }],
  ['raeuchereiche', 'Räuchereiche', [92, 66, 48], { style: ['Dark Academia'] }], ['weiss', 'Eiche weiß geölt', [200, 170, 130], { wash: 0.55, style: ['Landhaus', 'Romantisch'] }],
  ['mooreiche', 'Mooreiche dunkel', [60, 45, 36], { style: ['Dark Academia'] }], ['grau', 'Eiche grau', [170, 150, 128], { grey: 0.6, style: ['Modern'] }],
];
WOODS.forEach(([id, name, tone, o], i) => add({
  id: `diele-${id}`, kind: 'floor', cat: 'Böden', sub: 'Landhausdielen', name: `Landhausdiele ${name}`, style: o.style || ['Landhaus'],
  pack: 'Paket', perPack: 1, texMeters: 2.2, roughness: 0.6,
  gen: (S) => P.planks(S, { tone, rows: 9, segs: 2, seed: 3 + i, grey: o.grey, wash: o.wash }),
}));
WOODS.slice(0, 6).forEach(([id, name, tone, o], i) => add({
  id: `fisch-${id}`, kind: 'floor', cat: 'Böden', sub: 'Fischgrät-Parkett', name: `Fischgrät ${name}`, style: ['Vintage', ...(o.style || [])],
  pack: 'Paket', perPack: 1, texMeters: 0.8, roughness: 0.5,
  gen: (S) => P.herringbone(S, { tone, n: 4, seed: 9 + i, wash: o.wash }),
}));
[['grau', 'Laminat Eiche grau', [170, 150, 128], 0.6], ['natur', 'Laminat Eiche natur', [186, 140, 92], 0], ['weiss', 'Laminat Pinie weiß', [214, 200, 178], 0.2]].forEach(([id, name, tone, grey], i) => add({
  id: `laminat-${id}`, kind: 'floor', cat: 'Böden', sub: 'Laminat', name, style: ['Modern'], pack: 'Paket', perPack: 1, texMeters: 1.6, roughness: 0.45,
  gen: (S) => P.planks(S, { tone, rows: 6, segs: 1, seed: 21 + i, grey }),
}));
const TILES = [
  ['weiss', 'Bodenfliese Weiß 30×30', { n: 4, base: [238, 238, 234], grout: [170, 168, 160], vary: 0.03 }, 1.2, ['Modern']],
  ['creme', 'Bodenfliese Creme 30×30', { n: 4, base: [232, 222, 202], grout: [190, 180, 164], vary: 0.04 }, 1.2, ['Landhaus']],
  ['grau', 'Feinsteinzeug Grau 60×60', { n: 2, base: [160, 158, 154], grout: [130, 130, 128], vary: 0.03, gw: 0.012, blotch: 0.12 }, 1.2, ['Modern']],
  ['anthrazit', 'Feinsteinzeug Anthrazit 60×60', { n: 2, base: [76, 78, 82], grout: [104, 104, 104], vary: 0.04, gw: 0.012, blotch: 0.15 }, 1.2, ['Modern']],
  ['carrara', 'Marmor Carrara 60×60', { n: 2, base: [236, 236, 238], grout: [205, 205, 205], vary: 0.02, gw: 0.01, marble: 0.3 }, 1.2, ['Romantisch', 'Vintage']],
  ['nero', 'Marmor Nero Marquina 60×60', { n: 2, base: [38, 38, 40], grout: [60, 60, 60], vary: 0.02, gw: 0.01, marble: -1.6 }, 1.2, ['Dark Academia']],
  ['rosa', 'Marmor Rosa Portogallo 60×60', { n: 2, base: [232, 196, 188], grout: [210, 186, 180], vary: 0.03, gw: 0.01, marble: 0.25 }, 1.2, ['Romantisch']],
  ['verde', 'Marmor Verde Alpi 60×60', { n: 2, base: [48, 86, 68], grout: [70, 90, 80], vary: 0.03, gw: 0.01, marble: -1.2 }, 1.2, ['Dark Academia', 'Vintage']],
  ['schach-sw', 'Schachbrett Schwarz-Weiß', { n: 4, base: [236, 234, 228], base2: [36, 36, 38], grout: [150, 150, 150], vary: 0.02, gw: 0.015, marble: 0.15 }, 1.2, ['Vintage', 'Dark Academia']],
  ['schach-rosa', 'Schachbrett Rosa-Weiß', { n: 4, base: [240, 236, 230], base2: [226, 168, 172], grout: [200, 190, 186], vary: 0.02, gw: 0.015 }, 1.2, ['Romantisch']],
  ['schach-gruen', 'Schachbrett Grün-Creme', { n: 4, base: [234, 224, 202], base2: [52, 88, 70], grout: [160, 156, 140], vary: 0.03, gw: 0.015 }, 1.2, ['Vintage', 'Dark Academia']],
  ['terrakotta', 'Terrakotta-Fliese 20×20', { n: 5, base: [184, 98, 62], grout: [205, 196, 180], vary: 0.18, blotch: 0.35, gw: 0.04, seed: 15 }, 1.0, ['Landhaus', 'Vintage']],
  ['terrakotta-hell', 'Cotto hell 20×20', { n: 5, base: [214, 150, 108], grout: [220, 210, 196], vary: 0.15, blotch: 0.3, gw: 0.04, seed: 17 }, 1.0, ['Landhaus']],
];
TILES.forEach(([id, name, o, tm, style]) => {
  const opt = { ...o };
  if (opt.marble < 0) { opt.marble = -opt.marble * 0.25; }   // dunkler Marmor: helle Adern
  add({
    id: `fliese-${id}`, kind: 'floor', cat: 'Böden', sub: 'Fliesen', name, style, pack: 'Karton', perPack: 1, texMeters: tm,
    roughness: o.marble ? 0.15 : 0.3,
    gen: (S) => (o.marble < 0 ? darkMarbleTiles(S, o) : P.tiles(S, opt)),
  });
});
function darkMarbleTiles(S, o) {
  // dunkle Fliese mit hellen Adern: invertierte Marmorlogik
  const c = P.tiles(S, { ...o, marble: 0 });
  const veins = P.marble(S, { base: [0, 0, 0], vein: [255, 255, 255] });
  const ctx = c.getContext('2d');
  ctx.globalAlpha = 0.35; ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(veins, 0, 0);
  return c;
}
[['rosa', 'Terrazzo Rosé', [236, 214, 206], [[214, 150, 150], [180, 110, 110], [250, 246, 240], [160, 160, 160]]],
  ['creme', 'Terrazzo Creme', [232, 226, 214], [[120, 120, 120], [200, 170, 120], [60, 60, 60], [250, 250, 250]]],
  ['gruen', 'Terrazzo Salbei', [204, 214, 198], [[90, 120, 96], [240, 236, 226], [150, 150, 140], [60, 80, 66]]]].forEach(([id, name, base, chips], i) => add({
  id: `terrazzo-${id}`, kind: 'floor', cat: 'Böden', sub: 'Fliesen', name: `${name} 40×40`, style: ['Modern', 'Romantisch'], pack: 'Karton', perPack: 1,
  texMeters: 1.2, roughness: 0.25, gen: (S) => P.terrazzo(S, { base, chips, seed: 30 + i }),
}));
[['stern-blau', 'Zementfliese Stern Blau', 'stern', [236, 230, 216], [58, 92, 140], [196, 160, 80]],
  ['stern-schwarz', 'Zementfliese Stern Schwarz', 'stern', [234, 228, 214], [40, 40, 42], [176, 140, 80]],
  ['blume-rosa', 'Zementfliese Blume Rosé', 'blume', [240, 232, 222], [214, 150, 156], [120, 150, 110]],
  ['blume-salbei', 'Zementfliese Blume Salbei', 'blume', [236, 232, 220], [130, 160, 126], [214, 170, 120]],
  ['kreis-terra', 'Zementfliese Kreis Terrakotta', 'kreis', [236, 226, 210], [184, 104, 70], [60, 60, 60]],
  ['facher-grau', 'Zementfliese Fächer Grau', 'facher', [230, 228, 222], [110, 112, 116], [214, 160, 160]]].forEach(([id, name, motif, bg, fg, accent]) => add({
  id: `zement-${id}`, kind: 'floor', cat: 'Böden', sub: 'Zementfliesen', name: `${name} 20×20`, style: ['Vintage', 'Romantisch'], pack: 'Karton', perPack: 1,
  texMeters: 0.4, roughness: 0.55, gen: (S) => P.cementTiles(S, { bg, fg, accent, motif }),
}));
[['hellgrau', 'Hellgrau', [196, 194, 188]], ['creme', 'Creme', [234, 226, 208]], ['altrosa', 'Altrosa', [214, 160, 168]], ['salbei', 'Salbei', [170, 186, 160]],
  ['taupe', 'Taupe', [160, 146, 132]], ['tannengruen', 'Tannengrün', [48, 78, 62]], ['bordeaux', 'Bordeaux', [110, 36, 48]], ['nachtblau', 'Nachtblau', [38, 50, 80]]].forEach(([id, name, color], i) => add({
  id: `teppich-${id}`, kind: 'floor', cat: 'Böden', sub: 'Teppichboden', name: `Teppichboden ${name}`, style: i >= 5 ? ['Dark Academia'] : ['Gemütlich'],
  pack: 'Rolle', perPack: 2, texMeters: 1.0, roughness: 1, gen: (S) => P.carpet(S, { color, seed: 40 + i }),
}));

// ================================================================ WÄNDE
const PAINTS = [
  ['reinweiss', 'Reinweiß', 0xf4f4f0], ['altweiss', 'Altweiß', 0xede6d8], ['creme', 'Creme', 0xefe3cb], ['vanille', 'Vanille', 0xf3e2b8],
  ['puderrosa', 'Puderrosa', 0xeecdcf], ['altrosa', 'Altrosa', 0xd8a9a8], ['rosenholz', 'Rosenholz', 0xc08a87], ['pfirsich', 'Pfirsich', 0xf2c4a8],
  ['flieder', 'Flieder', 0xd4c3e0], ['lavendel', 'Lavendel', 0xb8a6cf], ['mint', 'Mint', 0xcfe5d6], ['salbei', 'Salbeigrün', 0xb3c4a8],
  ['eukalyptus', 'Eukalyptus', 0x8fa596], ['oliv', 'Olivgrün', 0x7a7a4f], ['tannengruen', 'Tannengrün', 0x2e4a3b], ['petrol', 'Petrol', 0x2f5b63],
  ['taubenblau', 'Taubenblau', 0xa3b6c8], ['himmelblau', 'Himmelblau', 0xc4daea], ['nachtblau', 'Nachtblau', 0x23304d], ['taupe', 'Taupe', 0xa89a8c],
  ['greige', 'Greige', 0xc9bfb1], ['mokka', 'Mokka', 0x6e5544], ['bordeaux', 'Bordeaux', 0x6a2230], ['ocker', 'Ocker', 0xc69a3e],
  ['anthrazit', 'Anthrazit', 0x3b3d40], ['schwarz', 'Tiefschwarz', 0x232323],
];
const DARK = new Set(['tannengruen', 'petrol', 'nachtblau', 'mokka', 'bordeaux', 'anthrazit', 'schwarz', 'oliv']);
PAINTS.forEach(([id, name, hex]) => add({
  id: `farbe-${id}`, kind: 'wall', cat: 'Wände', sub: 'Wandfarbe', name: `Wandfarbe ${name}`, style: DARK.has(id) ? ['Dark Academia'] : ['Romantisch'],
  pack: 'Eimer', perPack: 2, texMeters: 2.0, roughness: 0.9, color: hex, gen: (S) => P.paint(S, { color: rgb(hex) }),
}));
const W = (id, name, sub, style, texMeters, gen) => add({ id: `tapete-${id}`, kind: 'wall', cat: 'Wände', sub, name: `Tapete ${name}`, style, pack: 'Rolle', perPack: 1, texMeters, roughness: 0.85, gen });
const c = (h) => rgb(h);
W('rosenranke', 'Rosenranke', 'Blumentapeten', ['Romantisch'], 0.9, (S) => P.floral(S, { bg: c(0xf7f0e8), petal: '#d97b8f', center: '#f2c45a', leaf: '#7fa36a' }));
W('vergissmeinnicht', 'Vergissmeinnicht', 'Blumentapeten', ['Romantisch'], 0.8, (S) => P.floral(S, { bg: c(0xecf2f8), petal: '#7d9fd6', center: '#f5e08a', leaf: '#8fb08a', n: 5 }));
W('pfingstrosen', 'Pfingstrosen groß', 'Blumentapeten', ['Romantisch'], 1.2, (S) => P.floral(S, { bg: c(0xf6e6e2), petal: '#e8a3ac', center: '#f7d7a0', leaf: '#93ad86', n: 3, size: 1.5, seed: 4 }));
W('mohn', 'Mohnblüten', 'Blumentapeten', ['Landhaus'], 0.9, (S) => P.floral(S, { bg: c(0xf4eee2), petal: '#c8313f', center: '#2a2a2a', leaf: '#6f8f5a', seed: 7 }));
W('dunkle-rosen', 'Dunkle Rosen', 'Blumentapeten', ['Dark Academia'], 0.9, (S) => P.floral(S, { bg: c(0x1f1d1c), petal: '#8e2f3c', center: '#d9a44c', leaf: '#3f5a3f', seed: 9 }));
W('wildblumen', 'Wildblumen Salbei', 'Blumentapeten', ['Landhaus', 'Romantisch'], 0.8, (S) => P.floral(S, { bg: c(0xc9d4bf), petal: '#f6efe2', center: '#e9c46a', leaf: '#6d8a5f', n: 5, seed: 11 }));
[['gold', 'Gold-Creme', 0xefe5d0, 0xcfae6a, ['Vintage']], ['rose', 'Rosé', 0xf1d9d8, 0xdcb2b2, ['Romantisch']], ['bordeaux', 'Bordeaux', 0x5e1e28, 0x7a2f3a, ['Dark Academia']],
  ['gruen', 'Dunkelgrün', 0x253e31, 0x34523f, ['Dark Academia']], ['navy', 'Nachtblau-Gold', 0x1f2a44, 0xb59650, ['Dark Academia']], ['schwarz', 'Schwarz-Gold', 0x1d1c1b, 0xa98a48, ['Dark Academia', 'Vintage']]]
  .forEach(([id, name, bg, fg, st]) => W(`damast-${id}`, `Damast ${name}`, 'Damast & Ornament', st, 0.7, (S) => P.damask(S, { bg: c(bg), fg: c(fg) })));
[['mint', 'Mint', 0xd6ece0, 0xf6f6f0, false, ['Romantisch']], ['rosa', 'Rosa', 0xf3d3d8, 0xfbf6f2, false, ['Romantisch']], ['salbei', 'Salbei', 0xc3d0b8, 0xf4f1e8, false, ['Landhaus']],
  ['navy', 'Navy-Creme', 0x2a3552, 0xeee5d0, false, ['Dark Academia']], ['gelb', 'Zitronengelb', 0xf3e4a6, 0xfbf8ee, false, ['Romantisch']], ['nadel', 'Nadelstreifen Bordeaux', 0x7a2a35, 0xf1e8dc, true, ['Dark Academia', 'Vintage']]]
  .forEach(([id, name, a, b, pin, st]) => W(`streifen-${id}`, `Streifen ${name}`, 'Streifen & Karo', st, 1.0, (S) => P.stripes(S, { a: c(a), b: c(b), pin, n: pin ? 10 : 8 })));
[['rosa', 'Rosa', 0xf6ebe6, 0xc96f7d], ['blau', 'Blau', 0xeff2f6, 0x3e5f93], ['gruen', 'Grün', 0xf1f1e6, 0x4f6f4a]].forEach(([id, name, bg, fg]) =>
  W(`toile-${id}`, `Toile de Jouy ${name}`, 'Damast & Ornament', ['Vintage', 'Romantisch'], 1.0, (S) => P.toile(S, { bg: c(bg), fg: c(fg) })));
[['rosa', 'Punkte Rosa', 0xfbf3f2, 0xe7a8b2], ['gold', 'Punkte Gold', 0xfaf7f0, 0xcda65a], ['schwarz', 'Punkte Schwarz-Creme', 0xf0e8d8, 0x2a2a2a]].forEach(([id, name, bg, fg]) =>
  W(`punkte-${id}`, name, 'Punkte & Streublumen', ['Romantisch'], 0.6, (S) => P.dots(S, { bg: c(bg), fg: c(fg), n: 8, r: 0.1 })));
[['farn', 'Farn Dunkelgrün-Gold', 0x22382c, 0x6f8c62, 0xc8a250, ['Dark Academia']], ['salbei', 'Blätter Salbei', 0xeef0e6, 0x8ea684, 0xb7c7a8, ['Landhaus']],
  ['schwarz', 'Botanik Schwarz-Gold', 0x1b1b1a, 0x4f5f42, 0xc6a14a, ['Dark Academia']]].forEach(([id, name, bg, leaf, accent, st]) =>
  W(`botanik-${id}`, name, 'Botanik', st, 1.0, (S) => P.botanical(S, { bg: c(bg), leaf: c(leaf), accent: c(accent) })));
[['gruen', 'Schottenkaro Grün', 0x1f3a2c, 0x0f1f2a, 0x233a5a, 0xb59650], ['bordeaux', 'Schottenkaro Bordeaux', 0x6a1e2a, 0x2b1416, 0x1f3a2c, 0xd8c8a0],
  ['braun', 'Karo Braun-Beige', 0xcdb898, 0x6b4a33, 0x3a2a20, 0xf0e6d0]].forEach(([id, name, bg, c1, c2, c3]) =>
  W(`karo-${id}`, name, 'Streifen & Karo', ['Dark Academia'], 0.8, (S) => P.plaid(S, { bg: c(bg), c1: c(c1), c2: c(c2), c3: c(c3) })));
[['gold', 'Gold-Schwarz', 0x1e1e1e, 0xc9a24e, ['Dark Academia', 'Vintage']], ['rose', 'Rosé-Gold', 0xf2d9d6, 0xc9a24e, ['Romantisch']], ['smaragd', 'Smaragd', 0x1f4a3e, 0xd0b26a, ['Dark Academia']]]
  .forEach(([id, name, bg, fg, st]) => W(`artdeco-${id}`, `Art Déco ${name}`, 'Damast & Ornament', st, 0.7, (S) => P.artdeco(S, { bg: c(bg), fg: c(fg) })));
[['salbei', 'Spalier Salbei', 0xf6f4ec, 0xa7b89c], ['rosa', 'Spalier Rosa', 0xfbf4f2, 0xe1acb3]].forEach(([id, name, bg, fg]) =>
  W(`spalier-${id}`, name, 'Damast & Ornament', ['Romantisch', 'Landhaus'], 0.6, (S) => P.trellis(S, { bg: c(bg), fg: c(fg) })));
[['rosa', 'Streublümchen Rosa', 0xfaf3ee, ['#e79aa9', '#f3c1c9', '#9db88f']], ['blau', 'Streublümchen Blau', 0xf2f5f8, ['#8aa6d6', '#c3d1ea', '#a9c09b']],
  ['gelb', 'Streublümchen Gelb', 0xfbf6e6, ['#e9c46a', '#f4dfa0', '#9db88f']]].forEach(([id, name, bg, colors]) =>
  W(`ditsy-${id}`, name, 'Punkte & Streublumen', ['Romantisch', 'Landhaus'], 0.5, (S) => P.ditsy(S, { bg: c(bg), colors })));
[['rosa', 'Vichy Rosa', 0xfbf5f3, 0xe3a9b2], ['blau', 'Vichy Blau', 0xf6f8fb, 0x8ca7cf], ['salbei', 'Vichy Salbei', 0xf6f6ee, 0xa9ba9c]].forEach(([id, name, bg, fg]) =>
  W(`vichy-${id}`, name, 'Streifen & Karo', ['Landhaus', 'Romantisch'], 0.5, (S) => P.gingham(S, { bg: c(bg), fg: c(fg) })));
[['eiche', 'Holzpaneele Eiche', [186, 140, 96]], ['weiss', 'Holzpaneele Weiß', [236, 232, 224]], ['dunkel', 'Holzpaneele Nussbaum', [96, 64, 44]]].forEach(([id, name, tone], i) =>
  W(`holz-${id}`, name, 'Paneele & Kassetten', i === 2 ? ['Dark Academia'] : ['Landhaus'], 1.0, (S) => P.woodPanels(S, { tone, seed: 50 + i })));
[['weiss', 'Weiß', [238, 236, 230]], ['salbei', 'Salbei', [176, 192, 168]], ['gruen', 'Tannengrün', [48, 76, 60]], ['rosa', 'Altrosa', [214, 170, 168]], ['blau', 'Nachtblau', [40, 52, 82]]].forEach(([id, name, color]) =>
  W(`kassette-${id}`, `Wandkassetten ${name}`, 'Paneele & Kassetten', ['Vintage', ...(id === 'gruen' || id === 'blau' ? ['Dark Academia'] : [])], 0.8, (S) => P.panelling(S, { color })));

// ================================================================ OBJEKTE
const O = (o) => add({ kind: 'object', style: [], ...o });
// Möbel
O({ id: 'chesterfield', cat: 'Möbel', sub: 'Sofas & Sessel', name: 'Chesterfield-Sofa', style: ['Dark Academia', 'Vintage'], place: 'floor', variants: F_CHESTER, build: B.chesterfield });
O({ id: 'sofa-lounge', cat: 'Möbel', sub: 'Sofas & Sessel', name: 'Sofa „Lounge“', style: ['Modern', 'Gemütlich'], place: 'floor', variants: F_LOUNGE, build: B.sofaLounge });
O({ id: 'ohrensessel', cat: 'Möbel', sub: 'Sofas & Sessel', name: 'Ohrensessel', style: ['Vintage', 'Dark Academia'], place: 'floor', variants: F_WING, build: B.wingback });
O({ id: 'cocktailsessel', cat: 'Möbel', sub: 'Sofas & Sessel', name: 'Cocktailsessel Samt', style: ['Romantisch', 'Vintage'], place: 'floor', variants: cur(F_ROMANTIC, ['smaragd', 'pflaume', 'nachtblau', 'senf', 'bordeaux', 'samt-creme'], [PL.velvet('kobalt'), PL.velvet('petrol'), PL.velvet('aubergine'), PL.velvet('ocker'), PL.velvet('rost'), PL.velvet('mitternacht')]), build: B.cocktail });
O({ id: 'pouf', cat: 'Möbel', sub: 'Sofas & Sessel', name: 'Pouf / Hocker', style: ['Romantisch'], place: 'floor', variants: [...F_SEAT, ...FB('bluemchen-rosa', 'karo-gruen', 'toile-blau')], build: B.pouf });
O({ id: 'couchtisch-rund', cat: 'Möbel', sub: 'Tische', name: 'Couchtisch rund', style: ['Landhaus'], place: 'floor', variants: W_LAND, build: B.coffeeRound });
O({ id: 'couchtisch-marmor', cat: 'Möbel', sub: 'Tische', name: 'Couchtisch Marmor', style: ['Romantisch', 'Modern'], place: 'floor', variants: V.MARBLES, build: B.coffeeMarble });
O({ id: 'beistelltisch', cat: 'Möbel', sub: 'Tische', name: 'Beistelltisch gedrechselt', style: ['Vintage'], place: 'floor', variants: W_ROM, build: B.sideTable });
O({ id: 'esstisch', cat: 'Möbel', sub: 'Tische', name: 'Esstisch Landhaus', style: ['Landhaus', 'Vintage'], place: 'floor', variants: W_LAND, build: B.diningTable });
O({ id: 'konsole', cat: 'Möbel', sub: 'Tische', name: 'Konsolentisch', style: ['Vintage'], place: 'floor', variants: W_ROM, build: B.console });
O({ id: 'stuhl-vintage', cat: 'Möbel', sub: 'Stühle', name: 'Vintage-Stuhl gedrechselt', style: ['Vintage', 'Landhaus'], place: 'floor', variants: W_LAND, build: B.chairVintage });
O({ id: 'stuhl-samt', cat: 'Möbel', sub: 'Stühle', name: 'Samtstuhl mit Goldbeinen', style: ['Romantisch'], place: 'floor', variants: cur(F_SEAT, ['nachtblau', 'petrol', 'senf', 'pflaume', 'samt-schwarz', 'cognac', 'boucle'], [PL.velvet('ocker'), PL.velvet('mitternacht'), PL.velvet('taubenblau'), PL.velvet('haselnuss')]), build: B.chairVelvet });
O({ id: 'polsterbett', cat: 'Möbel', sub: 'Schlafzimmer', name: 'Polsterbett 160×200', style: ['Romantisch'], place: 'floor', variants: F_BED, build: B.bedUpholstered });
O({ id: 'metallbett', cat: 'Möbel', sub: 'Schlafzimmer', name: 'Vintage-Metallbett 140×200', style: ['Vintage', 'Landhaus'], place: 'floor', variants: M_BED, build: B.bedMetal });
O({ id: 'nachttisch', cat: 'Möbel', sub: 'Schlafzimmer', name: 'Nachttisch', style: ['Vintage'], place: 'floor', variants: W_ROM, build: B.nightstand });
O({ id: 'kommode', cat: 'Möbel', sub: 'Schränke & Kommoden', name: 'Kommode Vintage', style: ['Vintage', 'Romantisch'], place: 'floor', variants: cur(W_ROM, ['weiss', 'creme', 'puder', 'lavendel', 'taubenblau', 'eiche', 'gekalkt', 'nussbaum', 'mahagoni', 'schwarz'], [PL.lacquer('elfenbein'), PL.lacquer('eisblau'), PL.lacquer('butter')]), build: B.dresser });
O({ id: 'kleiderschrank', cat: 'Möbel', sub: 'Schränke & Kommoden', name: 'Kleiderschrank Landhaus', style: ['Landhaus'], place: 'floor', variants: W_LAND, build: B.wardrobe });
O({ id: 'buecherregal', cat: 'Möbel', sub: 'Schränke & Kommoden', name: 'Bücherregal mit Büchern', style: ['Dark Academia'], place: 'floor', variants: W_DARK, build: B.bookshelf });
O({ id: 'vitrine', cat: 'Möbel', sub: 'Schränke & Kommoden', name: 'Vitrine mit Geschirr', style: ['Vintage', 'Romantisch'], place: 'floor', variants: W_ROM, build: B.vitrine });
O({ id: 'sideboard', cat: 'Möbel', sub: 'Schränke & Kommoden', name: 'Sideboard Rillen', style: ['Modern', 'Vintage'], place: 'floor', variants: cur(W_MOD, ['eiche', 'esche', 'teak', 'nussbaum', 'raeuchereiche', 'schwarz', 'weiss', 'grau', 'senf', 'petrol'], [PL.lacquer('kitt'), PL.lacquer('taubenblau'), PL.lacquer('terrakotta'), PL.lacquer('anthrazit')]), build: B.sideboard });
O({ id: 'schreibtisch', cat: 'Möbel', sub: 'Arbeiten', name: 'Schreibtisch Vintage', style: ['Dark Academia', 'Vintage'], place: 'floor', variants: cur(W_DARK, ['nussbaum', 'mahagoni', 'raeuchereiche', 'kirsche', 'ebenholz', 'eiche', 'teak', 'schwarz', 'nachtblau', 'bordeaux', 'dunkelgruen'], [PL.lacquer('mokka'), PL.lacquer('mitternacht'), PL.lacquer('aubergine'), PL.lacquer('ocker')]), build: B.desk });
O({ id: 'schminktisch', cat: 'Möbel', sub: 'Schlafzimmer', name: 'Schminktisch mit Spiegel', style: ['Romantisch'], place: 'floor', variants: W_ROM, build: B.vanity });
O({ id: 'badewanne', cat: 'Möbel', sub: 'Bad & Küche', name: 'Freistehende Badewanne', style: ['Vintage', 'Romantisch'], place: 'floor', variants: cur([...CE('weiss', 'rosa', 'salbei', 'dunkelgruen', 'schwarz', 'altrosa', 'creme', 'kobalt', 'petrol', 'bordeaux', 'himmelblau', 'matt-schwarz'), ...CE('kupfer', 'gold', 'silber')], ['weiss', 'schwarz', 'creme', 'kupfer', 'gold', 'rosa'], [PL.glaze('mitternacht'), PL.glaze('ziegel'), PL.glaze('taubenblau')]), build: B.bathtub });
O({ id: 'kueche-schrank', cat: 'Möbel', sub: 'Bad & Küche', name: 'Küchen-Unterschrank', style: ['Landhaus'], place: 'floor', variants: W_KITCHEN, build: B.kitchenCabinet });
O({ id: 'kueche-spuele', cat: 'Möbel', sub: 'Bad & Küche', name: 'Spülenschrank mit Armatur', style: ['Landhaus'], place: 'floor', variants: W_KITCHEN, build: B.kitchenSink });
O({ id: 'kueche-herd', cat: 'Möbel', sub: 'Bad & Küche', name: 'Herdschrank mit Kochfeld', style: ['Landhaus'], place: 'floor', variants: W_KITCHEN, build: B.kitchenStove });
O({ id: 'retro-kuehlschrank', cat: 'Möbel', sub: 'Bad & Küche', name: 'Retro-Kühlschrank', style: ['Vintage', 'Romantisch'], place: 'floor', variants: PA('rosa', 'mint', 'creme', 'himmelblau', 'schwarz', 'rot', 'butter', 'salbei', 'pfirsich', 'tuerkis', 'weiss', 'flaschengruen'), build: B.fridge });
// Möbel – romantisch, vintage, Dark Academia (room = Raum-Vignette im Möbelhaus)
O({ id: 'himmelbett', cat: 'Möbel', sub: 'Schlafzimmer', room: 'schlafen', name: 'Himmelbett „Rosalie“ 160×200', style: ['Romantisch', 'Vintage'], place: 'floor', variants: W_ROM, build: B.bedCanopy });
O({ id: 'recamiere', cat: 'Möbel', sub: 'Sofas & Sessel', room: 'wohnen', name: 'Récamiere „Joséphine“', style: ['Romantisch', 'Vintage'], place: 'floor', variants: F_ROMANTIC, build: B.recamiere });
O({ id: 'tagesbett', cat: 'Möbel', sub: 'Sofas & Sessel', room: 'wohnen', name: 'Tagesbett mit Sprossen', style: ['Landhaus', 'Romantisch'], place: 'floor', variants: W_LAND, build: B.daybed });
O({ id: 'pfauensessel', cat: 'Möbel', sub: 'Sofas & Sessel', room: 'wohnen', name: 'Rattan-Pfauensessel', style: ['Boho', 'Vintage', 'Romantisch'], place: 'floor', variants: F_SOFTPAT, build: B.peacockChair });
O({ id: 'clubsessel', cat: 'Möbel', sub: 'Sofas & Sessel', room: 'arbeiten', name: 'Clubsessel „Cambridge“', style: ['Dark Academia', 'Vintage'], place: 'floor', variants: F_CLUB, build: B.clubChair });
O({ id: 'sekretaer', cat: 'Möbel', sub: 'Arbeiten', room: 'arbeiten', name: 'Sekretär „Oxford“ mit Bücheraufsatz', style: ['Dark Academia', 'Vintage'], place: 'floor', variants: W_DARK, build: B.secretary });
O({ id: 'bettbank', cat: 'Möbel', sub: 'Schlafzimmer', room: 'schlafen', name: 'Gepolsterte Bettbank mit Bogenkante', style: ['Romantisch'], place: 'floor', variants: [...F_ROMANTIC, ...FB('toile-rosa', 'rosen-creme', 'vichy-rosa', 'damast-gruen')], build: B.bedBench });
O({ id: 'hochkommode', cat: 'Möbel', sub: 'Schränke & Kommoden', room: 'schlafen', name: 'Hochkommode „Margot“', style: ['Vintage', 'Romantisch'], place: 'floor', variants: W_ROM, build: B.tallboy });
O({ id: 'paravent', cat: 'Möbel', sub: 'Schlafzimmer', room: 'schlafen', name: 'Paravent mit Bogenfeldern', style: ['Romantisch', 'Vintage'], place: 'floor', variants: F_SCREEN, build: B.screen });
O({ id: 'esstisch-rund', cat: 'Möbel', sub: 'Tische', room: 'essen', name: 'Esstisch rund mit Säulenfuß Ø120', style: ['Vintage', 'Landhaus'], place: 'floor', variants: W_LAND, build: B.diningRound });
O({ id: 'cafehausstuhl', cat: 'Möbel', sub: 'Stühle', room: 'essen', name: 'Wiener Caféhausstuhl mit Geflecht', style: ['Vintage'], place: 'floor', variants: WD('nussbaum', 'eiche', 'mahagoni', 'schwarz', 'weiss', 'creme', 'salbei', 'altrosa', 'dunkelgruen', 'kirsche', 'ebenholz', 'puder', 'taubenblau'), build: B.chairBentwood });
O({ id: 'barwagen', cat: 'Möbel', sub: 'Tische', room: 'essen', name: 'Barwagen „Gatsby“', style: ['Vintage', 'Romantisch'], place: 'floor', variants: MT('gold', 'messing', 'schwarz', 'silber', 'rosegold', 'chrom', 'kupfer'), build: B.barCart });
O({ id: 'kaminkonsole', cat: 'Möbel', sub: 'Schränke & Kommoden', room: 'wohnen', name: 'Kaminkonsole mit Kerzen', style: ['Vintage', 'Dark Academia', 'Romantisch'], place: 'floor', variants: W_DARK, build: B.mantel });
O({ id: 'leiterregal', cat: 'Möbel', sub: 'Schränke & Kommoden', room: 'wohnen', name: 'Leiterregal mit Deko', style: ['Landhaus', 'Boho'], place: 'floor', variants: W_LAND, build: B.ladderShelf });
O({ id: 'waschtisch', cat: 'Möbel', sub: 'Bad & Küche', room: 'bad', name: 'Waschtisch mit Marmorplatte & Aufsatzbecken', style: ['Vintage', 'Romantisch'], place: 'floor', variants: W_ROM, build: B.washstand });
O({ id: 'sitztruhe', cat: 'Möbel', sub: 'Schränke & Kommoden', room: 'flur', name: 'Sitztruhe mit Polster', style: ['Landhaus', 'Vintage'], place: 'floor', variants: W_LAND, build: B.blanketChest });
O({ id: 'garderobenstaender', cat: 'Möbel', sub: 'Schränke & Kommoden', room: 'flur', name: 'Garderobenständer mit Strohhut', style: ['Vintage', 'Landhaus'], place: 'floor', variants: W_LAND, build: B.coatStand });
// Sofas & Sessel (neue Formen; Muster-Sofas zeigen zuerst ein kleines Muster)
const SOFA = (o) => O({ cat: 'Möbel', sub: 'Sofas & Sessel', room: 'wohnen', place: 'floor', ...o });
const F_PATSOFA = [...FB('bluemchen-rosa', 'bluemchen-blau', 'bluemchen-creme', 'bluemchen-gruen', 'rosen-creme', 'rosen-dunkel', 'streifen-salbei', 'streifen-rosa', 'streifen-blau', 'vichy-rosa', 'vichy-salbei', 'toile-blau', 'toile-rosa', 'karo-gruen', 'karo-rot', 'karo-beige', 'punkte-creme', 'botanik-salbei'), ...FB('leinen-natur', 'leinen-salbei', 'leinen-rose', 'boucle')];
SOFA({ id: 'sofa-camelback', name: 'Camelback-Sofa „Hampton“', style: ['Vintage', 'Romantisch'], variants: [...FB('toile-rosa', 'toile-blau', 'rosen-creme', 'damast-gruen', 'streifen-rosa'), ...F_ROMANTIC], build: LV.sofaCamelback });
SOFA({ id: 'sofa-lotte', name: 'Zweisitzer „Lotte“ mit Blümchenstoff', style: ['Romantisch', 'Landhaus'], variants: F_PATSOFA, build: LV.loveseat });
SOFA({ id: 'sofa-volant', name: 'Landhaus-Sofa mit Volant', style: ['Landhaus', 'Romantisch'], variants: [...FB('rosen-creme', 'vichy-rosa', 'streifen-blau', 'bluemchen-creme', 'toile-rosa', 'karo-beige', 'botanik-salbei', 'bluemchen-blau', 'vichy-salbei', 'streifen-salbei'), ...FB('leinen-natur', 'leinen-salbei', 'leinen-rose', 'leinen', 'boucle-sand')], build: LV.sofaSkirt });
SOFA({ id: 'sofa-muschel', name: 'Muschelsofa aus Samt', style: ['Romantisch', 'Modern'], variants: cur([...F_VELVET, ...FB('boucle', 'boucle-rosa', 'boucle-sand')], ['terrakotta', 'rost', 'oliv', 'samt-creme', 'senf', 'boucle', 'boucle-sand'], [PL.velvet('mokka'), PL.velvet('cognac'), PL.velvet('kitt'), PL.velvet('taupe'), PL.velvet('ziegel'), PL.velvet('ocker')]), build: LV.sofaShell });
SOFA({ id: 'sofa-ecke', name: 'Ecksofa mit Récamiere', style: ['Modern', 'Gemütlich'], variants: F_LOUNGE, build: LV.sofaCorner });
SOFA({ id: 'sofa-wolke', name: 'Modulsofa „Wolke“ (3 Module)', style: ['Modern', 'Gemütlich'], variants: FB('boucle', 'boucle-sand', 'boucle-rosa', 'leinen-natur', 'cord-creme', 'cord-rosa', 'cord-oliv', 'cord-rost', 'chenille-flieder', 'wolle-anthrazit', 'samt-creme', 'samt-salbei', 'eisblau', 'mauve', 'terrakotta'), build: LV.sofaCloud });
SOFA({ id: 'sofa-midcentury', name: 'Mid-Century-Sofa mit Teakrahmen', style: ['Modern', 'Vintage'], variants: FB('cord-oliv', 'cord-rost', 'cord-creme', 'wolle-anthrazit', 'tweed', 'leinen-natur', 'leinen-salbei', 'senf', 'petrol', 'gruen', 'nachtblau', 'karo-beige', 'streifen-salbei', 'cognac'), build: LV.sofaMidcentury });
SOFA({ id: 'sessel-chesterfield', name: 'Chesterfield-Sessel', style: ['Dark Academia', 'Vintage'], variants: F_CHESTER, build: LV.chesterChair });
SOFA({ id: 'sessel-muschel', name: 'Muschelsessel aus Samt', style: ['Romantisch', 'Modern'], variants: cur([...FB('rosa', 'samt-salbei', 'mauve', 'eisblau', 'senf', 'koralle', 'lavendel', 'samt-creme'), ...F_VELVET.filter((v) => !['rosa', 'samt-salbei', 'mauve', 'eisblau', 'senf', 'koralle', 'lavendel', 'samt-creme'].includes(v.id)), ...FB('boucle', 'boucle-rosa')], ['rosa', 'eisblau', 'lavendel', 'samt-creme', 'koralle', 'senf'], [PL.velvet('aprikose'), PL.velvet('butter'), PL.velvet('himmelblau'), PL.velvet('nude'), PL.velvet('mint')]), build: LV.chairShell });
SOFA({ id: 'sessel-volant', name: 'Landhaus-Sessel mit Volant', style: ['Landhaus', 'Romantisch'], variants: [...FB('bluemchen-rosa', 'vichy-salbei', 'toile-blau', 'rosen-creme', 'streifen-rosa', 'bluemchen-gruen', 'karo-rot'), ...FB('leinen-natur', 'leinen-rose', 'boucle')], build: LV.chairSkirt });
// Stühle
const CHAIR = (o) => O({ cat: 'Möbel', sub: 'Stühle', room: 'essen', place: 'floor', ...o });
CHAIR({ id: 'stuhl-bugholz-arm', name: 'Bugholz-Armlehnstuhl „Thonet“', style: ['Vintage'], variants: WD('nussbaum', 'schwarz', 'eiche', 'mahagoni', 'weiss', 'kirsche', 'ebenholz', 'dunkelgruen', 'puder', 'salbei'), build: LV.chairBentArm });
CHAIR({ id: 'stuhl-louis', name: 'Polsterstuhl „Louis“ mit Medaillonrücken', style: ['Romantisch', 'Vintage'], variants: [...FB('rosa', 'samt-salbei', 'eisblau', 'samt-creme', 'mauve', 'lavendel', 'toile-blau', 'toile-rosa', 'rosen-creme', 'streifen-rosa', 'vichy-rosa', 'damast-gruen', 'gruen', 'bordeaux', 'nachtblau', 'senf', 'boucle')], build: LV.chairLouis });
CHAIR({ id: 'stuhl-windsor', name: 'Windsor-Stuhl', style: ['Landhaus', 'Vintage'], variants: W_LAND, build: LV.chairWindsor });
CHAIR({ id: 'stuhl-schale', name: 'Schalenstuhl mit Eschenbeinen', style: ['Modern'], variants: cur(PA('weiss', 'creme', 'rosa', 'mint', 'himmelblau', 'salbei', 'butter', 'pfirsich', 'flieder', 'schwarz', 'rot', 'flaschengruen'), ['weiss', 'creme', 'schwarz', 'butter', 'himmelblau'], [PL.enamel('kitt'), PL.enamel('anthrazit'), PL.enamel('ocker'), PL.enamel('taubenblau'), PL.enamel('terrakotta'), PL.enamel('greige'), PL.enamel('petrol')]), build: LV.chairShellModern });
CHAIR({ id: 'stuhl-rattan', name: 'Rattanstuhl mit Wiener Geflecht', style: ['Boho', 'Vintage'], variants: V.RATTAN, build: LV.chairRattan });
CHAIR({ id: 'stuhl-sprossen', name: 'Landhaus-Sprossenstuhl mit Binsensitz', style: ['Landhaus'], variants: W_LAND, build: LV.chairLadder });
CHAIR({ id: 'stuhl-bistro', name: 'Pariser Bistrostuhl', style: ['Vintage', 'Romantisch'], variants: MT('schwarz', 'gruen-lack', 'creme-lack', 'salbei-lack', 'rosa-lack', 'blau-lack', 'weiss', 'messing', 'bronze'), build: LV.chairBistro });
CHAIR({ id: 'barhocker-rattan', name: 'Barhocker Rattan', style: ['Boho', 'Modern'], room: 'kueche', variants: V.RATTAN, build: LV.barStool });
// Schreibtischstühle
const DESKC = (o) => O({ cat: 'Möbel', sub: 'Schreibtischstühle', room: 'arbeiten', place: 'floor', ...o });
DESKC({ id: 'buerostuhl-chesterfield', name: 'Chefsessel „Chesterfield“ drehbar', style: ['Dark Academia', 'Vintage'], variants: F_CLUB, build: LV.deskChester });
DESKC({ id: 'buerostuhl-samt', name: 'Samt-Drehstuhl mit goldenem Fuß', style: ['Romantisch', 'Modern'], variants: cur([...FB('rosa', 'altrosa', 'samt-salbei', 'eisblau', 'lavendel', 'mauve', 'koralle', 'senf'), ...FB('gruen', 'smaragd', 'bordeaux', 'nachtblau', 'pflaume', 'samt-creme', 'samt-schwarz', 'boucle', 'boucle-rosa')], ['rosa', 'lavendel', 'eisblau', 'koralle', 'samt-creme', 'senf'], [PL.velvet('butter'), PL.velvet('aprikose'), PL.velvet('nude')]), build: LV.deskVelvet });
DESKC({ id: 'buerostuhl-bankier', name: 'Holz-Drehstuhl „Bankier“', style: ['Dark Academia', 'Vintage'], variants: W_DARK, build: LV.deskBanker });
DESKC({ id: 'buerostuhl-atelier', name: 'Bürostuhl „Atelier“ gepolstert', style: ['Modern'], variants: cur(FB('wolle-anthrazit', 'leinen', 'leinen-natur', 'boucle', 'boucle-rosa', 'cord-rosa', 'cord-oliv', 'chenille-flieder', 'nachtblau', 'gruen', 'senf', 'lederschwarz', 'cognac'), ['lederschwarz', 'wolle-anthrazit', 'leinen', 'cognac', 'boucle', 'nachtblau'], [PL.wool('grau'), PL.boucle('weiss'), PL.leather('mokka'), PL.linen('sand')]), build: LV.deskModern });
// Sitzkissen, Poufs, Kissen, Plaids
const SIT = (o) => O({ cat: 'Textilien', sub: 'Sitzkissen & Poufs', place: 'floor', ...o });
SIT({ id: 'sitzkissen', name: 'Bodenkissen eckig, geknöpft', style: ['Boho', 'Gemütlich'], variants: F_CUSHION, build: LV.floorCushion });
SIT({ id: 'bodenkissen-rund', name: 'Bodenkissen rund, gefältelt', style: ['Boho', 'Romantisch'], variants: [...F_VELVET, ...FB('boucle', 'boucle-rosa', 'cord-rosa', 'cord-rost', 'bluemchen-rosa', 'karo-gruen')], build: LV.floorCushionRound });
SIT({ id: 'pouf-strick', name: 'Strickpouf mit Zopfmuster', style: ['Gemütlich', 'Landhaus'], variants: KNIT, build: LV.knitPouf });
SIT({ id: 'pouf-leder', name: 'Marokkanischer Lederpouf', style: ['Boho', 'Vintage'], variants: F_LEATHER, build: LV.leatherPouf });
SIT({ id: 'sitzsack', name: 'Sitzsack „Kuschelwolke“', style: ['Gemütlich', 'Modern'], variants: FB('boucle', 'boucle-sand', 'boucle-rosa', 'cord-rosa', 'cord-creme', 'cord-oliv', 'cord-rost', 'chenille-flieder', 'samt-salbei', 'rosa', 'senf', 'nachtblau', 'wolle-anthrazit'), build: LV.beanBag });
const KIS = (o) => O({ cat: 'Textilien', sub: 'Kissen', place: 'top', ...o });
KIS({ id: 'kissen-set', name: 'Kissen-Set (3 Stück) mit Akzentkissen', style: ['Gemütlich', 'Romantisch'], variants: [...F_PATTERN, ...FB('rosa', 'senf', 'altrosa', 'cord-rost', 'boucle-rosa')], build: LV.cushionSet });
KIS({ id: 'kissen-rund', name: 'Rundes Samtkissen mit Knopf', style: ['Romantisch', 'Vintage'], variants: F_VELVET, build: LV.cushionRound });
KIS({ id: 'nackenrolle', name: 'Nackenrolle mit Goldquasten', style: ['Vintage', 'Dark Academia'], variants: [...F_VELVET, ...FB('damast-gruen', 'nadelstreifen', 'karo-rot', 'streifen-rosa')], build: LV.bolster });
KIS({ id: 'kissen-quaste', name: 'Quastenkissen gemustert', style: ['Landhaus', 'Boho', 'Romantisch'], variants: [...F_PATTERN, ...FB('leinen-natur', 'leinen-rose', 'leinen-salbei', 'tweed')], build: LV.tasselCushion });
KIS({ id: 'plaid-strick', name: 'Strickdecke gefaltet', style: ['Gemütlich', 'Landhaus'], variants: KNIT, build: LV.throwBlanket });
// Körbe
const KORB = (o) => O({ cat: 'Deko', sub: 'Körbe', place: 'floor', ...o });
const BASKETS = [...V.SEAGRASS, ...V.RATTAN];
KORB({ id: 'korb-henkel', name: 'Großer Rattankorb mit Henkeln', style: ['Boho', 'Landhaus'], variants: [...V.RATTAN, ...V.SEAGRASS], build: LV.basketHandles });
KORB({ id: 'korb-bauch', name: 'Seegras-Bauchkorb mit Umschlag', style: ['Boho', 'Landhaus'], variants: BASKETS, build: LV.basketBelly });
KORB({ id: 'waeschekorb', name: 'Wäschekorb mit Deckel', style: ['Landhaus', 'Boho'], room: 'bad', variants: BASKETS, build: LV.laundryBasket });
KORB({ id: 'korb-monstera', name: 'Pflanzkorb mit Monstera', style: ['Boho', 'Modern'], variants: V.SEAGRASS, build: LV.plantBasket });
KORB({ id: 'korb-decken', name: 'Deckenkorb mit Strickplaids', style: ['Gemütlich', 'Landhaus'], variants: BASKETS, build: LV.blanketBasket });
KORB({ id: 'picknickkorb', name: 'Picknickkorb mit Vichy-Tuch', style: ['Landhaus', 'Romantisch'], place: 'top', variants: V.RATTAN, build: LV.picnicBasket });
KORB({ id: 'korb-set', name: 'Körbchen-Set (3 Stück)', style: ['Boho', 'Landhaus'], place: 'top', variants: BASKETS, build: LV.basketSet });
// Fernseher & TV-Möbel
const TV = (o) => O({ cat: 'Möbel', sub: 'TV & Medien', room: 'wohnen', ...o });
TV({ id: 'tv-wand', name: 'Großer Fernseher 65″ zum Aufhängen (Bilderrahmen-Look)', style: ['Modern'], place: 'wall', variants: TV_FRAMES, build: LV.tvWall });
TV({ id: 'tv-standfuss', name: 'Großer Fernseher 65″ mit Standfuß', style: ['Modern'], place: 'floor', variants: TV_FRAMES, build: LV.tvStand });
TV({ id: 'tv-staffelei', name: 'Fernseher auf Holzstaffelei', style: ['Modern', 'Boho'], place: 'floor', variants: TV_FRAMES, build: LV.tvEasel });
TV({ id: 'tv-lowboard', name: 'TV-Lowboard mit Rillenfront 180 cm', style: ['Modern', 'Vintage'], place: 'floor', variants: W_MOD, build: LV.tvLowboard });
TV({ id: 'tv-schrank', name: 'Medienschrank mit Wiener Geflecht', style: ['Vintage', 'Boho'], place: 'floor', variants: W_LAND, build: LV.tvCabinet });
O({ id: 'retro-fernseher', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Retro-Röhrenfernseher (Deko)', style: ['Vintage'], place: 'top', variants: PA('creme', 'rosa', 'mint', 'himmelblau', 'butter', 'rot', 'schwarz', 'tuerkis', 'flaschengruen'), build: LV.retroTv });
// Badmöbel
const BAD = (o) => O({ cat: 'Möbel', sub: 'Badmöbel', room: 'bad', place: 'floor', ...o });
const TUB = [...CE('weiss', 'rosa', 'salbei', 'dunkelgruen', 'schwarz', 'altrosa', 'creme', 'kobalt', 'petrol', 'bordeaux', 'himmelblau', 'matt-schwarz', 'matt-weiss'), ...CE('kupfer', 'gold', 'silber')];
BAD({ id: 'waschtisch-unterschrank', name: 'Waschtisch mit Unterschrank & Marmorplatte', style: ['Vintage', 'Romantisch'], variants: W_ROM, build: BA.vanity });
BAD({ id: 'waschtisch-doppel', name: 'Doppelwaschtisch mit Schubladen 140 cm', style: ['Landhaus', 'Modern'], variants: W_LAND, build: BA.vanityDouble });
BAD({ id: 'waschbecken-saeule', name: 'Säulenwaschbecken', style: ['Vintage', 'Romantisch'], variants: cur(CE('weiss', 'rosa', 'salbei', 'himmelblau', 'schwarz', 'creme', 'mint', 'dunkelgruen', 'altrosa'), ['weiss', 'creme', 'schwarz', 'himmelblau', 'rosa'], [PL.glaze('elfenbein'), PL.glaze('taubenblau'), PL.glaze('nachtblau'), PL.glaze('sand')]), build: BA.pedestalSink });
BAD({ id: 'waschtisch-konsole', name: 'Konsolenwaschtisch mit Messinggestell', style: ['Vintage', 'Modern'], variants: V.MARBLES, build: BA.consoleSink });
BAD({ id: 'bad-hochschrank', name: 'Bad-Hochschrank mit Glastür', style: ['Landhaus', 'Romantisch'], variants: W_ROM, build: BA.tallCabinet });
BAD({ id: 'badregal', name: 'Badregal mit Körben', style: ['Landhaus', 'Boho'], variants: WD('teak', 'eiche', 'kiefer', 'esche', 'gekalkt', 'weiss', 'schwarz', 'nussbaum', 'salbei'), build: BA.bathShelf });
BAD({ id: 'spiegelschrank', name: 'Spiegelschrank', style: ['Vintage', 'Landhaus'], place: 'wall', variants: W_ROM, build: BA.mirrorCabinet });
BAD({ id: 'handtuchleiter', name: 'Handtuchleiter mit Handtüchern', style: ['Landhaus', 'Boho'], variants: WD('eiche', 'teak', 'kiefer', 'gekalkt', 'weiss', 'schwarz', 'nussbaum', 'mahagoni'), build: BA.towelLadder });
BAD({ id: 'bad-wandregal', name: 'Bad-Wandregal mit Haken', style: ['Landhaus'], place: 'wall', variants: W_LAND, build: BA.wallRack });
BAD({ id: 'badhocker', name: 'Badhocker aus Latten', style: ['Landhaus', 'Modern'], variants: WD('teak', 'eiche', 'weiss', 'schwarz', 'kiefer', 'salbei', 'altrosa', 'nussbaum'), build: BA.bathStool });
BAD({ id: 'wanne-pantoffel', name: 'Pantoffelwanne auf Klauenfüßen', style: ['Vintage', 'Romantisch'], variants: cur(TUB, ['weiss', 'dunkelgruen', 'bordeaux', 'kupfer', 'silber'], [PL.glaze('nachtblau'), PL.glaze('ocker'), PL.glaze('mokka'), PL.glaze('elfenbein'), PL.glaze('anthrazit')]), build: BA.tubSlipper });
BAD({ id: 'wanne-bateau', name: 'Doppelpantoffelwanne „Bateau“', style: ['Romantisch', 'Vintage'], variants: cur(TUB, ['weiss', 'rosa', 'altrosa', 'himmelblau', 'gold'], [PL.glaze('lavendel'), PL.glaze('aprikose'), PL.glaze('elfenbein'), PL.glaze('eisblau'), PL.glaze('butter')]), build: BA.tubBateau });
BAD({ id: 'wanne-oval', name: 'Freistehende ovale Wanne mit Standarmatur', style: ['Modern'], variants: cur(TUB, ['matt-weiss', 'matt-schwarz', 'weiss', 'schwarz'], [PL.matteGlaze('anthrazit'), PL.matteGlaze('greige'), PL.matteGlaze('kitt'), PL.matteGlaze('taubenblau'), PL.matteGlaze('terrakotta'), PL.matteGlaze('sand')]), build: BA.tubOval });
BAD({ id: 'wanne-holz', name: 'Badewanne mit Kassetten-Holzverkleidung', style: ['Landhaus', 'Vintage'], variants: W_LAND, build: BA.tubPanel });
BAD({ id: 'wc-hochspueler', name: 'WC mit Hochspülkasten', style: ['Vintage'], variants: cur(CE('weiss', 'creme', 'rosa', 'salbei', 'himmelblau', 'schwarz'), ['weiss', 'creme', 'schwarz', 'himmelblau'], [PL.glaze('elfenbein'), PL.glaze('kobalt'), PL.glaze('taupe'), PL.glaze('nachtblau')]), build: BA.toiletHighTank });
O({ id: 'bad-accessoires', cat: 'Deko', sub: 'Bad-Accessoires', name: 'Bad-Set: Seifenspender, Becher & Tablett', style: ['Romantisch', 'Modern'], place: 'top', variants: CE('weiss', 'rosa', 'salbei', 'schwarz', 'sprenkel', 'perlmutt', 'kobalt', 'matt-schwarz', 'terrakotta', 'gold'), build: BA.bathSet });
O({ id: 'handtuchkorb', cat: 'Deko', sub: 'Bad-Accessoires', name: 'Korb mit gerollten Handtüchern', style: ['Landhaus', 'Boho'], place: 'top', variants: TOWELS, build: BA.towelBasket });
// Leuchten
O({ id: 'stehlampe', cat: 'Leuchten', sub: 'Leuchten', name: 'Stehlampe mit Schirm', style: ['Vintage'], place: 'floor', variants: cur(M_LAMP, ['messing', 'gold', 'schwarz', 'silber', 'chrom', 'kupfer', 'bronze', 'nickel'], [PL.lacquer('elfenbein'), PL.lacquer('ocker'), PL.lacquer('taubenblau')]), build: B.floorLamp });
O({ id: 'tischlampe', cat: 'Leuchten', sub: 'Leuchten', name: 'Tischlampe Plissee', style: ['Romantisch'], place: 'top', variants: V.SHADES, build: B.tableLamp });
O({ id: 'bankerlampe', cat: 'Leuchten', sub: 'Leuchten', name: 'Bankerlampe Grünglas', style: ['Dark Academia'], place: 'top', variants: [{ id: 'gruen', name: 'Grün / Messing', hex: 0x1f6a3d }], build: B.bankerLamp });
O({ id: 'wandleuchte', cat: 'Leuchten', sub: 'Leuchten', name: 'Wandleuchte', style: ['Vintage'], place: 'wall', variants: M_LAMP, build: B.sconce });
// Deckenleuchten (place 'ceiling': Ursprung = Deckenanschluss, hängt nach unten; userData.lightY = Höhe der Leuchtmittel)
const C = (o) => O({ cat: 'Leuchten', sub: 'Deckenleuchten', place: 'ceiling', ...o });
C({ id: 'kronleuchter-kristall', name: 'Kristall-Kronleuchter „Versailles“', style: ['Romantisch', 'Vintage'], variants: MT('gold', 'messing', 'silber', 'chrom', 'rosegold', 'bronze', 'schwarz'), build: L.chandelierCrystal });
C({ id: 'kronleuchter-messing', name: 'Messing-Kronleuchter „Flandern“', style: ['Vintage', 'Dark Academia'], variants: MT('messing', 'gold', 'bronze', 'silber', 'nickel', 'kupfer', 'schwarz'), build: L.chandelierBrass });
C({ id: 'kronleuchter-eisen', name: 'Schmiedeeiserner Kronleuchter „Landgut“', style: ['Landhaus', 'Dark Academia'], variants: MT('schwarz', 'bronze', 'weiss', 'creme-lack', 'salbei-lack', 'gruen-lack', 'messing'), build: L.chandelierIron });
C({ id: 'luester-glas', name: 'Glaslüster „Sisi“ mit Kerzen', style: ['Romantisch', 'Vintage'], variants: MT('gold', 'silber', 'messing', 'rosegold', 'chrom'), build: L.chandelierGlass });
C({ id: 'luester-kranz', name: 'Kerzenkranz-Lüster mit Kristalltropfen', style: ['Romantisch', 'Landhaus'], variants: MT('messing', 'gold', 'schwarz', 'silber', 'bronze', 'weiss', 'rosegold'), build: L.chandelierWreath });
C({ id: 'pendel-stoff', name: 'Stoff-Pendelleuchte Zylinder', style: ['Modern', 'Gemütlich'], variants: SH('leinen', 'creme', 'altrosa', 'salbei', 'schwarz', 'gruen', 'puder', 'flieder', 'senf', 'bordeaux', 'nachtblau', 'blumen', 'streifen', 'toile'), build: L.pendantDrum });
C({ id: 'pendel-plissee', name: 'Plissee-Pendelleuchte', style: ['Romantisch'], variants: SH('puder', 'creme', 'altrosa', 'salbei', 'flieder', 'senf', 'gruen', 'bordeaux', 'nachtblau', 'blumen', 'streifen'), build: L.pendantPleat });
C({ id: 'pendel-glas', name: 'Glasglocken-Pendel mit Messingkappe', style: ['Vintage', 'Modern'], variants: GL('glas-klar', 'glas-rauch', 'glas-bernstein', 'glas-rose', 'glas-gruen', 'glas-blau', 'glas-flieder', 'glas-milch'), build: L.pendantGlass });
C({ id: 'pendel-rattan', name: 'Rattan-Kuppelleuchte', style: ['Boho', 'Landhaus'], variants: V.RATTAN, build: L.pendantRattan });
C({ id: 'pendel-papier', name: 'Papierlampe „Lampion“', style: ['Boho', 'Modern', 'Romantisch'], variants: PAPER, build: L.pendantPaper });
C({ id: 'pendel-emaille', name: 'Emaille-Pendel „Bibliothek“', style: ['Dark Academia', 'Vintage'], variants: ENAMEL, build: L.pendantEnamel });
C({ id: 'pendel-laterne', name: 'Laternen-Pendelleuchte', style: ['Vintage', 'Landhaus'], variants: MT('schwarz', 'messing', 'gold', 'bronze', 'silber', 'weiss', 'gruen-lack'), build: L.pendantLantern });
C({ id: 'pendel-tulpen', name: 'Jugendstil-Pendel mit drei Glastulpen', style: ['Vintage', 'Romantisch'], variants: GL('glas-milch', 'glas-rose', 'glas-bernstein', 'glas-gruen', 'glas-flieder', 'glas-klar', 'glas-blau'), build: L.pendantTulips });
C({ id: 'plafond-opal', name: 'Plafond „Opal“ mit Zierring', style: ['Vintage', 'Modern'], variants: MT('messing', 'gold', 'schwarz', 'chrom', 'silber', 'rosegold', 'bronze', 'weiss'), build: L.flushOpal });
C({ id: 'deckenleuchte-bluete', name: 'Deckenleuchte „Blütenkelch“', style: ['Romantisch'], variants: GL('glas-rose', 'glas-milch', 'glas-flieder', 'glas-bernstein', 'glas-klar', 'glas-gruen'), build: L.flushFlower });
C({ id: 'glaskugel-leuchte', name: 'Glaskugel-Leuchte „Perlen“', style: ['Modern', 'Romantisch'], variants: MT('messing', 'gold', 'schwarz', 'chrom', 'kupfer', 'rosegold'), build: L.globeCluster });
// Textilien
O({ id: 'gardinenstange', cat: 'Textilien', sub: 'Gardinen & Stangen', name: 'Gardinenstange mit Ringen', style: ['Klassisch'], place: 'rod', variants: MT('messing', 'gold', 'schwarz', 'silber', 'weiss', 'chrom', 'bronze', 'rosegold', 'nickel', 'kupfer'), build: B.curtainRod });
O({ id: 'vorhang-samt', cat: 'Textilien', sub: 'Gardinen & Stangen', name: 'Samtvorhang (Paar)', style: ['Dark Academia', 'Romantisch'], place: 'curtain', variants: CURTAIN_FABRICS.samt, build: B.curtainSamt });
O({ id: 'vorhang-leinen', cat: 'Textilien', sub: 'Gardinen & Stangen', name: 'Leinenvorhang (Paar)', style: ['Landhaus'], place: 'curtain', variants: CURTAIN_FABRICS.leinen, build: B.curtainLeinen });
O({ id: 'gardine-voile', cat: 'Textilien', sub: 'Gardinen & Stangen', name: 'Gardine Voile transparent', style: ['Romantisch'], place: 'curtain', variants: CURTAIN_FABRICS.voile, build: B.curtainVoile });
O({ id: 'zierkissen', cat: 'Textilien', sub: 'Kissen', name: 'Zierkissen Samt', style: ['Romantisch'], place: 'top', variants: F_CUSHION, build: B.cushion });
// Teppiche (Muster werden im Seitenverhältnis des Teppichs erzeugt: gen(S, aspect))
const rugV = (list) => list.map(([id, name, gen, hex = 0xcbb8a0]) => ({ id, name, rugKey: id + name, gen, hex }));
const persian = (field, border, accent, ink, o = {}) => (S, aspect) => P.persianRug(S, { field: c(field), border: c(border), accent: c(accent), ink: c(ink), aspect, ...o });
const PERSIAN = rugV([
  ['rot', 'Rot-Blau', persian(0x8e2a2a, 0x22304e, 0xd9b67a, 0x1b1b2a), 0x8e2a2a], ['blau', 'Blau-Creme', persian(0x2a3a5e, 0xe5d6b8, 0xa8332f, 0x16203a), 0x2a3a5e],
  ['gruen', 'Grün-Gold', persian(0x2d4a3b, 0x6a2a2a, 0xd6b062, 0x1a2a20), 0x2d4a3b], ['rose', 'Vintage Rosé', persian(0xd9a3a3, 0xf0e2cf, 0x8aa38f, 0x7a4a4a), 0xd9a3a3],
  ['beige', 'Beige verwaschen', persian(0xcbb8a0, 0x9a7a6a, 0xe8dcc8, 0x6a5a4a, { fade: 0.35 }), 0xcbb8a0],
  ['bordeaux', 'Bordeaux-Gold', persian(0x5e1a26, 0x1f2a3a, 0xc9a24e, 0x140f12), 0x5e1a26], ['nachtblau', 'Nachtblau-Rosé', persian(0x1f2a44, 0x8e4a52, 0xe6c2b6, 0x10141f), 0x1f2a44],
  ['terrakotta', 'Terrakotta-Indigo', persian(0xb2583e, 0x2c3a5a, 0xe9d2b0, 0x2a1a14), 0xb2583e],
]);
const RUG = (o) => O({ cat: 'Textilien', sub: 'Teppiche', place: 'rug', ...o });
RUG({ id: 'perserteppich', name: 'Orientteppich 200×300', style: ['Dark Academia', 'Vintage'], variants: PERSIAN, build: rugBuilder(2.0, 3.0) });
RUG({ id: 'perser-klein', name: 'Orientteppich 120×170', style: ['Dark Academia', 'Vintage'], variants: PERSIAN, build: rugBuilder(1.2, 1.7) });
RUG({ id: 'perser-gross', name: 'Orientteppich groß 250×350', style: ['Dark Academia', 'Vintage'], variants: PERSIAN, build: rugBuilder(2.5, 3.5) });
const BERBER = rugV([
  ['schwarz', 'Creme-Schwarz', (S, a) => P.berberRug(S, { field: c(0xece4d4), ink: c(0x2a2a2a), aspect: a }), 0xece4d4], ['terra', 'Creme-Terrakotta', (S, a) => P.berberRug(S, { field: c(0xece4d4), ink: c(0xb8643f), aspect: a }), 0xece4d4],
  ['rosa', 'Creme-Rosa', (S, a) => P.berberRug(S, { field: c(0xf1e8dc), ink: c(0xd99aa3), aspect: a }), 0xf1e8dc], ['salbei', 'Creme-Salbei', (S, a) => P.berberRug(S, { field: c(0xefe8dc), ink: c(0x8ea084), aspect: a }), 0xefe8dc],
  ['braun', 'Creme-Mokka', (S, a) => P.berberRug(S, { field: c(0xe9e0d0), ink: c(0x6e5544), aspect: a }), 0xe9e0d0],
]);
RUG({ id: 'berber', name: 'Berberteppich 160×230', style: ['Boho'], variants: BERBER, build: rugBuilder(1.6, 2.3, false, { pile: 0.02 }) });
RUG({ id: 'berber-gross', name: 'Berberteppich groß 250×350', style: ['Boho', 'Gemütlich'], variants: BERBER, build: rugBuilder(2.5, 3.5, false, { pile: 0.022 }) });
const plain = (hex) => (S, a) => P.plainRug(S, { color: c(hex), aspect: a });
const PLAIN = rugV([['rosa', 'Rosa', plain(0xeec5cb), 0xeec5cb], ['creme', 'Creme', plain(0xf0e8d8), 0xf0e8d8], ['salbei', 'Salbei', plain(0xb8c7ad), 0xb8c7ad], ['grau', 'Grau', plain(0xb0aea8), 0xb0aea8], ['flieder', 'Flieder', plain(0xcdbde0), 0xcdbde0],
  ['senf', 'Senf', plain(0xd3a64a), 0xd3a64a], ['tannengruen', 'Tannengrün', plain(0x34503f), 0x34503f], ['bordeaux', 'Bordeaux', plain(0x6a2230), 0x6a2230], ['himmelblau', 'Himmelblau', plain(0xb9cfe2), 0xb9cfe2]]);
RUG({ id: 'hochflor-rund', name: 'Hochflorteppich rund Ø160', style: ['Gemütlich', 'Romantisch'], variants: PLAIN, build: rugBuilder(1.6, 1.6, true, { pile: 0.025 }) });
RUG({ id: 'hochflor-rund-gross', name: 'Hochflorteppich rund Ø200', style: ['Gemütlich', 'Romantisch'], variants: PLAIN, build: rugBuilder(2.0, 2.0, true, { pile: 0.028 }) });
RUG({ id: 'hochflor-gross', name: 'Hochflorteppich 200×300', style: ['Gemütlich', 'Modern'], variants: PLAIN, build: rugBuilder(2.0, 3.0, false, { pile: 0.028, fringe: false }) });
RUG({ id: 'laeufer', name: 'Läufer 80×250', style: ['Vintage'], variants: PERSIAN, build: rugBuilder(0.8, 2.5) });
const floralR = (field, border, rose, rose2, leaf, line) => (S, a) => P.floralRug(S, { field: c(field), border: c(border), rose: c(rose), rose2: c(rose2), leaf: c(leaf), line: c(line), aspect: a });
const AUBUSSON = rugV([
  ['creme-rosa', 'Creme mit Rosen', floralR(0xf1e7d6, 0xd9a7a4, 0xd9707e, 0xf3c4c4, 0x8ea47a, 0xc9a26a), 0xf1e7d6], ['salbei', 'Salbei mit Rosen', floralR(0xc8d2bc, 0xf0e6d4, 0xd9707e, 0xf6d6c6, 0x6f8a5c, 0xb59a6a), 0xc8d2bc],
  ['himmelblau', 'Himmelblau', floralR(0xd7e2ea, 0x8ea7c4, 0xe39aa6, 0xf8e2d6, 0x8ea47a, 0xa8b8c8), 0xd7e2ea], ['schwarz', 'Schwarz mit Rosen', floralR(0x23201f, 0x5a1a26, 0xb8404e, 0xe6c6a6, 0x4f6b4a, 0xc9a24e), 0x23201f],
  ['rosa', 'Puderrosa', floralR(0xf2d8d6, 0xf7efe6, 0xc85a6e, 0xfbe0d0, 0x8ea47a, 0xd6b48a), 0xf2d8d6],
]);
RUG({ id: 'teppich-aubusson', name: 'Aubusson-Teppich mit Rosen 200×300', style: ['Romantisch', 'Vintage', 'Cottagecore'], variants: AUBUSSON, build: rugBuilder(2.0, 3.0, false, { pile: 0.008, fringe: false }) });
RUG({ id: 'teppich-aubusson-gross', name: 'Aubusson-Teppich groß 250×350', style: ['Romantisch', 'Vintage'], variants: AUBUSSON, build: rugBuilder(2.5, 3.5, false, { pile: 0.008, fringe: false }) });
const kilim = (bg, ...cols) => (S, a) => P.kilimRug(S, { bg: c(bg), colors: cols.map(c), aspect: a });
const KILIM = rugV([
  ['terra', 'Terrakotta-Indigo', kilim(0xe9dcc4, 0xb2583e, 0x2c3a5a, 0xd9a441, 0x6a2a2a), 0xb2583e], ['rosa', 'Rosé-Salbei', kilim(0xf3e6dc, 0xd99aa3, 0x8ea47a, 0xe8c27a, 0xb86a6a), 0xd99aa3],
  ['blau', 'Blau-Senf', kilim(0xece4d4, 0x3c5a8a, 0xd2a24a, 0x9ab0c8, 0x2a2a2a), 0x3c5a8a], ['natur', 'Natur-Schwarz', kilim(0xe9e0d0, 0x2a2a2a, 0xb8a58a, 0x6e5544, 0xd6c6a8), 0xe9e0d0],
]);
RUG({ id: 'teppich-kelim', name: 'Kelim-Teppich 160×230', style: ['Boho', 'Landhaus'], variants: KILIM, build: rugBuilder(1.6, 2.3, false, { pile: 0.006 }) });
RUG({ id: 'teppich-kelim-gross', name: 'Kelim-Teppich groß 200×300', style: ['Boho', 'Landhaus'], variants: KILIM, build: rugBuilder(2.0, 3.0, false, { pile: 0.006 }) });
const stripeR = (bg, ...cols) => (S, a) => P.stripeRug(S, { bg: c(bg), colors: cols.map(c), aspect: a });
RUG({ id: 'teppich-streifen', name: 'Flachgewebe gestreift 200×300', style: ['Landhaus', 'Modern'], variants: rugV([
  ['salbei', 'Creme-Salbei', stripeR(0xefe8da, 0x9fb093, 0xd6c3a6, 0x6f8a5c), 0xefe8da], ['rosa', 'Creme-Rosé', stripeR(0xf3ebe2, 0xe0a7ae, 0xd6c3a6, 0xb8737d), 0xf3ebe2],
  ['blau', 'Weiß-Blau', stripeR(0xf3f1ec, 0x5a7aa8, 0x9ab0c8, 0x2c3a5a), 0xf3f1ec], ['terra', 'Natur-Terrakotta', stripeR(0xe6d9c2, 0xb8643f, 0x6e5544, 0xd9a441), 0xe6d9c2]]), build: rugBuilder(2.0, 3.0, false, { pile: 0.006 }) });
const roundF = (field, ring, rose, leaf, line) => (S) => P.roundFloralRug(S, { field: c(field), ring: c(ring), rose: c(rose), leaf: c(leaf), line: c(line) });
RUG({ id: 'teppich-rund-blumen', name: 'Runder Blütenteppich Ø200', style: ['Romantisch', 'Cottagecore'], variants: rugV([
  ['rosa', 'Creme-Rosa', roundF(0xf1e7d6, 0xd9a7a4, 0xd9707e, 0x8ea47a, 0xc9a26a), 0xf1e7d6], ['salbei', 'Salbei', roundF(0xd2dbc6, 0x8ea47a, 0xf3c4c4, 0x6f8a5c, 0xf0e6d4), 0xd2dbc6],
  ['dunkel', 'Tannengrün-Gold', roundF(0x26392e, 0xc9a24e, 0xb8404e, 0x5f7f48, 0xe6d6b0), 0x26392e], ['blau', 'Nachtblau-Rosé', roundF(0x1f2a44, 0xe6c2b6, 0xd98a96, 0x6f8a7a, 0xc9a24e), 0x1f2a44]]), build: rugBuilder(2.0, 2.0, true, { pile: 0.01, edge: 0xe8dcc6 }) });
const jute = (hex) => (S) => P.juteRug(S, { color: c(hex) });
RUG({ id: 'teppich-jute-rund', name: 'Geflochtener Juteteppich rund Ø200', style: ['Boho', 'Landhaus'], variants: rugV([['natur', 'Natur', jute(0xc6a77a), 0xc6a77a], ['hell', 'Gebleicht', jute(0xe2d2b4), 0xe2d2b4], ['dunkel', 'Dunkel', jute(0x8f7650), 0x8f7650]]), build: rugBuilder(2.0, 2.0, true, { pile: 0.012 }) });
const vintage = (field, border, accent, ink, tint) => persian(field, border, accent, ink, { fade: 0.55, tint: c(tint) });
RUG({ id: 'teppich-vintage', name: 'Vintage-Teppich überfärbt 200×300', style: ['Vintage', 'Modern'], variants: rugV([
  ['rosa', 'Rosé', vintage(0x8e2a2a, 0x22304e, 0xd9b67a, 0x1b1b2a, 0xe0a7ae), 0xe0a7ae], ['salbei', 'Salbei', vintage(0x2d4a3b, 0x6a2a2a, 0xd6b062, 0x1a2a20, 0xa9ba9c), 0xa9ba9c],
  ['blau', 'Taubenblau', vintage(0x2a3a5e, 0xe5d6b8, 0xa8332f, 0x16203a, 0x9fb2c6), 0x9fb2c6], ['grau', 'Grau', vintage(0x8e2a2a, 0x22304e, 0xd9b67a, 0x1b1b2a, 0xb4b2ad), 0xb4b2ad],
  ['terra', 'Terrakotta', vintage(0x8e2a2a, 0x22304e, 0xd9b67a, 0x1b1b2a, 0xd08a64), 0xd08a64]]), build: rugBuilder(2.0, 3.0, false, { pile: 0.008 }) });
// Teppiche: noch mehr Muster und Größen (300×400, rund Ø250)
RUG({ id: 'perser-xxl', name: 'Orientteppich XXL 300×400', style: ['Dark Academia', 'Vintage'], variants: PERSIAN, build: rugBuilder(3.0, 4.0) });
RUG({ id: 'berber-xxl', name: 'Berberteppich XXL 300×400', style: ['Boho', 'Gemütlich'], variants: BERBER, build: rugBuilder(3.0, 4.0, false, { pile: 0.024 }) });
RUG({ id: 'teppich-aubusson-xxl', name: 'Aubusson-Teppich XXL 300×400', style: ['Romantisch', 'Vintage', 'Cottagecore'], variants: AUBUSSON, build: rugBuilder(3.0, 4.0, false, { pile: 0.008, fringe: false }) });
RUG({ id: 'teppich-kelim-xxl', name: 'Kelim-Teppich XXL 300×400', style: ['Boho', 'Landhaus'], variants: KILIM, build: rugBuilder(3.0, 4.0, false, { pile: 0.006 }) });
RUG({ id: 'hochflor-rund-xl', name: 'Hochflorteppich rund Ø250', style: ['Gemütlich', 'Modern'], variants: PLAIN, build: rugBuilder(2.5, 2.5, true, { pile: 0.03 }) });
const mcm = (b, ...cols) => (S, a) => P.midCenturyRug(S, { bg: c(b), colors: cols.map(c), aspect: a });
const MCM = rugV([
  ['senf', 'Senf-Petrol', mcm(0xefe3c9, 0xc8952e, 0x1d4d57, 0x9a4a2a, 0x2e2a28), 0xc8952e], ['rost', 'Rost-Oliv', mcm(0xe9dcc4, 0x9a4a2a, 0x6c6c45, 0xd6c3a3, 0x3e2c22), 0x9a4a2a],
  ['blau', 'Taubenblau-Sand', mcm(0xf1ece2, 0x7d90a3, 0xd6c3a3, 0x23304d, 0xc69a3e), 0x7d90a3], ['grau', 'Anthrazit-Kitt', mcm(0xd9d4ca, 0x3f4144, 0xc7bba5, 0x8c8b87, 0xae6a48), 0x3f4144],
]);
RUG({ id: 'teppich-midcentury', name: 'Mid-Century-Teppich geometrisch 200×300', style: ['Modern', 'Mid-Century'], variants: MCM, build: rugBuilder(2.0, 3.0, false, { pile: 0.01, fringe: false }) });
RUG({ id: 'teppich-midcentury-xxl', name: 'Mid-Century-Teppich XXL 300×400', style: ['Modern', 'Mid-Century'], variants: MCM, build: rugBuilder(3.0, 4.0, false, { pile: 0.01, fringe: false }) });
const dmr = (field, fg, border) => (S, a) => P.damaskRug(S, { field: c(field), fg: c(fg), border: c(border), aspect: a });
const DAMR = rugV([
  ['schwarz', 'Schwarz-Gold', dmr(0x1d1c1b, 0xa98a48, 0x2a2826), 0x1d1c1b], ['bordeaux', 'Bordeaux-Schwarz', dmr(0x5b1a28, 0x2a1416, 0x1d1c1b), 0x5b1a28],
  ['pflaume', 'Pflaume-Silber', dmr(0x3a1d33, 0x9a8f9c, 0x1b1a1e), 0x3a1d33], ['mitternacht', 'Mitternacht-Messing', dmr(0x191f33, 0xb39a64, 0x10141f), 0x191f33],
]);
RUG({ id: 'teppich-damast', name: 'Damast-Teppich „Nocturne“ 200×300', style: ['Goth', 'Dark Academia'], variants: DAMR, build: rugBuilder(2.0, 3.0, false, { pile: 0.012, fringeHex: 0x2a2826 }) });
RUG({ id: 'teppich-damast-xxl', name: 'Damast-Teppich „Nocturne“ XXL 300×400', style: ['Goth', 'Dark Academia'], variants: DAMR, build: rugBuilder(3.0, 4.0, false, { pile: 0.012, fringeHex: 0x2a2826 }) });
const fey = (field, ring, cap, leaf, star) => (S, a) => P.fairyRug(S, { field: c(field), ring: c(ring), cap: c(cap), leaf: c(leaf), star: c(star), aspect: a });
const FEY = rugV([
  ['nacht', 'Nachtblau', fey(0x1f2a40, 0xa8bfd2, 0xb6352e, 0x5a6e44, 0xf2dd9c), 0x1f2a40], ['moos', 'Moosgrün', fey(0x4f5a36, 0xd9c69a, 0xc8806a, 0x2e4a36, 0xf1e6c8), 0x4f5a36],
  ['flieder', 'Flieder', fey(0xc8bcdc, 0x7a6a9a, 0xb6352e, 0x6f8a5c, 0xffffff), 0xc8bcdc], ['creme', 'Creme', fey(0xefe6d2, 0xc69a3e, 0xb6352e, 0x6f8a5c, 0xc69a3e), 0xefe6d2],
]);
RUG({ id: 'teppich-feen', name: 'Feenteppich „Pilzkreis“ 160×230', style: ['Feenwelt', 'Cottagecore', 'Whimsy'], variants: FEY, build: rugBuilder(1.6, 2.3, false, { pile: 0.012, fringe: false }) });
RUG({ id: 'teppich-feen-rund', name: 'Feenteppich rund Ø250', style: ['Feenwelt', 'Whimsy'], variants: FEY, build: rugBuilder(2.5, 2.5, true, { pile: 0.012, edge: 0x3a3a2a }) });
const pw = (b, ...cols) => (S, a) => P.patchworkRug(S, { bg: c(b), colors: cols.map(c), aspect: a });
RUG({ id: 'teppich-patchwork', name: 'Patchwork-Teppich 200×300', style: ['Boho', 'Landhaus', 'Cottagecore'], variants: rugV([
  ['boho', 'Boho warm', pw(0xe9dcc4, 0x9a4a2a, 0xc8952e, 0x1d4d57, 0xd6c3a3, 0xae6a48, 0x5e4636), 0xc8952e], ['blau', 'Blau-Weiß', pw(0xf2efe6, 0x3f62a0, 0xc7dbeb, 0xf4f3ef, 0x1f2c4a, 0x8a9bac), 0x3f62a0],
  ['cottage', 'Cottage pastell', pw(0xf1e9dd, 0xe7a079, 0xb4a2cc, 0xa9b896, 0xf2dd9c, 0xefc4be, 0xa9c4e2), 0xe7a079], ['dunkel', 'Antik dunkel', pw(0x2a2420, 0x6b1d2b, 0x24493a, 0xa88a52, 0x23344f, 0x5e4636), 0x6b1d2b]]), build: rugBuilder(2.0, 3.0, false, { pile: 0.008 }) });
const lfr = (field, leaf, leaf2, border) => (S, a) => P.leafRug(S, { field: c(field), leaf: c(leaf), leaf2: c(leaf2), border: c(border), aspect: a });
const LEAFR = rugV([['creme', 'Creme-Grün', lfr(0xefe9dc, 0x2f6a46, 0x6f9a62, 0x2f6a46), 0xefe9dc], ['nacht', 'Dschungel Nacht', lfr(0x161c1c, 0x24493a, 0x4f7a56, 0x0f1414), 0x161c1c],
  ['sand', 'Sand-Oliv', lfr(0xd6c3a3, 0x6c6c45, 0x8f8c62, 0x9a8571), 0xd6c3a3], ['terra', 'Terrakotta', lfr(0xae6a48, 0xefe2c9, 0xd9b07a, 0x7e3a22), 0xae6a48]]);
RUG({ id: 'teppich-blaetter', name: 'Teppich „Pflanzenwelt“ mit Monstera 200×300', style: ['Boho', 'Modern'], variants: LEAFR, build: rugBuilder(2.0, 3.0, false, { pile: 0.01, fringe: false }) });
RUG({ id: 'teppich-blaetter-xxl', name: 'Teppich „Pflanzenwelt“ XXL 300×400', style: ['Boho', 'Modern'], variants: LEAFR, build: rugBuilder(3.0, 4.0, false, { pile: 0.01, fringe: false }) });
const tri = (field, line, border) => (S, a) => P.trellisRug(S, { field: c(field), line: c(line), border: border ? c(border) : null, aspect: a });
const TRELR = rugV([['creme', 'Creme-Anthrazit', tri(0xefe9dc, 0x3f4144), 0xefe9dc], ['grau', 'Grau-Weiß', tri(0x9a9893, 0xf4f3ef), 0x9a9893],
  ['sand', 'Sand-Terrakotta', tri(0xd9ccb4, 0xae6a48, 0xae6a48), 0xd9ccb4], ['blau', 'Taubenblau', tri(0x93a6b8, 0xf1ece2), 0x93a6b8]]);
RUG({ id: 'teppich-gitter', name: 'Hochflor mit Marokko-Gitter 200×300', style: ['Modern', 'Boho'], variants: TRELR, build: rugBuilder(2.0, 3.0, false, { pile: 0.026, fringe: false }) });
RUG({ id: 'teppich-gitter-xxl', name: 'Hochflor mit Marokko-Gitter XXL 300×400', style: ['Modern', 'Boho'], variants: TRELR, build: rugBuilder(3.0, 4.0, false, { pile: 0.026, fringe: false }) });
const cel = (field, moon, star) => (S, a) => P.celestialRug(S, { field: c(field), moon: c(moon), star: c(star), aspect: a });
const CELR = rugV([['nacht', 'Nachtblau-Gold', cel(0x191f33, 0xe6d6b0, 0xd8b46c), 0x191f33], ['schwarz', 'Schwarz-Silber', cel(0x1b1a1e, 0xdcdde2, 0xbfbfc2), 0x1b1a1e], ['pflaume', 'Pflaume-Rosé', cel(0x3a1d33, 0xefc4be, 0xd8b46c), 0x3a1d33]]);
RUG({ id: 'teppich-sterne', name: 'Teppich „Sternenhimmel“ mit Mondphasen 200×300', style: ['Goth', 'Whimsy', 'Feenwelt'], variants: CELR, build: rugBuilder(2.0, 3.0, false, { pile: 0.012, fringe: false }) });
RUG({ id: 'teppich-sterne-rund', name: 'Teppich „Mondnacht“ rund Ø250', style: ['Goth', 'Whimsy'], variants: CELR, build: rugBuilder(2.5, 2.5, true, { pile: 0.012, edge: 0x1b1a1e }) });
const chk = (a, b) => (S, as) => P.checkerRug(S, { a: c(a), b: c(b), aspect: as });
RUG({ id: 'teppich-schachbrett', name: 'Teppich „Welliges Schachbrett“ 160×230', style: ['Modern', 'Whimsy'], variants: rugV([['mokka', 'Mokka-Creme', chk(0x6a4a37, 0xefe6d2), 0x6a4a37], ['lila', 'Flieder-Creme', chk(0xb8a5d8, 0xf2ece6), 0xb8a5d8], ['oliv', 'Oliv-Sand', chk(0x6c6c45, 0xd9c69a), 0x6c6c45], ['schwarz', 'Schwarz-Weiß', chk(0x252527, 0xefede6), 0x252527]]), build: rugBuilder(1.6, 2.3, false, { pile: 0.02, fringe: false }) });
RUG({ id: 'teppich-rund-blumen-xl', name: 'Runder Blütenteppich Ø250', style: ['Romantisch', 'Cottagecore'], variants: rugV([
  ['rosa', 'Creme-Rosa', roundF(0xf1e7d6, 0xd9a7a4, 0xd9707e, 0x8ea47a, 0xc9a26a), 0xf1e7d6], ['taube', 'Taubenblau-Creme', roundF(0xb7c4cf, 0xefe6d2, 0xe7a079, 0x6f8270, 0xf1e9dd), 0xb7c4cf],
  ['schwarz', 'Schwarz-Rosé', roundF(0x1f1c1c, 0xc39a9e, 0x8e2f3c, 0x3f5a3f, 0xa98a48), 0x1f1c1c]]), build: rugBuilder(2.5, 2.5, true, { pile: 0.01, edge: 0xe8dcc6 }) });
RUG({ id: 'teppich-jute-rund-xl', name: 'Geflochtener Juteteppich rund Ø250', style: ['Boho', 'Landhaus'], variants: rugV([['natur', 'Natur', jute(0xc6a77a), 0xc6a77a], ['hell', 'Gebleicht', jute(0xe2d2b4), 0xe2d2b4], ['grau', 'Grau gewaschen', jute(0xa8a090), 0xa8a090]]), build: rugBuilder(2.5, 2.5, true, { pile: 0.014 }) });
// Deko
O({ id: 'vase-amphore', cat: 'Deko', sub: 'Vasen & Blumen', name: 'Vase Amphore', style: ['Vintage'], place: 'top', variants: cur(CE('weiss', 'creme', 'terrakotta', 'seladon', 'kobalt', 'sand', 'steingrau', 'schwarz', 'dunkelgruen', 'gold', 'altrosa', 'rosa', 'flieder', 'salbei', 'bordeaux', 'honig'), ['weiss', 'terrakotta', 'seladon', 'kobalt', 'sand', 'schwarz', 'honig'], [PL.glaze('ocker'), PL.glaze('petrol'), PL.matteGlaze('kitt'), PL.glaze('ziegel')]), build: B.vaseAmphore });
O({ id: 'vase-bauch', cat: 'Deko', sub: 'Vasen & Blumen', name: 'Bauchige Vase', style: ['Romantisch'], place: 'top', variants: cur(CE('rosa', 'altrosa', 'flieder', 'weiss', 'creme', 'perlmutt', 'salbei', 'mint', 'himmelblau', 'pfirsich', 'lavendel', 'gold', 'dunkelgruen', 'terrakotta', 'schwarz'), ['rosa', 'flieder', 'perlmutt', 'himmelblau', 'pfirsich', 'weiss', 'gold'], [PL.glaze('lachs'), PL.glaze('butter'), PL.glaze('eisblau')]), build: B.vaseBauch });
O({ id: 'krug', cat: 'Deko', sub: 'Vasen & Blumen', name: 'Keramikkrug', style: ['Landhaus'], place: 'top', variants: cur(CE('creme', 'sprenkel', 'sand', 'weiss', 'salbei', 'terrakotta', 'honig', 'kobalt', 'steingrau', 'altrosa', 'rosa', 'flieder', 'dunkelgruen', 'schwarz', 'gold'), ['creme', 'sprenkel', 'sand', 'steingrau', 'kobalt', 'honig', 'terrakotta'], [PL.matteGlaze('taupe'), PL.glaze('taubenblau'), PL.glaze('elfenbein')]), build: B.vaseKrug });
O({ id: 'tulpen', cat: 'Deko', sub: 'Vasen & Blumen', name: 'Tulpen in Glasvase', style: ['Romantisch'], place: 'top', variants: FL('rosa', 'weiss', 'rot', 'gelb', 'flieder', 'orange', 'pfirsich', 'schwarz', 'lachs', 'magenta'), build: B.tulips });
O({ id: 'rosen', cat: 'Deko', sub: 'Vasen & Blumen', name: 'Rosenstrauß in Vase', style: ['Romantisch'], place: 'top', variants: FL('rosa', 'weiss', 'rot', 'gelb', 'flieder', 'pfirsich', 'bordeaux', 'creme', 'koralle', 'lachs'), build: B.roses });
O({ id: 'pampas', cat: 'Deko', sub: 'Vasen & Blumen', name: 'Bodenvase mit Pampasgras', style: ['Boho'], place: 'floor', variants: CE('weiss', 'creme', 'altrosa', 'terrakotta', 'schwarz', 'sand', 'steingrau', 'matt-schwarz', 'matt-weiss', 'sprenkel', 'honig'), build: B.pampas });
O({ id: 'kerzenstaender', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Kerzenleuchter 3-armig', style: ['Dark Academia', 'Vintage'], place: 'top', variants: MT('messing', 'gold', 'schwarz', 'silber', 'bronze', 'rosegold', 'kupfer', 'nickel'), build: B.candles });
O({ id: 'buecherstapel', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Bücherstapel antik', style: ['Dark Academia'], place: 'top', variants: [{ id: 'mix', name: 'Gemischt', hex: 0x5b2a2a }], build: B.books });
O({ id: 'globus', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Globus antik', style: ['Dark Academia'], place: 'top', variants: [{ id: 'antik', name: 'Antik', hex: 0xc9b892 }], build: B.globe });
O({ id: 'parfumtablett', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Tablett mit Flakons', style: ['Romantisch'], place: 'top', variants: MT('gold', 'silber', 'messing', 'rosegold', 'chrom', 'kupfer'), build: B.perfumeTray });
O({ id: 'wanduhr', cat: 'Deko', sub: 'Wanddeko', name: 'Wanduhr römisch', style: ['Vintage'], place: 'wall', variants: MT('messing', 'schwarz', 'silber', 'gold', 'bronze', 'kupfer', 'rosegold', 'weiss'), build: B.clock });
const FRAMES = [...MT('gold', 'schwarz'), ...WD('weiss', 'nussbaum'), ...MT('messing', 'silber', 'rosegold'), ...WD('eiche', 'mahagoni', 'altrosa', 'salbei', 'dunkelgruen', 'bordeaux')];
const ARTNAMES = { blumen: 'Blumenstillleben', landschaft: 'Landschaft', abstrakt: 'Abstrakt Rosé', botanik: 'Botanik-Druck Farn' };
ARTWORKS.forEach((art) => O({ id: `bild-${art}`, cat: 'Deko', sub: 'Wanddeko', name: `Bild „${ARTNAMES[art]}“`, style: art === 'botanik' || art === 'blumen' ? ['Dark Academia', 'Vintage'] : ['Romantisch'], place: 'wall', variants: FRAMES, build: DK.picture({ blumen: 'stillleben', landschaft: 'landschaft', abstrakt: 'rose', botanik: 'farnstudie' }[art], art === 'abstrakt' ? 'slim' : 'ornate') }));
O({ id: 'pfingstrosen', cat: 'Deko', sub: 'Vasen & Blumen', name: 'Pfingstrosen in Porzellanvase', style: ['Romantisch'], place: 'top', variants: FL('rosa', 'weiss', 'rot', 'gelb', 'flieder', 'koralle', 'magenta', 'pfirsich', 'creme', 'bordeaux'), build: B.peonies });
O({ id: 'lavendel-krug', cat: 'Deko', sub: 'Vasen & Blumen', name: 'Lavendel im Krug', style: ['Landhaus', 'Romantisch'], place: 'top', variants: CE('weiss', 'creme', 'flieder', 'salbei', 'terrakotta', 'sprenkel', 'sand', 'lavendel', 'kobalt', 'matt-weiss'), build: B.lavender });
O({ id: 'trockenblumen', cat: 'Deko', sub: 'Vasen & Blumen', name: 'Trockenblumenstrauß', style: ['Boho', 'Vintage'], place: 'top', variants: CE('weiss', 'creme', 'altrosa', 'terrakotta', 'schwarz', 'sand', 'honig', 'steingrau', 'sprenkel', 'rosa', 'matt-schwarz'), build: B.driedFlowers });
O({ id: 'obstschale', cat: 'Deko', sub: 'Vasen & Blumen', name: 'Obstschale auf Fuß', style: ['Landhaus', 'Vintage'], place: 'top', variants: CE('weiss', 'altrosa', 'salbei', 'dunkelgruen', 'gold', 'seladon', 'kobalt', 'creme', 'sprenkel', 'silber'), build: B.fruitBowl });
O({ id: 'teeservice', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Teeservice mit Goldrand', style: ['Romantisch', 'Vintage'], place: 'top', variants: CE('weiss', 'rosa', 'flieder', 'salbei', 'dunkelgruen', 'himmelblau', 'mint', 'pfirsich', 'kobalt', 'bordeaux', 'perlmutt'), build: B.teaSet });
O({ id: 'etagere', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Etagere mit Macarons', style: ['Romantisch'], place: 'top', variants: CE('weiss', 'rosa', 'flieder', 'salbei', 'gold', 'mint', 'pfirsich', 'himmelblau', 'perlmutt', 'lavendel'), build: B.cakeStand });
O({ id: 'laterne', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Laterne mit Kerze', style: ['Landhaus', 'Vintage'], place: 'top', variants: MT('messing', 'gold', 'schwarz', 'silber', 'weiss', 'bronze', 'kupfer', 'salbei-lack', 'creme-lack', 'gruen-lack'), build: B.lantern });
O({ id: 'kristall-leuchter', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Kerzenleuchter mit Kristallbehang', style: ['Romantisch', 'Vintage'], place: 'top', variants: MT('gold', 'messing', 'silber', 'rosegold', 'chrom', 'bronze'), build: B.crystalCandle });
O({ id: 'schmuckkaestchen', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Schmuckkästchen aus Samt', style: ['Romantisch'], place: 'top', variants: V.FABRIC.filter((f) => f.velvet), build: B.jewelryBox });
O({ id: 'bueste', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Antike Büste „Venus“', style: ['Dark Academia', 'Vintage'], place: 'top', variants: CE('weiss', 'creme', 'schwarz', 'dunkelgruen', 'gold', 'steingrau', 'sand', 'matt-weiss', 'silber', 'kupfer', 'altrosa'), build: B.bust });
O({ id: 'schreibmaschine', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Schreibmaschine Retro', style: ['Vintage', 'Dark Academia'], place: 'top', variants: cur(PA('rosa', 'mint', 'creme', 'himmelblau', 'schwarz', 'rot', 'tuerkis', 'butter', 'flaschengruen', 'flieder'), ['creme', 'schwarz', 'tuerkis', 'butter', 'himmelblau', 'rot'], [PL.enamel('ziegel'), PL.enamel('mokka'), PL.enamel('taupe'), PL.enamel('kobalt'), PL.enamel('petrol')]), build: B.typewriter });
O({ id: 'sanduhr', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Sanduhr', style: ['Dark Academia', 'Vintage'], place: 'top', variants: W_SMALL, build: B.hourglass });
O({ id: 'grammophon', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Grammophon mit Messingtrichter', style: ['Vintage', 'Dark Academia'], place: 'top', variants: W_SMALL, build: B.gramophone });
O({ id: 'wandteller', cat: 'Deko', sub: 'Wanddeko', name: 'Wandteller-Set mit Blumen', style: ['Romantisch', 'Landhaus', 'Vintage'], place: 'wall', variants: CE('weiss', 'altrosa', 'flieder', 'salbei', 'dunkelgruen', 'gold', 'kobalt', 'himmelblau', 'rosa', 'bordeaux'), build: B.wallPlates });
O({ id: 'makramee', cat: 'Deko', sub: 'Wanddeko', name: 'Makramee-Wandbehang', style: ['Boho'], place: 'wall', variants: CE('weiss', 'creme', 'altrosa', 'salbei', 'terrakotta', 'sand', 'senf', 'rosa', 'lavendel', 'petrol'), build: B.macrame });
O({ id: 'herbarium', cat: 'Deko', sub: 'Wanddeko', name: 'Herbarium-Rahmen (3er-Set)', style: ['Dark Academia', 'Vintage', 'Landhaus'], place: 'wall', variants: FRAMES, build: B.herbarium });
O({ id: 'wandregal', cat: 'Deko', sub: 'Wanddeko', name: 'Wandregal mit Konsolen & Haken', style: ['Landhaus', 'Vintage'], place: 'wall', variants: W_LAND, build: B.wallShelf });
// Bilder mit Motiven (modern, Pflanzen, Cottagecore, Goth) in hübschen Rahmen
const FR_SLIM = [...MT('schwarz'), ...WD('eiche', 'esche', 'nussbaum', 'weiss', 'altrosa', 'salbei'), ...MT('gold', 'messing', 'silber')];
const FR_ORNATE = [...MT('gold', 'messing', 'silber', 'bronze', 'rosegold'), ...WD('nussbaum', 'mahagoni', 'ebenholz', 'weiss', 'creme', 'puder', 'salbei')];
const FR_GOTH = [...MT('schwarz', 'gold', 'bronze', 'silber'), ...WD('ebenholz', 'mahagoni', 'bordeaux', 'nachtblau', 'dunkelgruen')];
const ART_STYLE = { modern: ['Modern', 'Boho'], botanik: ['Landhaus', 'Modern'], cottage: ['Cottagecore', 'Landhaus', 'Romantisch'], goth: ['Goth', 'Dark Academia'] };
const PIC = (id, frame, variants, size = 1) => O({ id: `bild-${id}`, cat: 'Deko', sub: 'Bilder & Kunstdrucke', name: `Bild „${MOTIFS[id].name}“`, style: ART_STYLE[MOTIFS[id].group], place: 'wall', variants, build: DK.picture(id, frame, size) });
PIC('boegen', 'slim', FR_SLIM); PIC('formen', 'slim', FR_SLIM); PIC('linie', 'slim', FR_SLIM); PIC('sonne', 'slim', FR_SLIM);
PIC('monstera', 'slim', FR_SLIM); PIC('eukalyptus', 'slim', FR_SLIM); PIC('farnstudie', 'ornate', FR_ORNATE); PIC('zitronen', 'ornate', FR_ORNATE);
PIC('blumenwiese', 'ornate', FR_ORNATE); PIC('cottage', 'ornate', FR_ORNATE, 1.15); PIC('pilze', 'oval', FR_ORNATE); PIC('erdbeeren', 'oval', FR_ORNATE, 0.8);
PIC('mond', 'ornate', FR_GOTH); PIC('rabe', 'oval', FR_GOTH); PIC('dunkleblumen', 'ornate', FR_GOTH, 1.3); PIC('vanitas', 'ornate', FR_GOTH, 1.1); PIC('motte', 'oval', FR_GOTH);
const GAL = (id, name, motifs, style, variants) => O({ id: `galerie-${id}`, cat: 'Deko', sub: 'Bilder & Kunstdrucke', name, style, place: 'wall', variants, build: DK.gallery(motifs) });
GAL('cottage', 'Bildergalerie „Cottage“ (5 Rahmen)', ['pilze', 'blumenwiese', 'erdbeeren', 'cottage', 'zitronen'], ['Cottagecore', 'Landhaus'], FR_ORNATE);
GAL('goth', 'Bildergalerie „Mitternacht“ (5 Rahmen)', ['mond', 'vanitas', 'rabe', 'motte', 'dunkleblumen'], ['Goth', 'Dark Academia'], FR_GOTH);
GAL('botanik', 'Bildergalerie „Botanik“ (5 Rahmen)', ['monstera', 'farnstudie', 'eukalyptus', 'zitronen', 'formen'], ['Landhaus', 'Modern'], FR_SLIM);
// Zimmerpflanzen
const POTS = CE('terrakotta', 'weiss', 'sand', 'steingrau', 'salbei', 'rosa', 'schwarz', 'matt-weiss', 'sprenkel', 'kobalt', 'senf', 'dunkelgruen');
const PLANT = (o) => O({ cat: 'Deko', sub: 'Zimmerpflanzen', ...o });
PLANT({ id: 'geigenfeige', name: 'Geigenfeige im Übertopf', style: ['Modern', 'Boho'], place: 'floor', variants: POTS, build: DK.fiddleFig });
PLANT({ id: 'olivenbaum', name: 'Olivenbäumchen im Topf', style: ['Landhaus', 'Modern'], place: 'floor', variants: [...CE('terrakotta', 'sand', 'weiss', 'steingrau', 'matt-schwarz', 'sprenkel'), ...CE('salbei', 'kobalt')], build: DK.oliveTree });
PLANT({ id: 'farn-staender', name: 'Bostonfarn auf Holzständer', style: ['Vintage', 'Dark Academia', 'Landhaus'], place: 'floor', variants: W_LAND, build: DK.fernStand });
PLANT({ id: 'efeutute', name: 'Efeutute (hängend)', style: ['Boho', 'Landhaus'], place: 'top', variants: POTS, build: DK.pothos });
PLANT({ id: 'sukkulenten', name: 'Sukkulenten & Kaktus auf Brett', style: ['Modern', 'Boho'], place: 'top', variants: POTS, build: DK.succulentSet });
PLANT({ id: 'orchidee', name: 'Orchidee im Keramiktopf', style: ['Romantisch', 'Modern'], place: 'top', variants: CE('weiss', 'rosa', 'perlmutt', 'salbei', 'lavendel', 'kobalt', 'gold', 'schwarz'), build: DK.orchidPot });
PLANT({ id: 'blumenampel', name: 'Blumenampel aus Makramee', style: ['Boho'], place: 'ceiling', variants: POTS, build: DK.hangingPlanter });
// Pflanzenregale & Vitrinen
const VIT = (o) => O({ cat: 'Möbel', sub: 'Pflanzenregale & Vitrinen', place: 'floor', ...o });
VIT({ id: 'blumentreppe', name: 'Blumentreppe mit Pflanzen', style: ['Landhaus', 'Boho'], variants: W_LAND, build: DK.plantStairs });
VIT({ id: 'pflanzenregal-bogen', name: 'Pflanzenregal „Orangerie“ mit Bogen', style: ['Romantisch', 'Vintage'], variants: MT('schwarz', 'weiss', 'messing', 'gold', 'gruen-lack', 'salbei-lack', 'creme-lack', 'rosa-lack', 'bronze'), build: DK.plantShelfArch });
VIT({ id: 'pflanzenstaender', name: 'Pflanzenständer mit Hängepflanze', style: ['Modern', 'Boho'], variants: W_MOD, build: DK.plantStand });
VIT({ id: 'glasvitrine', name: 'Glasvitrine mit Kuriositäten', style: ['Dark Academia', 'Vintage'], variants: MT('messing', 'gold', 'schwarz', 'bronze', 'silber', 'weiss', 'gruen-lack'), build: DK.glassCabinet });
VIT({ id: 'gewaechshaus-vitrine', name: 'Gewächshausvitrine mit Satteldach', style: ['Landhaus', 'Romantisch'], variants: [...MT('weiss', 'schwarz', 'gruen-lack', 'salbei-lack', 'messing'), ...WD('eiche', 'gekalkt', 'nussbaum')], build: DK.greenhouseSmall });
VIT({ id: 'pflanzenvitrine-gross', name: 'Große Pflanzenvitrine (Gewächshausschrank) mit Pflanzen', style: ['Landhaus', 'Romantisch', 'Dark Academia'], variants: [...MT('schwarz', 'weiss', 'messing', 'gruen-lack', 'salbei-lack', 'bronze'), ...WD('eiche', 'nussbaum', 'gekalkt', 'mahagoni')], build: DK.greenhouseLarge });
O({ id: 'terrarium', cat: 'Deko', sub: 'Zimmerpflanzen', name: 'Glas-Terrarium mit Sukkulenten', style: ['Modern', 'Boho'], place: 'top', variants: MT('messing', 'gold', 'schwarz', 'kupfer', 'rosegold', 'chrom'), build: DK.terrarium });
O({ id: 'glasglocke-pilze', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Glasglocke mit Moos & Fliegenpilzen', style: ['Cottagecore', 'Landhaus'], place: 'top', variants: W_SMALL, build: DK.cloche('pilze') });
O({ id: 'glasglocke-rose', cat: 'Deko', sub: 'Kerzen & Accessoires', name: 'Glasglocke mit getrockneter Rose', style: ['Goth', 'Romantisch', 'Dark Academia'], place: 'top', variants: W_SMALL, build: DK.cloche('rose') });
// Vasen & Sträuße (verschiedene Formen, Materialien und Blumen)
const VASE = (o) => O({ cat: 'Deko', sub: 'Vasen & Blumen', place: 'top', ...o });
VASE({ id: 'vase-rillen', name: 'Rillenvase mit Eukalyptus', style: ['Modern', 'Landhaus'], variants: CE('matt-weiss', 'sand', 'steingrau', 'sprenkel', 'salbei', 'seladon', 'terrakotta', 'matt-schwarz', 'rosa', 'senf'), build: DK.vaseFluted });
VASE({ id: 'vase-henkel', name: 'Henkelamphore mit Olivenzweigen', style: ['Vintage', 'Landhaus'], variants: CE('terrakotta', 'sand', 'weiss', 'schwarz', 'kobalt', 'seladon', 'honig', 'steingrau'), build: DK.vaseHandles });
VASE({ id: 'vase-mohn', name: 'Glaskugelvase mit Mohnblüten', style: ['Romantisch', 'Landhaus'], variants: GL('glas-klar', 'glas-rose', 'glas-gruen', 'glas-bernstein', 'glas-blau', 'glas-flieder', 'glas-rauch'), build: DK.vaseGlassPoppy });
VASE({ id: 'vase-flaschen', name: 'Drei Glasfläschchen mit Einzelblüten', style: ['Romantisch', 'Boho'], variants: GL('glas-bernstein', 'glas-rose', 'glas-gruen', 'glas-blau', 'glas-klar', 'glas-flieder', 'glas-rauch'), build: DK.budVases });
VASE({ id: 'hortensien', name: 'Hortensien in Kugelvase', style: ['Romantisch', 'Landhaus'], variants: FL('blau', 'rosa', 'weiss', 'flieder', 'creme', 'magenta', 'lachs'), build: DK.hydrangeas });
VASE({ id: 'milchkanne-wildblumen', name: 'Wildblumen in Emaille-Milchkanne', style: ['Cottagecore', 'Landhaus'], variants: CE('creme', 'weiss', 'himmelblau', 'salbei', 'rosa', 'mint', 'schwarz'), build: DK.milkCanFlowers });
VASE({ id: 'schleierkraut', name: 'Schleierkraut in Glasflasche', style: ['Romantisch', 'Landhaus'], variants: GL('glas-klar', 'glas-gruen', 'glas-bernstein', 'glas-rose', 'glas-milch', 'glas-blau'), build: DK.babysBreath });
VASE({ id: 'rittersporn', name: 'Bodenvase mit Rittersporn', style: ['Landhaus', 'Romantisch'], place: 'floor', variants: CE('weiss', 'kobalt', 'creme', 'himmelblau', 'sand', 'seladon', 'terrakotta', 'schwarz'), build: DK.delphinium });
VASE({ id: 'eukalyptus-bodenvase', name: 'Rillen-Bodenvase mit Eukalyptus', style: ['Modern', 'Boho'], place: 'floor', variants: CE('sand', 'matt-weiss', 'steingrau', 'terrakotta', 'matt-schwarz', 'sprenkel', 'salbei', 'honig'), build: DK.eucalyptusFloor });
VASE({ id: 'baumwolle-krug', name: 'Baumwollzweige im Steingutkrug', style: ['Landhaus', 'Cottagecore'], variants: CE('sprenkel', 'sand', 'matt-weiss', 'steingrau', 'creme', 'kobalt', 'terrakotta'), build: DK.cottonJug });
VASE({ id: 'trockenstrauss-dunkel', name: 'Dunkler Trockenstrauß mit Rosen', style: ['Goth', 'Dark Academia'], variants: CE('matt-schwarz', 'schwarz', 'bordeaux', 'dunkelgruen', 'steingrau', 'gold'), build: DK.darkBouquet });
VASE({ id: 'vase-wellen', name: 'Wellenrand-Vase mit Ranunkeln', style: ['Romantisch', 'Modern'], variants: CE('rosa', 'weiss', 'pfirsich', 'lavendel', 'mint', 'himmelblau', 'perlmutt', 'senf', 'salbei'), build: DK.vaseWavy });
// weitere Deko
const ACC = (o) => O({ cat: 'Deko', sub: 'Kerzen & Accessoires', place: 'top', ...o });
ACC({ id: 'stumpenkerzen', name: 'Stumpenkerzen auf Goldtablett', style: ['Romantisch', 'Dark Academia'], variants: [{ id: 'creme', name: 'Creme', hex: 0xf3ead6 }, { id: 'rosa', name: 'Rosé', hex: 0xefc6c6 }, { id: 'salbei', name: 'Salbei', hex: 0xbac6ad }, { id: 'bordeaux', name: 'Bordeaux', hex: 0x6a1e2a }, { id: 'schwarz', name: 'Schwarz', hex: 0x222023 }, { id: 'flieder', name: 'Flieder', hex: 0xcfc0e2 }, { id: 'senf', name: 'Senf', hex: 0xd2a24a }, { id: 'tannengruen', name: 'Tannengrün', hex: 0x2c4a3a }], build: DK.pillarCandles });
ACC({ id: 'buchstuetzen', name: 'Bücherreihe mit Buchstützen', style: ['Dark Academia', 'Vintage'], variants: MT('messing', 'gold', 'schwarz', 'bronze', 'silber', 'kupfer'), build: DK.bookends });
ACC({ id: 'schachspiel', name: 'Schachspiel aus Holz', style: ['Dark Academia', 'Vintage'], variants: W_SMALL, build: DK.chess });
ACC({ id: 'kaminuhr', name: 'Kaminuhr im Holzgehäuse', style: ['Vintage', 'Dark Academia'], variants: W_SMALL, build: DK.mantelClock });
ACC({ id: 'kristalle', name: 'Kristallgruppe (Heilsteine)', style: ['Goth', 'Boho'], variants: GEMS, build: DK.crystals });
ACC({ id: 'duftkerze', name: 'Duftkerze im Glas mit Holzdeckel', style: ['Modern', 'Gemütlich'], variants: GL('glas-bernstein', 'glas-klar', 'glas-rauch', 'glas-rose', 'glas-gruen', 'glas-milch'), build: DK.jarCandle });
// Spiegel
O({ id: 'spiegel-rund', cat: 'Spiegel', sub: 'Spiegel', name: 'Spiegel rund', style: ['Modern', 'Romantisch'], place: 'wall', variants: MT('messing', 'gold', 'schwarz', 'silber', 'weiss', 'rosegold', 'chrom', 'kupfer', 'bronze'), build: B.mirrorRound });
O({ id: 'spiegel-bogen', cat: 'Spiegel', sub: 'Spiegel', name: 'Bogenspiegel', style: ['Romantisch'], place: 'wall', variants: [...MT('gold', 'schwarz'), ...WD('weiss', 'nussbaum'), ...MT('messing', 'rosegold', 'silber'), ...WD('eiche', 'altrosa', 'salbei', 'nachtblau')], build: B.mirrorArch });
O({ id: 'spiegel-barock', cat: 'Spiegel', sub: 'Spiegel', name: 'Barockspiegel', style: ['Vintage', 'Dark Academia'], place: 'wall', variants: MT('gold', 'silber', 'weiss', 'messing', 'bronze', 'rosegold', 'schwarz'), build: B.mirrorBaroque });
O({ id: 'spiegel-sonne', cat: 'Spiegel', sub: 'Spiegel', name: 'Sonnenspiegel', style: ['Boho', 'Vintage'], place: 'wall', variants: MT('gold', 'messing', 'schwarz', 'rosegold', 'kupfer', 'silber', 'bronze'), build: B.mirrorSun });
O({ id: 'standspiegel', cat: 'Spiegel', sub: 'Spiegel', name: 'Standspiegel Bogen', style: ['Romantisch'], place: 'floor', variants: [...MT('gold', 'schwarz'), ...WD('weiss', 'eiche', 'nussbaum', 'altrosa', 'salbei', 'puder'), ...MT('messing', 'rosegold')], build: B.mirrorStand });
O({ id: 'spiegel-facette', cat: 'Spiegel', sub: 'Spiegel', name: 'Facettenspiegel oval', style: ['Romantisch', 'Vintage'], place: 'wall', variants: MT('gold', 'messing', 'silber', 'schwarz', 'rosegold', 'chrom', 'bronze'), build: B.mirrorFacet });
O({ id: 'spiegel-holzrahmen', cat: 'Spiegel', sub: 'Spiegel', name: 'Wandspiegel „Bibliothek“ mit Holzrahmen', style: ['Dark Academia', 'Landhaus'], place: 'wall', variants: W_DARK, build: B.mirrorWoodRect });
O({ id: 'spiegel-rattanblume', cat: 'Spiegel', sub: 'Spiegel', name: 'Rattan-Blumenspiegel', style: ['Boho', 'Romantisch'], place: 'wall', variants: V.RATTAN, build: B.mirrorRattan });
O({ id: 'spiegel-welle', cat: 'Spiegel', sub: 'Spiegel', name: 'Wellenspiegel', style: ['Modern', 'Romantisch'], place: 'wall', variants: cur(PA('rosa', 'mint', 'creme', 'himmelblau', 'schwarz', 'rot', 'flieder', 'salbei', 'pfirsich', 'butter', 'weiss'), ['creme', 'schwarz', 'flieder', 'butter', 'weiss', 'pfirsich'], [PL.enamel('terrakotta'), PL.enamel('ocker'), PL.enamel('eisblau'), PL.enamel('kitt')]), build: B.mirrorWavy });
O({ id: 'bodenspiegel-gold', cat: 'Spiegel', sub: 'Spiegel', room: 'schlafen', name: 'Bodenspiegel „Versailles“', style: ['Romantisch', 'Vintage'], place: 'floor', variants: MT('gold', 'messing', 'silber', 'schwarz', 'rosegold', 'bronze', 'weiss'), build: B.mirrorFloorGold });
// Innentüren (place 'door': werden in eine Türöffnung eingebaut; erste Farbe = Ausstellungsstück)
const DV = (first) => [V.DOOR.find((v) => v.id === first), ...V.DOOR.filter((v) => v.id !== first)];
const D = (o) => O({ cat: 'Türen', sub: 'Innentüren', place: 'door', ...o });
D({ id: 'tuer-altbau', name: 'Altbau-Kassettentür mit Verdachung', style: ['Vintage', 'Dark Academia', 'Romantisch'], variants: DV('weiss'), build: B.doorAltbau });
D({ id: 'tuer-kassette2', name: 'Kassettentür 2 Füllungen', style: ['Landhaus', 'Vintage'], variants: DV('salbei'), build: B.doorPanel2 });
D({ id: 'tuer-sprossen', name: 'Sprossen-Glastür', style: ['Vintage', 'Dark Academia', 'Modern'], variants: DV('schwarz'), build: B.doorMuntin });
D({ id: 'tuer-ornamentglas', name: 'Glastür mit geätztem Ornamentglas', style: ['Romantisch', 'Vintage'], variants: DV('creme'), build: B.doorEtched });
D({ id: 'tuer-landhaus', name: 'Landhaus-Brettertür mit Langbändern', style: ['Landhaus', 'Boho'], variants: DV('eiche'), build: B.doorPlank });
D({ id: 'tuer-lamellen', name: 'Lamellentür', style: ['Landhaus', 'Romantisch'], variants: DV('hellblau'), build: B.doorLouvre });
D({ id: 'tuer-bogen', name: 'Stiltür mit Rundbogen-Füllung', style: ['Romantisch', 'Vintage'], variants: DV('rose'), build: B.doorArch });
D({ id: 'tuer-barock', name: 'Barocktür mit Rosetten & Goldstuck', style: ['Dark Academia', 'Vintage', 'Romantisch'], variants: DV('dunkelgruen'), build: B.doorBaroque });
D({ id: 'tuer-modern', name: 'Glatte Tür „Puro“ modern', style: ['Modern'], variants: DV('nussbaum'), build: B.doorModern });
D({ id: 'tuer-pendel', name: 'Pendeltür mit Bullauge', style: ['Vintage', 'Landhaus'], variants: DV('bordeaux'), build: B.doorSwing });

// Moderne & Mid-Century-Möbel, TV-Kommoden, Wandregale (models-modern.js)
MODERN_PRODUCTS.forEach(O);
// Große Bilder, runde & ovale Rahmen, Bildersets bis zur Petersburger Hängung (models-art.js)
ART_PRODUCTS.forEach(O);
// Badewannen & WCs, Wand- und Tischleuchten, Deko-Stapel, Pflanzenvitrinen & Pflanzenlampen (models-extra.js)
EXTRA_PRODUCTS.forEach(O);
// Sortiment „Wohnwelt modern“: organische Möbel, Leuchten, Spiegel, Kissen & Plaids, Vasen, Kerzen, Dekostapel (models-sortiment.js),
// große moderne Kunst & Teppiche in organischen Formen (models-kunst.js). Immer HINTER allen älteren Artikeln einhängen
// (diversify/patternsFor vergibt Stoffmuster der Reihe nach – davor eingefügt würden sich die Muster alter Artikel ändern).
SORTIMENT_PRODUCTS.forEach(O);
KUNST_PRODUCTS.forEach(O);
RUG_PRODUCTS.forEach(O);

// ================================================================ FARBVIELFALT (läuft über alle Artikel)
// Jeder Artikel bekommt eigene Nuancen (z.B. „Samt Merlot“ statt überall dasselbe Bordeaux), ein Teil der Artikel
// verzichtet ganz auf Rot/Rosa/Grün, dafür kommen stilpassende neue Töne dazu. Polstermöbel & Kissen bekommen
// eine eigene Auswahl an Stoffmustern. Entfernte Farben bleiben als p.legacy erhalten (alte Spielstände).
const FABRIC_TK = new Set(['samt', 'leder', 'boucle', 'cord', 'leinen', 'wolle', 'chenille', 'tweed']);
const LEATHER_OK = new Set(['cognac', 'mokka', 'haselnuss', 'schwarz', 'taupe', 'ocker', 'nachtblau', 'petrol', 'kitt', 'sand', 'greige', 'anthrazit', 'rost', 'ziegel', 'mitternacht', 'aubergine', 'elfenbein', 'nude', 'terrakotta']);
const LEGACY_PATTERNS = new Set(V.PATTERNED);
const shuffle = (list, key) => list.map((x) => [PL.hashOf(key + x), x]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
function newVariant(tk, fam) {
  if (tk === 'schirm') return { id: 'schirm-' + fam, name: 'Schirm ' + PL.TONE_NAMES[fam], hex: PL.TONES[fam][0][1], fam, tk };
  const ctor = { samt: PL.velvet, leder: PL.leather, boucle: PL.boucle, cord: PL.cord, leinen: PL.linen, wolle: PL.wool, chenille: PL.chenille, tweed: PL.tweed, lack: PL.lacquer, glasur: PL.glaze, matt: PL.matteGlaze, emaille: PL.enamel }[tk];
  return ctor ? ctor(fam) : null;
}
function diversify(p) {
  if (p.kind !== 'object' || !p.variants || p.variants.length < 2 || p.place === 'door' || p.place === 'rug' || p.variants.some((v) => v.rugKey)) return;
  const curated = !!p.variants.curated, legacy = [...(p.variants.legacy || [])];
  let list = [...p.variants];
  const upholstered = (p.cat === 'Möbel' || p.cat === 'Textilien') && p.place !== 'curtain' && list.filter((v) => v.velvet || v.leather || (v.weave && !v.pattern)).length >= 3;
  if (!curated) {
    // 1) Rot/Rosa/Grün: ganz weglassen oder auf wenige, artikeltypische Töne begrenzen
    const st = p.style?.[0] || 'Klassisch', noRPG = PL.hashOf(p.id + '|rpg') < (PL.NO_RPG_CHANCE[st] ?? 0.45);
    const limit = { rot: noRPG ? 0 : 1 + (PL.hashOf(p.id + 'r') < 0.4), rosa: noRPG ? 0 : 1 + (PL.hashOf(p.id + 'p') < 0.5), gruen: noRPG ? 0 : 1 + (PL.hashOf(p.id + 'g') < 0.5) };
    const count = { rot: 0, rosa: 0, gruen: 0 };
    let patterns = 0;
    const kept = [];
    for (const v of shuffle(list, p.id)) {
      const f = PL.famOf(v), g = f && PL.rpgOf(f.fam);
      if (g && count[g] >= limit[g]) { legacy.push(v); continue; }
      if (LEGACY_PATTERNS.has(v) && upholstered && v !== list[0] && ++patterns > 3) { legacy.push(v); continue; }
      if (g) count[g]++;
      kept.push(v);
    }
    const removed = list.length - kept.length;
    list = list.filter((v) => kept.includes(v));
    // 2) neue, stilpassende Töne in der Materialart des Artikels
    const tks = {}; for (const v of list) { const f = PL.famOf(v); if (f) tks[f.tk] = (tks[f.tk] || 0) + 1; }
    const tk = Object.entries(tks).filter(([k]) => k !== 'holz' && k !== 'metall' && k !== 'sprenkel' && k !== 'perl').sort((a, b) => b[1] - a[1])[0]?.[0];
    if (tk && (tks[tk] >= 2 || removed)) {
      const have = new Set(list.map((v) => PL.famOf(v)?.fam));
      const pool = shuffle([...new Set((p.style || []).slice(0, 2).flatMap((x) => PL.STYLE_POOLS[x] || PL.STYLE_POOLS.Klassisch))], p.id + 'pool')
        .filter((fam) => !have.has(fam) && !(noRPG && PL.rpgOf(fam)) && (tk !== 'leder' || LEATHER_OK.has(fam)));
      const n = Math.min(pool.length, Math.max(2, Math.min(6, removed + 2)));
      for (const fam of pool.slice(0, n)) { const nv = newVariant(tk, fam); if (nv && !list.some((v) => v.id === nv.id)) list.push(nv); }
    }
  }
  // 3) Nuancen je Artikel
  const used = new Set();
  list = list.map((v) => PL.tuneVariant(v, p.id, used));
  // Lackfarben an Metallmöbeln/-leuchten heißen „… lackiert“
  if (list.filter((v) => v.tk === 'metall').length >= 3) list = list.map((v) => (v.tk === 'lack' && !/lackiert$/.test(v.name) ? { ...v, name: v.name + ' lackiert' } : v));
  // 4) Stoffmuster
  if (upholstered && !p.noPatterns) {
    const n = p.sub === 'Kissen' ? 12 : p.sub === 'Sofas & Sessel' ? 9 : 6;
    for (const v of patternsFor(p.id, p.style, n)) if (!list.some((x) => x.id === v.id)) list.push(v);
  }
  p.variants = list;
  if (legacy.length) p.legacy = legacy.map((v) => PL.tuneVariant(v, p.id, new Set()));
}
PRODUCTS.forEach(diversify);
// mehr Farben & Muster für bestehende Artikel (nur angehängt, vorhandene Varianten-IDs bleiben) + neue Farbstellungen für Teppiche
const SORTIMENT_IDS = new Set([...SORTIMENT_PRODUCTS, ...KUNST_PRODUCTS, ...RUG_PRODUCTS].map((p) => p.id));
extendVariants(PRODUCTS, SORTIMENT_IDS);
extendRugs(Object.fromEntries(PRODUCTS.map((p) => [p.id, p])));

export const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
import { PLANTS } from './plants.js'; for (const p of PLANTS) byId[p.id] = p;   // Pflanzenladen: eigenes Sortiment, nur über byId (nicht im Möbelhaus)
export const CATEGORIES = ['Böden', 'Wände', 'Möbel', 'Leuchten', 'Textilien', 'Deko', 'Spiegel', 'Türen', 'Pflanzen'];
export const UNIT = { floor: { one: 'Viertel', many: 'Viertel' }, wall: { one: 'Wand', many: 'Wände' }, object: { one: 'Stück', many: 'Stück' } };

// Inventar-Schlüssel: Flächen = Produkt-ID, Objekte = „ID:Variante“
export const keyOf = (p, variantId) => (p.kind === 'object' ? `${p.id}:${variantId}` : p.id);
export function parseKey(key) {
  const [id, vid] = key.split(':');
  const p = byId[id];
  if (!p) return null;
  // p.legacy: aus dem Sortiment genommene Farben – alte Spielstände behalten so ihre Farbe
  const variant = p.variants ? p.variants.find((v) => v.id === vid) || p.legacy?.find((v) => v.id === vid) || p.variants[0] : null;
  return { p, variant };
}
export const variantCount = () => PRODUCTS.reduce((n, p) => n + (p.variants ? p.variants.length : 1), 0);

export function coverageText(p) {
  if (p.kind === 'floor') return p.perPack === 1 ? 'Reicht für ¼ Raum' : p.perPack === 2 ? 'Reicht für ½ Raum' : `Reicht für ${p.perPack}/4 Raum`;
  if (p.kind === 'wall') return p.perPack === 1 ? 'Reicht für 1 Wand' : `Reicht für ${p.perPack} Wände`;
  return '1 Stück';
}

// ---------------------------------------------------------------- Texturen für Flächen
function makeTex(canvas, repeat) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.repeat.set(repeat, repeat);
  return t;
}
// Detaillierte Textur (Haus) – wird erst erzeugt, wenn sie gebraucht wird
const matCache = new Map();
export function material(p) {
  if (!matCache.has(p.id)) {
    matCache.set(p.id, new THREE.MeshStandardMaterial({ map: makeTex(p.gen(512), 1 / p.texMeters), roughness: p.roughness }));
  }
  return matCache.get(p.id);
}
// Kleines Muster (Regal, Vorschaubilder)
const swatchCache = new Map();
export function swatch(p) {
  if (!swatchCache.has(p.id)) swatchCache.set(p.id, p.gen(128));
  return swatchCache.get(p.id);
}
const thumbCache = new Map();
export function surfaceThumb(p) {
  if (!thumbCache.has(p.id)) {
    const src = swatch(p), cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const ctx = cv.getContext('2d');
    const reps = Math.max(1, Math.round(1.2 / p.texMeters)), step = 128 / reps;
    for (let y = 0; y < 128; y += step) for (let x = 0; x < 128; x += step) ctx.drawImage(src, x, y, step, step);
    thumbCache.set(p.id, cv.toDataURL());
  }
  return thumbCache.get(p.id);
}
