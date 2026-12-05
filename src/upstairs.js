// Obergeschoss des Möbelhauses „Heimelig“ – Möbel:
//   vorn:      offene Kojen (Wohn- und Schlafzimmer) nur für Sofas und Betten, schön eingerichtet in einem Farbthema
//   Mitte:     Hauptgang quer durchs Geschoss (rechts kommt die Treppe an)
//   Seitengänge davor und dahinter: Schauwände, an denen die kleineren Möbel mit dem Rücken stehen – jedes Möbel
//              an seinem festen Platz, dazu weitere Exemplare in anderen Farben. Rote Schilder am Hauptgang.
//   hinten:    Sofa-Galerie an der Rückwand; Wandmöbel hängen über den Möbeln an den Wänden.
// Alles wird generisch nach Rolle (roleOf) einsortiert – neue Möbel finden automatisch ihren Platz.
import * as THREE from 'three';
import { PRODUCTS, swatch } from './products.js';
import { createObject } from './objects.js';
import { createKit, Run, sizeOfModel, isPlanty, spreadVariants } from './market.js';
import { roleOf, THEMES, themedVariant } from './showroom.js';

const V3 = THREE.Vector3;
const objs = (f) => PRODUCTS.filter((p) => p.kind === 'object' && p.variants?.length && f(p));

// Abteilungen (Reihenfolge = Reihenfolge an den Schauwänden)
const DEPTS = [
  { key: 'aufbewahrung', title: 'Kommoden & Schränke', roles: ['storage'] },
  { key: 'medien', title: 'TV & Medien', roles: ['tv'] },
  { key: 'tische', title: 'Tische', roles: ['coffee', 'side', 'dtable'] },
  { key: 'stuehle', title: 'Stühle & Hocker', roles: ['chair'] },
  { key: 'arbeiten', title: 'Arbeiten', roles: ['desk'] },
  { key: 'schlafen', title: 'Schlafzimmer', roles: ['night', 'vanity'] },
  { key: 'sessel', title: 'Sessel & Poufs', roles: ['armchair', 'pouf'] },
  { key: 'bad', title: 'Bad', roles: ['tub', 'wc', 'basin', 'bathstore'] },
  { key: 'kueche', title: 'Küche', roles: ['kitchen'] },
];

