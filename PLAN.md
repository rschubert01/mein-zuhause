# Mein Zuhause – Spielplan

Browser-Spiel (Three.js), Ego-Perspektive, Lebenssimulation à la „Haus einrichten“.
Starten: `./serve.sh` → http://localhost:8080

## Festgelegte Entscheidungen

- **Plattform:** Browser, PC mit Maus + Tastatur. Three.js liegt lokal in `vendor/` (kein Internet nötig).
- **Steuerung:** Maus = umschauen, WASD = laufen, Shift = rennen, Leertaste = springen,
  Linksklick = anklicken/verlegen/aufstellen/kaufen, `I` = Inventar, `Q`/`E`/Mausrad = drehen,
  `Entf` = Möbel zurück ins Inventar, Rechtsklick/`X` = fertig, `R` = zurück zum Startpunkt.
- **Grafik:** Low-Poly-Formen, aber **detaillierte Texturen** (prozedural erzeugt).
  Ausnahme **Spielfigur**: realistisches 3D-Modell (MakeHuman/MPFB), keine Grundformen.
- **Kein Geld**, aber **Mengen zählen**: Artikel haben eine Abdeckung, z. B. „Reicht für ¼ Raum“.
- **Mengen-Regel (Annahme):** 1 Boden-Einheit = 1 Viertel eines Raums, egal wie groß der Raum ist.
  Packungen decken 1 oder 2 Viertel ab (Teppichboden-Rolle = ½ Raum). Wandfarbe-Eimer = 2 Wände,
  Tapetenrolle = 1 Wand. Überdecken eines Belags verbraucht neu, der alte ist dann weg.
- **Haus Nr. 24** (`src/house.js`, Räume in `src/interior.js`): zwei Etagen.
  - **Erdgeschoss:** Küche, Diele, Gästebad, verwinkeltes Arbeitszimmer (alle nur über die Diele),
    großes Wohnzimmer (L-förmig) mit geschwungener Holztreppe an der linken Außenwand (Eichenstufen,
    Geländer ganz aus Nussbaum mit Volute), Esszimmer mit großem dreiflügeligem Fenster, erreichbar
    durch einen 2,5 m breiten Stuck-Korbbogen (Pilaster, Kämpfergesims, Schlussstein; dort lässt sich
    keine Tür einbauen: Öffnung mit `arch`, `interior: false`; die Bogenzwickel gehören zur
    Wandfläche), kleiner Wintergarten (Halbrund, feine goldene Sprossen, Glasdach mit Laterne und Kupferhaube).
  - **Obergeschoss:** Flur mit Galerie am Treppenloch (Fenster ins Treppenhaus), Bibliothek mit
    großem Leseerker (2,8 × 1,2 m, `ERKER` in interior.js) und gemauerter U-Erkerbank, Atelier,
    Pflanzenzimmer (vier Fenster), Bad mit Spiegel, Schlafzimmer mit geräumiger Nische hinter dem
    Treppenloch, Ankleide (vom Schlafzimmer aus); alle anderen Räume gehen vom Flur ab.
  - Räume dürfen aus mehreren Rechtecken bestehen. Wand- und Deckenflächen werden automatisch
    berechnet (Decken streichbar, `kind: 'ceiling'`), Bodenflächen sind vier Stück pro Raum.
    Die Erkerbank ist eine eigene Wandfläche und zugleich Ablage. Standard-Deckenlampen stehen in
    `world.lamps` (austauschbar).
  - Außenwände 30 cm (tiefe Leibungen), Innenwände 12 cm. Fenster mit breiten Rahmen, Flügeln, Sprossen und Oberlicht; innen breite
    Marmor-Fensterbänke, die 18 cm in den Raum ragen und auf die man Deko stellt.
  - **Türen** kauft man im Baumarkt (10 Modelle × 10 Farben) und baut sie in die Innentüröffnungen
    ein. Sie gehen beim Davorstehen auf.
  - Bei Grundriss-Änderungen `HOUSE_VERSION` in `inventory.js` erhöhen: Dann kommt alles zurück
    ins Inventar.
