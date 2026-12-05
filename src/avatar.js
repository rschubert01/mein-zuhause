// Spielfigur: realistisches 3D-Modell (MakeHuman/MPFB, siehe assets/avatar/CREDITS.md) mit Skelett.
// In der Ego-Sicht unsichtbar, im Spiegel und als Schatten sichtbar. Die Bewegung wird im Code erzeugt.
// createFigure() wird auch für andere Personen (z. B. die Angestellte im Baumarkt) verwendet.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { applyOutfit } from './outfits.js';

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();

// Lädt das Menschenmodell; tint färbt einzelne Teile um (Teilnamen: Tshirt, Jeans, Hair, Shoes …).
// Jeder Aufruf liefert eigene Materialien, Umfärben betrifft also nur diese Figur.
export async function createFigure({ tint = {} } = {}) {
  const gltf = await new GLTFLoader().loadAsync('assets/avatar/woman.glb');
  const root = new THREE.Group();
  const model = gltf.scene;
  model.rotation.y = Math.PI;          // Modell schaut nach +z, Figur nach -z
  root.add(model);

  const mats = new Set();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;           // Skinning verschiebt die Hülle
    for (const m of [].concat(o.material)) {
      mats.add(m);
      if (m.name === 'Hair' || o.name === 'Hair') m.alphaToCoverage = true;
      const part = Object.keys(tint).find((k) => o.name.startsWith(k) || m.name.startsWith(k));
      if (part) m.color.set(tint[part]);
    }
  });

  // Knochen + Ruhestellung merken; pose() dreht relativ zur Ruhestellung (A-Pose) um die eigenen
  // Knochenachsen. Zusätzlich die Ruhe-Ausrichtung im Modellraum (w), damit poseM() um Achsen der
  // Figur drehen kann: x = Querachse (positiv: Bein/Arm nach hinten, Fußspitze nach unten),
  // y = Hochachse, z = Blickrichtung.
  const bones = {};
  model.updateMatrixWorld(true);
  const inv = model.getWorldQuaternion(new THREE.Quaternion()).invert();
  model.traverse((o) => {
    if (o.isBone) bones[o.name] = { bone: o, rest: o.quaternion.clone(), w: o.getWorldQuaternion(new THREE.Quaternion()).premultiply(inv) };
  });
  const pose = (name, x = 0, y = 0, z = 0) => {
    const b = bones[name];
    if (!b) return;
    _q.setFromEuler(_e.set(x, y, z));
    b.bone.quaternion.copy(b.rest).multiply(_q);
  };
  // Erst (lx, ly, lz) um die eigenen Achsen wie pose(), danach um (mx, my, mz) im Modellraum drehen
  const poseM = (name, mx = 0, my = 0, mz = 0, lx = 0, ly = 0, lz = 0) => {
    const b = bones[name];
    if (!b) return;
    _q.setFromEuler(_e.set(mx, my, mz));
    _q.premultiply(_q2.copy(b.w).invert()).multiply(b.w);          // w⁻¹ · q · w
    b.bone.quaternion.copy(b.rest).multiply(_q).multiply(_q2.setFromEuler(_e.set(lx, ly, lz)));
  };
  return { root, model, bones, pose, poseM, mats };
}

// Hand- und Fingerhaltung. Achsen (für beide Seiten gleich): x krümmt die Finger zur Handfläche,
// z spreizt (links gespiegelt). mode: 'relax' = locker hängend, Finger leicht gebeugt und beieinander,
// Daumen an den Zeigefinger angelegt; 'open' = Ruhestellung (z. B. Winken); 'point' = Zeigefinger gestreckt.
// Das Handgelenk wird nur bei 'relax' abgewinkelt (Hand hängt sonst nach vorn statt nach unten).
// Beine näher zusammen (Bogenmaß): im Stand / zusätzlich beim Gehen; LEG_SIGN: Drehrichtung „nach innen“
const LEG_IN = 0.09, LEG_IN_WALK = 0.04, LEG_SIGN = -1;
const FINGERS = { index: [0.3, 0.25], middle: [0.32, 0.02], ring: [0.36, -0.15], pinky: [0.4, -0.38] };
export function handPose(pose, side, mode = 'relax') {
  const m = side === 'l' ? -1 : 1, open = mode === 'open';
  const relax = mode === 'relax';
  pose('hand_' + side, relax ? -0.35 : 0, 0, relax ? 0.15 * m : 0);
  for (const f in FINGERS) {
    let [c, sp] = open ? [0, 0] : FINGERS[f];
    if (mode === 'point') { if (f === 'index') c = 0.05; else c += 0.5; }
    pose(`${f}_01_${side}`, c, 0, sp * m);
    pose(`${f}_02_${side}`, c * 1.4, 0, 0);
    pose(`${f}_03_${side}`, c, 0, 0);
  }
  pose('thumb_01_' + side, open ? 0 : 0.8, 0, open ? 0 : 0.45 * m);
  pose('thumb_02_' + side, open ? 0 : 0.2, 0, 0);
  pose('thumb_03_' + side, open ? 0 : 0.2, 0, 0);
}
// Stehende Figuren (Lena, Flora): Beine wie bei der Spielfigur unter die Hüfte
export function standNarrow(fig) {
  for (const [side, m] of [['l', LEG_SIGN], ['r', -LEG_SIGN]]) {
    fig.poseM('thigh_' + side, 0, 0, LEG_IN * m);
    fig.poseM('foot_' + side, 0, 0, -LEG_IN * m);
  }
  fig.model.position.y = (1 - Math.cos(LEG_IN)) * 0.81;
}
export function relaxHands(pose) { handPose(pose, 'l'); handPose(pose, 'r'); }

