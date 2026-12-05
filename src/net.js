// Mehrspieler über WebRTC (Trystero): Die Gastgeberin hat das Haus, Gäste treten per Code bei.
// Die Browser finden sich über öffentliche Nostr-Server (nur verschlüsselte Verbindungsdaten); danach laufen
// die Daten direkt zwischen den Geräten. Der Browser der Gastgeberin entscheidet über alle Änderungen:
//   Gast → Gastgeberin:  hello (Anfrage: Haus + eigenes Inventar), act (Anfrage: Aktion ausführen),
//                        grab (Anfrage: Objekt in die Hand nehmen), release
//   Gastgeberin → alle:  host (ich bin die Gastgeberin), applied (Aktion einer anderen Person), locks,
//                        players, bye (Einladung beendet)
//   alle → alle:         pos (Position + Blickrichtung, ca. 12× pro Sekunde)
import { joinRoom } from '../vendor/trystero/trystero.min.js';
import { restoreSurfaces, resetSurfaces } from './interaction.js';
import { ME } from './actions.js';

export const PROTOCOL = 1;
const APP_ID = 'mein-zuhause-haus24';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // ohne 0/O, 1/I
// STUN: eigene öffentliche Adresse herausfinden (reicht für die allermeisten Heimnetze).
const RTC = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
// TURN: Umleitung über einen Server, falls keine direkte Verbindung klappt (z. B. Handy-Hotspot ↔ WLAN).
// Gratis-Konto bei ExpressTURN (1000 GB/Monat). Die Zugangsdaten sind für den Einsatz im Browser gedacht und
// damit öffentlich; schlimmstenfalls ist das Kontingent aufgebraucht, kosten kann es nichts.
// Ein toter Eintrag bremst den Verbindungsaufbau – also nur funktionierende Server eintragen.
const TURN = [
  { urls: ['turn:free.expressturn.com:3478', 'turn:free.expressturn.com:3478?transport=tcp'], username: '000000002111906840', credential: '0C3RLIj9mpDnuoqLJMz4BrYrq0o=' },
];

export function newRoomCode() {
  const r = crypto.getRandomValues(new Uint8Array(6));
  return [...r].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
}
export const cleanCode = (s) => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
export const cleanName = (s) => (s || '').replace(/\s+/g, ' ').trim().slice(0, 24);
export function inviteLink(code) {
  return `${location.origin}${location.pathname}?raum=${code}`;
}

// Wer bin ich? Bleibt im Browser gespeichert (Gäste werden daran wiedererkannt: gleiches Inventar)
const PROFILE_KEY = 'mein-zuhause-spielerin';
export function loadProfile() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PROFILE_KEY)); } catch { /* egal */ }
  if (!p || !p.id) p = { id: 'g' + Math.random().toString(36).slice(2, 12), name: '', outfit: null };
  return p;
}
export function saveProfile(p) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch { /* egal */ }
}

export class Net {
  // hooks: { onPlayers(list), onReady(info), onResync(), onHostLost(), onHostBack(), onHostEnded(), onError(text), onOthersChanged() }
  constructor({ game, actions, placement, world, remotes, hooks }) {
    this.game = game;
    this.actions = actions;
    this.placement = placement;
    this.world = world;
    this.remotes = remotes;
    this.hooks = hooks;
    this.role = null;              // 'host' | 'guest'
    this.room = null;
    this.selfPeer = null;
    this.players = new Map();      // Peer-ID → { id, name, outfit, host }
    this.locks = new Map();        // Objekt-UID → Spieler-ID
    this.lastSent = 0;             // Zeitpunkt (ms) der letzten Positionsmeldung
    this.lastPos = '';
    // als Gastgeberin: eigene und fremde Aktionen an alle anderen verteilen
    actions.onApplied((a, r, origin) => { if (this.role === 'host' && this.room) this.hostApplied(a, r, origin); });
  }

  get active() { return !!this.room; }
  nameOf(id) {
    if (id === this.actions.me) return this.me.name;
    for (const p of this.players.values()) if (p.id === id) return p.name;
    return 'Jemand';
  }
  playerList() { return [...this.players.entries()].map(([peerId, p]) => ({ peerId, ...p })); }

