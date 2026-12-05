# Plan: Stadt umbauen (Fortsetzung)

Wunsch der Spielerin (wörtlich): „Versetz dann noch das Möbelhaus mehr zur Straße und binde es sozusagen mehr in
der Stadt ein (Parkplatz seitlich und dahinter?). Außerdem soll mein Haus nicht in der gleichen Straße sein wie das
Möbelhaus und der Pflanzenladen nicht genau gegenüber. Der Übergang von meinem Haus und dann zack Altstadt ist mir
zu hart. Ich fand die Straße schön, wo nur auf einer Seite Läden waren und auf der anderen Seite Park. Vielleicht
ein paar Wege durch den Park und ein Teich? Mein Haus könnte direkt neben dem Park stehen. Und mach, dass die Straße
etwas weniger nach Autostraße aussieht, sondern passender.“

## Harte Regeln (siehe auch PLAN.md)
- **Haus Nr. 24 bleibt bei x≈0, z≈0** (Gartentor bei x 0, z≈14). Die gespeicherte Einrichtung hat absolute
  Weltkoordinaten – deshalb wird die Stadt um das Haus herum umgebaut, nicht das Haus verschoben.
- Keine Produkt-/Varianten-IDs ändern, `HOUSE_VERSION` nicht erhöhen.
- Nach jedem Schritt testen (Headless-Chromium, siehe unten) und einzeln committen; nicht pushen ohne Rückfrage.
- Niemals `find`/`grep` über `/` oder `/nix` (legt den Host lahm). Test-Browser immer schließen.

## Schon erledigt (Commit „Möbelhaus an die Hauptstraße …“)
- `src/store.js`: `STORE = { x0: 120, x1: 165, z0: 27, z1: 59 }` – Fassade direkt hinter Gehweg + Vorplatz
  (z 25…27), Treppe relativ (`STAIR.z0 = STORE.z0 + 8`). Parkplätze: links (x 98…118,5) und rechts (x 166,5…190)
  neben dem Haus mit Hecke + Einfahrt zur Hauptstraße, dahinter (z 60,5…83). Alter Parkplatz vor dem Haus ist weg.
- `src/storehall.js` / `src/upstairs.js`: alle z-Werte des Grundrisses relativ zur Lage (`DZ`), Möbelhaus innen
  unverändert.
- Die Hauptstraße-Nordseite überspringt x 94…191 schon (keine Läden vor/neben dem Möbelhaus).

## Noch zu tun

### 1. Straßen neu (`src/city.js`, Konstante `ROADS`)
- Bisher: `Hauptstraße` x-Achse bei z = 19,5 von x −690 bis 690 (läuft am Haus vorbei bis zum Möbelhaus).
- Neu: zwei Straßen auf derselben Linie z = 19,5:
  - `{ axis: 'x', c: 19.5, from: -48, to: 60, name: 'Am Stadtpark', lane: true }` – ruhige Gasse vor dem Haus
    (endet im Westen bei x −48, im Osten an der Lindenallee x = 60).
  - `{ axis: 'x', c: 19.5, from: 60, to: 690, name: 'Hauptstraße' }` – ab der Lindenallee, dort steht das Möbelhaus.
- Doppelte Dinge an der Kreuzung x = 60 vermeiden (beide x-Straßen treffen sich dort): Straßennamen-Schild der Gasse
  an die Westecke (`x = b.c - RW - 1.2`), Pflaster-Eckstücke und Kübel/Litfaßsäulen an der Kreuzung nur einmal.
- **Weniger Autostraße:** Fahrbahn aus dunklem, kleinem Kopfsteinpflaster statt Asphalt
  (`cobbleMaterial` um Optionen erweitern: `{ seed: 57, base: '#4a4744', rows: 24, n: 18, light: 104, repeat: 0.4 }`),
  keine Mittel-/Randlinien und keine Zebrastreifen mehr, stattdessen ein heller Granit-Rinnstein (0,4 m) an beiden
  Bordsteinen. Straßenbäume auch an der Gasse (`rd.lane`).
