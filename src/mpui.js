// Mehrspieler-Fenster im Start-/Pausemenü: Freunde einladen (Gastgeberin), Beitreten mit Name + Outfit (Gast),
// Verbindung verloren / Spiel beendet, und die Liste der Personen im HUD.
import { cleanName, inviteLink, newRoomCode, loadProfile, saveProfile } from './net.js';
import { OUTFITS, outfitById, outfitSwatch } from './outfits.js';

const $ = (id) => document.getElementById(id);
const PANELS = ['menu', 'saves', 'invite', 'join', 'lost', 'outfit'];
const HOSTING_KEY = 'mein-zuhause-einladung';   // sessionStorage: Einladung nach Neuladen fortsetzen
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function showPanel(id) {
  for (const p of PANELS) $(p).hidden = p !== id;
}

// Auswahl-Kacheln für Outfits; onPick(id)
function outfitGrid(box, current, onPick) {
  box.replaceChildren();
  for (const o of OUTFITS) {
    const b = document.createElement('button');
    b.dataset.id = o.id;
    b.innerHTML = `<span class="sws">${outfitSwatch(o)}</span>${esc(o.name)}`;
    b.classList.toggle('active', o.id === current);
    b.addEventListener('click', () => {
      for (const c of box.children) c.classList.toggle('active', c === b);
      onPick(o.id);
    });
    box.append(b);
  }
}

export class MultiplayerUI {
  // hooks: { pause(), toast(text), onOutfit(outfit) → Promise (eigene Figur umziehen), started() }
  constructor({ net, saves, slot, hooks }) {
    this.net = net;
    this.saves = saves;
    this.slot = slot;
    this.hooks = hooks;
    this.profile = loadProfile();
    this.players = [];
    this.ready = false;
    for (const id of ['mp-name', 'join-name', 'mp-link']) $(id).addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Enter') (id === 'mp-name' ? this.startHosting() : id === 'join-name' ? this.join() : null); });
    net.hooks = {
      onPlayers: (list) => this.setPlayers(list),
      onReady: (info) => this.joined(info),
      onHostBack: (info) => this.hostBack(info),
      onHostLost: () => this.hostLost(),
      onHostEnded: () => this.hostEnded(),
      onError: (code) => this.error(code),
      onOthersChanged: () => hooks.othersChanged?.(),
    };
  }

  // ================================================================ eigenes Outfit (allein oder als Gastgeberin)
  initOutfit() {
    $('outfit-line').hidden = false;
    this.outfit = outfitById(this.profile.outfit)?.id || 'original';
    $('outfit-name').textContent = outfitById(this.outfit).name;
    $('outfit-change').addEventListener('click', () => {
      outfitGrid($('outfit-grid'), this.outfit, (id) => this.setOutfit(id));
      showPanel('outfit');
    });
    $('outfit-done').addEventListener('click', () => showPanel('menu'));
    if (this.outfit !== 'original') this.hooks.onOutfit?.(outfitById(this.outfit));
  }

  async setOutfit(id) {
    if (id === this.outfit) return;
    this.outfit = id;
    this.profile.outfit = id;
    saveProfile(this.profile);
    $('outfit-name').textContent = outfitById(id).name;
    await this.hooks.onOutfit?.(outfitById(id));
    this.net.setOutfit(id);
  }

  // ================================================================ Gastgeberin
  initHost() {
    this.initOutfit();
    $('mp-line').hidden = false;
    $('mp-invite').addEventListener('click', () => this.openInvite());
    $('mp-back').addEventListener('click', () => showPanel('menu'));
    $('mp-start').addEventListener('click', () => this.startHosting());
    $('mp-stop').addEventListener('click', () => this.stopHosting());
    $('mp-copy').addEventListener('click', () => this.copyLink());
    this.updateLine();
    // nach dem Neuladen (gleicher Tab, gleicher Spielstand) die Einladung einfach weiterlaufen lassen
    let resume = null;
    try { resume = sessionStorage.getItem(HOSTING_KEY); } catch { /* egal */ }
    if (resume === this.slot && this.profile.name) this.startHosting(true);
  }

