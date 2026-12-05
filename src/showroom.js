// Rollen und Farbthemen für die Möbel im Möbelhaus (benutzt von upstairs.js):
//   roleOf(p)            – wo ein Möbel hingehört (Sofa, Bett, Kommode, Stuhl, Wanne …)
//   THEMES/themedVariant – Farbthemen; jedes Möbel wird in der dazu passenden Farbe gezeigt
// Das Zusammenbacken der Modelle (bakeInto) liegt in market.js und wird hier weitergereicht.
import { createObject } from './objects.js';

export { bakeInto } from './market.js';

// ---------------------------------------------------------------- Rollen (wo ein Möbel in einer Gruppe hinkommt)
const size = new Map();
function sizeOf(p) {
  if (!size.has(p.id)) { const u = createObject(p, p.variants[0]).userData; size.set(p.id, { w: u.w, d: u.d, h: u.h, top: u.top, chair: !!u.chair, tuckable: !!u.tuckable }); }
  return size.get(p.id);
}
const ROLE_OVERRIDE = { pfauensessel: 'armchair', paravent: 'storage', barwagen: 'side', sideboard: 'storage' };
export function roleOf(p) {
  const s = sizeOf(p), id = p.id;
  if (p.cat === 'Leuchten') return 'lamp';
  if (p.cat !== 'Möbel') return 'accent';                       // Bodenvasen, Körbe, Poufs, Pflanzen …
  if (ROLE_OVERRIDE[id]) return ROLE_OVERRIDE[id];
  if (p.sub === 'TV & Medien') return 'tv';
  if (p.sub === 'Bad & Küche' || p.sub === 'Badmöbel' || p.room === 'bad' || p.room === 'kueche') {
    if (/kuech|kueh|herd|spuel/.test(id) || p.room === 'kueche') return s.chair ? 'chair' : 'kitchen';
    if (/wanne/.test(id) || (s.w >= 1.4 && s.d >= 0.6 && s.h < 1.4)) return 'tub';
    if (/wc|toilet|klo|bidet/.test(id)) return 'wc';
    if (/wasch|becken/.test(id)) return 'basin';
    if (s.h < 0.65 && s.w < 0.75) return 'pouf';
    return 'bathstore';
  }
  if (p.sub === 'Schränke & Kommoden') return 'storage';
  if (s.chair) return 'chair';
  if (s.d >= 1.8 && s.w >= 1.2) return 'bed';
  if (s.tuckable) return p.sub === 'Tische' || p.room === 'essen' ? 'dtable' : p.sub === 'Schlafzimmer' || p.room === 'schlafen' ? 'vanity' : 'desk';
  if (p.sub === 'Sofas & Sessel') return s.w >= 1.3 ? 'sofa' : s.h < 0.55 ? 'pouf' : 'armchair';
  if (p.sub === 'Tische') return s.h < 0.5 ? 'coffee' : s.w > 0.8 ? 'storage' : 'side';
  if (p.sub === 'Schlafzimmer' && s.h < 0.7 && s.w < 0.7) return 'night';
  if (s.w >= 1.3 && s.h < 1.1 && s.d < 1.2) return 'sofa';
  if (s.h < 0.55) return 'pouf';
  return s.h > 0.8 || s.w > 0.8 ? 'storage' : 'side';
}
// ---------------------------------------------------------------- Farbthemen
// Jede Gruppe bekommt ein Thema; jedes Möbel wird in der dazu passenden Farbe gezeigt (sonst in seiner ersten).
export const THEMES = [
  { name: 'Dark Academia', fabric: /smaragd|dunkelgrun|flaschengrun|karo-gruen|gruen/, wood: /nussbaum|mahagoni|raeucher/ },
  { name: 'Rosé', fabric: /altrosa|puder|rose|rosa|nude/, wood: /weiss|creme|puder|gekalkt/ },
  { name: 'Salbei & Leinen', fabric: /salbei|leinen/, wood: /eiche|esche|weiss|salbei/ },
  { name: 'Bordeaux', fabric: /bordeaux|ochsenblut|nadelstreifen|pflaume/, wood: /nussbaum|mahagoni|kirsch/ },
  { name: 'Bouclé & Natur', fabric: /boucle|leinen-natur|samt-creme|cord-creme|creme/, wood: /eiche|esche|gekalkt|kiefer/ },
  { name: 'Nachtblau', fabric: /nachtblau|petrol|eisblau|blau/, wood: /nussbaum|weiss|nachtblau|taubenblau/ },
  { name: 'Cognac', fabric: /cognac|karamell|tweed|dunkelbraun|rost/, wood: /nussbaum|teak|eiche/ },
  { name: 'Lavendel', fabric: /lavendel|flieder|mauve|chenille/, wood: /weiss|lavendel|creme|puder/ },
];
const vnorm = (v) => (v.id + ' ' + v.name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const isFabric = (v) => !!(v.velvet || v.leather || v.weave || v.pattern);
export function themedVariant(p, theme) {
  if (!p.variants || p.variants.length < 2 || !theme) return p.variants?.[0];
  return p.variants.find((v) => (isFabric(v) ? theme.fabric : theme.wood).test(vnorm(v))) || p.variants[0];
}
