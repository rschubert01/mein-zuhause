// Erdgeschoss des Möbelhauses „Heimelig“ – aufgebaut wie ein echter Markt:
//   Eingang (Mitte vorn) → Hauptgang quer durchs Haus (links und rechts), rechts endet er an der Treppe.
//   Vom Hauptgang gehen Seitengänge nach vorn und nach hinten ab; über jedem Seitengang hängt am Hauptgang ein
//   rotes Kategorieschild. Jeder Artikel hat genau einen Platz – dort steht er mit Vorrat (Stapel, Reihen) in
//   wechselnden Farben.
//   vorn links:   Textilien (Kissen, Decken, Poufs) und Pflanzen & Körbe, Gardinen an den Schaufenstern
//   vorn rechts:  Leuchten (Tischleuchten in Regalen, darüber die Deckenleuchten)
//   hinten:       Böden & Wände · Deko & Kleinkram (mit Wandregal) · Teppiche (Ständer, Rollen) · Bilderwände & Spiegel
//   rechte Wand:  Innentüren (Musterwand hinter der Treppe)
// Alles wird generisch nach kind/cat/sub/place einsortiert – neue Artikel finden automatisch ihren Platz.
import * as THREE from 'three';
import { PRODUCTS } from './products.js';
import { createObject } from './objects.js';
import { createKit, Run, sizeOfModel, isPlanty, colorize, canvasTex, wrapText, rng, remap, boxUV, subR, spreadVariants } from './market.js';
import { planks } from './patterns.js';

export { colorize, canvasTex, wrapText, rng, sizeOfModel, isPlanty };

const V3 = THREE.Vector3;
const SLAB_Y = 4.6;      // Unterkante der Zwischendecke (wie SLAB in store.js)

// Grundriss (z-Werte für eine Vorderwand bei z = 45; buildHall verschiebt sie zur echten Lage), passend zu store.js
export const EG = {
  MA0: 55.0, MA1: 58.0,                        // Hauptgang (z)
  ENTRY: [136.6, 148.4],                       // Eingangsbereich (x), vorn bis zum Hauptgang
  STAIRPLAZA: 158.4,                           // ab hier vorn rechts frei bis zur Treppe
  AISLE: 2.2, GD: 1.22, GX0: 121.0,            // Seitengänge: Breite, Gondeltiefe, Start
  FRONT: [47.4, 54.2],                         // Gondeln vorn (z)
  BACK: [[58.8, 65.6], [67.2, 73.8]],          // Gondeln hinten (z), dazwischen ein Quergang
};
// x-Bereich der Gondel k (Mitte und Kanten)
const gx = (k) => { const x0 = EG.GX0 + EG.AISLE * (k + 1) + EG.GD * k; return { x0, x1: x0 + EG.GD, c: x0 + EG.GD / 2 }; };
// Mitte des Seitengangs i (zwischen Gondel i−1 und i)
const aisleX = (i) => EG.GX0 + EG.AISLE * i + EG.GD * i + EG.AISLE / 2;

const objs = (f) => PRODUCTS.filter((p) => p.kind === 'object' && p.variants?.length && f(p));
// sortiert: nach Unterkategorie, dann Name (alles Gleiche beieinander)
const bySub = (a, b) => a.sub.localeCompare(b.sub) || a.name.localeCompare(b.name);