  open(code) {
    this.code = code;
    this.room = joinRoom({ appId: APP_ID, password: code, rtcConfig: RTC, ...(TURN.length ? { turnConfig: TURN } : {}) }, 'haus-' + code);
    const a = (name, kind) => this.room.makeAction(name, kind ? { kind } : undefined);
    this.msg = {
      host: a('host'), hello: a('hello', 'request'), act: a('act', 'request'), grab: a('grab', 'request'),
      release: a('release'), applied: a('applied'), locks: a('locks'), players: a('players'), bye: a('bye'), pos: a('pos'),
    };
    this.room.getSelf().then((s) => { this.selfPeer = s.peerId; });
    this.room.onError((e) => {
      console.warn('Mehrspieler:', e.code, e.message);
      // Gast kommt nicht zur Gastgeberin durch (z. B. strenges Mobilfunk-/Firmennetz ohne TURN)
      if (e.code === 'peer-connect-failed' && this.role === 'guest' && !this.hostPeer) this.hooks.onError?.('connect');
    });
    this.msg.pos.onMessage((d, { peerId }) => this.remotes.pose(peerId, d));
    // wer neu dazukommt, soll uns sofort sehen (nicht erst bei der nächsten Bewegung)
    this.room.onPeerJoin(() => { this.lastPos = ''; this.lastSent = 0; });
  }

  async close() {
    const room = this.room;
    if (!room) return;
    if (this.role === 'host') { try { await this.msg.bye.send({}); } catch { /* egal */ } }
    this.room = null;
    this.role = null;
    this.players.clear();
    this.locks.clear();
    this.remotes.clear();
    this.actions.guard = null;
    this.actions.remote = null;
    try { await room.leave(); } catch { /* egal */ }
    this.hooks.onPlayers?.([]);
  }

  // eigene Position verteilen (aus der Spielschleife): bei Bewegung bis zu 12× pro Sekunde, im Stillstand
  // jede Sekunde. Nach echter Uhrzeit, damit es auch bei wenigen Bildern pro Sekunde stimmt.
  tick(pos, yaw) {
    if (!this.room) return;
    const now = performance.now(), since = now - this.lastSent;
    if (since < 1000 / 12) return;
    const d = { x: +pos.x.toFixed(3), y: +pos.y.toFixed(3), z: +pos.z.toFixed(3), yaw: +yaw.toFixed(3) };
    const key = `${d.x},${d.y},${d.z},${d.yaw}`;
    if (key === this.lastPos && since < 1000) return;
    this.lastPos = key;
    this.lastSent = now;
    this.msg.pos.send(d).catch(() => {});
  }

  // ================================================================ Gastgeberin
  // me: { name }, info: { houseName }
  host(code, me, info) {
    this.role = 'host';
    this.me = me;
    this.info = info;
    this.open(code);
    const { msg } = this;
    this.room.onPeerJoin(({ peerId }) => msg.host.send({ protocol: PROTOCOL, name: me.name, house: info.houseName }, { target: peerId }).catch(() => {}));
    this.room.onPeerLeave(({ peerId }) => {
      const p = this.players.get(peerId);
      this.players.delete(peerId);
      this.remotes.remove(peerId);
      if (p && ![...this.players.values()].some((q) => q.id === p.id)) this.releaseAll(p.id);
      this.sendPlayers();
    });
    msg.hello.onRequest((d, { peerId }) => {
      if (d?.protocol !== PROTOCOL) return { ok: false, error: 'version' };
      const id = String(d.id || '').slice(0, 40), name = cleanName(d.name) || 'Gast';
      if (!id || id === ME) return { ok: false, error: 'id' };
      const p = { id, name, outfit: typeof d.outfit === 'string' ? d.outfit : null, host: false };
      this.players.set(peerId, p);
      const inv = this.game.guestInventory(id, name);
      this.remotes.set(peerId, p);
      this.sendPlayers();
      return {
        ok: true, house: this.game.house, units: inv.units, locks: Object.fromEntries(this.locks),
        players: this.fullList(), hostName: me.name, houseName: info.houseName,
      };
    });
    msg.act.onRequest((d, { peerId }) => {
      const p = this.players.get(peerId);
      if (!p || !d || typeof d !== 'object') return { ok: false, reason: 'Nicht verbunden.' };
      const action = { ...d, by: p.id };
      const r = this.actions.apply(action, { origin: peerId });
      return { ok: r.ok, reason: r.reason, action, count: r.count, units: this.actions.inventoryOf(p.id)?.units || {} };
    });
    msg.grab.onRequest((d, { peerId }) => {
      const p = this.players.get(peerId);
      return !!p && this.tryLock(d?.uid, p.id);
    });
    msg.release.onMessage((d, { peerId }) => {
      const p = this.players.get(peerId);
      if (p && this.locks.get(d?.uid) === p.id) { this.locks.delete(d.uid); this.sendLocks(); }
    });
    // Sperren: was eine andere Person in der Hand hat, darf niemand verschieben oder wegräumen
    this.actions.guard = (a) => {
      if (a.type !== 'move' && a.type !== 'remove') return null;
      const o = this.placement.objects.get(a.uid);
      if (!o) return null;
      let other = null;
      o.traverse((c) => {
        const u = c.userData?.placed?.uid;
        const h = u && this.locks.get(u);
        if (h && h !== a.by) other = h;
      });
      return other ? `${this.nameOf(other)} hat das gerade in der Hand.` : null;
    };
    // Sperren für die eigene Interaktion
    this.lockApi = {
      holder: (uid) => { const h = this.locks.get(uid); return h && h !== ME ? this.nameOf(h) : null; },
      grab: async (uid) => this.tryLock(uid, ME),
      release: (uid) => { if (this.locks.get(uid) === ME) { this.locks.delete(uid); this.sendLocks(); } },
    };
    this.hooks.onPlayers?.(this.fullList());
  }

