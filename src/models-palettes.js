// Farbtöne & Paletten: Jede Farbe ist eine Familie mit mehreren benannten Nuancen.
// Jeder Artikel bekommt (über diversify in products.js) seine eigene Nuance je Familie – „Rot“ bei Artikel A ist also
// ein anderes Rot als bei Artikel B. Rot/Rosa/Grün werden bewusst nur bei einem Teil der Artikel angeboten.
//
// Neue Varianten baut man mit den Konstruktoren unten, z.B. [velvet('pflaume'), leather('cognac'), lacquer('kitt')].
// Sie tragen fam (Familie) + tk (Materialart); Farbton und Name werden erst pro Artikel festgelegt.
import { WOOD, FABRIC, METAL, COLORS, GLASS, VARIANTS } from './models.js';

// ---------------------------------------------------------------- Farbfamilien (Name, hex)
export const TONES = {
  // Weiß- & Cremetöne
  weiss: [['Schneeweiß', 0xf4f3ef], ['Kreideweiß', 0xeeece5], ['Reinweiß', 0xf7f6f2], ['Seidenweiß', 0xf1eee6], ['Perlweiß', 0xebe9e1]],
  elfenbein: [['Elfenbein', 0xefe6d2], ['Alabaster', 0xece5d8], ['Leinenweiß', 0xe9e0cc], ['Vanilleweiß', 0xf1e5ca]],
  creme: [['Creme', 0xece1cc], ['Sahne', 0xf0e3c6], ['Champagner', 0xe7d8bb], ['Haferweiß', 0xe2d5ba], ['Wollweiß', 0xebe2cf]],
  sand: [['Sand', 0xd6c3a3], ['Dünensand', 0xcdb793], ['Muschelkalk', 0xd8cbb3], ['Wüstensand', 0xc8aa82], ['Strohgelb', 0xd9c69a]],
  kitt: [['Kitt', 0xc7bba5], ['Kiesel', 0xbeb5a3], ['Leinengrau', 0xb8ad9b], ['Travertin', 0xc9bca4]],
  greige: [['Greige', 0xb7ac9d], ['Nebelgreige', 0xc2b9ae], ['Feldstein', 0xa89c8b], ['Kaschmir', 0xbfb2a2]],
  taupe: [['Taupe', 0x8f8072], ['Maulwurf', 0x7a6c60], ['Lehm', 0x9a8571], ['Erdgrau', 0x847769]],
  grau: [['Steingrau', 0x9a9893], ['Betongrau', 0x8c8b87], ['Silbergrau', 0xb4b4b1], ['Nebelgrau', 0xa8a9a5], ['Zinkgrau', 0x898c8e]],
  anthrazit: [['Anthrazit', 0x3f4144], ['Graphit', 0x494a4d], ['Schiefer', 0x505357], ['Basalt', 0x36383b]],
  schwarz: [['Tiefschwarz', 0x1d1d1f], ['Kohle', 0x252527], ['Rabenschwarz', 0x1b1a1e], ['Onyx', 0x202123], ['Lakritz', 0x231f20]],
  // Brauntöne
  mokka: [['Mokka', 0x5e4636], ['Espresso', 0x3e2c22], ['Schokolade', 0x4b3022], ['Kaffeebraun', 0x6a4a37]],
  haselnuss: [['Haselnuss', 0x7a5e44], ['Walnussbraun', 0x6e533f], ['Torf', 0x6a5038], ['Rehbraun', 0x86684a]],
  cognac: [['Cognac', 0x8a4e29], ['Whisky', 0x9a5a2c], ['Tabak', 0x7a4a2a], ['Sattelbraun', 0x8b5a34], ['Karamell', 0xb37a45]],
  nude: [['Nude', 0xd9ad9a], ['Puder-Nude', 0xe0b8a6], ['Rosébeige', 0xd6b3a2], ['Biskuit', 0xdcb99c]],
  // warme Töne
  rost: [['Rost', 0x9a4a2a], ['Rostrot', 0x8b3b23], ['Paprika', 0xa6502e], ['Zimt', 0x985a38]],
  terrakotta: [['Terrakotta', 0xb8643f], ['Ton', 0xa75a3c], ['Siena', 0xae6a48], ['Gebrannte Erde', 0x9b5236]],
  ziegel: [['Ziegel', 0x9c4433], ['Backstein', 0x8d3e30], ['Klinker', 0xa34f3c], ['Marsala', 0x8a3d3a]],
  ocker: [['Ocker', 0xc69a3e], ['Goldocker', 0xc8952e], ['Curry', 0xbf8b2a], ['Bernsteingelb', 0xc98d33]],
  senf: [['Senfgelb', 0xc79a3c], ['Dijon', 0xb8902e], ['Safran', 0xcfa037], ['Quitte', 0xc9a248]],
  honig: [['Honig', 0xc5852e], ['Bernstein', 0xbf7a2a], ['Karamellglasur', 0xb8763a], ['Ahornsirup', 0xa86a2c]],
  butter: [['Buttergelb', 0xf2dd9c], ['Vanille', 0xf1e0b0], ['Zitronensorbet', 0xeedf98], ['Primel', 0xeed78e]],
  aprikose: [['Aprikose', 0xeaaf89], ['Pfirsich', 0xf1c2a5], ['Melone', 0xeeaf8d], ['Nektarine', 0xe7a079]],
  lachs: [['Lachs', 0xe79a84], ['Koralle', 0xe18b7b], ['Flamingo', 0xe8a199], ['Papaya', 0xeb9b7b]],
  // Rot (bewusst sparsam)
  kirschrot: [['Kirschrot', 0x8d1f2c], ['Karmesin', 0x992234], ['Granat', 0x7a1a2a], ['Mohnrot', 0xae2a32], ['Tomatenrot', 0xb6352e]],
  bordeaux: [['Bordeaux', 0x6b1d2b], ['Weinrot', 0x69202f], ['Burgunder', 0x5b1a28], ['Merlot', 0x5a2030], ['Ochsenblut', 0x5c1a1d]],
  // Rosa (bewusst sparsam)
  rosa: [['Puderrosa', 0xebc3c6], ['Rosenquarz', 0xeec8c8], ['Zartrosa', 0xf1d0d2], ['Blush', 0xeec3bd], ['Ballettrosa', 0xf2d3d5]],
  altrosa: [['Altrosa', 0xd39ca0], ['Rosenholz', 0xbf8a87], ['Staubrosa', 0xc8a0a0], ['Hagebutte', 0xc68a86], ['Mauve-Rosé', 0xc39a9e]],
  mauve: [['Mauve', 0xa27884], ['Heidekraut', 0x9a7088], ['Erika', 0xa0788f], ['Malve', 0x93708a]],
  // Violett
  pflaume: [['Pflaume', 0x4c2240], ['Brombeere', 0x52263f], ['Holunder', 0x4a2338], ['Zwetschge', 0x5a2a48]],
  aubergine: [['Aubergine', 0x3a1d33], ['Maulbeere', 0x4a1f3a], ['Brombeerschwarz', 0x2e1a2a], ['Schwarzkirsche', 0x3d1c2a]],
  lavendel: [['Lavendel', 0xb4a2cc], ['Flieder', 0xc3b1d6], ['Lilagrau', 0xa89cb8], ['Glyzinie', 0xb8a5d8], ['Veilchen', 0x9f8cc0]],
  // Blau
  eisblau: [['Eisblau', 0xa8bfd2], ['Gletscher', 0xb7ccd7], ['Frostblau', 0xc3d3dd], ['Polarblau', 0x9fb7cb]],
  himmelblau: [['Himmelblau', 0xb9d2e6], ['Hellblau', 0xc7dbeb], ['Babyblau', 0xbcd3e9], ['Vergissmeinnicht', 0xa9c4e2]],
  taubenblau: [['Taubenblau', 0x93a6b8], ['Rauchblau', 0x8a9bac], ['Schieferblau', 0x7d90a3], ['Graublau', 0x9aa8b5]],
  kornblume: [['Kornblumenblau', 0x5a78b0], ['Jeansblau', 0x4f6b8f], ['Indigo hell', 0x4a5e8a], ['Delfter Blau', 0x3f62a0]],
  kobalt: [['Kobaltblau', 0x2b4a8c], ['Königsblau', 0x2a4a9a], ['Ultramarin', 0x2c3e86], ['Saphir', 0x24407a]],
  nachtblau: [['Nachtblau', 0x22304e], ['Marine', 0x1f2c4a], ['Tintenblau', 0x1f2a40], ['Preußischblau', 0x23344f]],
  mitternacht: [['Mitternachtsblau', 0x191f33], ['Tiefseeblau', 0x1b2436], ['Nachthimmel', 0x161c2c], ['Sternennacht', 0x1c2238]],
  petrol: [['Petrol', 0x1d4d57], ['Pfauenblau', 0x1e5560], ['Ozean', 0x245a66], ['Entenblau', 0x2a5a5e]],
  tuerkis: [['Türkis', 0x4aa3a0], ['Lagune', 0x5aaba8], ['Aqua', 0x7ec2bc], ['Opal', 0x8ccfc6]],
  // Grün (bewusst sparsam)
  salbei: [['Salbei', 0x9cad91], ['Eukalyptus', 0x8fa596], ['Pistazie', 0xafbe97], ['Graugrün', 0x97a68f], ['Lindgrün', 0xa9b896]],
  mint: [['Mint', 0xc5ddcf], ['Minze', 0xbedbc7], ['Meerschaum', 0xb8d7c8], ['Jadeweiß', 0xcfe2d4]],
  seladon: [['Seladon', 0xb4cbb5], ['Jadeglasur', 0xa7c3ad], ['Celadon', 0xbcd0b8], ['Teeblatt', 0xa9bea0]],
  moos: [['Moosgrün', 0x5f6a3a], ['Farn', 0x5a6e44], ['Flechte', 0x7a7e52], ['Waldboden', 0x4f5a36]],
  oliv: [['Oliv', 0x6c6c45], ['Khaki', 0x7d7650], ['Kapern', 0x5e6233], ['Olivbraun', 0x6a6040]],
  tannengruen: [['Tannengrün', 0x2c5040], ['Flaschengrün', 0x24493a], ['Waldgrün', 0x2e4a36], ['Efeu', 0x2f4a32], ['Kiefernnadel', 0x26443a]],
  smaragd: [['Smaragd', 0x17594a], ['Malachit', 0x1a5e4c], ['Jade', 0x2a6a58], ['Pfauengrün', 0x1b5550]],
  // Metalle
  messing: [['Messing gebürstet', 0xcaa86e], ['Messing poliert', 0xd8b46c], ['Messing antik', 0xa88a52], ['Altmessing', 0xb39a64]],
  gold: [['Gold glänzend', 0xffc94a], ['Blattgold', 0xe9b84a], ['Champagnergold', 0xe2c48a], ['Feingold', 0xf5c05a]],
  silber: [['Silber', 0xd8d8dc], ['Silber antik', 0xbfbfc2], ['Sterlingsilber', 0xdcdde2], ['Zinn', 0xb8b8b4]],
  chrom: [['Chrom', 0xf2f4f7], ['Chrom poliert', 0xf7f8fa], ['Edelstahl', 0xd4d6d8]],
  kupfer: [['Kupfer', 0xd27548], ['Kupfer gebürstet', 0xc8744e], ['Altkupfer', 0xb0603e], ['Rotkupfer', 0xd8704a]],
  bronze: [['Bronze antik', 0x6f5235], ['Dunkelbronze', 0x5e4630], ['Goldbronze', 0x8a6a40], ['Patina-Bronze', 0x6a5a40]],
  nickel: [['Nickel satiniert', 0xbdb8ab], ['Nickel gebürstet', 0xc4bfb2], ['Altnickel', 0xa9a395]],
  rosegold: [['Roségold', 0xf4bfb0], ['Rotgold', 0xe8a890], ['Rosé-Champagner', 0xf0c8b8]],
  eisen: [['Schwarz matt', 0x222224], ['Schmiedeeisen', 0x2a2826], ['Graphit matt', 0x333436], ['Eisen gewachst', 0x2c2b29]],
  perlmutt: [['Perlmutt', 0xf3ede6], ['Muschelweiß', 0xf1e9e2], ['Opalweiß', 0xeef0ee]],
  // Hölzer (Ton für die Maserung = rgb des hex)
  eiche: [['Eiche hell', 0xc49a6c], ['Eiche natur', 0xb98a5a], ['Eiche geölt', 0xbd915f], ['Wildeiche', 0xc29667], ['Eiche Bianco', 0xcfae84]],
  nussbaum: [['Nussbaum', 0x6b4630], ['Nussbaum geölt', 0x74503a], ['Amerikanischer Nussbaum', 0x5e3e2c], ['Nussbaum hell', 0x80593c]],
  mahagoni: [['Mahagoni', 0x5a2a1c], ['Mahagoni rötlich', 0x66301f], ['Sapelli', 0x6e3a24], ['Padouk dunkel', 0x5c2a1e]],
  esche: [['Esche natur', 0xd9c29c], ['Esche hell', 0xdfcaa6], ['Esche geölt', 0xd2b78e]],
  kiefer: [['Kiefer honig', 0xd09a58], ['Kiefer natur', 0xd8ac70], ['Altkiefer', 0xc48c50]],
  gekalkt: [['Eiche gekalkt', 0xd8cbb6], ['Eiche weiß geölt', 0xdcd0bc], ['Treibholz', 0xcfc3ae]],
  kirsche: [['Kirschbaum', 0x9a4f32], ['Kirsche geölt', 0xa35a3a], ['Kirsche dunkel', 0x8a4430]],
  teak: [['Teak', 0xa06a3c], ['Teak geölt', 0x97633a], ['Akazie', 0xa8703e], ['Iroko', 0x9a6a42]],
  raeuchereiche: [['Räuchereiche', 0x5e4636], ['Räuchereiche dunkel', 0x544032], ['Eiche geräuchert', 0x664c3a]],
  ebenholz: [['Ebenholz', 0x2a1e18], ['Wenge', 0x33251c], ['Mooreiche', 0x2e231c]],
};
export const TONE_NAMES = Object.fromEntries(Object.entries(TONES).map(([k, l]) => [k, l[0][0]]));
const WOOD_FAMS = new Set(['eiche', 'nussbaum', 'mahagoni', 'esche', 'kiefer', 'gekalkt', 'kirsche', 'teak', 'raeuchereiche', 'ebenholz']);
const METAL_FAMS = new Set(['messing', 'gold', 'silber', 'chrom', 'kupfer', 'bronze', 'nickel', 'rosegold', 'eisen']);
// Familien, die als „Rot“, „Rosa“ bzw. „Grün“ zählen
export const RPG = {
  rot: new Set(['kirschrot', 'bordeaux']),
  rosa: new Set(['rosa', 'altrosa', 'mauve', 'nude']),
  gruen: new Set(['salbei', 'mint', 'seladon', 'moos', 'oliv', 'tannengruen', 'smaragd']),
};
export const rpgOf = (fam) => (RPG.rot.has(fam) ? 'rot' : RPG.rosa.has(fam) ? 'rosa' : RPG.gruen.has(fam) ? 'gruen' : null);

