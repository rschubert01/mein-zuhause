// Inventar (gekaufte Artikel) + Spielstand im Browser + Inventar-Fenster (Kategorien, Suche, Vorschaubilder).
import { byId, UNIT, CATEGORIES, coverageText, surfaceThumb, keyOf, parseKey } from './products.js';
import { objectThumb } from './objects.js';

// Grundriss-Version: ändert sich das Haus, kommt alles Aufgestellte/Verlegte zurück ins Inventar
const HOUSE_VERSION = 4;
// Startausstattung (in Packungen), damit man vor dem ersten Baumarkt-Besuch etwas ausprobieren kann
const START = {
  'diele-eiche-natur': 6, 'fliese-weiss': 4, 'fliese-terrakotta': 5, 'teppich-hellgrau': 2,
  'tapete-rosenranke': 3, 'farbe-salbei': 2, 'farbe-reinweiss': 4,
};
// Artikel aus älteren Spielständen → neue IDs
const RENAMED = {
  'parkett-eiche': 'diele-eiche-natur', 'parkett-nuss': 'diele-nussbaum', 'fliese-marmor': 'fliese-carrara',
  'teppich-grau': 'teppich-hellgrau', 'teppich-rosa': 'teppich-altrosa', 'tapete-rosen': 'tapete-rosenranke',
  'tapete-streifen': 'tapete-streifen-mint', 'tapete-blumen-blau': 'tapete-vergissmeinnicht', 'farbe-weiss': 'farbe-reinweiss',
};
const PLURAL = { Paket: 'Pakete', Karton: 'Kartons', Rolle: 'Rollen', Eimer: 'Eimer' };

export function unitText(kind, n) {
  return `${n} ${n === 1 ? UNIT[kind].one : UNIT[kind].many}`;
}
export function packText(p, units) {
  if (p.kind === 'object') return `${units} Stück`;
  const packs = units / p.perPack;
  const whole = Math.floor(packs), half = packs - whole >= 0.5;
  const num = `${whole || ''}${half ? '½' : ''}` || '0';
  return `${num} ${packs > 1 ? PLURAL[p.pack] : p.pack}`;
}
export function thumbOf(p, variant) {
  return p.kind === 'object' ? objectThumb(p, variant) : surfaceThumb(p);
}
export function displayName(p, variant) {
  return p.kind === 'object' && p.variants.length > 1 ? `${p.name} · ${variant.name}` : p.name;
}

export class Inventory {
  // saves: Spielstände (saves.js); gespeichert wird immer in den Stand, der beim Laden aktuell war
  // (auch wenn in einem anderen Tab inzwischen ein anderer gewählt wurde)
  constructor(saves) {
    this.saves = saves;
    this.slot = saves.current;
    this.units = {};      // Schlüssel → Einheiten (Viertel / Wände / Stück)
    this.surfaces = {};   // Flächen-ID → Produkt-ID
    this.placed = [];     // aufgestellte Objekte
    const data = saves.read(this.slot);
    saves.touch(this.slot);
    if (data && data.units) {
      for (const [k, n] of Object.entries(data.units)) {
        const k2 = RENAMED[k] || k;
        if (parseKey(k2)) this.units[k2] = (this.units[k2] || 0) + n;
      }
      for (const [s, id] of Object.entries(data.surfaces || {})) {
        const id2 = RENAMED[id] || id;
        if (byId[id2]) this.surfaces[s] = id2;
      }
      this.placed = (data.placed || []).filter((o) => parseKey(o.key));
      if ((data.house || 1) !== HOUSE_VERSION && (this.placed.length || Object.keys(this.surfaces).length)) {
        for (const o of this.placed) this.units[o.key] = (this.units[o.key] || 0) + 1;
        for (const id of Object.values(this.surfaces)) this.units[id] = (this.units[id] || 0) + 1;
        this.placed = []; this.surfaces = {};
        this.rebuilt = true;
      }
    } else {
      for (const [id, packs] of Object.entries(START)) this.units[id] = packs * byId[id].perPack;
    }
  }

  save() {
    this.saves.write(this.slot, { house: HOUSE_VERSION, units: this.units, surfaces: this.surfaces, placed: this.placed });
  }
  count(key) { return this.units[key] || 0; }
  use(key, n = 1) {
    if (this.count(key) < n) return false;
    this.units[key] -= n;
    if (this.units[key] <= 0) delete this.units[key];
    this.save();
    return true;
  }
  give(key, units) { this.units[key] = this.count(key) + units; this.save(); }
  addPacks(p, variant, packs) {
    const key = keyOf(p, variant?.id);
    this.give(key, p.kind === 'object' ? packs : packs * p.perPack);
    return key;
  }
  entries() {
    return Object.keys(this.units).filter((k) => this.units[k] > 0).map((k) => ({ key: k, ...parseKey(k) })).filter((e) => e.p);
  }
  total() { return Object.keys(this.units).length; }
}

