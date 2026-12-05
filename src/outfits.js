// Outfits für Mitspielerinnen: gleiche Figur, aber eigene Haarfarbe (auch Ombré), bedruckte Shirts,
// Samt-, Perlmutt- und Metallic-Stoffe. Die Original-Texturen werden in Graustufen umgerechnet und neu
// eingefärbt, so bleiben Strähnen, Falten und Stoffstruktur erhalten.
import * as THREE from 'three';
import { addAccessories } from './accessories.js';

// hair: [Ansatz, Spitzen] · shirt: { color, print?, ink?, iridescence? } · pants: { color, sheen?, tartan? } · shoes: { color, metal? }
// Fehlt ein Teil (null), bleibt es wie im Original. extras: Accessoires aus accessories.js
export const OUTFITS = [
  { id: 'original', name: 'Original', hair: null, shirt: null, pants: null, shoes: null },
  {
    id: 'goth', name: 'Goth',
    hair: null, shirt: null,
    pants: { color: '#26262c' },
    shoes: { color: '#1b1b1e' },
    extras: ['belt', 'chains', 'choker', 'cuffs'],
  },
  {
    id: 'kirschbluete', name: 'Kirschblüte',
    hair: ['#4a2c22', '#f4a6c8'],
    shirt: { color: '#fbf3ec', print: 'stripes', ink: '#e98bb4' },
    pants: { color: '#c98a9a', sheen: '#ffd9e6' },
    shoes: { color: '#ffffff' },
  },
  {
    id: 'mitternacht', name: 'Mitternacht',
    hair: ['#0d0c14', '#5b4bd6'],
    shirt: { color: '#17151f', print: 'stars', ink: '#e8e4ff' },
    pants: { color: '#1d2342', sheen: '#7d86d8' },
    shoes: { color: '#c9ccd6', metal: true },
  },
  {
    id: 'akademie', name: 'Dark Academia',
    hair: ['#4b2617', '#7a3c22'],
    shirt: { color: '#6b1f2a' },
    pants: { color: '#24392c', tartan: ['#24392c', '#13221a', '#8a6a2a'] },
    shoes: { color: '#5a3622' },
  },
  {
    id: 'meerjungfrau', name: 'Meerjungfrau',
    hair: ['#1d8c8a', '#b388ff'],
    shirt: { color: '#c7b6ff', iridescence: true },
    pants: { color: '#1b3a63' },
    shoes: { color: '#9ff0d8' },
  },
  {
    id: 'kupfer', name: 'Kupferglanz',
    hair: ['#7a2a12', '#d9692e'],
    shirt: { color: '#1f6b4f', print: 'dots', ink: '#e7c66b' },
    pants: { color: '#efe4cf' },
    shoes: { color: '#d4a64a', metal: true },
  },
];
export const outfitById = (id) => OUTFITS.find((o) => o.id === id) || null;
// Farben des Originals (für die Vorschau-Farbfelder)
const BASE = { hair: ['#8a6a3c', '#d9bd84'], shirt: '#f4f2ee', pants: '#5d7ca8', shoes: '#f2f2f2' };

// ---------------------------------------------------------------- Texturen
const SIZE = 1024;
function canvas() {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  return c;
}
// Originalbild → Graustufen (Mittelwert auf 1 normiert), Alpha bleibt
function grayOf(img) {
  const c = canvas(), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, SIZE, SIZE);
  const d = g.getImageData(0, 0, SIZE, SIZE);
  const px = d.data, lum = new Float32Array(SIZE * SIZE);
  let sum = 0, n = 0;
  for (let i = 0, j = 0; i < px.length; i += 4, j++) {
    const l = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
    lum[j] = l;
    if (px[i + 3] > 128) { sum += l; n++; }
  }
  const mean = n ? sum / n : 1;
  for (let j = 0; j < lum.length; j++) lum[j] /= mean;
  return { d, lum };
}
const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r * 255, c.g * 255, c.b * 255]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Farbbild (Canvas mit Muster) mit der Helligkeit des Originals multiplizieren
function shade(img, paint, strength = 1) {
  const { d, lum } = grayOf(img);
  const c = canvas(), g = c.getContext('2d', { willReadFrequently: true });
  paint(g);
  const col = g.getImageData(0, 0, SIZE, SIZE).data, px = d.data;
  for (let i = 0, j = 0; i < px.length; i += 4, j++) {
    const k = Math.min(1.35, 1 + (lum[j] - 1) * strength);
    px[i] = Math.min(255, col[i] * k);
    px[i + 1] = Math.min(255, col[i + 1] * k);
    px[i + 2] = Math.min(255, col[i + 2] * k);
  }
  g.putImageData(d, 0, 0);
  return c;
}

function texture(c, old) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = old.flipY;
  t.wrapS = old.wrapS; t.wrapT = old.wrapT;
  t.anisotropy = 4;
  return t;
}