export function buildUpstairs(ctx) {
  const { group, pick, colliders, register, queue, brand, area, stair, base, height } = ctx;
  const Y = base, H = height;
  const kit = createKit({ group, pick, colliders, register, queue, brand, base: Y, ceil: H, seed: 23, farOf: () => 28 });
  const { vbox, collide, R } = kit;
  const stats = {};
  const { x0: X0, x1: X1, z0: Z0, z1: Z1 } = area;
  const PART = 0xe9e2d6, PART_D = 0xcfc4b3, CREAM = 0xefe6d6;
  // Grundriss
  // Grundriss (z-Werte für eine Vorderwand bei z = 45, auf die echte Lage verschoben)
  const DZ = Z0 - 45.3;
  const KZ = [Z0 + 0.3, 50.6 + DZ];             // Kojen (vorn)
  const CROSS = [50.6 + DZ, 52.8 + DZ];         // Quergang vor den Kojen
  const MID = [53.0 + DZ, 62.4 + DZ];           // Schauwände vor dem Hauptgang
  const MA = [62.6 + DZ, 66.0 + DZ];            // Hauptgang
  const BACK = [66.4 + DZ, 73.2 + DZ];          // Schauwände hinter dem Hauptgang
  const GAL = Z1 - 1.25;                        // Sofa-Galerie an der Rückwand (Vorderkante der Stellfläche)
  const ZD = 1.25, AIS = 2.2, WT = 0.12;        // Stelltiefe, Gangbreite, Wanddicke
  const wallX = (k) => X0 + ZD + AIS + ZD + WT / 2 + k * (2 * ZD + WT + AIS);
  const nWalls = (() => { let k = 0; while (wallX(k) + WT / 2 + ZD + 1.6 < stair.x0 - 0.2) k++; return k; })();
  const aisleCx = (i) => (i === 0 ? X0 + ZD + AIS / 2 : wallX(i - 1) + WT / 2 + ZD + AIS / 2);

  // ---------------------------------------------------------------- Hauptgang: Bodenstreifen
  {
    const mat = new THREE.MeshStandardMaterial({ color: 0xece5d9, roughness: 0.55 });
    const x0 = X0 + 0.5, x1 = X1 - 0.3;
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, MA[1] - MA[0]), mat);
    strip.rotation.x = -Math.PI / 2; strip.position.set((x0 + x1) / 2, Y + 0.004, (MA[0] + MA[1]) / 2); strip.receiveShadow = true;
    group.add(strip);
    for (const z of MA) vbox(x0, 0.0, z - 0.04, x1, 0.006, z + 0.04, brand);
  }

  // ---------------------------------------------------------------- Möbel nach Rollen
  const furniture = objs((p) => p.place === 'floor' && p.cat === 'Möbel');
  const byRole = new Map();
  for (const p of furniture) { const r = roleOf(p); if (!byRole.has(r)) byRole.set(r, []); byRole.get(r).push(p); }
  for (const l of byRole.values()) l.sort((a, b) => a.sub.localeCompare(b.sub) || a.name.localeCompare(b.name));
  const take = (role) => byRole.get(role) || [];
  const beds = take('bed'), sofas = take('sofa');
  const wallFurniture = objs((p) => p.place === 'wall' && p.cat === 'Möbel');
  // Deko für die Kojen (erste Farbe → teilt Materialien mit dem Erdgeschoss)
  const few = (list, n) => (list.length <= n ? list : list.filter((_, i) => i % Math.ceil(list.length / n) === 0));
  const cyc = (list) => { let i = 0; return () => (list.length ? list[i++ % list.length] : null); };
  const nextRug = cyc(few(objs((p) => p.place === 'rug' && Math.max(sizeOfModel(p).w, sizeOfModel(p).d) < 3.2 && Math.max(sizeOfModel(p).w, sizeOfModel(p).d) > 1.6), 12));
  const nextLamp = cyc(few(objs((p) => p.place === 'top' && p.cat === 'Leuchten' && !isPlanty(p)), 8));
  const nextFloorLamp = cyc(objs((p) => p.place === 'floor' && p.cat === 'Leuchten'));
  const nextDeko = cyc(few(objs((p) => p.place === 'top' && p.cat !== 'Leuchten' && sizeOfModel(p).h < 0.5 && sizeOfModel(p).w < 0.5), 20));
  const nextPic = cyc(few(objs((p) => p.place === 'wall' && p.cat === 'Deko' && sizeOfModel(p).w < 1.6 && sizeOfModel(p).h < 1.2), 16));
  const nextCushion = cyc(few(objs((p) => p.place === 'top' && p.sub === 'Kissen'), 10));

  // ================================================================ Kojen (vorn): Wohn- und Schlafzimmer
  const done = new Set();                         // Möbel mit offiziellem Platz
  {
    const nK = 7, KW = (X1 - X0 - 0.2) / nK, KH = 2.75;
    const nBed = Math.min(3, Math.max(beds.length ? 1 : 0, Math.round(nK * beds.length / Math.max(1, beds.length + sofas.length))));
    const types = [];
    for (let i = 0; i < nK; i++) types.push(i % 2 === 1 && types.filter((t) => t === 'schlafen').length < nBed ? 'schlafen' : 'wohnen');
    while (types.filter((t) => t === 'schlafen').length < nBed) types[types.lastIndexOf('wohnen')] = 'schlafen';
    const wallsP = PRODUCTS.filter((p) => p.kind === 'wall' && p.sub !== 'Wandfarbe');
    const floorsP = PRODUCTS.filter((p) => p.kind === 'floor');
    const matOf = new Map();
    const surfMat = (p) => {
      if (!matOf.has(p.id)) {
        const m = new THREE.MeshStandardMaterial({ color: 0xd9cfbf, roughness: p.roughness ?? 0.8 });
        matOf.set(p.id, m);
        queue.push(() => { const t = new THREE.CanvasTexture(swatch(p)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / (p.texMeters || 1), 1 / (p.texMeters || 1)); t.anisotropy = 8; m.map = t; m.color.set(0xffffff); m.needsUpdate = true; });
      }
      return matOf.get(p.id);
    };
    const plane = (w, h, mat, x, y, z, ry, rx = 0) => {
      const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
      const m = new THREE.Mesh(g, mat); m.position.set(x, Y + y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.receiveShadow = true; group.add(m);
      return m;
    };
    let iBed = 0, iSofa = 0;
    for (let i = 0; i < nK; i++) {
      const x0 = X0 + 0.1 + i * KW, x1 = x0 + KW, cx = (x0 + x1) / 2, z0 = KZ[0], z1 = KZ[1], type = types[i];
      const theme = THEMES[(i * 3 + 1) % THEMES.length];
      // Trennwände (zum Gang hin offen) + Rückwand mit Tapete, Boden aus dem Sortiment
      if (i > 0) { vbox(x0 - WT / 2, 0, z0, x0 + WT / 2, KH, z1, PART); collide(x0 - WT / 2, x0 + WT / 2, z0, z1, KH); vbox(x0 - WT / 2 - 0.02, KH, z0, x0 + WT / 2 + 0.02, KH + 0.05, z1 + 0.02, PART_D); }
      const wp = wallsP[(i * 7 + 3) % wallsP.length], fp = floorsP.filter((p) => (type === 'schlafen' ? /teppichboden|diele|landhaus/i : /parkett|fischgr|diele/i).test(p.sub))[i % 3] || floorsP[i % floorsP.length];
      plane(KW - WT, KH, surfMat(wp), cx, KH / 2, z0 + 0.01, 0);
      for (const [xx, ry] of [[x0 + WT / 2 + 0.005, Math.PI / 2], [x1 - WT / 2 - 0.005, -Math.PI / 2]]) if ((ry > 0 && i > 0) || (ry < 0 && i < nK - 1)) plane(z1 - z0, KH, surfMat(wp), xx, KH / 2, (z0 + z1) / 2, ry);
      plane(KW - WT, z1 - z0, surfMat(fp), cx, 0.006, (z0 + z1) / 2, 0, -Math.PI / 2);
      vbox(x0 + WT / 2, KH - 0.06, z0, x1 - WT / 2, KH, z0 + 0.06, CREAM);      // Stuckleiste
      // Möbelgruppe
      const put = (p, x, z, ry, { y = 0, reg = false, variant = null } = {}) => {
        if (!p) return null;
        const v = variant || themedVariant(p, theme) || p.variants[0], o = createObject(p, v), s = sizeOfModel(p);
        o.rotation.y = ry;
        kit.setOn(o, x, Y + y, z);
        kit.show(p, v, o, { zone: 'kojen' });
        const c = colliders, sx = Math.abs(Math.sin(ry)) > 0.5 ? s.d : s.w, sz = Math.abs(Math.sin(ry)) > 0.5 ? s.w : s.d;
        if (y === 0 && s.h > 0.3) c.push({ minX: x - sx / 2, maxX: x + sx / 2, minY: Y, maxY: Y + Math.min(s.h, 1.5), minZ: z - sz / 2, maxZ: z + sz / 2 });
        if (reg && !done.has(p)) {
          done.add(p);
          kit.tagStand(p, new V3(x + sx / 2 + 0.15, 0, Math.min(z1 - 0.3, z + sz / 2 + 0.35)), 0);
          kit.where(p, v, new V3(x, 0, z1 + 0.8), new V3(x, Y + Math.min(1, s.h * 0.6), z), type === 'schlafen' ? 'Schlafzimmer · Koje' : 'Wohnzimmer · Koje', `${i + 1}. Koje von links`);
        }
        return { o, s, v };
      };
      const rugP = nextRug();
      if (rugP) { const s = sizeOfModel(rugP), k = Math.min(1, (KW - 1.2) / s.w, (z1 - z0 - 1.6) / s.d); const v = rugP.variants[0], o = createObject(rugP, v); o.scale.set(k, 1, k); o.position.set(cx, Y + 0.008, (z0 + z1) / 2 + 0.3); kit.show(rugP, v, o, { zone: 'kojen', pickable: false }); }
      if (type === 'schlafen') {
        const bed = beds[iBed++ % Math.max(1, beds.length)];
        const b = put(bed, cx, z0 + 0.1 + (bed ? sizeOfModel(bed).d / 2 : 1), 0, { reg: true });
        const bw = b ? b.s.w : 1.6;
        for (const sd of [-1, 1]) {
          const ns = put(take('night')[(i + (sd > 0 ? 1 : 0)) % Math.max(1, take('night').length)], cx + sd * (bw / 2 + 0.35), z0 + 0.35, 0);
          if (ns) put(nextLamp(), cx + sd * (bw / 2 + 0.35), z0 + 0.3, 0, { y: ns.s.h, variant: null });
        }
        put(take('storage').find((p) => sizeOfModel(p).w < 1.3 && sizeOfModel(p).h < 1.4) || null, x0 + 0.75, z0 + 1.6, Math.PI / 2);
        put(nextFloorLamp(), x1 - 0.5, z0 + 0.4, 0);
        // Kissen aufs Bett
        if (b) for (const dx of [-0.35, 0.35]) put(nextCushion(), cx + dx, z0 + 0.35, 0, { y: Math.min(0.7, b.s.h * 0.55) });
      } else {
        const sofa = sofas[iSofa++ % Math.max(1, sofas.length)];
        const sf = put(sofa, cx, z0 + 0.15 + (sofa ? sizeOfModel(sofa).d / 2 : 0.45), 0, { reg: true });
        const sd = sf ? sf.s.d : 0.9;
        const coffee = take('coffee')[i % Math.max(1, take('coffee').length)];
        const ct = put(coffee, cx, z0 + sd + 1.05, 0);
        if (ct) put(nextDeko(), cx + 0.1, z0 + sd + 1.05, 0, { y: ct.s.h });
        const arm = take('armchair')[(i * 2) % Math.max(1, take('armchair').length)];
        put(arm, cx + 1.85, z0 + sd + 1.1, -Math.PI / 2 - 0.3);
        const side = take('side')[i % Math.max(1, take('side').length)];
        const st = put(side, cx - (sf ? sf.s.w / 2 : 1) - 0.4, z0 + 0.45, 0);
        if (st) put(nextLamp(), cx - (sf ? sf.s.w / 2 : 1) - 0.4, z0 + 0.4, 0, { y: st.s.h });
        put(nextFloorLamp(), x1 - 0.45, z0 + 0.45, 0);
        if (sf) for (const dx of [-0.5, 0.5]) put(nextCushion(), cx + dx, z0 + 0.3, 0, { y: Math.min(0.55, sf.s.h * 0.55) });
      }
      // Bilder über dem Sofa/Bett, Pflanze
      for (const dx of [-0.75, 0.75]) { const p = nextPic(); if (!p) continue; const v = p.variants[0], o = createObject(p, v), s = sizeOfModel(p); o.position.set(cx + dx * (s.w < 0.8 ? 1 : 1.2), Y + Math.min(KH - 0.25 - s.h / 2, 1.75), z0 + 0.015); kit.show(p, v, o, { zone: 'kojen' }); }
      kit.plant(x0 + 0.5, z1 - 0.5, 1.0, 0, 0x6b4a3a);
      // Schild an der Koje
      kit.redSign(cx, 2.6, z1 - 0.1, 0, type === 'schlafen' ? 'Schlafzimmer' : 'Wohnzimmer', theme.name, 1.6, H);
    }
    stats.kojen = types.join(',');
  }

  // ================================================================ Schauwände mit Möbelreihen (Mitte und hinten)
  const runs = [];                                  // in Reihenfolge: Gang für Gang, erst Mitte dann hinten
  const zones = [['mitte', MID], ['hinten', BACK]];
  for (const [zn, [za, zb]] of zones) {
    // linke Außenwand
    runs.push({ run: new Run(new V3(X0 + 0.02, 0, zb - 0.1), new V3(X0 + 0.02, 0, za + 0.1), new V3(1, 0, 0)), aisle: 0, zone: zn });
    for (let k = 0; k < nWalls; k++) {
      const x = wallX(k);
      vbox(x - WT / 2, 0, za, x + WT / 2, 2.3, zb, PART);
      vbox(x - WT / 2 - 0.02, 2.3, za - 0.02, x + WT / 2 + 0.02, 2.36, zb + 0.02, PART_D);
      vbox(x - WT / 2 - 0.01, 0, za, x + WT / 2 + 0.01, 0.1, zb, PART_D);
      collide(x - WT / 2, x + WT / 2, za, zb, 2.4);
      runs.push({ run: new Run(new V3(x - WT / 2, 0, za + 0.1), new V3(x - WT / 2, 0, zb - 0.1), new V3(-1, 0, 0)), aisle: k, zone: zn });
      runs.push({ run: new Run(new V3(x + WT / 2, 0, zb - 0.1), new V3(x + WT / 2, 0, za + 0.1), new V3(1, 0, 0)), aisle: k + 1, zone: zn });
    }
  }
  // rechte Außenwand hinten: für sehr tiefe Möbel (Wannen, große Sessel), die an keine Schauwand passen
  const rightRun = new Run(new V3(X1 - 0.02, 0, BACK[0] + 0.1), new V3(X1 - 0.02, 0, BACK[1] + 1.0), new V3(-1, 0, 0));
  runs.sort((a, b) => (a.zone === b.zone ? a.aisle - b.aisle : a.zone === 'mitte' ? -1 : 1));
  // Ware: Abteilungen nacheinander, Platzbedarf bestimmt, wie viele Seiten jede bekommt
  const items = [];
  for (const d of DEPTS) for (const r of d.roles) for (const p of take(r)) if (!done.has(p)) items.push({ p, d });
  // übrige Sofas/Betten, die keine Koje bekommen haben, kommen an die Rückwand (Galerie); alles Unbekannte hier anhängen
  const known = new Set(DEPTS.flatMap((d) => d.roles).concat(['bed', 'sofa']));
  for (const [r, l] of byRole) if (!known.has(r)) for (const p of l) items.push({ p, d: DEPTS[0] });
  const placedIn = new Map();                       // Abteilung → Gänge
  const tooBig = [];
  let qi = 0;
  for (const rr of runs) {
    if (qi >= items.length) break;
    // nur Artikel einer Abteilung pro Seite (sortierter Eindruck)
    const dept = items[qi].d;
    const list = [];
    while (qi < items.length && items[qi].d === dept) list.push(items[qi++].p);
    const left = kit.floorRow(rr.run, list, {
      zone: rr.zone, place: `${dept.title}`, detail: () => `Seitengang ${rr.aisle + 1} ${rr.zone === 'mitte' ? 'vor' : 'hinter'} dem Hauptgang`,
      copies: 2, gap: 0.22, variants: 3, maxD: ZD,
    });
    list.filter((p) => !left.includes(p)).forEach((p) => done.add(p));
    // was nicht auf diese Seite passt, kommt zurück in die Warteschlange (vorne)
    const back = left.filter((p) => sizeOfModel(p).d <= ZD + 0.3).map((p) => ({ p, d: dept }));
    tooBig.push(...left.filter((p) => sizeOfModel(p).d > ZD + 0.3));
    items.splice(qi, 0, ...back);
    if (back.length === list.length) qi += back.length;   // nichts passte (zu groß) → überspringen
    const key = rr.zone + rr.aisle;
    if (!placedIn.has(key)) placedIn.set(key, { zone: rr.zone, aisle: rr.aisle, titles: new Set() });
    placedIn.get(key).titles.add(dept.title);
  }
  const notPlaced = [...items.slice(qi).map((e) => e.p), ...tooBig].filter((p) => !done.has(p));
  // ---- Sofa-Galerie an der Rückwand: übrige Sofas und Betten, dazu was zu groß für die Schauwände war
  {
    const gallery = [...sofas, ...beds].filter((p) => !done.has(p)).concat(notPlaced.filter((p) => !sofas.includes(p) && !beds.includes(p)));
    const run = new Run(new V3(X0 + 0.3, 0, Z1 - 0.02), new V3(stair.x1, 0, Z1 - 0.02), new V3(0, 0, -1));
    const left = kit.floorRow(run, gallery, { zone: 'hinten', place: 'Sofas & Betten · Galerie', detail: () => 'an der Rückwand', copies: 1, gap: 0.45, variants: 3, maxD: 2.4 });
    gallery.filter((p) => !left.includes(p)).forEach((p) => done.add(p));
    stats.galleryLeft = left.length;
    const deep = kit.floorRow(rightRun, left, { zone: 'hinten', place: 'Große Möbel', detail: () => 'rechts hinten an der Außenwand', copies: 1, gap: 0.3, variants: 2, maxD: 2.2 });
    left.filter((p) => !deep.includes(p)).forEach((p) => done.add(p));
    stats.deepLeft = deep.length;
    kit.redSign((X0 + stair.x1) / 2, 2.6, BACK[1] + 1.0, 0, 'Sofas & Betten', 'Galerie an der Rückwand', 2.6, H);
  }
  // ---- Wandmöbel: über den Möbelreihen an der linken Außenwand und an den Schauwänden (Mitte)
  {
    const hangRuns = runs.map((r) => new Run(r.run.a, r.run.b, r.run.n, { y0: 1.15, y1: 2.28, label: `über den Möbeln im Seitengang ${r.aisle + 1}` }));
    const left = kit.pictureWall(hangRuns, wallFurniture, { zone: 'mitte', place: 'Wandmöbel', fill: false });
    stats.wallLeft = left.length;
  }
  // ---- Schilder über den Seitengängen am Hauptgang
  for (const v of placedIn.values()) {
    const t = [...v.titles];
    kit.redSign(aisleCx(v.aisle), 2.65, v.zone === 'mitte' ? MA[0] - 0.15 : MA[1] + 0.15, 0, t[0], t.slice(1, 3).join(' · ') || 'Möbel', 1.9, H);
  }
  // Pflanzen am Hauptgang
  for (let x = X0 + 2; x < stair.x0 - 2; x += 9) kit.plant(x, MA[0] - 0.4, 1.1);

  stats.missing = furniture.filter((p) => !done.has(p)).map((p) => p.id);
  const ks = kit.finalize();
  Object.assign(stats, { shown: ks.shown, regs: ks.regs, draws: ks.bakedDraws, zones: ks.zones, walls: nWalls });
  return { stats, flush: kit.flush, cull: kit.cull };
}