- **Hausdesign:** Altbarock – gedeckter Altrosa-Putz, cremefarbener Stuck (Ecklisenen, Gesimse, Faschen, Verdachungen),
  Mansarddach mit Gauben, Erker mit Kupferhaube über dem Portal, grüne Flügeltür, Hausnummer 24, brauner Holzzaun.
  Im Haus werden keine Artikelnamen eingeblendet und Flächen nicht hervorgehoben (nur im Verlegemodus).
- **Spielfigur:** Frau, blonde lange Haare, braune Augen, weißes T-Shirt, weite Jeans, Sneaker.
  Sichtbar in allen Spiegeln und als Schatten. Datei `assets/avatar/woman.glb`,
  Credits (CC-BY-Pflicht!) in `assets/avatar/CREDITS.md` und im Pausemenü. Bauskripte in
  `assets/avatar/build-scripts/` (Blender + MPFB). Charaktermenü später.
- **Katalog** (`src/products.js`): ~180 Artikel / 500+ Varianten, ausbaubar auf Hunderte.
  Viele feminine Designs (Blumen, Damast, Toile, Rosé, Samt, Gold) und **Dark Academia**
  (dunkles Holz, Schottenkaro, Botanik dunkel, Samt Grün/Bordeaux, Chesterfield, Bankerlampe, Globus).
  Möbel/Deko mit **Farbauswahl** (Holz, Lack Weiß/Schwarz/Pastell, Samt, Leder, Messing/Gold …).
  Muster in `src/patterns.js`, 3D-Modelle in `src/models.js`.
- **Aufstellen** (`src/placement.js`): Möbel auf den Boden (nicht in Wände/andere Möbel;
  auf eine Wand zielen = davor stellen), Teppiche flach darunter, Deko/Lampen/Kissen auf Möbel
  (wandern beim Verschieben mit), Bilder/Spiegel/Uhren an die Wand, Gardinenstangen rasten am
  Fenster ein, **Vorhänge nur an einer Gardinenstange** (max. zwei pro Stange, wandern mit).
  **Stühle lassen sich unter Tische schieben** (rasten an der Tischkante ein).
  Kollision kulant nach echter Form in 20-cm-Schichten (Lampenschirm darf über die Kommode ragen).
  **Deckenleuchten** (`place: 'ceiling'`) ersetzen die Standardlampe des Raums (Licht wandert mit),
  Hängedeko ohne Licht hängt frei an der Decke. Decken lassen sich streichen/tapezieren.
  Spiegel spiegeln echt mit Spielfigur – aber immer nur **einer**: der nächste, mittig im Blick
  (die anderen glänzen silbrig). Gilt auch für den Spiegelsalon im Baumarkt.
- **Stadt** (`src/city.js`, Umbau 12/2026): Haus Nr. 24 bleibt bei x 0, z 0 (Einrichtung hat Weltkoordinaten) –
  die Stadt wird um das Haus herum gebaut.
  - Vor dem Haus die ruhige Gasse **„Am Stadtpark“** (x −48…60, endet im Westen mit Pollern im Grünen), daneben
    **Wohnhäuser mit Vorgärten** (Hecke, Gartentürchen, Haustür mit Vordach, keine Läden).
  - Gegenüber der **Stadtpark** (`PARK`): Hecke mit Eingängen (einer genau gegenüber dem Gartentor, mit Blumenbeeten
    und Schild), geschwungene Kieswege, Rundweg um den **Teich** (Steinrand, Seerosen, Schilf, Trauerweiden), Bänke
    mit Blick aufs Wasser, Laternen, Parkbäume; nach Westen/Norden offen in die Landschaft.
  - Alle Fahrbahnen dunkles Kopfsteinpflaster ohne Markierungen/Zebrastreifen, heller Rinnstein, Straßenbäume.
  - Ab der Lindenallee beginnt die **Hauptstraße** mit Ladenzeilen und dem Möbelhaus. Die Lindenallee hat am Park
    nur auf einer Seite Läden. Innenstadt: Hauptstraße, Lindenallee, Rosenweg, Gartenstraße, Marktstraße mit
    Ladenzeilen (nicht begehbar; Schaufenster, Markisen, Schilder in einer Atlas-Textur), Laternen, Litfaßsäulen.
  - **Pflanzenladen „Blattwerk“** an der Parkecke (Gasse/Lindenallee), schräg gegenüber vom Haus.