  // Aktion an alle außer der Absenderin schicken; verschobene/weggeräumte Objekte freigeben
  hostApplied(a, r, origin) {
    const targets = [...this.players.keys()].filter((id) => id !== origin);
    if (targets.length) this.msg.applied.send({ action: a }, { target: targets }).catch(() => {});
    const uids = a.type === 'remove' ? r.uids : a.type === 'move' ? [a.uid] : [];
    let changed = false;
    for (const u of uids || []) if (this.locks.has(u) && (a.type === 'remove' || this.locks.get(u) === a.by)) { this.locks.delete(u); changed = true; }
    if (changed) this.sendLocks();
  }

  fullList() {
    return [{ peerId: this.selfPeer, id: ME, name: this.me.name, outfit: this.me.outfit || null, host: true }, ...this.playerList()];
  }
  // eigenes Outfit gewechselt (Gastgeberin): allen neu mitteilen
  setOutfit(id) {
    if (!this.me) return;
    this.me.outfit = id === 'original' ? null : id;
    if (this.role === 'host' && this.room) this.sendPlayers();
  }
  sendPlayers() {
    this.hooks.onPlayers?.(this.fullList());
    if (this.players.size) this.msg.players.send(this.fullList()).catch(() => {});
  }
  sendLocks() {
    if (this.players.size) this.msg.locks.send(Object.fromEntries(this.locks)).catch(() => {});
  }
  tryLock(uid, who) {
    if (!uid || !this.placement.objects.has(uid)) return false;
    const cur = this.locks.get(uid);
    if (cur && cur !== who) return false;
    this.locks.set(uid, who);
    this.sendLocks();
    return true;
  }
  releaseAll(who) {
    let changed = false;
    for (const [u, h] of this.locks) if (h === who) { this.locks.delete(u); changed = true; }
    if (changed) this.sendLocks();
  }

