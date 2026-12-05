// Spielstände im Browser: mehrere Häuser, jedes mit eigenem Inventar und eigener Einrichtung.
// Verzeichnis (welche Stände es gibt, welcher gerade dran ist) und Inhalt liegen in getrennten Schlüsseln.
// Der alte Einzel-Spielstand (mein-zuhause-v1) wird beim ersten Start zu „Mein Haus“ kopiert und bleibt
// als Sicherung unverändert liegen.

const INDEX = 'mein-zuhause-spielstaende';
const PREFIX = 'mein-zuhause-stand-';
export const LEGACY_KEY = 'mein-zuhause-v1';
const FILE_TAG = 'mein-zuhause-spielstand';

function readJSON(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export class Saves {
  constructor() {
    const idx = readJSON(INDEX);
    this.index = idx && Array.isArray(idx.list) ? idx : null;
    if (!this.index) {
      // erster Start mit Spielständen: alten Stand übernehmen (falls vorhanden)
      this.index = { current: null, list: [] };
      const legacy = readJSON(LEGACY_KEY);
      const id = this.create('Mein Haus', legacy && legacy.units ? legacy : null);
      this.index.current = id;
      this.writeIndex();
    }
    if (!this.find(this.index.current)) {
      this.index.current = this.list()[0]?.id || this.create('Mein Haus');
      this.writeIndex();
    }
  }

  writeIndex() { writeJSON(INDEX, this.index); }
  find(id) { return this.index.list.find((s) => s.id === id) || null; }
  // zuletzt gespielte zuerst
  list() { return [...this.index.list].sort((a, b) => (b.played || 0) - (a.played || 0)); }
  get current() { return this.index.current; }
  currentMeta() { return this.find(this.index.current); }

  read(id) { return readJSON(PREFIX + id); }
  write(id, data) { return writeJSON(PREFIX + id, data); }

  // neuer Spielstand; ohne data beginnt er mit leerem Haus und Startausstattung
  create(name, data = null) {
    const id = newId(), now = Date.now();
    this.index.list.push({ id, name: this.uniqueName(name), created: now, played: now });
    if (data) this.write(id, data);
    this.writeIndex();
    return id;
  }
  uniqueName(name) {
    const base = (name || '').trim() || 'Neues Haus';
    let n = base, i = 2;
    while (this.index.list.some((s) => s.name === n)) n = `${base} (${i++})`;
    return n;
  }
  rename(id, name) {
    const s = this.find(id);
    if (!s || !name.trim() || name.trim() === s.name) return;
    s.name = this.uniqueName(name);
    this.writeIndex();
  }
  remove(id) {
    this.index.list = this.index.list.filter((s) => s.id !== id);
    try { localStorage.removeItem(PREFIX + id); } catch { /* egal */ }
    if (this.index.current === id) this.index.current = this.list()[0]?.id || this.create('Mein Haus');
    this.writeIndex();
  }
  select(id) {
    if (!this.find(id)) return;
    this.index.current = id;
    this.writeIndex();
  }
  touch(id) {
    const s = this.find(id);
    if (s) { s.played = Date.now(); this.writeIndex(); }
  }

  // kurze Beschreibung für die Liste
  summary(id) {
    const d = this.read(id);
    const objects = d?.placed?.length || 0, surfaces = Object.keys(d?.surfaces || {}).length;
    return { objects, surfaces, empty: !objects && !surfaces };
  }

  // ---------------------------------------------------------------- Datei-Sicherung
  exportFile(id) {
    const s = this.find(id);
    const data = this.read(id) || {};
    const blob = new Blob([JSON.stringify({ type: FILE_TAG, version: 1, name: s.name, saved: Date.now(), data })], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const day = new Date().toISOString().slice(0, 10);
    a.download = `${s.name.replace(/[^\wäöüÄÖÜß -]+/g, '').trim() || 'Spielstand'} ${day}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  // liefert die ID des neuen Spielstands; wirft bei kaputten Dateien einen Fehler mit deutscher Meldung
  async importFile(file) {
    let obj;
    try { obj = JSON.parse(await file.text()); } catch { throw new Error('Die Datei ist kein Spielstand.'); }
    // auch eine rohe Kopie des alten Speicherformats annehmen
    const data = obj?.type === FILE_TAG ? obj.data : obj;
    if (!data || typeof data !== 'object' || !data.units) throw new Error('Die Datei ist kein Spielstand.');
    const id = this.create(obj.name || file.name.replace(/\.json$/i, ''), data);
    if (!this.read(id)) { this.remove(id); throw new Error('Kein Platz im Browser-Speicher für diesen Spielstand.'); }
    return id;
  }
}
