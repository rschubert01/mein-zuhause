// Prozedural erzeugte, kachelbare Texturen (keine externen Bilddateien nötig).
import * as THREE from 'three';

export function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Kachelbares Value-Noise. u,v in [0,1), px/py = Ganzzahl-Perioden.
export function vnoise(u, v, px, py, s) {
  const x = u * px, y = v * py;
  const xi = Math.floor(x), yi = Math.floor(y);
  let xf = x - xi, yf = y - yi;
  xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
  const mx = (n) => ((n % px) + px) % px, my = (n) => ((n % py) + py) % py;
  const x0 = mx(xi), x1 = mx(xi + 1), y0 = my(yi), y1 = my(yi + 1);
  const a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}

export function fbm(u, v, px, py, oct, s) {
  let sum = 0, amp = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * vnoise(u, v, px, py, s + i * 17);
    norm += amp; amp *= 0.5; px *= 2; py *= 2;
  }
  return sum / norm;
}

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function toTexture(c, repeat = 1) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.repeat.set(repeat, repeat);
  return t;
}

function fillPixels(ctx, S, fn) {
  const img = ctx.createImageData(S, S);
  const d = img.data, o = [0, 0, 0];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      fn(x / S, y / S, o, x, y);
      const i = (y * S + x) * 4;
      d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

// Zeichnet etwas so, dass es an den Kanten nahtlos umbricht.
function drawWrapped(S, x, y, margin, draw) {
  for (const dx of [-S, 0, S]) {
    if ((dx < 0 && x < S - margin) || (dx > 0 && x > margin)) continue;
    for (const dy of [-S, 0, S]) {
      if ((dy < 0 && y < S - margin) || (dy > 0 && y > margin)) continue;
      draw(x + dx, y + dy);
    }
  }
}

// ---------------------------------------------------------------- Texturen

export function grass() {
  const S = 512, c = canvas(S), ctx = c.getContext('2d');
  fillPixels(ctx, S, (u, v, o) => {
    const n = fbm(u, v, 4, 4, 5, 1), f = vnoise(u, v, 96, 96, 7);
    const t = n * 0.8 + f * 0.2;
    o[0] = 52 + t * 45; o[1] = 92 + t * 70; o[2] = 28 + t * 22;
  });
  const r = rng(3);
  for (let i = 0; i < 11000; i++) {
    const x = r() * S, y = r() * S, len = 4 + r() * 9;
    const ang = -Math.PI / 2 + (r() - 0.5) * 1.0;
    const g = 85 + r() * 95;
    ctx.strokeStyle = `rgba(${(35 + r() * 55) | 0},${g | 0},${(18 + r() * 30) | 0},${0.45 + r() * 0.5})`;
    ctx.lineWidth = 0.8 + r() * 1.2;
    drawWrapped(S, x, y, 14, (px, py) => {
      ctx.beginPath(); ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len); ctx.stroke();
    });
  }
  // ein paar Gänseblümchen / Klee
  for (let i = 0; i < 40; i++) {
    const x = r() * S, y = r() * S;
    ctx.fillStyle = r() < 0.7 ? 'rgba(250,250,240,0.9)' : 'rgba(250,215,60,0.9)';
    ctx.beginPath(); ctx.arc(x, y, 1.3 + r(), 0, Math.PI * 2); ctx.fill();
  }
  return toTexture(c);
}

export function brick() {
  const S = 512, c = canvas(S), ctx = c.getContext('2d');
  const rowH = 32, bw = 128, mortar = 4;
  fillPixels(ctx, S, (u, v, o, x, y) => {
    const row = Math.floor(y / rowH);
    const xx = (x + (row % 2) * bw / 2) % S;
    const col = Math.floor(xx / bw), lx = xx % bw, ly = y % rowH;
    const n = fbm(u, v, 32, 32, 3, 5), g = vnoise(u, v, 256, 256, 9);
    if (lx < mortar || ly < mortar) {
      const m = 165 + n * 35 + g * 15;
      o[0] = m; o[1] = m - 4; o[2] = m - 14; return;
    }
    const h = hash(col, row, 11), h2 = hash(col, row, 12);
    const edge = Math.min(lx - mortar, bw - lx, ly - mortar, rowH - ly);
    const e = Math.min(1, edge / 4);
    const k = (0.72 + 0.32 * n + 0.1 * g) * (0.82 + 0.18 * e);
    o[0] = (148 + h * 52) * k; o[1] = (58 + h2 * 22 + h * 14) * k; o[2] = (40 + h2 * 18) * k;
  });
  return toTexture(c);
}

