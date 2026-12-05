// Muster für Böden, Tapeten, Stoffe & Teppiche. Jede Funktion: (S, optionen) → Canvas S×S, nahtlos kachelbar.
// Alles ist in u/v (0..1) definiert, damit dasselbe Muster als kleines Regal-Muster (S=128)
// und als detaillierte Textur im Haus (S=512/1024) erzeugt werden kann.
import { hash, vnoise, fbm, rng } from './textures.js';

function canvas(S) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  return c;
}

function pixels(S, fn) {
  const c = canvas(S), ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S), d = img.data, o = [0, 0, 0];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      fn(x / S, y / S, o);
      const i = (y * S + x) * 4;
      d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// Zeichnen mit nahtlosem Umbruch an den Rändern (Koordinaten in 0..1)
function wrapDraw(ctx, S, x, y, m, draw) {
  for (const dx of [-1, 0, 1]) {
    if ((dx < 0 && x < 1 - m) || (dx > 0 && x > m)) continue;
    for (const dy of [-1, 0, 1]) {
      if ((dy < 0 && y < 1 - m) || (dy > 0 && y > m)) continue;
      ctx.save();
      ctx.translate((x + dx) * S, (y + dy) * S);
      ctx.scale(S, S);
      draw(ctx);
      ctx.restore();
    }
  }
}

const hex = (c) => (typeof c === 'string' ? c : `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`);
export const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (o, c, k) => { o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; };

function fill(S, color, grain = 0.04, seed = 1) {
  return pixels(S, (u, v, o) => mul(o, color, 1 + (fbm(u, v, 8, 8, 3, seed) - 0.5) * grain * 2));
}

// ================================================================ BÖDEN

// Dielen / Laminat
export function planks(S, { tone, rows = 8, segs = 2, seed = 1, grey = 0, wash = 0 }) {
  return pixels(S, (u, v, o) => {
    const row = Math.floor(v * rows), fy = v * rows - row;
    const off = hash(row, 0, seed) * (1 / segs) + Math.floor(hash(row, 1, seed) * segs) / segs;
    const uu = (u + off) % 1, seg = Math.floor(uu * segs), fx = uu * segs - seg;
    const id = row * 31 + seg;
    const grain = fbm(u, v, 2, rows * 6, 4, seed + id);
    const ring = 0.5 + 0.5 * Math.sin((v * rows * 3 + grain * 5 + hash(id, 2, seed) * 6) * Math.PI);
    let k = 0.74 + grain * 0.22 + ring * 0.1 + (hash(id, 3, seed) - 0.5) * 0.22;
    const e = Math.min(fy, 1 - fy) * rows * 0.6, ex = Math.min(fx, 1 - fx) * segs * 3;
    if (e < 0.006 * rows || ex < 0.004 * segs * 3) k *= 0.55;
    let c = [tone[0] * k, tone[1] * k, tone[2] * k];
    if (grey) { const m = (c[0] + c[1] + c[2]) / 3; c = mix(c, [m, m, m], grey); }
    if (wash) c = mix(c, [236, 230, 220], wash);
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
  });
}

// Fischgrät-Parkett (n = Länge/Breite einer Stab-Diele)
export function herringbone(S, { tone, n = 4, seed = 3, wash = 0 }) {
  const N = 2 * n;
  return pixels(S, (u, v, o) => {
    const X = u * N, Y = v * N, i = Math.floor(X), j = Math.floor(Y), fx = X - i, fy = Y - j;
    const d = (((i - j) % N) + N) % N;
    let id, along, across, start, end;
    if (d < n) { const a = i - d; id = a * 17 + j * 3; along = (X - a) / n; across = fy; }
    else { const b = j - (N - 1 - d); id = i * 13 + b * 7 + 5; along = (Y - b) / n; across = fx; }
    start = along; end = 1 - along;
    const g = fbm(d < n ? u : v, d < n ? v : u, 2, N * 5, 3, seed + (id & 63));
    let k = 0.74 + g * 0.24 + (hash(id, 1, seed) - 0.5) * 0.25;
    if (across < 0.035 || across > 0.965 || start < 0.01 || end < 0.01) k *= 0.55;
    let c = [tone[0] * k, tone[1] * k, tone[2] * k];
    if (wash) c = mix(c, [236, 230, 220], wash);
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
  });
}

// Fliesen (quadratisch), optional Marmor, Flecken (Terrakotta), Schachbrett
export function tiles(S, { n = 4, base, base2 = null, grout = [180, 176, 168], vary = 0.04, gw = 0.025, marble = 0, blotch = 0, seed = 5 }) {
  return pixels(S, (u, v, o) => {
    const X = u * n, Y = v * n, tx = Math.floor(X), ty = Math.floor(Y), fx = X - tx, fy = Y - ty;
    const fine = vnoise(u, v, 128, 128, seed);
    if (fx < gw || fy < gw) { mul(o, grout, 0.92 + fine * 0.16); return; }
    const col = base2 && (tx + ty) % 2 ? base2 : base;
    const h = hash(tx, ty, seed + 1);
    let k = 1 + (h - 0.5) * vary * 2 + (fine - 0.5) * 0.04;
    if (blotch) k *= 1 + (fbm(u, v, 8, 8, 4, seed + 2) - 0.5) * blotch;
    const e = Math.min(fx - gw, 1 - fx, fy - gw, 1 - fy);
    if (e < 0.03) k *= 0.92 + e * 2.5;
    if (marble) {
      const w = fbm(u, v, 3, 3, 5, seed + 3 + tx * 7 + ty * 13);
      const vein = Math.pow(Math.abs(Math.sin((u * 4 + v * 2.5 + w * 4 + h * 3) * Math.PI)), 0.12);
      k *= 1 - marble * (1 - vein);
    }
    mul(o, col, k);
  });
}

export function terrazzo(S, { base, chips, seed = 7 }) {
  const c = pixels(S, (u, v, o) => mul(o, base, 0.95 + vnoise(u, v, 64, 64, seed) * 0.08));
  const ctx = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < 260; i++) {
    const x = r(), y = r(), s = 0.004 + r() * 0.014, col = chips[Math.floor(r() * chips.length)];
    const pts = Array.from({ length: 5 }, (_, k) => [Math.cos(k * 1.25 + r()) * s, Math.sin(k * 1.25 + r()) * s]);
    wrapDraw(ctx, S, x, y, 0.03, (g) => {
      g.fillStyle = hex(col); g.beginPath();
      pts.forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.fill();
    });
  }
  return c;
}