// outfit (outfits.js): für Mitspielerinnen; ohne Outfit die eigene Figur im Originallook
export async function createAvatar({ outfit = null } = {}) {
  const { root, model, bones, pose, poseM, mats } = await createFigure();
  if (outfit) for (const m of applyOutfit(model, outfit)) mats.add(m);
  relaxHands(pose);                    // Hände bleiben dauerhaft locker

  let swing = 0, t = 0;
  // phase: player.bobPhase (2.2 rad pro Meter); eine volle Periode = ein Doppelschritt
  function update(dt, pos, yaw, phase, moving) {
    root.position.copy(pos);
    root.rotation.y = yaw;
    t += dt;
    swing += ((moving ? 1 : 0) - swing) * Math.min(1, dt * 7);
    const k = swing, s = Math.sin(phase);
    const breathe = Math.sin(t * 1.6) * 0.012;
    // Beine: Oberschenkel schwingt vor (−) und zurück (+), links vorn bei s > 0
    leg('l', phase, k);
    leg('r', phase + Math.PI, k);
    // gespreizte Beine sind kürzer: Körper so weit absenken, dass der Standfuß den Boden berührt
    // (nach innen gedrehte Beine sind ein paar Millimeter kürzer → wieder anheben)
    model.position.y = -(1 - Math.cos(0.42 * s * k)) * 0.85 + (1 - Math.cos(LEG_IN + LEG_IN_WALK * k)) * 0.81;
    // Becken dreht mit dem vorderen Bein mit, Oberkörper gegengleich; leichtes Auf und Ab im Rhythmus
    poseM('pelvis', 0, -s * 0.09 * k, 0);
    poseM('spine_01', 0, s * 0.04 * k, 0);
    poseM('spine_02', breathe + 0.03 * k, s * 0.05 * k, 0);
    poseM('spine_03', 0, s * 0.04 * k, 0);
    pose('neck_01', -breathe * 0.5, 0, 0);
    // Arme aus der A-Pose an die Körperseiten, beim Gehen gegengleich zu den Beinen vor/zurück
    for (const [side, m, a] of [['l', -1, s], ['r', 1, -s]]) {
      poseM('upperarm_' + side, a * 0.38 * k, 0, 0, -0.36, 0, 0.73 * m);
      poseM('lowerarm_' + side, -(0.12 + Math.max(0, -a) * 0.3) * k, 0, 0);
    }
  }
  // Ein Bein im Gangzyklus p (p = π/2: Bein ganz vorn, Ferse setzt auf; p = −π/2: ganz hinten, Zehen lösen sich).
  // Die Ruhestellung steht leicht gespreizt: Oberschenkel nach innen drehen (Füße unter die Hüfte), beim Gehen
  // noch etwas mehr (Füße fast auf einer Linie); der Fuß dreht zurück, damit die Sohle flach bleibt.
  function leg(side, p, k) {
    const add = (LEG_IN + LEG_IN_WALK * k) * (side === 'l' ? LEG_SIGN : -LEG_SIGN);
    const sp = Math.sin(p);
    const hip = -sp * 0.42 * k;                                         // Oberschenkel vor/zurück
    const cs = Math.max(0, Math.cos(p + 0.15));
    const knee = (0.06 + 0.75 * cs * cs) * k;                           // Knie beugt nur nach hinten
    // Fuß: in der Standphase flach auf dem Boden, beim Aufsetzen Spitze hoch, beim Abdrücken Spitze runter
    const foot = -Math.max(0, -Math.cos(p)) * (hip + knee);
    poseM('thigh_' + side, hip, 0, add);
    poseM('calf_' + side, knee, 0, 0);
    poseM('foot_' + side, foot, 0, -add);
  }

  // In der Ego-Sicht nicht zeichnen (aber Schatten werfen): nur Farbe/Tiefe abschalten.
  function setHidden(hidden) {
    for (const m of mats) { m.colorWrite = !hidden; m.depthWrite = !hidden; }
  }

  return { root, update, setHidden, bones };
}