- **Möbelhaus „Heimelig“** (Markenfarbe **Ziegelrot** `#c8352a`, Klinkerfassade, `src/storefacade.js`) – aufgebaut wie ein
  echter Markt (Umbau 12/2026). **Jeder Artikel hat genau einen festen Platz**, dort mit Vorrat (Stapel, Reihen, mehrere
  Exemplare) in **wechselnden Farben**; die übrigen Farben wählt man im Produktfenster. Alles wird generisch nach
  kind/cat/sub/place bzw. Rolle einsortiert – neue Artikel finden automatisch ihren Platz. Werkzeugkasten: `src/market.js`.
  - **Erdgeschoss** (`src/storehall.js`): Eingang → Aktionstische „Rot & Rosa“, Info-Theke mit **Lena** rechts →
    **Hauptgang** quer durchs Haus (heller Streifen, rechts bis zur Treppe). **Seitengänge** nach vorn und hinten, am
    Hauptgang hängen **rote Kategorieschilder**. Vorn links Textilien/Pflanzen/Körbe (Wandregal + Gondeln, Gardinen an
    den Schaufenstern), vorn rechts Leuchten (Deckenleuchten darüber), hinten Böden & Wände (Musterbahnen, Packungen,
    Farbeimer), Deko & Kleinkram (Gondeln + **Wandregal** an der Rückwand), Teppiche (Ständer zum Durchblättern,
    stehende **Rollen** am Hauptgang, aufgeschlagener Stapel), **Bilderwände bis unter die Decke**, Spiegelwand,
    Innentüren hinter der Treppe. Nur so viele Gondeln wie die Ware füllt, der Rest wird Aktionstisch.
  - **Obergeschoss** (`src/upstairs.js`): vorn **Kojen nur für Sofas und Betten** (Wohn-/Schlafzimmer mit Tapete, Boden,
    Teppich, Deko in einem Farbthema), Hauptgang ab der Treppe, Seitengänge mit **Schauwänden**: kleinere Möbel stehen
    mit dem Rücken daran (Kommoden, TV, Tische, Stühle, Arbeiten, Schlafzimmer, Sessel, Bad, Küche), Wandmöbel hängen
    darüber; Sofa-/Betten-Galerie an der Rückwand. Rollen/Farbthemen: `src/showroom.js`.
  - **Leistung:** Modelle werden pro Abteilung gebacken; einfarbige Materialien gebündelt (Farbe als Eckenfarbe),
    Bild-Texturen in Sammeltexturen; ferne Abteilungen ausgeblendet; das andere Geschoss wird nur am Treppenloch
    gezeichnet. Vom Eingang ca. 470 Draw-Calls.
  - **Bilder im Haus:** frei über die ganze Wand verteilbar (auch übereinander), Überlappen wird verhindert.
- **Angestellte Lena** (`src/employee.js`): gleiches realistisches Modell wie die Spielfigur
  (brünett, oranges Shirt), begrüßt, Sprechblase, Klick → Suchfenster (Synonyme, Farben,
  Umlaute egal). Artikel wählen → **gelbe Pfeile am Boden** (`src/guide.js`, A*-Wegfindung in
  `src/nav.js`, über beide Geschosse inkl. Treppe) + Ring/Markierung am Ziel. `X` beendet.