// Zementfliesen mit Ornament (motif: 'stern' | 'blume' | 'kreis' | 'facher')
export function cementTiles(S, { bg, fg, accent, motif = 'stern', n = 2 }) {
  const c = canvas(S), ctx = c.getContext('2d');
  ctx.fillStyle = hex(bg); ctx.fillRect(0, 0, S, S);
  const t = S / n;
  for (let ty = 0; ty < n; ty++) {
    for (let tx = 0; tx < n; tx++) {
      ctx.save(); ctx.translate(tx * t, ty * t); ctx.scale(t, t);
      ctx.fillStyle = hex(fg); ctx.strokeStyle = hex(fg); ctx.lineWidth = 0.03;
      if (motif === 'stern') {
        for (let k = 0; k < 4; k++) {
          ctx.save(); ctx.translate(0.5, 0.5); ctx.rotate(k * Math.PI / 2);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0.12, -0.25, 0, -0.48); ctx.quadraticCurveTo(-0.12, -0.25, 0, 0); ctx.fill();
          ctx.fillStyle = hex(accent);
          ctx.beginPath(); ctx.arc(0.32, -0.32, 0.07, 0, Math.PI * 2); ctx.fill();
          ctx.restore(); ctx.fillStyle = hex(fg);
        }
        for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { ctx.beginPath(); ctx.arc(x, y, 0.16, 0, Math.PI * 2); ctx.fill(); }
      } else if (motif === 'blume') {
        ctx.translate(0.5, 0.5);
        for (let k = 0; k < 8; k++) {
          ctx.rotate(Math.PI / 4);
          ctx.beginPath(); ctx.ellipse(0, -0.22, 0.07, 0.18, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = hex(accent); ctx.beginPath(); ctx.arc(0, 0, 0.08, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = hex(fg); ctx.beginPath(); ctx.arc(0, 0, 0.46, 0, Math.PI * 2); ctx.stroke();
      } else if (motif === 'kreis') {
        for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          ctx.beginPath(); ctx.arc(x, y, 0.5, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(x, y, 0.3, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = hex(accent); ctx.beginPath(); ctx.arc(0.5, 0.5, 0.1, 0, Math.PI * 2); ctx.fill();
      } else {
        for (let k = 0; k < 5; k++) {
          ctx.beginPath(); ctx.arc(0.5, 1, 0.5 - k * 0.1, Math.PI, 0); ctx.stroke();
        }
        ctx.fillStyle = hex(accent); ctx.beginPath(); ctx.arc(0.5, 1, 0.08, Math.PI, 0); ctx.fill();
      }
      ctx.restore();
    }
  }
  // Fugen + leichte Patina
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(1, S / 256);
  for (let k = 0; k <= n; k++) {
    ctx.beginPath(); ctx.moveTo(k * t, 0); ctx.lineTo(k * t, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, k * t); ctx.lineTo(S, k * t); ctx.stroke();
  }
  patina(ctx, S, 0.08);
  return c;
}

function patina(ctx, S, amount, seed = 41) {
  const img = ctx.getImageData(0, 0, S, S), d = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const k = 1 + (fbm(x / S, y / S, 8, 8, 3, seed) - 0.5) * amount * 2 + (hash(x, y, seed) - 0.5) * amount * 0.5;
      const i = (y * S + x) * 4;
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function carpet(S, { color, seed = 9, loop = 0 }) {
  return pixels(S, (u, v, o) => {
    const n = fbm(u, v, 8, 8, 4, seed), f = hash(Math.floor(u * S), Math.floor(v * S), seed + 1);
    let k = 0.82 + n * 0.16 + (f - 0.5) * 0.18;
    if (loop) k *= 0.92 + 0.08 * Math.sin(u * Math.PI * 2 * 48) * Math.sin(v * Math.PI * 2 * 48);
    mul(o, color, k);
  });
}

// ================================================================ WÄNDE

export function paint(S, { color }) { return fill(S, color, 0.035, 31); }

export function stripes(S, { a, b, n = 8, pin = false }) {
  return pixels(S, (u, v, o) => {
    const X = u * n, i = Math.floor(X), f = X - i;
    let col = i % 2 ? a : b, k = 0.97 + vnoise(u, v, 96, 96, 3) * 0.05;
    if (pin) { col = b; if (f > 0.45 && f < 0.55) col = a; }
    else if (i % 2 && (f < 0.05 || f > 0.95)) k *= 0.92;
    mul(o, col, k);
  });
}

export function gingham(S, { bg, fg, n = 8 }) {
  return pixels(S, (u, v, o) => {
    const a = Math.floor(u * n * 2) % 2, b = Math.floor(v * n * 2) % 2;
    const t = (a + b) * 0.5;
    mul(o, mix(bg, fg, t * 0.9), 0.97 + vnoise(u, v, 128, 128, 5) * 0.05);
  });
}

// Schottenkaro (Dark Academia)
export function plaid(S, { bg, c1, c2, c3 }) {
  const band = (t) => {
    const x = (t * 4) % 1;
    if (x < 0.22) return [c1, 0.85];
    if (x > 0.48 && x < 0.52) return [c3, 0.9];
    if (x > 0.7 && x < 0.78) return [c2, 0.6];
    return null;
  };
  return pixels(S, (u, v, o) => {
    let col = bg;
    const bu = band(u), bv = band(v);
    if (bu && bv) col = mix(mix(bg, bu[0], bu[1]), bv[0], bv[1] * 0.6);
    else if (bu) col = mix(bg, bu[0], bu[1] * ((Math.floor((u + v) * S / 2) % 2) ? 1 : 0.7));
    else if (bv) col = mix(bg, bv[0], bv[1] * ((Math.floor((u - v) * S / 2) % 2) ? 1 : 0.7));
    mul(o, col, 0.95 + vnoise(u, v, 128, 128, 2) * 0.08);
  });
}

export function dots(S, { bg, fg, n = 8, r = 0.12 }) {
  return pixels(S, (u, v, o) => {
    const X = u * n, Y = v * n, row = Math.floor(Y);
    const fx = ((X + (row % 2) * 0.5) % 1) - 0.5, fy = (Y % 1) - 0.5;
    const dd = Math.hypot(fx, fy);
    const t = Math.min(1, Math.max(0, (r - dd) * S / n * 1.5 + 0.5));
    mul(o, mix(bg, fg, t), 0.97 + vnoise(u, v, 96, 96, 4) * 0.05);
  });
}

// Holzpaneele (vertikal)
export function woodPanels(S, { tone, n = 6, seed = 11 }) {
  return pixels(S, (u, v, o) => {
    const X = u * n, i = Math.floor(X), f = X - i;
    const g = fbm(u, v, n * 8, 2, 4, seed + i);
    let k = 0.75 + g * 0.25 + (hash(i, 0, seed) - 0.5) * 0.15;
    if (f < 0.04) k *= 0.45; else if (f < 0.08) k *= 0.85;
    mul(o, tone, k);
  });
}

// Wandvertäfelung mit Rahmenfeldern (eine Kachel = 1 Feld)
export function panelling(S, { color, seed = 12 }) {
  return pixels(S, (u, v, o) => {
    const e = Math.min(u, 1 - u, v, 1 - v);
    let k = 0.98 + (fbm(u, v, 8, 8, 3, seed) - 0.5) * 0.04;
    if (e < 0.08) k *= 1.0;
    else if (e < 0.1) k *= 0.78;       // Schattenkante
    else if (e < 0.12) k *= 1.08;      // Lichtkante
    else k *= 0.96;
    mul(o, color, k);
  });
}

function bg(S, color, seed = 11) {
  return pixels(S, (u, v, o) => mul(o, color, 0.97 + vnoise(u, v, 128, 128, seed) * 0.05));
}

// Blumentapete
export function floral(S, { bg: b, petal, center, leaf, n = 4, size = 1, seed = 12 }) {
  const c = bg(S, b), ctx = c.getContext('2d'), r = rng(seed);
  const cell = 1 / n;
  const flower = (x, y, s, rot) => wrapDraw(ctx, S, x, y, s * 3, (g) => {
    g.rotate(rot);
    g.fillStyle = hex(leaf);
    for (const a of [0.6, 2.4, 4.3]) { g.beginPath(); g.ellipse(Math.cos(a) * s * 1.5, Math.sin(a) * s * 1.5, s * 0.9, s * 0.35, a, 0, 6.3); g.fill(); }
    g.fillStyle = hex(petal);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.beginPath(); g.ellipse(Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.6, s * 0.6, s * 0.4, a, 0, 6.3); g.fill(); }
    g.fillStyle = hex(center); g.beginPath(); g.arc(0, 0, s * 0.3, 0, 6.3); g.fill();
  });
  for (let gy = 0; gy < n; gy++) {
    for (let gx = 0; gx < n; gx++) {
      flower((gx + (gy % 2) * 0.5) * cell + (r() - 0.5) * cell * 0.15, gy * cell + (r() - 0.5) * cell * 0.15, cell * 0.14 * size, r() * 6);
      const sx = (gx + 0.5 + (gy % 2) * 0.5) * cell, sy = (gy + 0.5) * cell;
      wrapDraw(ctx, S, sx % 1, sy, 0.03, (g) => { g.globalAlpha = 0.65; g.fillStyle = hex(petal); g.beginPath(); g.arc(0, 0, cell * 0.035, 0, 6.3); g.fill(); });
    }
  }
  return c;
}

// Damast: spiegelsymmetrisches Ornament
export function damask(S, { bg: b, fg, n = 2 }) {
  const c = bg(S, b, 13), ctx = c.getContext('2d');
  const cell = 1 / n;
  const motif = (g, s) => {
    g.fillStyle = hex(fg);
    for (const m of [1, -1]) {
      g.save(); g.scale(m * s, s);
      g.beginPath();
      g.moveTo(0, -0.45);
      g.bezierCurveTo(0.12, -0.35, 0.05, -0.2, 0.18, -0.12);
      g.bezierCurveTo(0.35, -0.05, 0.3, 0.15, 0.15, 0.12);
      g.bezierCurveTo(0.25, 0.25, 0.12, 0.4, 0, 0.45);
      g.lineTo(0, -0.45); g.fill();
      g.beginPath(); g.ellipse(0.28, -0.22, 0.05, 0.11, 0.6, 0, 6.3); g.fill();
      g.beginPath(); g.ellipse(0.3, 0.3, 0.04, 0.08, -0.6, 0, 6.3); g.fill();
      g.restore();
    }
    g.fillStyle = hex(b); g.beginPath(); g.ellipse(0, 0, 0.04 * s, 0.1 * s, 0, 0, 6.3); g.fill();
  };
  for (let gy = 0; gy < n; gy++) {
    for (let gx = 0; gx < n; gx++) {
      wrapDraw(ctx, S, gx * cell + cell / 2, gy * cell + cell / 2, cell, (g) => motif(g, cell * 0.9));
      wrapDraw(ctx, S, gx * cell, gy * cell, cell, (g) => motif(g, cell * 0.45));
    }
  }
  return c;
}

// Botanische Blätterranken (gut auf dunklem Grund)
export function botanical(S, { bg: b, leaf, accent, seed = 21, n = 18 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r(), y = r(), rot = r() * 6.28, len = 0.08 + r() * 0.07, col = r() < 0.75 ? leaf : accent;
    wrapDraw(ctx, S, x, y, 0.2, (g) => {
      g.rotate(rot);
      g.strokeStyle = hex(col); g.lineWidth = 0.004;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.3, -len * 0.5, 0, -len * 1.2); g.stroke();
      g.fillStyle = hex(col);
      for (let k = 1; k <= 5; k++) {
        const t = k / 6, py = -len * 1.2 * t, px = len * 0.3 * 2 * t * (1 - t);
        for (const s of [1, -1]) {
          g.save(); g.translate(px, py); g.rotate(s * 0.9);
          g.beginPath(); g.ellipse(0, -len * 0.12, len * 0.06, len * 0.15, 0, 0, 6.3); g.fill();
          g.restore();
        }
      }
    });
  }
  return c;
}

// Art-Déco-Fächer (Schuppen)
export function artdeco(S, { bg: b, fg, n = 6 }) {
  const c = bg(S, b, 15), ctx = c.getContext('2d');
  const s = 1 / n;
  ctx.lineWidth = Math.max(1, S / 300);
  for (let row = -1; row <= 2 * n; row++) {
    for (let col = -1; col <= n; col++) {
      const x = (col + (Math.abs(row) % 2) * 0.5) * s, y = row * s * 0.5;
      ctx.save(); ctx.translate(x * S, y * S); ctx.scale(S, S);
      ctx.fillStyle = hex(b); ctx.strokeStyle = hex(fg); ctx.lineWidth = 0.003;
      ctx.beginPath(); ctx.arc(0, s * 0.5, s * 0.5, Math.PI, 0); ctx.fill(); ctx.stroke();
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.arc(0, s * 0.5, s * 0.5 * (1 - k * 0.22), Math.PI, 0); ctx.stroke(); }
      for (let k = 1; k < 6; k++) {
        const a = Math.PI + (k / 6) * Math.PI;
        ctx.beginPath(); ctx.moveTo(0, s * 0.5); ctx.lineTo(Math.cos(a) * s * 0.5, s * 0.5 + Math.sin(a) * s * 0.5); ctx.stroke();
      }
      ctx.restore();
    }
  }
  return c;
}

// Spalier / Vierpass-Gitter
export function trellis(S, { bg: b, fg, n = 4 }) {
  const c = bg(S, b, 16), ctx = c.getContext('2d');
  const s = 1 / n;
  for (let gy = 0; gy <= n; gy++) {
    for (let gx = 0; gx <= n; gx++) {
      ctx.save(); ctx.translate(gx * s * S, gy * s * S); ctx.scale(S, S);
      ctx.strokeStyle = hex(fg); ctx.lineWidth = s * 0.06;
      for (const [dx, dy] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
        ctx.beginPath(); ctx.arc(dx * s, dy * s, s * 0.25, 0, 6.3); ctx.stroke();
      }
      ctx.restore();
    }
  }
  return c;
}

// Toile de Jouy (vereinfachte Szenen in Linienzeichnung)
export function toile(S, { bg: b, fg, seed = 18 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d'), r = rng(seed);
  const scene = (g, kind) => {
    g.strokeStyle = hex(fg); g.fillStyle = hex(fg); g.lineWidth = 0.004;
    if (kind === 0) {           // Baum mit Bank
      g.beginPath(); g.moveTo(0, 0.1); g.lineTo(0, -0.02); g.stroke();
      for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(Math.cos(k) * 0.04, -0.06 + Math.sin(k * 2) * 0.03, 0.035, 0, 6.3); g.stroke(); }
      g.beginPath(); g.moveTo(0.05, 0.1); g.lineTo(0.12, 0.1); g.moveTo(0.05, 0.08); g.lineTo(0.12, 0.08); g.stroke();
    } else if (kind === 1) {    // Pavillon
      g.beginPath(); g.moveTo(-0.07, 0.08); g.lineTo(0.07, 0.08); g.moveTo(-0.06, 0.08); g.lineTo(-0.06, 0);
      g.moveTo(0.06, 0.08); g.lineTo(0.06, 0); g.moveTo(-0.08, 0); g.quadraticCurveTo(0, -0.1, 0.08, 0); g.closePath(); g.stroke();
    } else {                    // Vogel auf Zweig
      g.beginPath(); g.moveTo(-0.08, 0.04); g.quadraticCurveTo(0, 0.0, 0.09, 0.05); g.stroke();
      g.beginPath(); g.ellipse(0, 0, 0.03, 0.018, -0.3, 0, 6.3); g.fill();
      g.beginPath(); g.moveTo(-0.02, -0.005); g.lineTo(-0.06, -0.03); g.lineTo(-0.035, 0.0); g.fill();
    }
  };
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
    const x = (gx + (gy % 2) * 0.5) / 3 + (r() - 0.5) * 0.05, y = gy / 3 + 0.15;
    wrapDraw(ctx, S, x % 1, y, 0.15, (g) => scene(g, (gx + gy) % 3));
  }
  return c;
}

// Streublümchen (ditsy)
export function ditsy(S, { bg: b, colors, n = 70, seed = 19 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r(), y = r(), s = 0.008 + r() * 0.006, col = colors[i % colors.length];
    wrapDraw(ctx, S, x, y, 0.03, (g) => {
      g.fillStyle = hex(col);
      for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.beginPath(); g.arc(Math.cos(a) * s, Math.sin(a) * s, s * 0.75, 0, 6.3); g.fill(); }
      g.fillStyle = '#f6e7a1'; g.beginPath(); g.arc(0, 0, s * 0.45, 0, 6.3); g.fill();
    });
  }
  return c;
}

// ================================================================ TEPPICHE (ganze Teppichfläche, nicht gekachelt)
// aspect = Tiefe/Breite des Teppichs → Canvas S × S·aspect (kein Verzerren auf länglichen Teppichen)

function rugCanvas(S, aspect = 1) {
  const c = document.createElement('canvas');
  c.width = S; c.height = Math.round(S * aspect);
  return c;
}
// Wollstruktur + Abnutzung (Pixel-Durchgang)
function wool(ctx, W, H, amount, seed, fade = 0, tint = null) {
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H;
      // Grundton etwas abgedunkelt (Flor schluckt Licht), dazu Wolken und Fasern
      let k = 0.86 + (fbm(u, v, 6, 6, 3, seed) - 0.5) * amount * 2 + (hash(x, y, seed) - 0.5) * amount * 0.7;
      k *= 0.96 + 0.04 * ((x + y) % 2);
      const i = (y * W + x) * 4;
      let r = d[i] * k, g = d[i + 1] * k, b = d[i + 2] * k;
      if (fade) { const f = Math.max(0, fbm(u, v, 3, 3, 4, seed + 7) - 0.45) * fade * 2.2; r += (236 - r) * f; g += (228 - g) * f; b += (214 - b) * f; }
      if (tint) { const m = (r + g + b) / 3; r = m * tint[0] / 160; g = m * tint[1] / 160; b = m * tint[2] / 160; }
      d[i] = r; d[i + 1] = g; d[i + 2] = b;
    }
  }
  ctx.putImageData(img, 0, 0);
}
function rosetteAt(ctx, x, y, r, petal, center, n = 8) {
  ctx.fillStyle = hex(petal);
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.45, r * 0.25, a, 0, 6.3); ctx.fill(); }
  ctx.fillStyle = hex(center); ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, 6.3); ctx.fill();
}
// gelappte Form (Medaillon)
function lobed(ctx, x, y, rx, ry, lobes, depth, col) {
  ctx.fillStyle = hex(col); ctx.beginPath();
  for (let k = 0; k <= 96; k++) { const a = (k / 96) * Math.PI * 2, rr = 1 - depth * (0.5 + 0.5 * Math.cos(a * lobes)); ctx.lineTo(x + Math.cos(a) * rx * rr, y + Math.sin(a) * ry * rr); }
  ctx.fill();
}
// Bordüre: Motiv entlang des Rechteckrings (inset … inset+bw)
function borderMotifs(ctx, W, H, inset, bw, step, draw) {
  const n = Math.max(4, Math.round((W - 2 * inset) / step)), m = Math.max(4, Math.round((H - 2 * inset) / step));
  for (let i = 0; i < n; i++) { const x = inset + (i + 0.5) * (W - 2 * inset) / n; draw(x, inset + bw / 2, 0); draw(x, H - inset - bw / 2, Math.PI); }
  for (let j = 0; j < m; j++) { const y = inset + (j + 0.5) * (H - 2 * inset) / m; draw(inset + bw / 2, y, -Math.PI / 2); draw(W - inset - bw / 2, y, Math.PI / 2); }
}

export function persianRug(S, { field, border, accent, ink, seed = 23, aspect = 1, fade = 0, tint = null }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, H = c.height, u = W / 100;
  ctx.fillStyle = hex(border); ctx.fillRect(0, 0, W, H);
  const rect = (i, col) => { ctx.fillStyle = hex(col); ctx.fillRect(i * u, i * u, W - 2 * i * u, H - 2 * i * u); };
  rect(2.5, ink); rect(3.2, border); rect(14, ink); rect(14.8, accent); rect(15.6, ink); rect(16.3, field);
  // Hauptbordüre: Rosetten mit Ranken
  borderMotifs(ctx, W, H, 3.2 * u, 10.8 * u, 9 * u, (x, y, rot) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.strokeStyle = hex(accent); ctx.lineWidth = u * 0.6; ctx.beginPath(); ctx.moveTo(-4.5 * u, 2 * u); ctx.quadraticCurveTo(-2.2 * u, -3 * u, 0, 0); ctx.quadraticCurveTo(2.2 * u, 3 * u, 4.5 * u, -2 * u); ctx.stroke();
    rosetteAt(ctx, 0, 0, 3 * u, accent, ink, 8);
    ctx.fillStyle = hex(field); ctx.beginPath(); ctx.ellipse(-3.4 * u, -2 * u, 1.3 * u, 0.6 * u, 0.6, 0, 6.3); ctx.ellipse(3.4 * u, 2 * u, 1.3 * u, 0.6 * u, 0.6, 0, 6.3); ctx.fill();
    ctx.restore();
  });
  // Wächterstreifen mit Punkten
  ctx.fillStyle = hex(accent);
  borderMotifs(ctx, W, H, 1, 3 * u, 2.2 * u, (x, y) => { ctx.beginPath(); ctx.arc(x, y, u * 0.55, 0, 6.3); ctx.fill(); });
  // Feld: Gitter aus kleinen Blüten
  const r = rng(seed), fx0 = 17 * u, fy0 = 17 * u, fw = W - 34 * u, fh = H - 34 * u;
  ctx.globalAlpha = 0.55;
  const step = 6 * u;
  for (let y = fy0 + step / 2; y < fy0 + fh; y += step) for (let x = fx0 + step / 2 + ((Math.round((y - fy0) / step) % 2) * step / 2); x < fx0 + fw; x += step) {
    rosetteAt(ctx, x, y, 1.4 * u, r() < 0.5 ? accent : border, ink, 4);
  }
  ctx.globalAlpha = 1;
  // Mittelmedaillon mit Anhängern
  const cx = W / 2, cy = H / 2, mr = Math.min(fw, fh) * 0.34;
  for (const s of [-1, 1]) { lobed(ctx, cx, cy + s * mr * 1.05 * aspect, mr * 0.28, mr * 0.22, 6, 0.2, ink); lobed(ctx, cx, cy + s * mr * 1.05 * aspect, mr * 0.2, mr * 0.15, 6, 0.2, accent); }
  lobed(ctx, cx, cy, mr * 1.02, mr * 1.02 * Math.min(1.5, aspect), 12, 0.12, ink);
  lobed(ctx, cx, cy, mr * 0.95, mr * 0.95 * Math.min(1.5, aspect), 12, 0.12, border);
  lobed(ctx, cx, cy, mr * 0.72, mr * 0.72 * Math.min(1.5, aspect), 8, 0.15, field);
  lobed(ctx, cx, cy, mr * 0.5, mr * 0.5 * Math.min(1.5, aspect), 8, 0.18, accent);
  lobed(ctx, cx, cy, mr * 0.28, mr * 0.28 * Math.min(1.5, aspect), 8, 0.2, ink);
  rosetteAt(ctx, cx, cy, mr * 0.18, field, accent, 8);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; rosetteAt(ctx, cx + Math.cos(a) * mr * 0.62, cy + Math.sin(a) * mr * 0.62 * Math.min(1.5, aspect), mr * 0.08, ink, accent, 6); }
  // Eckzwickel (Viertelmedaillons)
  for (const [x, y] of [[fx0, fy0], [fx0 + fw, fy0], [fx0, fy0 + fh], [fx0 + fw, fy0 + fh]]) {
    ctx.save(); ctx.beginPath(); ctx.rect(fx0, fy0, fw, fh); ctx.clip();
    lobed(ctx, x, y, mr * 0.62, mr * 0.62, 10, 0.12, ink); lobed(ctx, x, y, mr * 0.55, mr * 0.55, 10, 0.12, border); lobed(ctx, x, y, mr * 0.3, mr * 0.3, 8, 0.15, accent);
    ctx.restore();
  }
  wool(ctx, W, H, 0.09, seed, fade, tint);
  return c;
}

