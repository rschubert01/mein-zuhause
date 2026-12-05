// Anvisieren & Anklicken im Haus: Böden/Wände gestalten, Objekte aufstellen, verschieben, wegräumen.
import * as THREE from 'three';
import { material, byId } from './products.js';
import { unitText, displayName } from './inventory.js';
import { placedRoot } from './placement.js';

const MARK = new THREE.Color(0x0c2a4c);
const CENTER = new THREE.Vector2(0, 0);
const STEP = Math.PI / 12;   // 15° pro Drehschritt

function surfaceMaterial(p) {
  const m = material(p).clone();
  m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2;
  return m;
}
export function applyProduct(mesh, p) {
  const s = mesh.userData.surface;
  // Rohzustand merken, damit sich die Fläche zurücksetzen lässt (Mehrspieler: Haus neu übernehmen)
  if (!s.base) s.base = { material: mesh.material, label: s.material };
  else mesh.material.dispose();
  mesh.material = surfaceMaterial(p);
  s.productId = p.id;
  s.material = p.name;
}
export function resetSurfaces(world) {
  for (const m of world.surfaces) {
    const s = m.userData.surface;
    if (!s.base) continue;
    if (m.material !== s.base.material) m.material.dispose();
    m.material = s.base.material;
    s.material = s.base.label;
    delete s.productId;
    delete s.base;
  }
}
export function restoreSurfaces(world, surfaces) {
  for (const m of world.surfaces) {
    const id = surfaces[m.userData.surface.id];
    if (id && byId[id]) applyProduct(m, byId[id]);
  }
}

// Decken nehmen Wandgestaltung (Farbe, Tapete)
const fits = (s, p) => s.kind === p.kind || (s.kind === "ceiling" && p.kind === "wall");
const verb = (p) => (p.kind === 'floor' ? 'Verlegt' : p.sub === 'Wandfarbe' ? 'Gestrichen' : 'Tapeziert');
const modeVerb = (p) => (p.kind === 'floor' ? 'Verlegen' : p.kind === 'wall' ? (p.sub === 'Wandfarbe' ? 'Streichen' : 'Tapezieren') : 'Aufstellen');