- **Pflanzenladen „Blattwerk“** (`src/plantshop.js`, Sortiment `src/plants.js`): vergrößertes, frei stehendes Eckhaus an der
  Parkecke (Gasse „Am Stadtpark“ / Lindenallee, x 38…53, z 27…40; gebaut bei x −7,5…7,5 und in `city.js` um
  `PLANT_DX` verschoben), Flaschengrün mit Gold, Markisen salbei/creme,
  Schild + Nasenschild, offene Flügeltür, Kreidetafel, Pflanzen vor der Tür. Innen warm und vollgestellt:
  Wandregal Aronstabgewächse, Topfregal, Erde & Substrate (Säcke + Gläser), Schaufenster-Treppen, vier Tische,
  runde Etagere, Raritäten-Vitrine (Gewächshausschrank), Dschungel-Ecke mit großen Pflanzen, Hängepflanzen an
  Haken, Apothekerschrank mit Dünger/Gießkannen, Kasse mit Verkäuferin **Flora** (begrüßt, gibt per Klick Pflegetipps).
  - **Sortiment** (Kategorie „Pflanzen“, nur Zimmerpflanzen, alle echt mit botanischem + deutschem Namen):
    13 Alocasia, 9 Anthurium, 8 Monstera, 11 Philodendron, Calatheas & Maranten, weitere Zimmerpflanzen,
    Hängepflanzen (Ampel, `place: 'ceiling'`), große Pflanzen (`floor`), Kakteen & Sukkulenten, Farne,
    Orchideen & Luftpflanzen; dazu Töpfe (viele Größen/Formen/Muster, Ampeln), Erde & Substrate (Blumenerde, PON,
    mineralisch, Pinienrinde, Perlite, Wurmhumus, Aroid-Mix, Kokos, Sphagnum, Blähton …), Dünger, Gießkannen.
    **Varianten der Pflanzen = Töpfe** (im Produktfenster heißt die Auswahl „Topf“).
  - Produkte stehen **nicht in PRODUCTS** (sonst stellt das Möbelhaus sie aus), sondern werden in products.js
    nur in `byId` eingehängt (Inventar, Aufstellen, Speichern funktionieren normal).
  - **Modelle:** Blätter sind gemalte Canvas-Texturen in einem gemeinsamen Blatt-Atlas (Alpha-Test) auf gebogenen
    Flächen – artspezifische Blattformen, Adern, Panaschierungen. Alles pro Material zusammengefasst (`Bake`):
    der ganze Laden hat ~15 Draw-Calls für alle Pflanzen; angeklickt wird über unsichtbare Kästen.
  - Jedes Produkt steht einmal mit Etikett da; freie Plätze füllen weitere Exemplare passender Ware (ebenfalls
    anklickbar, ohne Etikett), damit es voll und üppig aussieht.
  - **Pflanzenblatt:** Beim Anklicken öffnet sich neben dem Produktfenster ein altes Pergament (Herkunft, Licht,
    Gießen, Luftfeuchte, Substrat, Temperatur, Besonderheiten, Giftigkeit + Blattskizze); bei Erde/Dünger
    „Was ist das? / Wofür? / Tipp“. Schließen mit Esc, X oder ✕.
- **Spielmodus:** freies Spiel, keine Aufgaben. **Speichern:** automatisch im Browser, mehrere Spielstände (Startmenü → „wechseln / neu“).

## Leistung (Grafikstufen, `src/quality.js`)

- Menü → „Grafik · ändern“: Automatisch / Hoch / Mittel / Niedrig. Automatisch misst beim Spielen (Maus gefangen) und schaltet
  unter ~41 Bildern/s eine Stufe herunter (nie wieder hoch; gemerkt für den nächsten Start).
- Hoch: Pixeldichte bis 2×, weiche Schatten 2048, Schatten jedes Bild. Mittel: bis 1,25×, normale Schatten, jedes 2. Bild.
  Niedrig: 1×, Schatten 1024, jedes 3. Bild, gleichmäßig 30 Bilder/s. Die Schattenkarte wird außerdem neu gezeichnet, wenn die
  Sonne mitwandert (alle 2 m).

## Meilensteine