export function plaster(tint = [232, 228, 218]) {
  const S = 256, c = canvas(S), ctx = c.getContext('2d');
  fillPixels(ctx, S, (u, v, o) => {
    const n = fbm(u, v, 8, 8, 5, 21) - 0.5, f = vnoise(u, v, 128, 128, 22) - 0.5;
    const k = 1 + n * 0.09 + f * 0.05;
    o[0] = tint[0] * k; o[1] = tint[1] * k; o[2] = tint[2] * k;
  });
  return toTexture(c);
}

export function screed() {
  const S = 512, c = canvas(S), ctx = c.getContext('2d');
  fillPixels(ctx, S, (u, v, o) => {
    const n = fbm(u, v, 6, 6, 6, 41), f = vnoise(u, v, 256, 256, 42);
    let m = 150 + (n - 0.5) * 50 + (f - 0.5) * 18;
    if (f > 0.93) m -= 25;
    o[0] = m; o[1] = m - 2; o[2] = m - 6;
  });
  return toTexture(c);
}

export function roofTiles() {
  const S = 512, c = canvas(S), ctx = c.getContext('2d');
  const tw = 64, th = 64;
  fillPixels(ctx, S, (u, v, o, x, y) => {
    const row = Math.floor(y / th);
    const xx = (x + (row % 2) * tw / 2) % S;
    const col = Math.floor(xx / tw), lx = xx % tw, ly = y % th;
    const h = hash(col, row, 51), n = fbm(u, v, 32, 32, 3, 52);
    let k = 0.55 + 0.5 * (ly / th);                       // oben verschattet
    k *= 0.82 + 0.18 * Math.sin((lx / tw) * Math.PI);     // Wölbung
    if (ly > th - 4) k *= 0.45;                           // Unterkante
    if (lx < 2) k *= 0.5;                                 // Fuge
    k *= 0.85 + n * 0.3;
    o[0] = (150 + h * 40) * k; o[1] = (62 + h * 18) * k; o[2] = (42 + h * 10) * k;
  });
  return toTexture(c);
}

export function wood() {
  const S = 256, c = canvas(S), ctx = c.getContext('2d');
  fillPixels(ctx, S, (u, v, o, x) => {
    const plank = Math.floor(u * 4);
    const w = fbm(u, v, 4, 1, 4, 31 + plank);
    const rings = 0.5 + 0.5 * Math.sin((u * 4 * 7 + w * 9 + hash(plank, 0, 3) * 10) * Math.PI);
    const g = vnoise(u, v, 128, 8, 33);
    let k = 0.72 + rings * 0.22 + g * 0.12;
    if (x % 64 < 2) k *= 0.45;
    const h = hash(plank, 1, 7);
    o[0] = (150 + h * 25) * k; o[1] = (100 + h * 15) * k; o[2] = 60 * k;
  });
  return toTexture(c);
}

export function asphalt() {
  const S = 512, c = canvas(S), ctx = c.getContext('2d');
  fillPixels(ctx, S, (u, v, o) => {
    const n = fbm(u, v, 16, 16, 4, 61), f = vnoise(u, v, 512, 512, 62);
    let m = 62 + n * 26;
    if (f > 0.85) m += 30 * (f - 0.85) / 0.15;
    if (f < 0.1) m -= 15;
    o[0] = m; o[1] = m; o[2] = m + 3;
  });
  return toTexture(c);
}

export function paving() {
  const S = 256, c = canvas(S), ctx = c.getContext('2d');
  const st = 64, gap = 3;
  fillPixels(ctx, S, (u, v, o, x, y) => {
    const cx = Math.floor(x / st), cy = Math.floor(y / st), lx = x % st, ly = y % st;
    const n = fbm(u, v, 16, 16, 4, 71);
    if (lx < gap || ly < gap) { const m = 85 + n * 25; o[0] = m; o[1] = m; o[2] = m - 4; return; }
    const h = hash(cx, cy, 72);
    const e = Math.min(1, Math.min(lx - gap, st - lx, ly - gap, st - ly) / 3);
    const m = (148 + h * 30 + (n - 0.5) * 30) * (0.85 + 0.15 * e);
    o[0] = m; o[1] = m - 2; o[2] = m - 6;
  });
  return toTexture(c);
}

