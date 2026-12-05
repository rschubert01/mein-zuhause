import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { buildWorld } from './world.js';
import { Player } from './player.js';
import { createAvatar } from './avatar.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Interaction, restoreSurfaces } from './interaction.js';
import { InventoryUI } from './inventory.js';
import { SaveGame, GuestGame } from './savegame.js';
import { Actions } from './actions.js';
import { Saves } from './saves.js';
import { SavesUI } from './savesui.js';
import { Placement } from './placement.js';
import { setEnvironment } from './models.js';
import { initThumbs } from './objects.js';
import { Shop, ProductDialog } from './shop.js';
import { createEmployee, AskDialog } from './employee.js';
import { Guide } from './guide.js';
import { initPlantShop } from './plantshop.js';
import { Net, cleanCode } from './net.js';
import { RemotePlayers } from './remote.js';
import { MultiplayerUI } from './mpui.js';
import { Quality } from './quality.js';

const $ = (id) => document.getElementById(id);
const overlay = $('overlay');
const startBtn = $('start');
const loading = $('loading');
const hud = $('hud');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 3000);

// Kurz warten, damit „Lädt…“ angezeigt wird, bevor die Texturen erzeugt werden.
await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 30)));

// Umgebungs-Reflexionen für Metall, Glas, Spiegel und glänzende Möbel
const pmrem = new THREE.PMREMGenerator(renderer);
const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
setEnvironment(envMap);
initThumbs(renderer, envMap);

const world = buildWorld(scene);
// Grafikstufe (Pixeldichte, Schatten, ggf. 30 Bilder/s) – automatisch passend zum Gerät
const quality = new Quality(renderer, world.sun);
const gfxName = $('gfx-name');
quality.onChange = (q) => { gfxName.textContent = q.label(); };
quality.onChange(quality);
$('gfx-change').addEventListener('click', () => quality.cycle());
const player = new Player(camera, world);
const controls = new PointerLockControls(camera, document.body);
camera.lookAt(0, 1.6, 0);

// Spielfigur: in der Ego-Sicht unsichtbar, nur im Spiegel (und als Schatten) zu sehen
let avatar = await createAvatar();   // let: Gäste ziehen beim Beitreten ihr Outfit an
scene.add(avatar.root);
avatar.setHidden(true);
// Echte Spiegel zeigen die Spielfigur. Damit es nicht ruckelt, spiegelt immer nur EIN Spiegel wirklich:
// der nächste, den man von vorn sieht. Alle anderen zeigen statt des Spiegelbilds eine silbrig glänzende
// Fläche (fallback). Während der Spiegel zeichnet, ist die Figur sichtbar.
const mirrors = [];          // { r: Reflector, fb: Ersatzfläche }
const silver = new THREE.MeshStandardMaterial({ color: 0xc9d2d6, metalness: 1, roughness: 0.08, envMap, envMapIntensity: 1.2 });
function registerMirror(r, fallback = null) {
  let fb = fallback;
  if (!fb) {
    fb = new THREE.Mesh(r.geometry, silver);
    fb.position.copy(r.position); fb.quaternion.copy(r.quaternion); fb.scale.copy(r.scale);
    r.parent?.add(fb);
  }
  const render = r.onBeforeRender;
  r.onBeforeRender = function (...args) {
    avatar.setHidden(false);
    try { render.apply(this, args); } finally { avatar.setHidden(true); }
  };
  mirrors.push({ r, fb });
  r.visible = false; fb.visible = true;
}
const _mp = new THREE.Vector3(), _mn = new THREE.Vector3(), _mq = new THREE.Quaternion(), _frustum = new THREE.Frustum(), _pm = new THREE.Matrix4();
const _sphere = new THREE.Sphere(), _mv = new THREE.Vector3();
const inScene = (o) => { while (o.parent) o = o.parent; return o === scene; };
function pickMirror() {
  _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  _frustum.setFromProjectionMatrix(_pm);
  camera.getWorldDirection(_mv);
  let best = null, bestS = Infinity;
  for (let i = mirrors.length - 1; i >= 0; i--) {
    const m = mirrors[i];
    if (!inScene(m.r)) { mirrors.splice(i, 1); continue; }
    m.r.getWorldPosition(_mp);
    const d = _mp.distanceTo(camera.position);
    if (d > 10 || Math.abs(_mp.y - camera.position.y) > 2.4) continue;
    m.r.getWorldQuaternion(_mq);
    _mn.set(0, 0, 1).applyQuaternion(_mq);
    if (_mn.dot(_sphere.center.copy(camera.position).sub(_mp)) <= 0) continue;   // von hinten
    if (!m.r.geometry.boundingSphere) m.r.geometry.computeBoundingSphere();
    _sphere.copy(m.r.geometry.boundingSphere).applyMatrix4(m.r.matrixWorld);
    if (!_frustum.intersectsSphere(_sphere)) continue;
    // nah UND mittig im Blick gewinnt (ein Spiegel am Bildrand verliert gegen den, auf den man schaut)
    const cos = _mv.dot(_sphere.center.clone().sub(camera.position).normalize());
    const score = d * (1 + 2 * (1 - cos));
    if (score < bestS) { best = m; bestS = score; }
  }
  for (const m of mirrors) { m.r.visible = m === best; m.fb.visible = m !== best; }
}
registerMirror(world.mirror);