  roomCode() {
    const s = this.saves.find(this.slot);
    if (!s.room) { s.room = newRoomCode(); this.saves.writeIndex(); }
    return s.room;
  }

  openInvite() {
    $('mp-name').value = this.profile.name || '';
    this.showHostState();
    showPanel('invite');
    if (!this.net.active) setTimeout(() => $('mp-name').focus(), 50);
  }

  showHostState() {
    const on = this.net.active;
    $('mp-setup').hidden = on;
    $('mp-active').hidden = !on;
    if (on) {
      $('mp-code').textContent = this.net.code;
      $('mp-link').value = inviteLink(this.net.code);
      this.renderPeople();
    }
  }

  startHosting(quiet = false) {
    const name = cleanName(quiet ? this.profile.name : $('mp-name').value);
    if (!name) { $('mp-name').focus(); $('mp-name').placeholder = 'Wie sollen dich die anderen sehen?'; return; }
    this.profile.name = name;
    saveProfile(this.profile);
    this.net.host(this.roomCode(), { name, outfit: this.outfit === 'original' ? null : this.outfit }, { houseName: this.saves.find(this.slot).name });
    try { sessionStorage.setItem(HOSTING_KEY, this.slot); } catch { /* egal */ }
    this.showHostState();
    this.updateLine();
    if (!quiet) $('mp-status').textContent = 'Warte auf Gäste …';
  }

  async stopHosting() {
    await this.net.close();
    try { sessionStorage.removeItem(HOSTING_KEY); } catch { /* egal */ }
    this.showHostState();
    this.updateLine();
  }

  async copyLink() {
    const link = $('mp-link').value;
    try { await navigator.clipboard.writeText(link); $('mp-status').textContent = 'Link kopiert – jetzt einfach verschicken!'; } catch {
      $('mp-link').select();
      $('mp-status').textContent = 'Link markiert – mit Strg+C kopieren.';
    }
  }

  updateLine() {
    if (this.net.role === 'guest') return;
    const guests = this.players.filter((p) => !p.host).length;
    $('mp-line-text').innerHTML = this.net.active
      ? `Einladung aktiv · <b>${guests ? `${guests} ${guests === 1 ? 'Gast' : 'Gäste'} da` : 'noch niemand da'}</b> · `
      : '';
    $('mp-invite').textContent = this.net.active ? 'Einladung anzeigen' : 'Freunde einladen';
  }

  renderPeople() {
    const guests = this.players.filter((p) => !p.host);
    $('mp-people').innerHTML = guests.map((p) => `<li>${esc(p.name)} <small>${esc(outfitById(p.outfit)?.name || '')}</small></li>`).join('');
    if (this.net.role === 'host') $('mp-status').textContent = guests.length ? `${guests.length === 1 ? 'Im Haus' : 'Im Haus sind'}:` : 'Warte auf Gäste …';
  }

  // ================================================================ Gast
  initGuest(code) {
    $('join-code').textContent = code;
    $('join-name').value = this.profile.name || '';
    $('join-go').addEventListener('click', () => this.join());
    $('join-alone').addEventListener('click', () => this.leave());
    $('guest-leave').addEventListener('click', () => this.leave());
    $('lost-leave').addEventListener('click', () => this.leave());
    $('lost-wait').addEventListener('click', () => showPanel('menu'));
    this.code = code;
    this.outfit = outfitById(this.profile.outfit)?.id || 'kirschbluete';
    outfitGrid($('join-outfits'), this.outfit, (id) => { this.outfit = id; });
    showPanel('join');
    setTimeout(() => $('join-name').focus(), 50);
  }

