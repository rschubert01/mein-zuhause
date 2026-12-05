// Ein geladener Spielstand: das Haus (verlegte Flächen + aufgestellte Objekte) und das Inventar der Spielerin.
// Gespeichert wird immer in den Stand, mit dem geladen wurde (auch wenn in einem anderen Tab inzwischen ein
// anderer gewählt wurde). Format im Speicher (unverändert seit mein-zuhause-v1):
//   { house: HOUSE_VERSION, units: {Schlüssel: Einheiten}, surfaces: {Flächen-ID: Produkt-ID}, placed: [Objekt …] }
import { byId, parseKey } from './products.js';
import { Inventory } from './inventory.js';

// Grundriss-Version: ändert sich das Haus, kommt alles Aufgestellte/Verlegte zurück ins Inventar.
// NICHT mehr erhöhen – die Einrichtung der Spielerin soll erhalten bleiben (siehe PLAN.md).
export const HOUSE_VERSION = 4;
// Artikel aus älteren Spielständen → neue IDs
const RENAMED = {
  'parkett-eiche': 'diele-eiche-natur', 'parkett-nuss': 'diele-nussbaum', 'fliese-marmor': 'fliese-carrara',
  'teppich-grau': 'teppich-hellgrau', 'teppich-rosa': 'teppich-altrosa', 'tapete-rosen': 'tapete-rosenranke',
  'tapete-streifen': 'tapete-streifen-mint', 'tapete-blumen-blau': 'tapete-vergissmeinnicht', 'farbe-weiss': 'farbe-reinweiss',
};

function cleanUnits(units) {
  const out = {};
  for (const [k, n] of Object.entries(units || {})) {
    const k2 = RENAMED[k] || k;
    if (parseKey(k2)) out[k2] = (out[k2] || 0) + n;
  }
  return out;
}

export class SaveGame {
  constructor(saves, slot = saves.current) {
    this.saves = saves;
    this.slot = slot;
    this.house = { surfaces: {}, placed: [] };   // Flächen-ID → Produkt-ID, aufgestellte Objekte
    this.rebuilt = false;
    const data = saves.read(slot);
    saves.touch(slot);
    let units = null;
    if (data && data.units) {
      units = cleanUnits(data.units);
      for (const [s, id] of Object.entries(data.surfaces || {})) {
        const id2 = RENAMED[id] || id;
        if (byId[id2]) this.house.surfaces[s] = id2;
      }
      this.house.placed = (data.placed || []).filter((o) => parseKey(o.key));
      if ((data.house || 1) !== HOUSE_VERSION && (this.house.placed.length || Object.keys(this.house.surfaces).length)) {
        for (const o of this.house.placed) units[o.key] = (units[o.key] || 0) + 1;
        for (const id of Object.values(this.house.surfaces)) units[id] = (units[id] || 0) + 1;
        this.house.placed = []; this.house.surfaces = {};
        this.rebuilt = true;
      }
    }
    // Änderungen laufen über Aktionen (actions.js), die danach save() aufrufen
    this.inventory = new Inventory(units);
  }

  save() {
    this.saves.write(this.slot, { house: HOUSE_VERSION, units: this.inventory.units, surfaces: this.house.surfaces, placed: this.house.placed });
  }
}