// Inventar + gespeicherter Spielstand. Mit ?raum=CODE ist man zu Gast: Haus und Inventar kommen von der Gastgeberin.
const roomCode = cleanCode(new URLSearchParams(location.search).get('raum'));
const guest = !!roomCode;
const saves = new Saves();
const game = guest ? new GuestGame() : new SaveGame(saves);
const inventory = game.inventory;
restoreSurfaces(world, game.house.surfaces);
const placement = new Placement(world, game.house, { scene, onMirror: registerMirror });
placement.restore();
// alle Änderungen an Haus und Inventar laufen über Aktionen (im Mehrspieler auch übers Netz)
const actions = new Actions({ game, placement, world });
// Mehrspieler: Figuren der anderen, Verbindung
const remotes = new RemotePlayers(scene);
const net = new Net({ game, actions, placement, world, remotes, hooks: {} });
// Spiegelwand im Baumarkt: auch dort sieht man sich im nächsten Spiegel
for (const m of world.store.mirrorSurfaces || []) placement.realMirrors(m, 512);
const invUI = new InventoryUI(inventory);

const ui = {
  target: $('target'), targetName: $('target-name'), targetHint: $('target-hint'),
  mode: $('mode'), modeTitle: $('mode-title'), modeInfo: $('mode-info'), modeLabel: $('mode-label'), modeNote: $('mode-note'),
  room: $('room'), toast: $('toast'), speech: $('speech'),
};

let toastTimer = 0;
function toast(text) {
  ui.toast.textContent = text;
  ui.toast.style.opacity = 1;
  toastTimer = 3.2;
}

// ---------------------------------------------------------------- Inventar öffnen / schließen
let uiMode = null;   // 'inventory', 'dialog' oder 'ask', solange ein Fenster offen ist

function openInventory(opts = {}) {
  uiMode = 'inventory';
  invUI.open({
    ...opts,
    onPick: (p, variant, key) => {
      closeInventory(true);
      if (opts.target) {
        // direkt auf die angeklickte Fläche legen, danach weiter verlegen
        interaction.layHere(opts.target, p).then((ok) => { if (ok) interaction.startWith(p, variant, key); });
      } else {
        interaction.startWith(p, variant, key);
      }
    },
    onClose: () => closeInventory(true),
  });
  hud.hidden = true;
  if (controls.isLocked) controls.unlock();
}

// Maus einfangen; falls der Browser das gerade ablehnt, Pausemenü zeigen (dort „Weiterspielen“)
function lockPointer() {
  try {
    const r = document.body.requestPointerLock();
    if (r && r.catch) r.catch(() => showPause());
  } catch { showPause(); }
}

function closeInventory(relock) {
  invUI.close();
  uiMode = null;
  if (relock) lockPointer();
  else showPause();
}