| #  | Inhalt | Status |
|----|--------|--------|
| M1 | Landschaft, Bewegung, Kollision, Haus mit Garten, Straße | ✅ fertig |
| M2 | Haus innen (Räume), Böden/Wände anklickbar, Spiegel mit Spielfigur | ✅ fertig |
| M3 | Inventar mit Bildern + Mengen; Boden viertelweise verlegen, Tapete/Farbe; Speichern | ✅ fertig |
| M4 | Stadt + Baumarkt (Halle, Gänge, Schilder, volle Regale), Artikel kaufen; großer Katalog; Möbel/Deko/Gardinen/Teppiche/Spiegel aufstellen; realistische Spielfigur | ✅ fertig |
| M5b | Feedback: Haus (Treppe im Wohnzimmer, Erkerbank, Pflanzenzimmer, gedeckte Farben), Innenstadt, Baumarkt neu (Fassade, blickdichte Regale, Galerie, Teppichstangen, Spiegelsalon, Mittelgang, ein Exemplar pro Produkt), Sortiment ~250 Objekte/3000 Farben, Deckenleuchten, Decken streichen, Spiegel-Leistung, Gang + Kleidung der Figur | ✅ fertig zum Testen |
| M5 | Angestellte an der Info-Theke mit Suchleiste + Pfeile am Boden zum Regal; Feedback M4: Baumarkt mit 1. OG + Treppe, Wohnkojen mit allen Farben, Orange statt Grün, Spiegel/Gardinen/Stühle, mehr Möbel/Spiegel/Deko | ✅ fertig zum Testen |
| M6 | Pflanzenladen „Blattwerk“ an der Hauptstraße (echte Zimmerpflanzen mit Pflanzenblatt, Töpfe, Erde & Substrate, Dünger, Gießkannen, Verkäuferin); Pflanzen im Haus aufstellen | ✅ fertig zum Testen |
| M7 | Deckenleuchten (echtes Licht), mehr Möbel, Küchen-/Badausstattung, Feinschliff Aufstellen | offen |
| M8 | Möbelhaus neu: Hauptgang/Seitengänge, Kategorieschilder, Vorrat in Farben, Kojen nur Sofas/Betten, Schauwände; Sortiment +124 Artikel (modern, Kunst, organische Teppiche, Rot-Rosa, Dekostapel), +808 Farben | ✅ fertig zum Testen |
| M9 | Stadt neu: Möbelhaus an der Hauptstraße (Parkplätze seitlich/dahinter), Haus an der ruhigen Gasse „Am Stadtpark“ mit Wohnhäusern, Stadtpark mit Wegen und Teich gegenüber, Kopfsteinpflaster statt Autostraße, Pflanzenladen an der Parkecke | ✅ fertig zum Testen |
| M10+| Charaktermenü … | offen |

## Mehrspieler & Spielstände (beschlossen 2026-12-05)

- **Einrichtung bleibt erhalten:** Das Haus der Spielerin ist eingerichtet. `HOUSE_VERSION` wird nicht mehr erhöht,
  Flächen-/Produkt-/Varianten-IDs bleiben (sonst `RENAMED` erweitern), Spielstand-Formate ändern sich nur mit Migration.
  Künftige Änderungen betreffen eher Möbelhaus und Pflanzenladen.
- **Spielstände:** mehrere, frei benennbar. Neuer Spielstand = leeres Haus + Startausstattung. Der alte Stand
  (`mein-zuhause-v1`) wird zum Spielstand „Mein Haus“, der alte Schlüssel bleibt als Sicherung liegen.
  Export/Import als Datei.
- **Mehrspieler (2–3 Personen, verschiedene Geräte/Netze):** WebRTC direkt zwischen den Browsern (Trystero, lokal in
  `vendor/`), Hosting bleibt GitHub Pages. Die Gastgeberin besitzt das Haus und lädt per Link (`?raum=CODE`) ein.
  Ihr Browser entscheidet über alle Änderungen (Gäste schicken Wünsche, Gastgeberin führt aus und verteilt).
  - Alles wird im Spielstand der Gastgeberin gespeichert, auch die **Inventare der Gäste** (Gast-ID im Gastbrowser).
  - **Jeder hat ein eigenes Inventar.** Wer etwas aus dem Haus wegnimmt, hat es danach im eigenen Inventar.
  - Man sieht sich als **Figur** mit Namen über dem Kopf (auch im Spiegel). Gäste: anderes Outfit/Haarfarbe
    durch Umfärben/Muster des vorhandenen Modells.
  - Wer ein Möbel greift, hält es; für die anderen ist es so lange gesperrt. Türen gehen auch für Gäste auf.
  - Lena/Flora laufen bei jedem für sich; Eingekauftes landet im eigenen Inventar.
  - Verlässt die Gastgeberin das Spiel, kehren Gäste zu ihren eigenen Spielständen zurück.

