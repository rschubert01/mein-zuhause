// Figuren der anderen Personen im Spiel: Position kommt übers Netz (ca. 12× pro Sekunde) und wird weich
// nachgeführt; der Gang wird aus der Geschwindigkeit berechnet. Über dem Kopf schwebt der Name.
import * as THREE from 'three';
import { createAvatar } from './avatar.js';
import { outfitById } from './outfits.js';

function nameTag(name) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 112;
  const g = c.getContext('2d');
  g.font = '600 64px "Cormorant Garamond", Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(500, g.measureText(name).width + 56);
  g.fillStyle = 'rgba(18, 12, 22, 0.72)';
  g.beginPath(); g.roundRect((512 - w) / 2, 14, w, 84, 42); g.fill();
  g.strokeStyle = 'rgba(205, 170, 255, 0.55)'; g.lineWidth = 3; g.stroke();
  g.shadowColor = 'rgba(255, 100, 210, 0.9)'; g.shadowBlur = 12;
  g.fillStyle = '#ffe3f4';
  g.fillText(name, 256, 58, 470);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(0.9, 0.2, 1);
  s.position.y = 1.98;
  s.renderOrder = 2;
  return s;
}

const _v = new THREE.Vector3();

export class RemotePlayers {
  constructor(scene) {
    this.scene = scene;
    this.players = new Map();   // Peer-ID → { info, avatar, tag, pos, target, yaw, tyaw, phase }
  }

  // info: { name, outfit } – outfit null = Originallook (Gastgeberin)
  async set(peerId, info) {
    let p = this.players.get(peerId);
    if (p && p.info.name === info.name && p.info.outfit === info.outfit) return;
    if (p) this.remove(peerId);
    p = { info, avatar: null, tag: null, pos: null, target: null, yaw: 0, tyaw: 0, phase: 0, gone: false };
    this.players.set(peerId, p);
    const avatar = await createAvatar({ outfit: outfitById(info.outfit) });
    if (p.gone) return;
    p.avatar = avatar;
    p.tag = nameTag(info.name);
    avatar.root.add(p.tag);
    avatar.root.visible = !!p.target;
    this.scene.add(avatar.root);
  }

  remove(peerId) {
    const p = this.players.get(peerId);
    if (!p) return;
    p.gone = true;
    if (p.avatar) {
      p.avatar.root.removeFromParent();
      p.tag.material.map.dispose(); p.tag.material.dispose();
    }
    this.players.delete(peerId);
  }

  clear() { for (const id of [...this.players.keys()]) this.remove(id); }

  // d: { x, y, z, yaw }
  pose(peerId, d) {
    const p = this.players.get(peerId);
    if (!p) return;
    p.target = (p.target || new THREE.Vector3()).set(d.x, d.y, d.z);
    p.tyaw = d.yaw;
    // erster Wert oder großer Sprung (R = zurück zum Start): sofort hin
    if (!p.pos || p.pos.distanceTo(p.target) > 6) { p.pos = p.target.clone(); p.yaw = d.yaw; }
    if (p.avatar) p.avatar.root.visible = true;
  }

  // cam: Kameraposition – weit entfernte Figuren gar nicht erst zeichnen (spart Leistung)
  update(dt, cam = null) {
    const k = 1 - Math.exp(-dt * 10);
    for (const p of this.players.values()) {
      if (!p.avatar || !p.pos) continue;
      const far = cam && p.target.distanceTo(cam) > 45;
      p.avatar.root.visible = !far;
      if (far) { p.pos.copy(p.target); p.yaw = p.tyaw; continue; }
      _v.copy(p.pos);
      p.pos.lerp(p.target, k);
      let dy = p.tyaw - p.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      p.yaw += dy * k;
      const speed = Math.hypot(p.pos.x - _v.x, p.pos.z - _v.z) / Math.max(dt, 1e-4);
      const moving = speed > 0.4;
      if (moving) p.phase += dt * speed * 2.2;
      p.avatar.update(dt, p.pos, p.yaw, p.phase, moving);
    }
  }

  // Positionen aller sichtbaren Figuren (z. B. damit Türen auch für sie aufgehen)
  positions() {
    const out = [];
    for (const p of this.players.values()) if (p.pos) out.push(p.pos);
    return out;
  }
  names() { return [...this.players.values()].map((p) => p.info.name); }
}
