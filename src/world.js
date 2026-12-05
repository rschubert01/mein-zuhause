// Aufbau der Spielwelt: Landschaft, Himmel, Haus (Rohbau), Garten, Straße, Natur.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';
import { buildHouse, HOUSE } from './house.js';
import { WG } from './interior.js';
import { buildCity, CITY } from './city.js';

const V3 = THREE.Vector3;
const UP = new V3(0, 1, 0);
const ONE = new V3(1, 1, 1);

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Geländehöhe: flach rund ums Grundstück und entlang der Straße, sonst sanfte Hügel.
export function heightAt(x, z) {
  const dHouse = Math.hypot(x, z + 3) - 32;
  const dRoad = Math.max(Math.abs(z - 19.5) - 9, -70 - x);   // Gasse „Am Stadtpark“ (endet westlich im Grünen)
  const dCity = Math.max(CITY.x0 - x, x - CITY.x1, CITY.z0 - z, z - CITY.z1);   // Stadtgebiet bleibt flach
  const f = smoothstep(0, 45, Math.min(dHouse, dRoad, dCity));
  if (f <= 0) return 0;
  const h = 1 + 3.5 * Math.sin(x * 0.021 + 0.5) * Math.cos(z * 0.017)
    + 2.2 * Math.sin(x * 0.047 + z * 0.031 + 1.3) + 0.9 * Math.sin(x * 0.11 - z * 0.09);
  return Math.log1p(Math.exp(h)) * f * 1.6;
}

// UVs aus Weltkoordinaten (in Metern) → Texturen laufen über Bauteile hinweg nahtlos.
function worldUV(geo, offset = new V3()) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + offset.x, y = p.getY(i) + offset.y, z = p.getZ(i) + offset.z;
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, x, z);
    else if (ax >= az) uv.setXY(i, z, y);
    else uv.setXY(i, x, y);
  }
  uv.needsUpdate = true;
  return geo;
}

// Geometrie mit Vertex-Farbe und Transformation (zum Zusammenfassen vieler Objekte)
function part(geo, color, pos, rotY = 0, scale = ONE, colorJitter = 0, r = Math.random) {
  const m = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(UP, rotY), scale);
  return partM(geo, color, m, colorJitter, r);
}

// Balken (Box) von Punkt a nach Punkt b
function bar(a, b, t, color) {
  const len = a.distanceTo(b);
  const m = new THREE.Matrix4().lookAt(a, b, Math.abs(b.y - a.y) > 0.99 * len ? new V3(1, 0, 0) : UP);
  m.setPosition(new V3().addVectors(a, b).multiplyScalar(0.5));
  return partM(new THREE.BoxGeometry(t, t, len), color, m);
}

function partM(geo, color, m, colorJitter = 0, r = Math.random) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(m);
  const c = new THREE.Color(color);
  if (colorJitter) c.offsetHSL((r() - 0.5) * colorJitter * 0.15, 0, (r() - 0.5) * colorJitter * 0.2);
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Farbe einer Canvas-Textur abdämpfen: sat < 1 nimmt Sättigung heraus, mul tönt pro Kanal
function tone(t, sat, [mr, mg, mb] = [1, 1, 1]) {
  const c = t.image, ctx = c.getContext('2d'), d = ctx.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    const l = 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2];
    a[i] = (l + (a[i] - l) * sat) * mr; a[i + 1] = (l + (a[i + 1] - l) * sat) * mg; a[i + 2] = (l + (a[i + 2] - l) * sat) * mb;
  }
  ctx.putImageData(d, 0, 0);
  t.needsUpdate = true;
  return t;
}

// Zufälliges Verbeulen (Low-Poly-Look), gleiche Ecken bewegen sich gleich.
function jitter(geo, amt, seed) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const kx = Math.round(x * 100), ky = Math.round(y * 100), kz = Math.round(z * 100);
    p.setXYZ(i,
      x + (T.hash(kx, ky * 31 + kz, seed) - 0.5) * amt,
      y + (T.hash(ky, kz * 31 + kx, seed + 1) - 0.5) * amt,
      z + (T.hash(kz, kx * 31 + ky, seed + 2) - 0.5) * amt);
  }
  g.computeVertexNormals();
  return g;
}