  async join() {
    if (this.net.active) return;
    const name = cleanName($('join-name').value);
    if (!name) { $('join-name').focus(); $('join-name').placeholder = 'Wie sollen dich die anderen sehen?'; return; }
    Object.assign(this.profile, { name, outfit: this.outfit });
    saveProfile(this.profile);
    $('join-go').disabled = true;
    this.status('Verbinde mit dem Haus …');
    await this.hooks.onOutfit?.(outfitById(this.outfit));
    this.net.join(this.code, { id: this.profile.id, name, outfit: this.outfit });
    clearTimeout(this.joinTimer);
    this.joinTimer = setTimeout(() => {
      if (!this.ready && !$('join-status').classList.contains('bad')) this.status('Noch keine Antwort. Ist das Spiel bei der Gastgeberin offen und die Einladung gestartet? Ich versuche es weiter …', true);
    }, 25000);
  }

  status(text, bad = false) {
    const el = $('join-status');
    el.textContent = text;
    el.classList.toggle('bad', bad);
  }

  joined(info) {
    this.ready = true;
    clearTimeout(this.joinTimer);
    $('guest-host').textContent = info.name;
    $('guest-line').hidden = false;
    this.hooks.started?.();
    showPanel('menu');
    this.hooks.toast(`Willkommen bei ${info.name} im Haus „${info.house}“!`);
  }

  hostLost() {
    if (!this.ready || !this.net.active) return;   // nach „beendet“ kommt das Verlassen auch noch an
    $('lost-title').textContent = 'Verbindung weg';
    $('lost-text').textContent = `Die Verbindung zu ${this.net.hostInfo?.name || 'der Gastgeberin'} ist abgerissen. Ich versuche, sie wiederherzustellen – sobald sie wieder da ist, geht es automatisch weiter.`;
    $('lost-wait').hidden = false;
    this.hooks.pause();
    showPanel('lost');
  }

  hostBack(info) {
    if (!$('lost').hidden) showPanel('menu');
    this.hooks.toast(`Wieder verbunden mit ${info.name}!`);
  }

  hostEnded() {
    $('lost-title').textContent = 'Spiel beendet';
    $('lost-text').textContent = `${this.net.hostInfo?.name || 'Die Gastgeberin'} hat die Einladung beendet. Danke fürs Mitbauen!`;
    $('lost-wait').hidden = true;
    this.net.close();
    this.hooks.pause();
    showPanel('lost');
  }

  error(code) {
    const text = code === 'version'
      ? 'Ihr habt unterschiedliche Spielversionen. Ladet beide die Seite mit Strg+Shift+R neu und versucht es nochmal.'
      : code === 'connect'
        ? 'Die Verbindung zwischen euren Netzen klappt gerade nicht direkt. Versucht ein anderes Netz (z. B. WLAN statt Mobilfunk oder umgekehrt) – ich versuche es weiter …'
        : 'Die Gastgeberin hat den Beitritt abgelehnt.';
    if (!this.ready) { this.status(text, true); return; }
    this.hooks.toast(text);
  }

  leave() {
    this.net.close();
    location.href = location.pathname;
  }

  // ================================================================ Liste der Personen
  setPlayers(list) {
    this.players = list;
    const box = $('players');
    box.hidden = list.length < 2;
    box.innerHTML = '<div class="label">Im Haus</div>' + list.map((p) =>
      `<div>${esc(p.name)}${p.host ? ' <small>Gastgeberin</small>' : ''}${p.self ? ' <small>du</small>' : ''}</div>`).join('');
    if (this.net.role === 'host') {
      const before = this.knownGuests || new Set();
      const now = new Set(list.filter((p) => !p.host).map((p) => p.id));
      for (const p of list) if (!p.host && !before.has(p.id)) this.hooks.toast(`${p.name} ist da!`);
      this.knownGuests = now;
      this.renderPeople();
      this.updateLine();
    }
  }
}
