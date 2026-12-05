// Pflanzenladen „Blattwerk“ an der Hauptstraße (gegenüber von Haus Nr. 24): ein vergrößertes Ladengeschäft
// in der Häuserzeile mit Schaufenstern, Markisen, Schild und offener Tür. Innen warm, gemütlich und voll:
// Wandregale, Tische, Etagere, Raritäten-Vitrine, Dschungel-Ecke, Hängepflanzen an der Decke,
// Topfregal, Erde & Substrate, Apothekerschrank mit Dünger und Gießkannen, Kasse mit Verkäuferin.
// Jedes Produkt steht genau einmal da (Topf wählt man im Produktfenster); alle Pflanzen werden pro Material
// zusammengefasst, angeklickt wird über unsichtbare Kästen. Beim Anklicken öffnet sich neben dem
// Produktfenster ein altes Pflanzenblatt (Pergament) mit Pflegehinweisen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PLANTS, Bake, drawProduct, drawFiller, leafSketch } from './plants.js';
import { createFigure, handPose, standNarrow } from './avatar.js';
import { planks } from './patterns.js';

const V3 = THREE.Vector3;
// Laden: Außenmaße (Front bei z0 zur Hauptstraße), Wandstärke, Fußboden- und Deckenhöhe innen
export const SHOP = { x0: -7.5, x1: 7.5, z0: 27, z1: 40, t: 0.25, fy: 0.14, cy: 3.6, name: 'Blattwerk' };
const IX0 = SHOP.x0 + SHOP.t, IX1 = SHOP.x1 - SHOP.t, IZ0 = SHOP.z0 + SHOP.t, IZ1 = SHOP.z1 - SHOP.t, FY = SHOP.fy, CY = SHOP.cy;
const GREEN = 0x2c4636, GOLD = 0xc9a24a, WALNUT = 0x5a3c28, OAK = 0x9a6e44, CREAM = 0xf3eee4;

// ---------------------------------------------------------------- Schriften + Stil (eigenes CSS, index.html bleibt unberührt)
const CSS = `
@font-face { font-family: 'BW Vibes'; src: url(assets/fonts/GreatVibes-Regular.woff2) format('woff2'); font-display: swap; }
@font-face { font-family: 'BW Garamond'; src: url(assets/fonts/CormorantGaramond.woff2) format('woff2'); font-weight: 300 700; font-display: swap; }
@font-face { font-family: 'BW Garamond'; src: url(assets/fonts/CormorantGaramond-Italic.woff2) format('woff2'); font-weight: 300 700; font-style: italic; font-display: swap; }
#dialog.bw-on { gap: 26px; flex-wrap: wrap; align-content: center; overflow-y: auto; padding: 16px; box-sizing: border-box; }
#dialog.bw-on .dlg-panel { width: min(640px, calc(100vw - 32px)); }
#dialog.bw-on #dlg-img { width: 240px; height: 240px; }
#bw-paper {
  position: relative; width: 390px; max-width: calc(100vw - 32px); max-height: calc(100vh - 40px); overflow-y: auto; box-sizing: border-box;
  padding: 30px 34px 26px; color: #3b2a1a; transform: rotate(1.2deg);
  font: 400 15.5px/1.38 'BW Garamond', 'Cormorant Garamond', Garamond, Georgia, serif;
  background:
    radial-gradient(ellipse at 30% 20%, rgba(255,250,232,0.75), rgba(255,250,232,0) 60%),
    radial-gradient(ellipse at 80% 90%, rgba(160,110,50,0.18), rgba(160,110,50,0) 55%),
    url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.45  0 0 0 0 0.32  0 0 0 0 0.15  0 0 0 0.16 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"),
    linear-gradient(170deg, #f1e4c3 0%, #e9d6ab 55%, #dcc08a 100%);
  border-radius: 3px 6px 4px 7px;
  box-shadow: inset 0 0 38px rgba(110, 70, 25, 0.5), inset 0 0 6px rgba(90, 55, 20, 0.6), 0 14px 40px rgba(0,0,0,0.45);
  scrollbar-width: thin; scrollbar-color: #b08a50 transparent;
}
#bw-paper::before { content: ''; position: absolute; inset: 9px; border: 1.5px solid rgba(110, 72, 30, 0.55); outline: 1px solid rgba(110, 72, 30, 0.3); outline-offset: 3px; pointer-events: none; border-radius: 2px; }
#bw-paper .bw-corner { position: absolute; width: 54px; height: 54px; opacity: 0.75; pointer-events: none; }
#bw-paper .bw-close { all: unset; box-sizing: border-box; position: absolute; right: 16px; top: 13px; background: none; border: 0; color: #6a4520; font: 600 20px/1 'BW Garamond', Georgia, serif; cursor: pointer; padding: 4px 8px; z-index: 2; }
#bw-paper .bw-close:hover { color: #2a1a0a; }
#bw-paper .bw-head { text-align: center; margin: 2px 0 6px; }
#bw-paper .bw-kicker { font: 600 11px/1 'BW Garamond', Georgia, serif; letter-spacing: 0.32em; text-transform: uppercase; color: #7a5228; }
#bw-paper h3 { margin: 6px 0 0; font: 400 40px/1.05 'BW Vibes', 'Great Vibes', 'Segoe Script', cursive; color: #3a2414; font-weight: normal; }
#bw-paper .bw-bot { font-style: italic; font-size: 19px; color: #4a3018; margin-top: 2px; }
#bw-paper .bw-fam { font-size: 13px; color: #7a5a38; letter-spacing: 0.04em; }
#bw-paper .bw-rule { height: 14px; margin: 8px auto 6px; width: 70%; background: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 14'><path d='M0 7 H80 M120 7 H200' stroke='%23845a2c' stroke-width='1'/><path d='M100 1 C92 4 92 10 100 13 C108 10 108 4 100 1 Z' fill='none' stroke='%23845a2c'/><circle cx='86' cy='7' r='1.6' fill='%23845a2c'/><circle cx='114' cy='7' r='1.6' fill='%23845a2c'/></svg>") center/contain no-repeat; }
#bw-paper .bw-fig { float: right; width: 112px; margin: 2px 0 6px 12px; text-align: center; font-style: italic; font-size: 12px; color: #6a4a28; }
#bw-paper .bw-fig img { width: 112px; height: auto; filter: drop-shadow(0 1px 0 rgba(80,50,20,0.25)); mix-blend-mode: multiply; }
#bw-paper .bw-note { font-style: italic; margin: 4px 0 8px; }
#bw-paper dl { margin: 0; }
#bw-paper dt { font: 700 12.5px/1.2 'BW Garamond', Georgia, serif; letter-spacing: 0.12em; text-transform: uppercase; color: #6a3e1a; margin-top: 8px; }
#bw-paper dt span { display: inline-block; width: 18px; color: #8a5a2a; letter-spacing: 0; }
#bw-paper dd { margin: 1px 0 0 18px; }
#bw-paper dd.bw-tox { color: #7a1e1e; }
#bw-paper .bw-foot { clear: both; margin-top: 14px; text-align: center; font-size: 12px; color: #7a5a38; letter-spacing: 0.08em; }
#bw-paper .bw-stamp { display: inline-block; margin-top: 6px; padding: 3px 10px; border: 1.5px solid rgba(122, 40, 40, 0.55); color: rgba(122, 40, 40, 0.7); transform: rotate(-4deg); font: 700 11px/1.2 'BW Garamond', Georgia, serif; letter-spacing: 0.2em; text-transform: uppercase; }
#bw-speech {
  position: fixed; transform: translate(-50%, calc(-100% - 14px)); pointer-events: none; max-width: 270px; z-index: 5;
  background: linear-gradient(#f4e8cc, #e6d2a6); color: #3b2a1a; padding: 9px 15px; border: 1px solid #a8844e; border-radius: 12px;
  font: 600 16px/1.3 'BW Garamond', 'Cormorant Garamond', Georgia, serif; text-align: center; box-shadow: 0 4px 14px rgba(0,0,0,0.35);
}
#bw-speech::after { content: ''; position: absolute; left: 50%; bottom: -10px; transform: translateX(-50%); border: 10px solid transparent; border-top-color: #a8844e; border-bottom: 0; }
#bw-speech[hidden] { display: none; }
@media (max-width: 1080px) { #bw-paper { transform: none; } }
`;
if (typeof document !== 'undefined' && !document.getElementById('bw-style')) {
  const st = document.createElement('style'); st.id = 'bw-style'; st.textContent = CSS; document.head.append(st);
}
const fontsReady = typeof document !== 'undefined' && document.fonts ? Promise.all([
  document.fonts.load('40px "BW Vibes"'), document.fonts.load('bold 30px "BW Garamond"'), document.fonts.load('italic 20px "BW Garamond"'),
]).catch(() => null) : Promise.resolve();
const SCRIPT = '"BW Vibes", "Great Vibes", "Segoe Script", cursive', GARA = '"BW Garamond", "Cormorant Garamond", Georgia, serif';

// ---------------------------------------------------------------- Hilfen
function colorize(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
class Parts {
  constructor() { this.l = []; }
  box(hex, x0, y0, z0, x1, y1, z1) { this.l.push(colorize(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex)); }
  geo(g, hex, m) { const x = colorize(g.index ? g.toNonIndexed() : g.clone(), hex); if (m) x.applyMatrix4(m); this.l.push(x); }
  mesh(mat, shadow = true) { if (!this.l.length) return null; const me = new THREE.Mesh(mergeGeometries(this.l), mat); me.castShadow = shadow; me.receiveShadow = true; this.l = []; return me; }
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const paint = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; };
  paint(); fontsReady.then(paint);
  return t;
}
const fitFont = (g, txt, maxW, px, style, fam) => { let p = px; do { g.font = `${style} ${p}px ${fam}`; p -= 2; } while (g.measureText(txt).width > maxW && p > 8); };
const rotY = (ry) => new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), ry);
const fwd = (ry) => new V3(Math.sin(ry), 0, Math.cos(ry));