| #   | Inhalt | Status |
|-----|--------|--------|
| MP1 | Spielstände: wählen, neu (leeres Haus), umbenennen, löschen, Export/Import, Übernahme des alten Stands (`src/saves.js`, `src/savesui.js`) | ✅ fertig zum Testen |
| MP2 | Umbau: Haus und Inventar getrennt (`src/savegame.js`), alle Änderungen als Aktionen (`src/actions.js`: buy, lay, place, move, remove) | ✅ fertig (keine sichtbare Änderung) |
| MP3 | Verbindung + Figuren: Einladungslink, Beitreten mit Namen + Outfit, sich laufen sehen, Namensschilder | ✅ fertig zum Testen |
| MP4 | Gemeinsames Haus: Stand beim Beitreten, Verlegen/Aufstellen synchron, Gast-Inventare, Sperren | ✅ fertig zum Testen |
| MP5 | Robustheit: Verbindungsabbruch + automatisches Wiederverbinden, Gastgeberin lädt neu (Einladung läuft weiter), Einladung beenden, Türen für Gäste, Hinweis bei Netzen ohne Direktverbindung | ✅ fertig zum Testen (TURN über ExpressTURN, siehe unten) |

**Umsetzung Mehrspieler:**
- `src/net.js`: Verbindung (Trystero/Nostr, Raum `haus-CODE`, Code ist auch das Passwort). Nachrichten: `host`, `hello`
  (Anfrage → ganzes Haus + Gast-Inventar), `act` (Anfrage → Aktion, Gastgeberin prüft), `applied`, `grab`/`release`/`locks`
  (Möbel in der Hand), `players`, `pos` (bis 12×/s, Stillstand 1×/s), `bye`. `PROTOCOL` erhöhen, wenn sich Nachrichten ändern.
- Gast-ID + Name + Outfit liegen im Browser (`mein-zuhause-spielerin`), der Haus-Code pro Spielstand im Spielstand-Verzeichnis
  (gleicher Link funktioniert immer wieder). Einladung läuft nach Neuladen im selben Tab weiter (sessionStorage).
- `src/remote.js`: Figuren der anderen (weich nachgeführt, Gang aus der Geschwindigkeit, Namensschild).
- `src/outfits.js`: Original, Goth (weißes Shirt, schwarze Hose, Nietengürtel tief auf der Hüfte, Ketten, Halsband mit O-Ring,
  Nieten-Armbänder – `src/accessories.js`, an Knochen gehängt), Kirschblüte, Mitternacht, Dark Academia, Meerjungfrau, Kupferglanz.
  Alle wählen ihr Outfit: Gastgeberin/allein im Menü („Outfit · ändern“, im Browser gemerkt), Gäste beim Beitreten.
- Gang: Beine nach innen gedreht (Füße unter der Hüfte, beim Gehen fast auf einer Linie), auch bei Lena und Flora.
- Positionen 10×/s (Stillstand 1×/s), weit entfernte Figuren (> 45 m) werden nicht gezeichnet.
- `src/mpui.js`: Fenster „Freunde einladen“, „Du bist eingeladen!“, „Verbindung weg / Spiel beendet“, Liste „Im Haus“.
- **TURN:** Gratis-Konto bei ExpressTURN (`free.expressturn.com:3478`, 1000 GB/Monat, keine Kreditkarte), Zugangsdaten in
  `TURN` in net.js. Nötig z. B. für Handy-Hotspot ↔ WLAN (direkte Verbindung scheitert dort). Getestet 12/2026: Verbindung nur
  über TURN klappt (relay→relay); im selben WLAN bleibt es direkt. Open Relay/Metered gehen nicht mehr (tot bzw. Kreditkarte).
