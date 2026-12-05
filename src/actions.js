// Alle Änderungen an Haus und Inventar laufen als Aktionen: kleine JSON-Objekte, die sich speichern und
// (später im Mehrspieler) übers Netz schicken lassen. Wer die Aktion auslöst, steht in action.by.
//
//   { type: 'buy',    by, key, units }           Artikel ins Inventar (Baumarkt, Pflanzenladen)
//   { type: 'lay',    by, surface, product }      Boden verlegen / Wand streichen oder tapezieren
//   { type: 'place',  by, rec }                   Objekt aufstellen (rec aus placement.newRecord)
//   { type: 'move',   by, uid, fields }           Objekt verschieben (fields aus placement.poseFields)
//   { type: 'remove', by, uid }                   Objekt (mit allem, was darauf steht) ins Inventar von by
//
// apply() prüft die Aktion, ändert Haus + Inventar und baut die Szene um. Ergebnis: { ok, reason?, … }.
import { byId, parseKey } from './products.js';
import { applyProduct } from './interaction.js';

export const ME = 'ich';

export class Actions {
  // game: SaveGame, placement: Placement, world: Welt (Flächen)
  constructor({ game, placement, world }) {
    this.game = game;
    this.placement = placement;
    this.world = world;
    this.me = ME;
    this.listeners = [];
    this.surfaceById = new Map(world.surfaces.map((m) => [m.userData.surface.id, m]));
  }

  // Inventar einer Person (im Einzelspiel gibt es nur das eigene)
  inventoryOf(who) { return who === this.me ? this.game.inventory : null; }

  // nach jeder ausgeführten Aktion: fn(action, result)
  onApplied(fn) { this.listeners.push(fn); }

  // Aktion der Spielerin am eigenen Gerät
  dispatch(action) {
    return this.apply({ ...action, by: this.me });
  }

  apply(a) {
    const inv = this.inventoryOf(a.by);
    const r = this.run(a, inv);
    if (r.ok) {
      this.game.save();
      for (const fn of this.listeners) fn(a, r);
    }
    return r;
  }

  run(a, inv) {
    switch (a.type) {
      case 'buy': {
        if (!parseKey(a.key) || !(a.units > 0)) return { ok: false, reason: 'Unbekannter Artikel.' };
        inv?.give(a.key, a.units);
        return { ok: true };
      }
      case 'lay': {
        const mesh = this.surfaceById.get(a.surface), p = byId[a.product];
        if (!mesh || !p) return { ok: false, reason: 'Unbekannte Fläche.' };
        if (mesh.userData.surface.productId === p.id) return { ok: false, reason: 'Das liegt hier schon.' };
        if (inv && !inv.use(p.id, 1)) return { ok: false, reason: `Kein „${p.name}“ mehr übrig.` };
        applyProduct(mesh, p);
        this.game.house.surfaces[a.surface] = p.id;
        return { ok: true, mesh };
      }
      case 'place': {
        if (!parseKey(a.rec?.key)) return { ok: false, reason: 'Unbekannter Artikel.' };
        if (inv && inv.count(a.rec.key) < 1) return { ok: false, reason: 'Nichts mehr davon im Inventar.' };
        const rec = { ...a.rec };
        const o = this.placement.add(rec);
        if (!o) return { ok: false, reason: 'Hier geht das nicht.' };
        inv?.use(rec.key, 1);
        return { ok: true, obj: o };
      }
      case 'move': {
        const o = this.placement.moveTo(a.uid, a.fields);
        return o ? { ok: true, obj: o } : { ok: false, reason: 'Das ist nicht mehr da.' };
      }
      case 'remove': {
        const recs = this.placement.remove(a.uid);
        if (!recs.length) return { ok: false, reason: 'Das ist nicht mehr da.' };
        for (const rec of recs) inv?.give(rec.key, 1);
        return { ok: true, count: recs.length };
      }
    }
    return { ok: false, reason: 'Unbekannte Aktion.' };
  }
}