- Fertige Teiländerungen dafür liegen als Patch bei: `plans/stadt-umbau-city-wip.patch` (gegen den Stand vor dem
  Umbau von `city.js`). **Achtung, unvollständig:** Er ruft `frontGardens(...)` auf und übergibt `shop = null` an
  `shopHouse` – beides fehlt noch (Schritt 2). `git apply plans/stadt-umbau-city-wip.patch` und dann Schritt 2.

### 2. Wohnhäuser statt Läden neben dem Haus
- `SIDES` in `city.js`: neue Seite `{ road: 'Am Stadtpark', s: -1, skip: [[-16, 16]], res: true }` (Südseite der
  Gasse, ohne unser Grundstück); die alte Hauptstraße-Südseite bekommt `lim: [60, 250]`.
- `shopHouse(m, w, shop)` um einen Wohnhaus-Modus erweitern (`shop === null`): 2–3 Geschosse, Erdgeschosshöhe ~3,3 m,
  im Erdgeschoss Fenster wie oben (mit Stuck) + Haustür mit Oberlicht und kleinem Vordach, **kein** Schaufenster,
  Schild, Markise oder Nasenschild.
- `frontGardens(rd, s, p, q)`: statt des Pflasterstreifens (SET = 2 m) Vorgärten – Rasen bleibt, niedrige Hecke an
  der Gehwegkante mit Lücken (Gartentürchen), ein paar Blumen/Büsche; `markBuilt` für den Streifen.
- Bänke/Kübel vor dem Haus (Ende von `buildCity`): die auf der Nordseite (z ≈ 26, nahe Park/altem Pflanzenladen)
  entfernen oder in den Park verlegen; Südseite (z ≈ 12,6) kann bleiben.

### 3. Lindenallee: am Park nur eine Seite mit Läden
- `SIDES`: `{ road: 'Lindenallee', s: -1, skip: [[PARK.z0 - 2, PARK.z1 + 1]] }` (Westseite keine Läden am Park),
  Ostseite bleibt mit Läden.
- Hauptstraße-Nordseite westlich der Lindenallee gibt es nicht mehr (dort ist jetzt Park).

### 4. Stadtpark mit Wegen und Teich (neue Funktion in `city.js`, z. B. `buildPark()`)
- Bereich `PARK = { x0: -46, x1: 54.2, z0: 25.2, z1: 98 }` (nördlich der Gasse, westlich der Lindenallee;
  im Westen offen in die Landschaft = weicher Übergang). Teich-Ellipse etwa Mitte (−6, 60), rx 13, rz 8,5.
- Hecke an der Gasse (z ≈ 25,6) mit Eingängen bei x −30, **0 (genau gegenüber dem Gartentor)** und 22; Hecke an der
  Lindenallee (x ≈ 54) mit Eingängen bei z ≈ 62 und 86.
- Geschwungene Kieswege (CatmullRom, ~2,2 m breit, als flache Boxen entlang der Kurve, Farbe ~0xd8cbb0):
  Eingang x 0 → Teich; Rundweg um den Teich (Ellipse + 3,5 m); Eingang x −30 → Rundweg West; Eingang x 22 → hinter
  dem Pflanzenladen vorbei → Lindenallee-Eingang z 62; Rundweg Nord → Lindenallee-Eingang z 86. Jede Wegkachel
  `markBuilt` (dann wächst dort kein Grasbüschel).
- Teich: Wasserfläche (Ellipse, MeshStandard ~0x5d8f94, roughness 0.15, metalness 0.2), Steinrand (kleine
  Dodekaeder), Seerosenblätter, Schilf; Kollision als einige Rechtecke innen (maxY 1) – man soll nicht ins Wasser.
