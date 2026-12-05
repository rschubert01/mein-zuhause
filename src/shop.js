// Einkaufen im Möbelhaus: Artikel anvisieren, Produktfenster (Farbe + Menge wählen) → ins Inventar.
import * as THREE from 'three';
import { coverageText, keyOf } from './products.js';
import { thumbOf, displayName, packText, unitText } from './inventory.js';
import { objectThumb } from './objects.js';
import { SLAB, UP } from './store.js';

const CENTER = new THREE.Vector2(0, 0);
const hexCss = (h) => '#' + (h ?? 0xcccccc).toString(16).padStart(6, '0');
// Farbknopf: Grundfarbe mit dezentem Glanz; Metall glänzt stärker, Samt weich
function swatchCss(v) {
  const c = hexCss(v.hex), n = (v.name || '').toLowerCase();
  if (v.metal || /gold|messing|kupfer|chrom|silber|bronze/.test(n)) return `linear-gradient(135deg, #ffffffaa 0%, ${c} 35%, ${c} 60%, #00000055 100%), ${c}`;
  if (v.velvet || /samt/.test(n)) return `radial-gradient(circle at 35% 30%, #ffffff55 0%, ${c} 45%, #00000040 100%), ${c}`;
  return `radial-gradient(circle at 35% 30%, #ffffff33 0%, ${c} 55%), ${c}`;
}
const productOf = (o) => { for (let x = o; x; x = x.parent) if (x.userData && x.userData.product) return x.userData; return null; };

export class Shop {
  constructor(camera, world, inventory, ui, hooks) {
    this.camera = camera;
    this.world = world;
    this.inv = inventory;
    this.ui = ui;
    this.hooks = hooks;        // { openDialog(p, variant), busy() }
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 6;
    this.hovered = null;
    this.active = false;
    addEventListener('mousedown', (e) => {
      if (!this.active || e.button !== 0 || !this.hovered || this.hooks.busy()) return;
      // Wurde nach einer bestimmten Farbe gefragt (Lena), wird sie im Produktfenster vorgewählt
      const w = this.world.store.wanted;
      this.hooks.openDialog(this.hovered, w && w.p === this.hovered && w.variant ? w.variant : this.hoveredVariant);
    });
  }

  update(dt, active) {
    this.active = active;
    this.hovered = null;
    this.hoveredVariant = null;
    const c = this.camera.position;
    if (!active || !this.world.store.inside(c.x, c.z)) return;
    this.raycaster.setFromCamera(CENTER, this.camera);
    // nur Treffer im eigenen Geschoss (nicht durch die Zwischendecke hindurch)
    const below = c.y < SLAB;
    const hit = this.raycaster.intersectObject(this.world.store.pick, true).find((h) => (below ? h.point.y < SLAB + 0.02 : h.point.y > UP - 0.08));
    let p = null, v = null;
    if (hit) {
      const ranges = hit.object.userData.ranges;   // zusammengefasste Regalware: Dreieck → Produkt
      if (ranges) p = ranges.find((r) => hit.faceIndex >= r.start && hit.faceIndex < r.end)?.p;
      else { const ud = productOf(hit.object); p = ud?.product; v = ud?.variant || null; }
    }
    if (!p) return;
    this.hovered = p;
    this.hoveredVariant = v;
    this.ui.target.hidden = false;
    // Jedes Möbel steht nur einmal da – die Farbe wählt man im Produktfenster
    this.ui.targetName.textContent = p.name;
    const n = p.variants ? p.variants.length : 0;
    this.ui.targetHint.textContent = p.kind === 'object'
      ? (n > 1 ? `${n} Farben · Linksklick: ansehen & Farbe wählen` : `${p.sub} · Linksklick: ansehen`)
      : `${coverageText(p)} · Linksklick: ansehen`;
  }
}

// ---------------------------------------------------------------- Produktfenster
export class ProductDialog {
  // inventory: eigenes Inventar (nur lesen), actions: Mitnehmen läuft als Aktion
  constructor(inventory, actions, toast) {
    this.inv = inventory;
    this.actions = actions;
    this.toast = toast;
    this.el = document.getElementById('dialog');
    this.img = document.getElementById('dlg-img');
    this.name = document.getElementById('dlg-name');
    this.sub = document.getElementById('dlg-sub');
    this.tags = document.getElementById('dlg-tags');
    this.cover = document.getElementById('dlg-cover');
    this.variants = document.getElementById('dlg-variants');
    this.varLabel = document.getElementById('dlg-varlabel');
    this.qty = document.getElementById('dlg-qty');
    this.hint = document.getElementById('dlg-hint');
    this.have = document.getElementById('dlg-have');
    this.isOpen = false;
    document.getElementById('dlg-minus').addEventListener('click', () => this.setQty(this.n - 1));
    document.getElementById('dlg-plus').addEventListener('click', () => this.setQty(this.n + 1));
    document.getElementById('dlg-take').addEventListener('click', () => this.take());
    document.getElementById('dlg-close').addEventListener('click', () => this.onClose?.());
  }