// Aubusson: helles Feld, Rosenkranz-Medaillon, Rosengirlanden-Bordüre
export function floralRug(S, { field, border, rose, rose2, leaf, line, seed = 31, aspect = 1 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, H = c.height, u = W / 100;
  ctx.fillStyle = hex(border); ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = hex(field); ctx.fillRect(12 * u, 12 * u, W - 24 * u, H - 24 * u);
  ctx.strokeStyle = hex(line); ctx.lineWidth = u * 0.6;
  for (const i of [2, 11, 13]) ctx.strokeRect(i * u, i * u, W - 2 * i * u, H - 2 * i * u);
  const rose3 = (x, y, rr, col) => { ctx.fillStyle = hex(col); ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.3); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = rr * 0.18; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x + rr * 0.1, y - rr * 0.05, rr * (0.75 - k * 0.22), 0.3 + k, 3.6 + k); ctx.stroke(); } };
  const lf = (x, y, a, l) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = hex(leaf); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * 0.4, -l * 0.35, l, 0); ctx.quadraticCurveTo(l * 0.4, l * 0.35, 0, 0); ctx.fill(); ctx.restore(); };
  // Girlande in der Bordüre
  borderMotifs(ctx, W, H, 2 * u, 9 * u, 8 * u, (x, y, rot) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    lf(-1.5 * u, 0, 2.6, 3.5 * u); lf(1.5 * u, 0, 0.4, 3.5 * u); lf(0, 1.2 * u, 1.4, 3 * u);
    rose3(0, 0, 2.1 * u, rose); rose3(-3 * u, -1.2 * u, 1.2 * u, rose2);
    ctx.restore();
  });
  // Ranken-Ornamente im Feld
  ctx.strokeStyle = hex(line); ctx.lineWidth = u * 0.5; ctx.globalAlpha = 0.7;
  const cx = W / 2, cy = H / 2;
  for (let k = 0; k < 4; k++) { ctx.save(); ctx.translate(cx, cy); ctx.scale(k % 2 ? -1 : 1, k > 1 ? -1 : 1); ctx.beginPath(); ctx.moveTo(18 * u, 0); ctx.bezierCurveTo(26 * u, -8 * u, 34 * u, -2 * u, 30 * u, 6 * u); ctx.moveTo(0, 18 * u * aspect); ctx.bezierCurveTo(-8 * u, 26 * u * aspect, -2 * u, 32 * u * aspect, 6 * u, 30 * u * aspect); ctx.stroke(); ctx.restore(); }
  ctx.globalAlpha = 1;
  // Streublüten im Feld (nicht im Medaillon)
  const R = 15 * u, Ry = R * Math.min(1.4, aspect), r = rng(seed);
  for (let y = 20 * u; y < H - 20 * u; y += 9 * u) for (let x = 20 * u + ((Math.round(y / (9 * u)) % 2) * 4.5 * u); x < W - 20 * u; x += 9 * u) {
    if (((x - cx) / (R * 1.5)) ** 2 + ((y - cy) / (Ry * 1.5)) ** 2 < 1) continue;
    lf(x, y, r() * 6.3, 2.2 * u); lf(x, y, r() * 6.3, 2 * u); rose3(x, y, 0.9 * u, r() < 0.5 ? rose : rose2);
  }
  // Rosenkranz in der Mitte
  for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2; lf(cx + Math.cos(a) * R, cy + Math.sin(a) * Ry, a + 1.6 + (r() - 0.5), 4 * u); }
  for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2 + 0.2; rose3(cx + Math.cos(a) * R, cy + Math.sin(a) * Ry, (1.8 + r() * 0.8) * u, k % 3 ? rose : rose2); }
  rose3(cx, cy, 3 * u, rose); for (let k = 0; k < 5; k++) { const a = k * 1.256; lf(cx + Math.cos(a) * 3 * u, cy + Math.sin(a) * 3 * u, a, 3.5 * u); }
  // Eckbouquets
  for (const [x, y] of [[20 * u, 20 * u], [W - 20 * u, 20 * u], [20 * u, H - 20 * u], [W - 20 * u, H - 20 * u]]) { lf(x, y, Math.atan2(cy - y, cx - x), 4 * u); lf(x, y, Math.atan2(cy - y, cx - x) + 1.2, 3 * u); rose3(x, y, 2 * u, rose2); }
  wool(ctx, W, H, 0.06, seed);
  return c;
}

// Stufenraute (Kelim-Motiv)
function stepped(ctx, cx, cy, rx, ry, st) {
  const pts = [];
  for (let i = 0; i <= 2 * st; i++) { const x = -rx + i * rx / st, y = -ry * (1 - Math.abs(x) / rx); if (i) pts.push([x, pts[pts.length - 1][1]]); pts.push([x, y]); }
  ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(cx + x, cy + y) : ctx.moveTo(cx + x, cy + y)));
  for (let k = pts.length - 1; k >= 0; k--) ctx.lineTo(cx + pts[k][0], cy - pts[k][1]);
  ctx.fill();
}
// Kelim: Querbänder mit Stufenrauten
export function kilimRug(S, { colors, bg, seed = 41, aspect = 1 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, H = c.height;
  ctx.fillStyle = hex(bg); ctx.fillRect(0, 0, W, H);
  const r = rng(seed), bands = Math.round(7 * aspect) | 1, bh = H / bands;
  for (let b = 0; b < bands; b++) {
    const y0 = b * bh, col = colors[b % colors.length], col2 = colors[(b + 2) % colors.length];
    ctx.fillStyle = hex(col); ctx.fillRect(0, y0, W, bh * 0.12); ctx.fillRect(0, y0 + bh * 0.88, W, bh * 0.12);
    const n = 5, dw = W / n;
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) * dw, cy = y0 + bh / 2, sx = dw * 0.42, sy = bh * 0.32;
      for (let s = 4; s > 0; s--) { ctx.fillStyle = hex(s % 2 ? col : col2); stepped(ctx, cx, cy, sx * s / 4, sy * s / 4, s + 1); }
      ctx.fillStyle = hex(bg); ctx.fillRect(cx - dw * 0.04, cy - bh * 0.05, dw * 0.08, bh * 0.1);
    }
    ctx.fillStyle = hex(col2); for (let i = 0; i < 40; i++) ctx.fillRect((i + 0.5) * W / 40 - 2, y0 + bh * 0.15, 4, bh * 0.04);
  }
  wool(ctx, W, H, 0.07, seed);
  return c;
}

// Flachgewebe mit Streifen
export function stripeRug(S, { colors, bg, seed = 43, aspect = 1 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, H = c.height;
  ctx.fillStyle = hex(bg); ctx.fillRect(0, 0, W, H);
  const r = rng(seed);
  let y = H * 0.06;
  while (y < H * 0.94) {
    const h = H * (0.008 + r() * 0.03), col = colors[Math.floor(r() * colors.length)];
    if (r() < 0.6) { ctx.fillStyle = hex(col); ctx.fillRect(0, y, W, h); }
    if (r() < 0.25) { ctx.fillStyle = hex(col); for (let x = 0; x < W; x += W / 30) ctx.fillRect(x, y + h + 2, W / 60, H * 0.006); }
    y += h + H * (0.01 + r() * 0.04);
  }
  wool(ctx, W, H, 0.06, seed);
  return c;
}

// runder Blütenteppich: konzentrische Ringe mit Blütenkranz
export function roundFloralRug(S, { field, ring, rose, leaf, line, seed = 45 }) {
  const c = rugCanvas(S, 1), ctx = c.getContext('2d'), W = S, cx = W / 2, u = W / 100;
  ctx.fillStyle = hex(field); ctx.fillRect(0, 0, W, W);
  const circle = (r, col) => { ctx.fillStyle = hex(col); ctx.beginPath(); ctx.arc(cx, cx, r * u, 0, 6.3); ctx.fill(); };
  circle(50, ring); circle(46, field); circle(44.5, line); circle(44, field); circle(22, ring); circle(20, field);
  const r = rng(seed);
  for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; ctx.save(); ctx.translate(cx + Math.cos(a) * 33 * u, cx + Math.sin(a) * 33 * u); ctx.rotate(a); ctx.fillStyle = hex(leaf); ctx.beginPath(); ctx.ellipse(0, 3 * u, 1.4 * u, 3.5 * u, 0.5, 0, 6.3); ctx.ellipse(0, -3 * u, 1.4 * u, 3.5 * u, -0.5, 0, 6.3); ctx.fill(); ctx.restore(); }
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + 0.1; rosetteAt(ctx, cx + Math.cos(a) * 33 * u, cx + Math.sin(a) * 33 * u, 3.6 * u, k % 2 ? rose : ring, line, 6); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; rosetteAt(ctx, cx + Math.cos(a) * 12 * u, cx + Math.sin(a) * 12 * u, 3 * u, rose, field, 5); }
  rosetteAt(ctx, cx, cx, 6 * u, ring, rose, 10);
  for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; ctx.fillStyle = hex(rose); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 48 * u, cx + Math.sin(a) * 48 * u, 0.9 * u, 0, 6.3); ctx.fill(); }
  wool(ctx, W, W, 0.07, seed);
  return c;
}

