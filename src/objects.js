// Erzeugen von 3D-Objekten aus Katalog-Produkten (mit Vorlagen-Cache) + Vorschaubilder.
import * as THREE from 'three';
import { H } from './models.js';

const templates = new Map();

// Alle Möbel & Deko sind etwas größer als ihre Baumaße (passt besser zur Welt). Ausgenommen: Türen
// (passen sich der Öffnung an), Vorhänge/Stangen (Fensterbreite) und Teppiche (feste Größenangaben).
export const OBJECT_SCALE = 1.1;
const UNSCALED = new Set(['door', 'curtain', 'rod', 'rug']);
const SCALED_KEYS = ['w', 'd', 'h', 'top', 'lightY'];
// Objekte aus vielen Einzelteilen (Pflanzen, Kronleuchter …) zu wenigen Meshes je Material zusammenfassen → weniger Draw-Calls.
// Benannte Meshes (z.B. 'mirrorSurface') und benannte Gruppen (z.B. 'doorLeaf') bleiben eigenständig.
const MERGE_FROM = 16;
function mergeStatic(g) {
  let n = 0;
  g.traverse((o) => { if (o.isMesh) n++; });
  if (n < MERGE_FROM) return g;
  g.updateMatrixWorld(true);
  const keep = [];
  g.traverse((o) => { if (o !== g && o.name && !keep.some((k) => isIn(o, k))) keep.push(o); });
  const kept = keep.map((o) => ({ o, m: o.matrixWorld.clone() }));
  for (const { o } of kept) o.removeFromParent();
  const out = new THREE.Group();
  out.userData = g.userData;
  for (const me of H.bakeGroup(g)) out.add(me);
  for (const { o, m } of kept) { m.decompose(o.position, o.quaternion, o.scale); out.add(o); }
  return out;
}
const isIn = (o, anc) => { for (let x = o; x; x = x.parent) if (x === anc) return true; return false; };

// Stoffe mit Muster/Gewebe (material.userData.meterUV): UVs per Box-Projektion im Objektraum in Metern,
// je Dreieck nach seiner Hauptrichtung → das Muster ist auf Kissen, Lehnen, Rundungen gleich groß und unverzerrt.
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _fn = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), _inv = new THREE.Matrix4();
function meterUVs(g) {
  g.updateMatrixWorld(true);
  _inv.copy(g.matrixWorld).invert();
  g.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.userData || !o.material.userData.meterUV) return;
    _m.multiplyMatrices(_inv, o.matrixWorld);
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const p = geo.attributes.position, uv = new Float32Array(p.count * 2), tri = [_a, _b, _c];
    for (let i = 0; i + 2 < p.count; i += 3) {
      for (let k = 0; k < 3; k++) tri[k].fromBufferAttribute(p, i + k).applyMatrix4(_m);
      _fn.subVectors(_b, _a).cross(_d.subVectors(_c, _a));
      const ax = Math.abs(_fn.x), ay = Math.abs(_fn.y), az = Math.abs(_fn.z);
      for (let k = 0; k < 3; k++) {
        const q = tri[k], j = (i + k) * 2;
        if (ax >= ay && ax >= az) { uv[j] = q.z * Math.sign(_fn.x); uv[j + 1] = q.y; }
        else if (ay >= az) { uv[j] = q.x; uv[j + 1] = -q.z * Math.sign(_fn.y); }
        else { uv[j] = q.x * Math.sign(_fn.z); uv[j + 1] = q.y; }
      }
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    o.geometry = geo;
  });
  return g;
}

function build(p, variant, opts) {
  const g = meterUVs(mergeStatic(p.build(variant, opts)));
  const k = p.scale ?? (UNSCALED.has(p.place) ? 1 : OBJECT_SCALE);
  if (k === 1) return g;
  // eigene Hülle: die Wurzel behält Maßstab 1 (Laden/Platzierung setzen ggf. eigene Skalierung, Deko darauf bleibt unverzerrt)
  const root = new THREE.Group();
  g.scale.setScalar(k);
  root.add(g);
  const u = { ...g.userData };
  for (const key of SCALED_KEYS) if (typeof u[key] === 'number') u[key] *= k;
  root.userData = u;
  g.userData = {};
  return root;
}

// Neues Objekt (Klon einer Vorlage; Geometrie/Materialien werden geteilt)
export function createObject(p, variant, opts = {}) {
  const key = `${p.id}:${variant.id}:${opts.width ?? ''}:${opts.top ?? ''}:${opts.depth ?? ''}`;
  if (!templates.has(key)) templates.set(key, build(p, variant, opts));
  const t = templates.get(key);
  const o = t.clone(true);
  o.userData = { ...t.userData };
  return o;
}

// ---------------------------------------------------------------- Vorschaubilder (mit dem Haupt-Renderer)
let R = null, scene = null, camera = null, target = null;
const thumbCache = new Map();

export function initThumbs(renderer, envMap) {
  R = renderer;
  scene = new THREE.Scene();
  scene.environment = envMap;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8a898, 1.6));
  const d = new THREE.DirectionalLight(0xffffff, 1.8);
  d.position.set(2, 4, 3);
  scene.add(d);
  camera = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
  target = new THREE.WebGLRenderTarget(160, 160, { samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace;
}

export function objectThumb(p, variant) {
  const key = p.id + ':' + variant.id;
  if (thumbCache.has(key)) return thumbCache.get(key);
  const o = createObject(p, variant, {});
  scene.add(o);
  const box = new THREE.Box3().setFromObject(o);
  const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  const dir = p.place === 'wall' || p.place === 'door' || p.place === 'rod' || p.place === 'curtain' ? new THREE.Vector3(0.25, 0.1, 1)
    : p.place === 'rug' ? new THREE.Vector3(0.0, 1.4, 0.8) : p.place === 'ceiling' ? new THREE.Vector3(0.8, -0.12, 1.3) : new THREE.Vector3(0.8, 0.55, 1.3);
  dir.normalize();
  const radius = size.length() / 2;
  camera.position.copy(center).addScaledVector(dir, radius / Math.sin(THREE.MathUtils.degToRad(15)) * 1.05);
  camera.lookAt(center);
  const prevTarget = R.getRenderTarget(), prevColor = R.getClearColor(new THREE.Color()), prevAlpha = R.getClearAlpha();
  const prevShadow = R.shadowMap.autoUpdate;
  R.shadowMap.autoUpdate = false;
  R.setRenderTarget(target);
  R.setClearColor(0xf4f1ec, 1);
  R.clear();
  R.render(scene, camera);
  const px = new Uint8Array(160 * 160 * 4);
  R.readRenderTargetPixels(target, 0, 0, 160, 160, px);
  R.setRenderTarget(prevTarget);
  R.setClearColor(prevColor, prevAlpha);
  R.shadowMap.autoUpdate = prevShadow;
  scene.remove(o);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 160;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(160, 160);
  for (let y = 0; y < 160; y++) img.data.set(px.subarray((159 - y) * 640, (160 - y) * 640), y * 640);
  ctx.putImageData(img, 0, 0);
  const url = cv.toDataURL();
  thumbCache.set(key, url);
  return url;
}