// ---------------------------------------------------------------- Konstruktoren für neue Varianten
// tk = Materialart: samt, leder, boucle, cord, leinen, wolle, chenille, tweed, stoff, lack (Holz/Metall lackiert), holz, metall, glasur, matt, emaille
const mk = (tk, prefix, flags) => (fam, id) => ({ id: id || `${tk}-${fam}`, name: `${prefix}${TONE_NAMES[fam]}`.trim(), hex: TONES[fam][0][1], fam, tk, ...flags });
export const velvet = mk('samt', 'Samt ', { velvet: true });
export const leather = mk('leder', 'Leder ', { leather: true });
export const boucle = mk('boucle', 'Bouclé ', { weave: true, boucle: true });
export const cord = mk('cord', 'Cord ', { weave: true, cord: true });
export const linen = mk('leinen', 'Leinen ', { weave: true });
export const wool = mk('wolle', 'Wolle ', { weave: true });
export const chenille = mk('chenille', 'Chenille ', { weave: true });
export const tweed = mk('tweed', 'Tweed ', { weave: true, tweed: true });
export const lacquer = mk('lack', '', { paint: true });             // für Holz- und Metallmöbel (mat.wood/mat.metal mit paint)
export const glaze = mk('glasur', '', {});                           // Keramik glänzend
export const matteGlaze = mk('matt', '', { matte: true });           // Keramik matt
export const enamel = mk('emaille', '', {});                         // Emaille/Lack glänzend (Kühlschrank, Schreibmaschine …)
export const wood = (fam, id) => { const [n, h] = TONES[fam][0]; return { id: id || fam, name: n, hex: h, tone: [(h >> 16) & 255, (h >> 8) & 255, h & 255], fam, tk: 'holz' }; };
export const metal = (fam, id) => { const [n, h] = TONES[fam][0]; const rough = { messing: 0.36, gold: 0.12, silber: 0.18, chrom: 0.04, kupfer: 0.26, bronze: 0.45, nickel: 0.34, rosegold: 0.2, eisen: 0.55 }[fam]; return { id: id || fam, name: n, hex: h, metal: true, rough, fam, tk: 'metall' }; };
// Kurzschreibweise: palette('samt', 'pflaume', 'petrol', …) → Liste
const CTOR = { samt: velvet, leder: leather, boucle, cord, leinen: linen, wolle: wool, chenille, tweed, lack: lacquer, glasur: glaze, matt: matteGlaze, emaille: enamel, holz: wood, metall: metal };
export const palette = (tk, ...fams) => fams.map((f) => CTOR[tk](f));

