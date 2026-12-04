// Spielfigur in Ego-Perspektive: Laufen, Rennen, Springen, Kollision.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

export class Player {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;
    this.pos = world.spawn.clone();
    this.vel = new THREE.Vector3();
    this.onGround = false;
    this.radius = 0.3;
    this.height = 1.72;
    this.eye = 1.6;
    this.step = 0.3;        // so hoch kann man ohne Springen hochsteigen
    this.walkSpeed = 4.2;
    this.runSpeed = 7.5;
    this.jumpSpeed = 7.0;
    this.gravity = 22;
    this.bobPhase = 0;
    this.keys = {};
    this.jumpQueued = false;
    this._fwd = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._wish = new THREE.Vector3();

    addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'Space') { this.jumpQueued = true; e.preventDefault(); }
      if (e.code === 'KeyR') this.respawn();
    });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; });
    this.syncCamera(0);
  }

  respawn() {
    this.pos.copy(this.world.spawn);
    this.vel.set(0, 0, 0);
  }

  update(dt, active) {
    const k = active ? this.keys : {};
    const f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    const s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);

    this.camera.getWorldDirection(this._fwd);
    this._fwd.y = 0; this._fwd.normalize();
    this._right.crossVectors(this._fwd, UP);
    this._wish.set(0, 0, 0).addScaledVector(this._fwd, f).addScaledVector(this._right, s);
    if (this._wish.lengthSq() > 0) this._wish.normalize();
    const speed = k.ShiftLeft || k.ShiftRight ? this.runSpeed : this.walkSpeed;

    const accel = this.onGround ? 14 : 3;
    const a = Math.min(1, accel * dt);
    this.vel.x += (this._wish.x * speed - this.vel.x) * a;
    this.vel.z += (this._wish.z * speed - this.vel.z) * a;

    if (this.jumpQueued && active && this.onGround) {
      this.vel.y = this.jumpSpeed;
      this.onGround = false;
    }
    this.jumpQueued = false;
    this.vel.y -= this.gravity * dt;

    // horizontale Bewegung in kleinen Schritten (kein Durchtunneln von Wänden)
    const dist = Math.hypot(this.vel.x, this.vel.z) * dt;
    const steps = Math.max(1, Math.ceil(dist / 0.15));
    for (let i = 0; i < steps; i++) {
      this.pos.x += (this.vel.x * dt) / steps;
      this.pos.z += (this.vel.z * dt) / steps;
      this.collideHorizontal();
    }

    // vertikal
    const prevY = this.pos.y;
    const wasOnGround = this.onGround;
    this.pos.y += this.vel.y * dt;
    this.collideCeiling(prevY);
    const ground = this.groundHeight(Math.max(prevY, this.pos.y));
    if (this.pos.y <= ground) {
      this.pos.y = ground;
      if (this.vel.y < 0) this.vel.y = 0;
      this.onGround = true;
    } else if (wasOnGround && this.vel.y <= 0 && prevY - ground < 0.45) {
      // bergab am Boden kleben bleiben
      this.pos.y = ground; this.vel.y = 0; this.onGround = true;
    } else {
      this.onGround = false;
    }

    // Weltgrenze
    const B = this.world.bounds;
    this.pos.x = Math.max(-B, Math.min(B, this.pos.x));
    this.pos.z = Math.max(-B, Math.min(B, this.pos.z));
    if (this.pos.y < -50) this.respawn();

    const moving = this.onGround && Math.hypot(this.vel.x, this.vel.z) > 0.5;
    this.moving = moving;
    if (moving) this.bobPhase += dt * Math.hypot(this.vel.x, this.vel.z) * 2.2;
    this.syncCamera(moving ? 1 : 0);
  }

  syncCamera(bobAmount) {
    const bob = Math.sin(this.bobPhase) * 0.035 * bobAmount;
    this.camera.position.set(this.pos.x, this.pos.y + this.eye + bob, this.pos.z);
  }

  // Abstand Kreis (Spieler) zu Box in XZ
  _overlapXZ(b, r) {
    const cx = Math.max(b.minX, Math.min(this.pos.x, b.maxX));
    const cz = Math.max(b.minZ, Math.min(this.pos.z, b.maxZ));
    const dx = this.pos.x - cx, dz = this.pos.z - cz;
    return dx * dx + dz * dz < r * r;
  }

  collideHorizontal() {
    const r = this.radius, p = this.pos;
    for (const b of this.world.colliders) {
      if (b.maxY <= p.y + this.step || b.minY >= p.y + this.height) continue;
      const cx = Math.max(b.minX, Math.min(p.x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
      const dx = p.x - cx, dz = p.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-10) {
        const d = Math.sqrt(d2), push = (r - d) / d;
        p.x += dx * push; p.z += dz * push;
      } else {
        // Mittelpunkt steckt in der Box: kürzesten Weg hinaus
        const opts = [
          [b.minX - r - p.x, 0], [b.maxX + r - p.x, 0],
          [0, b.minZ - r - p.z], [0, b.maxZ + r - p.z],
        ].sort((m, n) => Math.abs(m[0] + m[1]) - Math.abs(n[0] + n[1]));
        p.x += opts[0][0]; p.z += opts[0][1];
      }
    }
  }

  collideCeiling(prevY) {
    if (this.vel.y <= 0) return;
    for (const b of this.world.colliders) {
      if (b.minY < prevY + this.height - 0.01) continue;
      if (this.pos.y + this.height <= b.minY) continue;
      if (!this._overlapXZ(b, this.radius * 0.9)) continue;
      this.pos.y = b.minY - this.height;
      this.vel.y = 0;
    }
  }

  groundHeight(fromY) {
    let g = this.world.heightAt(this.pos.x, this.pos.z);
    for (const b of this.world.colliders) {
      if (b.maxY <= g || b.maxY > fromY + this.step + 0.001) continue;
      if (this._overlapXZ(b, this.radius * 0.9)) g = b.maxY;
    }
    return g;
  }
}