// ---------------------------------------------------------------- Inventar-Fenster
export class InventoryUI {
  constructor(inventory) {
    this.inv = inventory;
    this.el = document.getElementById('inventory');
    this.grid = document.getElementById('inv-grid');
    this.title = document.getElementById('inv-title');
    this.sub = document.getElementById('inv-sub');
    this.cats = document.getElementById('inv-cats');
    this.search = document.getElementById('inv-search');
    this.isOpen = false;
    this.cat = null;
    this.onPick = null;
    this.onClose = null;
    this.search.addEventListener('input', () => this.render());
    this.search.addEventListener('keydown', (e) => e.stopPropagation());   // Tippen soll das Spiel nicht steuern
    document.getElementById('inv-close').addEventListener('click', () => this.onClose?.());
    // Vorschaubilder erst erzeugen, wenn die Karte sichtbar wird
    this.observer = new IntersectionObserver((list) => {
      for (const e of list) {
        if (!e.isIntersecting) continue;
        const img = e.target;
        this.observer.unobserve(img);
        const { p, variant } = parseKey(img.dataset.key);
        requestAnimationFrame(() => { img.src = thumbOf(p, variant); });
      }
    }, { root: this.grid, rootMargin: '200px' });
  }

  // opts: { kind, target, targetLabel, onPick(p, variant, key), onClose() }
  open(opts = {}) {
    this.isOpen = true;
    this.kind = opts.kind || null;
    this.target = opts.target || null;
    this.onPick = opts.onPick;
    this.onClose = opts.onClose;
    this.search.value = '';
    if (this.target) {
      this.title.textContent = opts.kind === 'floor' ? 'Neuen Boden wählen' : 'Neue Wandgestaltung wählen';
      this.sub.textContent = `für: ${opts.targetLabel}`;
      this.cat = opts.kind === 'floor' ? 'Böden' : 'Wände';
    } else {
      this.title.textContent = 'Inventar';
      this.sub.textContent = 'Wähle einen Artikel – dann im Haus verlegen oder aufstellen.';
    }
    this.renderCats();
    this.render();
    this.el.hidden = false;
  }

  close() { this.isOpen = false; this.el.hidden = true; }

  filtered(cat) {
    const q = this.search.value.trim().toLowerCase();
    return this.inv.entries().filter(({ p, variant }) => {
      if (this.kind && p.kind !== this.kind) return false;
      if (cat && p.cat !== cat) return false;
      if (q) {
        const hay = `${p.name} ${p.sub} ${p.cat} ${(p.style || []).join(' ')} ${variant ? variant.name : ''}`.toLowerCase();
        if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }

  renderCats() {
    this.cats.innerHTML = '';
    const cats = this.kind ? [this.kind === 'floor' ? 'Böden' : 'Wände'] : [null, ...CATEGORIES];
    for (const c of cats) {
      const n = this.filtered(c).length;
      const b = document.createElement('button');
      b.textContent = `${c || 'Alles'} (${n})`;
      b.classList.toggle('active', c === this.cat);
      b.disabled = n === 0 && c !== null;
      b.addEventListener('click', () => { this.cat = c; this.renderCats(); this.render(); });
      this.cats.append(b);
    }
  }

  render() {
    const items = this.filtered(this.cat);
    this.grid.innerHTML = '';
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'inv-empty';
      empty.textContent = this.search.value ? 'Nichts gefunden.' : 'Hier ist noch nichts. Im Möbelhaus „Heimelig“ in der Stadt bekommst du Nachschub!';
      this.grid.append(empty);
      return;
    }
    items.sort((a, b) => a.p.cat.localeCompare(b.p.cat) || a.p.sub.localeCompare(b.p.sub) || a.p.name.localeCompare(b.p.name));
    for (const { key, p, variant } of items) {
      const u = this.inv.count(key);
      const card = document.createElement('button');
      card.className = 'inv-card';
      const img = document.createElement('img');
      img.alt = '';
      img.dataset.key = key;
      card.append(img);
      card.insertAdjacentHTML('beforeend', `
        <div class="inv-type">${p.sub}</div>
        <div class="inv-name">${displayName(p, variant)}</div>
        ${p.kind !== 'object' ? `<div class="inv-tag">${p.pack}: ${coverageText(p)}</div>` : ''}
        <div class="inv-count"><b>${packText(p, u)}</b>${p.kind !== 'object' ? ` · reicht noch für ${unitText(p.kind, u)}` : ''}</div>`);
      card.addEventListener('click', () => this.onPick?.(p, variant, key));
      this.grid.append(card);
      this.observer.observe(img);
    }
  }
}