- ~30 Parkbäume (wie `streetTree`, aber ohne die Baumscheibe aus Holz, Maßstab 1,2–1,7), Abstand zu Wegen, Teich
  und Pflanzenladen; 5–6 Bänke am Rundweg mit Blick auf den Teich (`bench(x, z, rot)` mit rot = atan2(dx, dz) zur
  Teichmitte), Laternen entlang der Wege (`lamp`), zwei runde Blumenbeete am Eingang x 0, Schild „Stadtpark“.
- Achtung: In `src/world.js` wachsen wilde Bäume nur außerhalb von `CITY` (der Park liegt innerhalb → keine wilden
  Bäume, die Parkbäume müssen selbst gesetzt werden). Gelände dort ist flach.

### 5. Pflanzenladen an die Parkecke
- `plantshop.js` hat viele absolute Koordinaten (Laden bei x −7,5…7,5, z 27…40, Front nach −z). Nicht umschreiben,
  sondern in `city.js` nach `buildPlantShop` **verschieben** um `PLANT_DX = 45.5` (→ x 38…53, Front weiter an der
  Gasse, schräg gegenüber, nicht vor dem Haus):
  - neue `scene.children` seit vor dem Aufruf: `position.x += dx`; neue Einträge in `colliders`: minX/maxX += dx;
    neue `built`-Einträge: x += dx.
  - zurückgegebenes Objekt umwickeln: `inside(x, z)` → `orig.inside(x - dx, z)`, `placeAt` ebenso, `seller` um dx
    verschieben, `update(dt, camera)` mit verschobener Kameraposition aufrufen (nutzt nur `camera.position`),
    Einträge in `where` (falls Vektoren `stand`/`look`) verschieben. `pick`, `inner`, `ext` hängen an der Szene und
    wandern mit. `initPlantShop` (Verkäuferin, Klickflächen) nutzt `seller`/`inside`/`pick` → passt dann.
  - Pflaster-Vorplatz vor dem Laden (x 37,5…53,5, z 25…27) und `markBuilt`.
- Kommentare/Texte „gegenüber“ anpassen: `city.js` Kopf und Abschnitt, `src/world.js` Wegweiser (Zeilen ~382–392):
  neu z. B. „Möbelhaus Heimelig →“ / „über Lindenallee · Hauptstraße“ / „Pflanzen „Blattwerk“: am Park →“
  (Straßenseite: Osten = rechts; Hausseite: Osten = links).

### 6. Aufräumen
- `PLAN.md`: Abschnitte Stadt, Baumarkt/Möbelhaus (Lage), Pflanzenladen („gegenüber vom Gartentor“) aktualisieren,
  Meilenstein M9 „Stadt neu“ eintragen.
- Diese Datei und den Patch danach löschen.

## Testen
- Server: `nix run nixpkgs#python3 -- -m http.server 8080 --bind 127.0.0.1 --directory /home/lu/git-projects/becca-game`
- Headless-Chromium per CDP (Node: `nix build nixpkgs#nodejs`, Chromium: `nix build nixpkgs#chromium`;
  `--headless=new --use-angle=swiftshader --enable-unsafe-swiftshader`). `window.game` gibt Zugriff (world, player,
  camera, guide …). Bilder: Spielschleife anhalten (`game.renderer.setAnimationLoop(null)`), Kamera setzen,
  `game.renderer.render(game.scene, game.camera)`, Screenshot. Browser am Ende ordentlich schließen
  (`Browser.close` per CDP), sonst landet localStorage nicht auf der Platte.
- Prüfen: keine Konsolenfehler; jeder Artikel hat einen Standort (`game.world.store.where.has(p.id)` für alle
  `PRODUCTS`); Lena findet Wege (`game.guide.start(p, fromPos)`, `game.guide.path`); Pflanzenladen: Verkäuferin
  steht im Laden, Ware anklickbar; Spaziergang vom Gartentor durch den Park zur Lindenallee, zum Pflanzenladen und
  zum Möbelhaus (Kollisionen, nichts schwebt); Einzelspiel-Regression (Spielstand laden, verlegen, aufstellen).