export class Interaction {
  // inventory: eigenes Inventar (nur lesen), actions: alle Änderungen (actions.js)
  constructor(camera, world, ui, inventory, placement, actions, hooks) {
    this.camera = camera;
    this.world = world;
    this.ui = ui;
    this.inv = inventory;
    this.placement = placement;
    this.actions = actions;
    this.hooks = hooks;           // { openInventory(opts), toast(text) }
    this.locks = null;            // Mehrspieler: { holder(uid) → Name | null, grab(uid) → Promise<bool>, release(uid) }
    this.pending = false;
    // Vorschau aufräumen, bevor eine Fläche (auch von anderen) neu gestaltet wird
    actions.beforeSurface = (mesh) => { if (this.preview?.mesh === mesh) this.clearPreview(); };
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 9;
    this.hovered = null;          // Fläche oder aufgestelltes Objekt unter dem Fadenkreuz
    this.mode = null;             // { type: 'surface' | 'place' | 'move', ... }
    this.preview = null;
    this.pose = null;
    this.ry = 0;
    this.active = false;
    this.time = 0;

    addEventListener('mousedown', (e) => {
      if (!this.active) return;
      if (e.button === 0) this.click();
      if (e.button === 2) this.exitMode();
    });
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('wheel', (e) => { if (this.active && this.isPlacing()) this.ry += Math.sign(e.deltaY) * STEP; }, { passive: true });
    addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.code === 'KeyX') this.exitMode();
      if (this.isPlacing() && e.code === 'KeyQ') this.ry += STEP;
      if (this.isPlacing() && e.code === 'KeyE') this.ry -= STEP;
      if (this.mode?.type === 'move' && (e.code === 'Delete' || e.code === 'Backspace')) this.putAway();
    });
  }

  isPlacing() { return this.mode && (this.mode.type === 'place' || this.mode.type === 'move'); }

  eligible(mesh) {
    const s = mesh?.userData.surface;
    return !!(s && this.mode?.type === 'surface' && fits(s, this.mode.p) && s.productId !== this.mode.p.id);
  }

  // ------------------------------------------------------------ Klicks
  // Aktionen können (als Gast) einen Moment dauern: solange keine weiteren Klicks annehmen
  async click() {
    if (this.pending) return;
    this.pending = true;
    try { await this.handleClick(); } finally { this.pending = false; }
  }

  async handleClick() {
    const m = this.mode;
    if (m?.type === 'place') {
      if (!this.pose?.ok) { this.hooks.toast(this.pose?.reason || 'Hier geht das nicht.'); return; }
      const r = await this.actions.dispatch({ type: 'place', rec: this.placement.newRecord(m.key, this.placement.poseFields(this.pose)) });
      if (this.mode !== m) return;
      if (!r.ok) { this.hooks.toast(r.reason); this.exitMode(); return; }
      const left = this.inv.count(m.key);
      this.hooks.toast(left > 0 ? `Aufgestellt! Noch ${left} Stück im Inventar.` : 'Aufgestellt!');
      if (left <= 0) this.exitMode(); else this.updatePanel();
      return;
    }
    if (m?.type === 'move') {
      if (!this.pose?.ok) { this.hooks.toast(this.pose?.reason || 'Hier geht das nicht.'); return; }
      const uid = m.obj.userData.placed.uid;
      // gleich loslassen (Geist weg); das Objekt erscheint, sobald die Aktion durch ist
      this.mode = null;
      this.placement.clearGhost();
      this.updatePanel();
      const r = await this.actions.dispatch({ type: 'move', uid, fields: this.placement.poseFields(this.pose) });
      this.locks?.release(uid);
      if (!r.ok) { this.hooks.toast(r.reason); this.restore(m.obj); }
      return;
    }
    const h = this.hovered;
    if (m?.type === 'surface') {
      if (!h || !h.userData.surface) return;
      const s = h.userData.surface;
      if (!fits(s, m.p)) this.hooks.toast(m.p.kind === 'floor' ? (s.kind === 'ceiling' ? 'Das ist die Decke – hier passt kein Boden.' : 'Das ist eine Wand – hier passt kein Boden.') : 'Das ist ein Boden – hier passt keine Wandgestaltung.');
      else if (s.productId === m.p.id) this.hooks.toast('Das liegt hier schon.');
      else await this.layHere(h, m.p);
      return;
    }
    if (!h) return;
    if (h.userData.surface) {
      const s = h.userData.surface;
      this.hooks.openInventory({ kind: s.kind === 'ceiling' ? 'wall' : s.kind, target: h, targetLabel: `${s.room.name} · ${s.label}` });
    } else if (h.userData.placed) {
      await this.startMove(h);
    }
  }

  // Inventar-Auswahl → passender Modus
  startWith(p, variant, key) {
    this.exitMode();
    if (p.kind === 'object') this.mode = { type: 'place', p, variant, key };
    else if (this.inv.count(p.id) > 0) this.mode = { type: 'surface', p };
    // Vorderseite zur Spielerin drehen (auf 15° gerundet)
    const f = this.camera.getWorldDirection(new THREE.Vector3());
    this.ry = Math.round(Math.atan2(-f.x, -f.z) / STEP) * STEP;
    this.updatePanel();
  }

  // Objekt aufnehmen; im Mehrspieler erst, wenn es niemand anderes hält
  async startMove(o) {
    this.exitMode();
    const uid = o.userData.placed.uid;
    const holder = this.locks?.holder(uid);
    if (holder) { this.hooks.toast(`${holder} hat das gerade in der Hand.`); return; }
    o.visible = false;
    this.placement.removeCollider(o);
    const m = { type: 'move', obj: o, p: o.userData.product, variant: o.userData.variant };
    this.mode = m;
    const q = o.getWorldQuaternion(new THREE.Quaternion());
    this.ry = new THREE.Euler().setFromQuaternion(q, 'YXZ').y;
    this.updatePanel();
    if (this.locks && !(await this.locks.grab(uid))) {
      if (this.mode === m) { this.mode = null; this.placement.clearGhost(); this.updatePanel(); }
      this.restore(o);
      this.hooks.toast(`${this.locks.holder(uid) || 'Jemand anderes'} hat das gerade in der Hand.`);
    }
  }

  // aufgenommenes Objekt wieder an seinen Platz (falls es noch im Haus ist)
  restore(o) {
    if (!this.placement.objects.has(o.userData.placed.uid)) return;
    o.visible = true;
    this.placement.addCollider(o);
  }

  async putAway() {
    const m = this.mode, o = m.obj, uid = o.userData.placed.uid;
    this.mode = null;
    this.placement.clearGhost();
    this.updatePanel();
    const r = await this.actions.dispatch({ type: 'remove', uid });
    this.locks?.release(uid);
    if (!r.ok) { this.hooks.toast(r.reason); this.restore(o); return; }
    const n = r.count;
    this.hooks.toast(n > 1 ? `Zurück ins Inventar gelegt (mit ${n - 1} Teil${n > 2 ? 'en' : ''}, das darauf stand).` : 'Zurück ins Inventar gelegt.');
  }

  async layHere(mesh, p) {
    const s = mesh.userData.surface;
    if (s.productId === p.id) { this.hooks.toast('Das liegt hier schon.'); return false; }
    if (this.inv.count(p.id) < 1) { this.hooks.toast(`Kein „${p.name}“ mehr übrig.`); this.exitMode(); return false; }
    this.clearPreview();
    const r = await this.actions.dispatch({ type: 'lay', surface: s.id, product: p.id });
    if (!r.ok) { this.hooks.toast(r.reason); return false; }
    const left = this.inv.count(p.id);
    if (left > 0) this.hooks.toast(`${verb(p)}! Reicht noch für ${unitText(p.kind, left)}.`);
    else { this.hooks.toast(`${verb(p)}! „${p.name}“ ist aufgebraucht – Nachschub gibt es im Baumarkt.`); this.exitMode(); }
    this.updatePanel();
    return true;
  }

  exitMode() {
    if (!this.mode) return;
    if (this.mode.type === 'move') {      // abbrechen: zurück an den alten Platz
      const o = this.mode.obj;
      this.locks?.release(o.userData.placed.uid);
      this.restore(o);
    }
    this.clearPreview();
    this.placement.clearGhost();
    this.mode = null;
    for (const m of this.world.surfaces) m.material.emissive.setRGB(0, 0, 0);
    this.updatePanel();
  }

  // eine andere Person hat etwas geändert: läuft gerade etwas mit einem Objekt, das es nicht mehr gibt?
  othersChanged() {
    const m = this.mode;
    if (m?.type === 'move' && !this.placement.objects.has(m.obj.userData.placed.uid)) {
      this.mode = null;
      this.placement.clearGhost();
      this.hooks.toast('Das hat gerade jemand anderes weggeräumt.');
    }
    this.updatePanel();
  }

  updatePanel() {
    const m = this.mode;
    this.ui.mode.hidden = !m;
    if (!m) return;
    if (m.type === 'surface') {
      this.ui.modeLabel.textContent = 'Verlegemodus';
      this.ui.modeTitle.textContent = `${modeVerb(m.p)}: ${m.p.name}`;
      this.ui.modeInfo.textContent = `Reicht noch für ${unitText(m.p.kind, this.inv.count(m.p.id))} · Linksklick auf eine markierte Fläche`;
      this.ui.modeNote.innerHTML = 'Rechtsklick oder <kbd>X</kbd>: fertig · <kbd>I</kbd>: anderer Artikel';
    } else if (m.type === 'place') {
      this.ui.modeLabel.textContent = 'Aufstellen';
      this.ui.modeTitle.textContent = displayName(m.p, m.variant);
      this.ui.modeInfo.textContent = `Noch ${this.inv.count(m.key)} Stück · Linksklick: hinstellen`;
      this.ui.modeNote.innerHTML = '<kbd>Q</kbd>/<kbd>E</kbd> oder Mausrad: drehen · Rechtsklick/<kbd>X</kbd>: fertig';
    } else {
      this.ui.modeLabel.textContent = 'Verschieben';
      this.ui.modeTitle.textContent = displayName(m.p, m.variant);
      this.ui.modeInfo.textContent = 'Linksklick: hier abstellen';
      this.ui.modeNote.innerHTML = '<kbd>Q</kbd>/<kbd>E</kbd>: drehen · <kbd>Entf</kbd>: ins Inventar · Rechtsklick: abbrechen';
    }
  }

  clearPreview() {
    if (!this.preview) return;
    const { mesh, saved, temp } = this.preview;
    if (mesh.material === temp) { mesh.material = saved; temp.dispose(); }
    this.preview = null;
  }

  // ------------------------------------------------------------ pro Frame
  update(dt, active) {
    this.active = active;
    this.time += dt;
    let hits = [], allHits = [];
    if (active) {
      this.raycaster.setFromCamera(CENTER, this.camera);
      allHits = this.raycaster.intersectObject(this.world.houseGroup, true).filter((h) => h.object.visible || placedRoot(h.object));
      hits = allHits.filter((h) => { const m = h.object.material; return !(m && !Array.isArray(m) && m.transparent); });
    }
    // was liegt unter dem Fadenkreuz?
    let hit = null;
    if (hits.length) {
      const o = hits[0].object;
      hit = o.userData.surface ? o : placedRoot(o);
    }

    if (this.isPlacing()) {
      const m = this.mode;
      this.pose = this.placement.computePose(allHits, m.p, this.ry, m.type === 'move' ? m.obj : null, this.raycaster.ray);
      if (this.pose.ry !== undefined && m.p.place !== 'floor' && m.p.place !== 'rug' && m.p.place !== 'top' && m.p.place !== 'ceiling') this.ry = this.pose.ry;
      this.placement.showGhost(this.pose, m.p, m.variant);
      this.ui.target.hidden = false;
      this.ui.targetName.textContent = '';   // im Haus keine Namen einblenden
      this.ui.targetHint.textContent = this.pose.ok
        ? (this.pose.door ? 'Linksklick: Tür einbauen' : this.pose.lamp ? 'Linksklick: Leuchte aufhängen' : this.pose.sill ? 'Linksklick: auf die Fensterbank stellen' : this.pose.rod ? 'Linksklick: an die Gardinenstange hängen' : this.pose.tucked ? 'Linksklick: an den Tisch schieben' : this.pose.parent ? `Linksklick: auf ${this.pose.parent.userData.product.name} stellen` : this.pose.snapped ? 'Linksklick: am Fenster aufhängen' : 'Linksklick: hier hinstellen')
        : this.pose.reason;
      this.hovered = null;
      return;
    }

    if (hit !== this.hovered) {
      this.clearPreview();
      this.hovered = hit;
      if (hit && this.eligible(hit)) {
        const temp = surfaceMaterial(this.mode.p);
        this.preview = { mesh: hit, saved: hit.material, temp };
        hit.material = temp;
      }
    }

    // Hervorhebung der Flächen
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
    for (const m of this.world.surfaces) {
      const e = m.material.emissive;
      if (this.mode?.type === 'surface') {
        if (m === this.hovered && this.preview) e.setRGB(0.06, 0.06, 0.05);
        else if (this.eligible(m)) e.copy(MARK).multiplyScalar(pulse);
        else e.setRGB(0, 0, 0);
      } else e.setRGB(0, 0, 0);   // ohne Verlegemodus wird nichts hervorgehoben
    }

    // Beschriftung
    if (hit?.userData.surface) {
      const s = hit.userData.surface;
      this.ui.target.hidden = false;
      this.ui.targetName.textContent = '';
      if (this.mode?.type === 'surface') {
        this.ui.targetHint.textContent = this.eligible(hit) ? `Linksklick: ${modeVerb(this.mode.p).toLowerCase()}`
          : !fits(s, this.mode.p) ? 'passt hier nicht' : 'liegt hier schon';
      } else this.ui.targetHint.textContent = 'Linksklick: ändern';
    } else if (hit?.userData.placed) {
      this.ui.target.hidden = false;
      this.ui.targetName.textContent = '';
      this.ui.targetHint.textContent = this.mode ? '' : 'Linksklick: verschieben / wegräumen';
    } else {
      this.ui.target.hidden = true;
    }
  }
}