export function gravel() {
  const S = 512, c = canvas(S), ctx = c.getContext('2d');
  fillPixels(ctx, S, (u, v, o) => {
    const n = fbm(u, v, 8, 8, 4, 81);
    o[0] = 150 + n * 30; o[1] = 136 + n * 28; o[2] = 112 + n * 24;
  });
  const r = rng(82);
  for (let i = 0; i < 4500; i++) {
    const x = r() * S, y = r() * S, rad = 1.5 + r() * 3.5, t = r();
    const base = 120 + r() * 100;
    const col = `rgb(${base | 0},${(base - 8 - t * 12) | 0},${(base - 20 - t * 20) | 0})`;
    drawWrapped(S, x, y, 8, (px, py) => {
      ctx.fillStyle = 'rgba(40,35,30,0.35)';
      ctx.beginPath(); ctx.ellipse(px + 1, py + 1, rad, rad * 0.75, t * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(px, py, rad, rad * 0.75, t * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(px - rad * 0.3, py - rad * 0.3, rad * 0.35, 0, Math.PI * 2); ctx.fill();
    });
  }
  return toTexture(c);
}

export function soil() {
  const S = 256, c = canvas(S), ctx = c.getContext('2d');
  fillPixels(ctx, S, (u, v, o) => {
    const n = fbm(u, v, 8, 8, 5, 91), f = vnoise(u, v, 128, 128, 92);
    const k = 0.6 + n * 0.5 + (f - 0.5) * 0.25;
    o[0] = 95 * k; o[1] = 66 * k; o[2] = 42 * k;
  });
  return toTexture(c);
}

export function stripes() {
  const c = canvas(256, 64), ctx = c.getContext('2d');
  for (let i = -2; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#d22' : '#fafafa';
    ctx.beginPath();
    ctx.moveTo(i * 32, 64); ctx.lineTo(i * 32 + 32, 64); ctx.lineTo(i * 32 + 64, 0); ctx.lineTo(i * 32 + 32, 0);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Schild mit Text (z. B. Wegweiser)
export function sign(lines, { w = 512, h = 256, bg = '#f7f5ee', fg = '#1d2b1d', border = '#2e5e3a' } = {}) {
  const c = canvas(w, h), ctx = c.getContext('2d');
  ctx.fillStyle = border; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = bg; ctx.fillRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lh = (h - 30) / lines.length;
  lines.forEach((l, i) => {
    ctx.font = `bold ${Math.floor(lh * (l.small ? 0.45 : 0.62))}px system-ui, sans-serif`;
    ctx.fillText(l.text ?? l, w / 2, 15 + lh * (i + 0.5));
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- Böden & Wände (Produkte)

// Holzdielen / Parkett. rows = Dielen pro Kachel, segs = Stöße pro Reihe
export function planks({ tone = [168, 118, 72], rows = 10, segs = 2, seed = 1, grey = 0 } = {}) {
  const S = 512, c = canvas(S), ctx = c.getContext('2d');
  const rh = S / rows, sl = S / segs;
  fillPixels(ctx, S, (u, v, o, x, y) => {
    const row = Math.floor(y / rh);
    const off = Math.floor(hash(row, 0, seed) * segs) * sl + Math.floor(hash(row, 1, seed) * sl * 0.5);
    const xx = (x + off) % S, seg = Math.floor(xx / sl), lx = xx % sl, ly = y % rh;
    const id = row * 31 + seg;
    const grain = fbm(u, v, 2, rows * 6, 4, seed + id);
    const fine = vnoise(u, v, 8, 256, seed + 77);
    const ring = 0.5 + 0.5 * Math.sin((v * rows * 3 + grain * 5 + hash(id, 2, seed) * 6) * Math.PI);
    const h = hash(id, 3, seed);
    let k = 0.72 + grain * 0.22 + ring * 0.1 + fine * 0.08 + (h - 0.5) * 0.22;
    if (ly < 2 || lx < 2) k *= 0.55;
    else if (ly < 4) k *= 0.85;
    let r = tone[0] * k, g = tone[1] * k, b = tone[2] * k;
    if (grey) { const m = (r + g + b) / 3; r = r + (m - r) * grey; g = g + (m - g) * grey; b = b + (m - b) * grey; }
    o[0] = r; o[1] = g; o[2] = b;
  });
  return toTexture(c);
}

// Fliesen. n = Fliesen pro Kachel-Seite
export function tiles({ n = 4, base = [236, 236, 231], grout = [175, 172, 165], vary = 0.05, gw = 3, marble = false, blotch = 0, seed = 5 } = {}) {
  const S = 512, c = canvas(S), ctx = c.getContext('2d');
  const ts = S / n;
  fillPixels(ctx, S, (u, v, o, x, y) => {
    const tx = Math.floor(x / ts), ty = Math.floor(y / ts), lx = x % ts, ly = y % ts;
    const fine = vnoise(u, v, 256, 256, seed);
    if (lx < gw || ly < gw) {
      const k = 0.9 + fine * 0.2;
      o[0] = grout[0] * k; o[1] = grout[1] * k; o[2] = grout[2] * k; return;
    }
    const h = hash(tx, ty, seed + 1);
    let k = 1 + (h - 0.5) * vary * 2 + (fine - 0.5) * 0.04;
    if (blotch) k *= 1 + (fbm(u, v, 8, 8, 4, seed + 2) - 0.5) * blotch;
    const e = Math.min(lx - gw, ts - lx, ly - gw, ts - ly);
    if (e < 3) k *= 0.9 + e * 0.03;
    if (lx - gw < 2 || ly - gw < 2) k *= 1.06;   // Fasen-Glanzkante
    let r = base[0] * k, g = base[1] * k, b = base[2] * k;
    if (marble) {
      const w = fbm(u, v, 3, 3, 5, seed + 3 + tx * 7 + ty * 13);
      const vein = Math.pow(Math.abs(Math.sin((u * 4 + v * 2.5 + w * 4 + h * 3) * Math.PI)), 0.15);
      const vk = 0.72 + 0.28 * vein;
      r *= vk; g *= vk; b *= vk * 1.01;
    }
    o[0] = r; o[1] = g; o[2] = b;
  });
  return toTexture(c);
}

export function carpet(color = [190, 188, 182], seed = 9) {
  const S = 256, c = canvas(S), ctx = c.getContext('2d');
  fillPixels(ctx, S, (u, v, o, x, y) => {
    const n = fbm(u, v, 8, 8, 4, seed), f = hash(x, y, seed + 1), g = vnoise(u, v, 128, 128, seed + 2);
    const k = 0.82 + n * 0.16 + (f - 0.5) * 0.16 + g * 0.08;
    o[0] = color[0] * k; o[1] = color[1] * k; o[2] = color[2] * k;
  });
  return toTexture(c);
}

export function wallpaperStripes(a = [214, 236, 224], b = [246, 246, 240], n = 8) {
  const S = 512, c = canvas(S), ctx = c.getContext('2d');
  const sw = S / n;
  fillPixels(ctx, S, (u, v, o, x) => {
    const i = Math.floor(x / sw), lx = x % sw;
    const col = i % 2 ? a : b;
    let k = 0.96 + vnoise(u, v, 128, 128, 3) * 0.06 + (fbm(u, v, 16, 16, 3, 4) - 0.5) * 0.04;
    if (i % 2 && (lx < 3 || lx > sw - 4)) k *= 0.9;   // feine Linie am Rand
    o[0] = col[0] * k; o[1] = col[1] * k; o[2] = col[2] * k;
  });
  return toTexture(c);
}

export function wallpaperFloral(bg = [247, 240, 232], petal = '#d97b8f', center = '#f2c45a', leaf = '#7fa36a') {
  const S = 512, c = canvas(S), ctx = c.getContext('2d');
  fillPixels(ctx, S, (u, v, o) => {
    const k = 0.97 + vnoise(u, v, 128, 128, 11) * 0.05;
    o[0] = bg[0] * k; o[1] = bg[1] * k; o[2] = bg[2] * k;
  });
  const r = rng(12);
  const flower = (x, y, s, rot) => drawWrapped(S, x, y, s * 2.5, (px, py) => {
    ctx.save(); ctx.translate(px, py); ctx.rotate(rot);
    ctx.fillStyle = leaf;
    for (const a of [0.6, 2.4, 4.3]) {
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * s * 1.5, Math.sin(a) * s * 1.5, s * 0.9, s * 0.35, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = petal;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.6, s * 0.6, s * 0.4, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = center;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      flower(gx * 128 + (gy % 2) * 64 + (r() - 0.5) * 20, gy * 128 + (r() - 0.5) * 20, 16 + r() * 6, r() * 6);
      // kleine Streublümchen
      const sx = gx * 128 + 64 + (gy % 2) * 64, sy = gy * 128 + 64;
      drawWrapped(S, sx, sy, 10, (px, py) => {
        ctx.fillStyle = petal; ctx.globalAlpha = 0.6;
        ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      });
    }
  }
  return toTexture(c);
}

// Wandfarbe: leichte Rollstruktur
export function paint(color) {
  const S = 256, c = canvas(S), ctx = c.getContext('2d');
  fillPixels(ctx, S, (u, v, o) => {
    const n = fbm(u, v, 16, 8, 4, 31) - 0.5, f = vnoise(u, v, 128, 128, 32) - 0.5;
    const k = 1 + n * 0.05 + f * 0.035;
    o[0] = color[0] * k; o[1] = color[1] * k; o[2] = color[2] * k;
  });
  return toTexture(c);
}