// ================================================================ Aufbau
export function buildHall(ctx) {
  const { group, pick, colliders, register, queue, brand, S, T0, L } = ctx;
  const X0 = S.x0 + T0, X1 = S.x1 - T0, Z0 = S.z0 + T0, Z1 = S.z1 - T0;
  // z-Werte des Grundrisses an die Lage des Hauses anpassen
  const DZ = S.z0 - 45;
  const E = { ...EG, MA0: EG.MA0 + DZ, MA1: EG.MA1 + DZ, FRONT: EG.FRONT.map((v) => v + DZ), BACK: EG.BACK.map((r) => r.map((v) => v + DZ)) };
  // Sichtweite je Abteilung: kleine Ware früher ausblenden als große (Bilder, Teppiche)
  const farOf = (z) => ({ bilder: 30, teppich: 30 }[z] ?? 20);
  const kit = createKit({ group, pick, colliders, register, queue, brand, base: 0, ceil: SLAB_Y, seed: 11, farOf });
  const { vbox, collide, R } = kit;
  const mirrorSurfaces = [];
  const stats = {};
  const WOOD = 0xb07f52, WOOD_D = 0x6e4a30, WOOD_L = 0xd2b48a, CREAM = 0xefe6d6, WHITE = 0xf1eee8;
  // Rückwandfarbe je Abteilung (Orientierung)
  const BACKS = { boden: 0x8c7a66, deko: 0x6f8a74, textil: 0xb98d93, pflanzen: 0x5f7a5a, licht: 0x34405a, bilder: 0x2f4636 };

  // ---------------------------------------------------------------- Hauptgang: heller Bodenstreifen mit roten Kanten
  {
    const mat = new THREE.MeshStandardMaterial({ color: 0xe9e2d6, roughness: 0.55 });
    const x0 = X0 + 0.6, x1 = ST_X0(L) - 0.3;
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, E.MA1 - E.MA0), mat);
    strip.rotation.x = -Math.PI / 2; strip.position.set((x0 + x1) / 2, 0.053, (E.MA0 + E.MA1) / 2); strip.receiveShadow = true;
    group.add(strip);
    for (const z of [E.MA0, E.MA1]) vbox(x0, 0.05, z - 0.04, x1, 0.056, z + 0.04, brand);
    // Weg vom Eingang zum Hauptgang
    const ent = new THREE.Mesh(new THREE.PlaneGeometry(3.2, E.MA0 - Z0 - 0.3), mat);
    ent.rotation.x = -Math.PI / 2; ent.position.set(142.5, 0.053, (Z0 + 0.3 + E.MA0) / 2); ent.receiveShadow = true;
    group.add(ent);
  }
  function ST_X0(l) { return l.stair.x0; }

  // ---------------------------------------------------------------- Artikel nach Abteilungen
  const smalls = objs((p) => p.place === 'top' && p.cat !== 'Leuchten' && !isPlanty(p));
  const textiles = smalls.filter((p) => p.cat === 'Textilien').sort(bySub);
  const plantsTop = objs((p) => isPlanty(p) && p.place === 'top' && p.cat !== 'Leuchten').sort(bySub);
  const baskets = smalls.filter((p) => p.cat === 'Deko' && /korb|körbe|aufbewahr/i.test(p.sub)).sort(bySub);
  const deko = smalls.filter((p) => p.cat !== 'Textilien' && !baskets.includes(p)).sort(bySub);
  const floorDeco = objs((p) => p.place === 'floor' && (p.cat === 'Deko' || p.cat === 'Textilien') && !isPlanty(p)).sort(bySub);
  const floorPlants = objs((p) => isPlanty(p) && p.place === 'floor').sort(bySub);
  const tableLamps = objs((p) => p.place === 'top' && p.cat === 'Leuchten').sort(bySub);
  const floorLamps = objs((p) => p.place === 'floor' && p.cat === 'Leuchten').sort(bySub);
  const ceilLamps = objs((p) => p.place === 'ceiling' && !isPlanty(p)).sort(bySub);
  const hangPlants = objs((p) => p.place === 'ceiling' && isPlanty(p));
  const hangables = objs((p) => p.place === 'wall' && p.cat !== 'Spiegel' && p.cat !== 'Möbel');
  const mirrors = objs((p) => p.cat === 'Spiegel' && (p.place === 'wall' || p.place === 'floor'));
  const rugs = objs((p) => p.place === 'rug');
  const doors = objs((p) => p.place === 'door');
  const curtains = objs((p) => p.place === 'curtain' || p.place === 'rod');

  // Hilfe: Gondel (zweiseitig) über den z-Bereich [za, zb] bei Gondel k → Fachstrecken links (Seite −x) und rechts (+x)
  const gondola = (k, za, zb, opts) => {
    const g = gx(k);
    const lanes = kit.shelf(new V3(g.c, 0, za), new V3(g.c, 0, zb), new V3(1, 0, 0), { depth: (EG.GD - 0.03) / 2, double: true, ...opts });
    return { east: lanes.filter((l) => l.side > 0), west: lanes.filter((l) => l.side < 0), g };
  };
  // Ware auf einer Gondelseite zur Gangseite hin – Fächer von oben nach unten auffüllen (Augenhöhe zuerst)
  const order = (lanes) => [...lanes].sort((a, b) => Math.abs(a.y - 1.0) - Math.abs(b.y - 1.0));
  // Seitengangschild am Hauptgang
  const signs = [];
  const aisleSign = (i, front, title, sub) => signs.push({ x: aisleX(i), z: front ? E.MA0 - 0.25 : E.MA1 + 0.25, title, sub });
  // Standort-Text
  const detailOf = (aisleName) => (ln, u) => `${aisleName}, ${ln.y > 1.3 ? 'oben' : ln.y < 0.5 ? 'unten' : 'auf Augenhöhe'}`;
  // Bodenplattform (Podest) für größere Bodenstücke vor einem Gondelkopf
  const podium = (x0, z0, x1, z1) => {
    vbox(x0, 0, z0, x1, 0.14, z1, CREAM); vbox(x0 - 0.02, 0, z0 - 0.02, x1 + 0.02, 0.03, z1 + 0.02, WOOD_D);
    collide(x0, x1, z0, z1, 0.5);
  };

  // ================================================================ vorn links: Textilien, Pflanzen & Körbe
  {
    const [za, zb] = E.FRONT;
    const floorTex = floorDeco.filter((p) => p.cat === 'Textilien');
    const floorOther = floorDeco.filter((p) => p.cat !== 'Textilien');
    const smallFloor = [...floorTex, ...floorOther, ...floorPlants].filter((p) => sizeOfModel(p).h < 1.0);
    const bigFloor = [...floorTex, ...floorOther, ...floorPlants].filter((p) => sizeOfModel(p).h >= 1.0);
    const items = [...textiles, ...baskets, ...plantsTop, ...smallFloor];
    const placeOf = (p) => (p.cat === 'Textilien' ? 'Textilien · Kissen & Decken' : 'Pflanzen & Körbe');
    // Seiten der Reihe nach: Wandregal, dann Gondeln 0–3 (West, Ost) – nur so viele wie die Ware füllt
    const LVG = [0.12, 0.6, 1.08, 1.55];
    const faceCap = (LVG.length - 1) * (zb - za - 0.2);
    const need = kit.need(items) * 1.5;
    const wallCap = 4 * (zb - za - 0.2);
    const nFaces = THREE.MathUtils.clamp(Math.ceil(Math.max(0, need - wallCap * 0.8) / (faceCap * 0.8)), 2, 8);
    stats.textilFaces = nFaces;
    const wall = kit.shelf(new V3(X0 + 0.02, 0, zb), new V3(X0 + 0.02, 0, za), new V3(1, 0, 0), { depth: 0.42, levels: [0.12, 0.55, 0.95, 1.35, 1.75], height: 2.35, back: BACKS.textil });
    const lanes = [...order(wall)];
    const aisleOf = new Map(wall.map((l) => [l, 0]));
    const built = [];
    for (const k of [0, 1, 2, 3]) {
      const fW = 2 * k, fE = 2 * k + 1;
      if (fW >= nFaces) { actionTables(k, za, zb, [...textiles, ...plantsTop]); continue; }
      const g = gondola(k, za, zb, { back: k < 2 ? BACKS.textil : BACKS.pflanzen, levels: LVG, height: 1.6 });
      built.push(k);
      for (const l of order(g.west)) { lanes.push(l); aisleOf.set(l, k); }
      if (fE < nFaces) for (const l of order(g.east)) { lanes.push(l); aisleOf.set(l, k + 1); }
    }
    const placed = new Map();
    let rest = kit.fillLanes(lanes, items, { zone: 'textil', place: placeOf, detail: (ln) => `Seitengang ${aisleOf.get(ln) + 1} vorn links, ${ln.y > 1.3 ? 'oben' : ln.y < 0.5 ? 'unten' : 'auf Augenhöhe'}`, variants: 4, onPlace: (p, ln) => placed.set(p, aisleOf.get(ln)) });
    // große Bodenstücke (Bodenvasen, große Pflanzen, Poufs) auf Podesten vor den Gondelköpfen am Gang vorn
    rest = [...rest, ...bigFloor];
    for (const k of [0, 1, 2, 3]) {
      const g = gx(k);
      podium(g.x0 - 0.2, za - 1.05, g.x1 + 0.2, za - 0.15);
      rest = kit.floorRow(new Run(new V3(g.x0 - 0.15, 0, za - 1.0), new V3(g.x1 + 0.15, 0, za - 1.0), new V3(0, 0, -1), { y: 0.14 }), rest, { zone: 'textil', place: placeOf(rest[0] || {}), detail: () => 'vorn am Gondelkopf', copies: 1, gap: 0.08, maxD: 0.9 });
    }
    // was auf keinem Podest Platz hat (sehr große Pflanzen): vorn am Hauptgang neben dem Eingangsbereich
    if (rest.length) rest = kit.floorRow(new Run(new V3(EG.ENTRY[0] + 0.2, 0, E.MA0 - 0.1), new V3(141.0, 0, E.MA0 - 0.1), new V3(0, 0, -1)), rest, { zone: 'textil', place: 'Pflanzen & Körbe · am Hauptgang', detail: () => 'vorn am Hauptgang, links vom Eingang', copies: 1, gap: 0.15, maxD: 1.6 });
    stats.textilMissing = rest.length;
    // Hängepflanzen über dem Gang
    hangPlants.forEach((p, i) => {
      const v = p.variants[0], o = createObject(p, v), s = sizeOfModel(p);
      const x = aisleX(Math.min(3, built.length)), z = za + 1.2 + i * 1.6;
      o.position.set(x, SLAB_Y - 0.3 - s.h, z);
      kit.show(p, v, o, { zone: 'textil' });
      kit.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 5).translate(x, SLAB_Y - 0.15, z), 0x222222);
      kit.where(p, v, new V3(x, 0, z + 1.2), new V3(x, SLAB_Y - 0.3 - s.h / 2, z), 'Pflanzen & Körbe', 'hängt über dem Gang');
    });
    // Schilder nach Inhalt
    for (let i = 0; i <= 4; i++) {
      const subs = [...new Set([...placed].filter(([, a]) => a === i).map(([p]) => p.sub))];
      if (subs.length) aisleSign(i, true, subs.slice(0, 2).join(' & '), subs.slice(2, 5).join(' · ') || (i < 2 ? 'Textilien' : 'Wohnaccessoires'));
    }
  }

  // ================================================================ vorn rechts: Leuchten
  {
    const [za, zb] = E.FRONT;
    const ks = [8, 9];
    const lanes = [];
    for (const k of ks) { const g = gondola(k, za, zb, { back: BACKS.licht, levels: [0.12, 0.62, 1.12, 1.62], height: 1.66, topLane: true, wood: 0xcaa77a }); lanes.push(...order(g.west), ...order(g.east)); }
    // Tischleuchten auf Augenhöhe und oben, große auf die Deckplatte
    kit.fillLanes(lanes, tableLamps, { zone: 'licht', place: 'Leuchten · Tischleuchten', detail: detailOf('vorn rechts, Leuchten'), variants: 3 });
    // Stehleuchten: Reihe an der Rückwand des Eingangsbereichs
    const run = new Run(new V3(EG.ENTRY[1] + 0.1, 0, za - 0.6), new V3(EG.ENTRY[1] + 0.1, 0, zb), new V3(1, 0, 0));
    kit.floorRow(run, floorLamps, { zone: 'licht', place: 'Leuchten · Stehleuchten', detail: () => 'vorn rechts an der Wand', copies: 2, gap: 0.25 });
    vbox(run.a.x - 0.05, 0, za - 0.7, run.a.x, 2.6, zb + 0.1, BACKS.licht);
    collide(run.a.x - 0.1, run.a.x + 0.05, za - 0.7, zb + 0.1, 2.6);
    // Deckenleuchten: dunkles Deckenfeld, Leuchten über Gondeln und Gängen, verschieden hoch
    if (ceilLamps.length) {
      const x0 = gx(7).x1 + 1.2, x1 = EG.STAIRPLAZA - 0.3;
      vbox(x0 - 0.4, SLAB_Y - 0.06, za - 0.6, x1 + 0.3, SLAB_Y - 0.02, zb + 0.4, 0x3b2f29);
      const lines = [aisleX(8), gx(8).c, aisleX(9), gx(9).c, aisleX(10)].filter((x) => x < x1);
      const wC = (p) => Math.max(0.45, sizeOfModel(p).w) + 0.4;
      const cap = zb - za - 0.4;
      const fill = lines.map((x) => ({ x, list: [] }));
      let li = 0;
      for (const p of [...ceilLamps].sort((a, b) => sizeOfModel(b).w - sizeOfModel(a).w)) {
        let t = null;
        for (let k = 0; k < fill.length && !t; k++) { const l = fill[(li + k) % fill.length]; if (l.list.reduce((a, q) => a + wC(q), 0) + wC(p) <= cap) { t = l; li = (li + k + 1) % fill.length; } }
        if (!t) { stats.ceilMissing = (stats.ceilMissing || 0) + 1; continue; }
        t.list.push(p);
      }
      fill.forEach((ln, i) => {
        const tot = ln.list.reduce((a, q) => a + wC(q), 0), gap = (cap - tot) / (ln.list.length + 1);
        let z = za + 0.2 + gap;
        const overShelf = ks.some((k) => Math.abs(gx(k).c - ln.x) < 0.1);
        ln.list.forEach((p) => {
          const s = sizeOfModel(p), zc = z + wC(p) / 2;
          const lowest = overShelf ? 2.3 : 2.4;
          const top = THREE.MathUtils.clamp(SLAB_Y - 0.25 - R() * 0.8, Math.min(lowest + s.h, SLAB_Y - 0.1), SLAB_Y - 0.1);
          const v = p.variants[0], o = createObject(p, v);
          o.position.set(ln.x, top, zc); o.rotation.y = R() * Math.PI;
          kit.show(p, v, o, { zone: 'licht' });
          if (top < SLAB_Y - 0.08) kit.geo(new THREE.CylinderGeometry(0.006, 0.006, SLAB_Y - top, 5).translate(ln.x, (SLAB_Y + top) / 2, zc), 0x222222);
          const sx = overShelf ? ln.x + EG.GD / 2 + 1.0 : ln.x;
          kit.where(p, v, new V3(sx, 0, zc), new V3(ln.x, top - Math.min(s.h, 1.2) / 2, zc), 'Leuchten · Deckenleuchten', 'hängt über den Leuchtenregalen');
          z += wC(p) + gap;
        });
      });
    }
    aisleSign(8, true, 'Leuchten', 'Tischleuchten · Stehleuchten');
    aisleSign(9, true, 'Leuchten', 'Deckenleuchten · Pflanzenlampen');
    aisleSign(10, true, 'Deckenleuchten', 'Pendel · Kronleuchter · Spots');
  }

  // ================================================================ hinten links: Böden & Wände (Musterbahnen, Packungen, Farbeimer)
  {
    const FD = 0.58, GH = 2.3, SH = [0.12, 0.66], LEDGE = 1.2;
    const isWood = (p) => /diele|parkett|laminat|vinyl|holz/i.test(p.sub);
    const isCarpet = (p) => /teppich/i.test(p.sub);
    const baseW = (p) => (p.kind === 'floor' ? (isWood(p) || isCarpet(p) ? 0.62 : 0.5) : p.sub === 'Wandfarbe' ? 0.44 : 0.48);
    const GROUPS = [
      { title: 'Tapeten', f: (p) => p.kind === 'wall' && p.sub !== 'Wandfarbe' },
      { title: 'Wandfarben', f: (p) => p.kind === 'wall' },
      { title: 'Holzböden', f: (p) => p.kind === 'floor' && isWood(p) },
      { title: 'Fliesen', f: (p) => p.kind === 'floor' && !isCarpet(p) },
      { title: 'Teppichboden', f: (p) => p.kind === 'floor' },
    ];
    const surf = [], used = new Set();
    for (const gr of GROUPS) PRODUCTS.filter((p) => (p.kind === 'floor' || p.kind === 'wall') && !used.has(p) && gr.f(p)).sort((a, b) => a.sub.localeCompare(b.sub)).forEach((p) => { used.add(p); surf.push({ p, group: gr.title }); });
    // Seiten (Strecke an der Vorderkante, n zum Gang): linke Außenwand, dann Gondeln 0–2 (beide Seiten), je zwei Abschnitte
    const faces = [];
    const segs = E.BACK;
    for (const [za, zb] of segs) faces.push({ run: new Run(new V3(X0 + FD, 0, zb - 0.1), new V3(X0 + FD, 0, za + 0.1), new V3(1, 0, 0)), aisle: 0, wall: true });
    for (const k of [0, 1, 2]) for (const side of [-1, 1]) for (const [za, zb] of segs) {
      const g = gx(k), fx = g.c + side * (EG.GD / 2);
      faces.push({ run: side > 0 ? new Run(new V3(fx, 0, zb - 0.1), new V3(fx, 0, za + 0.1), new V3(1, 0, 0)) : new Run(new V3(fx, 0, za + 0.1), new V3(fx, 0, zb - 0.1), new V3(-1, 0, 0)), aisle: side > 0 ? k + 1 : k });
    }
    // Reihenfolge: Gang für Gang (Gang 0 = Wand + Gondel 0 West, …)
    faces.sort((a, b) => a.aisle - b.aisle || (a.wall ? -1 : 0));
    const capacity = faces.reduce((a, f) => a + f.run.len - 0.1, 0), need = surf.reduce((a, e) => a + baseW(e.p), 0);
    let kW = THREE.MathUtils.clamp(capacity / need, 0.8, 2.2);
    const pack = (k) => {
      let fi = 0, u = 0.05, missing = 0; const cols = [];
      for (const e of surf) {
        const cw = baseW(e.p) * k;
        while (fi < faces.length && u + cw > faces[fi].run.len - 0.05) { fi++; u = 0.05; }
        if (fi >= faces.length) { missing++; continue; }
        cols.push({ ...e, face: faces[fi], cw, u: u + cw / 2 }); u += cw;
      }
      return { cols, missing };
    };
    let packed = pack(kW);
    while (packed.missing && kW > 0.8) { kW *= 0.97; packed = pack(kW); }
    stats.surfFacing = +kW.toFixed(2); stats.surfMissing = packed.missing;
    // Gestelle
    const frameRun = (run) => {
      const box = (u0, u1, y0, y1, w0, w1, hex) => { const c = run.at((u0 + u1) / 2, 0, (w0 + w1) / 2); kit.geo(new THREE.BoxGeometry(Math.abs(u1 - u0), y1 - y0, Math.abs(w1 - w0)).rotateY(run.ry).translate(c.x, (y0 + y1) / 2, c.z), hex); };
      box(0, run.len, 0, GH, -FD - 0.03, -FD + 0.005, BACKS.boden);
      box(0, run.len, 0, SH[0], -FD, 0, WOOD_D);
      box(0, run.len, SH[1] - 0.035, SH[1], -FD, 0, WOOD);
      box(0, run.len, LEDGE - 0.03, LEDGE, -0.1, 0, WOOD);
      box(-0.02, run.len + 0.02, GH, GH + 0.06, -FD - 0.03, 0.02, WOOD_D);
      for (const u of [0, run.len - 0.04]) box(u, u + 0.04, 0, GH, -FD, 0, WOOD);
    };
    for (const f of faces) frameRun(f.run);
    for (const [za, zb] of segs) {
      collide(X0, X0 + FD, za, zb, GH + 0.1);
      for (const k of [0, 1, 2]) collide(gx(k).x0, gx(k).x1, za, zb, GH + 0.1);
    }
    // Ware
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), ONE = new V3(1, 1, 1);
    for (const col of packed.cols) {
      const { p, face, cw, u } = col, run = face.run, c = kit.cellsOf(p), ry = run.ry;
      const F = (lx, y, lz, rx = 0, ryl = 0, rz = 0) => {
        Q.setFromEuler(EU.set(rx, ryl, rz)).premultiply(new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, ry));
        return M.clone().compose(run.at(u + lx, y, lz), Q, ONE);
      };
      // Musterflächen / Farbkarten / Bodenmuster an der Rückwand
      const back = -FD + 0.006;
      if (p.kind === 'wall' && p.sub !== 'Wandfarbe') {
        const w = cw - 0.03, n = Math.max(1, Math.round(w / 0.5));
        for (let i = 0; i < n; i++) kit.pushA(remap(new THREE.PlaneGeometry(w / n, 0.98), c.sw).applyMatrix4(F(-w / 2 + (i + 0.5) * w / n, LEDGE + 0.53, back)), p);
      } else if (p.kind === 'wall') {
        kit.pushA(remap(new THREE.PlaneGeometry(Math.min(cw - 0.1, 0.62), 0.86), c.label).applyMatrix4(F(0, LEDGE + 0.5, back)), p);
      } else {
        const w = Math.min(cw - 0.12, 1.5), h = 0.86;
        kit.geo(new THREE.BoxGeometry(w + 0.05, h + 0.05, 0.02).applyMatrix4(F(0, LEDGE + 0.5, back + 0.005)), WOOD_D);
        const n = Math.max(1, Math.round(w / 0.45));
        for (let i = 0; i < n; i++) kit.pushA(remap(new THREE.PlaneGeometry(w / n, h), c.sw).applyMatrix4(F(-w / 2 + (i + 0.5) * w / n, LEDGE + 0.5, back + 0.017)), p);
      }
      { const v = new V3().setFromMatrixPosition(F(0, LEDGE - 0.045, 0.004)); kit.tag(p, v.x, v.y, v.z, ry); }
      for (const y0 of SH) {
        const put = (unitW, fn) => { const m = Math.max(1, Math.floor((cw - 0.04) / unitW)); for (let i = 0; i < m; i++) fn(-cw / 2 + (cw - m * unitW) / 2 + (i + 0.5) * unitW); };
        if (p.kind === 'floor' && isCarpet(p)) {
          put(0.56, (lx) => { for (let i = 0; i < 4; i++) kit.pushA(boxUV(0.5, 0.075, 0.44, c.sw, c.sw).applyMatrix4(F(lx, y0 + 0.0375 + i * 0.077, -FD / 2, 0, i % 2 ? 0.03 : -0.02)), p); });
        } else if (p.kind === 'floor') {
          const wood = isWood(p), pw = wood ? 0.56 : 0.44, ph = wood ? 0.085 : 0.07, n = wood ? 4 : 5;
          put(pw + 0.04, (lx) => { for (let i = 0; i < n; i++) kit.pushA(boxUV(pw, ph, 0.46, c.label, subR(kit.CARD, 0.3, 0.7, 0.3, 0.7)).applyMatrix4(F(lx, y0 + ph / 2 + i * ph, -FD / 2, 0, i % 2 ? 0.02 : -0.015)), p); });
        } else if (p.sub === 'Wandfarbe') {
          put(0.3, (lx) => {
            for (const dz of [-0.14, -0.43]) {
              kit.pushA(remap(new THREE.CylinderGeometry(0.13, 0.12, 0.28, 18, 1, true), c.label).applyMatrix4(F(lx, y0 + 0.14, dz)), p);
              kit.pushA(remap(new THREE.CircleGeometry(0.13, 18), kit.BUCKET).applyMatrix4(F(lx, y0 + 0.282, dz, -Math.PI / 2)), p);
            }
          });
        } else {
          put(0.54, (lx) => {
            for (const [dz, y] of [[-0.12, 0.055], [-0.24, 0.055], [-0.36, 0.055], [-0.18, 0.155], [-0.3, 0.155], [-0.24, 0.255]]) {
              kit.pushA(remap(new THREE.CylinderGeometry(0.055, 0.055, 0.5, 14), c.sw).applyMatrix4(F(lx, y0 + y, dz, 0, 0, Math.PI / 2)), p);
            }
          });
        }
      }
      const look = new V3().setFromMatrixPosition(F(0, 1.45, -FD + 0.1)), stand = new V3().setFromMatrixPosition(F(0, 0, 1.1));
      const half = run.at(u, 0, 0).z < (segs[0][1] + segs[1][0]) / 2 ? 'vorderer Teil' : 'hinterer Teil';
      kit.where(p, null, stand, look, `Böden & Wände · ${col.group}`, `Seitengang ${face.aisle + 1} hinten links, ${half}`);
    }
    // Schilder über den Seitengängen
    const groupsOf = (aisle) => [...new Set(packed.cols.filter((c) => c.face.aisle === aisle).map((c) => c.group))];
    for (const i of [0, 1, 2, 3]) { const g = groupsOf(i); if (g.length) aisleSign(i, false, g.slice(0, 2).join(' & '), g.slice(2).join(' · ') || 'Böden & Wände'); }
  }

  // Aktionstische statt Gondel (frei gebliebener Abschnitt): zwei Tische mit Deko-Wiederholungen (erste Farbe)
  function actionTables(k, za, zb, pool = deko) {
    const g = gx(k), TW = 1.1, TL = (zb - za - 1.2) / 2;
    for (let t = 0; t < 2; t++) {
      const z0 = za + 0.3 + t * (TL + 0.6), z1 = z0 + TL, cx = g.c;
      vbox(cx - TW / 2, 0.74, z0, cx + TW / 2, 0.78, z1, WOOD_L);
      for (const sx of [-1, 1]) for (const zz of [z0 + 0.1, z1 - 0.1]) vbox(cx + sx * (TW / 2 - 0.08) - 0.03, 0, zz - 0.03, cx + sx * (TW / 2 - 0.08) + 0.03, 0.74, zz + 0.03, WOOD_D);
      collide(cx - TW / 2, cx + TW / 2, z0, z1, 1.0);
      for (const side of [-1, 1]) {
        const ln = side < 0 ? new Run(new V3(cx - 0.05, 0, z0 + 0.1), new V3(cx - 0.05, 0, z1 - 0.1), new V3(-1, 0, 0)) : new Run(new V3(cx + 0.05, 0, z1 - 0.1), new V3(cx + 0.05, 0, z0 + 0.1), new V3(1, 0, 0));
        let u = 0.12;
        for (let n = 0; n < 12 && u < ln.len - 0.25; n++) {
          const p = pool[Math.floor(R() * pool.length)], s = p && sizeOfModel(p);
          if (!p || s.h > 0.55 || s.w > 0.5) continue;
          const v = p.variants[0], o = createObject(p, v);
          o.rotation.y = ln.ry + (R() - 0.5) * 0.5;
          const pos = ln.at(u + s.w / 2, 0, 0.28);
          kit.setOn(o, pos.x, 0.78, pos.z);
          kit.show(p, v, o, { zone: 'deko' });
          u += s.w + 0.1 + R() * 0.08;
        }
      }
    }
  }

  // ================================================================ hinten Mitte: Deko & Kleinkram (Gondeln 3–5 + Wandregal an der Rückwand)
  {
    const lanes = [];
    const segs = E.BACK;
    const aisleOfLane = [];
    // nur so viele Gondel-Abschnitte wie die Ware füllt (Rest: Aktionstische) – vorn am Hauptgang zuerst
    const LV = [0.12, 0.55, 0.95, 1.35, 1.75];
    const perSeg = 2 * (LV.length - 1) * (segs[0][1] - segs[0][0] - 0.2);
    const needDeko = kit.need(deko) * 1.6;
    const order6 = [[3, 0], [4, 0], [5, 0], [3, 1], [4, 1], [5, 1]];
    const nSeg = THREE.MathUtils.clamp(Math.ceil(needDeko / (perSeg * 0.8)), 2, 6);
    stats.dekoSegments = nSeg;
    order6.forEach(([k, si], j) => {
      const [za, zb] = segs[si];
      if (j >= nSeg) { actionTables(k, za, zb); return; }
      const g = gondola(k, za, zb, { back: BACKS.deko, levels: LV, height: 2.1 });
      for (const l of order(g.west)) { lanes.push(l); aisleOfLane.push(k); }
      for (const l of order(g.east)) { lanes.push(l); aisleOfLane.push(k + 1); }
    });
    // Wandregal an der Rückwand (die „Zwischenform“ zwischen Regal und Wand): kleine Artikel in Reihen
    const wx0 = gx(3).x0 - 0.6, wx1 = gx(5).x1 + 0.6;
    const wallLanes = kit.shelf(new V3(wx0, 0, Z1 - 0.02), new V3(wx1, 0, Z1 - 0.02), new V3(0, 0, -1), { depth: 0.34, levels: [0.3, 0.7, 1.05, 1.4, 1.75, 2.1], height: 2.5, back: BACKS.deko, wood: WOOD_L });
    // Reihenfolge: Rückwand zuerst die kleinsten Dinge (Kleinkram), dann die Gondeln nach Unterkategorien
    const tiny = deko.filter((p) => { const s = sizeOfModel(p); return s.h < 0.3 && s.w < 0.35; });
    const rest = deko.filter((p) => !tiny.includes(p));
    const leftA = kit.fillLanes(order(wallLanes), tiny, { zone: 'deko', place: 'Deko & Kleinkram · Wandregal', detail: (ln) => `Wandregal hinten, ${ln.y > 1.3 ? 'oben' : ln.y < 0.5 ? 'unten' : 'auf Augenhöhe'}`, variants: 4 });
    const aisleName = (ln) => { const i = lanes.indexOf(ln); return `Seitengang ${aisleOfLane[i] + 1} hinten`; };
    const leftB = kit.fillLanes(lanes, [...leftA, ...rest], { zone: 'deko', place: 'Deko & Kleinkram', detail: (ln) => `${aisleName(ln)}, ${ln.y > 1.3 ? 'oben' : ln.y < 0.5 ? 'unten' : 'auf Augenhöhe'}`, variants: 4 });
    stats.dekoMissing = leftB.length;
    // Schilder: Unterkategorien je Gang (aus der Reihenfolge der Ware)
    const subs = [...new Set(deko.map((p) => p.sub))];
    const third = Math.ceil(subs.length / 3);
    [4, 5, 6].forEach((i, j) => {
      const part = subs.slice(j * third, (j + 1) * third);
      aisleSign(i, false, j === 0 ? 'Deko' : j === 1 ? 'Wohnaccessoires' : 'Kleinkram & Stapel', part.join(' · ') || 'Deko');
    });
  }

  // ================================================================ hinten: Teppiche (Ständer zum Durchblättern, Rollen, Stapel am Hauptgang)
  {
    const BIG = (p) => { const s = sizeOfModel(p); return Math.max(s.w, s.d) > 3.3 || s.w * s.d > 8; };
    const normal = rugs.filter((p) => !BIG(p)).sort((a, b) => a.name.localeCompare(b.name)), big = rugs.filter(BIG);
    const RPITCH = 0.34, TILT = 0.62, BAR = 2.55, PX = 0.95, metal = 0x3b3f44, BRASS = 0xb8913f;
    const rails = [];
    for (const k of [6, 7]) for (const [za, zb] of E.BACK) rails.push({ x: gx(k).c, za: za + 0.3, zb: zb - 0.3, k });
    const per = Math.max(1, Math.floor((rails[0].zb - rails[0].za - 0.6) / RPITCH));
    const queueRugs = [...normal];
    rails.forEach((rl, r) => {
      const list = queueRugs.splice(0, per);
      if (!list.length) return;
      const { x: rx, za: z0 } = rl, z1 = rl.zb;
      for (const zz of [z0, z1]) {
        for (const sx of [-1, 1]) {
          vbox(rx + sx * PX - 0.03, 0, zz - 0.03, rx + sx * PX + 0.03, BAR + 0.12, zz + 0.03, metal);
          vbox(rx + sx * PX - 0.04, 0, zz - 0.32, rx + sx * PX + 0.04, 0.05, zz + 0.32, metal);
          kit.geo(new THREE.SphereGeometry(0.045, 12, 8).translate(rx + sx * PX, BAR + 0.15, zz), BRASS);
        }
        vbox(rx - PX, BAR + 0.04, zz - 0.03, rx + PX, BAR + 0.1, zz + 0.03, metal);
      }
      kit.geo(new THREE.CylinderGeometry(0.022, 0.022, z1 - z0 + 0.1, 12).rotateX(Math.PI / 2).translate(rx, BAR, (z0 + z1) / 2), BRASS);
      collide(rx - PX - 0.06, rx + PX + 0.06, z0 - 0.33, z1 + 0.33, BAR);
      // abwechselnd nach links und rechts geneigt (beide Gänge sehen Teppiche)
      list.forEach((p, i) => {
        const v = p.variants[0], o = createObject(p, v), s = sizeOfModel(p);
        const long = Math.max(s.w, s.d), short = Math.min(s.w, s.d), swap = s.w > s.d;
        const k = Math.min(1, 2.3 / long, 1.75 / short);
        const zc = z0 + 0.35 + i * ((z1 - z0 - 0.5) / Math.max(1, list.length - 1 || 1));
        const tilt = (r % 2 ? 1 : -1) * TILT;
        o.rotation.set(-Math.PI / 2, tilt, swap ? Math.PI / 2 : 0, 'YXZ');
        o.scale.setScalar(k);
        o.position.set(rx, BAR - 0.1 - long * k / 2, zc);
        kit.show(p, v, o, { zone: 'teppich', minSize: 0.02 });
        kit.geo(new THREE.BoxGeometry(short * k + 0.04, 0.05, 0.03).rotateY(tilt).translate(rx, BAR - 0.1, zc), metal);
        const sideX = tilt > 0 ? -1 : 1;
        const tp = new V3(rx + sideX * 0.25, BAR - 0.25, zc);
        kit.tag(p, tp.x, tp.y, tp.z, sideX > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0.7);
        kit.where(p, v, new V3(rx + sideX * 1.6, 0, zc), new V3(rx, 1.4, zc), 'Teppiche · zum Durchblättern', `Ständer ${r + 1}, ${i + 1}. Teppich`);
      });
    });
    big.push(...queueRugs);          // was nicht an die Ständer passt, liegt bei den großen
    // Große Teppiche: aufrecht stehende Rollen am Hauptgang (vor den Teppich-Gängen) + aufgeschlagener Stapel an der Rückwand
    const rugMatOf = (o) => { let best = null, area = -1; o.traverse((m) => { if (m.isMesh && m.material?.map) { const bb = new THREE.Box3().setFromObject(m), s = bb.getSize(new V3()); if (s.x * s.z > area) { area = s.x * s.z; best = m.material; } } }); return best; };
    const binX0 = gx(6).x0 - 0.2, binX1 = gx(7).x1 + 0.2, binZ0 = E.MA1 + 0.15, binZ1 = E.BACK[0][0] - 0.05;
    const allBig = [...big];
    const rollPos = [];
    const RR = 0.16;
    for (let x = binX0 + 0.25; x < binX1 - 0.2 && rollPos.length < Math.max(allBig.length, 8); x += 2 * RR + 0.06) rollPos.push(x);
    vbox(binX0, 0, binZ0, binX1, 0.4, binZ1 + 0.02, WOOD);       // Kasten für die Rollen
    vbox(binX0, 0.4, binZ0, binX1, 0.44, binZ0 + 0.05, WOOD_D);
    collide(binX0, binX1, binZ0, binZ1, 1.2);
    rollPos.forEach((x, i) => {
      const p = allBig.length ? allBig[i % allBig.length] : normal[i % Math.max(1, normal.length)];
      if (!p) return;
      const vs = spreadVariants(p, 3), v = vs[Math.floor(i / Math.max(1, allBig.length)) % vs.length];
      const src = createObject(p, v), m = rugMatOf(src), s = sizeOfModel(p);
      const len = Math.min(2.2, Math.min(s.w, s.d)) * (0.9 + R() * 0.15);
      const roll = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, len, 18, 1, false), m || new THREE.MeshStandardMaterial({ color: 0x9a6b4f }));
      roll.add(body);
      const endM = new THREE.MeshStandardMaterial({ color: 0xe4d8c4, roughness: 1 });
      const top = new THREE.Mesh(new THREE.CircleGeometry(RR * 0.98, 18), endM); top.rotation.x = -Math.PI / 2; top.position.y = len / 2 + 0.001; roll.add(top);
      roll.rotation.z = (R() - 0.5) * 0.08; roll.rotation.x = -0.06 - R() * 0.05;
      roll.position.set(x, 0.05 + len / 2, (binZ0 + binZ1) / 2 + 0.05);
      const reg = i < allBig.length;
      kit.show(p, v, roll, { zone: 'teppich', pickable: true });
      if (reg) {
        kit.tag(p, x, 0.3, binZ0 - 0.003, Math.PI, 0, 0.5);
        kit.where(p, v, new V3(x, 0, E.MA0 + 1.2), new V3(x, 1.0, (binZ0 + binZ1) / 2), 'Teppiche · große Teppiche', 'als Rolle am Hauptgang');
      }
    });
    stats.rugs = rugs.length; stats.bigRugs = allBig.length;
    // aufgeschlagener Stapel (alle großen flach übereinander) im hinteren Quergang
    if (allBig.length) {
      const sx0 = gx(6).x0 - 0.4, sx1 = gx(7).x1 + 0.4, sz0 = E.BACK[1][1] + 0.3, sz1 = Z1 - 0.15;
      const cxp = (sx0 + sx1) / 2, czp = (sz0 + sz1) / 2;
      vbox(sx0, 0, sz0, sx1, 0.12, sz1, WOOD_D);
      collide(sx0, sx1, sz0, sz1, 0.3);
      const pile = [...allBig].sort((a, b) => sizeOfModel(b).w * sizeOfModel(b).d - sizeOfModel(a).w * sizeOfModel(a).d);
      pile.forEach((p, i) => {
        const s = sizeOfModel(p), v = p.variants[0], o = createObject(p, v);
        const k = Math.min(1, (sx1 - sx0 - 0.1) / Math.max(s.w, s.d), (sz1 - sz0 - 0.1) / Math.min(s.w, s.d));
        o.scale.set(k, 1, k);
        if (s.d > s.w) o.rotation.y = Math.PI / 2;
        o.position.set(cxp + (R() - 0.5) * 0.1, 0.125 + i * 0.016, czp + (R() - 0.5) * 0.06); o.rotation.y += (R() - 0.5) * 0.08;
        kit.show(p, v, o, { zone: 'teppich', pickable: i === pile.length - 1, minSize: 0.02 });
      });
    }
    aisleSign(7, false, 'Teppiche', 'Zum Durchblättern · Läufer');
    aisleSign(8, false, 'Teppiche & Bilder', 'Teppiche · Leinwände · Poster');
  }

  // ================================================================ hinten rechts: Bilderwände (bis unter die Decke) und Spiegel
  {
    const GT = 0.18, GWH = 3.75;
    const runs = [], mirrorRuns = [];
    for (const k of [8, 9, 10]) for (const [si, [za, zb]] of E.BACK.entries()) {
      const c = gx(k).c;
      vbox(c - GT / 2, 0, za, c + GT / 2, GWH, zb, BACKS.bilder);
      vbox(c - GT / 2 - 0.03, 0, za, c + GT / 2 + 0.03, 0.12, zb, CREAM);
      vbox(c - GT / 2 - 0.05, GWH - 0.08, za - 0.02, c + GT / 2 + 0.05, GWH, zb + 0.02, CREAM);
      for (const zz of [za, zb]) vbox(c - GT / 2 - 0.05, 0, zz - 0.05, c + GT / 2 + 0.05, GWH + 0.02, zz + 0.05, CREAM);
      collide(c - GT / 2 - 0.05, c + GT / 2 + 0.05, za - 0.05, zb + 0.05, GWH);
      const west = new Run(new V3(c - GT / 2 - 0.005, 0, za + 0.15), new V3(c - GT / 2 - 0.005, 0, zb - 0.15), new V3(-1, 0, 0), { y0: 0.3, y1: GWH - 0.15, label: `Bilderwand ${k - 7}, ${si ? 'hinten' : 'vorn'}, Seite zum Gang ${k + 1}` });
      const east = new Run(new V3(c + GT / 2 + 0.005, 0, zb - 0.15), new V3(c + GT / 2 + 0.005, 0, za + 0.15), new V3(1, 0, 0), { y0: 0.3, y1: GWH - 0.15, label: `Bilderwand ${k - 7}, ${si ? 'hinten' : 'vorn'}, Seite zum Gang ${k + 2}` });
      runs.push(west);
      if (k === 10) mirrorRuns.push(east); else runs.push(east);
    }
    // Spiegel (echte Spiegel, nicht gebacken); was nicht an die Spiegelwand passt, hängt zwischen den Bildern
    const extraMirrors = [];
    {
      const list = [...mirrors].sort((a, b) => (b.place === 'floor') - (a.place === 'floor'));
      let ri = 0, t = 0.1;
      const extra = [];
      for (const p of list) {
        const s = sizeOfModel(p), w = s.w + 0.3;
        while (ri < mirrorRuns.length && t + w > mirrorRuns[ri].len) { ri++; t = 0.1; }
        const r = mirrorRuns[ri];
        if (!r) { extra.push(p); continue; }
        const uc = t + w / 2, v = p.variants[0], o = createObject(p, v);
        if (p.place === 'floor') { const pos = r.at(uc, 0, s.d / 2 + 0.06); o.position.set(pos.x, 0.06, pos.z); }
        else { const pos = r.at(uc, 0, 0.004); o.position.set(pos.x, THREE.MathUtils.clamp(1.65, 1.0 + s.h / 2, GWH - 0.2 - s.h / 2), pos.z); }
        o.rotation.y = r.ry;
        kit.show(p, v, o, { bake: false });
        o.traverse((m) => { if (m.isMesh && m.name === 'mirrorSurface') mirrorSurfaces.push(m); });
        if (p.place === 'floor') { const pos = o.position; collide(pos.x - s.d / 2, pos.x + s.d / 2, pos.z - s.w / 2, pos.z + s.w / 2, s.h); }
        const tp = r.at(uc + w / 2 - 0.14, 0, 0.035);
        kit.tag(p, tp.x, 0.86, tp.z, r.ry, 0, 0.6);
        kit.where(p, v, r.at(uc, 0, 1.5), new V3(o.position.x, p.place === 'floor' ? Math.min(1.5, s.h * 0.6) : o.position.y, o.position.z), 'Spiegel', `Spiegelwand hinten rechts, ${ri ? 'hinterer' : 'vorderer'} Teil`);
        t += w;
      }
      extraMirrors.push(...extra.filter((p) => p.place === 'wall'));
      if (extra.length) stats.mirrorsAtPictures = extra.length;
      stats.mirrors = mirrorSurfaces.length;
    }
    // Bilder: große vor kleinen; Wandleuchten und Wanddeko gehören auch an die Bilderwände
    const list = [...hangables, ...extraMirrors].sort((a, b) => sizeOfModel(b).h * sizeOfModel(b).w - sizeOfModel(a).h * sizeOfModel(a).w);
    const left = kit.pictureWall(runs, list, { zone: 'bilder', place: 'Bilder & Wanddeko' });
    stats.wallMissing = left.length;
    stats.pictures = runs.reduce((a, r) => a + (r.cols || []).reduce((b, c) => b + c.items.length, 0), 0);
    aisleSign(9, false, 'Bilder & Kunst', 'Poster · Leinwände · Bildersets');
    aisleSign(10, false, 'Bilder & Wanddeko', 'Wandleuchten · Wanddeko');
    aisleSign(11, false, 'Spiegel', 'Wandspiegel · Standspiegel');
  }

  // ================================================================ rechte Wand hinter der Treppe: Innentüren
  {
    if (doors.length) {
      const WX = X1 - 0.08, WD = 0.12, WH = 2.95, OW = 0.9, OT = 2.1;
      const za = L.stair.z1 + 0.6, zb = Z1 - 0.3;
      const PITCH = Math.min(2.0, Math.max(1.25, (zb - za) / doors.length));
      const BACK = 0xe8e6e1, WALLS = [0xb5c2a9, 0xece3d0, 0xd8cfc2, 0xd9b6b0, 0xece3d0, 0xe6ddd0, 0xece3d0, 0x6e2e36, 0xdcdad6, 0xc9d2c0];
      const fx = WX - WD / 2;                          // Vorderseite zeigt nach −x
      doors.forEach((p, i) => {
        const z0 = za + i * PITCH, z1 = z0 + PITCH, zc = (z0 + z1) / 2, col = WALLS[i % WALLS.length];
        const dark = new THREE.Color(col).getHSL({}).l < 0.4, trim = dark ? new THREE.Color(col).multiplyScalar(0.8).getHex() : 0xf6f3ec;
        for (const [q0, q1, y0] of [[z0, zc - OW / 2, 0.05], [zc + OW / 2, z1, 0.05], [zc - OW / 2, zc + OW / 2, OT]]) {
          if (q1 - q0 < 0.01) continue;
          vbox(WX - WD / 2, y0, q0, WX, WH, q1, col); vbox(WX, y0, q0, WX + WD / 2, WH, q1, BACK);
        }
        vbox(fx - 0.06, WH - 0.1, z0, fx, WH - 0.04, z1, trim);
        vbox(fx - 0.03, 0.05, z0, fx, 0.17, z1, trim);
        const v = p.variants[0];
        const o = createObject(p, v, { width: OW, top: OT, depth: WD });
        o.position.set(WX, 0.05, zc); o.rotation.y = -Math.PI / 2;
        if (i === 1) { const leaf = o.getObjectByName('doorLeaf'); if (leaf) leaf.rotation.y = 0.55; }
        o.userData.product = p; o.userData.variant = v;
        pick.add(o);
        kit.tag(p, fx - 0.012, 1.3, zc - 0.55, -Math.PI / 2, 0, 0.8);
        for (const vv of p.variants) kit.where(p, vv, new V3(WX - 1.8, 0, zc), new V3(WX, 1.3, zc), 'Innentüren', `Musterwand hinter der Treppe, ${i + 1}. Tür`);
      });
      collide(WX - WD / 2 - 0.06, WX + WD / 2, za, za + doors.length * PITCH, WH);
      // Dielenboden vor der Musterwand
      const fl = new THREE.CanvasTexture(planks(256, { tone: [150, 104, 70], rows: 6, segs: 2, seed: 81 }));
      fl.colorSpace = THREE.SRGBColorSpace; fl.wrapS = fl.wrapT = THREE.RepeatWrapping;
      const len = doors.length * PITCH, fg = new THREE.PlaneGeometry(2.2, len), uv = fg.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 2.2 / 1.2, uv.getY(k) * len / 1.2);
      const flm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: fl, roughness: 0.55 }));
      flm.rotation.x = -Math.PI / 2; flm.position.set(fx - 1.1, 0.058, za + len / 2); flm.receiveShadow = true;
      group.add(flm);
      kit.redSign(fx - 1.2, 3.3, za + len / 2, Math.PI / 2, 'Innentüren', `${doors.length} Modelle · Farben im Produktfenster`, 3.0);
    }
  }

  // ================================================================ Gardinen an den Schaufenstern (links vom Eingang)
  {
    const rodP = curtains.find((q) => q.place === 'rod');
    const wins = (L.windows || []).filter((w) => (w.x0 + w.x1) / 2 < L.entrance.x0).sort((a, b) => b.x0 - a.x0);
    curtains.forEach((p, i) => {
      const win = wins[i];
      if (!win) { stats.curtainMissing = (stats.curtainMissing || 0) + 1; return; }
      const x = (win.x0 + win.x1) / 2, z = Z0 + 0.02, W = win.x1 - win.x0 + 0.3, top = Math.min(SLAB_Y - 0.15, win.y1 + 0.2);
      const v = p.variants[0];
      const list = p.place === 'rod' ? [createObject(p, v, { width: W, top })]
        : [createObject(p, v, { width: W, top }), ...(rodP ? [createObject(rodP, rodP.variants[0], { width: W, top })] : [])];
      list.forEach((o, j) => { o.position.set(x, 0.05, z); o.rotation.y = 0; if (j === 0) kit.show(p, v, o, { zone: 'textil' }); else kit.zone('textil').add(o); });
      kit.tag(p, x + W / 2 - 0.25, 0.95, z + 0.2, 0, 0, 0.8);
      kit.where(p, v, new V3(x, 0, z + 1.4), new V3(x, 1.9, z), 'Gardinen · an den Schaufenstern', `${i + 1}. Fenster links vom Eingang`);
    });
  }

  // ================================================================ Eingangsbereich: Aktionstische „Rot & Rosa“
  {
    // die schönsten rot-rosa Textilien und Deko (Wiederholungen ihres festen Platzes – hier als Blickfang)
    const rose = (p) => p.variants.some((v) => /rot|rosa|rose|pink|koralle|kirsch|beere|himbeer|bordeaux/i.test(v.id + ' ' + v.name));
    const pool = [...textiles, ...deko].filter(rose).slice(0, 24);
    for (const [cx, side] of [[EG.ENTRY[0] + 1.6, -1], [EG.ENTRY[1] - 1.6, 1]]) {
      const tz0 = 50.2 + DZ, tz1 = 53.8 + DZ, TW = 1.3;
      vbox(cx - TW / 2, 0.74, tz0, cx + TW / 2, 0.78, tz1, WOOD_L);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) vbox(cx + sx * (TW / 2 - 0.08) - 0.03, 0, (sz < 0 ? tz0 + 0.1 : tz1 - 0.1) - 0.03, cx + sx * (TW / 2 - 0.08) + 0.03, 0.74, (sz < 0 ? tz0 + 0.1 : tz1 - 0.1) + 0.03, WOOD_D);
      vbox(cx - 0.25, 1.15, tz0 + 0.3, cx + 0.25, 1.18, tz1 - 0.3, WOOD_L);
      for (const zz of [tz0 + 0.5, tz1 - 0.5]) vbox(cx - 0.02, 0.78, zz - 0.02, cx + 0.02, 1.15, zz + 0.02, WOOD_D);
      collide(cx - TW / 2, cx + TW / 2, tz0, tz1, 1.0);
      const lanes = [
        new Run(new V3(cx - side * 0.1, 0, tz0 + 0.1), new V3(cx - side * 0.1, 0, tz1 - 0.1), new V3(-side, 0, 0)),
        new Run(new V3(cx + side * 0.6, 0, tz1 - 0.1), new V3(cx + side * 0.6, 0, tz0 + 0.1), new V3(side, 0, 0)),
      ];
      // Dekoration (nicht registriert: der feste Platz der Artikel ist in ihrer Abteilung)
      let i = 0;
      for (const ln of lanes) {
        let u = 0.15;
        for (; i < pool.length && u < ln.len - 0.3; i++) {
          const p = pool[(i * 5 + (side > 0 ? 3 : 0)) % pool.length], s = sizeOfModel(p);
          if (s.h > 0.6) continue;
          const vs = spreadVariants(p, 4), v = vs.find((x) => /rot|rosa|rose|pink|koralle|kirsch|beere|himbeer|bordeaux/i.test(x.id + ' ' + x.name)) || vs[0];
          const o = createObject(p, v), k = Math.min(1, 0.45 / Math.max(s.w, 0.01));
          o.scale.setScalar(k); o.rotation.y = ln.ry + (R() - 0.5) * 0.4;
          const pos = ln.at(u + s.w * k / 2, 0, 0.3);
          kit.setOn(o, pos.x, 0.78, pos.z);
          kit.show(p, v, o, { zone: 'textil' });
          u += s.w * k + 0.12;
        }
      }
    }
    kit.redSign(142.5, 3.4, 52.0 + DZ, 0, 'Neu: Rot & Rosa', 'Kissen · Decken · Deko', 3.0);
  }

  // ---------------------------------------------------------------- rote Schilder über den Seitengängen
  for (const s of signs) kit.redSign(s.x, 3.25, s.z, 0, s.title, s.sub, 2.0);
  // Deko-Grün an Ecken
  for (const [x, z, k] of [[EG.ENTRY[0] + 0.5, E.MA0 - 0.6, 1.3], [EG.ENTRY[1] - 0.5, E.MA0 - 0.6, 1.3], [X0 + 0.6, E.MA0 - 0.6, 1.1], [EG.STAIRPLAZA - 0.4, E.FRONT[0] - 0.4, 1.2]]) kit.plant(x, z, k);

  const ks = kit.finalize();
  Object.assign(stats, { shown: ks.shown, regs: ks.regs, missing: ks.missing, bakedDraws: ks.bakedDraws, zones: ks.zones });
  return {
    stats, mirrorSurfaces,
    flush: kit.flush, cull: kit.cull,
  };
}