  // ================================================================ Gast
  // me: { id, name, outfit } – wartet, bis die Gastgeberin sich meldet; danach onReady
  join(code, me) {
    this.role = 'guest';
    this.me = me;
    this.actions.me = me.id;
    this.hostPeer = null;
    this.synced = false;
    this.open(code);
    const { msg } = this;
    msg.host.onMessage((d, { peerId }) => {
      if (d?.protocol !== PROTOCOL) { this.hooks.onError?.('version'); return; }
      this.hostPeer = peerId;
      this.hello();
    });
    this.room.onPeerLeave(({ peerId }) => {
      if (peerId === this.hostPeer) {
        this.hostPeer = null;
        this.locks.clear();
        this.hooks.onHostLost?.();
      } else {
        this.players.delete(peerId);
        this.remotes.remove(peerId);
      }
    });
    msg.bye.onMessage((d, { peerId }) => { if (peerId === this.hostPeer) this.hooks.onHostEnded?.(); });
    msg.applied.onMessage((d, { peerId }) => {
      if (peerId !== this.hostPeer || !this.synced || !d?.action) return;
      const r = this.actions.apply(d.action, { trusted: true });
      if (!r.ok) this.resync();
    });
    msg.locks.onMessage((d, { peerId }) => { if (peerId === this.hostPeer) this.locks = new Map(Object.entries(d || {})); });
    msg.players.onMessage((list, { peerId }) => { if (peerId === this.hostPeer) this.setPlayers(list); });
    // eigene Aktionen: die Gastgeberin entscheidet, danach lokal nachziehen
    this.actions.remote = async (a) => {
      if (!this.hostPeer || !this.synced) return { ok: false, reason: 'Gerade keine Verbindung zur Gastgeberin.' };
      let r;
      try { r = await msg.act.request(a, { target: this.hostPeer, timeoutMs: 15000 }); } catch { return { ok: false, reason: 'Keine Antwort von der Gastgeberin.' }; }
      if (!r?.ok) { if (r?.units) this.setUnits(r.units); return { ok: false, reason: r?.reason || 'Das hat nicht geklappt.' }; }
      const local = this.actions.apply(r.action, { trusted: true });
      this.setUnits(r.units);
      this.hooks.onOthersChanged?.();
      if (!local.ok) this.resync();
      return { ...local, ok: true, count: r.count ?? local.count };
    };
    this.lockApi = {
      holder: (uid) => { const h = this.locks.get(uid); return h && h !== me.id ? this.nameOf(h) : null; },
      grab: async (uid) => {
        if (!this.hostPeer) return false;
        try { return !!(await msg.grab.request({ uid }, { target: this.hostPeer, timeoutMs: 8000 })); } catch { return false; }
      },
      release: (uid) => { if (this.hostPeer) msg.release.send({ uid }, { target: this.hostPeer }).catch(() => {}); },
    };
  }

  async hello() {
    let r;
    try {
      r = await this.msg.hello.request({ protocol: PROTOCOL, id: this.me.id, name: this.me.name, outfit: this.me.outfit }, { target: this.hostPeer, timeoutMs: 30000 });
    } catch (e) {
      console.warn('hello:', e);
      setTimeout(() => { if (this.hostPeer && this.room) this.hello(); }, 2000);
      return;
    }
    if (!r?.ok) { this.hooks.onError?.(r?.error || 'abgelehnt'); return; }
    const first = !this.synced;
    this.applySnapshot(r);
    this.synced = true;
    this.hostInfo = { name: r.hostName, house: r.houseName };
    if (first) this.hooks.onReady?.(this.hostInfo);
    else this.hooks.onHostBack?.(this.hostInfo);
  }

  // komplettes Haus der Gastgeberin übernehmen (erstes Mal oder nach Verbindungsabbruch)
  applySnapshot(r) {
    const house = this.game.house;
    this.placement.clear();
    resetSurfaces(this.world);
    house.surfaces = r.house.surfaces || {};
    house.placed = r.house.placed || [];
    restoreSurfaces(this.world, house.surfaces);
    this.placement.restore();
    this.setUnits(r.units);
    this.locks = new Map(Object.entries(r.locks || {}));
    this.setPlayers(r.players);
    this.hooks.onOthersChanged?.();
  }

  async resync() {
    if (this.resyncing || !this.hostPeer) return;
    this.resyncing = true;
    try { await this.hello(); } finally { this.resyncing = false; }
  }

  setUnits(units) {
    const inv = this.game.inventory;
    for (const k of Object.keys(inv.units)) delete inv.units[k];
    Object.assign(inv.units, units || {});
    inv.changed();
  }

  setPlayers(list) {
    if (!Array.isArray(list)) return;
    const seen = new Set();
    this.players.clear();
    for (const p of list) {
      // die Gastgeberin kennt ihre eigene Peer-ID evtl. noch nicht – wir schon (hostPeer)
      const peerId = p?.host ? this.hostPeer : p?.peerId;
      if (!peerId || peerId === this.selfPeer || p.id === this.me.id) continue;
      seen.add(peerId);
      this.players.set(peerId, { id: p.id, name: cleanName(p.name) || 'Gast', outfit: p.outfit || null, host: !!p.host });
      this.remotes.set(peerId, this.players.get(peerId));
    }
    for (const id of [...this.remotes.players.keys()]) if (!seen.has(id)) this.remotes.remove(id);
    this.hooks.onPlayers?.([{ peerId: this.selfPeer, id: this.me.id, name: this.me.name, outfit: this.me.outfit, host: false, self: true }, ...this.playerList()]);
  }
}