// Haare: Ansatz oben in der Textur, Spitzen bei etwa 60 % der Höhe → Verlauf
function hairPaint([root, tip]) {
  return (g) => {
    const grd = g.createLinearGradient(0, 0, 0, SIZE * 0.62);
    grd.addColorStop(0, root);
    grd.addColorStop(0.35, root);
    grd.addColorStop(1, tip);
    g.fillStyle = grd;
    g.fillRect(0, 0, SIZE, SIZE);
  };
}

// Shirt: die Schnittteile liegen flach in der Textur, Muster einfach über alles malen
function shirtPaint(s) {
  return (g) => {
    g.fillStyle = s.color;
    g.fillRect(0, 0, SIZE, SIZE);
    g.fillStyle = s.ink;
    if (s.print === 'stripes') {
      for (let y = 0; y < SIZE; y += 46) g.fillRect(0, y, SIZE, 14);
    } else if (s.print === 'dots') {
      for (let y = 0, r = 0; y < SIZE; y += 52, r++) for (let x = (r % 2) * 26; x < SIZE; x += 52) { g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill(); }
    } else if (s.print === 'stars') {
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 230; i++) {
        const x = rnd() * SIZE, y = rnd() * SIZE, r = 3 + rnd() * (rnd() < 0.15 ? 13 : 6);
        g.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4, rr = k % 2 ? r * 0.28 : r;
          g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        g.fill();
      }
    }
  };
}

function pantsPaint(p) {
  return (g) => {
    if (!p.tartan) { g.fillStyle = p.color; g.fillRect(0, 0, SIZE, SIZE); return; }
    // Schottenkaro: Grund, breite dunkle Bänder kreuzweise (halbtransparent), feine goldene Linien
    const [base, dark, line] = p.tartan;
    g.fillStyle = base; g.fillRect(0, 0, SIZE, SIZE);
    g.globalAlpha = 0.55; g.fillStyle = dark;
    for (let v = 0; v < SIZE; v += 128) { g.fillRect(v, 0, 52, SIZE); g.fillRect(0, v, SIZE, 52); }
    g.globalAlpha = 0.9; g.fillStyle = line;
    for (let v = 90; v < SIZE; v += 128) { g.fillRect(v, 0, 4, SIZE); g.fillRect(0, v, SIZE, 4); }
    g.globalAlpha = 1;
  };
}

// Outfit auf eine Figur aus createFigure() anwenden (eigene Materialien pro Figur, Ruhestellung).
// Liefert die Materialien der Accessoires (die eigene Figur muss sie in der Ich-Sicht mit ausblenden).
export function applyOutfit(model, outfit) {
  const extra = [];
  if (outfit.extras?.length) {
    const before = new Set();
    model.traverse((o) => { if (o.isMesh) before.add(o); });
    addAccessories(model, outfit.extras);
    model.traverse((o) => { if (o.isMesh && !before.has(o)) extra.push(o.material); });
  }
  model.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (!m.map) return;
    const img = m.map.image;
    if (o.name === 'Hair') {
      if (!outfit.hair) return;
      m.map = texture(shade(img, hairPaint(outfit.hair), 1.2), m.map);
    } else if (o.name === 'Tshirt') {
      if (!outfit.shirt) return;
      m.map = texture(shade(img, shirtPaint(outfit.shirt), 0), m.map);
      if (outfit.shirt.iridescence) { m.iridescence = 1; m.iridescenceIOR = 1.6; m.iridescenceThicknessRange = [180, 520]; m.roughness = 0.45; }
    } else if (o.name === 'Jeans') {
      if (!outfit.pants) return;
      m.map = texture(shade(img, pantsPaint(outfit.pants), 0.8), m.map);
      if (outfit.pants.sheen) { m.sheen = 1; m.sheenColor = new THREE.Color(outfit.pants.sheen); m.sheenRoughness = 0.35; }
    } else if (o.name === 'Shoes') {
      if (!outfit.shoes) return;
      m.map = texture(shade(img, (g) => { g.fillStyle = outfit.shoes.color; g.fillRect(0, 0, SIZE, SIZE); }, 0.7), m.map);
      if (outfit.shoes.metal) { m.metalness = 0.85; m.roughness = 0.3; }
    } else return;
    m.color.set(0xffffff);
    m.needsUpdate = true;
  });
  return extra;
}

// kleines Vorschaubild (Farbfelder) für die Auswahl
export function outfitSwatch(o) {
  o = { ...o, hair: o.hair || BASE.hair, shirt: o.shirt || { color: BASE.shirt }, pants: o.pants || { color: BASE.pants }, shoes: o.shoes || { color: BASE.shoes } };
  const s = o.shirt.print ? `repeating-linear-gradient(${o.shirt.print === 'stripes' ? '0deg' : '45deg'}, ${o.shirt.color} 0 6px, ${o.shirt.ink} 6px 9px)` : o.shirt.color;
  return `<span class="sw" style="background:linear-gradient(${o.hair[0]}, ${o.hair[1]})"></span>` +
    `<span class="sw" style="background:${s}"></span><span class="sw" style="background:${o.pants.color}"></span>` +
    `<span class="sw" style="background:${o.shoes.color}"></span>`;
}
