// Stoffmuster-Bibliothek für Polstermöbel & Kissen: jedes Muster in eigener Farbstellung, mit Stil-Tags.
// pattersFor() wählt pro Artikel eine eigene Auswahl (Sofas/Sessel bekommen so fast immer verschiedene Muster).
// Die Muster werden in Metern aufgebracht (rep = Rapporte pro Meter, siehe objects.js meterUVs) und bringen ein v.swatch fürs Produktfenster mit.
import * as P from './patterns.js';
import { pat } from './models.js';

const R = P.rgb;
const css = (h) => '#' + h.toString(16).padStart(6, '0');
// t: Tags – goth, cottage, romantik, modern, klassik, boho, whimsy, fee, botanik, landhaus
const M = (id, name, hex, tags, make, rep = 2.5) => Object.assign(pat('m-' + id, name, hex, make, rep), { tags });

export const FABRIC_PATTERNS = [
  // ---------------- Paisley
  M('paisley-rost', 'Paisley Rost-Senf', 0xb4683e, ['boho', 'klassik'], (S) => P.paisley(S, { bg: R(0xefe2c9), fg: R(0x9a4a2a), accent: R(0xc8952e), dot: R(0x5e4636) })),
  M('paisley-indigo', 'Paisley Indigo', 0x2c3a5a, ['boho', 'klassik', 'landhaus'], (S) => P.paisley(S, { bg: R(0x23304d), fg: R(0xe6d6b8), accent: R(0x7d90a3), dot: R(0xc69a3e), seed: 85 })),
  M('paisley-pflaume', 'Paisley Pflaume-Gold', 0x4c2240, ['goth', 'klassik'], (S) => P.paisley(S, { bg: R(0x3a1d33), fg: R(0xc9a24e), accent: R(0x8a5a7a), dot: R(0xe6c6a6), seed: 86 })),
  // ---------------- Ikat
  M('ikat-petrol', 'Ikat Petrol-Creme', 0x2a5a5e, ['boho', 'modern'], (S) => P.ikat(S, { bg: R(0xefe6d2), colors: [R(0x1d4d57), R(0x8fa596), R(0x2e2a28)] })),
  M('ikat-terra', 'Ikat Terrakotta', 0xb8643f, ['boho'], (S) => P.ikat(S, { bg: R(0xf0e4cf), colors: [R(0xae6a48), R(0x5e4636), R(0xc8952e)], seed: 83 })),
  M('ikat-kobalt', 'Ikat Kobalt', 0x2b4a8c, ['boho', 'landhaus'], (S) => P.ikat(S, { bg: R(0xf4f1ea), colors: [R(0x2a4a9a), R(0x8a9bac), R(0x1b2436)], seed: 84 })),
  // ---------------- Hahnentritt, Fischgrat, Glencheck, Karos
  M('hahnentritt-sw', 'Hahnentritt Schwarz-Weiß', 0x8a8a88, ['modern', 'klassik'], (S) => P.houndstooth(S, { bg: R(0xf1efe8), fg: R(0x1d1d1f), n: 7 })),
  M('hahnentritt-camel', 'Hahnentritt Camel-Mokka', 0xa07a52, ['klassik'], (S) => P.houndstooth(S, { bg: R(0xc9a476), fg: R(0x4b3022), n: 7 })),
  M('hahnentritt-blau', 'Pepita Marine', 0x5a6578, ['klassik', 'modern'], (S) => P.houndstooth(S, { bg: R(0xe8e4da), fg: R(0x1f2c4a), n: 9 })),
  M('fischgrat-grau', 'Fischgrat Grau', 0x8c8b87, ['modern', 'klassik'], (S) => P.herringboneFabric(S, { a: R(0x6c6c6a), b: R(0xbab8b2), n: 10 })),
  M('fischgrat-braun', 'Fischgrat Haselnuss', 0x7a5e44, ['klassik', 'landhaus'], (S) => P.herringboneFabric(S, { a: R(0x5a4230), b: R(0xa8885e), n: 10 })),
  M('fischgrat-oliv', 'Fischgrat Oliv', 0x6c6c45, ['klassik'], (S) => P.herringboneFabric(S, { a: R(0x4f5030), b: R(0x8f8c62), n: 12 })),
  M('tartan-navy', 'Tartan Marine-Grün', 0x1f2c4a, ['klassik', 'goth'], (S) => P.plaid(S, { bg: R(0x1f2c4a), c1: R(0x14301f), c2: R(0x6a2030), c3: R(0xd8c8a0) })),
  M('tartan-grau', 'Tartan Grau-Gelb', 0x8c8b87, ['klassik', 'modern'], (S) => P.plaid(S, { bg: R(0x8c8b87), c1: R(0x3f4144), c2: R(0xc8952e), c3: R(0xf1efe8) })),
  M('tartan-rost', 'Tartan Rost-Oliv', 0x8b3b23, ['klassik', 'landhaus'], (S) => P.plaid(S, { bg: R(0x9a4a2a), c1: R(0x4f5030), c2: R(0x2e2a28), c3: R(0xe9c46a) })),
  M('tartan-pflaume', 'Tartan Pflaume', 0x4c2240, ['goth', 'klassik'], (S) => P.plaid(S, { bg: R(0x4a2338), c1: R(0x1b1a1e), c2: R(0x2c5040), c3: R(0xb4a2cc) })),
  M('karo-taube', 'Karo Taubenblau', 0x93a6b8, ['landhaus', 'cottage'], (S) => P.gingham(S, { bg: R(0xf4f1ea), fg: R(0x7d90a3), n: 5 })),
  M('karo-honig', 'Vichy Honig', 0xd9b07a, ['landhaus', 'cottage'], (S) => P.gingham(S, { bg: R(0xf6efe0), fg: R(0xc5852e), n: 6 })),
  M('karo-schwarz', 'Vichy Schwarz-Creme', 0x8a8580, ['modern', 'landhaus'], (S) => P.gingham(S, { bg: R(0xefe6d2), fg: R(0x252527), n: 6 })),
  // ---------------- Streifen
  M('inlett-blau', 'Inlett Blau-Weiß', 0xc0c9d6, ['landhaus', 'cottage'], (S) => P.ticking(S, { bg: R(0xf2efe6), fg: R(0x3f62a0) })),
  M('inlett-rost', 'Inlett Creme-Rost', 0xdcc0a8, ['landhaus', 'boho'], (S) => P.ticking(S, { bg: R(0xefe6d2), fg: R(0x9a4a2a) })),
  M('bayadere-boho', 'Bayadère Boho', 0xc8952e, ['boho'], (S) => P.multiStripes(S, { colors: [R(0xefe2c9), R(0x9a4a2a), R(0xefe2c9), R(0xc8952e), R(0x1d4d57), R(0xefe2c9), R(0xd6c3a3)], widths: [3, 1, 1, 2, 1, 2, 1] })),
  M('streifen-mokka', 'Blockstreifen Mokka-Sand', 0x9a8571, ['modern'], (S) => P.stripes(S, { a: R(0x5e4636), b: R(0xd6c3a3), n: 6 })),
  M('streifen-bonbon', 'Bonbonstreifen Lavendel', 0xd4c9e2, ['romantik', 'whimsy'], (S) => P.multiStripes(S, { colors: [R(0xf4efe9), R(0xb4a2cc), R(0xf4efe9), R(0xeec8c8)], widths: [2, 1, 2, 1] })),
  M('chevron-grau', 'Chevron Grau-Weiß', 0xb4b4b1, ['modern'], (S) => P.chevron(S, { a: R(0x8c8b87), b: R(0xf3f1ec), n: 5 })),
  M('chevron-senf', 'Zickzack Senf', 0xd9c08a, ['modern', 'boho'], (S) => P.chevron(S, { a: R(0xc79a3c), b: R(0xf3ecdc), n: 6, thin: true })),
  M('schach-welle', 'Welliges Schachbrett Kitt-Mokka', 0x9a8571, ['modern', 'whimsy'], (S) => P.checker(S, { a: R(0x6a4a37), b: R(0xd9ccb4), n: 3, wavy: 0.12 })),
  M('schach-lila', 'Welliges Schachbrett Flieder', 0xc8bcdc, ['whimsy', 'romantik'], (S) => P.checker(S, { a: R(0xb8a5d8), b: R(0xf2ece6), n: 3, wavy: 0.14 })),
  // ---------------- Mid-Century & modern
  M('atomic-creme', 'Mid-Century „Atomic“ Creme', 0xe6d8bb, ['modern'], (S) => P.atomic(S, { bg: R(0xefe3c9), colors: [R(0x1d4d57), R(0xc8952e), R(0x9a4a2a), R(0x2e2a28)] })),
  M('atomic-petrol', 'Mid-Century „Atomic“ Petrol', 0x245a66, ['modern'], (S) => P.atomic(S, { bg: R(0x1e5560), colors: [R(0xefe3c9), R(0xd8b46c), R(0xe18b7b)], seed: 91 })),
  M('ginkgo-ocker', 'Ginkgo Ocker auf Anthrazit', 0x494a4d, ['modern', 'botanik'], (S) => P.ginkgo(S, { bg: R(0x3f4144), fg: R(0xc8952e), fg2: R(0xd9c69a) })),
  M('ginkgo-salbei', 'Ginkgo Salbei', 0xdfe2d4, ['botanik', 'landhaus'], (S) => P.ginkgo(S, { bg: R(0xf1efe6), fg: R(0x97a68f), fg2: R(0xc9a24e), seed: 98 })),
  M('punkte-terra', 'Tupfen Terrakotta', 0xe6cdb8, ['boho', 'modern'], (S) => P.dots(S, { bg: R(0xf0e4cf), fg: R(0xae6a48), n: 7, r: 0.13 })),
  // ---------------- Klassik: Damast, Jacquard, Gobelin, Leopard
  M('damast-mitternacht', 'Damast Mitternacht-Silber', 0x1c2238, ['goth', 'klassik'], (S) => P.damask(S, { bg: R(0x191f33), fg: R(0x8a8f9c) })),
  M('damast-elfenbein', 'Damast Elfenbein', 0xe6dcc6, ['klassik', 'romantik'], (S) => P.damask(S, { bg: R(0xefe6d2), fg: R(0xd8c8a6) })),
  M('damast-bordeaux', 'Damast Bordeaux-Gold', 0x5b1a28, ['goth', 'klassik'], (S) => P.damask(S, { bg: R(0x5b1a28), fg: R(0xb3924e) })),
  M('jacquard-cognac', 'Jacquard Cognac', 0x8a5a34, ['klassik'], (S) => P.jacquard(S, { bg: R(0x8b5a34), fg: R(0xd9b07a), accent: R(0x3e2c22) })),
  M('jacquard-taube', 'Jacquard Taubenblau', 0x9aa8b5, ['klassik', 'landhaus'], (S) => P.jacquard(S, { bg: R(0xc3d3dd), fg: R(0x7d90a3), accent: R(0xefe6d2) })),
  M('jacquard-schwarz', 'Jacquard Schwarz-Gold', 0x2a2826, ['goth', 'klassik'], (S) => P.jacquard(S, { bg: R(0x1d1d1f), fg: R(0xa88a52), accent: R(0x6b1d2b) })),
  M('gobelin-dunkel', 'Gobelin „Rosengarten“ dunkel', 0x2a2420, ['klassik', 'goth', 'romantik'], (S) => P.gobelin(S, { bg: R(0x221d1a), roses: [R(0xa33a4c), R(0xd9a3a3), R(0xe8c27a), R(0x7a2232)], leaf: R(0x4f6b3a) })),
  M('gobelin-creme', 'Gobelin „Landgut“ Creme', 0xe2d4b8, ['klassik', 'romantik', 'landhaus'], (S) => P.gobelin(S, { bg: R(0xe7d8bb), roses: [R(0xc0687a), R(0xe39a8a), R(0xb4a2cc), R(0xc69a3e)], leaf: R(0x6f8a5c), seed: 87 })),
  M('leopard-sand', 'Leopard dezent Sand', 0xcdb793, ['modern', 'boho'], (S) => P.leopard(S, { bg: R(0xd6c3a3), spot: R(0x9a8571), ring: R(0x3e2c22) })),
  M('leopard-grau', 'Leopard Schneeleopard', 0xc2bfb8, ['modern'], (S) => P.leopard(S, { bg: R(0xdcdad4), spot: R(0xb4b2ad), ring: R(0x4a4b4e), seed: 85 })),
  M('leopard-mokka', 'Leopard Mokka', 0x6a4a37, ['goth', 'modern'], (S) => P.leopard(S, { bg: R(0x5e4636), spot: R(0x8a6a4a), ring: R(0x1d1a18), seed: 86 })),
  // ---------------- Blumen & Romantik
  M('chintz-rosen', 'Chintz Kohlrosen', 0xe9d8cc, ['romantik', 'cottage', 'klassik'], (S) => P.chintz(S, { bg: R(0xf1e9dd), rose: R(0xd27a8a), rose2: R(0xe8a99a), leaf: R(0x7f9a62) })),
  M('chintz-dunkel', 'Chintz Rosen auf Schwarz', 0x2a2422, ['goth', 'romantik'], (S) => P.chintz(S, { bg: R(0x1f1c1c), rose: R(0x8e2f3c), rose2: R(0xd9b9a6), leaf: R(0x3f5a3f), seed: 99 })),
  M('chintz-blau', 'Chintz Hortensie', 0xdfe3ea, ['romantik', 'cottage'], (S) => P.chintz(S, { bg: R(0xf1f1ee), rose: R(0x8ea7d4), rose2: R(0xc8b4e0), leaf: R(0x8fa596), seed: 100 })),
  M('ranken-morris', 'Ranken „Weidenzweig“ Grün', 0xcfd3bf, ['landhaus', 'botanik', 'klassik'], (S) => P.willow(S, { bg: R(0xe9e4d2), vine: R(0x5a6e44), flower: R(0xc8806a), leaf2: R(0x8fa596) })),
  M('ranken-indigo', 'Ranken „Weidenzweig“ Indigo', 0x2c3e5a, ['klassik', 'landhaus'], (S) => P.willow(S, { bg: R(0x23344f), vine: R(0xa9bed0), flower: R(0xe9c46a), leaf2: R(0x7d90a3), seed: 101 })),
  M('ranken-ocker', 'Ranken Ocker-Creme', 0xe2d2ac, ['landhaus', 'boho'], (S) => P.willow(S, { bg: R(0xefe6d2), vine: R(0xb8902e), flower: R(0x9a4a2a), seed: 102 })),
  M('tulpen-volk', 'Schwedische Tulpen Rot', 0xe6d6c0, ['landhaus', 'cottage'], (S) => P.folkTulips(S, { bg: R(0xefe6d2), petal: R(0xae2a32), leaf: R(0x2e4a36), accent: R(0xe9c46a) })),
  M('tulpen-blau', 'Schwedische Tulpen Blau', 0xc9d3e0, ['landhaus', 'cottage'], (S) => P.folkTulips(S, { bg: R(0xf2efe6), petal: R(0x3f62a0), leaf: R(0x8a9bac), accent: R(0xe9c46a) })),
  M('bluemchen-aprikose', 'Streublümchen Aprikose', 0xf2e2d4, ['cottage', 'romantik'], (S) => P.ditsy(S, { bg: R(0xf6ece0), colors: ['#e7a079', '#f1c2a5', '#a9b896'], n: 60, seed: 41 }), 2),
  M('bluemchen-lavendel', 'Streublümchen Lavendel', 0xe4def0, ['cottage', 'romantik', 'fee'], (S) => P.ditsy(S, { bg: R(0xefebf4), colors: ['#9f8cc0', '#c3b1d6', '#97a68f'], n: 60, seed: 42 }), 2),
  M('bluemchen-nacht', 'Streublümchen auf Mitternacht', 0x1c2238, ['goth', 'fee', 'cottage'], (S) => P.ditsy(S, { bg: R(0x1b2436), colors: ['#efe6d2', '#c39a9e', '#c8952e'], n: 60, seed: 43 }), 2),
  M('rosen-taube', 'Rosenmuster Taubenblau', 0xb7c2cc, ['romantik', 'landhaus'], (S) => P.floral(S, { bg: R(0xb7c4cf), petal: '#f1e9dd', center: '#e7a079', leaf: '#6f8270', n: 5, size: 0.9, seed: 51 }), 2),
  M('herzen-rosa', 'Herzchen Rosé', 0xf2dcdc, ['romantik', 'whimsy'], (S) => P.hearts(S, { bg: R(0xf6ebe8), fg: R(0xd39ca0) })),
  M('herzen-bordeaux', 'Herzchen Bordeaux', 0x6b1d2b, ['goth', 'whimsy'], (S) => P.hearts(S, { bg: R(0x5b1a28), fg: R(0xe8c8b8), seed: 95 })),
  M('spitze-schwarz', 'Spitze Schwarz auf Altrosa', 0xa47a7c, ['goth', 'romantik'], (S) => P.lace(S, { bg: R(0xbf8a87), fg: R(0x1b1a1e) })),
  M('spitze-creme', 'Spitze Creme auf Mokka', 0x6a4a37, ['goth', 'romantik', 'klassik'], (S) => P.lace(S, { bg: R(0x4b3022), fg: R(0xefe6d2) })),
  // ---------------- Cottagecore & Feen
  M('pilze-creme', 'Fliegenpilze auf Creme', 0xefe3cc, ['cottage', 'fee', 'whimsy'], (S) => P.mushrooms(S, { bg: R(0xf1e7d2), cap: R(0xb6352e), stem: R(0xf7f0e2), dots: R(0xfbf6ec), leaf: R(0x7a7e52) })),
  M('pilze-moos', 'Pilze auf Moosgrün', 0x5f6a3a, ['cottage', 'fee'], (S) => P.mushrooms(S, { bg: R(0x4f5a36), cap: R(0xc8806a), stem: R(0xefe6d2), dots: R(0xf7f0e2), seed: 89 })),
  M('pilze-nacht', 'Pilze bei Nacht', 0x1b2436, ['fee', 'goth', 'whimsy'], (S) => P.mushrooms(S, { bg: R(0x161c2c), cap: R(0xb4a2cc), stem: R(0xefe6d2), dots: R(0xf2dd9c), seed: 90 })),
  M('feen-nacht', 'Feenreigen Nachtblau', 0x1f2a40, ['fee', 'whimsy', 'goth'], (S) => P.fairies(S, { bg: R(0x1f2a40), fg: R(0xefe6d2), wing: R(0xa8bfd2), glow: R(0xf2dd9c) })),
  M('feen-salbei', 'Feenreigen Salbei', 0xc9d2bf, ['fee', 'cottage', 'whimsy'], (S) => P.fairies(S, { bg: R(0xd2dbc6), fg: R(0x5a6e44), wing: R(0xf4f3ef), glow: R(0xc69a3e), seed: 90 })),
  M('feen-flieder', 'Feenreigen Flieder', 0xd8cde6, ['fee', 'romantik', 'whimsy'], (S) => P.fairies(S, { bg: R(0xddd2ea), fg: R(0x4c2240), wing: R(0xf7f6f2), glow: R(0xd8b46c), seed: 91 })),
  M('bienen-honig', 'Bienen & Waben Honig', 0xefdcae, ['cottage', 'landhaus', 'whimsy'], (S) => P.bees(S, { bg: R(0xf3e3bc), body: R(0x2e2a28), stripe: R(0xc8952e), wing: R(0xffffff), comb: R(0xd9b46c) })),
  M('bienen-salbei', 'Bienen auf Salbei', 0xa9b896, ['cottage'], (S) => P.bees(S, { bg: R(0xa9b896), body: R(0x2e2a28), stripe: R(0xe9c46a), wing: R(0xf4f3ef), seed: 92 })),
  M('kirschen', 'Kirschen auf Creme', 0xefe2d0, ['cottage', 'whimsy'], (S) => P.fruits(S, { bg: R(0xf4ecdc), kind: 'kirschen', fruit: R(0x9a2234), leaf: R(0x4f6b3a) })),
  M('erdbeeren', 'Walderdbeeren', 0xf0e4dc, ['cottage', 'whimsy'], (S) => P.fruits(S, { bg: R(0xf6eee6), kind: 'erdbeeren', fruit: R(0xc8323a), leaf: R(0x5a7a40), seed: 93 })),
  M('zitronen', 'Zitronen auf Blau', 0xc7d6e4, ['cottage', 'landhaus'], (S) => P.fruits(S, { bg: R(0xc7d8e8), kind: 'zitronen', fruit: R(0xf0d040), leaf: R(0x4f7a46), accent: R(0xffffff), seed: 94 })),
  M('schmetterlinge', 'Schmetterlinge', 0xeeeae2, ['cottage', 'romantik', 'whimsy'], (S) => P.butterflies(S, { bg: R(0xf4f1ea), colors: [R(0xe7a079), R(0x8ea7d4), R(0xc39a9e), R(0xe9c46a)] })),
  // ---------------- Goth
  M('sterne-nacht', 'Sterne & Monde Nachtblau', 0x1c2238, ['goth', 'whimsy', 'fee'], (S) => P.celestial(S, { bg: R(0x1c2238), fg: R(0xd8b46c), accent: R(0xefe6d2) })),
  M('sterne-schwarz', 'Sterne & Monde Schwarz-Silber', 0x202123, ['goth'], (S) => P.celestial(S, { bg: R(0x1d1d1f), fg: R(0xbfbfc2), accent: R(0xdcdde2), seed: 88 })),
  M('sterne-creme', 'Sterne & Monde Creme-Gold', 0xefe6d2, ['whimsy', 'romantik'], (S) => P.celestial(S, { bg: R(0xefe6d2), fg: R(0xc8952e), accent: R(0x5e4636), seed: 89 })),
  M('motten-mokka', 'Nachtfalter auf Mokka', 0x4b3022, ['goth', 'klassik'], (S) => P.moths(S, { bg: R(0x3e2c22), fg: R(0xc9b08a), accent: R(0x6b1d2b) })),
  M('motten-salbei', 'Nachtfalter auf Graugrün', 0x97a68f, ['goth', 'botanik'], (S) => P.moths(S, { bg: R(0x8fa596), fg: R(0x2e2a28), accent: R(0xc69a3e), seed: 95 })),
  M('fledermaus', 'Fledermäuse & Monde', 0x2e1a2a, ['goth', 'whimsy'], (S) => P.bats(S, { bg: R(0x2e1a2a), fg: R(0x111013), moon: R(0xe6d6b0) })),
  M('fledermaus-lila', 'Fledermäuse auf Flieder', 0xb8a5d8, ['goth', 'whimsy'], (S) => P.bats(S, { bg: R(0xc3b1d6), fg: R(0x2e1a2a), moon: R(0xf4f3ef), seed: 96 })),
  // ---------------- Pflanzen
  M('farn-creme', 'Farnwedel auf Creme', 0xe2e2d0, ['botanik', 'landhaus', 'cottage'], (S) => P.ferns(S, { bg: R(0xf0ebdc), leaf: R(0x5a6e44), leaf2: R(0x8fa596) })),
  M('farn-dunkel', 'Farnwedel auf Tannengrün', 0x24493a, ['botanik', 'goth', 'klassik'], (S) => P.ferns(S, { bg: R(0x1f3a2e), leaf: R(0x8fa596), leaf2: R(0xc9a24e), seed: 94 })),
  M('tropen-creme', 'Monstera & Palme Creme', 0xd8dccb, ['botanik', 'boho', 'modern'], (S) => P.tropical(S, { bg: R(0xf0ece0), leaf: R(0x2f6a46), leaf2: R(0x6f9a62) })),
  M('tropen-nacht', 'Dschungel bei Nacht', 0x1d2a26, ['botanik', 'goth'], (S) => P.tropical(S, { bg: R(0x161c1c), leaf: R(0x24493a), leaf2: R(0x4f7a56), seed: 103 })),
  M('botanik-terra', 'Blätter auf Terrakotta', 0xae6a48, ['botanik', 'boho'], (S) => P.botanical(S, { bg: R(0xae6a48), leaf: R(0xefe2c9), accent: R(0x5e4636), n: 22, seed: 24 }), 2),
];
export const FP = Object.fromEntries(FABRIC_PATTERNS.map((v) => [v.id, v]));