// ================================================================ Aufbau (wird von city.js aufgerufen)
export function buildPlantShop(ctx) {
  const { scene, colliders, tex, worldUV, markBuilt } = ctx;
  const S = SHOP;
  const ext = new THREE.Group(), inner = new THREE.Group(), pick = new THREE.Group();
  ext.name = 'Blattwerk außen'; inner.name = 'Blattwerk innen';
  scene.add(ext, inner);
  inner.add(pick);
  markBuilt(S.x0 - 0.5, S.z0 - 2.2, S.x1 + 0.5, S.z1 + 0.5);
  const col = (x0, y0, z0, x1, y1, z1) => colliders.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minY: y0, maxY: y1, minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) });

  // ------------------------------------------------------------ Materialien
  const plaster = tex.plaster.clone(); plaster.needsUpdate = true;
  const M = {
    wall: new THREE.MeshStandardMaterial({ map: plaster, vertexColors: true, roughness: 0.95 }),
    trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
    wood: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.3 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xcfe2e4, roughness: 0.04, metalness: 0.3, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
    darkGlass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.5 }),
    roof: new THREE.MeshStandardMaterial({ map: tex.roof, vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }),
    glow: new THREE.MeshStandardMaterial({ color: 0xfff3dc, emissive: 0xffd9a0, emissiveIntensity: 1.4, roughness: 0.6 }),
  };

  // ------------------------------------------------------------ Hülle: Wände, Front, Obergeschosse, Dach
  const GH = 4.3, UH = 3.1, H = GH + 2 * UH + 0.5;
  const WALL = 0xdfe3d3, INW = 0xe9e1cc;
  const wall = new Parts(), trim = new Parts(), glass = new Parts(), metal = new Parts();
  wall.box(WALL, S.x0, CY, S.z0, S.x1, H, S.z1);                                   // Obergeschosse (massiv)
  wall.box(INW, S.x0, 0, S.z0, IX0, CY, S.z1); col(S.x0, 0, S.z0, IX0, H, S.z1);   // links
  wall.box(INW, IX1, 0, S.z0, S.x1, CY, S.z1); col(IX1, 0, S.z0, S.x1, H, S.z1);   // rechts
  wall.box(INW, IX0, 0, IZ1, IX1, CY, S.z1); col(IX0, 0, IZ1, IX1, H, S.z1);       // hinten
  // Front: Tür x ±0,9 (bis 2,6 m), Schaufenster x ±1,3 … ±7,0 (0,6 … 3,1 m)
  for (const [a, b] of [[S.x0, -7.0], [-1.3, -0.9], [0.9, 1.3], [7.0, S.x1]]) { wall.box(INW, a, 0, S.z0, b, CY, IZ0); col(a, 0, S.z0, b, H, IZ0); }
  for (const sd of [-1, 1]) {
    const a = sd < 0 ? -7.0 : 1.3, b = sd < 0 ? -1.3 : 7.0;
    wall.box(INW, a, 0, S.z0, b, 0.6, IZ0); wall.box(INW, a, 3.1, S.z0, b, CY, IZ0);
    col(a, 0, S.z0, b, H, IZ0);                                                     // Schaufenster: nicht begehbar
    glass.box(0xffffff, a, 0.6, S.z0 + 0.1, b, 3.1, S.z0 + 0.11);
  }
  wall.box(INW, -0.9, 2.6, S.z0, 0.9, CY, IZ0);
  // Ladenfront in Flaschengrün mit Gold: Pfeiler, Sockel, Sprossen, Schildband, Gesims
  const fz = S.z0 - 0.08;
  for (const [a, b] of [[S.x0, -7.0], [-1.35, -0.85], [0.85, 1.35], [7.0, S.x1]]) {
    trim.box(GREEN, a, 0, fz, b, 3.2, S.z0);
    trim.box(GOLD, a + 0.06, 0.25, fz - 0.012, a + 0.08, 2.95, fz);
    trim.box(GOLD, b - 0.08, 0.25, fz - 0.012, b - 0.06, 2.95, fz);
  }
  for (const sd of [-1, 1]) {
    const a = sd < 0 ? -7.0 : 1.3, b = sd < 0 ? -1.3 : 7.0;
    trim.box(GREEN, a, 0, fz, b, 0.62, S.z0);                                       // Sockel
    trim.box(0x3a5a46, a + 0.15, 0.12, fz - 0.015, b - 0.15, 0.5, fz);             // Kassette
    trim.box(GOLD, a, 0.6, fz - 0.02, b, 0.64, fz);
    trim.box(GREEN, a, 3.06, fz, b, 3.14, S.z0 + 0.1);                             // oberer Rahmen
    trim.box(GREEN, a, 2.45, S.z0 + 0.06, b, 2.52, S.z0 + 0.15);                   // Kämpfer (Oberlicht)
    const n = 4;
    for (let i = 1; i < n; i++) { const x = a + ((b - a) * i) / n; trim.box(GREEN, x - 0.04, 0.6, S.z0 + 0.06, x + 0.04, 3.1, S.z0 + 0.15); }
    for (let i = 0; i < n * 2; i++) { const x = a + ((b - a) * (i + 0.5)) / (n * 2); trim.box(GREEN, x - 0.015, 2.52, S.z0 + 0.08, x + 0.015, 3.06, S.z0 + 0.13); }
  }
  // Türrahmen, Oberlicht über der Tür, Stufe
  trim.box(GREEN, -0.95, 2.6, fz, 0.95, 3.2, S.z0);
  trim.box(GOLD, -0.85, 2.7, fz - 0.01, 0.85, 2.72, fz);
  trim.box(0x3a3632, -1.0, 0, S.z0 - 0.35, 1.0, FY, S.z0 + 0.02); col(-1.0, 0, S.z0 - 0.35, 1.0, FY, IZ0);
  // Schildband + Gesims
  trim.box(GREEN, S.x0, 3.2, S.z0 - 0.14, S.x1, 4.2, S.z0);
  trim.box(GOLD, S.x0 + 0.1, 3.26, S.z0 - 0.155, S.x1 - 0.1, 3.29, S.z0 - 0.14);
  trim.box(GOLD, S.x0 + 0.1, 4.11, S.z0 - 0.155, S.x1 - 0.1, 4.14, S.z0 - 0.14);
  trim.box(CREAM, S.x0 - 0.05, 4.2, S.z0 - 0.3, S.x1 + 0.05, 4.4, S.z0);
  trim.box(CREAM, S.x0 - 0.05, 4.4, S.z0 - 0.2, S.x1 + 0.05, 4.48, S.z0);
  // Obergeschosse: Fenster mit Stuck, Blumenkästen im 1. OG
  const flowerBake = new Bake();
  for (let f = 1; f <= 2; f++) {
    const y0 = GH + (f - 1) * UH + 0.7, wh = f === 1 ? 1.75 : 1.5;
    for (const cx of [-6, -3, 0, 3, 6]) {
      const ww = 1.0;
      trim.box(CREAM, cx - ww / 2 - 0.12, y0 - 0.12, S.z0 - 0.05, cx + ww / 2 + 0.12, y0 + wh + 0.12, S.z0);
      trim.box(0x2c3a44, cx - ww / 2, y0, S.z0 - 0.06, cx + ww / 2, y0 + wh, S.z0 - 0.05);
      trim.box(CREAM, cx - 0.025, y0, S.z0 - 0.075, cx + 0.025, y0 + wh, S.z0 - 0.06);
      trim.box(CREAM, cx - ww / 2, y0 + wh * 0.68, S.z0 - 0.075, cx + ww / 2, y0 + wh * 0.68 + 0.05, S.z0 - 0.06);
      trim.box(CREAM, cx - ww / 2 - 0.18, y0 - 0.2, S.z0 - 0.16, cx + ww / 2 + 0.18, y0 - 0.1, S.z0);
      if (f === 1) {
        trim.box(CREAM, cx - ww / 2 - 0.22, y0 + wh + 0.12, S.z0 - 0.18, cx + ww / 2 + 0.22, y0 + wh + 0.26, S.z0);
        trim.box(GREEN, cx - ww / 2, y0 - 0.1, S.z0 - 0.36, cx + ww / 2, y0 + 0.1, S.z0 - 0.12);       // Blumenkasten
        for (let k = 0; k < 6; k++) trim.box([0xc8455a, 0xe9a0b4, 0xf2f0e8, 0xd9774a, 0xb46ae0, 0xe9a0b4][k], cx - 0.42 + k * 0.17, y0 + 0.1, S.z0 - 0.3, cx - 0.33 + k * 0.17, y0 + 0.2, S.z0 - 0.2);
        for (let k = 0; k < 3; k++) drawFiller(flowerBake, 'efeu', new THREE.Matrix4().makeTranslation(cx - 0.35 + k * 0.35, y0 + 0.08, S.z0 - 0.37), k + f * 5 + cx);
      }
    }
  }
  // Seitenfassaden (Eckhaus am Park, frei stehend): Fenster mit Stuck, Gesimse rundum, Sockel
  for (const sx of [-1, 1]) {
    const xf = sx < 0 ? S.x0 : S.x1;
    const SB = (hex, z0, y0, z1, y1, d0, d1) => trim.box(hex, xf + sx * d0, y0, z0, xf + sx * d1, y1, z1);
    for (let f = 0; f <= 2; f++) {
      const y0 = f === 0 ? 0.95 : GH + (f - 1) * UH + 0.7, wh = f === 0 ? 1.9 : f === 1 ? 1.75 : 1.5, ww = 1.0;
      for (const cz of [29.8, 33.5, 37.2]) {
        SB(CREAM, cz - ww / 2 - 0.12, y0 - 0.12, cz + ww / 2 + 0.12, y0 + wh + 0.12, 0, 0.05);
        SB(0x2c3a44, cz - ww / 2, y0, cz + ww / 2, y0 + wh, 0.05, 0.06);
        SB(CREAM, cz - 0.025, y0, cz + 0.025, y0 + wh, 0.06, 0.075);
        SB(CREAM, cz - ww / 2, y0 + wh * 0.68, cz + ww / 2, y0 + wh * 0.68 + 0.05, 0.06, 0.075);
        SB(CREAM, cz - ww / 2 - 0.18, y0 - 0.2, cz + ww / 2 + 0.18, y0 - 0.1, 0, 0.16);
        if (f === 1) SB(CREAM, cz - ww / 2 - 0.22, y0 + wh + 0.12, cz + ww / 2 + 0.22, y0 + wh + 0.26, 0, 0.18);
      }
    }
    SB(GREEN, S.z0, 0, S.z1, 0.62, 0, 0.06);
    SB(CREAM, S.z0, 4.2, S.z1, 4.4, 0, 0.3);
    SB(CREAM, S.z0, H - 0.4, S.z1, H - 0.25, 0, 0.14);
    SB(CREAM, S.z0, H - 0.25, S.z1, H, 0, 0.3);
  }
  for (const x of [S.x0, S.x1 - 0.24]) trim.box(CREAM, x, GH + 0.2, S.z0 - 0.06, x + 0.24, H - 0.4, S.z0);          // Lisenen
  trim.box(CREAM, S.x0 - 0.05, H - 0.4, S.z0 - 0.14, S.x1 + 0.05, H - 0.25, S.z0);
  trim.box(CREAM, S.x0 - 0.08, H - 0.25, S.z0 - 0.3, S.x1 + 0.08, H, S.z0);
  // Satteldach mit zwei Gauben
  {
    const rise = 3.2, zc = (S.z0 + S.z1) / 2, pts = [[S.x0 - 0.05, H, S.z0 - 0.35], [S.x1 + 0.05, H, S.z0 - 0.35], [S.x1 + 0.05, H + rise, zc], [S.x0 - 0.05, H + rise, zc], [S.x0 - 0.05, H, S.z1 + 0.35], [S.x1 + 0.05, H, S.z1 + 0.35]];
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 5, 4, 3, 5, 3, 2].flatMap((i) => pts[i]), 3));
    rg.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0), 2));
    rg.computeVertexNormals(); worldUV(rg);
    const roof = new Parts(); roof.l.push(colorize(rg, 0x5b4a44));
    const gab = new THREE.BufferGeometry();
    gab.setAttribute('position', new THREE.Float32BufferAttribute([S.x0, H, S.z0, S.x0, H + rise, zc, S.x0, H, S.z1, S.x1, H, S.z1, S.x1, H + rise, zc, S.x1, H, S.z0], 3));
    gab.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
    gab.computeVertexNormals(); wall.l.push(colorize(gab, WALL));
    for (const gx of [-3.5, 3.5]) {
      const gy = H + 0.4;
      wall.box(CREAM, gx - 0.75, gy - 0.4, S.z0 + 0.4, gx + 0.75, gy + 1.2, S.z0 + 2.2);
      trim.box(0x2c3a44, gx - 0.45, gy, S.z0 + 0.38, gx + 0.45, gy + 0.9, S.z0 + 0.4);
      roof.box(0x5b4a44, gx - 0.9, gy + 1.2, S.z0 + 0.25, gx + 0.9, gy + 1.36, S.z0 + 2.3);
    }
    ext.add(roof.mesh(M.roof));
  }
  // Markisen (salbei/creme gestreift, mit Bogenkante)
  const awnTex = canvasTex(256, 128, (g, w, h) => {
    for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? '#f2ead8' : '#7d9474'; g.fillRect(k * 16, 0, 16, 100); }
    for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#f2ead8' : '#7d9474'; g.beginPath(); g.moveTo(k * 32, 100); g.lineTo(k * 32 + 32, 100); g.arc(k * 32 + 16, 100, 16, 0, Math.PI); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 96, w, 3);
  });
  const awnMat = new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.85, side: THREE.DoubleSide, alphaTest: 0.5, transparent: false });
  for (const sd of [-1, 1]) {
    const a = sd < 0 ? -7.05 : 1.25, b = sd < 0 ? -1.25 : 7.05, proj = 1.4, drop = 0.6, len = Math.hypot(proj, drop);
    const top = new THREE.PlaneGeometry(b - a, len); const uvA = top.attributes.uv;
    for (let i = 0; i < uvA.count; i++) uvA.setXY(i, uvA.getX(i) * (b - a) / 1.6, 0.25 + uvA.getY(i) * 0.75);
    const m1 = new THREE.Mesh(top, awnMat); m1.position.set((a + b) / 2, 3.15 - drop / 2, S.z0 - 0.15 - proj / 2); m1.rotation.x = Math.atan2(proj, drop); m1.castShadow = true;
    const val = new THREE.PlaneGeometry(b - a, 0.3); const uvB = val.attributes.uv;
    for (let i = 0; i < uvB.count; i++) uvB.setXY(i, uvB.getX(i) * (b - a) / 1.6, uvB.getY(i) * 0.24);
    const m2 = new THREE.Mesh(val, awnMat); m2.position.set((a + b) / 2, 3.15 - drop - 0.15, S.z0 - 0.15 - proj); m2.rotation.y = Math.PI; m2.castShadow = true;
    ext.add(m1, m2);
    metal.box(0x2a2a28, a, 3.12, S.z0 - 0.16, b, 3.18, S.z0 - 0.1);
  }
  // Ladenschild „Blattwerk“ + Nasenschild
  const signTex = canvasTex(1024, 160, (g, w, h) => {
    g.fillStyle = '#2c4636'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d8b464'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitFont(g, 'Blattwerk', 560, 118, '', SCRIPT); g.fillText('Blattwerk', w / 2, h * 0.5);
    g.font = `600 26px ${GARA}`; g.fillStyle = '#e8d6a8';
    g.fillText('ZIMMERPFLANZEN · RARITÄTEN', 190, h * 0.5); g.fillText('TÖPFE · ERDE · DÜNGER', w - 190, h * 0.5);
    g.strokeStyle = '#d8b464'; g.lineWidth = 2; g.strokeRect(10, 10, w - 20, h - 20);
    for (const x of [330, w - 330]) { g.beginPath(); g.arc(x, h / 2, 5, 0, 7); g.fill(); }
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(14.2, 0.9), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.12 }));
  sign.position.set(0, 3.7, S.z0 - 0.16); sign.rotation.y = Math.PI; ext.add(sign);
  const emblem = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#2c4636'; g.beginPath(); g.arc(w / 2, h / 2, 124, 0, 7); g.fill();
    g.strokeStyle = '#d8b464'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, 112, 0, 7); g.stroke();
    g.fillStyle = '#9fbf84'; g.beginPath(); g.moveTo(128, 205); g.bezierCurveTo(215, 150, 190, 70, 128, 45); g.bezierCurveTo(66, 70, 41, 150, 128, 205); g.fill();
    g.fillStyle = '#2c4636'; for (const [x, y, r] of [[105, 110, 9], [150, 100, 8], [112, 150, 7], [148, 145, 8]]) { g.beginPath(); g.ellipse(x, y, r * 1.8, r * 0.8, 0.5, 0, 7); g.fill(); }
    g.strokeStyle = '#2c4636'; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 210); g.lineTo(128, 60); g.stroke();
    g.fillStyle = '#d8b464'; g.font = `44px ${SCRIPT}`; g.textAlign = 'center'; g.fillText('B', 128, 238);
  });
  const emMat = new THREE.MeshStandardMaterial({ map: emblem, roughness: 0.5, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  const em = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), emMat);
  em.position.set(S.x0 + 0.35, 4.9, S.z0 - 0.75); em.rotation.y = Math.PI / 2; ext.add(em);
  metal.box(0x222222, S.x0 + 0.33, 5.38, S.z0 - 1.3, S.x0 + 0.37, 5.42, S.z0);
  metal.box(0x222222, S.x0 + 0.335, 5.32, S.z0 - 0.3, S.x0 + 0.365, 5.4, S.z0);
  // Außen: Pflanzenkübel neben der Tür, Pflanzbank unter dem rechten Schaufenster, Kreidetafel
  const outBake = new Bake();
  const byIdP = Object.fromEntries(PLANTS.map((p) => [p.id, p]));
  const deco = (id, vi, x, z, ry = Math.PI, seed = 3) => { const p = byIdP[id]; if (p) drawProduct(outBake, p, p.variants[vi % p.variants.length], new THREE.Matrix4().compose(new V3(x, 0.12, z), rotY(ry), new V3(1, 1, 1)), seed); };
  deco('pfl-dypsis', 0, -1.75, 26.25); deco('pfl-strelitzia-reginae', 2, 1.75, 26.25);
  col(-2.05, 0, 25.95, -1.45, 1.0, 26.55); col(1.45, 0, 25.95, 2.05, 1.0, 26.55);
  // Pflanzbank (rechts) mit kleinen Töpfen
  trim.box(OAK, 3.2, 0.12, 26.25, 6.0, 0.6, 26.75); trim.box(WALNUT, 3.25, 0.12, 26.3, 3.3, 0.6, 26.7); trim.box(WALNUT, 5.9, 0.12, 26.3, 5.95, 0.6, 26.7);
  col(3.2, 0, 26.25, 6.0, 0.6, 26.75);
  ['farn', 'gruen', 'steckling', 'gruen', 'farn', 'gruen'].forEach((k, i) => drawFiller(outBake, k, new THREE.Matrix4().makeTranslation(3.45 + i * 0.47, 0.6, 26.5), i + 11));
  ['farn', 'gruen', 'farn'].forEach((k, i) => drawFiller(outBake, k, new THREE.Matrix4().makeTranslation(-6.2 + i * 0.6, 0.12, 26.55), i + 21));
  col(-6.5, 0, 26.3, -4.7, 0.6, 26.8);
  // Kreidetafel (Kundenstopper)
  const chalk = canvasTex(256, 360, (g, w, h) => {
    g.fillStyle = '#23302a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6a44'; g.lineWidth = 14; g.strokeRect(0, 0, w, h);
    g.fillStyle = '#f2ece0'; g.textAlign = 'center';
    g.font = `52px ${SCRIPT}`; g.fillText('Blattwerk', w / 2, 70);
    g.font = `600 24px ${GARA}`; ['Frisch eingetroffen:', 'Alocasia', '„Dragon Scale“', '& Anthurium', 'warocqueanum'].forEach((t, i) => g.fillText(t, w / 2, 120 + i * 32));
    g.font = `34px ${SCRIPT}`; g.fillStyle = '#f2b8c8'; g.fillText('Komm herein ♡', w / 2, 315);
  });
  const chalkMat = new THREE.MeshStandardMaterial({ map: chalk, roughness: 0.9 });
  for (const s of [-1, 1]) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.85), chalkMat);
    pl.position.set(3.0, 0.62, 25.75 + s * 0.12); pl.rotation.set(s * 0.25, s > 0 ? 0 : Math.PI, 0); ext.add(pl);
  }
  col(2.65, 0, 25.55, 3.35, 1.0, 25.95);

  for (const me of [wall.mesh(M.wall), trim.mesh(M.trim), glass.mesh(M.glass, false), ...outBake.meshes(), ...flowerBake.meshes()]) if (me) ext.add(me);

  // ------------------------------------------------------------ Innenraum: Boden, Decke, Wände, Licht
  const floorTex = new THREE.CanvasTexture(planks(512, { tone: [150, 104, 66], rows: 8, segs: 2, seed: 31 }));
  floorTex.colorSpace = THREE.SRGBColorSpace; floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.anisotropy = 8;
  const fl = new THREE.PlaneGeometry(IX1 - IX0, IZ1 - IZ0), fuv = fl.attributes.uv;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * (IX1 - IX0) / 2.2, fuv.getY(i) * (IZ1 - IZ0) / 2.2);
  const floor = new THREE.Mesh(fl, new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, FY, (IZ0 + IZ1) / 2); floor.receiveShadow = true; inner.add(floor);
  col(IX0, 0, IZ0, IX1, FY, IZ1);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(IX1 - IX0, IZ1 - IZ0), new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.95 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, CY - 0.01, (IZ0 + IZ1) / 2); inner.add(ceil);
  const wood = new Parts(), glow = new Parts(), vglass = new Parts();
  // Wandvertäfelung (Lambris) in Dunkelgrün, Sockelleiste, Deckenbalken
  const lambris = (x0, z0, x1, z1, nx, nz) => {
    const o = 0.025;
    wood.box(GREEN, x0, FY, z0, x1 + nx * o, 1.15, z1 + nz * o);
    wood.box(0x22382b, x0 + nx * o, 1.12, z0 + nz * o, x1 + nx * o * 2, 1.17, z1 + nz * o * 2);
    wood.box(0x22382b, x0 + nx * o, FY, z0 + nz * o, x1 + nx * o * 1.8, FY + 0.12, z1 + nz * o * 1.8);
    wood.box(GOLD, x0 + nx * o, 1.09, z0 + nz * o, x1 + nx * o * 1.2, 1.1, z1 + nz * o * 1.2);
  };
  lambris(IX0, IZ0, IX0, IZ1, 1, 0); lambris(IX1, IZ0, IX1, IZ1, -1, 0); lambris(IX0, IZ1, IX1, IZ1, 0, -1);
  for (const z of [29.6, 32.6, 35.6, 38.6]) wood.box(WALNUT, IX0, CY - 0.2, z - 0.1, IX1, CY - 0.01, z + 0.1);
  wood.box(WALNUT, IX0, CY - 0.18, IZ0, IX1, CY - 0.01, IZ0 + 0.2);
  // Pendelleuchten (Messing + Opalglas) über dem Mittelgang
  const lampSpots = [[0, 30.5], [0, 33.6], [0, 36.6], [-4.2, 32.0], [4.2, 32.0]];
  for (const [x, z] of lampSpots) {
    metal.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.8, 4), 0xc9a14a, new THREE.Matrix4().makeTranslation(x, CY - 0.4, z));
    metal.geo(new THREE.CylinderGeometry(0.05, 0.08, 0.08, 12), 0xc9a14a, new THREE.Matrix4().makeTranslation(x, CY - 0.82, z));
    glow.geo(new THREE.SphereGeometry(0.15, 16, 10), 0xffffff, new THREE.Matrix4().makeTranslation(x, CY - 0.98, z));
  }
  // zwei warme Punktlichter (fest in der Szene, damit die Shader nicht neu übersetzt werden)
  for (const [x, z] of [[-3.2, 33.5], [3.2, 33.5]]) { const l = new THREE.PointLight(0xffe0b0, 9, 13, 1.2); l.position.set(x, CY - 0.6, z); scene.add(l); }

  // ------------------------------------------------------------ Möbel + Stellplätze
  // Stellplatz: { p: Lage (Standfläche), ry: Blickrichtung der Ware, maxH, maxW, kind, zone, tag?: {p, ry} }
  const slots = [];
  const slot = (zone, x, y, z, ry, maxH, maxW, kind = 'top', tagOff = null) => { const s = { zone, p: new V3(x, y, z), ry, maxH, maxW, kind, tagOff }; slots.push(s); return s; };
  const board = (hex, x0, y, z0, x1, z1, t = 0.03) => wood.box(hex, x0, y - t, z0, x1, y, z1);
  // Wandregal: Fächer entlang einer Wand, Ware schaut in den Raum
  const wallShelf = (zone, axis, wallC, depth, a0, a1, levels, spacing, dirS, hex = WALNUT) => {
    const inner0 = wallC + dirS * depth;
    const B = (lo, y, hi, t) => (axis === 'z' ? board(hex, Math.min(wallC, inner0), y, lo, Math.max(wallC, inner0), hi, t) : board(hex, lo, y, Math.min(wallC, inner0), hi, Math.max(wallC, inner0), t));
    const top = levels[levels.length - 1] + 0.42;
    for (const y of [...levels, top]) B(a0, y, a1, 0.03);
    const n = Math.max(1, Math.round((a1 - a0) / 1.6));
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      if (axis === 'z') wood.box(hex, Math.min(wallC, inner0), FY, a - 0.025, Math.max(wallC, inner0), top + 0.02, a + 0.025);
      else wood.box(hex, a - 0.025, FY, Math.min(wallC, inner0), a + 0.025, top + 0.02, Math.max(wallC, inner0));
    }
    if (axis === 'z') { wood.box(0x4a3220, wallC, FY, a0, wallC + dirS * 0.015, top, a1); col(Math.min(wallC, inner0), 0, a0, Math.max(wallC, inner0), top, a1); }
    else { wood.box(0x4a3220, a0, FY, wallC, a1, top, wallC + dirS * 0.015); col(a0, 0, Math.min(wallC, inner0), a1, top, Math.max(wallC, inner0)); }
    const ry = axis === 'z' ? (dirS > 0 ? Math.PI / 2 : -Math.PI / 2) : (dirS > 0 ? 0 : Math.PI);
    const mid = wallC + dirS * depth * 0.5;
    levels.forEach((y, li) => {
      const maxH = (levels[li + 1] ?? top) - y - 0.06;
      const k = Math.floor((a1 - a0) / spacing);
      for (let i = 0; i < k; i++) {
        const a = a0 + (a1 - a0) * (i + 0.5) / k;
        if (axis === 'z') slot(zone, mid, y, a, ry, maxH, spacing * 1.15, 'top', depth * 0.5 + 0.01);
        else slot(zone, a, y, mid, ry, maxH, spacing * 1.15, 'top', depth * 0.5 + 0.01);
      }
    });
    // obenauf: Deko-Füller
    const k = Math.floor((a1 - a0) / 0.5);
    for (let i = 0; i < k; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / k; slots.push({ zone: 'deko-oben', p: axis === 'z' ? new V3(mid, top, a) : new V3(a, top, mid), ry, maxH: 0.6, maxW: 0.5, kind: 'filler', edge: dirS, axis }); }
    return top;
  };
  // A) Linkes Wandregal: Aronstabgewächse
  wallShelf('links', 'z', IX0, 0.46, 29.6, 35.4, [FY + 0.12, FY + 0.66, FY + 1.2, FY + 1.74], 0.33, 1);
  // B) Rechtes Wandregal: Töpfe (unten große)
  wallShelf('toepfe', 'z', IX1, 0.46, 29.6, 33.4, [FY + 0.12, FY + 0.6, FY + 1.06, FY + 1.52], 0.3, -1, OAK);
  // C) Erde & Substrate: niedriges Podest mit Säcken + Bord mit Gläsern darüber
  wood.box(OAK, IX1 - 0.5, FY, 33.6, IX1, FY + 0.1, 36.1); col(IX1 - 0.5, 0, 33.6, IX1, FY + 0.1, 36.1);
  for (let i = 0; i < 6; i++) slot('saecke', IX1 - 0.27, FY + 0.1, 33.82 + i * 0.4, -Math.PI / 2, 0.55, 0.42, 'floor', 0.2);
  board(OAK, IX1 - 0.3, FY + 1.35, 33.6, IX1, 36.1); board(OAK, IX1 - 0.3, FY + 1.8, 33.6, IX1, 36.1);
  for (const z of [33.62, 36.08]) wood.box(OAK, IX1 - 0.3, FY + 0.1, z - 0.02, IX1, FY + 1.82, z + 0.02);
  for (let i = 0; i < 6; i++) { slot('glaeser', IX1 - 0.15, FY + 1.35, 33.8 + i * 0.4, -Math.PI / 2, 0.42, 0.38, 'top', 0.16); slot('glaeser', IX1 - 0.15, FY + 1.8, 33.8 + i * 0.4, -Math.PI / 2, 0.5, 0.38, 'top', 0.16); }
  // D) Schaufenster-Treppen (innen hinter den Scheiben)
  for (const sd of [-1, 1]) {
    const a = sd < 0 ? -7.0 : 1.55, b = sd < 0 ? -1.55 : 7.0;
    const tiers = [[IZ0 + 0.05, IZ0 + 0.4, 0.3], [IZ0 + 0.4, IZ0 + 0.75, 0.6], [IZ0 + 0.75, IZ0 + 1.12, 0.9]];
    for (const [z0, z1, hh] of tiers) {
      wood.box(WALNUT, a, FY, z0, b, FY + hh, z1);
      wood.box(0x6a4a30, a, FY + hh, z0, b, FY + hh + 0.02, z1);
      const k = Math.floor((b - a) / 0.38);
      for (let i = 0; i < k; i++) slot('fenster', a + (b - a) * (i + 0.5) / k, FY + hh + 0.02, (z0 + z1) / 2, Math.PI, hh > 0.8 ? 0.75 : 0.62, 0.55, 'top', null);
    }
    col(a, 0, IZ0, b, FY + 0.9, IZ0 + 1.12);
  }
  // E) Tische mit Unterboden (Säcke, Topfstapel darunter)
  const table = (zone, x0, z0, x1, z1, h = 0.8, cols = 6, rows = 3) => {
    wood.box(OAK, x0, FY + h - 0.05, z0, x1, FY + h, z1);
    wood.box(OAK, x0 + 0.06, FY + 0.24, z0 + 0.06, x1 - 0.06, FY + 0.27, z1 - 0.06);
    for (const x of [x0 + 0.06, x1 - 0.06]) for (const z of [z0 + 0.06, z1 - 0.06]) wood.box(WALNUT, x - 0.035, FY, z - 0.035, x + 0.035, FY + h - 0.05, z + 0.035);
    col(x0, 0, z0, x1, FY + h, z1);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = x0 + (x1 - x0) * (i + 0.5) / cols, z = z0 + (z1 - z0) * (j + 0.5) / rows;
      slot(zone, x, FY + h, z, j === 0 ? Math.PI : j === rows - 1 ? 0 : (i % 2 ? Math.PI / 2 : -Math.PI / 2), 0.75, (x1 - x0) / cols * 1.1, 'top', (z1 - z0) / rows * 0.5 - 0.02);
    }
    for (let i = 0; i < 4; i++) slots.push({ zone: 'unter', p: new V3(x0 + (x1 - x0) * (i + 0.5) / 4, FY + 0.27, (z0 + z1) / 2), ry: Math.PI, maxH: 0.48, maxW: (x1 - x0) / 4, kind: 'under' });
  };
  table('tisch1', -3.9, 30.5, -1.5, 31.7);
  table('tisch2', 1.5, 30.5, 3.9, 31.7);
  table('tisch3', -4.5, 33.2, -2.1, 34.4);
  table('kakteen', 1.9, 33.1, 4.3, 34.1, 0.78, 8, 3);
  // F) Runde Etagere in der Mitte
  {
    const cx = 0, cz = 33.7;
    for (const [rr, y] of [[0.62, 0.72], [0.46, 1.1], [0.3, 1.46]]) {
      wood.geo(new THREE.CylinderGeometry(rr, rr, 0.04, 28), WALNUT, new THREE.Matrix4().makeTranslation(cx, FY + y - 0.02, cz));
      const n = rr > 0.5 ? 7 : rr > 0.4 ? 5 : 2;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.3, d = n > 2 ? rr * 0.72 : rr * 0.35; slot('etagere', cx + Math.cos(a) * d, FY + y, cz + Math.sin(a) * d, Math.atan2(Math.cos(a), Math.sin(a)), y > 1.3 ? 0.55 : 0.36, 0.34, 'top', null); }
    }
    metal.geo(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), 0xc9a14a, new THREE.Matrix4().makeTranslation(cx, FY + 0.75, cz));
    wood.geo(new THREE.CylinderGeometry(0.3, 0.36, 0.06, 20), WALNUT, new THREE.Matrix4().makeTranslation(cx, FY + 0.03, cz));
    col(cx - 0.62, 0, cz - 0.62, cx + 0.62, FY + 1.5, cz + 0.62);
  }
  // G) Raritäten-Vitrine (Gewächshausschrank) an der Rückwand
  {
    const x0 = -1.15, x1 = 1.15, z0 = IZ1 - 0.62, z1 = IZ1 - 0.02, hh = 2.35;
    const BR = 0xb8913e;
    metal.box(BR, x0, FY, z0, x1, FY + 0.32, z1);
    for (const x of [x0, x1 - 0.04]) for (const z of [z0, z1 - 0.04]) metal.box(BR, x, FY, z, x + 0.04, FY + hh, z + 0.04);
    metal.box(BR, x0, FY + hh, z0, x1, FY + hh + 0.06, z1);
    metal.box(BR, -0.02, FY + 0.32, z0, 0.02, FY + hh, z0 + 0.03);
    for (const y of [0.32, 0.92, 1.5]) { metal.box(BR, x0, FY + y, z0, x1, FY + y + 0.015, z0 + 0.03); if (y > 0.5) vglass.box(0xffffff, x0 + 0.04, FY + y, z0 + 0.04, x1 - 0.04, FY + y + 0.012, z1 - 0.04); }
    vglass.box(0xffffff, x0 + 0.04, FY + 0.32, z0, x1 - 0.04, FY + hh, z0 + 0.01);
    for (const x of [x0, x1 - 0.01]) vglass.box(0xffffff, x, FY + 0.32, z0 + 0.04, x + 0.01, FY + hh, z1 - 0.04);
    glow.box(0xffffff, x0 + 0.1, FY + hh - 0.03, z0 + 0.1, x1 - 0.1, FY + hh - 0.01, z1 - 0.1);
    // Giebel-Krone
    const crown = new THREE.Shape([new THREE.Vector2(x0, 0), new THREE.Vector2(x1, 0), new THREE.Vector2(0, 0.4)]);
    metal.geo(new THREE.ExtrudeGeometry(crown, { depth: 0.04, bevelEnabled: false }), BR, new THREE.Matrix4().makeTranslation(0, FY + hh + 0.06, z0));
    for (const [y, mh] of [[0.335, 0.56], [0.935, 0.54], [1.515, 0.82]]) for (let i = 0; i < 4; i++) slot('vitrine', x0 + (x1 - x0) * (i + 0.5) / 4, FY + y, (z0 + z1) / 2, Math.PI, mh, 0.55, 'top', null);
    col(x0, 0, z0, x1, FY + hh + 0.5, z1);
  }
  // H) Kasse: Theke mit Marmorplatte, Registrierkasse, Apothekerschrank dahinter
  const COUNTER = { x0: 2.5, x1: IX1, z0: 36.3, z1: 36.95 };
  {
    const { x0, x1, z0, z1 } = COUNTER, h = 1.0;
    wood.box(GREEN, x0, FY, z0, x1, FY + h - 0.04, z1);
    for (let x = x0 + 0.2; x < x1 - 0.3; x += 0.62) { wood.box(0x3a5a46, x, FY + 0.15, z0 - 0.012, x + 0.5, FY + h - 0.2, z0); wood.box(GOLD, x + 0.02, FY + h - 0.24, z0 - 0.016, x + 0.48, FY + h - 0.225, z0 - 0.012); }
    wood.box(0xece6dc, x0 - 0.04, FY + h - 0.04, z0 - 0.05, x1, FY + h, z1 + 0.02);
    wood.box(GREEN, x0, FY, z1, x0 + 0.3, FY + h - 0.04, IZ1 - 0.6);                     // Seitenteil
    wood.box(0xece6dc, x0 - 0.02, FY + h - 0.04, z1, x0 + 0.32, FY + h, IZ1 - 0.6);
    col(x0, 0, z0, x1, FY + h, z1); col(x0, 0, z1, x0 + 0.3, FY + h, IZ1 - 0.6);
    // Registrierkasse (Messing)
    metal.box(0xb8913e, 4.6, FY + h, z0 + 0.12, 5.1, FY + h + 0.2, z0 + 0.5);
    metal.geo(new THREE.BoxGeometry(0.5, 0.18, 0.12).rotateX(-0.6), 0xb8913e, new THREE.Matrix4().makeTranslation(4.85, FY + h + 0.26, z0 + 0.42));
    metal.box(0x2a2620, 4.65, FY + h + 0.2, z0 + 0.14, 5.05, FY + h + 0.24, z0 + 0.3);
    metal.geo(new THREE.SphereGeometry(0.035, 10, 8), 0xd8b04a, new THREE.Matrix4().makeTranslation(3.2, FY + h + 0.035, z0 + 0.15));   // Klingel
    // Packpapier-Rolle, Tüten
    wood.geo(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 12).rotateZ(Math.PI / 2), 0xc8a878, new THREE.Matrix4().makeTranslation(6.4, FY + h + 0.06, z0 + 0.35));
    for (let i = 0; i < 3; i++) wood.box(0xc8a070, 5.5 + i * 0.16, FY + h, z0 + 0.15, 5.62 + i * 0.16, FY + h + 0.22, z0 + 0.25);
    slot('theke', 3.6, FY + h, z0 + 0.25, Math.PI, 0.4, 0.3, 'top', 0.18);
    slot('theke', 3.95, FY + h, z0 + 0.25, Math.PI, 0.4, 0.3, 'top', 0.18);
    slot('theke', 2.75, FY + h, z0 + 0.3, Math.PI, 0.45, 0.3, 'top', 0.2);
    // Apothekerschrank: unten Schubladen, oben offene Fächer
    const ax0 = 2.4, ax1 = IX1, az0 = IZ1 - 0.42, az1 = IZ1;
    wood.box(WALNUT, ax0, FY, az0, ax1, FY + 0.95, az1);
    for (let r2 = 0; r2 < 3; r2++) for (let x = ax0 + 0.05; x < ax1 - 0.3; x += 0.42) {
      wood.box(0x6e4a32, x, FY + 0.06 + r2 * 0.29, az0 - 0.01, x + 0.38, FY + 0.3 + r2 * 0.29, az0);
      metal.box(0xc9a14a, x + 0.15, FY + 0.17 + r2 * 0.29, az0 - 0.02, x + 0.23, FY + 0.19 + r2 * 0.29, az0 - 0.01);
      wood.box(0xefe2c4, x + 0.13, FY + 0.21 + r2 * 0.29, az0 - 0.012, x + 0.25, FY + 0.25 + r2 * 0.29, az0 - 0.01);
    }
    for (const y of [0.95, 1.45, 1.95, 2.45]) board(WALNUT, ax0, FY + y + 0.03, az0 + 0.1, ax1, az1);
    for (let x = ax0; x <= ax1 + 0.01; x += (ax1 - ax0) / 4) wood.box(WALNUT, Math.min(x, ax1 - 0.04), FY + 0.95, az0 + 0.1, Math.min(x, ax1 - 0.04) + 0.04, FY + 2.5, az1);
    wood.box(0x4a3220, ax0, FY + 0.95, az1 - 0.015, ax1, FY + 2.5, az1);
    for (const y of [0.98, 1.48, 1.98]) for (let i = 0; i < 6; i++) slot('apotheke', ax0 + (ax1 - ax0) * (i + 0.5) / 6, FY + y, (az0 + az1) / 2 + 0.05, Math.PI, 0.44, 0.38, 'top', 0.15);
    col(ax0, 0, az0, ax1, FY + 2.5, az1);
  }
  // I) Große Pflanzen am Boden (Dschungel-Ecke hinten links, neben der Vitrine, an der Tür, an den Wänden)
  const floorSpots = [[-6.55, 36.4], [-6.45, 38.95], [-5.15, 39.0], [-5.25, 37.6], [-3.85, 39.0], [-1.85, 39.05], [1.85, 39.05], [-6.65, 28.95], [6.65, 28.95],
    [-2.9, 29.25], [2.9, 29.25], [-5.7, 32.45], [5.75, 32.0], [6.0, 35.3], [-2.55, 37.15], [1.6, 37.55], [-3.9, 36.3],
    [-4.7, 29.3], [4.7, 29.3], [2.0, 35.55], [-5.65, 35.05], [-4.45, 35.4]];
  for (const [x, z] of floorSpots) slot('boden', x, FY, z, Math.atan2(-x, 34 - z), 2.2, 1.4, 'floor', null).col = true;
  for (const [x, z] of [[-6.7, 37.7], [-4.5, 38.3], [-3.0, 38.6], [-6.0, 39.3], [-2.9, 36.2], [-6.0, 37.0], [-4.6, 36.9], [-3.4, 37.6], [-5.8, 38.3], [-4.4, 39.3], [-2.3, 39.2], [2.4, 39.25]]) slot('boden', x, FY, z, Math.atan2(-x, 34 - z), 2.2, 1.4, 'floor', null).col = true;
  // J) Haken für Hängepflanzen
  const hooks = [[-3.5, 31.1], [-2.7, 31.1], [-1.9, 31.1], [1.9, 31.1], [2.7, 31.1], [3.5, 31.1], [-4.1, 33.8], [-3.3, 33.8], [-2.5, 33.8], [2.3, 33.6], [3.1, 33.6], [3.9, 33.6],
    [-5.6, 28.1], [-3.6, 28.1], [3.6, 28.1], [5.6, 28.1], [-6.2, 30.4], [6.2, 30.4]];
  for (const [x, z] of hooks) { slot('decke', x, CY - 0.01, z, Math.PI, 2.0, 0.8, 'hang', null); metal.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), 0xc9a14a, new THREE.Matrix4().makeTranslation(x, CY - 0.02, z)); }
  // K) Wandplatz (Geweihfarn) an der Rückwand links der Vitrine
  slot('wand', -2.7, FY + 1.85, IZ1 - 0.03, Math.PI, 0.8, 0.8, 'wall', null);

  // ------------------------------------------------------------ Ware verteilen
  const plantsOnly = (p) => !!p.info && !p.info.kind;
  const dims = (p) => p.dims ?? {};
  const fits = (p, s) => {
    const d = dims(p);
    if (s.kind === 'hang') return p.place === 'ceiling';
    if (s.kind === 'wall') return p.place === 'wall';
    if (p.place === 'ceiling' || p.place === 'wall') return false;
    if (s.kind === 'floor') return p.place === 'floor' || (s.zone === 'saecke' && p.sub === 'Erde & Substrate');
    if (p.place === 'floor' && p.sub !== 'Töpfe' && p.sub !== 'Erde & Substrate') return false;
    return (d.h ?? 0.3) <= s.maxH + 0.04 && (d.w ?? 0.3) <= s.maxW * 1.35;
  };
  const ZONES = [
    ['vitrine', (p) => p.rare],
    ['wand', (p) => p.place === 'wall'],
    ['decke', (p) => p.place === 'ceiling'],
    ['boden', (p) => plantsOnly(p) && p.place === 'floor'],
    ['saecke', (p) => p.sub === 'Erde & Substrate' && p.place === 'floor'],
    ['glaeser', (p) => p.sub === 'Erde & Substrate'],
    ['apotheke', (p) => p.sub === 'Dünger' || p.sub === 'Gießkannen' || p.id === 'topf-vermehrungsstation'],
    ['toepfe', (p) => p.sub === 'Töpfe'],
    ['kakteen', (p) => p.sub === 'Kakteen & Sukkulenten'],
    ['links', (p) => ['Alocasia', 'Anthurium', 'Philodendron', 'Monstera'].includes(p.sub)],
    ['tisch1', (p) => p.sub === 'Calatheas & Maranten'],
    ['tisch2', (p) => p.sub === 'Weitere Zimmerpflanzen'],
    ['tisch3', (p) => p.sub === 'Farne' || p.sub === 'Orchideen & Luftpflanzen'],
    ['etagere', (p) => plantsOnly(p) && (dims(p).h ?? 1) < 0.36],
    ['theke', (p) => plantsOnly(p) && (dims(p).h ?? 1) < 0.4],
    ['fenster', (p) => plantsOnly(p)],
    ['links', (p) => plantsOnly(p)], ['tisch1', (p) => plantsOnly(p)], ['tisch2', (p) => plantsOnly(p)], ['tisch3', (p) => plantsOnly(p)],
    ['apotheke', () => true], ['toepfe', () => true], ['glaeser', () => true], ['fenster', () => true],
  ];
  const placed = new Map();     // Produkt → Stellplatz
  for (const [zone, f] of ZONES) {
    for (const p of PLANTS) {
      if (placed.has(p) || !f(p)) continue;
      const s = slots.find((x) => x.zone === zone && !x.used && fits(p, x));
      if (s) { s.used = p; placed.set(p, s); }
    }
  }
  const missing = PLANTS.filter((p) => !placed.has(p));
  if (missing.length) console.warn('Blattwerk: kein Platz für', missing.map((p) => p.id).join(', '));

  // Zeichnen: alle Waren + Füller in EINEN Bake, Kästen zum Anklicken, Etiketten
  const bake = new Bake();
  const tagList = [];
  const boxGeo = new THREE.BoxGeometry(1, 1, 1), boxMat = new THREE.MeshBasicMaterial({ visible: false });
  const where = new Map();
  let vi = 0;
  // Ware zeichnen + Kasten zum Anklicken; tag = Etikett davor (nur beim ersten Exemplar)
  const addItem = (p, v, s, tag) => {
    const m = new THREE.Matrix4().compose(s.p, rotY(s.ry), new V3(1, 1, 1));
    drawProduct(bake, p, v, m, vi);
    const d = dims(p), w = Math.max(0.12, (d.w ?? 0.3) * 0.82), h = Math.max(0.1, d.h ?? 0.3), dd = Math.max(0.12, (d.d ?? d.w ?? 0.3) * 0.82);
    const bx = new THREE.Mesh(boxGeo, boxMat);
    if (p.place === 'ceiling') bx.position.set(s.p.x, s.p.y - h / 2, s.p.z);
    else if (p.place === 'wall') bx.position.set(s.p.x, s.p.y, s.p.z - 0.12);
    else bx.position.set(s.p.x, s.p.y + h / 2, s.p.z);
    bx.scale.set(w, h, p.place === 'wall' ? 0.25 : dd); bx.rotation.y = s.ry;
    bx.userData = { product: p, variant: v };
    pick.add(bx);
    if (!where.has(p.id)) where.set(p.id, s);
    if (s.col) col(s.p.x - 0.22, 0, s.p.z - 0.22, s.p.x + 0.22, FY + 0.6, s.p.z + 0.22);
    // Etikett
    if (tag && (s.kind === 'top' || s.kind === 'floor')) {
      const ry = s.zone === 'fenster' ? 0 : s.ry;
      const off = s.tagOff ?? ((d.d ?? d.w ?? 0.3) * 0.5 + 0.03);
      const tp = s.p.clone().addScaledVector(fwd(ry), s.zone === 'fenster' ? 0.2 : off);
      tp.y += s.kind === 'floor' && s.zone !== 'saecke' ? 0.4 : 0.035;
      tagList.push({ p, pos: tp, ry });
    }
  };
  for (const [p, s] of placed) addItem(p, p.variants[(vi++ * 5) % p.variants.length], s, true);
  // Freie Plätze: weitere Exemplare passender Ware derselben Abteilung (anklickbar, ohne Etikett) – so wird es voll
  const byZone = new Map();
  for (const [p, s] of placed) { if (!byZone.has(s.zone)) byZone.set(s.zone, []); byZone.get(s.zone).push(p); }
  const plantList = [...placed.keys()].filter(plantsOnly);
  const rnd = (() => { let a = 99; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
  let fi = 0, extra = 0;
  for (const s of slots) {
    if (s.used) continue;
    const pool = s.zone === 'deko-oben' ? plantList.filter((p) => p.hangs) : [...(byZone.get(s.zone) || []), ...(['fenster', 'etagere', 'theke', 'tisch1', 'tisch2', 'tisch3', 'links', 'boden', 'vitrine'].includes(s.zone) ? plantList : [])];
    const cand = pool.filter((p) => (s.zone === 'deko-oben' ? (p.dims.h ?? 1) < 0.6 : fits(p, s)));
    if (cand.length && (s.kind !== 'top' || rnd() < 0.85 || s.zone === 'deko-oben')) {
      const p = cand[Math.floor(rnd() * Math.min(cand.length, (byZone.get(s.zone) || []).length || cand.length))] ?? cand[0];
      s.used = p; extra++;
      addItem(p, p.variants[Math.floor(rnd() * p.variants.length)], s, false);
      continue;
    }
    const m = new THREE.Matrix4().compose(s.p, rotY(s.ry + fi * 0.7), new V3(1, 1, 1));
    fi++;
    if (s.zone === 'deko-oben') {
      if (fi % 3 === 0) drawFiller(bake, 'farn', m, fi);
      else if (fi % 3 === 1) drawFiller(bake, 'efeu', new THREE.Matrix4().makeTranslation(s.p.x + (s.axis === 'z' ? s.edge * 0.2 : 0), s.p.y + 0.02, s.p.z + (s.axis === 'x' ? s.edge * 0.2 : 0)), fi);
      else drawFiller(bake, 'stapel', m, fi);
    } else if (s.kind === 'under') drawFiller(bake, fi % 2 ? 'stapel' : 'anzucht', m, fi);
    else if (s.kind === 'top') drawFiller(bake, ['steckling', 'gruen', 'kokedama', 'steckling', 'farn'][fi % 5], m, fi);
    else if (s.kind === 'hang') drawFiller(bake, 'efeu', new THREE.Matrix4().makeTranslation(s.p.x, s.p.y, s.p.z), fi);
  }
  // Deko: Efeu-Girlanden an den Balken, Botanik-Drucke an den Wänden (aus dem Blatt-Atlas)
  for (const z of [29.6, 32.6, 35.6]) for (let x = -6.6; x < 6.8; x += 0.9) drawFiller(bake, 'efeu', new THREE.Matrix4().makeTranslation(x, CY - 0.2, z + 0.1), Math.round(x * 10 + z));
  const pm = bake.meshes();
  for (const me of pm) { me.castShadow = false; inner.add(me); }

  // Etiketten: ein gemeinsamer Atlas (Kraftpapier, Name + botanischer Name)
  if (tagList.length) {
    const COLS = 8, CW = 256, CH = 72, rows = Math.ceil(tagList.length / COLS);
    const tagTex = canvasTex(COLS * CW, rows * CH, (g) => {
      tagList.forEach((t, i) => {
        const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
        g.fillStyle = '#ead9b8'; g.fillRect(x, y, CW, CH);
        g.strokeStyle = '#8a6a44'; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, CW - 8, CH - 8);
        g.fillStyle = '#3a2614'; g.textAlign = 'center'; g.textBaseline = 'middle';
        fitFont(g, t.p.name, CW - 20, 24, '700', GARA); g.fillText(t.p.name, x + CW / 2, y + 26);
        const sub = t.p.info?.bot ?? t.p.sub;
        fitFont(g, sub, CW - 20, 17, 'italic 500', GARA); g.fillStyle = '#5a3e22'; g.fillText(sub, x + CW / 2, y + 52);
      });
    });
    const geos = tagList.map((t, i) => {
      const g = new THREE.PlaneGeometry(0.15, 0.042), uv = g.attributes.uv;
      const u0 = (i % COLS) / COLS, v1 = 1 - Math.floor(i / COLS) / rows, v0 = v1 - 1 / rows;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) / COLS, v0 + uv.getY(k) * (v1 - v0));
      g.rotateX(-0.45);
      g.applyMatrix4(new THREE.Matrix4().compose(t.pos, rotY(t.ry), new V3(1, 1, 1)));
      return g;
    });
    const tags = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.85, emissive: 0xffffff, emissiveMap: tagTex, emissiveIntensity: 0.35 }));
    inner.add(tags);
  }
  // Abteilungsschilder (ein Atlas)
  const SIGNS = [['Aronstabgewächse', 'Alocasia · Anthurium · Monstera · Philodendron'], ['Raritäten', 'aus dem Gewächshausschrank'], ['Töpfe', 'Terrakotta · Keramik · Messing'], ['Erde & Substrate', 'PON · Rinde · Perlite · Wurmhumus'], ['Dschungel-Ecke', 'große Pflanzen'], ['Kasse', 'Dünger · Gießkannen'], ['Kakteen & Sukkulenten', 'sonnenhungrig'], ['Pfeilwurz & Co.', 'Calathea · Maranta · Farne']];
  const signAtlas = canvasTex(1024, 1024, (g, w) => {
    SIGNS.forEach(([t, s], i) => {
      const y = i * 128;
      g.fillStyle = '#2c4636'; g.fillRect(0, y, w, 128); g.strokeStyle = '#d8b464'; g.lineWidth = 4; g.strokeRect(6, y + 6, w - 12, 116);
      g.fillStyle = '#e8cf8e'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitFont(g, t, w - 60, 62, '', SCRIPT); g.fillText(t, w / 2, y + 52);
      g.font = `600 24px ${GARA}`; g.fillStyle = '#e8dcc0'; g.fillText(s.toUpperCase(), w / 2, y + 102);
    });
  });
  const signMat = new THREE.MeshStandardMaterial({ map: signAtlas, roughness: 0.6, emissive: 0xffffff, emissiveMap: signAtlas, emissiveIntensity: 0.08, side: THREE.DoubleSide });
  const signGeos = [];
  const addSign = (i, x, y, z, ry, w = 1.6) => {
    const g = new THREE.PlaneGeometry(w, w / 8), uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k), 1 - (i + 1) / 8 + uv.getY(k) / 8);
    g.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), rotY(ry), new V3(1, 1, 1)));
    signGeos.push(g);
    if (Math.abs(y - CY) < 1.2) for (const dx of [-w / 2 + 0.1, w / 2 - 0.1]) { const o = fwd(ry + Math.PI / 2).multiplyScalar(dx); metal.geo(new THREE.CylinderGeometry(0.004, 0.004, CY - y - w / 16, 4), 0x9a8a6a, new THREE.Matrix4().makeTranslation(x + o.x, (CY + y + w / 16) / 2, z + o.z)); }
  };
  addSign(0, IX0 + 0.03, 2.75, 32.5, Math.PI / 2, 2.2);
  addSign(1, 0, FY + 2.95, IZ1 - 0.66, 0, 1.6);
  addSign(2, IX1 - 0.03, 2.55, 31.5, -Math.PI / 2, 1.8);
  addSign(3, IX1 - 0.03, 2.5, 34.85, -Math.PI / 2, 1.8);
  addSign(4, -5.2, 2.7, 37.2, Math.PI / 4, 1.6);
  addSign(5, 4.6, 2.75, 36.6, 0, 1.6);
  addSign(6, 3.1, 2.7, 33.6, 0, 1.7);
  addSign(7, -2.7, 2.7, 31.1, 0, 1.7);
  inner.add(new THREE.Mesh(mergeGeometries(signGeos), signMat));
  // Fußmatte innen, Leiter am linken Regal, Hocker
  wood.box(0x8a5a3a, -0.8, FY, IZ0 + 0.05, 0.8, FY + 0.012, IZ0 + 0.95);
  wood.box(0xb88a5a, -0.75, FY + 0.012, IZ0 + 0.1, 0.75, FY + 0.014, IZ0 + 0.9);
  for (const sd of [-1, 1]) wood.geo(new THREE.BoxGeometry(0.04, 2.6, 0.04), OAK, new THREE.Matrix4().makeRotationZ(-0.18).setPosition(IX0 + 0.75, FY + 1.25, 32.2 + sd * 0.22));
  for (let i = 0; i < 7; i++) wood.geo(new THREE.BoxGeometry(0.03, 0.03, 0.46), OAK, new THREE.Matrix4().setPosition(IX0 + 0.98 - i * 0.065, FY + 0.15 + i * 0.36, 32.2));
  // Glocke über der Tür
  metal.geo(new THREE.SphereGeometry(0.05, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xd8b04a, new THREE.Matrix4().makeTranslation(0.6, 2.45, IZ0 + 0.06));
  // Türflügel (offen nach innen geklappt)
  for (const sd of [-1, 1]) {
    const hx = sd * 0.9, z0 = IZ0;
    wood.box(GREEN, hx - sd * 0.05, FY, z0, hx, FY + 2.45, z0 + 0.86);
    vglass.box(0xffffff, hx - sd * 0.055, FY + 0.95, z0 + 0.1, hx + sd * 0.005, FY + 2.3, z0 + 0.76);
    metal.box(0xc9a14a, hx - sd * 0.07, FY + 1.05, z0 + 0.7, hx - sd * 0.05, FY + 1.25, z0 + 0.72);
    col(Math.min(hx, hx - sd * 0.06), 0, z0, Math.max(hx, hx - sd * 0.06), 2.5, z0 + 0.86);
  }
  for (const me of [wood.mesh(M.wood), metal.mesh(M.metal), glow.mesh(M.glow, false), vglass.mesh(M.glass, false)]) if (me) inner.add(me);
  console.info('Blattwerk:', JSON.stringify({ produkte: placed.size, weitere: extra, fehlen: missing.length, stellplaetze: slots.length, fueller: fi, draws: pm.length + 8 }));

  // ------------------------------------------------------------ Laufzeit
  const center = new V3((S.x0 + S.x1) / 2, 1.5, (S.z0 + S.z1) / 2);
  const inside = (x, z) => x > IX0 && x < IX1 && z > S.z0 + 0.05 && z < IZ1;
  return {
    pick, inside, where, bounds: S, ext, inner,
    seller: new V3(4.6, FY, 37.75),
    counter: COUNTER,
    placeAt: (x, z) => (inside(x, z) ? 'Pflanzenladen Blattwerk' : null),
    update(dt, camera) {
      const d = camera.position.distanceTo(center);
      inner.visible = d < 45;
      ext.visible = d < 400;
    },
  };
}

