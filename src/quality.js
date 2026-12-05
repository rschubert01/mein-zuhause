// Grafikstufen für schwächere Laptops. „Automatisch“ misst beim Spielen die Bildrate und schaltet bei Bedarf
// eine Stufe herunter (nie wieder hoch, damit es nicht hin und her springt; die Stufe wird für den nächsten
// Start gemerkt). Teuer sind vor allem: Pixelanzahl, die Schattenkarte (ganze Szene ein zweites Mal zeichnen)
// und weiche Schatten.
import * as THREE from 'three';

export const LEVELS = {
  hoch: { name: 'Hoch', ratio: 2, shadowSize: 2048, soft: true, shadowEvery: 1, fps: 0 },
  mittel: { name: 'Mittel', ratio: 1.25, shadowSize: 2048, soft: false, shadowEvery: 2, fps: 0 },
  niedrig: { name: 'Niedrig', ratio: 1, shadowSize: 1024, soft: false, shadowEvery: 3, fps: 30 },
};
const ORDER = ['hoch', 'mittel', 'niedrig'];
const KEY = 'mein-zuhause-grafik';   // { mode: 'auto' | Stufe, auto: zuletzt automatisch gewählte Stufe }

function load() {
  try { return { mode: 'auto', auto: 'hoch', ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { mode: 'auto', auto: 'hoch' }; }
}

export class Quality {
  constructor(renderer, sun) {
    this.renderer = renderer;
    this.sun = sun;
    this.state = load();
    if (!LEVELS[this.state.auto]) this.state.auto = 'hoch';
    if (this.state.mode !== 'auto' && !LEVELS[this.state.mode]) this.state.mode = 'auto';
    this.frame = 0;
    this.samples = [];
    this.cooldown = 4;            // Sekunden ohne Messung (Laden, Stufenwechsel)
    this.lastFrame = 0;
    this.lastSun = new THREE.Vector3(Infinity, 0, 0);
    this.onChange = null;
    renderer.shadowMap.autoUpdate = false;
    this.apply();
  }

  get level() { return this.state.mode === 'auto' ? this.state.auto : this.state.mode; }
  get settings() { return LEVELS[this.level]; }
  label() {
    return this.state.mode === 'auto' ? `Automatisch (${LEVELS[this.state.auto].name})` : LEVELS[this.state.mode].name;
  }

  save() { try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch { /* egal */ } }

  // Automatisch → Hoch → Mittel → Niedrig → Automatisch
  cycle() {
    const modes = ['auto', ...ORDER];
    this.state.mode = modes[(modes.indexOf(this.state.mode) + 1) % modes.length];
    if (this.state.mode === 'auto') this.state.auto = 'hoch';   // neu messen
    this.save();
    this.apply();
  }

  apply() {
    const s = this.settings, r = this.renderer;
    r.setPixelRatio(Math.min(devicePixelRatio, s.ratio));
    r.setSize(innerWidth, innerHeight);
    const type = s.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    if (r.shadowMap.type !== type) r.shadowMap.type = type;
    if (this.sun.shadow.mapSize.x !== s.shadowSize) {
      this.sun.shadow.mapSize.set(s.shadowSize, s.shadowSize);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    r.shadowMap.needsUpdate = true;
    this.samples = [];
    this.cooldown = 4;
    this.onChange?.(this);
  }

  // Zu Beginn jedes Bildes: false = dieses Bild auslassen (Begrenzung auf 30 Bilder/s)
  shouldRender(now) {
    const fps = this.settings.fps;
    if (fps && now - this.lastFrame < 1000 / fps - 3) return false;
    this.lastFrame = now;
    return true;
  }

  // Nach der Spiellogik, vor dem Zeichnen. dt: echte Zeit seit dem letzten Bild (s), playing: Maus gefangen
  update(dt, playing) {
    this.frame++;
    // Schattenkarte nur jedes n-te Bild neu zeichnen, außer die Sonne ist mitgewandert
    const moved = !this.sun.target.position.equals(this.lastSun);
    if (moved) this.lastSun.copy(this.sun.target.position);
    if (moved || this.frame % this.settings.shadowEvery === 0) this.renderer.shadowMap.needsUpdate = true;

    if (this.state.mode !== 'auto' || !playing || document.hidden) return;
    if (this.cooldown > 0) { this.cooldown -= dt; return; }
    this.samples.push(dt);
    if (this.samples.length < 90) return;
    // Mittel der letzten ~90 Bilder; bei 30er-Begrenzung zählt die Zielrate 30
    const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
    this.samples = [];
    const target = this.settings.fps || 60;
    if (1 / avg < target * 0.68) {
      const i = ORDER.indexOf(this.state.auto);
      if (i < ORDER.length - 1) {
        this.state.auto = ORDER[i + 1];
        this.save();
        this.apply();
      }
    }
  }
}