// Produktfenster im Baumarkt
const dialog = new ProductDialog(inventory, actions, toast);
function openDialog(p, variant = null) {
  if (guide.active && guide.active.p === p) guide.stop();   // angekommen und angeschaut
  uiMode = 'dialog';
  dialog.open(p, () => closeDialog(true), variant);
  hud.hidden = true;
  if (controls.isLocked) controls.unlock();
}
function closeDialog(relock) {
  dialog.close();
  uiMode = null;
  if (relock) lockPointer();
  else showPause();
}

function showPause() {
  overlay.hidden = false;
  hud.hidden = true;
  startBtn.textContent = 'Weiterspielen';
}

const interaction = new Interaction(camera, world, ui, inventory, placement, actions, { openInventory, toast });
// Sperren (wer hält gerade welches Möbel) gibt es nur, solange man zusammen spielt
interaction.locks = {
  holder: (uid) => (net.active && net.lockApi ? net.lockApi.holder(uid) : null),
  grab: async (uid) => (net.active && net.lockApi ? net.lockApi.grab(uid) : true),
  release: (uid) => { if (net.active && net.lockApi) net.lockApi.release(uid); },
};
// nach jeder Änderung (auch von anderen): Inventar-Fenster und Modus-Anzeige auffrischen
function othersChanged() {
  interaction.othersChanged();
  if (invUI.isOpen) invUI.render();
}
actions.onApplied((a) => { if (a.by !== actions.me || invUI.isOpen) othersChanged(); });

// Baumarkt: Angestellte Lena, Suchfenster und Wegweiser (Pfeile am Boden)
const employee = await createEmployee(scene, world, camera, ui);
const guide = new Guide(scene, world, { panel: $('guide'), title: $('guide-title'), info: $('guide-info') }, toast);
const ask = new AskDialog(world.store.where);
function openAsk() {
  uiMode = 'ask';
  ask.open((p, variant) => {
    closeAsk(true);
    const loc = guide.locate(p, variant);
    guide.start(p, player.pos, variant);
    employee.pointTo(loc.stand.y > 2.5 ? world.store.stairs.path[0] : loc.stand);
    const what = variant && p.variants.length > 1 ? `${p.name} in ${variant.name}` : p.name;
    employee.say(`${what}? Das findest du hier: ${loc.place}, ${loc.detail}.${loc.stand.y > 2.5 ? ' Die Treppe rauf!' : ''} Folge einfach den Pfeilen am Boden!`, 6);
  }, () => closeAsk(true));
  hud.hidden = true;
  if (controls.isLocked) controls.unlock();
}
function closeAsk(relock) {
  ask.close();
  uiMode = null;
  if (relock) lockPointer();
  else showPause();
}
addEventListener('mousedown', (e) => {
  if (e.button === 0 && controls.isLocked && employee.hovered && !interaction.mode) openAsk();
});

const shop = new Shop(camera, world, inventory, ui, { openDialog, busy: () => !!interaction.mode || employee.hovered });
// Pflanzenladen „Blattwerk“: Verkäuferin, Ware anvisieren, Pflanzenblatt neben dem Produktfenster
const plantshop = await initPlantShop({ scene, camera, world, ui, dialog, openDialog, busy: () => !!interaction.mode || !!uiMode });

addEventListener('keydown', (e) => {
  if (e.code === 'KeyI') {
    if (controls.isLocked) openInventory();
    else if (uiMode === 'inventory') closeInventory(true);
  }
  if (e.code === 'Escape' && uiMode === 'inventory') closeInventory(false);
  // X schließt Inventar und Produktfenster auch (nicht beim Tippen in der Suche)
  const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
  if (e.code === 'KeyX' && !typing && uiMode === 'inventory') { closeInventory(true); return; }
  if (e.code === 'KeyX' && !typing && uiMode === 'dialog') { closeDialog(true); return; }
  if (e.code === 'Escape' && uiMode === 'dialog') closeDialog(false);
  if (e.code === 'Enter' && uiMode === 'dialog') dialog.take();
  if (e.code === 'Escape' && uiMode === 'ask') closeAsk(false);
  if (e.code === 'KeyX' && controls.isLocked && guide.active && !interaction.mode) { guide.stop(); toast('Wegweiser beendet.'); }
});