// ---------------------------------------------------------------- Zuordnung der alten Varianten-Listen zu Familien
const LEGACY = new Map();
const legacy = (list, tk, map) => { for (const v of list) { const fam = map[v.id] ?? (TONES[v.id] ? v.id : null); if (fam) LEGACY.set(v, { fam, tk: typeof tk === 'function' ? tk(v) : tk }); } };
legacy(WOOD, (v) => (v.tone ? 'holz' : 'lack'), { dunkelgruen: 'tannengruen', puder: 'rosa' });
legacy(FABRIC, (v) => (v.velvet ? 'samt' : v.leather ? 'leder' : v.boucle ? 'boucle' : v.cord ? 'cord' : v.tweed ? 'tweed' : /^Wolle/.test(v.name) ? 'wolle' : /^Chenille/.test(v.name) ? 'chenille' : 'leinen'), {
  gruen: 'tannengruen', lederschwarz: 'schwarz', boucle: 'creme', leinen: 'kitt', 'samt-salbei': 'salbei', 'samt-creme': 'creme', 'samt-schwarz': 'schwarz', koralle: 'lachs',
  dunkelbraun: 'mokka', ochsenblut: 'bordeaux', karamell: 'cognac', ledergruen: 'tannengruen', lederrosa: 'nude', 'leinen-natur': 'sand', 'leinen-salbei': 'salbei', 'leinen-rose': 'rosa',
  'boucle-sand': 'sand', 'boucle-rosa': 'rosa', 'cord-rost': 'rost', 'cord-oliv': 'oliv', 'cord-rosa': 'altrosa', 'cord-creme': 'creme', 'wolle-anthrazit': 'anthrazit', 'chenille-flieder': 'lavendel', tweed: 'haselnuss',
});
legacy(METAL, (v) => (v.metal ? 'metall' : 'lack'), { schwarz: 'eisen', 'creme-lack': 'creme', 'salbei-lack': 'salbei', 'rosa-lack': 'rosa', 'gruen-lack': 'tannengruen', 'blau-lack': 'nachtblau' });
legacy(COLORS, (v) => (v.metal ? 'metall' : v.matte ? 'matt' : v.speckle ? 'sprenkel' : v.pearl ? 'perl' : 'glasur'), {
  flieder: 'lavendel', dunkelgruen: 'tannengruen', steingrau: 'grau', sprenkel: 'creme', 'matt-schwarz': 'schwarz', 'matt-weiss': 'weiss', pfirsich: 'aprikose' });
