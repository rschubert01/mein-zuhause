// Spielstand-Verwaltung im Start-/Pausemenü: wechseln, neu (leeres Haus), umbenennen, sichern, löschen, laden.
// Ein anderer Spielstand wird durch Neuladen der Seite geöffnet (Haus und Inventar werden beim Start aufgebaut).

const $ = (id) => document.getElementById(id);

function when(ts) {
  if (!ts) return '';
  const d = new Date(ts), now = new Date();
  const time = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === now.toDateString()) return `heute, ${time}`;
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return `gestern, ${time}`;
  return d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' }) + `, ${time}`;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export class SavesUI {
  // saves: Saves, slot: der gerade geladene Spielstand, reload: Seite neu laden (für Tests austauschbar)
  constructor(saves, slot, reload = () => location.reload()) {
    this.saves = saves;
    this.slot = slot;
    this.reload = reload;
    this.menu = $('menu');
    this.panel = $('saves');
    this.list = $('save-list');
    this.msg = $('save-msg');
    $('save-manage').addEventListener('click', () => this.open());
    $('save-back').addEventListener('click', () => this.close());
    $('save-new').addEventListener('click', () => this.createNew());
    $('save-import').addEventListener('click', () => $('save-file').click());
    $('save-file').addEventListener('change', (e) => this.importFile(e.target));
    this.panel.addEventListener('keydown', (e) => { if (e.code === 'Escape') this.close(); e.stopPropagation(); });
    this.updateLine();
  }

  updateLine() {
    $('save-name').textContent = this.saves.find(this.slot)?.name || '';
    $('save-line').hidden = false;
  }

  open() {
    this.msg.textContent = '';
    this.render();
    this.menu.hidden = true;
    this.panel.hidden = false;
  }
  close() {
    this.panel.hidden = true;
    this.menu.hidden = false;
    this.updateLine();
  }
  get isOpen() { return !this.panel.hidden; }

  render() {
    this.list.replaceChildren();
    for (const s of this.saves.list()) {
      const cur = s.id === this.slot;
      const sum = this.saves.summary(s.id);
      const row = el('div', 'save-row' + (cur ? ' current' : ''));
      row.dataset.id = s.id;
      const info = el('div', 'save-info');
      const title = el('div', 'save-title', s.name);
      if (cur) title.append(el('span', 'save-tag', 'gerade geladen'));
      const parts = [when(s.played)];
      parts.push(sum.empty ? 'leeres Haus' : `${sum.objects} ${sum.objects === 1 ? 'Möbelstück' : 'Möbel & Deko'} · ${sum.surfaces} ${sum.surfaces === 1 ? 'Fläche' : 'Flächen'}`);
      info.append(title, el('div', 'save-meta', parts.filter(Boolean).join(' · ')));
      const links = el('div', 'save-links');
      const link = (text, fn) => { const b = el('button', 'link', text); b.addEventListener('click', fn); links.append(b); };
      link('Umbenennen', () => this.rename(s));
      link('Als Datei sichern', () => this.saves.exportFile(s.id));
      link('Löschen', () => this.remove(s));
      info.append(links);
      row.append(info);
      if (!cur) {
        const play = el('button', 'play', 'Spielen');
        play.addEventListener('click', () => this.play(s.id));
        row.append(play);
      }
      this.list.append(row);
    }
  }

  play(id) {
    this.saves.select(id);
    this.reload();
  }
  createNew() {
    const name = prompt('Wie soll das neue Haus heißen?', this.saves.uniqueName('Neues Haus'));
    if (name === null) return;
    this.play(this.saves.create(name));
  }
  rename(s) {
    const name = prompt('Neuer Name für den Spielstand:', s.name);
    if (name === null) return;
    this.saves.rename(s.id, name);
    this.render();
    this.updateLine();
  }
  remove(s) {
    const sum = this.saves.summary(s.id);
    const what = sum.empty ? '' : ' Die ganze Einrichtung und das Inventar sind dann weg.';
    if (!confirm(`Spielstand „${s.name}“ wirklich löschen?${what}\n\nTipp: Vorher „Als Datei sichern“, dann kannst du ihn später wieder laden.`)) return;
    const cur = s.id === this.slot;
    this.saves.remove(s.id);
    if (cur) this.reload();           // das geladene Haus gibt es nicht mehr → nächsten Stand öffnen
    else this.render();
  }
  async importFile(input) {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    try {
      await this.saves.importFile(file);
      this.msg.textContent = '';
      this.render();
    } catch (e) {
      this.msg.textContent = e.message;
    }
  }
}
