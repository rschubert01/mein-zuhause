// Angestellte an der Info-Theke im Möbelhaus „Heimelig“: begrüßt, hört zu (Suchfenster) und zeigt den Weg.
import * as THREE from 'three';
import { createFigure, handPose, standNarrow } from './avatar.js';
import { PRODUCTS } from './products.js';
import { thumbOf } from './inventory.js';

const NAME = 'Lena';
const CENTER = new THREE.Vector2(0, 0);

export async function createEmployee(scene, world, camera, ui) {
  const store = world.store;
  // gleiches realistisches Modell wie die Spielfigur, aber brünett und im roten Heimelig-Shirt
  const fig = await createFigure({ tint: { Tshirt: 0xc8352a, Hair: 0x8a5a36, Jeans: 0x3b4a63 } });
  const { root, pose } = fig;
  standNarrow(fig);
  root.position.copy(store.desk);
  scene.add(root);

  // Trefferzone zum Anklicken (das Modell selbst wäre zu teuer für Raycasts)
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.8, 12), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(store.desk.x, store.desk.y + 0.9, store.desk.z);
  scene.add(hit);
  const raycaster = new THREE.Raycaster();
  raycaster.far = 6;

  const bubble = ui.speech;
  const head = new THREE.Vector3(), proj = new THREE.Vector3();
  let yaw = 0, t = 0, greeted = false, sayTimer = 0, waveTimer = 0, pointTimer = 0, pointYaw = 0;

  function say(text, seconds = 4) {
    bubble.textContent = text;
    sayTimer = seconds;
  }
  function pointTo(target) {
    const d = target.clone().sub(store.desk);
    pointYaw = Math.atan2(-d.x, -d.z);
    pointTimer = 3.5;
  }

  const api = {
    root, hovered: false, name: NAME, say, pointTo, pose,
    update(dt, active, playerPos) {
      t += dt;
      const dx = playerPos.x - store.desk.x, dz = playerPos.z - store.desk.z, dist = Math.hypot(dx, dz);
      root.visible = dist < 120;
      if (!root.visible) { api.hovered = false; bubble.hidden = true; return; }

      // Blickrichtung: beim Zeigen zum Ziel, sonst zur Spielerin (wenn sie in der Nähe ist)
      let want = yaw;
      if (pointTimer > 0) want = pointYaw;
      else if (dist < 14) want = Math.atan2(-dx, -dz);
      let diff = want - yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      yaw += diff * Math.min(1, dt * 4);
      root.rotation.y = yaw;

      // Begrüßung, wenn man auf sie zukommt
      if (dist < 7 && !greeted && playerPos.y < 2) { greeted = true; waveTimer = 2.2; say(`Hallo! Ich bin ${NAME} – willkommen im Möbelhaus Heimelig! Suchst du etwas? Sprich mich einfach an!`, 5); }
      if (dist > 20) greeted = false;

      // Haltung: Arme locker, beim Winken / Zeigen der rechte Arm
      const breathe = Math.sin(t * 1.6) * 0.012;
      pose('upperarm_l', -0.36, 0, -0.73);
      pose('lowerarm_l', 0, 0, 0);
      handPose(pose, 'l');
      handPose(pose, 'r', waveTimer > 0 ? 'open' : pointTimer > 0 ? 'point' : 'relax');
      if (waveTimer > 0) {
        pose('upperarm_r', 0, 0, -0.55);
        pose('lowerarm_r', 0, 0, -1.35 + Math.sin(t * 9) * 0.3);
      } else if (pointTimer > 0) {
        pose('upperarm_r', 1.25, 0, 0.35);
        pose('lowerarm_r', 0, 0, 0);
      } else {
        pose('upperarm_r', -0.36, 0, 0.73);
        pose('lowerarm_r', 0, 0, 0);
      }
      pose('spine_02', breathe, 0, 0);
      pose('neck_01', -breathe * 0.5 + Math.sin(t * 0.7) * 0.03, Math.sin(t * 0.43) * 0.08, 0);
      waveTimer -= dt; pointTimer -= dt; sayTimer -= dt;

      // Sprechblase über dem Kopf
      head.set(store.desk.x, store.desk.y + 1.95, store.desk.z);
      proj.copy(head).project(camera);
      const visible = sayTimer > 0 && dist < 25 && Math.abs(playerPos.y - store.desk.y) < 2 && proj.z < 1 && Math.abs(proj.x) < 1.1 && Math.abs(proj.y) < 1.1;
      bubble.hidden = !visible;
      if (visible) {
        bubble.style.left = `${(proj.x * 0.5 + 0.5) * innerWidth}px`;
        bubble.style.top = `${(-proj.y * 0.5 + 0.5) * innerHeight}px`;
      }

      // Anvisieren
      api.hovered = false;
      if (!active || dist > 6) return;
      raycaster.setFromCamera(CENTER, camera);
      if (raycaster.intersectObject(hit, false).length) {
        api.hovered = true;
        ui.target.hidden = false;
        ui.targetName.textContent = `${NAME} · Mitarbeiterin`;
        ui.targetHint.textContent = 'Linksklick: nach einem Artikel fragen';
      }
    },
  };
  return api;
}