legacy(VARIANTS.PASTEL, 'emaille', { rot: 'kirschrot', flieder: 'lavendel', pfirsich: 'aprikose', flaschengruen: 'tannengruen' });
legacy(VARIANTS.SHADES.filter((v) => !v.pattern), 'schirm', { gruen: 'tannengruen', leinen: 'sand', puder: 'rosa', flieder: 'lavendel' });
const GLASS_SET = new Set(GLASS);
export const famOf = (v) => (v.fam ? { fam: v.fam, tk: v.tk } : LEGACY.get(v) || null);

// ---------------------------------------------------------------- pro Artikel: Nuance wählen
function strHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const hashOf = (s) => strHash(s) / 4294967296;
function hsl(hex) {
  const r = ((hex >> 16) & 255) / 255, g = ((hex >> 8) & 255) / 255, b = (hex & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function fromHsl(h, s, l) {
  const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return (f(0) << 16) | (f(8) << 8) | f(4);
}
// leichte, artikeltypische Abweichung (jede Manufaktur färbt etwas anders)
function jitter(hex, key, amt = 1) {
  const [h, s, l] = hsl(hex), a = hashOf(key + 'h') - 0.5, b = hashOf(key + 's') - 0.5, c = hashOf(key + 'l') - 0.5;
  return fromHsl((h + a * 0.018 * amt + 1) % 1, Math.max(0, Math.min(1, s * (1 + b * 0.16 * amt))), Math.max(0.04, Math.min(0.97, l + c * 0.05 * amt * (l > 0.85 ? 0.4 : 1))));
}
const SUFFIX = { matt: ' (matt)', sprenkel: ' gesprenkelt', perl: '' };
const PREFIX = { samt: 'Samt ', leder: 'Leder ', boucle: 'Bouclé ', cord: 'Cord ', leinen: 'Leinen ', wolle: 'Wolle ', chenille: 'Chenille ', tweed: 'Tweed ', schirm: 'Schirm ' };
// Variante für Artikel pid umfärben/umbenennen (ID bleibt), used = bereits vergebene Nuancen im Artikel
export function tuneVariant(v, pid, used) {
  const f = famOf(v);
  if (!f) {
    // Muster, Teppiche & feste Einzelstücke bleiben; alles andere (Rattan, Strick, Papier, Glas …) bekommt die artikeltypische Abweichung
    if (v.pattern || v.rugKey || v.hex == null) return v;
    return { ...v, hex: jitter(v.hex, pid + v.id, GLASS_SET.has(v) ? 0.8 : 0.7) };
  }
  const list = TONES[f.fam];
  let i = strHash(pid + '|' + f.fam) % list.length;
  for (let k = 0; k < list.length && used.has(f.fam + i % list.length); k++) i++;
  i %= list.length; used.add(f.fam + i);
  const [nuance, base] = list[i];
  const isMetal = f.tk === 'metall' && METAL_FAMS.has(f.fam);
  const hex = jitter(base, pid + '|' + v.id, isMetal ? 0.5 : WOOD_FAMS.has(f.fam) ? 0.7 : 1);
  const out = { ...v, hex, fam: f.fam, tk: f.tk };
  if (f.tk === 'holz' && v.tone) out.tone = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  if (f.tk === 'holz' || isMetal) out.name = nuance;
  else if (f.tk === 'lack' && (v.metal === undefined) && METAL_FAMS.has(f.fam)) out.name = nuance;
  else if (f.tk === 'lack' && / lackiert$/.test(v.name)) out.name = nuance + ' lackiert';
  else if (f.tk === 'emaille' || f.tk === 'glasur' || f.tk === 'lack') out.name = nuance;
  else if (f.tk === 'matt' || f.tk === 'sprenkel' || f.tk === 'perl') out.name = nuance + SUFFIX[f.tk];
  else out.name = (PREFIX[f.tk] || '') + nuance;
  if (f.fam === 'perlmutt' || f.tk === 'perl') out.name = v.name;
  return out;
}

// ---------------------------------------------------------------- Stil-Pools für neue Farben
export const STYLE_POOLS = {
  Modern: ['kitt', 'greige', 'anthrazit', 'cognac', 'taubenblau', 'sand', 'mokka', 'petrol', 'ocker', 'eisblau', 'taupe', 'rost'],
  'Dark Academia': ['mokka', 'cognac', 'mitternacht', 'aubergine', 'pflaume', 'ocker', 'haselnuss', 'anthrazit', 'petrol', 'rost', 'senf'],
  Romantisch: ['lachs', 'aprikose', 'lavendel', 'elfenbein', 'eisblau', 'himmelblau', 'creme', 'butter', 'nude'],
  Landhaus: ['sand', 'kitt', 'ocker', 'taubenblau', 'elfenbein', 'terrakotta', 'haselnuss', 'himmelblau', 'butter', 'kornblume'],
  Boho: ['rost', 'terrakotta', 'ocker', 'sand', 'cognac', 'aprikose', 'petrol', 'mokka', 'senf'],
  Vintage: ['ziegel', 'cognac', 'petrol', 'ocker', 'senf', 'taubenblau', 'mokka', 'kobalt', 'tuerkis'],
  Goth: ['aubergine', 'mitternacht', 'pflaume', 'anthrazit', 'schwarz', 'petrol', 'mauve'],
  Cottagecore: ['aprikose', 'lavendel', 'elfenbein', 'himmelblau', 'butter', 'kornblume', 'lachs', 'sand'],
  Gemütlich: ['sand', 'kitt', 'cognac', 'rost', 'ocker', 'haselnuss', 'taubenblau', 'greige'],
  Klassisch: ['elfenbein', 'taupe', 'nachtblau', 'mokka', 'greige'],
  'Mid-Century': ['senf', 'petrol', 'rost', 'cognac', 'oliv', 'kitt', 'ocker', 'taubenblau'],
  Industrial: ['anthrazit', 'cognac', 'grau', 'mokka', 'rost', 'kitt'],
  Whimsy: ['butter', 'lavendel', 'himmelblau', 'aprikose', 'lachs', 'tuerkis'],
  Feenwelt: ['lavendel', 'eisblau', 'moos', 'elfenbein', 'mitternacht', 'mauve'],
};
// Wahrscheinlichkeit, dass ein Artikel dieses Stils gar kein Rot/Rosa/Grün anbietet
export const NO_RPG_CHANCE = { Modern: 0.7, Boho: 0.65, Gemütlich: 0.6, Landhaus: 0.5, Vintage: 0.45, 'Dark Academia': 0.4, Goth: 0.5, Klassisch: 0.5, Romantisch: 0.22, Cottagecore: 0.25, 'Mid-Century': 0.6, Industrial: 0.75, Whimsy: 0.3, Feenwelt: 0.3 };
export { WOOD_FAMS, METAL_FAMS };