// geflochtene Jute (rund): Spiralwülste
export function juteRug(S, { color, seed = 47 }) {
  const c = rugCanvas(S, 1), ctx = c.getContext('2d'), img = ctx.createImageData(S, S), d = img.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x / S - 0.5, dy = y / S - 0.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const ring = r * 46 + a / (Math.PI * 2), f = ring - Math.floor(ring), braid = ((a * r * 120 + f * 2) % 1 + 1) % 1;
    let k = 0.7 + 0.32 * Math.sin(f * Math.PI) - (braid < 0.15 ? 0.1 : 0) + (hash(x, y, seed) - 0.5) * 0.12;
    const i = (y * S + x) * 4;
    d[i] = color[0] * k; d[i + 1] = color[1] * k; d[i + 2] = color[2] * k; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// Beni Ourain: cremefarbene Wolle mit unregelmäßigem Rautengitter
export function berberRug(S, { field, ink, aspect = 1, seed = 5 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, H = c.height;
  ctx.fillStyle = hex(field); ctx.fillRect(0, 0, W, H);
  const r = rng(seed), n = 4, m = Math.round(5 * aspect), dw = W / n, dh = H / m;
  ctx.strokeStyle = hex(ink); ctx.lineCap = 'round';
  const wob = () => (r() - 0.5) * dw * 0.08;
  for (let k = -m; k <= n + m; k++) {
    for (const s of [-1, 1]) {
      ctx.lineWidth = W * (0.008 + r() * 0.006); ctx.beginPath();
      for (let t = 0; t <= m; t++) { const x = (k + s * t) * dw + wob(), y = t * dh + wob(); if (t) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (r() < 0.35) { ctx.fillStyle = hex(ink); const x = (i + 0.5) * dw, y = (j + 0.5) * dh; ctx.beginPath(); ctx.moveTo(x, y - dh * 0.12); ctx.lineTo(x + dw * 0.08, y); ctx.lineTo(x, y + dh * 0.12); ctx.lineTo(x - dw * 0.08, y); ctx.fill(); }
  wool(ctx, W, H, 0.14, seed);
  return c;
}

export function plainRug(S, { color, border = null, aspect = 1 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, H = c.height;
  ctx.fillStyle = hex(color); ctx.fillRect(0, 0, W, H);
  if (border) { ctx.strokeStyle = hex(border); ctx.lineWidth = W * 0.025; ctx.strokeRect(W * 0.06, W * 0.06, W - W * 0.12, H - W * 0.12); }
  wool(ctx, W, H, 0.12, 33);
  return c;
}

// Holzmaserung für Möbel (Furnier)
export function veneer(S, { tone, seed = 51 }) {
  return pixels(S, (u, v, o) => {
    const g = fbm(u, v, 2, 12, 4, seed);
    const ring = 0.5 + 0.5 * Math.sin((u * 10 + g * 6) * Math.PI);
    mul(o, tone, 0.78 + g * 0.18 + ring * 0.1);
  });
}

// Marmor (Tischplatten)
export function marble(S, { base, vein }) {
  return pixels(S, (u, v, o) => {
    const w = fbm(u, v, 3, 3, 5, 61);
    const t = Math.pow(Math.abs(Math.sin((u * 3 + v * 2 + w * 5) * Math.PI)), 0.1);
    const c = mix(vein, base, t);
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
  });
}

// Stoff mit feiner Webstruktur
export function fabric(S, { color, seed = 71 }) {
  return pixels(S, (u, v, o) => {
    const w = 0.94 + 0.06 * ((Math.floor(u * S / 2) + Math.floor(v * S / 2)) % 2);
    mul(o, color, w * (0.95 + fbm(u, v, 16, 16, 3, seed) * 0.1));
  });
}

// Bouclé: kleine Schlingen (helle Knötchen mit Schatten)
export function boucle(S, { color, seed = 73 }) {
  return pixels(S, (u, v, o) => {
    const n = vnoise(u, v, 40, 40, seed), m = vnoise(u, v, 80, 80, seed + 1);
    const loops = Math.pow(Math.max(0, n * 0.6 + m * 0.6 - 0.35), 0.8);
    mul(o, color, 0.8 + loops * 0.32);
  });
}

// Cord: senkrechte Rippen
export function cord(S, { color, n = 16, seed = 74 }) {
  return pixels(S, (u, v, o) => {
    const r = Math.sin(u * n * Math.PI * 2) * 0.5 + 0.5;
    mul(o, color, 0.76 + Math.pow(r, 0.6) * 0.26 + (vnoise(u, v, 96, 96, seed) - 0.5) * 0.06);
  });
}

// Tweed / Fischgrat-Wolle: melierte Fasern
export function tweed(S, { color, seed = 75 }) {
  return pixels(S, (u, v, o) => {
    const h = hash(Math.floor(u * S), Math.floor(v * S), seed);
    const diag = ((Math.floor(u * 32) % 2 ? 1 : -1) * (u + v) * 64) % 1;
    let k = 0.82 + Math.abs(diag) * 0.14 + (h - 0.5) * 0.26;
    const fleck = h > 0.97 ? 1.35 : h < 0.03 ? 0.6 : 1;
    mul(o, color, k * fleck);
  });
}

// Strick: Maschenreihen (V-Form) mit Zopfmuster
export function knit(S, { color, seed = 77 }) {
  return pixels(S, (u, v, o) => {
    const col = Math.floor(u * 16), fx = u * 16 - col, row = v * 24, fy = row - Math.floor(row);
    const vshape = Math.abs(fx - 0.5) * 2;                        // Masche als V
    let k = 0.8 + 0.22 * Math.sin((fy + vshape * 0.5) * Math.PI);
    if (col % 6 === 0 || col % 6 === 5) k *= 0.82;                // Rinnen neben dem Zopf
    else if (col % 6 >= 2 && col % 6 <= 3) k *= 1 + 0.08 * Math.sin((v * 6 + (col % 2) * 0.5) * Math.PI * 2);
    mul(o, color, k * (0.97 + vnoise(u, v, 64, 64, seed) * 0.06));
  });
}

// Seegras / Jute: gedrehte Wülste (waagerecht)
export function coil(S, { color, n = 14, seed = 78 }) {
  return pixels(S, (u, v, o) => {
    const r = v * n, f = r - Math.floor(r), twist = ((u * 24 + f * 1.4) % 1);
    let k = 0.72 + 0.3 * Math.sin(f * Math.PI) + (twist < 0.12 ? -0.12 : 0);
    k *= 0.94 + (hash(Math.floor(u * S), Math.floor(r), seed) - 0.5) * 0.12;
    mul(o, color, k);
  });
}

// gesprenkeltes Steingut
export function speckle(S, { color, seed = 76 }) {
  const c = pixels(S, (u, v, o) => mul(o, color, 0.96 + vnoise(u, v, 16, 16, seed) * 0.06));
  const ctx = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < S * 1.2; i++) {
    ctx.fillStyle = r() < 0.8 ? 'rgba(60,46,36,0.75)' : 'rgba(150,110,80,0.6)';
    ctx.beginPath(); ctx.arc(r() * S, r() * S, (0.4 + r() * 1.1) * S / 128, 0, 6.3); ctx.fill();
  }
  return c;
}

// ================================================================ STOFFMUSTER (Polster & Kissen) – alle nahtlos, Koordinaten 0..1
// Streumuster: n Motive zufällig (aber gleichmäßig per Gitter + Versatz) verteilt
function scatter(ctx, S, n, seed, margin, draw) {
  const r = rng(seed), k = Math.ceil(Math.sqrt(n)), cell = 1 / k;
  for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
    const x = ((i + 0.5 + (j % 2) * 0.5) * cell + (r() - 0.5) * cell * 0.5 + 1) % 1, y = ((j + 0.5) * cell + (r() - 0.5) * cell * 0.5 + 1) % 1;
    const a = r(), b = r(), c = r();
    wrapDraw(ctx, S, x, y, margin, (g) => draw(g, a, b, c, i + j * k));
  }
}
const H = (c) => hex(c);

// Paisley: Tropfen mit eingerollter Spitze, Innenornament
export function paisley(S, { bg: b, fg, accent, dot = null, n = 9, seed = 81 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.14, (g, a, bb, cc, idx) => {
    g.rotate(a * 6.28); const s = 0.055 + bb * 0.02; g.scale(s, s);
    const drop = (k) => { g.beginPath(); g.moveTo(0, 1.1 * k); g.bezierCurveTo(1.1 * k, 1.0 * k, 1.0 * k, -0.6 * k, 0.1 * k, -0.9 * k); g.bezierCurveTo(-0.3 * k, -1.05 * k, -0.75 * k, -1.2 * k, -0.6 * k, -1.6 * k); g.bezierCurveTo(-1.2 * k, -0.9 * k, -1.1 * k, 0.9 * k, 0, 1.1 * k); g.fill(); };
    g.fillStyle = H(fg); drop(1); g.fillStyle = H(b); drop(0.78); g.fillStyle = H(accent); drop(0.62); g.fillStyle = H(b); drop(0.3);
    g.fillStyle = H(dot || fg);
    for (let k = 0; k < 9; k++) { const t = k / 9 * 6.28; g.beginPath(); g.arc(Math.cos(t) * 1.25, 0.15 + Math.sin(t) * 1.3, 0.09, 0, 6.3); g.fill(); }
  });
  return c;
}
// Ikat: Rauten mit „ausgefransten“ Kanten (verschobene Zeilen)
export function ikat(S, { bg: b, colors, n = 3, seed = 82 }) {
  return pixels(S, (u, v, o) => {
    const row = Math.floor(v * S / 3), jit = (hash(row, 0, seed) - 0.5) * 0.06;
    const X = (u + jit + 1) * n, Y = v * n, i = Math.floor(X), j = Math.floor(Y);
    const fx = X - i - 0.5, fy = Y - j - 0.5, d = Math.abs(fx) * 1.1 + Math.abs(fy) * 1.6;
    const col = colors[(i + j * 2) % colors.length];
    let cc = b;
    if (d < 0.62 && d > 0.45) cc = col; else if (d < 0.3 && d > 0.16) cc = colors[(i + j + 1) % colors.length]; else if (d < 0.08) cc = col;
    mul(o, cc, 0.95 + vnoise(u, v, 64, 128, seed) * 0.08);
  });
}
// Hahnentritt (klassisch, 8×8-Raster je Rapport)
const HT = ['11110001', '11110010', '11110100', '11111000', '00011111', '00101111', '01001111', '10001111'];
export function houndstooth(S, { bg: b, fg, n = 6 }) {
  return pixels(S, (u, v, o) => {
    const x = Math.floor(u * n * 8) % 8, y = Math.floor(v * n * 8) % 8;
    mul(o, HT[y][x] === '1' ? fg : b, 0.95 + vnoise(u, v, 128, 128, 7) * 0.08);
  });
}
// Fischgrat-Gewebe (Twill im Zickzack)
export function herringboneFabric(S, { a, b: c2, n = 10 }) {
  return pixels(S, (u, v, o) => {
    const col = Math.floor(u * n), dir = col % 2 ? 1 : -1, t = ((v * n * 4 + dir * u * n * 4) % 1 + 1) % 1;
    mul(o, mix(a, c2, t < 0.5 ? 0.15 : 0.85), 0.94 + vnoise(u, v, 128, 128, 9) * 0.1 - ((u * n) % 1 < 0.04 ? 0.08 : 0));
  });
}
// Leopard (dezent): unregelmäßige Rosetten
export function leopard(S, { bg: b, spot, ring, n = 20, seed = 84 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.06, (g, a, bb, cc) => {
    const s = 0.034 + bb * 0.016; g.rotate(a * 6.28);
    g.fillStyle = H(spot); g.beginPath(); g.ellipse(0, 0, s * 0.8, s * 0.6, 0, 0, 6.3); g.fill();
    g.fillStyle = H(ring);
    for (let k = 0; k < 5; k++) { if (k === Math.floor(cc * 5)) continue; const t = k / 5 * 6.28; g.beginPath(); g.ellipse(Math.cos(t) * s * 1.1, Math.sin(t) * s * 0.95, s * 0.42, s * 0.25, t + 1.4, 0, 6.3); g.fill(); }
  });
  return c;
}
// Jacquard: Ogee-Gitter mit Blütenmedaillon
export function jacquard(S, { bg: b, fg, accent = null, n = 3 }) {
  const c = bg(S, b, 85), ctx = c.getContext('2d'), s = 1 / n;
  ctx.lineWidth = s * 0.05 * S; ctx.strokeStyle = H(fg);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = i * s, y = j * s;
    ctx.save(); ctx.translate(x * S, y * S); ctx.scale(S, S); ctx.lineWidth = s * 0.05;
    ctx.beginPath(); ctx.moveTo(0, -s / 2); ctx.bezierCurveTo(s * 0.45, -s * 0.2, s * 0.05, s * 0.2, s / 2, s / 2); ctx.moveTo(0, -s / 2); ctx.bezierCurveTo(-s * 0.45, -s * 0.2, -s * 0.05, s * 0.2, -s / 2, s / 2); ctx.stroke();
    ctx.restore();
    for (const [dx, dy] of [[0.5, 0.5], [0, 0]]) {
      wrapDraw(ctx, S, ((i + dx) * s) % 1, ((j + dy) * s) % 1, s * 0.3, (g) => {
        g.fillStyle = H(dx ? accent || fg : fg);
        for (let k = 0; k < 6; k++) { const t = k / 6 * 6.28; g.beginPath(); g.ellipse(Math.cos(t) * s * 0.09, Math.sin(t) * s * 0.09, s * 0.07, s * 0.035, t, 0, 6.3); g.fill(); }
        g.fillStyle = H(b); g.beginPath(); g.arc(0, 0, s * 0.035, 0, 6.3); g.fill();
      });
    }
  }
  return c;
}
// Gobelin: dichte Rosen & Blätter auf dunklem Grund mit Stichstruktur
export function gobelin(S, { bg: b, roses, leaf, n = 12, seed = 86 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n * 2, seed + 1, 0.08, (g, a, bb) => { g.rotate(a * 6.28); g.fillStyle = H(leaf); for (const t of [0, 2.1, 4.2]) { g.beginPath(); g.ellipse(Math.cos(t) * 0.045, Math.sin(t) * 0.045, 0.048, 0.017, t, 0, 6.3); g.fill(); } });
  scatter(ctx, S, n, seed, 0.08, (g, a, bb, cc, idx) => {
    const r = 0.04 + bb * 0.022, col = roses[idx % roses.length];
    g.fillStyle = H(col); g.beginPath(); g.arc(0, 0, r, 0, 6.3); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = r * 0.16;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(r * 0.08, -r * 0.05, r * (0.78 - k * 0.24), 0.4 + k + a * 3, 3.7 + k + a * 3); g.stroke(); }
  });
  const img = ctx.getImageData(0, 0, S, S), d = img.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = ((x + y) % 3 === 0 ? 0.9 : 1) * (y % 2 ? 0.97 : 1.02), i = (y * S + x) * 4; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
  ctx.putImageData(img, 0, 0);
  return c;
}
// Sterne & Monde (Goth / Whimsy)
export function celestial(S, { bg: b, fg, accent = null, n = 14, seed = 87 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.06, (g, a, bb, cc, idx) => {
    g.fillStyle = H(idx % 3 === 0 ? accent || fg : fg);
    if (idx % 3 === 0) { const r = 0.053 + bb * 0.019; g.rotate(a * 6.28); g.beginPath(); g.arc(0, 0, r, 0, 6.3); g.arc(r * 0.45, -r * 0.2, r * 0.85, 0, 6.3, true); g.fill('evenodd'); }
    else { const r = 0.023 + bb * 0.023; g.rotate(a); g.beginPath(); for (let k = 0; k < 10; k++) { const t = k / 10 * 6.28 - 1.57, rr = k % 2 ? r * 0.42 : r; g.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); } g.fill(); }
    g.globalAlpha = 0.7; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(Math.cos(k * 2 + a * 9) * 0.05, Math.sin(k * 2 + a * 9) * 0.05, 0.003, 0, 6.3); g.fill(); }
  });
  return c;
}
// Fliegenpilze (Cottagecore)
export function mushrooms(S, { bg: b, cap, stem, dots, leaf = null, n = 12, seed = 88 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.07, (g, a, bb, cc, idx) => {
    const s = 0.067 + bb * 0.028; g.rotate((a - 0.5) * 0.5);
    if (leaf) { g.fillStyle = H(leaf); for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * s * 0.6, s * 0.95, s * 0.4, s * 0.12, sx * 0.4, 0, 6.3); g.fill(); } }
    g.fillStyle = H(stem); g.beginPath(); g.moveTo(-s * 0.2, s); g.quadraticCurveTo(-s * 0.15, s * 0.3, -s * 0.14, 0); g.lineTo(s * 0.14, 0); g.quadraticCurveTo(s * 0.15, s * 0.3, s * 0.2, s); g.fill();
    g.fillStyle = H(cap); g.beginPath(); g.ellipse(0, 0, s * 0.62, s * 0.45, 0, Math.PI, 0); g.fill();
    g.fillStyle = H(dots); for (const [dx, dy, r] of [[-0.3, -0.18, 0.07], [0.12, -0.3, 0.06], [0.33, -0.12, 0.055], [-0.05, -0.12, 0.05]]) { g.beginPath(); g.arc(dx * s, dy * s, r * s, 0, 6.3); g.fill(); }
  });
  return c;
}
// Feen: kleine Silhouetten mit Flügeln und Funkelpunkten
export function fairies(S, { bg: b, fg, wing, glow, n = 9, seed = 89 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n * 3, seed + 3, 0.02, (g, a, bb) => { g.fillStyle = H(glow); g.globalAlpha = 0.5 + bb * 0.5; g.beginPath(); g.arc(0, 0, 0.003 + a * 0.004, 0, 6.3); g.fill(); });
  scatter(ctx, S, n, seed, 0.08, (g, a, bb) => {
    const s = 0.11 + bb * 0.03; g.rotate((a - 0.5) * 0.8); g.scale(a < 0.5 ? -1 : 1, 1);
    g.fillStyle = H(wing); g.globalAlpha = 0.85;
    g.beginPath(); g.ellipse(-s * 0.32, -s * 0.35, s * 0.36, s * 0.18, -0.9, 0, 6.3); g.ellipse(-s * 0.3, -s * 0.05, s * 0.24, s * 0.12, -0.3, 0, 6.3); g.fill();
    g.globalAlpha = 1; g.fillStyle = H(fg);
    g.beginPath(); g.arc(0, -s * 0.52, s * 0.11, 0, 6.3); g.fill();                                  // Kopf
    g.beginPath(); g.moveTo(-s * 0.05, -s * 0.4); g.lineTo(s * 0.06, -s * 0.4); g.lineTo(s * 0.22, s * 0.12); g.lineTo(-s * 0.2, s * 0.12); g.fill();   // Kleid
    g.lineWidth = s * 0.05; g.strokeStyle = H(fg); g.beginPath(); g.moveTo(s * 0.04, -s * 0.33); g.lineTo(s * 0.3, -s * 0.5); g.moveTo(-s * 0.05, s * 0.12); g.lineTo(-s * 0.08, s * 0.32); g.moveTo(s * 0.06, s * 0.12); g.lineTo(s * 0.1, s * 0.3); g.stroke();
    g.fillStyle = H(glow); g.beginPath(); g.arc(s * 0.33, -s * 0.53, s * 0.06, 0, 6.3); g.fill();      // Zauberstab-Stern
  });
  return c;
}
// Chevron / Zickzack
export function chevron(S, { a, b: c2, n = 6, thin = false }) {
  return pixels(S, (u, v, o) => {
    const t = ((v * n + Math.abs(((u * n * 2) % 2) - 1) * 0.5) % 1 + 1) % 1;
    mul(o, (thin ? t < 0.22 : t < 0.5) ? a : c2, 0.96 + vnoise(u, v, 96, 96, 3) * 0.06);
  });
}
// Mid-Century „Atomic“: Bumerangs, Sternchen, Kreise
export function atomic(S, { bg: b, colors, n = 12, seed = 90 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.08, (g, a, bb, cc, idx) => {
    const col = colors[idx % colors.length]; g.rotate(a * 6.28); g.fillStyle = H(col); g.strokeStyle = H(col); g.lineWidth = 0.004;
    const kind = idx % 3, s = 0.075 + bb * 0.03;
    if (kind === 0) { g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 1.1, s, 0); g.quadraticCurveTo(s * 0.4, -s * 0.2, 0, -s * 0.35); g.quadraticCurveTo(-s * 0.4, -s * 0.2, -s, 0); g.fill(); }
    else if (kind === 1) { for (let k = 0; k < 8; k++) { const t = k / 8 * 6.28; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t) * s * 0.7, Math.sin(t) * s * 0.7); g.stroke(); g.beginPath(); g.arc(Math.cos(t) * s * 0.7, Math.sin(t) * s * 0.7, s * 0.07, 0, 6.3); g.fill(); } }
    else { g.beginPath(); g.ellipse(0, 0, s * 0.5, s * 0.3, 0, 0, 6.3); g.fill(); g.fillStyle = H(b); g.beginPath(); g.ellipse(s * 0.1, 0, s * 0.2, s * 0.12, 0, 0, 6.3); g.fill(); }
  });
  return c;
}
// Bienen mit zarten Waben
export function bees(S, { bg: b, body, stripe, wing, comb = null, n = 12, seed = 91 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  if (comb) { ctx.strokeStyle = H(comb); ctx.lineWidth = S / 300; const k = 8, s = 1 / k;
    for (let j = 0; j < k + 1; j++) for (let i = 0; i < k + 1; i++) { const x = (i + (j % 2) * 0.5) * s * S, y = j * s * S; ctx.beginPath(); for (let m = 0; m < 7; m++) { const t = m / 6 * 6.28 + 0.52; ctx.lineTo(x + Math.cos(t) * s * 0.55 * S, y + Math.sin(t) * s * 0.55 * S); } ctx.stroke(); } }
  scatter(ctx, S, n, seed, 0.05, (g, a, bb) => {
    const s = 0.034 + bb * 0.011; g.rotate(a * 6.28);
    g.fillStyle = H(wing); g.globalAlpha = 0.85; g.beginPath(); g.ellipse(-s * 0.4, -s * 0.8, s * 0.45, s * 0.7, -0.4, 0, 6.3); g.ellipse(s * 0.4, -s * 0.8, s * 0.45, s * 0.7, 0.4, 0, 6.3); g.fill(); g.globalAlpha = 1;
    g.fillStyle = H(body); g.beginPath(); g.ellipse(0, 0, s * 0.55, s, 0, 0, 6.3); g.fill();
    g.fillStyle = H(stripe); for (const y of [-0.3, 0.1, 0.5]) g.fillRect(-s * 0.55, y * s, s * 1.1, s * 0.2);
    g.beginPath(); g.arc(0, -s * 1.05, s * 0.32, 0, 6.3); g.fill();
  });
  return c;
}
// Früchte: Kirschen, Erdbeeren, Zitronen
export function fruits(S, { bg: b, kind = 'kirschen', fruit, leaf, accent = null, n = 12, seed = 92 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.07, (g, a, bb) => {
    const s = 0.057 + bb * 0.019; g.rotate((a - 0.5) * 1.6);
    if (kind === 'kirschen') {
      g.strokeStyle = H(leaf); g.lineWidth = s * 0.08; g.beginPath(); g.moveTo(-s * 0.5, s * 0.5); g.quadraticCurveTo(-s * 0.3, -s * 0.5, s * 0.1, -s * 0.9); g.moveTo(s * 0.5, s * 0.55); g.quadraticCurveTo(s * 0.4, -s * 0.3, s * 0.1, -s * 0.9); g.stroke();
      g.fillStyle = H(leaf); g.beginPath(); g.ellipse(s * 0.45, -s * 0.85, s * 0.4, s * 0.16, -0.4, 0, 6.3); g.fill();
      g.fillStyle = H(fruit); for (const sx of [-0.5, 0.5]) { g.beginPath(); g.arc(sx * s, s * 0.65, s * 0.32, 0, 6.3); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.45)'; for (const sx of [-0.5, 0.5]) { g.beginPath(); g.arc(sx * s - s * 0.1, s * 0.55, s * 0.08, 0, 6.3); g.fill(); }
    } else if (kind === 'erdbeeren') {
      g.fillStyle = H(fruit); g.beginPath(); g.moveTo(0, s * 0.7); g.bezierCurveTo(-s * 0.6, s * 0.2, -s * 0.5, -s * 0.4, 0, -s * 0.35); g.bezierCurveTo(s * 0.5, -s * 0.4, s * 0.6, s * 0.2, 0, s * 0.7); g.fill();
      g.fillStyle = H(accent || '#f6e27a'); for (let k = 0; k < 7; k++) g.fillRect((-0.25 + (k % 3) * 0.22) * s, (-0.1 + Math.floor(k / 3) * 0.25) * s, s * 0.06, s * 0.06);
      g.fillStyle = H(leaf); for (let k = 0; k < 5; k++) { const t = -1.57 + (k - 2) * 0.5; g.beginPath(); g.ellipse(Math.cos(t) * s * 0.18, -s * 0.38 + Math.sin(t) * s * 0.1, s * 0.18, s * 0.06, t, 0, 6.3); g.fill(); }
    } else {
      g.fillStyle = H(leaf); for (const t of [-0.6, 0.7]) { g.beginPath(); g.ellipse(Math.cos(t - 1.57) * s * 0.7, -s * 0.5 + Math.sin(t) * s * 0.2, s * 0.45, s * 0.17, t, 0, 6.3); g.fill(); }
      g.fillStyle = H(fruit); g.beginPath(); g.ellipse(0, 0, s * 0.6, s * 0.42, 0.2, 0, 6.3); g.fill(); g.beginPath(); g.arc(s * 0.6, s * 0.1, s * 0.1, 0, 6.3); g.fill();
      if (accent) { g.fillStyle = H(accent); g.beginPath(); g.arc(0.9 * s, -0.7 * s, s * 0.14, 0, 6.3); g.fill(); }
    }
  });
  return c;
}
// Farnwedel
export function ferns(S, { bg: b, leaf, leaf2 = null, n = 10, seed = 93 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.16, (g, a, bb, cc, idx) => {
    const L = 0.12 + bb * 0.05; g.rotate(a * 6.28); const col = H(idx % 2 && leaf2 ? leaf2 : leaf);
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 0.003; g.beginPath(); g.moveTo(0, L / 2); g.quadraticCurveTo(L * 0.1, 0, 0, -L / 2); g.stroke();
    for (let k = 1; k < 12; k++) { const t = k / 12, y = L / 2 - t * L, l = L * 0.22 * Math.sin(t * Math.PI) + 0.004; for (const sd of [-1, 1]) { g.save(); g.translate(L * 0.05 * Math.sin(t * 3), y); g.rotate(sd * 1.1); g.beginPath(); g.ellipse(0, -l / 2, l * 0.16, l / 2, 0, 0, 6.3); g.fill(); g.restore(); } }
  });
  return c;
}
// Nachtfalter (Goth)
export function moths(S, { bg: b, fg, accent, n = 10, seed = 94 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.07, (g, a, bb) => {
    const s = 0.056 + bb * 0.019; g.rotate((a - 0.5) * 0.9);
    for (const sx of [-1, 1]) { g.save(); g.scale(sx, 1);
      g.fillStyle = H(fg); g.beginPath(); g.moveTo(s * 0.05, -s * 0.15); g.bezierCurveTo(s * 0.6, -s * 0.8, s * 1.1, -s * 0.45, s * 0.95, -s * 0.05); g.bezierCurveTo(s * 0.8, s * 0.15, s * 0.4, s * 0.1, s * 0.05, s * 0.05); g.fill();
      g.beginPath(); g.moveTo(s * 0.05, s * 0.05); g.bezierCurveTo(s * 0.5, s * 0.2, s * 0.7, s * 0.5, s * 0.5, s * 0.7); g.bezierCurveTo(s * 0.3, s * 0.75, s * 0.12, s * 0.45, s * 0.05, s * 0.2); g.fill();
      g.fillStyle = H(accent); g.beginPath(); g.arc(s * 0.55, -s * 0.35, s * 0.11, 0, 6.3); g.fill();
      g.strokeStyle = H(fg); g.lineWidth = s * 0.04; g.beginPath(); g.moveTo(s * 0.02, -s * 0.3); g.quadraticCurveTo(s * 0.15, -s * 0.6, s * 0.3, -s * 0.65); g.stroke();
      g.restore(); }
    g.fillStyle = H(fg); g.beginPath(); g.ellipse(0, s * 0.1, s * 0.07, s * 0.4, 0, 0, 6.3); g.fill();
  });
  return c;
}
// Fledermäuse & kleine Monde
export function bats(S, { bg: b, fg, moon = null, n = 12, seed = 95 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.06, (g, a, bb, cc, idx) => {
    const s = 0.057 + bb * 0.023; g.rotate((a - 0.5) * 0.6);
    if (moon && idx % 4 === 0) { g.fillStyle = H(moon); g.beginPath(); g.arc(0, 0, s * 0.6, 0, 6.3); g.arc(s * 0.25, -s * 0.1, s * 0.5, 0, 6.3, true); g.fill('evenodd'); return; }
    g.fillStyle = H(fg); g.beginPath(); g.moveTo(0, -s * 0.1);
    g.quadraticCurveTo(s * 0.35, -s * 0.55, s, -s * 0.4); g.quadraticCurveTo(s * 0.86, -s * 0.05, s * 0.72, s * 0.08); g.quadraticCurveTo(s * 0.6, -s * 0.1, s * 0.46, s * 0.12);
    g.quadraticCurveTo(s * 0.32, -s * 0.04, s * 0.16, s * 0.2); g.lineTo(0, s * 0.3); g.lineTo(-s * 0.16, s * 0.2); g.quadraticCurveTo(-s * 0.32, -s * 0.04, -s * 0.46, s * 0.12);
    g.quadraticCurveTo(-s * 0.6, -s * 0.1, -s * 0.72, s * 0.08); g.quadraticCurveTo(-s * 0.86, -s * 0.05, -s, -s * 0.4); g.quadraticCurveTo(-s * 0.35, -s * 0.55, 0, -s * 0.1);
    g.fill(); g.beginPath(); g.ellipse(0, -s * 0.05, s * 0.12, s * 0.2, 0, 0, 6.3); g.fill();
    g.beginPath(); g.moveTo(-s * 0.1, -s * 0.2); g.lineTo(-s * 0.06, -s * 0.36); g.lineTo(-s * 0.01, -s * 0.22); g.moveTo(s * 0.1, -s * 0.2); g.lineTo(s * 0.06, -s * 0.36); g.lineTo(s * 0.01, -s * 0.22); g.fill();
  });
  return c;
}
// Schmetterlinge
export function butterflies(S, { bg: b, colors, body = [40, 34, 30], n = 10, seed = 96 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.06, (g, a, bb, cc, idx) => {
    const s = 0.054 + bb * 0.018; g.rotate((a - 0.5) * 1.2);
    const c1 = colors[idx % colors.length], c2 = colors[(idx + 1) % colors.length];
    for (const sx of [-1, 1]) { g.fillStyle = H(c1); g.beginPath(); g.ellipse(sx * s * 0.5, -s * 0.3, s * 0.5, s * 0.38, sx * 0.5, 0, 6.3); g.fill(); g.fillStyle = H(c2); g.beginPath(); g.ellipse(sx * s * 0.38, s * 0.3, s * 0.3, s * 0.25, -sx * 0.4, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(sx * s * 0.6, -s * 0.35, s * 0.1, 0, 6.3); g.fill(); }
    g.fillStyle = H(body); g.beginPath(); g.ellipse(0, 0, s * 0.06, s * 0.45, 0, 0, 6.3); g.fill();
  });
  return c;
}
// Herzchen
export function hearts(S, { bg: b, fg, n = 16, seed = 97 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.04, (g, a, bb) => {
    const s = 0.027 + bb * 0.015; g.rotate((a - 0.5) * 0.7); g.fillStyle = H(fg);
    g.beginPath(); g.moveTo(0, s * 0.9); g.bezierCurveTo(-s * 1.4, -s * 0.1, -s * 0.6, -s * 1.1, 0, -s * 0.4); g.bezierCurveTo(s * 0.6, -s * 1.1, s * 1.4, -s * 0.1, 0, s * 0.9); g.fill();
  });
  return c;
}
// Schachbrett (auch gewellt – Trendmuster)
export function checker(S, { a, b: c2, n = 4, wavy = 0 }) {
  return pixels(S, (u, v, o) => {
    const U = u + Math.sin(v * Math.PI * 2 * n) * wavy / n, V = v + Math.sin(u * Math.PI * 2 * n) * wavy / n;
    mul(o, (Math.floor(U * n * 2) + Math.floor(V * n * 2)) % 2 ? a : c2, 0.96 + vnoise(u, v, 96, 96, 5) * 0.06);
  });
}
// Inlett-/Matratzenstreifen
export function ticking(S, { bg: b, fg, n = 6 }) {
  return pixels(S, (u, v, o) => {
    const f = (u * n) % 1;
    const on = (f > 0.1 && f < 0.16) || (f > 0.2 && f < 0.36) || (f > 0.4 && f < 0.46);
    mul(o, on ? mix(b, fg, 0.92) : b, 0.95 + vnoise(u, v, 128, 32, 6) * 0.08);
  });
}
// Chintz: große Kohlrosen, dicht
export function chintz(S, { bg: b, rose, rose2, leaf, n = 7, seed = 98 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.16, (g, a, bb, cc, idx) => {
    g.rotate(a * 6.28); const r = 0.05 + bb * 0.025, col = idx % 2 ? rose : rose2;
    g.fillStyle = H(leaf); for (let k = 0; k < 5; k++) { const t = k / 5 * 6.28 + cc; g.beginPath(); g.ellipse(Math.cos(t) * r * 1.25, Math.sin(t) * r * 1.25, r * 0.7, r * 0.28, t, 0, 6.3); g.fill(); }
    for (let k = 0; k < 4; k++) { g.fillStyle = H(mix(col, [255, 255, 255], k * 0.12)); g.beginPath(); for (let m = 0; m < 9; m++) { const t = m / 9 * 6.28 + k, rr = r * (1 - k * 0.22) * (0.85 + 0.15 * Math.cos(m * 2.3)); g.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); } g.fill(); }
    g.strokeStyle = 'rgba(80,20,30,0.25)'; g.lineWidth = r * 0.06; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, 0, r * (0.7 - k * 0.2), k, k + 3.2); g.stroke(); }
  });
  return c;
}
// Ginkgoblätter
export function ginkgo(S, { bg: b, fg, fg2 = null, n = 14, seed = 99 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.06, (g, a, bb, cc, idx) => {
    const s = 0.06 + bb * 0.02; g.rotate(a * 6.28); g.fillStyle = H(idx % 2 && fg2 ? fg2 : fg);
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s, -Math.PI * 0.85, -Math.PI * 0.15); g.closePath(); g.fill();
    g.fillStyle = H(b); g.beginPath(); g.moveTo(0, -s * 0.2); g.lineTo(-s * 0.06, -s * 1.02); g.lineTo(s * 0.06, -s * 1.02); g.fill();
    g.strokeStyle = H(idx % 2 && fg2 ? fg2 : fg); g.lineWidth = s * 0.08; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s * 0.6); g.stroke();
  });
  return c;
}
// Ranken im Arts-and-Crafts-Stil (Weidenzweige mit Blüten)
export function willow(S, { bg: b, vine, flower, leaf2 = null, n = 5, seed = 100 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x0 = i / n, amp = 0.08 + r() * 0.05, ph = r() * 6.28;
    const pts = []; for (let k = 0; k <= 40; k++) { const t = k / 40; pts.push([x0 + Math.sin(t * Math.PI * 2 + ph) * amp, t]); }
    for (const dx of [-1, 0, 1]) {
      ctx.strokeStyle = H(vine); ctx.lineWidth = S * 0.006; ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo((x + dx) * S, y * S) : ctx.moveTo((x + dx) * S, y * S))); ctx.stroke();
    }
    for (let k = 0; k < 40; k += 2) {
      const [x, y] = pts[k], side = k % 4 ? 1 : -1;
      wrapDraw(ctx, S, (x + 1) % 1, y % 1, 0.06, (g) => {
        g.rotate(side * 0.9 + Math.cos((k / 40) * Math.PI * 2 + ph) * 0.5); g.fillStyle = H(k % 6 === 0 && leaf2 ? leaf2 : vine);
        g.beginPath(); g.ellipse(side * 0.018, 0, 0.022, 0.006, 0, 0, 6.3); g.fill();
      });
      if (k % 10 === 4) wrapDraw(ctx, S, (x + 1) % 1, y % 1, 0.05, (g) => { g.fillStyle = H(flower); for (let m = 0; m < 5; m++) { const t = m * 1.256; g.beginPath(); g.arc(Math.cos(t) * 0.012, Math.sin(t) * 0.012, 0.01, 0, 6.3); g.fill(); } g.fillStyle = '#f3dc8a'; g.beginPath(); g.arc(0, 0, 0.006, 0, 6.3); g.fill(); });
    }
  }
  return c;
}
// Schwedische Tulpen-Ornamente (Volkskunst)
export function folkTulips(S, { bg: b, petal, leaf, accent = null, n = 3 }) {
  const c = bg(S, b, 101), ctx = c.getContext('2d'), s = 1 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    wrapDraw(ctx, S, (i + (j % 2) * 0.5) * s % 1, (j + 0.5) * s, s, (g) => {
      const k = s * 0.42; g.strokeStyle = H(leaf); g.lineWidth = k * 0.05; g.beginPath(); g.moveTo(0, k); g.lineTo(0, -k * 0.2); g.stroke();
      g.fillStyle = H(leaf); for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * k * 0.3, k * 0.4, k * 0.32, k * 0.1, sx * -0.6, 0, 6.3); g.fill(); }
      g.fillStyle = H(petal); g.beginPath(); g.moveTo(-k * 0.35, -k * 0.2); g.lineTo(-k * 0.35, -k * 0.75); g.lineTo(-k * 0.15, -k * 0.5); g.lineTo(0, -k * 0.85); g.lineTo(k * 0.15, -k * 0.5); g.lineTo(k * 0.35, -k * 0.75); g.lineTo(k * 0.35, -k * 0.2); g.quadraticCurveTo(0, k * 0.05, -k * 0.35, -k * 0.2); g.fill();
      g.fillStyle = H(accent || b); g.beginPath(); g.arc(0, -k * 0.35, k * 0.08, 0, 6.3); g.fill();
      for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * k * 0.6, -k * 0.1, k * 0.06, 0, 6.3); g.fill(); }
    });
  }
  return c;
}
// Bayadère: bunte Streifen unterschiedlicher Breite
export function multiStripes(S, { colors, widths = null, vertical = true }) {
  const w = widths || colors.map((_, i) => 1 + (i % 3)), sum = w.reduce((a, x) => a + x, 0);
  return pixels(S, (u, v, o) => {
    let t = (vertical ? u : v) * sum, i = 0; while (t > w[i]) { t -= w[i]; i++; if (i >= w.length) { i = w.length - 1; break; } }
    mul(o, colors[i], 0.95 + vnoise(u, v, 96, 96, 8) * 0.08);
  });
}
// tropische Blätter (Monstera & Palme)
export function tropical(S, { bg: b, leaf, leaf2, n = 7, seed = 102 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.2, (g, a, bb, cc, idx) => {
    g.rotate(a * 6.28); const s = 0.117 + bb * 0.052;
    if (idx % 2) {
      g.fillStyle = H(leaf); g.beginPath(); g.moveTo(0, s * 0.5); g.bezierCurveTo(s * 0.7, s * 0.3, s * 0.75, -s * 0.7, 0, -s * 0.8); g.bezierCurveTo(-s * 0.75, -s * 0.7, -s * 0.7, s * 0.3, 0, s * 0.5); g.fill();
      g.fillStyle = H(b); for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * s * 0.12, -s * 0.5 + k * s * 0.25); g.lineTo(sd * s * 0.8, -s * 0.58 + k * s * 0.26); g.lineTo(sd * s * 0.8, -s * 0.5 + k * s * 0.26); g.fill(); }
      g.strokeStyle = H(leaf2); g.lineWidth = s * 0.04; g.beginPath(); g.moveTo(0, s * 0.6); g.lineTo(0, -s * 0.75); g.stroke();
    } else {
      g.strokeStyle = H(leaf2); g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(0, s * 0.6); g.lineTo(0, -s * 0.8); g.stroke(); g.fillStyle = H(leaf2);
      for (let k = 1; k < 13; k++) { const t = k / 13, y = s * 0.6 - t * s * 1.4, l = s * 0.55 * Math.sin(t * Math.PI) + s * 0.05; for (const sd of [-1, 1]) { g.save(); g.translate(0, y); g.rotate(sd * (1.9 - t * 0.6)); g.beginPath(); g.ellipse(0, -l / 2, l * 0.08, l / 2, 0, 0, 6.3); g.fill(); g.restore(); } }
    }
  });
  return c;
}
// Spitze (Goth / Romantik): Bogenkanten und Blütenrosetten
export function lace(S, { bg: b, fg, n = 4 }) {
  const c = bg(S, b, 103), ctx = c.getContext('2d'), s = 1 / n;
  ctx.strokeStyle = H(fg); ctx.fillStyle = H(fg);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    ctx.save(); ctx.translate((i + (j % 2) * 0.5) * s * S, j * s * S); ctx.scale(S, S); ctx.lineWidth = 0.0035;
    for (let k = 0; k < 8; k++) { const t = k / 8 * 6.28; ctx.beginPath(); ctx.ellipse(Math.cos(t) * s * 0.17, Math.sin(t) * s * 0.17, s * 0.09, s * 0.045, t, 0, 6.3); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, 0, s * 0.06, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, s * 0.33, 0, 6.3); ctx.stroke();
    for (let k = 0; k < 16; k++) { const t = k / 16 * 6.28; ctx.beginPath(); ctx.arc(Math.cos(t) * s * 0.36, Math.sin(t) * s * 0.36, s * 0.012, 0, 6.3); ctx.fill(); }
    ctx.restore();
  }
  return c;
}