// ---------------------------------------------------------------- Suchfenster („Was suchst du?“)
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
// ein paar Wörter, die im Laden anders heißen
const SYNONYMS = {
  rosa: ['rosa', '=rose', 'pink', 'altrosa', 'blush', 'puder', 'flamingo'],
  pink: ['pink', 'rosa', '=rose', 'altrosa'],
  grun: ['grun', 'salbei', 'smaragd', 'oliv', 'mint', 'tanne', 'flaschengrun', 'jade'],
  blau: ['blau', 'navy', 'petrol', 'taube', 'himmel', 'marine'],
  rot: ['rot', 'bordeaux', 'weinrot', 'kirsch', 'terrakotta'],
  lila: ['lila', 'flieder', 'lavendel', 'violett', 'mauve', 'aubergine'],
  braun: ['braun', 'nuss', 'walnuss', 'eiche', 'cognac', 'mokka', 'karamell'],
  gold: ['gold', 'messing'],
  boden: ['boden', 'dielen', 'parkett', 'laminat', 'fliesen', 'teppichboden'],
  tapete: ['tapete', 'tapeten'],
  farbe: ['farbe', 'wandfarbe'],
  lampe: ['lampe', 'leuchte', 'licht'],
  vorhang: ['vorhang', 'vorhange', 'gardine', 'gardinen'],
  gardine: ['gardine', 'gardinen', 'vorhang'],
  blumen: ['blumen', 'blume', 'floral', 'rosen', 'tulpen'],
  sofa: ['sofa', 'couch', 'chesterfield'],
  couch: ['couch', 'sofa'],
  schrank: ['schrank', 'kleiderschrank', 'vitrine', 'kommode', 'sideboard'],
  tisch: ['tisch', 'couchtisch', 'esstisch', 'beistelltisch', 'schreibtisch', 'konsole'],
  stuhl: ['stuhl', 'sessel', 'stuhle'],
  // „tur“ allein träfe auch „natur“ → über Kategorie/Unterkategorie „Türen“/„Innentüren“ suchen
  tur: ['turen', 'innentur'],
  tuer: ['turen', 'innentur'],
  turen: ['turen', 'innentur'],
  tueren: ['turen', 'innentur'],
  zimmertur: ['turen', 'innentur'],
  zimmerturen: ['turen', 'innentur'],
  innentur: ['turen', 'innentur'],
};

const has = (text, alt) => (alt[0] === '=' ? text.split(/[^a-z0-9]+/).includes(alt.slice(1)) : text.includes(alt));

function haystack(p, where) {
  const loc = where.get(p.id);
  const kind = p.kind === 'floor' ? 'boden bodenbelag' : p.kind === 'wall' ? 'wand wande' : '';
  return norm([p.name, p.sub, p.cat, ...(p.style || []), ...(p.variants || []).map((v) => v.name), loc ? loc.place : '', kind].join(' '));
}

export function searchProducts(query, where) {
  const words = norm(query).split(/[\s,]+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const res = [];
  for (const p of PRODUCTS) {
    const hay = haystack(p, where), name = norm(p.name), base = norm(`${p.name} ${p.sub}`);
    let score = 0, ok = true, variant = null;
    for (const w of words) {
      const alts = SYNONYMS[w] || [w];
      if (!alts.some((a) => has(hay, a))) { ok = false; break; }
      score += alts.some((a) => has(name, a)) ? 3 : 1;
      // „auch in …“ nur, wenn das Wort eine Farbe/Ausführung meint, nicht den Artikel selbst
      if (!variant && p.variants && p.variants.length > 1 && !alts.some((a) => has(base, a))) {
        variant = p.variants.find((v) => alts.some((a) => has(norm(v.name), a))) || null;
      }
    }
    if (ok) res.push({ p, score, variant });
  }
  return res.sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name, 'de'));
}