// ================================================================ Verkäuferin, Anvisieren, Pflanzenblatt (aus main.js)
const TIPS = [
  'Gieß lieber durchdringend und selten als jeden Tag ein Schlückchen.',
  'Braune Blattspitzen? Oft ist das Wasser zu kalkhaltig – nimm Regenwasser.',
  'Alocasien lieben es feucht und warm – im Winter dürfen sie ruhen.',
  'Ein Moosstab lässt Monstera und Philodendron richtig große Blätter machen.',
  'Ein bisschen Perlite in der Erde, und die Wurzeln bekommen endlich Luft.',
  'Samtige Anthurien fühlen sich in einer Vitrine wie im Nebelwald.',
  'Drehe deine Ufopflanze ab und zu, sonst wächst sie schief zum Fenster.',
  'Calatheas falten abends ihre Blätter – sie beten nicht, sie schlafen!',
  'Im Frühling umtopfen: nur eine Topfgröße größer, nicht mehr.',
  'Luftpflanzen brauchen keine Erde – nur ab und zu ein Bad.',
];
const SELLER = 'Flora';

export async function initPlantShop({ scene, camera, world, ui, dialog, openDialog, busy }) {
  const shop = world.plantshop;
  if (!shop) return { update() {}, hovered: false };
  // ---------------- Pflanzenblatt neben dem Produktfenster
  const dlgEl = document.getElementById('dialog');
  const paper = document.createElement('aside');
  paper.id = 'bw-paper'; paper.hidden = true;
  dlgEl.append(paper);
  const corner = (rot) => `<svg class="bw-corner" style="${rot}" viewBox="0 0 60 60"><path d="M4 56 C4 30 14 12 40 6 M4 56 C10 40 20 30 34 26 M12 44 c-6 -2 -9 -8 -6 -12 c4 2 7 7 6 12 z M22 30 c-4 -5 -3 -11 2 -13 c2 5 1 10 -2 13 z M34 14 c-2 -5 1 -10 6 -10 c0 5 -2 9 -6 10 z" fill="none" stroke="#7a5228" stroke-width="1.3"/><circle cx="40" cy="6" r="2" fill="#7a5228"/></svg>`;
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toxic = (t) => !/^ungiftig|gilt als ungiftig/i.test(t || '');
  function showPaper(p) {
    const info = p?.info;
    dlgEl.classList.toggle('bw-on', !!info);
    if (!info) { paper.hidden = true; return; }
    const no = PLANTS.indexOf(p) + 1;
    let body;
    if (info.kind === 'supply') {
      body = `<div class="bw-head"><div class="bw-kicker">Blattwerk · Hausmittel Nr. ${no}</div><h3>${esc(p.name.replace(/\s*\(.*\)$/, ''))}</h3><div class="bw-fam">${esc(p.sub)}</div></div><div class="bw-rule"></div>
        <dl><dt><span>❦</span>Was ist das?</dt><dd>${esc(info.what)}</dd><dt><span>✿</span>Wofür?</dt><dd>${esc(info.use)}</dd><dt><span>✎</span>Tipp</dt><dd>${esc(info.tip)}</dd></dl>`;
    } else {
      const c = info.care, img = leafSketch(p);
      body = `<div class="bw-head"><div class="bw-kicker">Herbarium Blattwerk · Tafel ${no}</div><h3>${esc(info.de)}</h3><div class="bw-bot">${esc(info.bot)}</div><div class="bw-fam">${esc(info.fam)}</div></div><div class="bw-rule"></div>
        ${img ? `<figure class="bw-fig"><img src="${img}" alt=""><figcaption>Fig. ${no}</figcaption></figure>` : ''}
        <div class="bw-note">${esc(info.note)}</div>
        <dl>
          <dt><span>⌖</span>Herkunft</dt><dd>${esc(info.origin)}</dd>
          <dt><span>☼</span>Licht</dt><dd>${esc(c.licht)}</dd>
          <dt><span>≈</span>Gießen</dt><dd>${esc(c.giessen)}</dd>
          <dt><span>☁</span>Luftfeuchte</dt><dd>${esc(c.feuchte)}</dd>
          <dt><span>▤</span>Substrat</dt><dd>${esc(c.substrat)}</dd>
          <dt><span>♨</span>Temperatur</dt><dd>${esc(c.temp)}</dd>
          ${c.extra ? `<dt><span>✿</span>Besonderheiten</dt><dd>${esc(c.extra)}</dd>` : ''}
          <dt><span>${toxic(c.gift) ? '☠' : '♡'}</span>Giftigkeit</dt><dd class="${toxic(c.gift) ? 'bw-tox' : ''}">${esc(c.gift)}</dd>
        </dl>`;
    }
    paper.innerHTML = `${corner('left:6px;top:6px')}${corner('right:6px;top:6px;transform:scaleX(-1)')}${corner('left:6px;bottom:6px;transform:scaleY(-1)')}${corner('right:6px;bottom:6px;transform:scale(-1,-1)')}
      <button class="bw-close" title="Schließen (Esc / X)">✕</button>${body}
      <div class="bw-foot">Pflanzenladen Blattwerk · Am Stadtpark<br><span class="bw-stamp">${info.kind === 'supply' ? 'geprüft' : 'echt & lebendig'}</span></div>`;
    paper.querySelector('.bw-close').addEventListener('click', () => document.getElementById('dlg-close')?.click());
    paper.hidden = false;
    paper.scrollTop = 0;
  }
  // Produktfenster erweitern: Pflanzenblatt anzeigen, bei Pflanzen heißt die Auswahl „Topf“
  const origOpen = dialog.open.bind(dialog), origShow = dialog.showVariant.bind(dialog);
  dialog.open = (p, onClose, variant) => { origOpen(p, onClose, variant); showPaper(p); dialog.showVariant(); };
  dialog.showVariant = () => {
    origShow();
    const p = dialog.p, lab = dialog.varLabel;
    if (p && p.cat === 'Pflanzen' && lab && p.info && !p.info.kind) lab.textContent = lab.textContent.replace(/^Farbe:/, 'Topf:');
  };
  dialog.variants?.addEventListener('mouseover', () => { if (dialog.p?.info && !dialog.p.info.kind) dialog.varLabel.textContent = dialog.varLabel.textContent.replace(/^Farbe:/, 'Topf:'); });

  // ---------------- Verkäuferin hinter der Theke
  let fig = null;
  try { fig = await createFigure({ tint: { Tshirt: 0x55704f, Hair: 0x6e2a18, Jeans: 0x3a3330, Shoes: 0x4a3226 } }); } catch (e) { console.warn('Verkäuferin nicht geladen', e); }
  const pos = shop.seller.clone();
  if (fig) { standNarrow(fig); fig.root.position.copy(pos); scene.add(fig.root); }
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.8, 10), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(pos.x, pos.y + 0.9, pos.z); scene.add(hit);
  const bubble = document.createElement('div'); bubble.id = 'bw-speech'; bubble.hidden = true; document.body.append(bubble);
  let sayTimer = 0, greeted = false, yaw = 0, t = 0, wave = 0, tip = 0;
  const say = (text, s = 4.5) => { bubble.textContent = text; sayTimer = s; };

  const ray = new THREE.Raycaster(), CENTER = new THREE.Vector2(0, 0);
  ray.far = 6;
  const head = new V3(), proj = new V3();
  const api = {
    hovered: null, hoveredVariant: null, sellerHovered: false, say,
    update(dt, active, playerPos) {
      t += dt;
      const dx = playerPos.x - pos.x, dz = playerPos.z - pos.z, dist = Math.hypot(dx, dz);
      const near = dist < 40;
      if (fig) fig.root.visible = near && shop.inner.visible;
      // Begrüßung beim Hereinkommen
      const inShop = shop.inside(playerPos.x, playerPos.z);
      if (inShop && !greeted) { greeted = true; wave = 2.2; say(`Herzlich willkommen im Blattwerk! Ich bin ${SELLER}. Schau dich in Ruhe um – klick eine Pflanze an, dann bekommst du ihr Pflanzenblatt.`, 6); }
      if (!inShop && dist > 16) greeted = false;
      if (fig && fig.root.visible) {
        const want = dist < 14 ? Math.atan2(-dx, -dz) : 0;
        let diff = want - yaw; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        yaw += diff * Math.min(1, dt * 3);
        fig.root.rotation.y = yaw;
        const P = fig.pose, breathe = Math.sin(t * 1.6) * 0.012;
        P('upperarm_l', -0.36, 0, -0.73); P('lowerarm_l', 0, 0, 0); handPose(P, 'l');
        handPose(P, 'r', wave > 0 ? 'open' : 'relax');
        if (wave > 0) { P('upperarm_r', 0, 0, -0.55); P('lowerarm_r', 0, 0, -1.35 + Math.sin(t * 9) * 0.3); }
        else { P('upperarm_r', -0.36, 0, 0.73); P('lowerarm_r', 0, 0, 0); }
        P('spine_02', breathe, 0, 0); P('neck_01', -breathe * 0.5 + Math.sin(t * 0.7) * 0.03, Math.sin(t * 0.43) * 0.06, 0);
      }
      wave -= dt; sayTimer -= dt;
      head.set(pos.x, pos.y + 1.95, pos.z); proj.copy(head).project(camera);
      const vis = sayTimer > 0 && inShop && proj.z < 1 && Math.abs(proj.x) < 1.1 && Math.abs(proj.y) < 1.1;
      bubble.hidden = !vis;
      if (vis) { bubble.style.left = `${(proj.x * 0.5 + 0.5) * innerWidth}px`; bubble.style.top = `${(-proj.y * 0.5 + 0.5) * innerHeight}px`; }

      // Anvisieren: Verkäuferin oder Ware
      api.hovered = null; api.hoveredVariant = null; api.sellerHovered = false;
      const c = camera.position;
      if (!active || !shop.inside(c.x, c.z)) return;
      ray.setFromCamera(CENTER, camera);
      if (dist < 6 && ray.intersectObject(hit, false).length) {
        api.sellerHovered = true;
        ui.target.hidden = false; ui.targetName.textContent = `${SELLER} · Pflanzenladen Blattwerk`; ui.targetHint.textContent = 'Linksklick: um einen Pflegetipp bitten';
        return;
      }
      const h = ray.intersectObject(shop.pick, true)[0];
      if (!h) return;
      const { product: p, variant: v } = h.object.userData;
      api.hovered = p; api.hoveredVariant = v;
      ui.target.hidden = false;
      ui.targetName.textContent = p.name;
      const n = p.variants?.length ?? 0, plant = p.info && !p.info.kind;
      ui.targetHint.textContent = plant ? `${p.info.bot} · ${n > 1 ? `${n} Töpfe · ` : ''}Linksklick: Pflanzenblatt & mitnehmen`
        : `${p.sub}${n > 1 ? ` · ${n} Farben` : ''} · Linksklick: ansehen`;
    },
  };
  addEventListener('mousedown', (e) => {
    if (e.button !== 0 || busy()) return;
    if (api.sellerHovered) { say(TIPS[tip++ % TIPS.length], 5); wave = 1.2; return; }
    if (api.hovered) openDialog(api.hovered, api.hoveredVariant);
  });
  return api;
}