// ================================================================ WEITERE TEPPICHE
// Mid-Century: Bögen, Kreise und Blöcke in gedämpften Tönen
export function midCenturyRug(S, { bg: b, colors, aspect = 1, seed = 111 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, r = rng(seed);
  ctx.fillStyle = hex(b); ctx.fillRect(0, 0, W, Hh);
  const cols = Math.max(2, Math.round(3)), rows = Math.max(3, Math.round(3 * aspect)), cw = W / cols, ch = Hh / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * cw, y = j * ch, k = Math.floor(r() * 4), col = hex(colors[(i + j * 2) % colors.length]), col2 = hex(colors[(i + j + 1) % colors.length]);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip();
    if (k === 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + cw / 2, y + ch, cw * 0.45, Math.PI, 0); ctx.fill(); ctx.fillStyle = col2; ctx.beginPath(); ctx.arc(x + cw / 2, y + ch, cw * 0.22, Math.PI, 0); ctx.fill(); }
    else if (k === 1) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + cw * 0.5, y + ch * 0.5, Math.min(cw, ch) * 0.32, 0, 6.3); ctx.fill(); ctx.fillStyle = col2; ctx.fillRect(x, y + ch * 0.5, cw * 0.5, ch * 0.5); }
    else if (k === 2) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + ch); ctx.lineTo(x + cw, y); ctx.lineTo(x + cw, y + ch); ctx.fill(); ctx.fillStyle = col2; ctx.beginPath(); ctx.arc(x + cw * 0.3, y + ch * 0.3, Math.min(cw, ch) * 0.12, 0, 6.3); ctx.fill(); }
    else { ctx.strokeStyle = col; ctx.lineWidth = W * 0.012; for (let m = 1; m < 5; m++) { ctx.beginPath(); ctx.arc(x, y, Math.min(cw, ch) * m * 0.2, 0, Math.PI / 2); ctx.stroke(); } }
    ctx.restore();
  }
  ctx.strokeStyle = hex(colors[0]); ctx.lineWidth = W * 0.02; ctx.strokeRect(W * 0.02, W * 0.02, W - W * 0.04, Hh - W * 0.04);
  wool(ctx, W, Hh, 0.08, seed);
  return c;
}
// Goth-Damast: großes Damastfeld mit Bordüre
export function damaskRug(S, { field, fg, border, aspect = 1 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, u = W / 100;
  ctx.fillStyle = hex(border); ctx.fillRect(0, 0, W, Hh);
  ctx.fillStyle = hex(fg); ctx.fillRect(4 * u, 4 * u, W - 8 * u, Hh - 8 * u);
  ctx.fillStyle = hex(field); ctx.fillRect(5 * u, 5 * u, W - 10 * u, Hh - 10 * u);
  const tile = damask(256, { bg: field, fg, n: 1 });
  ctx.save(); ctx.beginPath(); ctx.rect(9 * u, 9 * u, W - 18 * u, Hh - 18 * u); ctx.clip();
  const ts = (W - 18 * u) / 3;
  for (let y = 9 * u; y < Hh; y += ts) for (let x = 9 * u; x < W; x += ts) ctx.drawImage(tile, x, y, ts, ts);
  ctx.restore();
  ctx.strokeStyle = hex(fg); ctx.lineWidth = u * 0.7; ctx.strokeRect(8 * u, 8 * u, W - 16 * u, Hh - 16 * u);
  borderMotifs(ctx, W, Hh, 4.5 * u, 4 * u, 5 * u, (x, y) => { ctx.fillStyle = hex(field); ctx.beginPath(); ctx.moveTo(x, y - 1.2 * u); ctx.lineTo(x + 1.2 * u, y); ctx.lineTo(x, y + 1.2 * u); ctx.lineTo(x - 1.2 * u, y); ctx.fill(); });
  wool(ctx, W, Hh, 0.08, 61);
  return c;
}
// Feen-Teppich: Pilzkreis in der Mitte, Sterne und Rankenbordüre
export function fairyRug(S, { field, ring, cap, leaf, star, aspect = 1, seed = 113 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, u = W / 100, r = rng(seed);
  ctx.fillStyle = hex(field); ctx.fillRect(0, 0, W, Hh);
  // Rankenbordüre
  ctx.strokeStyle = hex(leaf); ctx.lineWidth = u * 0.8; ctx.strokeRect(5 * u, 5 * u, W - 10 * u, Hh - 10 * u);
  borderMotifs(ctx, W, Hh, 2 * u, 6 * u, 6 * u, (x, y, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = hex(leaf); for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 1.6 * u, 0, 1.8 * u, 0.7 * u, s * 0.5, 0, 6.3); ctx.fill(); } ctx.fillStyle = hex(star); ctx.beginPath(); ctx.arc(0, 0, 0.8 * u, 0, 6.3); ctx.fill(); ctx.restore(); });
  // Sterne
  for (let i = 0; i < 90; i++) { const x = 10 * u + r() * (W - 20 * u), y = 10 * u + r() * (Hh - 20 * u), s = (0.4 + r() * 0.9) * u; ctx.fillStyle = hex(star); ctx.globalAlpha = 0.6 + r() * 0.4; ctx.beginPath(); for (let k = 0; k < 8; k++) { const t = k / 8 * 6.28, rr = k % 2 ? s * 0.35 : s; ctx.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); } ctx.fill(); }
  ctx.globalAlpha = 1;
  // Pilzkreis
  const cx = W / 2, cy = Hh / 2, R = Math.min(W, Hh) * 0.3;
  ctx.strokeStyle = hex(ring); ctx.lineWidth = u * 0.6; ctx.setLineDash([u, u]); ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.25, R * 1.25, 0, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
  for (let k = 0; k < 13; k++) {
    const t = k / 13 * 6.28, x = cx + Math.cos(t) * R, y = cy + Math.sin(t) * R, s = (4.2 + r() * 2) * u;
    ctx.fillStyle = '#f3ecdc'; ctx.fillRect(x - s * 0.18, y - s * 0.1, s * 0.36, s * 0.9);
    ctx.fillStyle = hex(cap); ctx.beginPath(); ctx.ellipse(x, y, s * 0.7, s * 0.5, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fbf6ec'; for (let m = 0; m < 4; m++) { ctx.beginPath(); ctx.arc(x + (m - 1.5) * s * 0.3, y - s * 0.22 - (m % 2) * s * 0.12, s * 0.08, 0, 6.3); ctx.fill(); }
  }
  // Mondsichel in der Mitte
  ctx.fillStyle = hex(star); ctx.beginPath(); ctx.arc(cx, cy, R * 0.32, 0, 6.3); ctx.arc(cx + R * 0.13, cy - R * 0.06, R * 0.27, 0, 6.3, true); ctx.fill('evenodd');
  wool(ctx, W, Hh, 0.07, seed);
  return c;
}
// Patchwork: Felder mit unterschiedlichen kleinen Mustern
export function patchworkRug(S, { colors, bg: b, aspect = 1, seed = 114 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, r = rng(seed);
  ctx.fillStyle = hex(b); ctx.fillRect(0, 0, W, Hh);
  const n = 5, m = Math.round(5 * aspect), cw = W / n, ch = Hh / m;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const x = i * cw + 2, y = j * ch + 2, w = cw - 4, h = ch - 4, a = colors[Math.floor(r() * colors.length)], bb = colors[Math.floor(r() * colors.length)], k = Math.floor(r() * 5);
    ctx.fillStyle = hex(a); ctx.fillRect(x, y, w, h); ctx.fillStyle = hex(bb);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (k === 0) for (let q = 0; q < 6; q++) ctx.fillRect(x + q * w / 6, y, w / 12, h);
    else if (k === 1) for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) { ctx.beginPath(); ctx.arc(x + (q + 0.5) * w / 4, y + (p + 0.5) * h / 4, w * 0.05, 0, 6.3); ctx.fill(); }
    else if (k === 2) for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) if ((q + p) % 2) ctx.fillRect(x + q * w / 4, y + p * h / 4, w / 4, h / 4);
    else if (k === 3) { ctx.beginPath(); ctx.moveTo(x + w / 2, y + h * 0.1); ctx.lineTo(x + w * 0.9, y + h / 2); ctx.lineTo(x + w / 2, y + h * 0.9); ctx.lineTo(x + w * 0.1, y + h / 2); ctx.fill(); }
    else rosetteAt(ctx, x + w / 2, y + h / 2, Math.min(w, h) * 0.32, bb, a, 6);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,250,240,0.55)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2; ctx.strokeRect(x + 3, y + 3, w - 6, h - 6); ctx.setLineDash([]);
  }
  wool(ctx, W, Hh, 0.08, seed);
  return c;
}
// Pflanzenwelt: große Blätter auf ruhigem Feld mit schmalem Rand
export function leafRug(S, { field, leaf, leaf2, border, aspect = 1, seed = 115 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height;
  ctx.fillStyle = hex(border); ctx.fillRect(0, 0, W, Hh); ctx.fillStyle = hex(field); ctx.fillRect(W * 0.03, W * 0.03, W - W * 0.06, Hh - W * 0.06);
  const t = tropical(512, { bg: field, leaf, leaf2, n: 6, seed });
  ctx.save(); ctx.beginPath(); ctx.rect(W * 0.03, W * 0.03, W - W * 0.06, Hh - W * 0.06); ctx.clip();
  const ts = W / 1.1; for (let y = 0; y < Hh; y += ts) for (let x = 0; x < W; x += ts) ctx.drawImage(t, x, y, ts, ts);
  ctx.restore();
  wool(ctx, W, Hh, 0.07, seed);
  return c;
}
// Marokkanisches Gitter (Vierpass)
export function trellisRug(S, { field, line, aspect = 1, border = null }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, n = 6, s = W / n;
  ctx.fillStyle = hex(field); ctx.fillRect(0, 0, W, Hh);
  ctx.strokeStyle = hex(line); ctx.lineWidth = s * 0.08; ctx.lineJoin = 'round';
  for (let y = -s; y < Hh + s; y += s) for (let x = 0; x <= W; x += s) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + s * 0.5, y, x + s * 0.2, y + s * 0.5, x + s * 0.5, y + s * 0.5); ctx.bezierCurveTo(x + s * 0.8, y + s * 0.5, x + s * 0.5, y + s, x + s, y + s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s, y); ctx.bezierCurveTo(x + s * 0.5, y, x + s * 0.8, y + s * 0.5, x + s * 0.5, y + s * 0.5); ctx.bezierCurveTo(x + s * 0.2, y + s * 0.5, x + s * 0.5, y + s, x, y + s); ctx.stroke();
  }
  if (border) { ctx.strokeStyle = hex(border); ctx.lineWidth = W * 0.04; ctx.strokeRect(0, 0, W, Hh); }
  wool(ctx, W, Hh, 0.12, 116);
  return c;
}
// Sternenhimmel mit Mondphasen-Bordüre
export function celestialRug(S, { field, moon, star, aspect = 1, seed = 117 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, u = W / 100, r = rng(seed);
  ctx.fillStyle = hex(field); ctx.fillRect(0, 0, W, Hh);
  for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * Hh, s = (0.25 + r() * 0.8) * u; ctx.fillStyle = hex(star); ctx.globalAlpha = 0.4 + r() * 0.6; ctx.beginPath(); for (let k = 0; k < 8; k++) { const t = k / 8 * 6.28, rr = k % 2 ? s * 0.35 : s; ctx.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); } ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = hex(moon); ctx.lineWidth = u * 0.5; ctx.strokeRect(7 * u, 7 * u, W - 14 * u, Hh - 14 * u);
  const phase = (x, y, rr, k) => { ctx.fillStyle = hex(moon); ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.3); if (k) ctx.arc(x + k * rr, y, rr * 0.95, 0, 6.3, true); ctx.fill('evenodd'); };
  borderMotifs(ctx, W, Hh, 1 * u, 5 * u, 7 * u, (x, y) => phase(x, y, 1.7 * u, Math.sin(x * 0.05 + y * 0.03) * 1.2));
  const cx = W / 2, cy = Hh / 2; phase(cx, cy, 9 * u, 0.55);
  ctx.strokeStyle = hex(star); ctx.lineWidth = u * 0.3; ctx.beginPath(); ctx.arc(cx, cy, 15 * u, 0, 6.3); ctx.stroke();
  for (let k = 0; k < 12; k++) { const t = k / 12 * 6.28; ctx.beginPath(); ctx.moveTo(cx + Math.cos(t) * 16 * u, cy + Math.sin(t) * 16 * u); ctx.lineTo(cx + Math.cos(t) * 19 * u, cy + Math.sin(t) * 19 * u); ctx.stroke(); }
  wool(ctx, W, Hh, 0.08, seed);
  return c;
}
// Schachbrett-Teppich (gewellt)
export function checkerRug(S, { a, b: c2, aspect = 1, n = 5, wavy = 0.1 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height;
  const tile = checker(512, { a, b: c2, n: 2, wavy }), ts = W / (n / 2);
  for (let y = 0; y < Hh; y += ts) for (let x = 0; x < W; x += ts) ctx.drawImage(tile, x, y, ts, ts);
  wool(ctx, W, Hh, 0.1, 118);
  return c;
}

// ================================================================ SORTIMENT „Wohnwelt modern“: Stoff- und Teppichmuster
// (dm-/Möbelhaus-Stil: organische Formen, Wellen, Flower-Power, Rot-Rosa). Stoffmuster nahtlos, Teppiche als ganze Fläche.
// Organischer Umriss (Kiesel/Fleck): Pfad um 0/0 mit Halbachsen rx/ry, Form aus seed
function blobPath(g, rx, ry, seed, wob = 1) {
  const r = rng(seed), p1 = r() * 6.28, p2 = r() * 6.28, p3 = r() * 6.28;
  g.beginPath();
  for (let k = 0; k <= 64; k++) {
    const a = (k / 64) * Math.PI * 2, rr = 1 + wob * (0.11 * Math.sin(2 * a + p1) + 0.07 * Math.sin(3 * a + p2) + 0.04 * Math.sin(5 * a + p3));
    g.lineTo(Math.cos(a) * rx * rr, Math.sin(a) * ry * rr);
  }
  g.closePath();
}
// Wellenlinien quer (ganze Perioden → nahtlos)
export function waves(S, { bg: b, fg, fg2 = null, n = 6, k = 2, amp = 0.25, lw = 0.32 }) {
  const c = bg(S, b, 120), ctx = c.getContext('2d');
  ctx.lineWidth = (S / n) * lw; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    ctx.strokeStyle = H(fg2 && i % 2 ? fg2 : fg);
    const y0 = (i + 0.5) * S / n;
    ctx.beginPath();
    for (let x = -4; x <= S + 4; x += 2) ctx.lineTo(x, y0 + Math.sin((x / S) * Math.PI * 2 * k) * amp * S / n);
    ctx.stroke();
  }
  return c;
}
// große Flower-Power-Blüten (6 runde Blätter)
export function daisies(S, { bg: b, petal, center, petal2 = null, n = 10, size = 1, seed = 121 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.13 * size, (g, a, bb, cc) => {
    const s = (0.05 + bb * 0.025) * size; g.rotate(a * 6.28);
    g.fillStyle = H(petal2 && cc > 0.5 ? petal2 : petal);
    for (let k = 0; k < 6; k++) { const an = (k / 6) * 6.283; g.beginPath(); g.ellipse(Math.cos(an) * s * 0.62, Math.sin(an) * s * 0.62, s * 0.55, s * 0.36, an, 0, 6.3); g.fill(); }
    g.fillStyle = H(center); g.beginPath(); g.arc(0, 0, s * 0.34, 0, 6.3); g.fill();
  });
  return c;
}
// organische Flecken (Kiesel) in mehreren Farben
export function blobs(S, { bg: b, colors, n = 12, size = 1, seed = 122 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.12 * size, (g, a, bb, cc, idx) => {
    const s = (0.04 + bb * 0.03) * size; g.rotate(a * 6.28);
    g.fillStyle = H(colors[idx % colors.length]); blobPath(g, s, s * (0.65 + cc * 0.35), seed + idx * 7); g.fill();
  });
  return c;
}
// Fensterkaro (dünne Linien, optional zweite Linienfarbe versetzt)
export function windowpane(S, { bg: b, fg, fg2 = null, n = 4, lw = 0.06 }) {
  const c = bg(S, b, 123), ctx = c.getContext('2d'), s = S / n, w = s * lw;
  ctx.fillStyle = H(fg);
  for (let i = 0; i < n; i++) { ctx.fillRect(i * s, 0, w, S); ctx.fillRect(0, i * s, S, w); }
  if (fg2) { ctx.fillStyle = H(fg2); for (let i = 0; i < n; i++) { ctx.fillRect(i * s + s / 2, 0, w * 0.5, S); ctx.fillRect(0, i * s + s / 2, S, w * 0.5); } }
  return c;
}
// gewelltes Vichy-Karo
export function wavyGingham(S, { bg: b, fg, n = 4, wavy = 0.12 }) {
  return pixels(S, (u, v, o) => {
    const U = u + Math.sin(v * Math.PI * 2 * n) * wavy / n, V = v + Math.sin(u * Math.PI * 2 * n) * wavy / n;
    const t = ((Math.floor(U * n * 2) % 2 + 2) % 2 + (Math.floor(V * n * 2) % 2 + 2) % 2) * 0.5;
    mul(o, mix(b, fg, t * 0.92), 0.97 + vnoise(u, v, 128, 128, 6) * 0.05);
  });
}
// Regenbogen-Bögen im Raster
export function archesPattern(S, { bg: b, colors, n = 3 }) {
  const c = bg(S, b, 124), ctx = c.getContext('2d'), s = S / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5 + (j % 2) * 0.5) * s, y = (j + 0.82) * s;
    for (const xx of [x, x - S]) {
      colors.forEach((col, k) => { ctx.fillStyle = H(col); ctx.beginPath(); ctx.arc(xx, y, s * (0.42 - k * 0.1), Math.PI, 0); ctx.fill(); });
      ctx.fillStyle = H(b); ctx.beginPath(); ctx.arc(xx, y, s * (0.42 - colors.length * 0.1), Math.PI, 0); ctx.fill();
    }
  }
  return c;
}
// Kringel & Punkte (verspielt)
export function squiggles(S, { bg: b, colors, n = 14, seed = 125 }) {
  const c = bg(S, b, seed), ctx = c.getContext('2d');
  scatter(ctx, S, n, seed, 0.1, (g, a, bb, cc, idx) => {
    g.rotate(a * 6.28); const col = H(colors[idx % colors.length]);
    if (cc < 0.6) { g.strokeStyle = col; g.lineWidth = 0.012; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k <= 24; k++) g.lineTo(-0.05 + k * 0.1 / 24, Math.sin(k / 24 * Math.PI * 3) * 0.012); g.stroke(); }
    else { g.fillStyle = col; g.beginPath(); g.arc(0, 0, 0.012 + bb * 0.01, 0, 6.3); g.fill(); }
  });
  return c;
}