export class AskDialog {
  constructor(where) {
    this.where = where;
    this.el = document.getElementById('ask');
    this.input = document.getElementById('ask-input');
    this.list = document.getElementById('ask-results');
    this.reply = document.getElementById('ask-reply');
    this.isOpen = false;
    this.input.addEventListener('input', () => this.render());
    this.input.addEventListener('keydown', (e) => {
      e.stopPropagation();                         // Tippen soll das Spiel nicht steuern
      if (e.code === 'Enter' && this.results?.length) this.pick(this.results[0].p, this.results[0].variant);
      if (e.code === 'Escape') this.onClose?.();
    });
    document.getElementById('ask-close').addEventListener('click', () => this.onClose?.());
    for (const b of document.querySelectorAll('#ask-chips button')) {
      b.addEventListener('click', () => { this.input.value = b.textContent; this.render(); this.input.focus(); });
    }
    this.observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const img = e.target;
        this.observer.unobserve(img);
        const r = this.results?.find((x) => x.p.id === img.dataset.id);
        if (r) img.src = thumbOf(r.p, r.variant || (r.p.variants ? r.p.variants[0] : null));
      }
    }, { root: this.list });
  }

  open(onPick, onClose) {
    dispatchEvent(new Event('bauwelt:ask'));      // ein alter Wegweiser verschwindet, sobald man neu fragt
    this.onPick = onPick;
    this.onClose = onClose;
    this.el.hidden = false;
    this.isOpen = true;
    this.input.value = '';
    this.render();
    setTimeout(() => this.input.focus(), 0);
  }

  close() { this.isOpen = false; this.el.hidden = true; this.input.blur(); }

  render() {
    const q = this.input.value.trim();
    this.observer.disconnect();
    this.list.innerHTML = '';
    if (!q) {
      this.results = [];
      this.reply.textContent = 'Hallo! Was suchst du denn? Sag mir einfach, was du brauchst – ich zeig dir den Weg.';
      return;
    }
    this.results = searchProducts(q, this.where);
    const n = this.results.length;
    this.reply.textContent = n === 0
      ? `Hmm, „${q}“ haben wir leider nicht. Versuch es mal mit einem anderen Wort, z. B. „Samt“, „Marmor“ oder „Vase“.`
      : n === 1 ? 'Das haben wir! Klick drauf, dann bring ich dich hin.'
        : `Da hab ich ${n} Sachen für dich. Klick auf einen Artikel, dann zeig ich dir den Weg.`;
    for (const r of this.results.slice(0, 80)) {
      const { p, variant } = r;
      const loc = (variant && this.where.get(`${p.id}:${variant.id}`)) || this.where.get(p.id);
      const row = document.createElement('button');
      row.className = 'ask-row';
      const img = document.createElement('img');
      img.dataset.id = p.id;
      img.alt = '';
      const txt = document.createElement('div');
      txt.className = 'ask-text';
      const extra = variant ? ` · auch in ${variant.name}` : p.variants && p.variants.length > 1 ? ` · ${p.variants.length} Farben` : '';
      txt.innerHTML = `<div class="ask-name"></div><div class="ask-sub"></div><div class="ask-loc"></div>`;
      txt.children[0].textContent = p.name;
      txt.children[1].textContent = `${p.cat} · ${p.sub}${extra}`;
      txt.children[2].textContent = loc ? `${loc.place} – ${loc.detail}` : 'Gerade nicht im Laden';
      const go = document.createElement('span');
      go.className = 'ask-go';
      go.textContent = loc ? 'Hinbringen →' : '';
      row.append(img, txt, go);
      row.disabled = !loc;
      row.addEventListener('click', () => this.pick(p, variant));
      this.list.append(row);
      this.observer.observe(img);
    }
  }

  pick(p, variant = null) {
    if (!this.where.get(p.id)) return;
    this.onPick?.(p, variant);
  }
}