export function buildWorld(scene) {
  const colliders = [];
  const r = T.rng(1234);

  // ------------------------------------------------------------ Materialien
  const tex = {
    grass: tone(T.grass(), 0.6, [0.97, 0.98, 0.88]), brick: T.brick(), plaster: T.plaster(), screed: T.screed(),
    roof: tone(T.roofTiles(), 0.58, [1.0, 1.0, 1.02]), wood: T.wood(), asphalt: T.asphalt(), paving: T.paving(),
    gravel: T.gravel(), soil: T.soil(), pink: T.plaster([224, 184, 180]),   // gedecktes Altrosa
  };
  tex.pink.repeat.set(0.5, 0.5);
  // Wiederholung so setzen, dass 1 UV-Einheit = 1 Meter
  tex.grass.repeat.set(0.3, 0.3);
  tex.plaster.repeat.set(0.5, 0.5);
  tex.screed.repeat.set(0.4, 0.4);
  tex.roof.repeat.set(0.5, 0.5);
  tex.asphalt.repeat.set(0.25, 0.25);
  tex.gravel.repeat.set(0.6, 0.6);
  tex.soil.repeat.set(0.7, 0.7);

  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.92, ...o });
  const M = {
    brick: std({ map: tex.brick }),
    plaster: std({ map: tex.plaster }),
    pink: std({ map: tex.pink }),
    pinkDS: std({ map: tex.pink, side: THREE.DoubleSide }),
    plinth: std({ map: tex.screed, color: 0x8a8580 }),
    screed: std({ map: tex.screed }),
    roof: std({ map: tex.roof, roughness: 0.8 }),
    wood: std({ map: tex.wood, roughness: 0.75 }),
    frame: std({ color: 0xf6f6f2, roughness: 0.5 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xa8c8e0, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.28, depthWrite: false,
    }),
    asphalt: std({ map: tex.asphalt }),
    paving: std({ map: tex.paving }),
    gravel: std({ map: tex.gravel }),
    soil: std({ map: tex.soil }),
    stone: std({ map: tex.screed, color: 0xd8d2c8 }),
    flat: std({ vertexColors: true, flatShading: true, roughness: 0.9 }),
    smooth: std({ vertexColors: true, roughness: 0.8 }),
  };

  // Hilfsfunktion: Box von (x0,y0,z0) bis (x1,y1,z1)
  let target = scene;   // wohin neue Boxen gehängt werden (Haus-Teile kommen in houseGroup)
  function box(x0, y0, z0, x1, y1, z1, mat, { collide = true, cast = true, receive = true } = {}) {
    const c = new V3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const g = worldUV(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), c);
    const m = new THREE.Mesh(g, mat);
    m.position.copy(c);
    m.castShadow = cast; m.receiveShadow = receive;
    target.add(m);
    if (collide) colliders.push({ minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: z0, maxZ: z1 });
    return m;
  }

  // ------------------------------------------------------------ Licht & Himmel
  const SKY_TOP = 0x2f6fd6, HORIZON = 0xd6e8f7;
  scene.fog = new THREE.Fog(HORIZON, 90, 950);
  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x8a8272, 1.1));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  const sunDir = new V3(0.45, 0.75, 0.35).normalize();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 300 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1500, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(SKY_TOP) }, bottom: { value: new THREE.Color(HORIZON) } },
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 vP;
        void main(){ float h = max(vP.y, 0.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.55)), 1.0);
        #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -1;
  scene.add(sky);
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(28, 16, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff8de, fog: false }));
  scene.add(sunDisc);

  // ------------------------------------------------------------ Gelände
  {
    const size = 1400, seg = 280;
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, heightAt(x, z));
      uv.setXY(i, x, z);
      const n = T.fbm(x / size + 0.5, z / size + 0.5, 24, 24, 4, 5);
      const dry = smoothstep(0.55, 0.8, T.vnoise(x / size + 0.5, z / size + 0.5, 9, 9, 8));
      col[i * 3] = 0.82 + n * 0.28 + dry * 0.22;
      col[i * 3 + 1] = 0.82 + n * 0.22 + dry * 0.06;
      col[i * 3 + 2] = 0.8 + n * 0.2 + dry * 0.04;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const terrain = new THREE.Mesh(g, std({ map: tex.grass, vertexColors: true, roughness: 1 }));
    terrain.receiveShadow = true;
    scene.add(terrain);
  }

  // Sammelbehälter für zusammengefasste Low-Poly-Objekte
  const flatParts = [], smoothParts = [], farParts = [];

  // ------------------------------------------------------------ Stadt: Straßen, Häuser, Baumarkt
  const city = buildCity({ scene, box, part, smoothParts, flatParts, colliders, M, tex, worldUV, jitter });

  // ------------------------------------------------------------ Haus Nr. 24 (zwei Etagen, Altbarock) + Wintergarten
  const houseGroup = new THREE.Group();
  scene.add(houseGroup);
  target = houseGroup;
  const house = buildHouse({ scene, group: houseGroup, box, part, smoothParts, colliders, M, tex, worldUV });
  const interior = house.interior, openingsList = house.openings;
  const HX = HOUSE.HX, HZ0 = HOUSE.HZ0, HZ1 = HOUSE.HZ1;

  target = scene;

  // ------------------------------------------------------------ Garten
  // Kiesweg von der Haustür zum Gehweg
  box(-0.9, 0, 0.7, 0.9, 0.025, 14, M.gravel, { collide: false, cast: false });
  // Beete vor dem Haus
  for (const [x0, x1] of [[-6.5, -1.6], [1.6, 6.5]]) {
    box(x0, 0, 0.5, x1, 0.12, 1.7, M.soil, { collide: false, cast: false });
    box(x0 - 0.06, 0, 0.44, x1 + 0.06, 0.16, 0.5, M.stone, { collide: false });
    box(x0 - 0.06, 0, 1.7, x1 + 0.06, 0.16, 1.76, M.stone, { collide: false });
  }
  // Blumen in den Beeten
  {
    const heads = [];
    for (const [x0, x1] of [[-6.4, -1.7], [1.7, 6.4]]) {
      for (let i = 0; i < 90; i++) heads.push([x0 + r() * (x1 - x0), 0.55 + r() * 1.1]);
    }
    const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.01, 1, 4),
      std({ color: 0x3f7a2c }), heads.length);
    const flower = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 0),
      std({ roughness: 0.6, flatShading: true }), heads.length);
    const palette = [0xe8455a, 0xf2c53d, 0xffffff, 0xb46ae0, 0xff8ab3, 0xff7a2f];
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3();
    heads.forEach(([x, z], i) => {
      const h = 0.25 + r() * 0.3;
      mtx.compose(new V3(x, 0.12 + h / 2, z), q, s.set(1, h, 1)); stem.setMatrixAt(i, mtx);
      mtx.compose(new V3(x, 0.12 + h, z), q, s.set(1, 0.6, 1)); flower.setMatrixAt(i, mtx);
      flower.setColorAt(i, new THREE.Color(palette[Math.floor(r() * palette.length)]));
    });
    stem.castShadow = flower.castShadow = true;
    scene.add(stem, flower);
  }

  // Gartenzaun (weiß), Lücke für den Weg
  function fence(x0, z0, x1, z1) {
    const len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
    const rot = Math.atan2(-dz, dx);
    const picket = new THREE.BoxGeometry(0.08, 1.0, 0.025);
    const tip = new THREE.ConeGeometry(0.057, 0.08, 4);
    const rail = new THREE.BoxGeometry(len, 0.07, 0.03);
    const postG = new THREE.BoxGeometry(0.1, 1.15, 0.1);
    for (let t = 0.1; t < len; t += 0.16) {
      smoothParts.push(part(picket, 0x7a5235, new V3(x0 + dx * t, 0.5, z0 + dz * t), rot, ONE, 0.6, r));
      smoothParts.push(part(tip, 0x6e4a30, new V3(x0 + dx * t, 1.04, z0 + dz * t), rot + Math.PI / 4));
    }
    for (const y of [0.3, 0.75]) {
      smoothParts.push(part(rail, 0x5e3f28, new V3((x0 + x1) / 2 - dz * 0.03, y, (z0 + z1) / 2 + dx * 0.03), rot));
    }
    for (let t = 0; t <= len + 0.01; t += Math.max(1, len / Math.round(len / 2))) {
      smoothParts.push(part(postG, 0x553824, new V3(x0 + dx * t, 0.575, z0 + dz * t), rot));
    }
    colliders.push({
      minX: Math.min(x0, x1) - 0.06, maxX: Math.max(x0, x1) + 0.06, minY: 0, maxY: 1.08,
      minZ: Math.min(z0, z1) - 0.06, maxZ: Math.max(z0, z1) + 0.06,
    });
  }
  const PX = 13, PZ0 = -24, PZ1 = 13.6;
  fence(-PX, PZ1, -1.2, PZ1);
  fence(1.2, PZ1, PX, PZ1);
  fence(-PX, PZ0, -PX, PZ1);
  fence(PX, PZ0, PX, PZ1);
  fence(-PX, PZ0, PX, PZ0);

  // Briefkasten
  smoothParts.push(part(new THREE.BoxGeometry(0.08, 1.1, 0.08), 0x444a50, new V3(1.7, 0.55, 13.3)));
  smoothParts.push(part(new THREE.BoxGeometry(0.4, 0.32, 0.22), 0x2c5a8a, new V3(1.7, 1.2, 13.3)));
  smoothParts.push(part(new THREE.BoxGeometry(0.3, 0.025, 0.01), 0x111111, new V3(1.7, 1.28, 13.415)));
  colliders.push({ minX: 1.48, maxX: 1.92, minY: 0, maxY: 1.36, minZ: 13.18, maxZ: 13.42 });

  // ------------------------------------------------------------ Natur
  const leafGreens = [0x4f8a37, 0x5d9a3c, 0x3f7a30, 0x6aa443, 0x7a9f3a];
  function tree(x, z, s, kind) {
    const y = heightAt(x, z);
    if (kind === 'conifer') {
      smoothParts.push(part(new THREE.CylinderGeometry(0.1 * s, 0.18 * s, 1.4 * s, 7), 0x5a3d26, new V3(x, y + 0.7 * s, z)));
      [[1.7, 1.2], [1.3, 2.4], [0.85, 3.5]].forEach(([rad, h], i) => {
        const g = jitter(new THREE.ConeGeometry(rad * s, 2.2 * s, 8, 1), 0.25 * s, i + x * 7);
        flatParts.push(part(g, 0x2f5e34, new V3(x, y + h * s + 0.6 * s, z), r() * 6, ONE, 1, r));
      });
    } else {
      smoothParts.push(part(new THREE.CylinderGeometry(0.13 * s, 0.22 * s, 2.6 * s, 7), 0x6b4a30, new V3(x, y + 1.3 * s, z)));
      const n = 3 + Math.floor(r() * 3);
      const col = leafGreens[Math.floor(r() * leafGreens.length)];
      for (let i = 0; i < n; i++) {
        const rad = (1.0 + r() * 0.8) * s;
        const g = jitter(new THREE.IcosahedronGeometry(rad, 1), 0.35 * s, i * 13 + z * 3);
        const a = r() * Math.PI * 2, d = i === 0 ? 0 : (0.7 + r() * 0.6) * s;
        flatParts.push(part(g, col, new V3(x + Math.cos(a) * d, y + (3.1 + r() * 1.2) * s, z + Math.sin(a) * d),
          r() * 6, ONE, 1, r));
      }
    }
    colliders.push({ minX: x - 0.22 * s, maxX: x + 0.22 * s, minY: y - 1, maxY: y + 4 * s, minZ: z - 0.22 * s, maxZ: z + 0.22 * s });
  }
  function bush(x, z, s, col = 0x4c8a36) {
    const y = heightAt(x, z);
    for (let i = 0; i < 3; i++) {
      const g = jitter(new THREE.IcosahedronGeometry(0.55 * s, 1), 0.18 * s, i + x * 3 + z);
      flatParts.push(part(g, col, new V3(x + (r() - 0.5) * 0.6 * s, y + 0.4 * s, z + (r() - 0.5) * 0.6 * s),
        r() * 6, new V3(1, 0.8, 1), 1, r));
    }
  }
  function rock(x, z, s) {
    const y = heightAt(x, z);
    const g = jitter(new THREE.DodecahedronGeometry(s, 0), 0.3 * s, x * 11 + z);
    flatParts.push(part(g, 0x8d8c86, new V3(x, y + s * 0.3, z), r() * 6, new V3(1.2, 0.7, 1), 1, r));
    if (s > 0.5) colliders.push({ minX: x - s, maxX: x + s, minY: y - 1, maxY: y + s * 0.9, minZ: z - s, maxZ: z + s });
  }

  const inPlot = (x, z, m = 0) => x > -PX - m && x < PX + m && z > PZ0 - m && z < PZ1 + m;
  const onRoad = (x, z, m = 0) => (z > 14 - m && z < 25 + m && x > -62) || city.inCity(x, z, m);
  const freeSpot = (m) => {
    for (;;) {
      const a = r() * Math.PI * 2, d = 25 + Math.pow(r(), 0.8) * 260;
      const x = Math.cos(a) * d, z = -3 + Math.sin(a) * d;
      if (!inPlot(x, z, m) && !onRoad(x, z, m)) return [x, z];
    }
  };
  for (let i = 0; i < 260; i++) { const [x, z] = freeSpot(3); tree(x, z, 0.8 + r() * 0.7, r() < 0.4 ? 'conifer' : 'leaf'); }
  for (let i = 0; i < 120; i++) { const [x, z] = freeSpot(1.5); bush(x, z, 0.7 + r() * 0.8, leafGreens[i % 5]); }
  for (let i = 0; i < 70; i++) { const [x, z] = freeSpot(1.5); rock(x, z, 0.25 + r() * 0.9); }
  // Bäume und Büsche im eigenen Garten
  tree(-9.5, -18, 1.15, 'leaf'); tree(9.5, -19.5, 1.0, 'leaf'); tree(-10.5, 8, 0.9, 'leaf'); tree(10.5, 4, 1.1, 'conifer');
  for (let z = -22; z <= 11; z += 2.2) { bush(-12.2, z, 0.8); bush(12.2, z + 1, 0.8); }
  for (let x = -11; x <= 11; x += 2.4) bush(x, -23.2, 0.85);
  bush(-7.8, 0.8, 0.9, 0x3f7a30); bush(7.8, 0.8, 0.9, 0x3f7a30);

  // Grasbüschel um das Grundstück
  {
    const blade = new THREE.BufferGeometry();
    const pos = [], col = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3, lean = 0.06;
      const ca = Math.cos(a), sa = Math.sin(a), h = 0.22 + (i % 2) * 0.1;
      pos.push(-0.02 * sa, 0, 0.02 * ca, 0.02 * sa, 0, -0.02 * ca, ca * lean, h, sa * lean);
      col.push(0.04, 0.075, 0.028, 0.04, 0.075, 0.028, 0.12, 0.2, 0.06);
    }
    blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    blade.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    blade.computeVertexNormals();
    const count = 7000;
    const tufts = new THREE.InstancedMesh(blade,
      new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), count);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3();
    let n = 0;
    while (n < count) {
      const x = (r() - 0.5) * 110, z = -3 + (r() - 0.5) * 110;
      if (x > -HX - 0.4 && x < HX + 0.4 && z > HZ0 - 0.4 && z < HZ1 + 1.9) continue;
      if (Math.abs(x - WG.cx) < WG.R + 0.3 && z > WG.zc - WG.R - 0.3 && z < HZ0) continue;   // Wintergarten
      if (Math.abs(x) < 1.4 && z > 0 && z < 14) continue;
      if ((z > 13.7 && z < 25.3) || city.isBuilt(x, z)) continue;
      q.setFromAxisAngle(UP, r() * 6.28);
      const k = 0.7 + r() * 0.9;
      mtx.compose(new V3(x, heightAt(x, z), z), q, s.set(k, k, k));
      tufts.setMatrixAt(n++, mtx);
    }
    tufts.receiveShadow = true;
    scene.add(tufts);
  }

  // ------------------------------------------------------------ Wegweiser (Straßenseite: Möbelhaus rechts; Hausseite: links)
  {
    const street = T.sign([
      { text: 'Möbelhaus Heimelig  →' },
      { text: 'Lindenallee · Hauptstraße · ca. 130 m', small: true },
      { text: 'Pflanzen „Blattwerk“: am Park  →', small: true },
    ], { w: 768 });
    const home = T.sign([
      { text: '←  Möbelhaus Heimelig' },
      { text: 'Lindenallee · Hauptstraße · ca. 130 m', small: true },
      { text: '←  Pflanzen „Blattwerk“ am Park', small: true },
    ], { w: 768 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 0.05),
      [M.frame, M.frame, M.frame, M.frame, new THREE.MeshStandardMaterial({ map: street }), new THREE.MeshStandardMaterial({ map: home })]);
    board.position.set(4, 2.0, 14.8);
    board.castShadow = true;
    scene.add(board);
    smoothParts.push(part(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), 0x8a8f94, new V3(4, 1.2, 14.75)));
    colliders.push({ minX: 3.92, maxX: 4.08, minY: 0, maxY: 2.4, minZ: 14.67, maxZ: 14.83 });
  }

  // ------------------------------------------------------------ Berge in der Ferne
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + r() * 0.1, d = 620 + r() * 120;
    const h = 55 + r() * 110, rad = 110 + r() * 100;
    const g = jitter(new THREE.ConeGeometry(rad, h, 9, 3), 18, i);
    farParts.push(part(g, r() < 0.5 ? 0x5f7a5a : 0x6b7c6e, new V3(Math.cos(a) * d, h / 2 - 5, Math.sin(a) * d), r() * 6, ONE, 1, r));
  }

  // ------------------------------------------------------------ Zusammengefasste Meshes
  const merged = (parts, mat, shadow) => {
    const m = new THREE.Mesh(mergeGeometries(parts, false), mat);
    m.castShadow = shadow; m.receiveShadow = shadow;
    scene.add(m);
    return m;
  };
  merged(flatParts, M.flat, true);
  merged(smoothParts, M.smooth, true);
  merged(farParts, std({ vertexColors: true, flatShading: true, roughness: 1 }), false);

  // ------------------------------------------------------------ Wolken
  const clouds = new THREE.Group();
  {
    const cmat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8a96a8, fog: false });
    for (let i = 0; i < 28; i++) {
      const parts = [];
      const n = 4 + Math.floor(r() * 4);
      for (let j = 0; j < n; j++) {
        const g = new THREE.IcosahedronGeometry(8 + r() * 10, 1);
        parts.push(part(g, 0xffffff, new V3((j - n / 2) * 9 + r() * 5, r() * 4, r() * 10 - 5), 0, new V3(1, 0.55, 1)));
      }
      const m = new THREE.Mesh(mergeGeometries(parts, false), cmat);
      m.position.set((r() - 0.5) * 1200, 140 + r() * 80, (r() - 0.5) * 1200);
      clouds.add(m);
    }
  }
  scene.add(clouds);

  // ------------------------------------------------------------ Update pro Frame
  // others: Positionen der anderen Personen im Mehrspieler (Haustür geht auch für sie auf)
  function update(dt, camera, playerPos, others = []) {
    sky.position.copy(camera.position);
    sunDisc.position.copy(camera.position).addScaledVector(sunDir, 1200);
    // Schatten-Kamera folgt dem Spieler
    const snap = 2;
    const cx = Math.round(playerPos.x / snap) * snap, cz = Math.round(playerPos.z / snap) * snap;
    sun.target.position.set(cx, 0, cz);
    sun.position.set(cx, 0, cz).addScaledVector(sunDir, 150);
    city.update(dt, camera, playerPos);
    house.update(dt, playerPos, others);
    for (const c of clouds.children) {
      c.position.x += dt * 3;
      if (c.position.x > 650) c.position.x -= 1300;
    }
  }

  return {
    colliders, heightAt, update, spawn: new V3(0, 0, 9), bounds: 600, sun,
    houseGroup, rooms: interior.rooms, surfaces: interior.surfaces, lamps: interior.lamps, mirror: interior.mirror, roomAt: interior.roomAt,
    openings: openingsList, store: city.store, plantshop: city.plantshop, roomAtCity: city.placeAt,
  };
}
