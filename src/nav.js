// Wegfindung auf einem Raster (A*): Hindernisse sind die Collider (um den Spielerradius vergrößert).
// Wird von der Angestellten im Baumarkt benutzt, um Pfeile zum Regal zu legen.
import * as THREE from 'three';

// base: Bodenhöhe des Geschosses; blocked: zusätzliche gesperrte Rechtecke [x0, z0, x1, z1] (z. B. Treppenloch)
export function createNav(bounds, colliders, { cell = 0.5, radius = 0.4, base = 0, blocked: extra = [] } = {}) {
  const { x0, x1, z0, z1 } = bounds;
  const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell);
  const blocked = new Uint8Array(nx * nz);
  for (const c of colliders) {
    if (c.minY > base + 1.6 || c.maxY < base + 0.25) continue;   // über Kopf oder flach am Boden
    if (c.maxX < x0 || c.minX > x1 || c.maxZ < z0 || c.minZ > z1) continue;
    const i0 = Math.max(0, Math.floor((c.minX - radius - x0) / cell)), i1 = Math.min(nx - 1, Math.floor((c.maxX + radius - x0) / cell));
    const j0 = Math.max(0, Math.floor((c.minZ - radius - z0) / cell)), j1 = Math.min(nz - 1, Math.floor((c.maxZ + radius - z0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) blocked[j * nx + i] = 1;
  }
  for (const [ax, az, bx, bz] of extra) {
    for (let j = Math.max(0, Math.floor((az - radius - z0) / cell)); j <= Math.min(nz - 1, Math.floor((bz + radius - z0) / cell)); j++)
      for (let i = Math.max(0, Math.floor((ax - radius - x0) / cell)); i <= Math.min(nx - 1, Math.floor((bx + radius - x0) / cell)); i++) blocked[j * nx + i] = 1;
  }
  const toCell = (x, z) => [Math.min(nx - 1, Math.max(0, Math.floor((x - x0) / cell))), Math.min(nz - 1, Math.max(0, Math.floor((z - z0) / cell)))];
  const center = (k) => new THREE.Vector3(x0 + ((k % nx) + 0.5) * cell, 0, z0 + (Math.floor(k / nx) + 0.5) * cell);
  const free = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && !blocked[j * nx + i];

  // nächste freie Zelle (falls Start/Ziel in einem Hindernis liegt)
  function nearestFree(i, j) {
    if (free(i, j)) return j * nx + i;
    for (let r = 1; r < 12; r++) {
      let best = -1, bd = Infinity;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r || !free(i + di, j + dj)) continue;
        const d = di * di + dj * dj;
        if (d < bd) { bd = d; best = (j + dj) * nx + i + di; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  // freie Sicht zwischen zwei Punkten (für das Glätten des Weges)
  function lineFree(a, b) {
    const d = a.distanceTo(b), n = Math.ceil(d / (cell * 0.35));
    for (let s = 1; s < n; s++) {
      const t = s / n, [i, j] = toCell(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t);
      if (!free(i, j)) return false;
    }
    return true;
  }

  const g = new Float32Array(nx * nz), from = new Int32Array(nx * nz), stamp = new Uint32Array(nx * nz), closed = new Uint32Array(nx * nz);
  let run = 0;
  const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

  // Weg als Liste von Punkten (Weltkoordinaten, y = 0), oder null
  function findPath(a, b) {
    const s = nearestFree(...toCell(a.x, a.z)), t = nearestFree(...toCell(b.x, b.z));
    if (s < 0 || t < 0) return null;
    run++;
    const ti = t % nx, tj = Math.floor(t / nx);
    const h = (k) => { const dx = Math.abs(k % nx - ti), dz = Math.abs(Math.floor(k / nx) - tj); return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz); };
    // binärer Heap aus [f, k]
    const heap = [];
    const push = (f, k) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }
      return top;
    };
    stamp[s] = run; g[s] = 0; from[s] = -1; push(h(s), s);
    while (heap.length) {
      const [, k] = pop();
      if (closed[k] === run) continue;
      closed[k] = run;
      if (k === t) break;
      const ki = k % nx, kj = Math.floor(k / nx);
      for (const [di, dj, cost] of N8) {
        const i = ki + di, j = kj + dj;
        if (!free(i, j) || (di && dj && (!free(ki + di, kj) || !free(ki, kj + dj)))) continue;   // keine Ecken schneiden
        const n = j * nx + i, ng = g[k] + cost;
        if (stamp[n] === run && ng >= g[n]) continue;
        stamp[n] = run; g[n] = ng; from[n] = k; push(ng + h(n), n);
      }
    }
    if (closed[t] !== run) return null;
    const cells = [];
    for (let k = t; k >= 0; k = from[k]) cells.push(k);
    cells.reverse();
    const raw = cells.map(center);
    raw[0] = new THREE.Vector3(a.x, 0, a.z);
    raw[raw.length - 1] = new THREE.Vector3(b.x, 0, b.z);
    // glätten: so weit wie möglich geradeaus
    const out = [raw[0]];
    let i = 0;
    while (i < raw.length - 1) {
      let j = i + 1;
      while (j + 1 < raw.length && lineFree(raw[i], raw[j + 1])) j++;
      out.push(raw[j]);
      i = j;
    }
    return out;
  }

  return { findPath, blocked, nx, nz, cell, free: (x, z) => free(...toCell(x, z)) };
}
