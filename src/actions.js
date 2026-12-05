// Alle Änderungen an Haus und Inventar laufen als Aktionen: kleine JSON-Objekte, die sich speichern und
// im Mehrspieler übers Netz schicken lassen. Wer die Aktion auslöst, steht in action.by.
//
//   { type: 'buy',    by, key, units }           Artikel ins Inventar (Baumarkt, Pflanzenladen)
//   { type: 'lay',    by, surface, product }      Boden verlegen / Wand streichen oder tapezieren
//   { type: 'place',  by, rec }                   Objekt aufstellen (rec aus placement.newRecord)
//   { type: 'move',   by, uid, fields }           Objekt verschieben (fields aus placement.poseFields)
//   { type: 'remove', by, uid }                   Objekt (mit allem, was darauf steht) ins Inventar von by
//
// Allein oder als Gastgeberin: apply() prüft die Aktion, ändert Haus + Inventar und baut die Szene um.
// Als Gast: dispatch() fragt die Gastgeberin (remote), die entscheidet; danach wird lokal nachgezogen.
// Ergebnis immer: { ok, reason?, … }.
import { byId, parseKey } from './products.js';
import { applyProduct } from './interaction.js';

export const ME = 'ich';

// Positionsdaten prüfen, bevor sie im Spielstand landen (kommen im Mehrspieler auch von anderen Geräten)
const num = (v, max = 500) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= max;
const optNum = (v) => v === undefined || v === null || num(v, 50);
const optStr = (v) => v === undefined || v === null || (typeof v === 'string' && v.length <= 80);
function validFields(f) {
  return !!f && typeof f === 'object' && num(f.x) && num(f.y) && num(f.z) && num(f.ry, 1000)
    && optStr(f.parent) && optStr(f.opening) && optStr(f.lamp) && optNum(f.w) && optNum(f.top) && optNum(f.depth);
}

export class Actions {
  // game: SaveGame oder GuestGame, placement: Placement, world: Welt (Flächen)
  constructor({ game, placement, world }) {
    this.game = game;
    this.placement = placement;
    this.world = world;
    this.me = ME;
    this.remote = null;           // Gast: async (action) => Ergebnis der Gastgeberin (net.js)
    this.guard = null;            // Gastgeberin: (action) => Grund zum Ablehnen oder null (Sperren)
    this.beforeSurface = null;    // (mesh) => vor dem Neugestalten einer Fläche (Vorschau aufräumen)
    this.listeners = [];
    this.surfaceById = new Map(world.surfaces.map((m) => [m.userData.surface.id, m]));
  }

  // Inventar einer Person: das eigene oder (als Gastgeberin) das einer Mitspielerin
  inventoryOf(who) {
    if (who === this.me) return this.game.inventory;
    return this.game.guests.get(who)?.inventory || null;
  }

  // nach jeder ausgeführten Aktion: fn(action, result, origin) – origin: Peer, von dem sie kam (oder null)
  onApplied(fn) { this.listeners.push(fn); }

  // Aktion am eigenen Gerät; liefert ein Promise mit dem Ergebnis
  async dispatch(action) {
    const a = { ...action, by: this.me };
    if (this.remote) return this.remote(a);
    return this.apply(a);
  }

  // trusted: von der Gastgeberin schon geprüft (Gast zieht nach) → Sperren nicht nochmal prüfen
  apply(a, { origin = null, trusted = false } = {}) {
    const why = !trusted && this.guard?.(a);
    if (why) return { ok: false, reason: why };
    const r = this.run(a, this.inventoryOf(a.by));
    if (r.ok) {
      this.game.save();
      for (const fn of this.listeners) fn(a, r, origin);
    }
    return r;
  }

  run(a, inv) {
    switch (a.type) {
      case 'buy': {
        if (!parseKey(a.key) || !(a.units > 0) || a.units > 1000) return { ok: false, reason: 'Unbekannter Artikel.' };
        inv?.give(a.key, a.units);
        return { ok: true };
      }
      case 'lay': {
        const mesh = this.surfaceById.get(a.surface), p = byId[a.product];
        if (!mesh || !p) return { ok: false, reason: 'Unbekannte Fläche.' };
        if (mesh.userData.surface.productId === p.id) return { ok: false, reason: 'Das liegt hier schon.' };
        if (inv && !inv.use(p.id, 1)) return { ok: false, reason: `Kein „${p.name}“ mehr übrig.` };
        this.beforeSurface?.(mesh);
        applyProduct(mesh, p);
        this.game.house.surfaces[a.surface] = p.id;
        return { ok: true, mesh };
      }
      case 'place': {
        if (!parseKey(a.rec?.key) || !validFields(a.rec) || typeof a.rec.uid !== 'string' || a.rec.uid.length > 40) return { ok: false, reason: 'Unbekannter Artikel.' };
        if (inv && inv.count(a.rec.key) < 1) return { ok: false, reason: 'Nichts mehr davon im Inventar.' };
        const rec = { ...a.rec };
        const o = this.placement.add(rec);
        if (!o) return { ok: false, reason: 'Hier geht das nicht.' };
        inv?.use(rec.key, 1);
        return { ok: true, obj: o };
      }
      case 'move': {
        if (!validFields(a.fields)) return { ok: false, reason: 'Hier geht das nicht.' };
        const o = this.placement.moveTo(a.uid, a.fields);
        return o ? { ok: true, obj: o } : { ok: false, reason: 'Das ist nicht mehr da.' };
      }
      case 'remove': {
        const recs = this.placement.remove(a.uid);
        if (!recs.length) return { ok: false, reason: 'Das ist nicht mehr da.' };
        for (const rec of recs) inv?.give(rec.key, 1);
        return { ok: true, count: recs.length, uids: recs.map((r) => r.uid) };
      }
    }
    return { ok: false, reason: 'Unbekannte Aktion.' };
  }
}