  open(p, onClose, variant = null) {
    this.p = p;
    this.onClose = onClose;
    this.variant = p.variants ? (variant && p.variants.includes(variant) ? variant : p.variants[0]) : null;
    this.name.textContent = p.name;
    this.sub.textContent = `${p.cat} · ${p.sub}`;
    this.tags.innerHTML = (p.style || []).map((s) => `<span>${s}</span>`).join('');
    this.cover.textContent = p.kind === 'object' ? 'Einzelstück' : `${p.pack}: ${coverageText(p)}`;
    this.cover.hidden = false;
    this.variants.innerHTML = '';
    const many = p.variants && p.variants.length > 1;
    this.varLabel.hidden = !many;
    this.variants.hidden = !many;
    this.variants.classList.toggle('many', many && p.variants.length > 24);
    if (many) {
      for (const v of p.variants) {
        const b = document.createElement('button');
        b.className = 'swatch';
        b.title = v.name;
        b.setAttribute('aria-label', v.name);
        if (v.rugKey) b.style.backgroundImage = `url(${objectThumb(p, v)})`;
        else if (v.swatch) { b.style.backgroundImage = `url(${v.swatch})`; b.style.backgroundSize = 'cover'; }
        else b.style.background = swatchCss(v);
        b.addEventListener('click', () => { this.variant = v; this.refresh(); });
        // beim Drüberfahren Namen zeigen, danach wieder die gewählte Farbe
        b.addEventListener('mouseenter', () => { this.varLabel.textContent = `Farbe: ${v.name}${v === this.variant ? ' ✓' : ''}`; });
        b.addEventListener('mouseleave', () => this.showVariant());
        this.variants.append(b);
      }
    }
    this.setQty(p.kind === 'floor' ? Math.ceil(4 / p.perPack) : p.kind === 'wall' ? Math.ceil(4 / p.perPack) : 1);
    this.refresh();
    this.el.hidden = false;
    this.isOpen = true;
  }

  refresh() {
    const p = this.p, v = this.variant;
    this.img.src = thumbOf(p, v);
    [...this.variants.children].forEach((b, i) => b.classList.toggle('active', p.variants[i] === v));
    this.showVariant();
    const key = p.kind === 'object' ? `${p.id}:${v.id}` : p.id;
    const have = this.inv.count(key);
    this.have.textContent = have ? `Im Inventar: ${packText(p, have)}${p.kind !== 'object' ? ` (reicht für ${unitText(p.kind, have)})` : ''}` : 'Noch nicht im Inventar';
    this.setQty(this.n);
  }

  showVariant() {
    const p = this.p, v = this.variant;
    this.varLabel.textContent = v && p.variants.length > 1 ? `Farbe: ${v.name} · ${p.variants.indexOf(v) + 1} von ${p.variants.length}` : '';
  }

  setQty(n) {
    this.n = Math.max(1, Math.min(40, n || 1));
    this.qty.textContent = this.n;
    const p = this.p;
    if (p.kind === 'object') this.hint.textContent = `${this.n} Stück`;
    else {
      const units = this.n * p.perPack;
      this.hint.textContent = `${packText(p, units)} → reicht für ${unitText(p.kind, units)}${p.kind === 'floor' && units >= 4 ? ` (${(units / 4).toLocaleString('de-DE')} Raum)` : ''}`;
    }
  }

  take() {
    const p = this.p;
    this.actions.dispatch({ type: 'buy', key: keyOf(p, this.variant?.id), units: p.kind === 'object' ? this.n : this.n * p.perPack });
    this.toast(`${p.kind === 'object' ? `${this.n}× ` : ''}${displayName(p, this.variant)}${p.kind !== 'object' ? ` (${packText(p, this.n * p.perPack)})` : ''} ins Inventar gelegt!`);
    this.onClose?.();
  }

  close() { this.isOpen = false; this.el.hidden = true; }
}