// Tags passend zu den Stilen eines Artikels
const STYLE_TAGS = {
  'Dark Academia': ['klassik', 'goth', 'botanik'], Goth: ['goth'], Romantisch: ['romantik', 'cottage'], Cottagecore: ['cottage', 'fee'], Feenwelt: ['fee'], Whimsy: ['whimsy'],
  Landhaus: ['landhaus', 'cottage'], Vintage: ['klassik', 'romantik'], Modern: ['modern'], 'Mid-Century': ['modern'], Boho: ['boho', 'botanik'], Gemütlich: ['landhaus', 'boho', 'modern'], Klassisch: ['klassik'], Industrial: ['modern'],
};
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// zuletzt vergebene Auswahlen (damit benachbarte Artikel nicht dieselben Muster bekommen)
const usage = new Map();
// Muster-Auswahl für einen Artikel: n Muster, passend zum Stil, möglichst wenig überschneidend mit bisherigen Artikeln
export function patternsFor(pid, styles = [], n = 6) {
  const tags = new Set(styles.flatMap((s) => STYLE_TAGS[s] || []));
  if (!tags.size) tags.add('klassik');
  const scored = FABRIC_PATTERNS.map((v) => {
    const fit = v.tags.filter((t) => tags.has(t)).length;
    return { v, score: (fit ? 2 + fit : 0) - (usage.get(v.id) || 0) * 1.3 + (hash(pid + v.id) / 4294967296) * 1.6 };
  }).sort((a, b) => b.score - a.score);
  const out = scored.slice(0, n).map((s) => s.v);
  for (const v of out) usage.set(v.id, (usage.get(v.id) || 0) + 1);
  return out;
}
export { css };
