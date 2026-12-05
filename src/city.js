// Stadt: Gassen mit Kopfsteinpflaster und Gehwegen, Innenstadt mit Ladenzeilen (nicht begehbar: Schaufenster,
// Markisen, Schilder), nostalgische Laternen, Litfaßsäulen, Bänke, Straßenbäume.
//   Haus Nr. 24 liegt ruhig an der Gasse „Am Stadtpark“: gegenüber der Park (Wege, Teich, Bänke), daneben Wohnhäuser.
//   Die Lindenallee hat am Park nur auf einer Seite Läden; an der Parkecke steht der Pflanzenladen „Blattwerk“.
//   Das Möbelhaus steht an der Hauptstraße (östlich der Lindenallee), Parkplätze seitlich und dahinter.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';
import { buildStore } from './store.js';
import { buildPlantShop, SHOP as PLANTSHOP } from './plantshop.js';

const V3 = THREE.Vector3;
// Stadtgebiet (flaches Gelände, keine wilden Bäume)
export const CITY = { x0: -50, x1: 252, z0: -82, z1: 124 };
const RW = 3.5, SW = 2.0;        // halbe Fahrbahnbreite, Gehwegbreite

// Straßen: Achse, Mittellinie, von, bis, Name
const ROADS = [
  { axis: 'x', c: 19.5, from: -48, to: 60, name: 'Am Stadtpark', lane: true },
  { axis: 'x', c: 19.5, from: 60, to: 690, name: 'Hauptstraße' },
  { axis: 'x', c: -55, from: 56.5, to: 240, name: 'Rosenweg' },
  { axis: 'x', c: 112, from: 56.5, to: 240, name: 'Gartenstraße' },
  { axis: 'z', c: 60, from: -58.5, to: 115.5, name: 'Lindenallee' },
  { axis: 'z', c: 236.5, from: -58.5, to: 115.5, name: 'Marktstraße' },
];

// Stadtpark nördlich der Gasse „Am Stadtpark“, westlich der Lindenallee
export const PARK = { x0: -46, x1: 54.2, z0: 25.2, z1: 98, pond: { x: -6, z: 60, rx: 13, rz: 8.5 } };
// Pflanzenladen: an der Parkecke (Ladenbau in plantshop.js steht bei x −7.5…7.5, wird hierher verschoben)
const PLANT_DX = 45.5;

function colorize(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function xform(geo, m) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); return g; }

// Läden der Innenstadt: Schild, Auslage im Schaufenster, Farbe der Ladenfront, Markisenstreifen
const SHOPS = [
  { id: 'cafe', name: 'Café Rosenrot', sub: 'Kaffee · Kuchen · Torten', bg: '#4a2a32', fg: '#f3e2c7', front: 0x4a2a32, disp: 'cafe', awn: 0 },
  { id: 'buch', name: 'Buchhandlung Seitenweise', sub: 'Bücher & Lesezeichen', bg: '#1f3a33', fg: '#e9dcb8', front: 0x1f3a33, disp: 'books', awn: 1 },
  { id: 'blumen', name: 'Blumen Lindner', sub: 'Floristik · Sträuße', bg: '#eef0e4', fg: '#3f6b3a', front: 0x6f8a62, disp: 'flowers', awn: 2 },
  { id: 'baecker', name: 'Bäckerei Krume', sub: 'seit 1898', bg: '#6b4a2a', fg: '#f6e7c8', front: 0x6b4a2a, disp: 'bread', awn: 3 },
  { id: 'boutique', name: 'Boutique Mademoiselle', sub: 'Mode · Accessoires', bg: '#e8d3d3', fg: '#5a2a3a', front: 0xc9a9ad, disp: 'dresses', awn: 4 },
  { id: 'apotheke', name: 'Apotheke am Markt', sub: 'Gesundheit seit 1874', bg: '#f4f1ea', fg: '#b3202a', front: 0x31533f, disp: 'pharmacy', awn: false },
  { id: 'konditor', name: 'Konditorei Zuckerguss', sub: 'Pralinen · Törtchen', bg: '#f3dfe3', fg: '#7a3448', front: 0xd8b6bd, disp: 'cakes', awn: 5 },
  { id: 'antiquariat', name: 'Antiquariat Eselsohr', sub: 'alte Bücher · Landkarten', bg: '#2b2420', fg: '#d9c08a', front: 0x3a2e26, disp: 'books2', awn: false },
  { id: 'tee', name: 'Teehaus Kamille', sub: 'Tee · Gebäck · Porzellan', bg: '#2e4a44', fg: '#f0e6cc', front: 0x2e4a44, disp: 'tea', awn: 6 },
  { id: 'juwelier', name: 'Juwelier Goldammer', sub: 'Schmuck · Uhren', bg: '#1d2433', fg: '#d9c08a', front: 0x1d2433, disp: 'jewels', awn: false },
  { id: 'hut', name: 'Hutmacherei Filz & Feder', sub: 'Hüte nach Maß', bg: '#5a3a46', fg: '#f2e4da', front: 0x5a3a46, disp: 'hats', awn: 4 },
  { id: 'wolle', name: 'Wollstube Masche', sub: 'Garne · Stoffe · Knöpfe', bg: '#f1e7d6', fg: '#8a4a5a', front: 0xa88a7a, disp: 'yarn', awn: 7 },
  { id: 'papeterie', name: 'Papeterie Tintenfass', sub: 'Feder · Papier · Siegel', bg: '#22303f', fg: '#efe3c6', front: 0x22303f, disp: 'paper', awn: 1 },
  { id: 'eis', name: 'Eiscafé Venezia', sub: 'hausgemachtes Eis', bg: '#f6efe2', fg: '#3d6a8a', front: 0x7aa0b4, disp: 'icecream', awn: 7 },
  { id: 'uhren', name: 'Uhrmacher Zeitlos', sub: 'Reparatur · Antike Uhren', bg: '#2a2a2a', fg: '#e3cf9a', front: 0x3b3430, disp: 'clocks', awn: false },
  { id: 'feinkost', name: 'Feinkost Olivia', sub: 'Öl · Käse · Wein', bg: '#3e4a2a', fg: '#efe6c8', front: 0x3e4a2a, disp: 'deli', awn: 3 },
];
const STRIPES = [['#7a2e3a', '#f1e6d6'], ['#2c4a3e', '#efe6d2'], ['#5f8a55', '#f4efe4'], ['#a8743e', '#f6ead6'], ['#c99aa5', '#f8efee'], ['#d48a9a', '#fbf3f1'], ['#3f6a64', '#f2ead8'], ['#6f8aa8', '#f5f1ea']];