// ---------------------------------------------------------------- Teppich-Umrisse (organisch) – Punkte in −0,5…0,5 (y = hinten)
export function rugOutline(kind, seed = 1, n = 96) {
  const r = rng(seed), ph = [r() * 6.28, r() * 6.28, r() * 6.28];
  const pts = [];
  if (kind === 'welle') {
    // Rechteck mit Wellenkante: am Umfang entlang, nach außen versetzt
    const per = 4, waves = 6, m = n * 8;
    for (let k = 0; k < m; k++) {
      const t = k / m * per, side = Math.floor(t), f = t - side;
      let x, y, nx, ny;
      if (side === 0) { x = -0.5 + f; y = 0.5; nx = 0; ny = 1; } else if (side === 1) { x = 0.5; y = 0.5 - f; nx = 1; ny = 0; }
      else if (side === 2) { x = 0.5 - f; y = -0.5; nx = 0; ny = -1; } else { x = -0.5; y = -0.5 + f; nx = -1; ny = 0; }
      const o = 0.018 * Math.sin(f * Math.PI * 2 * waves) - 0.02;
      pts.push([x + nx * o, y + ny * o]);
    }
  } else if (kind === 'herz') {
    for (let k = 0; k < n; k++) { const t = (k / n) * Math.PI * 2; pts.push([16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]); }
  } else if (kind === 'bogen') {
    // Halbbogen (Regenbogen), unten gerade
    for (let k = 0; k <= n / 2; k++) { const a = (k / (n / 2)) * Math.PI; pts.push([Math.cos(a), Math.sin(a)]); }
    pts.push([-1, -0.04], [1, -0.04]);
  } else {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      let rr = 1;
      if (kind === 'kiesel') rr = 1 + 0.07 * Math.sin(2 * a + ph[0]) + 0.045 * Math.sin(3 * a + ph[1]);
      else if (kind === 'pfuetze') rr = 1 + 0.13 * Math.sin(2 * a + ph[0]) + 0.09 * Math.sin(3 * a + ph[1]) + 0.05 * Math.sin(5 * a + ph[2]);
      else if (kind === 'wolke') rr = 0.84 + 0.16 * Math.pow(Math.abs(Math.sin(3.5 * a)), 0.45);
      else if (kind === 'blume') rr = 0.7 + 0.3 * Math.pow(Math.abs(Math.cos(3 * a)), 0.6);
      else if (kind === 'gaensebluemchen') rr = 0.62 + 0.38 * Math.pow(Math.abs(Math.cos(5 * a)), 0.5);
      else if (kind === 'ei') rr = 1 + 0.08 * s;
      pts.push([c * rr, s * rr]);
    }
  }
  // auf genau −0,5…0,5 normieren
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return pts.map(([x, y]) => [(x - x0) / (x1 - x0) - 0.5, (y - y0) / (y1 - y0) - 0.5]);
}
// Umriss als Pfad im Canvas (W×Hh), um die Mitte auf sx/sy skaliert, verschoben um dx/dy (Anteile)
function outlinePath(ctx, pts, W, Hh, sx = 1, sy = 1, dx = 0, dy = 0) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => { const px = (0.5 + dx + x * sx) * W, py = (0.5 + dy - y * sy) * Hh; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
  ctx.closePath();
}
// Teppich in Form: Konturringe nach innen + Motiv (ringe | fleck | punkte | blume | streifen)
export function contourRug(S, { shape, seed = 1, rings, motif = 'ringe', accent = null, aspect = 1, band = 0.05 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, pts = rugOutline(shape, seed), r = rng(seed + 9);
  ctx.fillStyle = H(rings[0]); ctx.fillRect(0, 0, W, Hh);
  const bw = W * band;
  rings.slice(1).forEach((col, i) => { const t = bw * (i + 1); ctx.fillStyle = H(col); outlinePath(ctx, pts, W, Hh, 1 - 2 * t / W, 1 - 2 * t / Hh); ctx.fill(); });
  const inner = rings.length, ti = bw * inner;
  if (accent) {
    ctx.save(); outlinePath(ctx, pts, W, Hh, 1 - 2 * ti / W, 1 - 2 * ti / Hh); ctx.clip();
    ctx.fillStyle = H(accent);
    if (motif === 'fleck') { ctx.save(); ctx.translate(W * (0.36 + r() * 0.1), Hh * (0.4 + r() * 0.15)); ctx.scale(W, W); blobPath(ctx, 0.2, 0.16 * Math.min(1.6, aspect), seed + 3); ctx.fill(); ctx.restore(); }
    else if (motif === 'punkte') { const k = 5; for (let j = 0; j < k * aspect; j++) for (let i = 0; i < k; i++) { ctx.beginPath(); ctx.arc((i + 0.5 + (j % 2) * 0.5) * W / k, (j + 0.5) * W / k, W * 0.028, 0, 6.3); ctx.fill(); } }
    else if (motif === 'blume') { ctx.beginPath(); ctx.ellipse(W / 2, Hh / 2, W * 0.16, Hh * 0.16, 0, 0, 6.3); ctx.fill(); }
    else if (motif === 'streifen') { ctx.lineWidth = W * 0.05; ctx.strokeStyle = H(accent); for (let k = -6; k < 12; k++) { ctx.beginPath(); for (let x = 0; x <= W; x += 4) ctx.lineTo(x, k * W * 0.16 + Math.sin(x / W * 6.28 * 1.5) * W * 0.03); ctx.stroke(); } }
    else { ctx.lineWidth = W * 0.02; ctx.strokeStyle = H(accent); for (let k = 1; k < 4; k++) { const t = ti + bw * 1.6 * k; outlinePath(ctx, pts, W, Hh, Math.max(0.05, 1 - 2 * t / W), Math.max(0.05, 1 - 2 * t / Hh)); ctx.stroke(); } }
    ctx.restore();
  }
  wool(ctx, W, Hh, 0.1, seed + 130);
  return c;
}
// große Kiesel-Formen auf Grund (organische Farbflächen)
export function blobRug(S, { bg: b, colors, aspect = 1, seed = 131, border = null }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, r = rng(seed);
  ctx.fillStyle = H(b); ctx.fillRect(0, 0, W, Hh);
  const cols = 3, rows = Math.max(3, Math.round(3 * aspect)), cw = W / cols, ch = Hh / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (r() < 0.22) continue;
    ctx.save(); ctx.translate((i + 0.5 + (r() - 0.5) * 0.4) * cw, (j + 0.5 + (r() - 0.5) * 0.4) * ch); ctx.rotate(r() * 6.28);
    ctx.fillStyle = H(colors[(i + j * 2) % colors.length]); blobPath(ctx, cw * (0.3 + r() * 0.12), ch * (0.22 + r() * 0.1), seed + i * 5 + j * 11, 1.4); ctx.fill();
    ctx.restore();
  }
  if (border) { ctx.strokeStyle = H(border); ctx.lineWidth = W * 0.03; ctx.strokeRect(W * 0.015, W * 0.015, W - W * 0.03, Hh - W * 0.03); }
  wool(ctx, W, Hh, 0.09, seed);
  return c;
}
// getuftete Blumen (große runde Blüten, Blätter)
export function tuftFlowerRug(S, { bg: b, petal, petal2 = null, center, leaf = null, aspect = 1, n = 3, seed = 132, border = null }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, r = rng(seed);
  ctx.fillStyle = H(b); ctx.fillRect(0, 0, W, Hh);
  const rows = Math.max(1, Math.round(n * aspect)), cw = W / n, ch = Hh / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5 + (r() - 0.5) * 0.3) * cw, y = (j + 0.5 + (r() - 0.5) * 0.3) * ch, s = Math.min(cw, ch) * (0.3 + r() * 0.08), rot = r() * 6.28;
    if (leaf) for (const a of [rot + 0.6, rot + 3.4]) { ctx.fillStyle = H(leaf); ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(s * 1.15, 0, s * 0.5, s * 0.2, 0, 0, 6.3); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = H(petal2 && (i + j) % 2 ? petal2 : petal);
    for (let k = 0; k < 6; k++) { const a = rot + (k / 6) * 6.283; ctx.beginPath(); ctx.arc(x + Math.cos(a) * s * 0.58, y + Math.sin(a) * s * 0.58, s * 0.42, 0, 6.3); ctx.fill(); }
    ctx.fillStyle = H(center); ctx.beginPath(); ctx.arc(x, y, s * 0.36, 0, 6.3); ctx.fill();
  }
  if (border) { ctx.strokeStyle = H(border); ctx.lineWidth = W * 0.035; ctx.strokeRect(W * 0.0175, W * 0.0175, W - W * 0.035, Hh - W * 0.035); }
  wool(ctx, W, Hh, 0.1, seed);
  return c;
}
// gewelltes Karo aus breiten Bändern
export function wavyGridRug(S, { bg: b, a, b2 = null, aspect = 1, n = 5, wavy = 0.05 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, s = W / n, lw = s * 0.32;
  ctx.fillStyle = H(b); ctx.fillRect(0, 0, W, Hh);
  ctx.globalAlpha = 0.85; ctx.lineWidth = lw;
  for (let i = 0; i <= n; i++) { ctx.strokeStyle = H(a); ctx.beginPath(); for (let y = 0; y <= Hh; y += 4) ctx.lineTo(i * s + Math.sin(y / s * Math.PI) * W * wavy, y); ctx.stroke(); }
  const rows = Math.round(Hh / s);
  for (let j = 0; j <= rows; j++) { ctx.strokeStyle = H(b2 || a); ctx.beginPath(); for (let x = 0; x <= W; x += 4) ctx.lineTo(x, j * s + Math.sin(x / s * Math.PI) * W * wavy); ctx.stroke(); }
  ctx.globalAlpha = 1;
  wool(ctx, W, Hh, 0.09, 133);
  return c;
}
// Wellenstreifen quer
export function wavyStripeRug(S, { colors, aspect = 1, n = 9, amp = 0.035 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, s = Hh / n;
  ctx.fillStyle = H(colors[0]); ctx.fillRect(0, 0, W, Hh);
  for (let i = 0; i <= n; i++) {
    ctx.fillStyle = H(colors[i % colors.length]); ctx.beginPath(); ctx.moveTo(0, Hh);
    for (let x = 0; x <= W; x += 4) ctx.lineTo(x, (i - 0.5) * s + Math.sin(x / W * Math.PI * 4) * W * amp);
    ctx.lineTo(W, Hh); ctx.fill();
  }
  wool(ctx, W, Hh, 0.09, 134);
  return c;
}
// Kringel, Punkte & Formen (verspielt)
export function squiggleRug(S, { bg: b, colors, aspect = 1, seed = 135, border = null }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, r = rng(seed);
  ctx.fillStyle = H(b); ctx.fillRect(0, 0, W, Hh);
  const n = Math.round(30 * aspect);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * Hh, s = W * (0.08 + r() * 0.06), col = H(colors[i % colors.length]), k = r();
    ctx.save(); ctx.translate(x, y); ctx.rotate(r() * 6.28);
    if (k < 0.45) { ctx.strokeStyle = col; ctx.lineWidth = W * 0.024; ctx.lineCap = 'round'; ctx.beginPath(); for (let t = 0; t <= 30; t++) ctx.lineTo(-s + t * 2 * s / 30, Math.sin(t / 30 * Math.PI * 3) * s * 0.3); ctx.stroke(); }
    else if (k < 0.75) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, s * 0.35, 0, 6.3); ctx.fill(); }
    else { ctx.fillStyle = col; blobPath(ctx, s * 0.6, s * 0.4, seed + i, 1.5); ctx.fill(); }
    ctx.restore();
  }
  if (border) { ctx.strokeStyle = H(border); ctx.lineWidth = W * 0.03; ctx.strokeRect(W * 0.015, W * 0.015, W - W * 0.03, Hh - W * 0.03); }
  wool(ctx, W, Hh, 0.09, seed);
  return c;
}
// Regenbogen-Bögen (große Kacheln)
export function archRug(S, { bg: b, colors, aspect = 1, n = 3 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, s = W / n, rows = Math.max(1, Math.round(Hh / s));
  ctx.fillStyle = H(b); ctx.fillRect(0, 0, W, Hh);
  const sh = Hh / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * s, y = (j + 0.85) * sh, flip = (i + j) % 2;
    ctx.save(); ctx.translate(x, flip ? y - sh * 0.7 : y); if (flip) ctx.scale(1, -1);
    colors.forEach((col, k) => { ctx.fillStyle = H(col); ctx.beginPath(); ctx.arc(0, 0, s * (0.42 - k * 0.09), Math.PI, 0); ctx.fill(); });
    ctx.fillStyle = H(b); ctx.beginPath(); ctx.arc(0, 0, s * Math.max(0.04, 0.42 - colors.length * 0.09), Math.PI, 0); ctx.fill();
    ctx.restore();
  }
  wool(ctx, W, Hh, 0.09, 136);
  return c;
}
// Blumenkacheln (Raster, abwechselnde Grundfarben)
export function flowerTileRug(S, { colors, petal, center, aspect = 1, n = 4 }) {
  const c = rugCanvas(S, aspect), ctx = c.getContext('2d'), W = c.width, Hh = c.height, s = W / n, rows = Math.max(1, Math.round(Hh / s)), sh = Hh / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    ctx.fillStyle = H(colors[(i + j) % colors.length]); ctx.fillRect(i * s, j * sh, s + 1, sh + 1);
    const x = (i + 0.5) * s, y = (j + 0.5) * sh, rr = Math.min(s, sh) * 0.3;
    ctx.fillStyle = H((i + j) % 2 ? petal : colors[(i + j + 1) % colors.length]);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; ctx.beginPath(); ctx.arc(x + Math.cos(a) * rr * 0.55, y + Math.sin(a) * rr * 0.55, rr * 0.5, 0, 6.3); ctx.fill(); }
    ctx.fillStyle = H(center); ctx.beginPath(); ctx.arc(x, y, rr * 0.3, 0, 6.3); ctx.fill();
  }
  wool(ctx, W, Hh, 0.08, 137);
  return c;
}