loading.hidden = true;
const mpUI = new MultiplayerUI({
  net, saves, slot: game.slot,
  hooks: {
    toast,
    othersChanged,
    // Fenster schließen, Maus freigeben, Menü zeigen (z. B. Verbindung weg)
    pause: () => {
      if (uiMode === 'inventory') invUI.close();
      if (uiMode === 'dialog') dialog.close();
      if (uiMode === 'ask') ask.close();
      uiMode = null;
      interaction.exitMode();
      if (controls.isLocked) controls.unlock();
      showPause();
    },
    // eigene Figur (Spiegel, Schatten) im gewählten Outfit
    onOutfit: async (outfit) => {
      const next = await createAvatar({ outfit });
      next.setHidden(true);
      scene.remove(avatar.root);
      scene.add(next.root);
      avatar = next;
    },
    started: () => { startBtn.hidden = false; startBtn.textContent = 'Losspielen'; },
  },
});
let savesUI = null;
if (guest) {
  mpUI.initGuest(roomCode);
} else {
  startBtn.hidden = false;
  savesUI = new SavesUI(saves, game.slot);
  mpUI.initHost();
}

startBtn.addEventListener('click', () => lockPointer());
controls.addEventListener('lock', () => {
  overlay.hidden = true; hud.hidden = false;
  if (game.rebuilt) { game.rebuilt = false; game.save(); toast('Dein Haus wurde umgebaut – alles, was aufgestellt oder verlegt war, liegt wieder im Inventar.'); toastTimer = 7; }
});
controls.addEventListener('unlock', () => { if (!uiMode) showPause(); });
document.addEventListener('pointerlockerror', () => { if (!uiMode) showPause(); });

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------------------------------------------------------------- Spielschleife
const fwd = new THREE.Vector3();
let currentRoom = null, roomTimer = 0;
const clock = new THREE.Clock();
renderer.setAnimationLoop((now) => {
  if (!quality.shouldRender(now)) return;      // Stufe „Niedrig“: gleichmäßig 30 Bilder/s
  const real = clock.getDelta();
  const dt = Math.min(real, 0.05);
  player.update(dt, controls.isLocked);
  const others = remotes.positions();
  world.update(dt, camera, player.pos, others);

  camera.getWorldDirection(fwd);
  const yaw = Math.atan2(-fwd.x, -fwd.z);
  avatar.update(dt, player.pos, yaw, player.bobPhase, player.moving);
  remotes.update(dt, camera.position);
  net.tick(player.pos, yaw);
  interaction.update(dt, controls.isLocked);
  placement.update(dt, player.pos, others);
  employee.update(dt, controls.isLocked && !interaction.mode, player.pos);
  shop.update(dt, controls.isLocked && !employee.hovered);
  guide.update(dt, player.pos);
  plantshop.update(dt, controls.isLocked && !interaction.mode, player.pos);

  // Raumname kurz einblenden, wenn man einen Raum betritt
  const room = world.roomAt(player.pos.x, player.pos.z, player.pos.y) || world.store.placeAt(player.pos.x, player.pos.z, player.pos.y) || world.roomAtCity(player.pos.x, player.pos.z);
  if (room !== currentRoom) {
    currentRoom = room;
    if (room) { ui.room.textContent = room; roomTimer = 2.5; }
  }
  roomTimer -= dt;
  ui.room.style.opacity = room && roomTimer > 0 ? Math.min(1, roomTimer) : 0;

  toastTimer -= dt;
  if (toastTimer < 0.6) ui.toast.style.opacity = Math.max(0, toastTimer / 0.6);

  quality.update(real, controls.isLocked);
  camera.updateMatrixWorld();
  pickMirror();
  renderer.render(scene, camera);
});

// für Tests/Debugging
window.game = { quality, saves, savesUI, game, actions, net, remotes, mpUI, scene, camera, player, world, renderer, get avatar() { return avatar; }, interaction, inventory, invUI, placement, shop, dialog, openInventory, closeInventory, openDialog, employee, guide, ask, openAsk, mirrors, plantshop };