// Atlas-Textur: Ladenschilder, Nasenschilder, Schaufenster-Auslagen, Markisenstreifen, Plakate der Litfaßsäule
function buildAtlas() {
  const W = 2048, H = 1024, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d'), rnd = T.rng(4242);
  const uv = (x, y, w, h) => [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H];
  const out = { sign: {}, emblem: {}, display: {}, stripes: [], poster: null };
  const serif = (px, bold = true) => `${bold ? 'bold ' : ''}${px}px Georgia, "Times New Roman", serif`;
  const fitText = (txt, x, y, maxW, px, bold) => { let p = px; do { g.font = serif(p, bold); p -= 2; } while (g.measureText(txt).width > maxW && p > 10); g.fillText(txt, x, y); };
  // Aufteilung: Ladenschilder 512×96 (y 0..384), Nasenschilder 256×128 (y 384..640),
  // Markisenstreifen 128×64 und Plakatband (y 640..704), Schaufenster-Auslagen 256×160 (y 704..1024)
  SHOPS.forEach((s, i) => {
    const x = (i % 4) * 512, y = Math.floor(i / 4) * 96;
    g.fillStyle = s.bg; g.fillRect(x, y, 512, 96);
    g.strokeStyle = '#c9a85a'; g.lineWidth = 4; g.strokeRect(x + 6, y + 6, 500, 84);
    g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(s.name, x + 256, y + 40, 470, 44, true);
    g.globalAlpha = 0.85; fitText(s.sub, x + 256, y + 74, 420, 18, false); g.globalAlpha = 1;
    out.sign[s.id] = uv(x, y, 512, 96);
    const ex = (i % 8) * 256, ey = 384 + Math.floor(i / 8) * 128;
    g.fillStyle = '#c9a85a'; g.fillRect(ex, ey, 256, 128);
    g.fillStyle = s.bg; g.fillRect(ex + 7, ey + 7, 242, 114);
    g.fillStyle = s.fg;
    if (s.id === 'apotheke') { g.fillStyle = '#b3202a'; g.fillRect(ex + 112, ey + 24, 32, 80); g.fillRect(ex + 88, ey + 48, 80, 32); }
    else { const words = s.name.split(' '); fitText(words[0], ex + 128, ey + 50, 220, 36, true); g.globalAlpha = 0.85; fitText(words.slice(1).join(' '), ex + 128, ey + 92, 220, 22, false); g.globalAlpha = 1; }
    out.emblem[s.id] = uv(ex, ey, 256, 128);
  });
  const kinds = [...new Set(SHOPS.map((s) => s.disp))];
  kinds.forEach((k, i) => {
    const x = (i % 8) * 256, y = 704 + Math.floor(i / 8) * 160;
    g.save(); g.beginPath(); g.rect(x, y, 256, 160); g.clip();
    g.translate(x, y); g.scale(1, 160 / 192);
    paintDisplay(g, 0, 0, 256, 192, k, rnd);
    g.restore();
    out.display[k] = uv(x + 2, y + 2, 252, 156);
  });
  STRIPES.forEach(([a, b], i) => {
    const x = i * 128, y = 640;
    for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? b : a; g.fillRect(x + k * 16, y, 16, 64); }
    out.stripes.push(uv(x + 1, y, 126, 64));
  });
  {
    const x = 1024, y = 640, w = 1024, h = 64;
    const cols = ['#e8d9b8', '#d7c3c8', '#c9d3c4', '#efe4cf', '#d2c7b4'];
    for (let k = 0; k < 5; k++) {
      const px = x + k * 204;
      g.fillStyle = cols[k]; g.fillRect(px, y, 204, h);
      g.fillStyle = ['#7a2e3a', '#2c4a3e', '#5a3a46', '#1d2433', '#6b4a2a'][k]; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = serif(16); g.fillText(['KONZERT', 'THEATER', 'FLOHMARKT', 'LESUNG', 'BALL'][k], px + 102, y + 22);
      g.font = serif(11, false); g.fillText(['Sonntag · Stadtpark', 'Die Möwe · 20 Uhr', 'Samstag am Markt', 'Buchhandlung · Fr', 'Rosensaal · Sa'][k], px + 102, y + 44);
    }
    out.poster = uv(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  out.tex = tex;
  return out;
}

// Auslage im Schaufenster: warmes Ladeninneres mit Regalen und Waren, dazu ein Glanzstreifen
function paintDisplay(g, x, y, w, h, kind, r) {
  const BG = { cafe: '#6a4a3a', books: '#4a3a2c', flowers: '#e8e4d6', bread: '#a8865a', dresses: '#efe2df', pharmacy: '#eef2ee', cakes: '#f4e6e8', books2: '#3a2e26', tea: '#5a6a5a', jewels: '#1e2230', hats: '#e6dcd2', yarn: '#efe6da', paper: '#3a4656', icecream: '#f2efe6', clocks: '#3a3430', deli: '#6a5a3a' };
  const grd = g.createLinearGradient(x, y, x, y + h);
  grd.addColorStop(0, '#fff6dc'); grd.addColorStop(0.15, BG[kind] || '#888'); grd.addColorStop(1, BG[kind] || '#888');
  g.fillStyle = grd; g.fillRect(x, y, w, h);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const shelf = (yy) => { g.fillStyle = 'rgba(60,40,25,0.85)'; g.fillRect(x + 6, yy, w - 12, 5); };
  const rows = [y + 70, y + 125, y + 178];
  if (kind === 'books' || kind === 'books2') {
    for (const yy of rows) { shelf(yy); let bx = x + 8; while (bx < x + w - 14) { const bw = 5 + r() * 7, bh = 30 + r() * 18; g.fillStyle = pick(['#7a2e3a', '#2c4a3e', '#c9a85a', '#3d4f6a', '#6b4a2a', '#e8dcc0', '#5a3a46']); g.fillRect(bx, yy - bh, bw, bh); bx += bw + 1; } }
  } else if (kind === 'flowers') {
    for (let i = 0; i < 9; i++) { const fx = x + 20 + (i % 5) * 50 + (i > 4 ? 25 : 0), fy = y + (i > 4 ? 150 : 110); g.fillStyle = '#8a6a4a'; g.fillRect(fx - 12, fy, 24, 30); for (let k = 0; k < 7; k++) { g.fillStyle = pick(['#e8455a', '#f2c53d', '#ffffff', '#b46ae0', '#ff8ab3', '#f4a0a0']); g.beginPath(); g.arc(fx + (r() - 0.5) * 34, fy - 8 - r() * 30, 6 + r() * 4, 0, 7); g.fill(); } g.fillStyle = '#4f7a3a'; g.fillRect(fx - 2, fy - 20, 4, 20); }
  } else if (kind === 'bread' || kind === 'cafe' || kind === 'cakes') {
    for (const yy of rows.slice(0, 2)) shelf(yy);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 6, y + 140, w - 12, 50);
    for (let i = 0; i < 14; i++) {
      const bx = x + 18 + (i % 7) * 34, by = i < 7 ? rows[0] : rows[1];
      if (kind === 'bread') { g.fillStyle = pick(['#c58a4a', '#a8672e', '#d9a566']); g.beginPath(); g.ellipse(bx, by - 9, 14, 9, 0, 0, 7); g.fill(); }
      else { g.fillStyle = pick(['#f6e7d8', '#e9a0b4', '#7a4a2e', '#f2d27a']); g.fillRect(bx - 12, by - 18, 24, 18); g.fillStyle = pick(['#c8455a', '#ffffff', '#5a3a2a']); g.fillRect(bx - 12, by - 22, 24, 5); }
    }
    if (kind === 'cafe') for (let i = 0; i < 3; i++) { g.fillStyle = '#f2ede4'; g.beginPath(); g.arc(x + 50 + i * 80, y + 175, 22, 0, 7); g.fill(); g.fillStyle = '#5a3a2a'; g.fillRect(x + 46 + i * 80, y + 150, 8, 20); }
  } else if (kind === 'dresses' || kind === 'hats') {
    for (let i = 0; i < 3; i++) {
      const dx = x + 50 + i * 78, col = pick(['#c99aa5', '#7a2e3a', '#2c4a3e', '#e8dcc0', '#3d4f6a', '#d48a9a']);
      if (kind === 'dresses') { g.fillStyle = '#6a5a50'; g.fillRect(dx - 2, y + 170, 4, 18); g.fillStyle = col; g.beginPath(); g.moveTo(dx - 14, y + 60); g.lineTo(dx + 14, y + 60); g.lineTo(dx + 34, y + 170); g.lineTo(dx - 34, y + 170); g.fill(); g.beginPath(); g.arc(dx, y + 48, 12, 0, 7); g.fillStyle = '#e8d8c8'; g.fill(); }
      else { g.fillStyle = '#8a7a6a'; g.fillRect(dx - 3, y + 110, 6, 70); g.fillStyle = col; g.beginPath(); g.ellipse(dx, y + 108, 36, 9, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(dx, y + 96, 18, 16, 0, Math.PI, 0); g.fill(); g.fillStyle = '#c9a85a'; g.fillRect(dx - 18, y + 100, 36, 4); }
    }
  } else if (kind === 'pharmacy' || kind === 'tea' || kind === 'deli') {
    for (const yy of rows) { shelf(yy); for (let bx = x + 14; bx < x + w - 16; bx += 18) { const tall = 18 + r() * 16; g.fillStyle = kind === 'pharmacy' ? pick(['#f8f8f8', '#6a8a7a', '#a8c0b0', '#c84a4a']) : kind === 'tea' ? pick(['#c9a85a', '#7a2e3a', '#2c4a3e', '#e8dcc0']) : pick(['#6b7a2e', '#c9a85a', '#8a3a2a', '#e8d8a0']); g.fillRect(bx, yy - tall, 13, tall); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(bx + 2, yy - tall + 3, 3, tall - 6); } }
  } else if (kind === 'jewels' || kind === 'clocks') {
    for (let i = 0; i < 8; i++) {
      const jx = x + 32 + (i % 4) * 62, jy = y + (i < 4 ? 80 : 150);
      g.fillStyle = '#3a3048'; g.fillRect(jx - 20, jy + 14, 40, 10);
      g.strokeStyle = '#e3c66a'; g.lineWidth = 3; g.beginPath(); g.arc(jx, jy, kind === 'clocks' ? 18 : 12, 0, 7); g.stroke();
      if (kind === 'clocks') { g.fillStyle = '#f2ede0'; g.beginPath(); g.arc(jx, jy, 16, 0, 7); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(jx, jy); g.lineTo(jx, jy - 11); g.moveTo(jx, jy); g.lineTo(jx + 8, jy + 3); g.stroke(); }
      else { g.fillStyle = pick(['#e8455a', '#5a8ae0', '#5ac08a', '#ffffff']); g.beginPath(); g.arc(jx, jy - 12, 4, 0, 7); g.fill(); }
    }
  } else if (kind === 'yarn') {
    for (const yy of rows) { shelf(yy); for (let bx = x + 20; bx < x + w - 14; bx += 24) { g.fillStyle = pick(['#e9a0b4', '#c99aa5', '#8aa0b4', '#e8dcc0', '#a8b08a', '#d9774a', '#7a2e3a']); g.beginPath(); g.arc(bx, yy - 11, 11, 0, 7); g.fill(); } }
  } else if (kind === 'paper') {
    for (const yy of rows) { shelf(yy); for (let bx = x + 12; bx < x + w - 24; bx += 30) { g.fillStyle = pick(['#efe3c6', '#7a2e3a', '#2c4a3e', '#c9a85a', '#d7c3c8']); g.fillRect(bx, yy - 34, 24, 34); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(bx + 3, yy - 30, 2, 26); } }
  } else if (kind === 'icecream') {
    g.fillStyle = '#d8d4cc'; g.fillRect(x + 10, y + 120, w - 20, 60);
    for (let i = 0; i < 8; i++) { g.fillStyle = pick(['#f6e7c8', '#e9a0b4', '#7a4a2e', '#a8d0a0', '#f2d27a', '#ffffff']); g.fillRect(x + 18 + i * 29, y + 112, 25, 14); }
    for (let i = 0; i < 3; i++) { const cx = x + 60 + i * 70; g.fillStyle = '#d9a566'; g.beginPath(); g.moveTo(cx - 12, y + 70); g.lineTo(cx + 12, y + 70); g.lineTo(cx, y + 105); g.fill(); g.fillStyle = pick(['#e9a0b4', '#f6e7c8', '#a8d0a0']); g.beginPath(); g.arc(cx, y + 64, 14, 0, 7); g.fill(); }
  }
  // Glanz auf der Scheibe
  g.fillStyle = 'rgba(255,255,255,0.13)';
  g.beginPath(); g.moveTo(x + w * 0.15, y); g.lineTo(x + w * 0.35, y); g.lineTo(x + w * 0.1, y + h); g.lineTo(x - w * 0.1, y + h); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.beginPath(); g.moveTo(x + w * 0.55, y); g.lineTo(x + w * 0.62, y); g.lineTo(x + w * 0.42, y + h); g.lineTo(x + w * 0.35, y + h); g.fill();
  g.fillStyle = 'rgba(20,30,40,0.12)'; g.fillRect(x, y, w, h);
}

// Kopfsteinpflaster (512 px = 2 m, nahtlos)
// Kopfsteinpflaster: hell (Pflasterstreifen) oder dunkel/kleiner (Fahrbahn der Gassen)
function cobbleMaterial({ seed = 91, base = '#5f5a53', rows = 16, n = 12, light = 128, repeat = 0.5 } = {}) {
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'), r = T.rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  const h = S / rows, w = S / n;
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const x = i * w + (j % 2) * w / 2, y = j * h, t = light + r() * 46, warm = r() * 10;
    for (const dx of [0, -S]) {
      const cx = x + dx + w / 2, cy = y + h / 2;
      const grd = g.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, w * 0.6);
      grd.addColorStop(0, `rgb(${t + 28 + warm},${t + 24},${t + 16})`); grd.addColorStop(1, `rgb(${t - 20 + warm},${t - 24},${t - 30})`);
      g.fillStyle = grd;
      g.beginPath(); g.roundRect(x + dx + 2 + r() * 1.5, y + 2 + r() * 1.5, w - 4 - r() * 2, h - 4 - r() * 2, 6); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.repeat.set(repeat, repeat);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
}

export function buildCity(ctx) {
  const { scene, part, smoothParts, flatParts, colliders, M, tex, worldUV, jitter } = ctx;
  const r = T.rng(777);
  const built = [];   // bebaute/gepflasterte Rechtecke (für Gras & Bäume)
  const markBuilt = (x0, z0, x1, z1) => built.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);

  // ------------------------------------------------------------ Straßen
  const roadParts = [], paveParts = [], lineParts = [];
  const seg = 20;
  const along = (rd, a0, a1, w0, w1, y0, y1, list, uvOffset = true) => {
    // Rechteck entlang einer Straße in 20-m-Stücken (große Dreiecke vermeiden)
    for (let a = a0; a < a1 - 0.001; a += seg) {
      const b = Math.min(a1, a + seg), len = b - a, mid = (a + b) / 2;
      const wc = (w0 + w1) / 2, ww = w1 - w0;
      const g = rd.axis === 'x' ? new THREE.BoxGeometry(len, y1 - y0, ww) : new THREE.BoxGeometry(ww, y1 - y0, len);
      const c = rd.axis === 'x' ? new V3(mid, (y0 + y1) / 2, wc) : new V3(wc, (y0 + y1) / 2, mid);
      list.push(worldUV(g, c).translate(c.x, c.y, c.z));
    }
  };
  // Intervalle abziehen
  const subtract = (a0, a1, cuts) => {
    let parts = [[a0, a1]];
    for (const [c0, c1] of cuts) {
      parts = parts.flatMap(([p0, p1]) => (c1 <= p0 || c0 >= p1 ? [[p0, p1]] : [[p0, Math.max(p0, c0)], [Math.min(p1, c1), p1]].filter(([u, v]) => v - u > 0.01)));
    }
    return parts;
  };
  for (const rd of ROADS) {
    const crossing = ROADS.filter((o) => o.axis !== rd.axis && o.c > rd.from - 10 && o.c < rd.to + 10 && rd.c > o.from - 10 && rd.c < o.to + 10);
    // x-Straßen haben Vorrang: durchgehende Fahrbahn; z-Straßen werden an Kreuzungen unterbrochen
    const carriageCuts = rd.axis === 'z' ? crossing.map((o) => [o.c - RW, o.c + RW]) : [];
    const sideCuts = rd.axis === 'z' ? crossing.map((o) => [o.c - RW - SW, o.c + RW + SW]) : crossing.map((o) => [o.c - RW, o.c + RW]);
    for (const [a, b] of subtract(rd.from, rd.to, carriageCuts)) along(rd, a, b, rd.c - RW, rd.c + RW, 0, 0.02, roadParts);
    for (const [a, b] of subtract(rd.from, rd.to, sideCuts)) {
      along(rd, a, b, rd.c - RW - SW, rd.c - RW, 0, 0.12, paveParts);
      along(rd, a, b, rd.c + RW, rd.c + RW + SW, 0, 0.12, paveParts);
      for (const s of [-1, 1]) {
        const w0 = rd.c + s * RW, w1 = rd.c + s * (RW + SW);
        colliders.push(rd.axis === 'x'
          ? { minX: a, maxX: b, minY: 0, maxY: 0.12, minZ: Math.min(w0, w1), maxZ: Math.max(w0, w1) }
          : { minX: Math.min(w0, w1), maxX: Math.max(w0, w1), minY: 0, maxY: 0.12, minZ: a, maxZ: b });
      }
    }
    if (rd.axis === 'x') markBuilt(rd.from, rd.c - RW - SW, rd.to, rd.c + RW + SW);
    else markBuilt(rd.c - RW - SW, rd.from, rd.c + RW + SW, rd.to);
    // keine Fahrbahnmarkierungen: nur ein Rinnstein aus hellem Granit an beiden Bordsteinen
    const gutterCuts = crossing.map((o) => [o.c - RW - SW, o.c + RW + SW]);
    for (const [a, b] of subtract(rd.from, rd.to, gutterCuts)) {
      for (const sd of [-1, 1]) {
        const off = rd.c + sd * (RW - 0.2);
        for (let p = a; p < b - 0.01; p += seg) {
          const len = Math.min(seg, b - p);
          const g = rd.axis === 'x' ? new THREE.BoxGeometry(len, 0.01, 0.4) : new THREE.BoxGeometry(0.4, 0.01, len);
          lineParts.push(g.translate(rd.axis === 'x' ? p + len / 2 : off, 0.025, rd.axis === 'x' ? off : p + len / 2));
        }
      }
    }
  }
  // Fahrbahn: dunkles, kleines Kopfsteinpflaster statt Asphalt (Altstadtgassen)
  const roadCobble = cobbleMaterial({ seed: 57, base: '#4a4744', rows: 24, n: 18, light: 104, repeat: 0.4 });
  const roads = new THREE.Mesh(mergeGeometries(roadParts), roadCobble);
  const paves = new THREE.Mesh(mergeGeometries(paveParts), M.paving);
  const lines = new THREE.Mesh(mergeGeometries(lineParts.map((g) => colorize(g, 0xa29d94))), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  roads.receiveShadow = paves.receiveShadow = lines.receiveShadow = true;
  scene.add(roads, paves, lines);

  // ------------------------------------------------------------ Laternen (nostalgisch, dunkelgrün), Straßenbäume, Schilder
  const LG = 0x24332c;
  const lpBase = new THREE.CylinderGeometry(0.11, 0.16, 0.7, 10), lpPost = new THREE.CylinderGeometry(0.045, 0.06, 3.2, 8);
  const lpRing = new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), lpGlass = new THREE.CylinderGeometry(0.2, 0.14, 0.5, 6);
  const lpCap = new THREE.ConeGeometry(0.27, 0.22, 6), lpTip = new THREE.SphereGeometry(0.05, 8, 6);
  const lamp = (x, z) => {
    smoothParts.push(part(lpBase, LG, new V3(x, 0.35, z)), part(lpPost, LG, new V3(x, 2.3, z)), part(lpRing, 0xc9a24a, new V3(x, 3.0, z)));
    smoothParts.push(part(lpRing, LG, new V3(x, 3.92, z)), part(lpGlass, 0xfff1c8, new V3(x, 4.2, z)), part(lpCap, LG, new V3(x, 4.56, z)), part(lpTip, 0xc9a24a, new V3(x, 4.7, z)));
    colliders.push({ minX: x - 0.12, maxX: x + 0.12, minY: 0, maxY: 4.6, minZ: z - 0.12, maxZ: z + 0.12 });
  };
  const leaf = [0x4f8a37, 0x5d9a3c, 0x3f7a30, 0x6aa443];
  const streetTree = (x, z, s = 1) => {
    smoothParts.push(part(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 3 * s, 7), 0x6b4a30, new V3(x, 1.5 * s, z)));
    const col = leaf[Math.floor(r() * leaf.length)];
    for (let i = 0; i < 4; i++) {
      const g = jitter(new THREE.IcosahedronGeometry((1.1 + r() * 0.6) * s, 1), 0.3 * s, i * 13 + x + z);
      const a = r() * 6.28, d = i ? 0.8 * s : 0;
      flatParts.push(part(g, col, new V3(x + Math.cos(a) * d, (3.6 + r() * 1.0) * s, z + Math.sin(a) * d), r() * 6, new V3(1, 1, 1), 1, r));
    }
    colliders.push({ minX: x - 0.2, maxX: x + 0.2, minY: 0, maxY: 4, minZ: z - 0.2, maxZ: z + 0.2 });
    smoothParts.push(part(new THREE.BoxGeometry(1.2, 0.03, 1.2), 0x6b5440, new V3(x, 0.125, z)));
  };
  for (const rd of ROADS) {
    const crossing = ROADS.filter((o) => o.axis !== rd.axis && o.c > rd.from - 10 && o.c < rd.to + 10 && rd.c > o.from - 10 && rd.c < o.to + 10);
    const near = (p) => crossing.some((o) => Math.abs(o.c - p) < RW + SW + 4);
    const a0 = Math.max(rd.from, -160), a1 = Math.min(rd.to, 260);
    let k = 0;
    for (let p = a0 + 8; p < a1 - 4; p += 15, k++) {
      if (near(p)) continue;
      for (const s of [-1, 1]) {
        const w = rd.c + s * (RW + 0.6);
        const [x, z] = rd.axis === 'x' ? [p, w] : [w, p];
        if ((k + (s > 0 ? 0 : 1)) % 2 === 0) lamp(x, z);
        else if (rd.name === 'Lindenallee' || rd.name === 'Gartenstraße' || rd.lane) streetTree(rd.axis === 'x' ? x : rd.c + s * (RW + SW - 0.7), rd.axis === 'x' ? rd.c + s * (RW + SW - 0.7) : z, 0.9 + r() * 0.2);
      }
    }
  }
  // Straßennamen-Schilder an den Kreuzungen
  const signTex = new Map();
  const nameSign = (name) => {
    if (!signTex.has(name)) signTex.set(name, new THREE.MeshStandardMaterial({ map: T.sign([name], { w: 512, h: 128, bg: '#ffffff', fg: '#111111', border: '#111111' }) }));
    return signTex.get(name);
  };
  for (const a of ROADS.filter((x) => x.axis === 'x')) for (const b of ROADS.filter((x) => x.axis === 'z')) {
    if (b.c < a.from || b.c > a.to || a.c < b.from || a.c > b.to) continue;
    const x = a.lane ? b.c - RW - 1.2 : b.c + RW + 1.2, z = a.c - RW - 1.2;
    smoothParts.push(part(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 8), 0x8a8f94, new V3(x, 1.4, z)));
    colliders.push({ minX: x - 0.08, maxX: x + 0.08, minY: 0, maxY: 2.8, minZ: z - 0.08, maxZ: z + 0.08 });
    const s1 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.25), nameSign(a.name)); s1.position.set(x, 2.65, z); s1.material.side = THREE.DoubleSide;
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.25), nameSign(b.name)); s2.position.set(x, 2.35, z); s2.rotation.y = Math.PI / 2; s2.material.side = THREE.DoubleSide;
    scene.add(s1, s2);
  }

  // ------------------------------------------------------------ Innenstadt: Ladenzeilen mit Schaufenstern, Markisen, Schildern
  // Alle Schilder, Schaufenster-Auslagen, Markisenstreifen und Plakate liegen in EINER Canvas-Textur (Atlas).
  const atlas = buildAtlas();
  const atlasMat = new THREE.MeshStandardMaterial({ map: atlas.tex, roughness: 0.6, side: THREE.DoubleSide });
  const cobble = cobbleMaterial();
  let wallParts = [], roofParts = [], glassParts = [], trimParts = [], atlasParts = [];
  const cobbleParts = [];
  const plasterTint = tex.plaster.clone(); plasterTint.needsUpdate = true;
  const CM = {
    wall: new THREE.MeshStandardMaterial({ map: plasterTint, vertexColors: true, roughness: 0.95 }),
    roof: new THREE.MeshStandardMaterial({ map: tex.roof, vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.5 }),
    trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
  };
  // gesammelte Teile einer Straßenseite zu wenigen Meshes zusammenfassen (so greift der Sichtbarkeitstest)
  const flush = () => {
    for (const [list, mat] of [[wallParts, CM.wall], [roofParts, CM.roof], [glassParts, CM.glass], [trimParts, CM.trim], [atlasParts, atlasMat]]) {
      if (!list.length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(list), mat);
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
    }
    wallParts = []; roofParts = []; glassParts = []; trimParts = []; atlasParts = [];
  };
  const FACADE = [0xe9dfcf, 0xdccbb4, 0xcfd6c9, 0xe3cfc6, 0xccd2d8, 0xefe6d0, 0xd9c2b6, 0xc3cbbd, 0xe6d8b6, 0xd6c6d0, 0xe0d2c2, 0xcdbfae];
  const STUCK = [0xf3eee4, 0xf6f1e6, 0xece4d4];
  const ROOFC = [0x6b4a3e, 0x5b5552, 0x7a5242, 0x4d5257, 0x6e5a4a];
  const SET = 2.0;                // gepflasterter Streifen zwischen Gehweg und Hausfront
  const D = 10;                   // Haustiefe
  // Atlas-Rechteck auf eine PlaneGeometry legen
  const atlasPlane = (w, h, [u0, v0, u1, v1], m) => {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    atlasParts.push(xform(g, m));
  };
  const L = (m, x, y, z, rx = 0) => new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z));
  // Box in lokalen Hauskoordinaten (x entlang der Front, y hoch, z zur Straße)
  // nach vorn zeigende Fläche (Mitte x, y, Abstand z, Breite, Höhe)
  const Q = (m, list, hex, x, y, z, w, h) => list.push(colorize(xform(new THREE.PlaneGeometry(w, h).translate(x, y, z), m), hex));
  const B = (m, list, hex, x0, y0, z0, x1, y1, z1) => list.push(colorize(xform(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m), hex));
  const crossingOf = (rd) => ROADS.filter((o) => o.axis !== rd.axis && o.c > rd.from - 10 && o.c < rd.to + 10 && rd.c > o.from - 10 && rd.c < o.to + 10);
  // Straßenseiten mit Ausschlüssen (unser Grundstück, Baumarkt) und Bereich der Innenstadt;
  // gap: Lücke nur in der Häuserzeile (Pflaster läuft durch) – dort steht der Pflanzenladen
  const SIDES = [
    { road: 'Am Stadtpark', s: -1, skip: [[-16, 16]], res: true },        // Wohnhäuser neben unserem Haus (gegenüber: Park)
    { road: 'Hauptstraße', s: -1, lim: [60, 250], skip: [] },
    { road: 'Hauptstraße', s: 1, lim: [60, 250], skip: [[94, 191]] },    // Möbelhaus mit Parkplätzen
    { road: 'Lindenallee', s: -1, skip: [[PARK.z0 - 2, PARK.z1 + 1]] },    // am Park nur eine Seite mit Läden
    { road: 'Lindenallee', s: 1, skip: [] },
    { road: 'Rosenweg', s: -1, skip: [] }, { road: 'Rosenweg', s: 1, skip: [] },
    { road: 'Gartenstraße', s: -1, skip: [] },
    { road: 'Marktstraße', s: -1, skip: [[24, 68]] },
  ];
  let shopNo = 0, cafeSpot = null;
  for (const side of SIDES) {
    const rd = ROADS.find((x) => x.name === side.road), { s } = side;
    const a0 = Math.max(rd.from, side.lim?.[0] ?? -Infinity), a1 = Math.min(rd.to, side.lim?.[1] ?? Infinity);
    const cross = crossingOf(rd);
    // Pflasterstreifen reicht bis an die Gehwege der Querstraßen, Häuserzeilen lassen an den Ecken Platz
    const stripCuts = [...cross.map((o) => [o.c - RW - SW, o.c + RW + SW]), ...side.skip];
    const rowM = rd.axis === 'x' ? RW + SW + SET + 1 : RW + SW + SET + D + 1;
    const rowCuts = [...cross.map((o) => [o.c - rowM, o.c + rowM]), ...side.skip, ...(side.gap || [])];
    const wf = rd.c + s * (RW + SW + SET);     // Lage der Hausfronten
    const theta = rd.axis === 'x' ? (s < 0 ? 0 : Math.PI) : (s < 0 ? Math.PI / 2 : -Math.PI / 2);
    for (const [p, q] of subtract(a0, a1, stripCuts)) {
      if (side.res) {   // Wohnhäuser: Vorgärten (entstehen pro Haus in shopHouse) statt Pflaster
        const w0 = rd.c + s * (RW + SW);
        if (rd.axis === 'x') markBuilt(p, Math.min(w0, wf), q, Math.max(w0, wf)); else markBuilt(Math.min(w0, wf), p, Math.max(w0, wf), q);
        continue;
      }
      along(rd, p, q, Math.min(wf, rd.c + s * (RW + SW)), Math.max(wf, rd.c + s * (RW + SW)), 0, 0.12, cobbleParts);
      const w0 = rd.c + s * (RW + SW), w1 = wf;
      colliders.push(rd.axis === 'x'
        ? { minX: p, maxX: q, minY: 0, maxY: 0.12, minZ: Math.min(w0, w1), maxZ: Math.max(w0, w1) }
        : { minX: Math.min(w0, w1), maxX: Math.max(w0, w1), minY: 0, maxY: 0.12, minZ: p, maxZ: q });
      if (rd.axis === 'x') markBuilt(p, Math.min(w0, w1), q, Math.max(w0, w1)); else markBuilt(Math.min(w0, w1), p, Math.max(w0, w1), q);
    }
    for (const [p, q] of subtract(a0, a1, rowCuts)) {
      if (q - p < 6) continue;
      // Breiten der einzelnen Häuser
      const widths = [];
      let rest = q - p;
      while (rest > 0) { let w = 6.5 + r() * 2.8; if (rest - w < 5.5) w = rest; widths.push(w); rest -= w; }
      let at = p, hMax = 0;
      for (const w of widths) {
        const dir = rd.axis === 'x' ? Math.cos(theta) : -Math.sin(theta);   // lokale x-Achse entlang der Straße (+1/-1)
        const al = dir > 0 ? at : at + w;
        const o = rd.axis === 'x' ? new V3(al, 0, wf) : new V3(wf, 0, al);
        const m = new THREE.Matrix4().makeRotationY(theta).setPosition(o);
        const shop = side.res ? null : SHOPS[shopNo++ % SHOPS.length];
        const h = shopHouse(m, w, shop);
        hMax = Math.max(hMax, h);
        if (shop?.id === 'cafe' && !cafeSpot) cafeSpot = { m, w };
        at += w;
      }
      // eine Kollisionsbox pro Häuserzeile
      const back = wf + s * D;
      colliders.push(rd.axis === 'x'
        ? { minX: p, maxX: q, minY: 0, maxY: hMax + 3, minZ: Math.min(wf, back), maxZ: Math.max(wf, back) }
        : { minX: Math.min(wf, back), maxX: Math.max(wf, back), minY: 0, maxY: hMax + 3, minZ: p, maxZ: q });
      if (rd.axis === 'x') markBuilt(p - 1, Math.min(wf, back) - 1, q + 1, Math.max(wf, back) + 1);
      else markBuilt(Math.min(wf, back) - 1, p - 1, Math.max(wf, back) + 1, q + 1);
      flush();
    }
  }
  // Ecken der Pflasterstreifen an den Kreuzungen schließen
  for (const a of ROADS.filter((x) => x.axis === 'x')) for (const b of ROADS.filter((x) => x.axis === 'z')) {
    if (b.c < a.from - 10 || b.c > a.to + 10 || a.c < b.from - 10 || a.c > b.to + 10) continue;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x0 = b.c + sx * (RW + SW), x1 = b.c + sx * (RW + SW + SET), z0 = a.c + sz * (RW + SW), z1 = a.c + sz * (RW + SW + SET);
      if (a.lane && (sx > 0 || sz > 0)) continue;                         // Gasse: nur die Ecke auf der Häuserseite
      if (!a.lane && Math.abs(b.c - a.from) < 1 && sx < 0) continue;       // Hauptstraße beginnt an der Kreuzung
      cobbleParts.push(worldUV(new THREE.BoxGeometry(SET, 0.12, SET), new V3((x0 + x1) / 2, 0.06, (z0 + z1) / 2)).translate((x0 + x1) / 2, 0.06, (z0 + z1) / 2));
    }
  }

  // Ein Stadthaus mit Laden im Erdgeschoss. m: lokales System (Ursprung unten links an der Front, z zur Straße)
  // Fenster mit Stuckrahmen, Sprossen, Sohlbank, optional Verdachung und Blumenkasten
  function windowAt(m, stuck, cx, y0, wh, crown) {
    const ww = 0.95;
    B(m, trimParts, stuck, cx - ww / 2 - 0.1, y0 - 0.1, 0, cx + ww / 2 + 0.1, y0 + wh + 0.1, 0.05);
    const lit = r() < 0.22;
    Q(m, glassParts, lit ? 0xb9a585 : 0x2c3a44, cx, y0 + wh / 2, 0.055, ww, wh);
    Q(m, trimParts, stuck, cx, y0 + wh / 2, 0.065, 0.05, wh);
    Q(m, trimParts, stuck, cx, y0 + wh * 0.68 + 0.025, 0.066, ww, 0.05);
    B(m, trimParts, stuck, cx - ww / 2 - 0.16, y0 - 0.16, 0, cx + ww / 2 + 0.16, y0 - 0.08, 0.14);          // Sohlbank
    if (crown) B(m, trimParts, stuck, cx - ww / 2 - 0.2, y0 + wh + 0.1, 0, cx + ww / 2 + 0.2, y0 + wh + 0.22, 0.16);   // Verdachung
    if (r() < 0.2) {
      B(m, trimParts, 0x5b3d2a, cx - ww / 2, y0 - 0.08, 0.06, cx + ww / 2, y0 + 0.1, 0.3);
      for (let k = 0; k < 5; k++) B(m, trimParts, [0xc8455a, 0xe9a0b4, 0xf2f0e8, 0xd9774a][k % 4], cx - ww / 2 + 0.08 + k * 0.19, y0 + 0.1, 0.12, cx - ww / 2 + 0.2 + k * 0.19, y0 + 0.22, 0.26);
    }
  }

  // Hecke (leicht verbeult) als Weltobjekt; rot: Drehung um y, Kollision als achsparalleles Rechteck
  function hedge(cx, cz, len, rot, h = 0.85, d = 0.55, col = 0x3f6a32) {
    const segs = Math.max(1, Math.round(len / 0.7));
    const g = jitter(new THREE.BoxGeometry(len, h, d, segs, 2, 1), 0.12, Math.round(cx * 7 + cz * 13));
    flatParts.push(part(g, col, new V3(cx, h / 2, cz), rot, new V3(1, 1, 1), 0.5, r));
    const along = Math.abs(Math.sin(rot)) < 0.5;   // entlang x
    const hx = along ? len / 2 : d / 2, hz = along ? d / 2 : len / 2;
    colliders.push({ minX: cx - hx, maxX: cx + hx, minY: 0, maxY: h, minZ: cz - hz, maxZ: cz + hz });
  }
  // Hecke von a bis b entlang einer Achse mit Lücken (Durchgänge)
  function hedgeLine(axis, c, a, b, gaps = [], h, d) {
    const segs = gaps.reduce((parts, [g0, g1]) => parts.flatMap(([p0, p1]) => (g1 <= p0 || g0 >= p1 ? [[p0, p1]] : [[p0, g0], [g1, p1]].filter(([u, v]) => v - u > 0.3))), [[a, b]]);
    for (const [p0, p1] of segs) {
      for (let p = p0; p < p1 - 0.05; p += 6) {
        const q = Math.min(p1, p + 6), mid = (p + q) / 2;
        if (axis === 'x') hedge(mid, c, q - p, 0, h, d); else hedge(c, mid, q - p, Math.PI / 2, h, d);
      }
    }
  }

  // Vorgarten vor einem Wohnhaus (lokale Koordinaten, Front bei z 0, Gehweg ab z = SET)
  function frontGarden(m, w, doorX) {
    const rot = Math.atan2(m.elements[8], m.elements[0]);
    const W = (x, z) => new V3(x, 0, z).applyMatrix4(m);
    // Weg von der Haustür zum Gehweg, Gartentürchen
    B(m, trimParts, 0xcfc4ae, doorX - 0.05, 0.0, 0.45, doorX + 1.05, 0.04, SET);
    const hz = SET - 0.3;
    for (const [x0, x1] of [[0.05, doorX - 0.1], [doorX + 1.1, w - 0.05]]) {
      if (x1 - x0 < 0.4) continue;
      const c = W((x0 + x1) / 2, hz);
      const segs = Math.max(1, Math.round((x1 - x0) / 0.7));
      flatParts.push(part(jitter(new THREE.BoxGeometry(x1 - x0, 0.75, 0.45, segs, 2, 1), 0.1, Math.round(c.x * 7 + c.z * 3)), 0x45703a, new V3(c.x, 0.375, c.z), rot, new V3(1, 1, 1), 0.5, r));
      const a = W(x0, hz - 0.22), b = W(x1, hz + 0.22);
      colliders.push({ minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minY: 0, maxY: 0.75, minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z) });
    }
    // Gartentürchen (offen, an der Hecke) – zwei Pfosten
    for (const px of [doorX - 0.08, doorX + 1.08]) B(m, trimParts, 0x2b2b2b, px - 0.04, 0, hz - 0.04, px + 0.04, 0.95, hz + 0.04);
    // Büsche und Blumen zwischen Haus und Hecke
    for (let x = 0.5; x < w - 0.4; x += 0.9 + r() * 0.8) {
      if (x > doorX - 0.4 && x < doorX + 1.4) continue;
      const c = W(x, 0.75 + r() * 0.5);
      if (r() < 0.45) flatParts.push(part(jitter(new THREE.IcosahedronGeometry(0.35 + r() * 0.2, 1), 0.12, x * 17 + c.z), leaf[Math.floor(r() * leaf.length)], new V3(c.x, 0.35, c.z), r() * 6, new V3(1, 0.8, 1), 1, r));
      else for (let k = 0; k < 5; k++) smoothParts.push(part(new THREE.IcosahedronGeometry(0.07, 0), [0xc8455a, 0xe9a0b4, 0xf2f0e8, 0xd9774a, 0xb46ae0][Math.floor(r() * 5)], new V3(c.x + (r() - 0.5) * 0.5, 0.25 + r() * 0.25, c.z + (r() - 0.5) * 0.4)));
    }
  }

  function shopHouse(m, w, shop) {
    const res = !shop;   // Wohnhaus: niedriger, Haustür statt Schaufenster
    const floors = res ? 2 + (r() < 0.55 ? 1 : 0) : 3 + (r() < 0.45 ? 1 : 0), GH = res ? 3.3 : 4.0, UH = 3.1, H = GH + (floors - 1) * UH + 0.5;
    const wall = FACADE[Math.floor(r() * FACADE.length)], stuck = STUCK[Math.floor(r() * STUCK.length)];
    B(m, wallParts, wall, 0, 0, -D, w, H, 0);
    // Gesimse: über dem Laden und unter dem Dach, Lisenen an den Hauskanten
    B(m, trimParts, stuck, -0.02, GH - 0.05, 0, w + 0.02, GH + 0.2, 0.14);
    B(m, trimParts, stuck, -0.02, H - 0.4, 0, w + 0.02, H - 0.25, 0.12);
    B(m, trimParts, stuck, -0.04, H - 0.25, 0, w + 0.04, H, 0.28);
    B(m, trimParts, stuck, 0, GH + 0.2, 0, 0.22, H - 0.4, 0.05); B(m, trimParts, stuck, w - 0.22, GH + 0.2, 0, w, H - 0.4, 0.05);
    if (res) {
      // Sockel, Haustür mit Oberlicht und kleinem Vordach, Fenster mit Stuck
      B(m, trimParts, 0x9a9288, 0, 0, 0, w, 0.55, 0.06);
      const doorX = r() < 0.5 ? w - 1.55 : 0.55;
      const dc = [0x3a2a22, 0x2c4a3e, 0x5a2a32, 0x2a3550, 0x6b4a2a][Math.floor(r() * 5)];
      B(m, trimParts, stuck, doorX - 0.14, 0, 0, doorX + 1.14, 2.95, 0.06);
      B(m, trimParts, dc, doorX, 0.15, 0.06, doorX + 1.0, 2.3, 0.09);
      for (const yy of [0.5, 1.35]) B(m, trimParts, dc, doorX + 0.12, yy, 0.09, doorX + 0.88, yy + 0.65, 0.11);   // Kassetten
      B(m, glassParts, 0x3a4246, doorX + 0.06, 2.4, 0.06, doorX + 0.94, 2.8, 0.075);
      B(m, trimParts, 0xc9a24a, doorX + 0.8, 1.15, 0.09, doorX + 0.86, 1.3, 0.13);
      B(m, trimParts, 0x8a8580, doorX - 0.25, 0, 0, doorX + 1.25, 0.16, 0.45);                  // Stufe
      B(m, trimParts, 0x3a3a38, doorX - 0.3, 3.0, 0, doorX + 1.3, 3.07, 0.75);                  // Vordach
      for (const xx of [doorX - 0.25, doorX + 1.2]) B(m, trimParts, 0x3a3a38, xx, 2.75, 0, xx + 0.05, 3.0, 0.7);
      const f0 = doorX < 1 ? 1.9 : 0.3, f1 = doorX < 1 ? w - 0.3 : w - 1.9;
      const nw = Math.max(1, Math.round((f1 - f0) / 2.1));
      for (let i = 0; i < nw; i++) windowAt(m, stuck, f0 + (i + 0.5) * (f1 - f0) / nw, 0.95, 1.6, false);
      frontGarden(m, w, doorX);
    } else {
    // Ladenfront: Pfeiler, Sockel, Schaufenster, Tür, Schild
    const sf = shop.front;
    B(m, trimParts, sf, 0, 0, 0, 0.35, GH - 0.05, 0.1); B(m, trimParts, sf, w - 0.35, 0, 0, w, GH - 0.05, 0.1);
    B(m, trimParts, sf, 0.35, 3.05, 0, w - 0.35, GH - 0.05, 0.08);                         // Schildband
    const doorX = r() < 0.5 ? w - 1.45 : 0.45, wx0 = doorX < 1 ? 1.65 : 0.55, wx1 = doorX < 1 ? w - 0.55 : w - 1.65;
    B(m, trimParts, sf, wx0 - 0.1, 0, 0, wx1 + 0.1, 0.55, 0.06);                            // Sockel unter dem Fenster
    B(m, trimParts, sf, wx0 - 0.1, 2.85, 0, wx1 + 0.1, 2.95, 0.06);
    for (const xx of [wx0 - 0.1, wx1]) B(m, trimParts, sf, xx, 0.55, 0, xx + 0.1, 2.85, 0.06);
    // Schaufenster in Scheiben zu je ~1,6 m, jede mit der Auslage des Ladens
    const panes = Math.max(1, Math.round((wx1 - wx0) / 1.6)), pw = (wx1 - wx0) / panes;
    for (let j = 0; j < panes; j++) {
      const xc = wx0 + (j + 0.5) * pw;
      atlasPlane(pw, 2.3, atlas.display[shop.disp], L(m, xc, 1.7, 0.02));
      if (j) B(m, trimParts, sf, wx0 + j * pw - 0.04, 0.55, 0, wx0 + j * pw + 0.04, 2.85, 0.07);
    }
    // Tür mit Glas und Oberlicht
    B(m, trimParts, sf, doorX - 0.08, 0, 0, doorX + 1.08, 2.75, 0.04);
    B(m, glassParts, 0x2a3236, doorX + 0.06, 0.95, 0.04, doorX + 0.94, 2.15, 0.05);
    B(m, glassParts, 0x3a4246, doorX + 0.06, 2.3, 0.04, doorX + 0.94, 2.65, 0.05);
    B(m, trimParts, 0x2a2622, doorX - 0.1, 0, 0, doorX + 1.1, 0.12, 0.2);                   // Stufe
    B(m, trimParts, 0xc9a24a, doorX + 0.82, 1.2, 0.05, doorX + 0.86, 1.5, 0.08);           // Griff
    atlasPlane(w - 1.0, 0.72, atlas.sign[shop.id], L(m, w / 2, 3.52, 0.085));
    // Markise (gestreift), schräg über dem Schaufenster
    if (shop.awn !== false && r() < 0.8) {
      const aw = wx1 - wx0 + 0.3, proj = 1.3, drop = 0.55, len = Math.hypot(proj, drop), y = 3.0;
      const tile = atlas.stripes[shop.awn ?? 0];
      atlasPlane(aw, len, tile, L(m, (wx0 + wx1) / 2, y - drop / 2, proj / 2, -Math.atan2(proj, drop)));
      atlasPlane(aw, 0.24, [tile[0], tile[1], tile[2], tile[1] + (tile[3] - tile[1]) * 0.25], L(m, (wx0 + wx1) / 2, y - drop - 0.12, proj));
      B(m, trimParts, 0x3a3a38, wx0 - 0.15, y - 0.06, 0, wx1 + 0.15, y, 0.06);
    }
    // Nasenschild (manchmal)
    if (r() < 0.35) {
      const xs = doorX < 1 ? 0.25 : w - 0.25;
      B(m, trimParts, 0x2b2b2b, xs - 0.03, 4.55, 0, xs + 0.03, 4.6, 0.95);
      B(m, trimParts, 0x2b2b2b, xs - 0.015, 4.0, 0.12, xs + 0.015, 4.58, 0.16);
      const pm = new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(xs, 4.2, 0.55));
      atlasPlane(0.8, 0.5, atlas.emblem[shop.id], new THREE.Matrix4().multiplyMatrices(pm, new THREE.Matrix4().makeTranslation(0, 0, 0.012)));
      atlasPlane(0.8, 0.5, atlas.emblem[shop.id], new THREE.Matrix4().multiplyMatrices(pm, new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -0.012)));
    }
    }
    // Obergeschosse: hohe Fenster mit Stuckverdachung, manchmal Blumenkasten
    const n = Math.max(2, Math.round((w - 0.6) / 2.1));
    for (let f = 1; f < floors; f++) {
      const y0 = GH + (f - 1) * UH + 0.75, wh = f === 1 ? 1.75 : 1.55;
      for (let i = 0; i < n; i++) windowAt(m, stuck, 0.3 + (i + 0.5) * (w - 0.6) / n, y0, wh, f === 1);
    }
    // Dach: Satteldach parallel zur Straße, mit Gaube
    const rise = 2.4 + r() * 1.2, roofC = ROOFC[Math.floor(r() * ROOFC.length)];
    const rg = new THREE.BufferGeometry();
    const pts = [[-0.05, H, 0.3], [w + 0.05, H, 0.3], [w + 0.05, H + rise, -D / 2], [-0.05, H + rise, -D / 2], [-0.05, H, -D - 0.3], [w + 0.05, H, -D - 0.3]];
    rg.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 5, 4, 3, 5, 3, 2].flatMap((i) => pts[i]), 3));
    rg.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0), 2));
    rg.computeVertexNormals();
    const rgw = xform(rg, m); worldUV(rgw);
    roofParts.push(colorize(rgw, roofC));
    const gab = new THREE.BufferGeometry();
    gab.setAttribute('position', new THREE.Float32BufferAttribute([0, H, 0, 0, H + rise, -D / 2, 0, H, -D, w, H, -D, w, H + rise, -D / 2, w, H, 0], 3));
    gab.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
    gab.computeVertexNormals();
    wallParts.push(colorize(xform(gab, m), wall));
    if (w > 7 && r() < 0.7) {
      const gx = w / 2, gy = H + 0.35;
      B(m, wallParts, stuck, gx - 0.7, gy - 0.35, -1.6, gx + 0.7, gy + 1.15, 0.05);
      B(m, glassParts, 0x2c3a44, gx - 0.45, gy, 0.05, gx + 0.45, gy + 0.85, 0.07);
      B(m, roofParts, roofC, gx - 0.85, gy + 1.15, -1.7, gx + 0.85, gy + 1.3, 0.25);
    }
    return H + rise;
  }

  // Café-Tische vor dem ersten Café
  if (cafeSpot) {
    const { m, w } = cafeSpot;
    for (const fx of [0.25, 0.75]) {
      const x = w * fx, z = 1.1;
      B(m, trimParts, 0x2b2b2b, x - 0.03, 0.12, z - 0.03, x + 0.03, 0.82, z + 0.03);
      trimParts.push(colorize(xform(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 16).translate(x, 0.82, z), m), 0xf2ede4));
      for (const sx of [-1, 1]) {
        const cx = x + sx * 0.55;
        B(m, trimParts, 0x2b2b2b, cx - 0.2, 0.12, z - 0.2, cx + 0.2, 0.15, z + 0.2);
        trimParts.push(colorize(xform(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12).translate(cx, 0.55, z), m), 0x8a2f3a));
        B(m, trimParts, 0x2b2b2b, cx - 0.02, 0.12, z - 0.02, cx + 0.02, 0.55, z + 0.02);
        B(m, trimParts, 0x8a2f3a, cx + sx * 0.17, 0.55, z - 0.18, cx + sx * 0.2, 1.0, z + 0.18);
      }
      const c = new V3(x, 0, z).applyMatrix4(m);
      colliders.push({ minX: c.x - 0.8, maxX: c.x + 0.8, minY: 0, maxY: 0.85, minZ: c.z - 0.8, maxZ: c.z + 0.8 });
    }
  }

  // Litfaßsäulen, Bänke und Blumenkübel an den Ecken
  const kiosk = (x, z) => {
    smoothParts.push(part(new THREE.CylinderGeometry(0.66, 0.7, 0.3, 20), 0x2e3b33, new V3(x, 0.15, z)));
    const col = new THREE.CylinderGeometry(0.6, 0.6, 2.5, 24, 1, true), uv = col.attributes.uv, t = atlas.poster;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, t[0] + uv.getX(i) * (t[2] - t[0]), t[1] + uv.getY(i) * (t[3] - t[1]));
    atlasParts.push(col.translate(x, 1.55, z).toNonIndexed());
    smoothParts.push(part(new THREE.CylinderGeometry(0.72, 0.62, 0.18, 20), 0x2e3b33, new V3(x, 2.89, z)));
    smoothParts.push(part(new THREE.SphereGeometry(0.6, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x2e3b33, new V3(x, 2.98, z)));
    smoothParts.push(part(new THREE.SphereGeometry(0.08, 10, 6), 0xc9a24a, new V3(x, 3.62, z)));
    colliders.push({ minX: x - 0.7, maxX: x + 0.7, minY: 0, maxY: 3.6, minZ: z - 0.7, maxZ: z + 0.7 });
  };
  const bench = (x, z, rot) => {
    const mm = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0.12, z);
    for (const sx of [-0.75, 0.75]) B(mm, trimParts, 0x2b2b2b, sx - 0.04, 0, -0.22, sx + 0.04, 0.45, 0.22);
    for (let k = 0; k < 3; k++) B(mm, trimParts, 0x7a5235, -0.85, 0.42, -0.2 + k * 0.14, 0.85, 0.46, -0.1 + k * 0.14);
    for (let k = 0; k < 2; k++) B(mm, trimParts, 0x7a5235, -0.85, 0.6 + k * 0.15, -0.24, 0.85, 0.7 + k * 0.15, -0.2);
    const c = new V3(0, 0, 0).applyMatrix4(mm);
    colliders.push({ minX: c.x - 0.9, maxX: c.x + 0.9, minY: 0, maxY: 0.6, minZ: c.z - 0.9, maxZ: c.z + 0.9 });
  };
  const tub = (x, z) => {
    smoothParts.push(part(new THREE.CylinderGeometry(0.38, 0.32, 0.55, 12), 0x8a8580, new V3(x, 0.4, z)));
    flatParts.push(part(jitter(new THREE.IcosahedronGeometry(0.42, 1), 0.12, x + z), 0x4f7a3a, new V3(x, 0.85, z), 0, new V3(1, 0.7, 1)));
    for (let k = 0; k < 6; k++) smoothParts.push(part(new THREE.IcosahedronGeometry(0.06, 0), [0xc8455a, 0xf2f0e8, 0xe9a0b4][k % 3], new V3(x + Math.cos(k) * 0.3, 1.02 + (k % 2) * 0.06, z + Math.sin(k) * 0.3)));
    colliders.push({ minX: x - 0.4, maxX: x + 0.4, minY: 0, maxY: 0.7, minZ: z - 0.4, maxZ: z + 0.4 });
  };
  for (const a of ROADS.filter((x) => x.axis === 'x')) for (const b of ROADS.filter((x) => x.axis === 'z')) {
    if (b.c < a.from - 10 || b.c > a.to + 10 || a.c < b.from - 10 || a.c > b.to + 10) continue;
    const k = RW + SW + 1.6;
    if (!a.lane && Math.abs(b.c - a.from) < 1) continue;                 // Kreuzung schon von der Gasse versorgt
    if (!a.lane && b.c > a.from + 5 && a.c < b.to - 5) kiosk(b.c - k - 1.5, a.c + k);
    tub(b.c + k, a.c - k); tub(b.c - k, a.c - k);
  }
  // Ende der Gasse im Westen: Poller, dahinter geht es zu Fuß ins Grüne
  {
    const x = ROADS[0].from + 0.4;
    for (let z = ROADS[0].c - RW + 0.6; z < ROADS[0].c + RW; z += 1.3) {
      smoothParts.push(part(new THREE.CylinderGeometry(0.09, 0.11, 0.9, 10), 0x24332c, new V3(x, 0.45, z)), part(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 10), 0xc9a24a, new V3(x, 0.8, z)));
      colliders.push({ minX: x - 0.12, maxX: x + 0.12, minY: 0, maxY: 0.9, minZ: z - 0.12, maxZ: z + 0.12 });
    }
  }

  // ------------------------------------------------------------ Stadtpark (gegenüber von Haus Nr. 24): Kieswege, Teich, Bäume, Bänke
  buildPark();
  function buildPark() {
    const P = PARK, pd = P.pond;
    const ring = (t, grow = 0) => new V3(pd.x + (pd.rx + grow) * Math.cos(t), 0, pd.z + (pd.rz + grow) * Math.sin(t));
    const RG = 3.5;                                  // Rundweg: so weit außerhalb des Teichufers
    const deg = (d) => (d * Math.PI) / 180;
    // Wege als Kurven durch Stützpunkte [x, z]
    const V = (x, z) => new V3(x, 0, z);
    const curves = [
      new THREE.CatmullRomCurve3(Array.from({ length: 16 }, (_, i) => ring((i / 16) * Math.PI * 2, RG)), true),          // Rundweg
      new THREE.CatmullRomCurve3([V(0, 24.9), V(1.2, 31), V(-2.5, 38), V(-5, 43.5), ring(deg(270), RG)]),                  // Tor gegenüber dem Haus
      new THREE.CatmullRomCurve3([V(-30, 24.9), V(-29.5, 33), V(-26, 42), ring(deg(210), RG)]),                             // Westeingang
      new THREE.CatmullRomCurve3([V(22, 24.9), V(23.5, 33), V(28.5, 41.5), V(37, 45.2), V(44.5, 51.5), V(47.5, 59.8)]),   // hinter dem Pflanzenladen
      new THREE.CatmullRomCurve3([ring(0, RG), V(20, 62.5), V(32, 60.5), V(44, 60.2), V(55, 62)]),                        // zur Lindenallee
      new THREE.CatmullRomCurve3([ring(deg(90), RG), V(-3, 79), V(9, 84), V(27, 84.5), V(42, 87), V(55, 86)]),            // Nordweg
      new THREE.CatmullRomCurve3([ring(deg(180), RG), V(-31, 64), V(-39, 70), V(-48, 74)]),                                 // ins Grüne
    ];
    const HW = 1.1;                                  // halbe Wegbreite
    const pos = [], idx = [], samples = [];
    curves.forEach((cv, ci) => {
      const len = cv.getLength(), n = Math.ceil(len / 0.8), y = 0.03 + ci * 0.002, base = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const t = i / n, p = cv.getPointAt(t), tg = cv.getTangentAt(t);
        const nx = -tg.z, nz = tg.x, l = Math.hypot(nx, nz) || 1;
        pos.push(p.x + (nx / l) * HW, y, p.z + (nz / l) * HW, p.x - (nx / l) * HW, y, p.z - (nz / l) * HW);
        if (i < n) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        if (i % 2 === 0) samples.push({ p, nx: nx / l, nz: nz / l, ci, t, len });
      }
    });
    {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i], pos[i + 2]);
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      // Normalen einheitlich nach oben (Reihenfolge der Seiten kann je nach Kurvenrichtung kippen)
      const nr = g.attributes.normal; for (let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 1, 0);
      const paths = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex.gravel, color: 0xf2e6cc, roughness: 1, side: THREE.DoubleSide }));
      paths.receiveShadow = true;
      scene.add(paths);
    }
    for (const s of samples) markBuilt(s.p.x - 1.4, s.p.z - 1.4, s.p.x + 1.4, s.p.z + 1.4);
    const nearPath = (x, z, d) => samples.some((s) => Math.hypot(s.p.x - x, s.p.z - z) < d);
    const inPond = (x, z, grow = 0) => ((x - pd.x) / (pd.rx + grow)) ** 2 + ((z - pd.z) / (pd.rz + grow)) ** 2 < 1;
    const blocked = [];                              // Laternen, Bänke, Beete: Abstand für Bäume
    const PS = { x0: PLANTSHOP.x0 + PLANT_DX - 2, x1: PLANTSHOP.x1 + PLANT_DX + 2, z0: 24, z1: PLANTSHOP.z1 + 3 };
    const inShop = (x, z) => x > PS.x0 && x < PS.x1 && z > PS.z0 && z < PS.z1;

    // Hecke an der Gasse (Eingänge bei x −30, 0, 22) und an der Lindenallee (Eingänge bei z 62, 86)
    hedgeLine('x', P.z0 + 0.45, P.x0, PS.x0 + 1.5, [[-31.6, -28.4], [-1.6, 1.6], [20.4, 23.6]], 1.05, 0.7);
    hedgeLine('z', P.x1 - 0.2, PS.z1 - 1, P.z1, [[60.2, 63.8], [84.2, 87.8]], 1.05, 0.7);
    for (const x of [-31.6, -28.4, -1.6, 1.6, 20.4, 23.6]) smoothParts.push(part(new THREE.BoxGeometry(0.32, 1.25, 0.32), 0x9a948a, new V3(x + (x === -31.6 || x === -1.6 || x === 20.4 ? -0.16 : 0.16), 0.62, P.z0 + 0.45)), part(new THREE.SphereGeometry(0.16, 10, 8), 0x9a948a, new V3(x + (x === -31.6 || x === -1.6 || x === 20.4 ? -0.16 : 0.16), 1.38, P.z0 + 0.45)));

    // Teich: Wasser, Steinrand, Seerosen, Schilf
    {
      const wg = new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2).scale(pd.rx, 1, pd.rz).translate(pd.x, 0.04, pd.z);
      const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x5d8f94, roughness: 0.12, metalness: 0.25 }));
      water.receiveShadow = true;
      scene.add(water);
      const bank = new THREE.RingGeometry(0.97, 1.09, 64).rotateX(-Math.PI / 2).scale(pd.rx, 1, pd.rz).translate(pd.x, 0.035, pd.z);
      scene.add(new THREE.Mesh(bank, new THREE.MeshStandardMaterial({ color: 0x5a4a38, roughness: 1 })));
      markBuilt(pd.x - pd.rx - 1.5, pd.z - pd.rz - 1.5, pd.x + pd.rx + 1.5, pd.z + pd.rz + 1.5);
      const STONE = [0x8d8c86, 0x9d978c, 0x7c7a74, 0xa8a196];
      for (let i = 0; i < 90; i++) {
        const t = (i / 90) * Math.PI * 2 + r() * 0.04, s = 0.22 + r() * 0.28, k = 1.01 + r() * 0.06;
        const x = pd.x + pd.rx * k * Math.cos(t), z = pd.z + pd.rz * k * Math.sin(t);
        flatParts.push(part(jitter(new THREE.DodecahedronGeometry(s, 0), 0.25 * s, i * 7 + 3), STONE[i % 4], new V3(x, s * 0.25, z), r() * 6, new V3(1.3, 0.6, 1), 1, r));
      }
      for (let i = 0; i < 18; i++) {
        const t = r() * Math.PI * 2, k = 0.25 + r() * 0.6, x = pd.x + pd.rx * k * Math.cos(t), z = pd.z + pd.rz * k * Math.sin(t), s = 0.3 + r() * 0.25;
        smoothParts.push(part(new THREE.CylinderGeometry(s, s, 0.02, 12, 1, false, 0.3, Math.PI * 2 - 0.6), 0x4f8a37, new V3(x, 0.06, z), r() * 6));
        if (r() < 0.45) {
          const fc = r() < 0.6 ? 0xf2a6c2 : 0xf6f2ea;
          for (let k2 = 0; k2 < 5; k2++) smoothParts.push(part(new THREE.ConeGeometry(0.06, 0.14, 4), fc, new V3(x + Math.cos(k2 * 1.26) * 0.06, 0.12, z + Math.sin(k2 * 1.26) * 0.06), k2));
          smoothParts.push(part(new THREE.SphereGeometry(0.035, 6, 4), 0xf2c53d, new V3(x, 0.15, z)));
        }
      }
      for (const t0 of [deg(20), deg(130), deg(155), deg(300), deg(330)]) {
        for (let i = 0; i < 16; i++) {
          const t = t0 + (r() - 0.5) * 0.25, k = 0.86 + r() * 0.12, h = 0.9 + r() * 0.8;
          const x = pd.x + pd.rx * k * Math.cos(t), z = pd.z + pd.rz * k * Math.sin(t);
          smoothParts.push(part(new THREE.ConeGeometry(0.025, h, 4), 0x7d8f45, new V3(x, h / 2, z), r() * 3));
          if (r() < 0.35) smoothParts.push(part(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 6), 0x5a3a24, new V3(x, h * 0.85, z)));
        }
      }
      // nicht ins Wasser laufen: Streifen innerhalb der Ellipse
      for (let i = 0; i < 12; i++) {
        const u0 = -1 + (i / 12) * 2, u1 = -1 + ((i + 1) / 12) * 2, um = (u0 + u1) / 2;
        const half = pd.rz * Math.sqrt(1 - um * um) * 0.98;
        colliders.push({ minX: pd.x + u0 * pd.rx * 0.97, maxX: pd.x + u1 * pd.rx * 0.97, minY: 0, maxY: 1, minZ: pd.z - half, maxZ: pd.z + half });
      }
    }

    // Laternen entlang der Wege (seitlich versetzt), Bänke am Rundweg mit Blick auf den Teich
    {
      const placed = [];
      curves.forEach((cv, ci) => {
        const len = cv.getLength(), n = Math.max(1, Math.floor(len / 20));
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n, p = cv.getPointAt(t), tg = cv.getTangentAt(t);
          const side = (i + ci) % 2 ? 1 : -1, x = p.x - tg.z * side * (HW + 0.5), z = p.z + tg.x * side * (HW + 0.5);
          if (placed.some(([a, b]) => Math.hypot(a - x, b - z) < 9) || inPond(x, z, 1) || inShop(x, z) || z < P.z0 + 1.5) continue;
          placed.push([x, z]); blocked.push([x, z, 2]);
          lamp(x, z);
        }
      });
      for (const a of [30, 60, 120, 145, 240, 320]) {
        const t = deg(a), p = ring(t, RG + HW + 0.9), rot = Math.atan2(pd.x - p.x, pd.z - p.z);
        bench(p.x, p.z, rot); blocked.push([p.x, p.z, 2.5]);
      }
      for (const [x, z] of [[-30.5, 70], [12, 86.8], [35.5, 48.5]]) bench(x, z, Math.atan2(pd.x - x, pd.z - z)), blocked.push([x, z, 2.5]);
    }

    // zwei runde Blumenbeete am Eingang gegenüber dem Gartentor
    for (const bx of [-3.6, 4.4]) {
      const bz = 29.5;
      smoothParts.push(part(new THREE.CylinderGeometry(1.4, 1.45, 0.2, 24), 0x5a4030, new V3(bx, 0.1, bz)));
      smoothParts.push(part(new THREE.TorusGeometry(1.45, 0.09, 6, 28).rotateX(Math.PI / 2), 0x9a948a, new V3(bx, 0.18, bz)));
      for (let i = 0; i < 55; i++) {
        const a = r() * 6.28, d = Math.sqrt(r()) * 1.25;
        smoothParts.push(part(new THREE.IcosahedronGeometry(0.07 + r() * 0.04, 0), [0xc8455a, 0xe9a0b4, 0xf2f0e8, 0xd94a6a, 0xf2a6c2][i % 5], new V3(bx + Math.cos(a) * d, 0.32 + r() * 0.2, bz + Math.sin(a) * d)));
      }
      flatParts.push(part(jitter(new THREE.IcosahedronGeometry(0.45, 1), 0.12, bx * 9), 0x3f7a30, new V3(bx, 0.45, bz), 0, new V3(1, 1.3, 1)));
      colliders.push({ minX: bx - 1.4, maxX: bx + 1.4, minY: 0, maxY: 0.3, minZ: bz - 1.4, maxZ: bz + 1.4 });
      blocked.push([bx, bz, 3]);
      markBuilt(bx - 1.5, bz - 1.5, bx + 1.5, bz + 1.5);
    }
    // Schild „Stadtpark“ am Eingang
    {
      const t = T.sign([{ text: 'Stadtpark' }, { text: 'Teich · Rosenbeete · Spielwiese', small: true }], { w: 512, h: 192, bg: '#24332c', fg: '#f3ead2', border: '#c9a24a' });
      const fm = new THREE.MeshStandardMaterial({ color: 0x24332c, roughness: 0.7 }), sm = new THREE.MeshStandardMaterial({ map: t });
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.56, 0.05), [fm, fm, fm, fm, fm, sm]);
      board.position.set(-3.4, 1.55, P.z0 - 0.05); board.castShadow = true;
      scene.add(board);
      for (const dx of [-0.65, 0.65]) smoothParts.push(part(new THREE.BoxGeometry(0.07, 1.85, 0.07), 0x24332c, new V3(-3.4 + dx, 0.92, P.z0 - 0.05)));
      colliders.push({ minX: -4.15, maxX: -2.65, minY: 0, maxY: 1.85, minZ: P.z0 - 0.12, maxZ: P.z0 + 0.02 });
    }

    // Parkbäume (zwei Trauerweiden am Teich, sonst Laubbäume), mit Abstand zu Wegen, Teich und Laden
    const trees = [];
    const parkTree = (x, z, s, willow = false) => {
      smoothParts.push(part(new THREE.CylinderGeometry(0.14 * s, 0.24 * s, 3.2 * s, 7), 0x5e4330, new V3(x, 1.6 * s, z)));
      const col = willow ? 0x8aac4a : leaf[Math.floor(r() * leaf.length)];
      for (let i = 0; i < (willow ? 7 : 5); i++) {
        const g = jitter(new THREE.IcosahedronGeometry((willow ? 1.0 : 1.2 + r() * 0.6) * s, 1), 0.3 * s, i * 13 + Math.round(x * 3 + z));
        const a = r() * 6.28, d = i ? (willow ? 1.4 : 1.0) * s : 0;
        flatParts.push(part(g, col, new V3(x + Math.cos(a) * d, (willow ? 2.9 + r() * 0.8 : 3.8 + r() * 1.2) * s, z + Math.sin(a) * d), r() * 6, willow ? new V3(1, 1.7, 1) : new V3(1, 1, 1), 1, r));
      }
      colliders.push({ minX: x - 0.25 * s, maxX: x + 0.25 * s, minY: 0, maxY: 4, minZ: z - 0.25 * s, maxZ: z + 0.25 * s });
      trees.push([x, z]);
    };
    { const w1 = ring(deg(160), RG + HW + 3), w2 = ring(deg(345), RG + HW + 3); parkTree(w1.x, w1.z, 1.25, true); parkTree(w2.x, w2.z, 1.15, true); }
    let tries = 0;
    while (trees.length < 34 && tries++ < 3000) {
      const x = P.x0 + 2 + r() * (P.x1 - P.x0 - 4), z = P.z0 + 3.5 + r() * (P.z1 - P.z0 - 5);
      if (nearPath(x, z, HW + 2.6) || inPond(x, z, RG + HW + 2) || inShop(x, z) || x > P.x1 - 3) continue;
      if (trees.some(([a, b]) => Math.hypot(a - x, b - z) < 7.5) || blocked.some(([a, b, d]) => Math.hypot(a - x, b - z) < d + 1.5)) continue;
      parkTree(x, z, 1.2 + r() * 0.5);
    }
  }

  // Pflaster-Vorplatz vor dem Pflanzenladen (an der Gasse)
  {
    const x0 = PLANTSHOP.x0 + PLANT_DX - 0.5, x1 = PLANTSHOP.x1 + PLANT_DX + 0.5, z0 = ROADS[0].c + RW + SW, z1 = PLANTSHOP.z0;
    const c = new V3((x0 + x1) / 2, 0.06, (z0 + z1) / 2);
    cobbleParts.push(worldUV(new THREE.BoxGeometry(x1 - x0, 0.12, z1 - z0), c).translate(c.x, c.y, c.z));
    colliders.push({ minX: x0, maxX: x1, minY: 0, maxY: 0.12, minZ: z0, maxZ: z1 });
    markBuilt(x0, z0, x1, z1);
  }

  flush();
  const cobbles = new THREE.Mesh(mergeGeometries(cobbleParts), cobble);
  cobbles.receiveShadow = true;
  scene.add(cobbles);

  // ------------------------------------------------------------ Baumarkt (Gebäude, Parkplatz) + Innenleben
  const store = buildStore({ ...ctx, markBuilt });

  // ------------------------------------------------------------ Pflanzenladen „Blattwerk“ an der Parkecke
  // plantshop.js baut den Laden bei x −7.5…7.5; alles, was dabei entsteht, wird um PLANT_DX nach Osten verschoben.
  const plantshop = (() => {
    const dx = PLANT_DX, n0 = scene.children.length, c0 = colliders.length, b0 = built.length;
    const ps = buildPlantShop({ ...ctx, markBuilt });
    for (const o of scene.children.slice(n0)) { o.position.x += dx; o.updateMatrixWorld(true); }
    for (const c of colliders.slice(c0)) { c.minX += dx; c.maxX += dx; }
    for (const b of built.slice(b0)) { b[0] += dx; b[2] += dx; }
    for (const sl of new Set(ps.where.values())) if (sl?.p?.isVector3) sl.p.x += dx;
    const cam = { position: new V3() };
    return {
      ...ps,
      bounds: { ...ps.bounds, x0: ps.bounds.x0 + dx, x1: ps.bounds.x1 + dx },
      seller: ps.seller.clone().setX(ps.seller.x + dx),
      inside: (x, z) => ps.inside(x - dx, z),
      placeAt: (x, z) => ps.placeAt(x - dx, z),
      update(dt, camera) { cam.position.copy(camera.position); cam.position.x -= dx; ps.update(dt, cam); },
    };
  })();

  return {
    store, plantshop,
    inCity: (x, z, m = 0) => x > CITY.x0 - m && x < CITY.x1 + m && z > CITY.z0 - m && z < CITY.z1 + m && !(Math.hypot(x, z + 3) < 30),
    isBuilt: (x, z) => built.some(([a, b, c2, d]) => x > a && x < c2 && z > b && z < d),
    placeAt: (x, z) => plantshop.placeAt(x, z) || store.placeAt(x, z),
    update: (dt, camera, playerPos) => { store.update(dt, camera, playerPos); plantshop.update(dt, camera, playerPos); },
  };
}
