# Changelog

Alle nennenswerten Änderungen an Setlist. Neueste zuerst.

Die Versionsnummer ist das Datum plus eine laufende Zahl (`2026-09-01.73`). Sie steht
in `version.json` und im Cache-Namen von `sw.js` — beide werden gemeinsam gesetzt,
sonst merkt die installierte App nichts von einer neuen Fassung.

<sub>Deutsch · <a href="README.en.md">English README</a></sub>

---

## 2026-12-24.1

- **Offline-Speicher:** Ein Update räumt nur noch die eigenen Caches auf. Bisher löschte es auch die anderer Apps unter derselben Adresse, etwa Riffforge.
- Die Versionsabfrage und Fehlerseiten landen nicht mehr im Cache.

## 2026-12-23.3

- **Physio-Verlauf.** Nach einer Runde fragt die Karte freiwillig nach dem Schmerz (0 bis 10). Auf der Tour steht je Verletzung der Verlauf: oben Schmerz, unten die Stufe. Die Historie zeigt beides mit an.
- **Drei Aufnäher** für 1, 4 und 12 Wochen mit drei Physio-Tagen: Gaffa, Neu bundiert, Unkaputtbar. Belohnt wird das Dranbleiben, nie ein Schmerzwert oder eine Stufe.

## 2026-12-23.2

- **Physio zählt:** Eine volle Runde ist ein Physio-Tag, Fuß und Rücken am selben Tag zählen einmal. Drei davon füllen einen Wochenplatz (höchstens einen, der Regler geht damit bis 10, die 11 bleibt sauberem Training) und halten Serie und Rang. In der Monats-Tour bekommen Verletzungstage ein eigenes Physio-Ziel. Gewichte, Tonnage, Bestwerte und Deload bleiben unberührt.

## 2026-12-23.1

- **Physio:** Zu jedem Eintrag im Injury Report lassen sich eigene Übungen in drei Stufen hinterlegen. Solange er aktiv ist, stehen sie auf Heute zum Abhaken oder als geführter Ablauf mit Uhr. Zählt nicht als Training. Gespeichert in `physio.json`, Teil der Sicherung.

## 2026-12-19.4

### Neu
- **Bau dein Set:** Eine geführte Tour in vier Schritten (Rücken, Geräte am Ort, Tempo, Vorschlag). Je Übung gibt es eine Variante, ein Fortschrittsmodell und eine Zeile „warum". Jede Zeile lässt sich ändern. Erst „Übernehmen“ schreibt: die Config und der Tausch als Anpassung im Verlauf.
- Einstieg in der Einrichtung (Klassisch 5×5, Schonend oder Bau dein Set) und im Backstage unter „Dein Set“, dort jederzeit erneut.
- Drei Vorlagen als Abkürzung: Klassisch, Schonend, Rückenfreundlich.
- Der Rückenhinweis sagt klar: Vorliebe, kein Befund. Bei Schmerzen Arzt oder Physio.

### Geändert
- Der Backstage-Schalter „Schonende Progression“ ist in „Dein Set“ aufgegangen. Die Einrichtungs-Checkbox wurde zur Wahl der Steigerungsart.

## 2026-12-19.3

### Neu
- **Mehr Geräte an den Orten:** Kabelzug, Rack oder Böcke, Beinpresse, Rudermaschine mit Brustpolster und Hex-Bar lassen sich beim Ort abhaken. Ein neuer Ort startet mit allem außer der Hex-Bar, sie ist selten. Das Studio aus den Vorschlägen bringt Kabelzug, Rack, Beinpresse und Brustrudern mit.
- Für „Bau dein Set" (folgt): Der Vorschlag richtet sich nach den Geräten am gewählten Ort und sagt, was an den anderen Orten nicht geht.

## 2026-12-19.2

### Neu
- **Übungsvarianten im Zustand (Grundlage):** Eine Variante ist eine eigene Übung mit eigenem Gewichtsverlauf und besetzt einen Platz im Workout. Der Tausch steht als Anpassung im Log und lässt sich zurücknehmen; die Grundübung behält ihr Gewicht. Varianten mit Hantel, Kabel oder Kugel zeigen keine Scheiben und keine Aufwärmsätze, und ihr Gewicht fällt beim Deload nicht auf die Stange.
- Die +/−-Knöpfe in der Einheit rechnen jetzt mit der Rundung der Übung. Vorher machte die globale 2,5-kg-Rundung aus 1,25 kg wieder 2,5 kg.

### Bleibt wie es war
- Ohne Tausch sieht alles aus wie vorher. Varianten tauchen nicht bei Aufnähern und Rekorden der Grundübungen auf.

## 2026-12-19.1

### Neu
- **Schonende Progression (Etappe 1):** Beim Einrichten gibt es einen Schalter. Bank und Press steigen in 1,25-kg-Schritten, das Rudern wird zu 3×8–12 mit Doppelter Progression (erst wenn alle Sätze 12 schaffen, steigt das Gewicht), ein Gewicht wird zwei Einheiten gehalten, das Kreuzheben bleibt 1×5.
- **Auch für bestehende Programme:** Im Backstage unter *Orte* lässt sich die Schonende Progression an- und ausschalten. Arbeitsgewichte bleiben, ausgeschaltet gehen Schritte und Satzschema auf die Einrichtungs-Werte zurück.
- **Progressionsmodelle je Übung in der `config.json`:** `progression: "doppelt"` (mit `repsMax` im Workout-Slot), `"amrap"` (letzter Satz offen, ab 10 Wiederholungen doppelter Schritt), `halten: n` (Gewicht n Einheiten wiederholen) und `rounding` je Übung.

### Behoben
- Ein `increment` von 1,25 wurde bei der globalen Rundung auf 2,5 kg zu 2,5 kg. Mit `rounding: 1.25` je Übung steigt es wirklich um 1,25.

### Bleibt wie es war
- Alte Einheiten ergeben denselben Zustand wie vorher. Ohne `progression` gilt die bisherige Regel.

## 2026-12-17.3

### Neu
- **Die Aftershow kommt von selbst:** Ab dem 31.12. (oder im Januar) geht sie beim ersten Start einmal als Popup auf. Danach wie gehabt am Jahresalbum.

## 2026-12-17.2

### Neu
- **Tourposter zur Aftershow:** Auf der Zugabe gibt es das Jahr als Hochkant-Bild zum Teilen: Headliner, Tourdaten je Monat mit besiegten Endgegnern, Gigs, Tonnen, Kilometer und der Hit. Ohne Körpergewicht.

## 2026-12-17.1

### Neu
- **Die Aftershow.** Im Merch-Stand am Jahresalbum: das Jahr als Karten zum Durchtippen — Gigs, Tonnage, Headliner, der Hit, besiegte Endgegner
  und, wenn es nach unten ging, die Waage. Bis zum 31.12. eine Vorschau. Alles wird aus den Logs gerechnet, nichts gespeichert (`js/aftershow.js`).

---

## 2026-12-12.2

### Neu
- **Das Fundbuch.** Im Merch-Stand unter dem Rang: alles, was das Training freigeschaltet hat, nach Datum. Aufnäher, Patches, Platten, Gitarren, Saiten, Plektren, Ränge und Talente; die letzten fünf sofort, der Rest auf Knopfdruck.

## 2026-12-12.1

### Neu
- **Drops für Februar bis April 2027.** „Kurzer Monat, lange Stange“, „Auferstehung“ und „Soundcheck fürs Open Air“: je Plektren, Zugabe, zwei Quests und ein Talentknoten. Sie erscheinen am jeweiligen Monatsersten.

### Geändert
- **Die Januar-Quests sind leichter.** Acht statt zehn Trainingstage, dreißig statt vierzig Tonnen.

## 2026-12-01.1

### Geändert
- **Türchen 1 sagt, was zählt.** Statt „Krafteinheit“ steht dort jetzt „5×5 (Workout A oder B)“.

## 2026-11-30.1

### Neu
- **In die Cloud sichern.** Unter *Backstage → App → Daten* öffnet der Knopf am Handy das Teilen-Menü: iCloud Drive, Google Drive oder Dropbox, ohne GitHub und ohne neues Konto. Am Rechner wird die Datei heruntergeladen, mit Hinweis, wohin damit. CSV und Strava-Text nehmen denselben Weg.

### Behoben
- **Teilen nach langem Sammeln.** Gilt der erste Tipp nicht mehr, liegt die Datei bereit und der zweite öffnet das Menü.

## 2026-11-29.26

### Geändert
- **Der Adventskalender nennt die Talentpunkte.** Kartentext, ◆-Hinweis und die Ansage nach der Einheit sagen jetzt, dass ein Fundstück-Türchen neben dem Plektrum einen Talentpunkt bringt und der ganze Kalender 3. An der Rechnung ändert sich nichts.

### Behoben
- **Türchen 9 konnte unlösbar werden.** Es zählte nur der Kettlebell-Kurs, und der lässt sich nach der letzten Einheit nicht wiederholen. Jetzt zählt auch Mosh Pit, und der Text sagt, welcher Kurs gemeint ist.
- **Die Ansage nach der Krafteinheit sah die Einheit selbst nicht.** Sie wurde vor dem Speichern gerechnet, ein gerade verdientes Plektrum, ein Glückspunkt oder ein erledigtes Türchen blieb deshalb unerwähnt. Jetzt zählt die beendete Einheit mit.

---

## 2026-11-29.25

### Neu
- **Hantelscheiben: Belohnungen für Scheiben laden.** Eine dritte Sammlung am Merch-Stand neben Saiten und Postern: sieben Scheiben (1,25 bis 25 kg) in der Farbe und Größe aus dem Spiel, jede mit eigenem Pixelbild. Sie liegen ab einem Bestwert von 3, 5, 8, 11, 14, 18 und 22 richtigen Aufgaben bereit, vom kleinen zum großen Gewicht. Wie die Poster gehören sie nur dem Gerät; es wird nichts in den Log geschrieben. Schaltet ein neuer Bestwert eine Scheibe frei, meldet das ein Banner.

## 2026-11-29.24

### Geändert
- **Riff nachspielen bekommt mehr Finesse.** Punkte zeigen, wie lang die Folge ist und wie weit du bist (beim Vorspielen leuchten sie mit, beim Nachspielen füllst du sie). Ist die Folge geschafft, erscheint wie bei Scheiben laden ein Pixel-Häkchen, dazu ein kurzer aufsteigender Klang, und die nächste Folge kommt nach 1,4 Sekunden. Bei einem Fehler zeigt ein rotes Pixel-Kreuz das Ende an, die getippte Saite wird rot und die richtige grün, damit du siehst, wo es hakte, dazu ein tiefer Patzer-Ton. Alles über Klassenwechsel, ohne Animation; der Ton folgt weiter dem Schalter *Ton: an/aus*. Ton und Schließen stehen in einer Zeile, damit der Dialog auf ein kleines Handy passt.

## 2026-11-29.23

### Geändert
- **Scheiben laden zeigt beide Seiten und feiert den Treffer.** Die Scheiben liegen jetzt links und rechts auf der Stange (gespiegelt). Stimmt das Gewicht, bleibt die geladene Stange 1,5 Sekunden stehen, ein kleines Pixel-Häkchen erscheint, dann kommt die nächste Aufgabe. Die Uhr steht in dieser Pause und Tipps werden ignoriert, die Pause kostet also keine der 60 Sekunden.

## 2026-11-29.22

### Neu
- **Scheiben laden: ein stilles Zweitspiel.** Oben steht ein Zielgewicht, die Stange wiegt 20 kg. Du tippst Scheiben (25 bis 1,25 kg) auf eine Seite, die andere zählt mit; stimmt das Gewicht, kommt sofort die nächste Aufgabe, und die Aufgaben werden schwerer (bis zu sechs Scheiben je Seite). Zu viel aufgeladen kostet 5 Sekunden und zeigt die richtige Beladung. Eine Runde dauert 60 Sekunden gegen die Wanduhr, gezählt werden die richtigen Aufgaben. Kein Ton, keine Vibration, kein Audiokontext. Die Rechnung nutzt den Plattenrechner der Einheit. Der Bestwert liegt nur auf dem Gerät; ein Sammelstück gibt es dafür nicht.
- **Pausenspiel mit Auswahl.** Der Knopf in der Pausenleiste öffnet jetzt eine kleine Auswahl: Riff nachspielen (mit Ton) oder Scheiben laden (still). Am Merch-Stand stehen beide Spiele nebeneinander.

## 2026-11-29.21

### Geändert
- **Riff nachspielen klingt jetzt nach Gitarre.** Jede Saite ist ein verzerrter Power-Chord in echter Lage (E2 bis e4), aus Web Audio nachgebaut nach dem Zugabe-Knopf von Roadie: drei verstimmte Sägezähne, harte Verzerrung, Hoch- und Tiefpass. Bei einem neuen Bestwert spielt eines von sieben Riffen als Belohnung, mit Kick und Snare; welches, folgt aus dem Bestwert.
- **Der Stumm-Schalter am iPhone schaltet das Spiel nicht mehr ab.** Solange *Ton: an* steht, läuft der Ton des Spiels über die Audio-Sitzung `playback` und wird danach zurückgestellt. Die Signaltöne im Training bleiben unberührt: Sie mischen sich neben Musik und folgen dem Stumm-Schalter. Das setzt Safari ab iOS 16.4 voraus; ohne diese Schnittstelle bleibt alles wie bisher.

## 2026-11-29.20

### Geändert
- **Aus H wird B.** Die fünfte Saite heißt in *Riff nachspielen* und bei den Saiten am Merch-Stand jetzt B statt H, passend zur Gitarrenwelt und zum englischen Text.

## 2026-11-29.19

### Neu
- **Riff nachspielen geht auch ohne Ton.** Im Dialog schaltet *Ton: an/aus* den Klang der Saiten ab; das Spiel läuft dann allein über das Aufleuchten. Die Wahl merkt sich nur das Gerät, die Voreinstellung bleibt „an“.

## 2026-11-29.18

### Geändert
- **Riff nachspielen ersetzt Takt halten.** Takt halten war zu leicht und zu öde: Wer wild tippte, bekam trotzdem Punkte. Jetzt leuchten und klingen sechs Saiten in einer Folge auf, du tippst sie nach. Jede geschaffte Runde hängt eine Saite an, ein falscher Ton beendet das Spiel, und gezählt wird die längste Folge. Der Knopf in der Pausenleiste und *Jetzt spielen* am Merch-Stand öffnen dasselbe Spiel. Der Bestwert liegt weiter nur auf dem Gerät, aber in einem neuen Schlüssel: die alten Takt-Punkte zählen nicht mehr, die Poster hängen bei 4, 6, 8, 10, 13 und 16 Saiten und sind neu zu verdienen.

## 2026-11-29.17

### Neu
- **„Jetzt spielen“ am Merch-Stand.** Unter den Postern startet ein Knopf *Takt halten* auch ohne Einheit. Das Spiel läuft bis *Schließen*; ein neues Poster hängt danach gleich an der Wand.

## 2026-11-29.16

### Neu
- **Saiten und Poster: zwei Sammlungen am Merch-Stand.** Sechs Saiten (hohes e bis tiefes E) werden an 3, 10, 25, 50, 100 und 200 verschiedenen Trainingstagen aufgezogen. Sie fallen aus dem Log und sind auf jedem Gerät gleich. Sechs Poster (Garage, Blitz, Totenkopf, Flamme, Arena, Krone) hängen ab einem Bestwert von 15, 30, 50, 75, 100 und 150 Punkten bei *Takt halten*. Der Bestwert gehört nur dem Gerät, also auch die Poster. Jedes Stück hat sein eigenes Pixelbild (`assets/pixel/sammlung.png`); ein neues Poster meldet ein Banner.

### Behoben
- `version.json` war leer und ist wieder gefüllt, sonst erkennt die App keine neue Fassung.

## 2026-11-29.15

### Neu
- **Unplugged, Mobility-Kurs und Jam überleben einen Absturz.** Wie bei den anderen Einheiten (Krafttraining, Kurs, Mosh Pit, Curls): Auf Heute steht eine Karte „Unfertige Einheit“ mit **Fortsetzen** und **Verwerfen**. Bei Unplugged und Mobility-Kurs fällt der Plan aus Seed (und Datum bzw. Länge und Leise-Wahl), gesichert ist nur die Stelle („Unplugged · Abschnitt 5 von 31“); der laufende Abschnitt beginnt von vorn. Beim Jam sind es Laufzeit und, zu zweit, der Stand der beiden („Jam · Laufzeit 12:30“); die Uhr steht nach dem Fortsetzen und läuft mit „Weiter“. Der Stand liegt nur auf dem Gerät und verschwindet mit Fertig, Abbrechen und Zurück, nach 18 Stunden und wenn der Plan nicht mehr passt (zum Beispiel anderer Ort).

## 2026-11-29.14

### Neu
- **Takt halten: ein Minispiel für die Satzpause.** In der Pausenleiste liegt unter der Zeit ein kleiner Knopf. Ein Ring pulsiert im Takt (100 BPM), du tippst im Rhythmus: perfekt gibt 3 Punkte, gut 1, daneben setzt die Serie zurück, fünf in Folge geben einen Bonuspunkt je Tipp. Das Spiel endet mit der Pause. Der Bestwert liegt nur auf dem Gerät, nichts geht in den Log oder in den Abgleich. Keine Animation, nur ein Klassenwechsel; Texte auf Deutsch und Englisch.

## 2026-11-29.13

### Neu
- **Mosh Pit und Curls überleben einen Absturz.** Wie beim Krafttraining und beim Kurs: Der Stand (abgehakte Sätze, Kugeln, Wiederholungen, Zeit) wird bei jedem Satz und beim Verbergen der Seite gesichert, nur auf dem Gerät. Auf Heute steht eine Karte „Unfertige Einheit“ („Mosh Pit · 4 von 9 Sätzen“) mit **Fortsetzen** und **Verwerfen**. Der Stand verschwindet mit Abschließen und Zurück, nach 18 Stunden und wenn er nicht mehr zum geplanten Plan passt. Max-Out bleibt ungeschützt: ein einziges Formular, bei dem sich der Aufwand nicht lohnt.

## 2026-11-29.12

### Neu
- **Der Kettlebell-Kurs überlebt einen Absturz.** Wie beim Krafttraining (2026-11-29.10), jetzt für den Kurs: Der Stand wird nach jedem Schritt, bei jeder Bewertung und beim Verbergen
  der Seite gesichert (Woche und Tag der Einheit, Schritt, Zeit, Kugeln, Bewertung, „geschafft“). Auf Heute steht dann eine zweite Karte „Unfertige Einheit“
  („Kettlebell-Kurs · Woche 3, Tag B · Schritt 7 von 24“, oder „fertig, noch bewerten und speichern“) mit **Fortsetzen** und **Verwerfen**. Fortsetzen beginnt den laufenden
  Schritt von vorn; ist der Kurs schon zu Ende, kommt die Bewertung zurück. Der Stand liegt nur auf dem Gerät, verschwindet mit „Speichern“ und „Abbrechen“, verfällt nach 18 Stunden und
  wird verworfen, wenn er nicht mehr zur geplanten Einheit passt.
- Noch ohne Schutz: Jam, Unplugged, Mobility-Kurs, Mosh Pit, Curls und Max-Out.

---

## 2026-11-29.11

### Geändert
- **Der Handschlag zu zweit geht jetzt per Code, ein Schritt je Person, ohne Link.** Bisher: Einladung teilen, Link öffnen, Antwort zurückschicken, noch ein Link. Auf dem iPhone
  öffnet ein Link Safari, und das hat einen eigenen Speicher, getrennt von der installierten App; die Antwort kam dort nicht an. Jetzt: Die erste Person checkt mit dem Namen
  der anderen ein, die App zeigt einen vierstelligen Code groß zum Vorlesen. Die zweite Person gibt ihn unter „Oder: Code bekommen?“ ein (mit dem Namen der ersten) und
  ist sofort bestätigt; die erste tippt „… hat den Code eingegeben“. Keine Nachricht, kein Link, keine Einladung zum Einfügen.
- **„Bestätigt“ heißt jetzt:** beide haben denselben Code eingegeben. Die Telefone gleichen nichts miteinander ab (ohne Server geht das nicht), und der alte Handschlag
  hat auch nichts geprüft; fälschungssicher war er nie und soll es nicht sein. Der Beleg bleibt der Gig-Log am selben Tag.
- **Eine Zeile je Partner und Tag.** Stand für denselben Partner am selben Tag zweimal da (eine alte Einladung und eine neue Bestätigung), zeigt die App nur noch eine,
  die bestätigte.
- Die Datei je Verabredung unter `zusammen/` bleibt gleich aufgebaut, nur `code` kommt dazu. Bestehende Verabredungen, Tage und Aufnäher ändern sich nicht. Alte Links
  gelten weiter, und eine alte, noch offene Verabredung lässt sich mit einem Tipp bestätigen.

---

## 2026-11-29.10

### Neu
- **Die Einheit überlebt einen Absturz.** Bisher lag eine laufende Einheit nur im Arbeitsspeicher und wurde erst mit „Geschafft“ geschrieben; stürzte die App ab oder
  beendete das System sie im Hintergrund, waren alle abgehakten Sätze weg. Jetzt wird der Stand nach jedem Satz, jeder Gewichtsänderung, jedem Haken (Soundcheck, Zugabe,
  Mobility, Aftershow) und beim Verbergen der Seite auf dem Gerät gesichert. Beim nächsten Öffnen steht oben auf Heute die Karte **„Unfertige Einheit“**
  („Workout B · 7 von 15 Sätzen · gestartet 10:12“) mit **Fortsetzen** und **Verwerfen**. Fortsetzen plant neu und legt die gesicherten Eingaben darauf.
- Der Stand liegt nur auf diesem Gerät, nie im Datenrepo. Er verschwindet mit „Geschafft“ und beim Abbrechen, verfällt nach 18 Stunden und wird verworfen, wenn er kaputt
  ist oder nicht mehr zu den geplanten Übungen passt (nichts wird untergemischt).
- Gilt vorerst für das Krafttraining (5×5). Jam, Kurs, Unplugged, Mosh Pit und Max-Out sichern noch nicht.

---

## 2026-11-29.9

### Behoben
- **Die App lud nicht mehr** (Fassung 2026-11-29.8): Dem Debug-Schalter fehlte in `app.js` die Importzeile, die Seite brach beim Laden mit „DBG is not defined“ ab. Der
  Debug-Schalter für die Monats-Tour ist wieder entfernt; der Akku bleibt. Wer `.8` geladen hat, bekommt mit dieser Fassung wieder eine funktionierende App
  (bei der installierten App ggf. zweimal öffnen).

### Geändert
- **Schutz gegen diese Fehlerart:** Ein neuer Test (`tests/importe.test.js`) prüft den Quelltext aller Module: Jedes benutzte Modul-Kürzel (`M.`, `DR.`, `TA.` …) muss
  importiert sein, und jedes importierte muss benutzt werden. Bisher sah das weder `node --check` noch ein anderer Test, weil `app.js` in den Tests nicht läuft.

---

## 2026-11-29.7

### Neu
- **Ein kleines Versteck für müde Tage.** Wer es findet, sieht einen Akku, der sich auflädt, während der Roadie einen Espresso bringt, und bekommt einen Satz zum
  Durchhalten (fünf, der Satz des Tages fällt aus dem Datum). Nichts wird gezählt, gebucht oder gespeichert, und es gibt nichts zu holen. Nur auf Heute, nie in
  einer Einheit; mit „Bewegung reduzieren“ lädt er nicht, er steht sofort voll da. Antippen oder Esc schließt ihn.

---

## 2026-11-29.6

### Neu
- **Titel „Veteran 2026“.** Sobald ein Jahresalbum fertig ist (ab dem 31.12., für jedes Jahr mit mindestens einem Track), schaltet es den Titel „Veteran <Jahr>“ frei.
  Wählbar auf der Talente-Seite wie die anderen Titel; die Album-Karte sagt, dass er da ist. Nichts wird gespeichert, der Titel fällt aus dem Log.

---

## 2026-11-29.5

### Neu
- **Vitrine.** Im Merch-Stand unter dem Drop: die seltenen Plektren (episch, die Zugaben und der Lohn der Quests), die du schon hast, groß und an einem Ort, über
  alle Monate. Mit Fakt und Quelle, wo der Drop sie nennt.
- **Lieblingsplektrum.** Der Stern an einem verdienten Plektrum (im Drop oder in der Vitrine) macht es zum Lieblingsplektrum: Es steht in der Vitrine vorn, auch
  wenn es ein gewöhnliches ist. Nur Optik, und die Wahl merkt sich nur dieses Gerät.
- **Eine Seltenheitsskala** (grau, weiß, grün, blau, lila, gelb) als Farben `--sel-*`, in beiden Themen mit lesbarem Kontrast: gewöhnlich weiß, selten blau,
  episch lila, die Zugabe gelb; der Lohn einer Quest folgt ihrer Stufe. Plektren tragen sie als Balken, die Quest-Stufen als Schriftfarbe.

---

## 2026-11-29.4

### Neu
- **Zwei neue Punktequellen für den Talentbaum.** Ein **ganzer Drop** (alle Plektren, dazu die Zugabe) gibt 2 Punkte, und jede **komplette Aufnäher-Leiter**
  (mindestens drei Stufen, alle erreicht) gibt 1 Punkt, etwa die Serien, Touren, Kilometer oder die Platten eines Lifts. Beides fällt aus dem Log; unter
  „Woher die Punkte kommen“ stehen die Quellen mit Anzahl.
- **Titelwahl.** Auf der Talente-Seite wählst du einen deiner Titel (Eisenträger, Meister, Synergien …). Der gewählte steht beim Rang im Merch-Stand und unter der
  Kutte. Die Wahl merkt sich nur dieses Gerät.

---

## 2026-11-29.3

### Neu
- **Der Ast „Stil“ im Talentbaum, rein optisch.** Dunkle Wäsche, Schwarzes Leder und Feldjacke schalten Looks für die Kutte frei; dann die Weggabelung
  **Goldnaht** oder **Chromnieten**; der **Stilmeister** macht die ganze Kutte golden (nach Goldnaht) oder chromsilbern (nach Chromnieten). Dieser Ast ändert
  nichts an Quests oder Training und zählt nicht zum Rückenpatch „Meister“ (der bleibt bei den vier Trainings-Ästen).
- **Looks an der Kutte.** Wer mehr als Denim hat, wählt unter der Weste den Look; die Wahl merkt sich nur dieses Gerät. Die Weste gibt es in acht Paletten
  (`assets/pixel/kutte.png`, Quelle `tools/pixel-kutte.mjs`).

---

## 2026-11-29.2

### Geändert
- **Talente-Seite als Baum.** Jeder Ast ist eine Spalte mit einem Pfad aus Knoten und Markern (leer, bereit in Stahlblau, gekauft in Bernstein), dazu ein
  Fortschrittsbalken je Ast. Die Weggabelung steht als gestrichelter Kasten „Wähle einen Weg“ mit „oder“ dazwischen; der nicht gewählte Weg ist durchgestrichen.
  Der Meister steht am Ende, beschriftet. Ein frisch gekauftes Talent ist kurz umrandet.
- **Woher die Punkte kommen.** Aufklappbar auf der Talente-Seite: Punkte nach Quelle (Quests, Advent, Glückstage) mit Anzahl.
- **Synergien als Karten** unter dem Baum: aktiv in Bernstein, sonst gedämpft, mit den beiden Talenten, die sie verbinden.
- Die Seite wird in `js/talentansicht.js` gezeichnet (rein und getestet); `app.js` reicht nur den Stand und die Texte hinein.

---

## 2026-11-29.1

### Neu
- **Talentbaum mit Weggabelung, Meister und Synergien** (Vorbild: Backstage). Jeder der vier Basis-Äste führt von seinen Talenten in eine **Weggabelung**
  (zwei Talente für je 4 Punkte, nur eines von beiden) und endet in einem **Meister** (5 Punkte, gibt den Titel: Eisenmeister, Kugelmeister, Gelenkmeister,
  Disziplinmeister). Die Wahl bleibt, wie alles im Talentbaum. Gabel und Meister hängen am letzten Basis-Talent; was später mit einem Drop dazukommt,
  schiebt sich davor und ist freiwillig, so geht nichts verloren, was schon gekauft ist.
- **Vier Synergien**, kostenlos und von selbst: zwei Talente aus verschiedenen Ästen schalten gemeinsam eine kleine Quest-Erleichterung oder einen Titel frei
  (Schwerer Schwung, Geschmeidige Folge, Eiserner Wille, Rundumschlag).
- **Deckel:** Alle Erleichterungen zusammen senken ein Tonnen-Ziel höchstens auf 70 %, ein Lift-Ziel um höchstens 7,5 kg und verzeihen höchstens drei Lücken.

### Geändert
- Der Rückenpatch „Meister“ verlangt jetzt die Meister aller vier Äste (statt aller Basis-Talente). Die Titel-Zeile „Gemeistert: …“ zeigt die neuen Meister-Titel.

---

## 2026-11-28.5

### Geändert
- **Wochenkarte nennt, was am selben Tag noch war.** Ein Tag zählt weiter als eine Einheit. Eine Fahrt neben dem Kurs (oder 5×5, Jam …) fiel dabei bisher
  komplett aus der Karte. Jetzt steht sie unter dem Platz: `✓ Kettlebell-Kurs · Sa` mit `+ Rad · 62 MIN · 18.5 KM`. Zählung, Wochenregler und Plätze
  ändern sich nicht; mehrere Fahrten eines Tages werden addiert.

---

## 2026-11-28.4

### Geändert
- **Kuttenansicht heller.** Die Weste ist jetzt ausgewaschenes Denim mit heller Naht und hellen Nieten, damit sie sich von den dunkelblauen Aufnähern
  und vom Hintergrund abhebt. Die obere Reihe der Aufnäher hängt etwas tiefer und ragt nicht mehr über den Armausschnitt.
- **Rückseite der Kutte.** Der Rocker sagt jetzt „Lift Heavy Shit“. Die Rang-Szene ist von der Rückseite weg (der Rang steht unter der Weste); der
  Rückenpatch sitzt in der Mitte, und ohne Patch steht dort, wie man den ersten verdient.

---

## 2026-11-28.3

### Neu
- **Kuttenansicht.** Im Merch-Stand über der Aufnäher-Liste: die Kutte als Pixelweste zum Umdrehen. Vorne hängen die zwölf zuletzt verdienten Aufnäher
  (darunter steht, wie viele es insgesamt sind), hinten der Rocker „Setlist“, der getragene Rückenpatch und die Szene deines Rangs. Der Knopf
  „Rückseite zeigen“ dreht sie um; mit „Bewegung reduzieren“ springt sie ohne Drehung. Alles aus den Logs gerechnet, nichts gespeichert
  (`js/kuttenansicht.js`, die Weste aus `tools/pixel-kutte.mjs`).

---

## 2026-11-28.2

### Neu
- **Rückenpatches.** Sechs große Aufnäher hinten auf der Kutte, jeder die Spitze einer Leiter, die es schon gibt: Headliner und Legende (Rang),
  Adamant (1000 t), Endgegnerjäger (12 besiegte Monate), Dauerbrenner (26 Wochen Soundcheck in Folge) und Meister (alle vier Äste gemeistert).
  Im Merch-Stand unter der Kutte; verdiente stehen farbig da, die übrigen als grauer Umriss mit Stand. Welcher hinten hängt, merkt sich nur dieses
  Gerät, der Rest fällt aus dem Log (`js/backpatches.js`, Motive aus `tools/pixel-backpatches.mjs`).
- **Meisterschaft im Talentbaum.** Ein Ast ist gemeistert, wenn alle seine Basis-Talente da sind; das gibt den Titel „Meister der Kraft“ (Kugel,
  Beweglichkeit, Disziplin). Kein neuer Knoten und keine Kosten; Talente, die später mit einem Drop dazukommen, zählen nicht mit, damit kein Titel verloren geht.

---

## 2026-11-28.1

### Neu
- **Jahresalbum.** Im Merch-Stand unter den Tourshirts: jede Woche mit mindestens einer Einheit ist ein Track, mit Songtitel, Spieldauer und einem
  Pixel-Cover. Ein Encore steht am Track, wenn der Wochenregler auf elf stand; dazu der Wochen-Soundcheck und ein gefallener Monats-Endgegner.
  Wochen ohne Einheit fehlen einfach. Bis zum 31.12. ist es eine Vorschau. Alles wird aus den Logs gerechnet und nichts gespeichert
  (`js/album.js`).

---

## 2026-11-22.4

### Geändert
- **Talente werden teurer.** Ein Knoten kostet jetzt so viele Punkte, wie er in seinem Ast steht (1, 2, 3 …; der vierte Disziplin-Knoten 4). Auf der
  Talente-Seite steht der Preis an jedem Knoten. Wer schon Knoten ab der zweiten Stufe hat, behält sie; die freien Punkte werden mit den neuen Preisen
  neu gerechnet und können dadurch bei null stehen, bis neue dazukommen.

---

## 2026-11-22.3

### Neu
- **Talente.** Ein Baum aus Ästen und Knoten, den du mit Punkten freischaltest; zu sehen als Zusammenfassung im Merch-Stand und auf einer eigenen Seite.
  Anfangs vier Äste (Kraft, Kugel, Beweglichkeit, Disziplin). Neue Äste und Knoten kommen mit den Drops (Feld `aeste`); der Dezember bringt den Ast
  „Winter“ und einen vierten Knoten für die Disziplin, der Januar einen dritten für die Kugel.
- **Punkte aus dem Log.** Eine erfüllte epische Quest gibt 1 Punkt, eine legendäre 2, jedes Fundstück-Türchen im Advent 1, der ganze Kalender 3, und
  selten gibt es einen nach einem Training (jeder zwölfte Trainingstag, über einen Hash des Datums gewählt, also nicht gewürfelt).
- **Wirkung nur auf Quests.** Ein Knoten gibt einen Titel oder erleichtert ein Quest-Ziel (Tonnen, Lift-Gewicht, Mobility als Trainingstag,
  verzeihbare Lücke in einer Wochen-Folge, der letzte Tag des Vormonats). Plan, Rang, Gewichte und Serie bleiben unberührt.
- **Neue Log-Art `talent`.** Ausgegeben wird mit einem Eintrag, append-only und ohne Einfluss auf Serie, Rang oder Plan (`KEIN_TRAINING`, `applyLog`
  lässt ihn aus der Historie). Neu verteilen gibt es nicht.

---

## 2026-11-22.2

### Geändert
- **November-Quests einfacher.** „Fünf im November“ (5 statt 10 Trainingstage) und „Ohne Pause“ (2 statt 3 Wochen in Folge), damit sich schnell zeigt,
  dass die Quests funktionieren. Die Quest-Plektren heißen jetzt „Fünferpack“ und „Durchhalter“ (Text angepasst).

---

## 2026-11-22.1

### Neu
- **Quests auch im November.** Der laufende Drop bekommt zwei: „Zehn im November“ (10 Trainingstage, episch) und „Ohne Pause“ (3 Wochen in Folge,
  legendär), mit je einem eigenen Quest-Plektrum als Lohn. Gezählt werden die Tage ab dem 1.11.

---

## 2026-11-21.8

### Neu
- **Quests.** Jeder Drop trägt zwei Quests: eine epische und eine legendäre, mit einer Regel, die der Log von selbst prüft (Trainingstage im Monat,
  Wochen in Folge, bewegte Tonnen, ein sauberer Lift ab einem Zielgewicht). Der Lohn ist ein eigenes Quest-Plektrum, das es sonst nirgends gibt.
  Gezählt werden nur Tage im Monat des Drops; ein verpasster Monat lässt sich nicht nachholen. Zu sehen sind sie im Merch-Stand mit Fortschritt,
  und der Ansager sagt eine erfüllte Quest an (pro Gerät nur einmal). Dezember: „Die zwölf Nächte“ (12 Trainingstage) und „Ohne Winterpause“ (4 Wochen
  in Folge); Januar: „Zehn im Januar“ und „Vierzig Tonnen“. Die Zugabe eines Drops hängt nicht an den Quests.

---

## 2026-11-21.7

### Behoben
- **„Neu in Setlist“ sah aus wie eine Tabelle.** Die Zeilen erbten die Kartenregel für Tabellenzeilen (Trennlinie über jeder Zeile, großer Einzug).
  Jetzt steht ein Satz je Zeile ohne Linie und ohne Einzug.

---

## 2026-11-21.6

### Behoben
- **Karten auf Home lagen an der Knopfzeile an.** Die Karten „Neu in Setlist“, Drop und Adventskalender hatten oben keinen Abstand, und ihr Eckrahmen
  (4 px nach außen) überlappte die Knöpfe, vor allem Max-Out. Jetzt haben sie 16 px Luft oben und unten.

---

## 2026-11-21.5

### Neu
- **„Neu in Setlist“ nach einem Update.** Auf Home steht eine leise Karte mit den sichtbaren Änderungen seit dem letzten Besuch, kein Popup und nie
  in einer Einheit. Sie bleibt, bis „Gesehen“ gedrückt wird; gemerkt wird nur die Versionsnummer, pro Gerät. Wer die App zum ersten Mal öffnet,
  sieht sie nicht. Gepflegt wird sie in `js/neu.js` (eine Zeile deutsch und englisch je Auslieferung, nur was Nutzer sehen); der Test prüft Form und
  Reihenfolge.

---

## 2026-11-21.4

### Neu
- **Alle Drops im Merch-Stand.** Bisher stand dort nur der Drop des laufenden Monats; ein verdientes Plektrum aus einem früheren Monat war nach dem
  Wechsel nicht mehr zu sehen, obwohl es weiter zählte. Jetzt stehen alle Drops bis heute da, der neueste offen, die früheren eingeklappt mit
  „n von m“.
- **Fundstück-Türchen markiert.** Im Adventskalender trägt ein ◆, hinter welchen Türchen ein Plektrum aus dem Dezember-Drop hängt.
- **Januar-Drop „Neues Jahr, neue Last“** (ab 1.1.2027): vier gewöhnliche, zwei seltene und ein episches Plektrum und eine Zugabe, die Fakten an
  den Quellen nachgelesen.

---

## 2026-11-21.3

### Neu
- **Der Gurt zählt jetzt auch Mosh Pit.** Swing, Goblet-Squat und Press bekommen je ein Plektrum, verdient nach drei Tagen mit geschafftem
  Ziel. Ein Satz muss dafür erledigt sein; sauber ist die Übung, wenn das Ziel der Einheit geschafft war. Kurs und Curls bleiben außen vor,
  ihre Logs führen keine einzelnen Übungen. Der Kraft-Lift „press“ und die Mosh-Pit-Übung „press“ sind getrennte Plektren.

## 2026-11-21.2

### Neu
- **Der Adventskalender.** Vom 1. bis 24.12. geht jeden Tag ein Türchen auf, nachholen geht bis Silvester. Hinter jedem steckt eine kleine
  Mission (eine Krafteinheit, zehn Minuten Mobility, drei Trainingstage in Folge, ein sauberer Krafttag …), und erledigt ist sie **von selbst**,
  sobald der Log sie zeigt: ab dem Tag des Türchens bis zum 31.12. Es gibt nichts abzuhaken und nichts zu speichern, nur das Aufmachen merkt sich
  das Gerät. Die Türchen liegen pro Jahr in fester, gemischter Reihenfolge, die 24 sitzt am Ende. Alle 24 erledigt: der Aufnäher **Advent**.
- **Dezember-Drop „Kerzen und Kabel“.** Fünf Plektren hängen an den Türchen 6, 11, 15, 19 und 22, die übrigen kommen wie gewohnt über
  Übungstage, dazu Fakten mit Quelle und die Zugabe.

## 2026-11-21.1

### Neu
- **Der Gurt: ein Plektrum je Übung.** Wer einen Lift an drei verschiedenen Tagen sauber geschafft hat, hängt sein Plektrum an den Gurt im
  Merch-Stand. Farbe und Form kommen aus der Kennung des Lifts, es wird nichts gewürfelt und nichts gespeichert: Das Plektrum wandert mit den
  Logs. Leise Eigenschaften, nirgends beworben: Metall ab zehn sauberen Tagen, Patina ab zehn und 25 Spieltagen, Staub, wenn ein Lift länger
  als 30 Tage ruht (einmal wieder gespielt, glänzt es).
- **Drop des Monats.** Jeder Monat bringt ein Thema mit gewöhnlichen, seltenen und epischen Plektren (3, 8 und 14 Übungstage im Monat) und einer
  Zugabe, die erst erscheint, wenn alle anderen hängen. Seltene und epische Plektren tragen einen Fakt mit Quelle. Der Drop ist Datensatz in
  `js/drops-daten.js`; eine Karte auf Home weist darauf hin, bis „Gesehen“ oder „Zum Gurt“ gedrückt wurde (pro Gerät). Ein verpasster Monat lässt sich nicht nachholen.
- **Der Roadie spricht aus dem Tag.** Der erste Tipp auf ihn zeigt den Satz des Tages (derselbe Tag, derselbe Satz), der auch auf den letzten
  Lift eingehen kann; im Abschluss kommt ein neues Plektrum zuerst. Das hängt weiter am Schalter des Ansagers.

## 2026-11-19.1

### Neu
- **Das Gym lässt sich mitten im Training wechseln.** Der Ort-Knopf, bisher nur auf Home und im Jam, steht jetzt auch im Kopf
  von Kraft, Kettlebell-Kurs, Mosh Pit, Curls, Unplugged und Mobility. Wer vergessen hat, ihn vor dem Start umzustellen,
  tippt ihn an: Die Einheit landet mit dem richtigen Ort in der Tour. Der Plan bleibt dabei, wie er ist, abgehakte Sätze
  gehen nicht verloren. Neu gezeichnet werden nur die Scheibenangaben (Stange und Aufwärmsätze im Kraft-Training, Kugel im
  Kurs). Bei Curls bleibt der beim Start gewürfelte Übungsvorrat, nur der gespeicherte Ort ändert sich.

## 2026-11-18.3

### Neu
- **Mobility als geführter Kurs.** Der Mobility-Knopf auf Home öffnete nur die Liste in der Bibliothek. Jetzt startet er vier
  Übungen, durch die die Uhr führt: je Seite erst links, dann rechts, fünf Sekunden zum Wechseln, zehn zwischen den
  Übungen, in der Pause steht schon, was als Nächstes kommt. Rund sieben Minuten, der Bildschirm bleibt an, Vibration
  beim Wechsel (Ton nur, wenn bei Unplugged „Egal“ gewählt ist). Je eine Übung aus Hüfte, Brust/Schulter und Fuß/Bein, die
  vierte aus dem Rest; die Auswahl bleibt den Tag über gleich und ⟳ würfelt neu. Verletzungssperren gelten. Gespeichert wird
  ein normaler Mobility-Eintrag mit allen Übungen und der Dauer: Wochenzähler, **Gelenkig**, Historie und CSV-Export
  laufen weiter wie bisher. Die Liste mit „Heute gemacht“ bleibt in der Bibliothek, ein Link in der Ansicht führt hin.
  Die Ausführungshinweise je Übung sind neu geschrieben und noch nicht fachlich gegengeprüft.

## 2026-11-18.2

### Behoben
- **Die App startete nicht mehr.** Mit 2026-11-18.1 kam `js/strava.js` unter dem Namen `ST` in `js/app.js`, der dort schon
  für `js/stats.js` vergeben war. Der Browser brach beim Laden mit „Identifier 'ST' has already been declared“ ab und
  zeigte nichts an. Der Strava-Import heißt jetzt `SV`. Wer die App schon installiert hat, bekommt sie mit dieser
  Version wieder: der Cache-Name hat sich geändert, die kaputte Fassung wird ersetzt.

## 2026-11-18.1

### Neu
- **Für Strava kopieren.** Nach Kraft (A/B), Kettlebell-Kurs, Jam und Mosh Pit steht auf dem Geschafft-Screen ein Knopf,
  der die Einheit als Text in die Zwischenablage legt: je Übung eine Zeile pro Satz, „Satz 2: 5 Wdh × 80 kg“. In Strava
  fügst du ihn beim Krafttraining ein oder lässt ihn scannen. Kraft und Mosh Pit liefern die echten Wiederholungen. Kurs und Jam
  speichern nur den Plan des Tages, der Text zeigt ihn als gemacht, mit dem eingetragenen Gewicht. Geht die
  Zwischenablage nicht, kommt eine `.txt`. Curls und Unplugged haben im Log kein Gewicht und keine Wiederholungen, dort
  gibt es keinen Knopf. Ob Strava genau dieses Format ohne Nacharbeit annimmt, ist nicht belegt.

## 2026-11-14.4

### Neu
- **Wieder auf der Waage.** Nach einer Wiegepause von einer Woche oder länger bekommt die erste Waage einen Satz im
  Plakat: „Nach 17 Tagen Pause: 91,4 kg, 0,8 kg unter deinem Schnitt von davor.“ Verglichen wird mit dem 7-Tage-Schnitt
  vor der Pause, nicht mit dem letzten Einzelwert. Die Zeile wertet nicht, steht in Stahl statt in einer Signalfarbe und
  verschwindet von selbst: mit dem zweiten Wiegen, spätestens nach zwei Tagen. Gespeichert wird dafür nichts.

## 2026-11-14.3

### Behoben
- **Der Punkt am Gewichts-Chip blieb bei alter Waage rost oder rot.** Das Plakat schweigt seit 2026-11-14.1 zu einem
  Trend, dessen letzte Waage eine Woche oder länger her ist. Der Chip darunter leuchtete trotzdem weiter in Signalfarbe.
  Jetzt treten Punkt und Detailzeile dann in Grau zurück. Stufe und „Letzte Waage vor N Tagen“ stehen weiter da.

## 2026-11-14.2

### Neu
- **Stimmgerät: ein Aufnäher fürs Wiegen.** Die Waage ist der Tuner: Sie zeigt nur an, wo du stehst. Eine Woche (Mo–So) mit
  mindestens drei Wiegetagen zählt, die Wochen müssen nicht am Stück sein, und es wird nie weniger. Eine Woche heißt
  „Gestimmt“, vier „Stimmstabil“, zwölf „Absolutes Gehör“, jede Stufe mit eigenem Pixelbild (Stimmgabel, Zeiger in der
  Mitte, Kopfplatte). Belohnt wird das Messen, nicht die Zahl: Was auf der Waage steht, spielt keine Rolle. Die Leiter
  gibt es nur mit verbundener Waage, gezählt wird ab der ersten Einheit.

### Behoben
- **Aufnäher mit Waage hingen am 90-Tage-Fenster.** Die Kutte wird bei jedem Start neu gerechnet, die Waage kam aber nur
  für die letzten 90 Tage. Ein Körpergewicht-Aufnäher, dessen Lift länger her ist, konnte so wieder verschwinden. Der
  Merch-Stand lädt die Waage jetzt einmal ab der ersten Einheit (mit zwei Wochen Vorlauf) und merkt sie sich schlank,
  wie schon die Fahrten. Kurve, Trend und Abnehm-Auswertung bleiben beim 90-Tage-Fenster.

## 2026-11-14.1

### Behoben
- **Ein alter Waage-Trend sprach im Plakat wie eine Ansage von heute.** „ZU SCHNELL“, „GEHT AN DIE SUBSTANZ“ und „NACH
  OBEN“ standen auf Home, egal wie lange die letzte Waage her war. Die Rate hängt aber am letzten Wiegetag. Liegt er eine
  Woche oder länger zurück, schweigt das Plakat dazu: Es zeigt nur, was heute etwas ändert. Das Gewichts-Instrument
  darunter bleibt und nennt weiter Stufe und Alter („Letzte Waage vor 17 Tagen“).

## 2026-11-11.2

### Behoben
- **Ein Anstieg im Rauschen hieß „NACH OBEN“.** Die Abnehm-Einstufung kannte die Rauschgrenze (0,25 % Körpergewicht pro
  Woche) nur nach unten. Alles, was nicht fiel, galt als Trend nach oben, auch +0,01 kg pro Woche oder glatter Stillstand,
  samt dem Satz „das ist kein Wasser mehr“ im Plakat. Jetzt gilt die Grenze in beide Richtungen: darunter steht „KAUM
  BEWEGUNG“, und erst darüber zählt der Anstieg. Fallende Arbeitsgewichte bei fallendem Gewicht melden sich weiter zuerst.

### Neu
- **Die letzte Waage hat ein Alter.** Die Rate hängt am letzten Wiegetag, nicht an heute. Liegt er eine Woche oder länger
  zurück, steht das dabei („Letzte Waage vor 17 Tagen“): in der Gewichtszeile auf Home und im Abnehm-Block der Tour. Die
  App mahnt nicht und gibt nichts vor, sie sagt nur, von wann die Zahl ist.

## 2026-11-11.1

### Behoben
- **Kopfzeile auf dem Startbildschirm lief bei 320 px mit „Sehr groß“ seitlich über.** Das Logo gab nie nach, dafür
  wurden die Knöpfe zusammengequetscht, der Tour-Knopf zeitweise auf 25 bis 31 px (auch bei 390 px). Jetzt behalten alle
  Knöpfe ihre 44 px. Unter 360 px kürzt zuerst der Ortsname, dann gibt das Logo etwas nach, und die Abstände werden
  enger. Ab 360 px bleibt das Logo unverändert; der Ortsknopf ist dort etwas kürzer, weil der Tour-Knopf nicht mehr
  schrumpft.

### Werkzeuge
- **Veraltete Browserproben nachgezogen.** Sie waren seit den Formularen für Fehler und Wünsche, der fünften Schallplatte
  (Adamant) und dem Datum am Tour-Sieg veraltet (Über, Merch, Bühne). Die Ansager-Prüfung wartet auf den Zustand statt auf 2,6 s: Die Seitenuhr lief in der Probe nur
  mit etwa zwei Dritteln der echten Zeit, die App selbst blendet nach 2,2 s Seitenzeit aus. Die Fork-Probe nutzt `https`, weil Chrome `github.io` ohnehin
  darauf hochstuft. Mit Deno gehen die Proben auch ohne Node: Playwright ab 1.55 aus npm, `CHROMIUM` auf das vorhandene Chrome.

## 2026-11-08.18

### Geändert
- **Curls for the Girls erklärt sich selbst.** Jeder Track trägt eine Zeile zu seiner Rolle (Aufwärmen, Hauptsatz,
  Drop-Satz, 21er, Ausklang); der erste heißt jetzt „Aqua Net (Warm-up)“ und sagt, wofür der Name steht (das Haarspray der
  80er). Die Übungstexte beschreiben Stand, Bewegung und typische Fehler, die Einleitung erklärt Gewichtswahl und Ablauf.
  Setlist, Sätze und Haar-o-Meter bleiben, wie sie waren.

## 2026-11-08.17

### Neu
- **Mosh Pit auf der Bühne.** Jeder Lift trägt eine Ansage (Swing: „Die Hüfte schnappt zu, die Kugel fliegt von allein.“,
  Goblet Squat: „Tief in den Graben, die Brust bleibt oben.“, Press: „Faust hoch, Rumpf fest, kein Hohlkreuz.“). Nach der Einheit
  steht eine Schlusszeile, getrennt für „alle Lifts geschafft“ und „nicht alles“, aus dem Tag gewählt. Läuft eine Pit-Serie,
  zeigt die Ansicht sie samt Weg zur nächsten Flamme („Noch 2 bis zur nächsten Flamme.“), am Ende auch.
  Leiter, Ziele und Aufnäher bleiben, wie sie waren; nichts davon wird gespeichert.

## 2026-11-08.16

### Neu
- **Curls for the Girls: Pixel-Mähne und Feuerzeug.** Das Haar-o-Meter hat jetzt ein Gesicht mit Sonnenbrille, dessen Frisur
  in fünf Stufen wächst (kahl, kurz, voll, groß, Hallenformat). Bei der Power Ballad hält ein Pixel-Feuerzeug seine Flamme hoch
  und flackert, außer bei „Bewegung reduzieren“. Zum Schluss steht die Mähne neben der Frisurhöhe.
- **Aufnäher „Hair Metal“** in vier Stufen nach der Zahl der Auftritte: Garagenband (1×), Sunset Strip (5×), Arena (15×) und
  Heavy Rotation (30×), jeweils mit eigenem Pixel-Motiv. Es erscheinen nur Kreise, wenn du Curls gespielt hast. Neue
  Aufnäher meldet die App nach der Einheit wie sonst.
- Neuer Bogen `assets/pixel/curls.png`, gezeichnet in `tools/pixel-curls.mjs`.

### Behoben
- **Mosh Pit: Bildschirm blieb nicht an.** Die Liste der Wach-Ansichten nannte `moshpit`, die Ansicht heißt aber `mosh`.
  Die Bildschirmsperre wurde dort nie angefordert, das Display konnte mitten im Satz ausgehen. Kurs, Mosh Pit und Curls halten es jetzt an.

## 2026-11-08.15

### Neu
- **Curls for the Girls.** Eine Spaß-Einheit für die Arme im Hair-Metal-Ton: acht Tracks in etwa einer Viertelstunde
  (Aqua Net, Spandex Attack, Die Single, Der Bassist, Power Ballad, Gitarrensolo, Zugabe, Pose-Down). Das Gewicht wählst du
  frei, es gibt keine Leiter und keinen Bestwert; stattdessen ein Haar-o-Meter, das mit jedem abgehakten Satz höher toupiert
  (36 cm bei voller Show). Die Übung folgt der Ausstattung am gewählten Ort: Langhantel, Kurzhantel, feste Hanteln, Band,
  im Zweifel Handtuch und Diamant-Liegestütze. Jede Übung nennt eine Skalierung. Der Knopf „Curls“ steht auf Home.
  Die Einheit steht im Log (`type: 'curls'`) und in der Historie und im CSV-Export, fasst aber weder Arbeitsgewichte noch den
  A/B-Wechsel an und zählt weder als Gig noch für den Wochenregler.
- Der Bildschirm bleibt in der Einheit an.

## 2026-11-08.14

### Geändert
- **Kurs: Signale lauter.** Sie liefen mit der Lautstärke der kurzen Piepser (0,2) und gingen neben Musik fast unter.
  Kurs-Signale und Vorwarnung spielen jetzt mit 0,8; alle anderen Töne bleiben, wie sie waren.

## 2026-11-08.13

### Behoben
- **Kurs: Signale waren immer stumm.** Der Kurs fragte den Leise-Schalter der Unplugged-Einheit ab, und der ist
  standardmäßig an. Deshalb gab es im Kurs nie Töne, nur Vibration (die iOS nicht kennt); aufgefallen ist es erst, als die
  Sprache durch Signale ersetzt wurde. Der Kurs spielt seine Signale und die Vorwarnung drei Sekunden vor Ende jetzt immer.
  Der Ton-Test im Backstage bestätigte, dass iOS Töne neben Musik und mit Stumm-Schalter durchlässt.

## 2026-11-08.12

### Neu
- **Backstage: „Ton testen“.** Ein Knopf unter *Töne* spielt vier Kurs-Signale und zeigt darunter den Zustand des
  Audio-Kontexts (vorher, jetzt), den Typ der Audio-Sitzung und ob Vibration geht. Zum schnellen Prüfen auf dem
  iPhone, ohne einen Kurs zu starten.

## 2026-11-08.11

### Behoben
- **Kurs, iPhone: Töne erst planen, wenn der Audio-Kontext läuft.** Auf dem iPhone kam im Kurs kein Ton, auch mit
  Stumm-Schalter aus. iOS meldet bei fremder Wiedergabe `interrupted` statt `suspended`, und die Töne wurden schon
  geplant, bevor `resume()` fertig war. Jetzt läuft jeder Ton erst nach dem `resume()`. Ungeprüft auf dem iPhone.

## 2026-11-08.10

### Behoben
- **Kurs, iPhone: weiter stumm, jetzt ohne `audioSession`.** Auch mit einmaligem Setzen kamen keine Töne. Der Eingriff ist
  ganz raus (`mischen()`), die Töne laufen mit dem Standard von iOS. Mögliche Ursache bleibt der Stumm-Schalter: Web Audio
  respektiert ihn, laufende Musik nicht. Ob die Musik die Töne dann überlebt, ist ungeprüft.

## 2026-11-08.9

### Behoben
- **Kurs, iPhone: die Signale waren stumm.** `audioSession` wurde bei jedem Ton neu und nach dem Anlegen des
  Audio-Kontexts gesetzt. Jetzt wie vor den Signalen: einmal beim Kursstart, vor dem ersten Ton. Ungeprüft auf dem
  iPhone; bleibt es stumm, fliegt `mischen()` ganz raus.

## 2026-11-08.8

### Geändert
- **Kurs: Signale statt Sprache.** Die Sprachausgabe von iOS hält laufende Musik an, weder `ambient` noch `transient`
  änderten das auf dem iPhone 15. Die Ansage ist deshalb raus (`js/sprache.js`, Knopf „Sprache“, Hinweis). Jeder Schritt
  hat dafür einen eigenen Ton und ein eigenes Vibrationsmuster (`js/signale.js`): Satz, Takt, Zeit, Pause, Handwechsel
  links (fallend) und rechts (steigend), Umbau, Rad locker und Antritt, Ende. Eine Zeile im Lauf erklärt sie. Die
  Töne laufen über Web Audio, `audioSession` steht wieder auf „ambient“, damit sie neben der Musik mischen. Der
  Leise-Modus bleibt ohne Ton, die Vibration bleibt. Ob die Töne auf dem iPhone die Musik wirklich in Ruhe lassen, ist
  ungeprüft.

## 2026-11-08.7

### Behoben
- **Kurs, iPhone: ehrlicher Hinweis zur Sprache.** Die Sprachausgabe von iOS hält laufende Musik an, `ambient` ändert das
  nachweislich nicht. Neben dem Knopf „Sprache“ steht deshalb auf iPhone und iPad ein Hinweis (Deutsch und Englisch).
  Zusätzlich setzt der Kurs `audioSession` jetzt auf „transient“: Die Musik soll nur kurz pausieren und danach
  weiterlaufen. Ob das auf dem iPhone klappt, ist ungeprüft.

## 2026-11-08.6

### Behoben
- **Kurs: Ansagen halten die Musik nicht mehr an (Versuch für iOS).** Der Kurs legt den Audio-Kontext jetzt beim Start an und
  setzt erst danach `audioSession` auf „ambient“; vor jeder Ansage und jedem Ton wird das neu gesetzt, weil iOS den Typ
  nach Hintergrund oder Unterbrechung zurücksetzen kann. Ob die Sprachausgabe das auf dem iPhone beachtet, ist ungeprüft.

## 2026-11-08.5

### Neu
- **Der Kalender-Abgleich trägt nur noch ein, was offen ist.** „Rest der Woche eintragen“ legt in intervals.icu nur die
  Radeinheiten an, die diese Woche noch nicht gefahren sind, auf ihrem Plantag, wenn der heute oder später ist, sonst
  auf dem nächsten freien Tag bis Sonntag. Kraft kommt nicht mehr in den Kalender: die Woche hat Plätze statt Termine,
  und ein fester Krafttermin bliebe dort unerledigt stehen. Bereits eingetragene Termine rührt die App nicht an; die
  alten Kraft-Termine lassen sich in intervals.icu löschen. Ist nichts mehr offen, sagt die App das.

## 2026-11-08.4

### Neu
- **Knappe Woche: die kurze Einheit liegt griffbereit.** Wird die Woche knapp (nicht mehr Tage übrig als Plätze offen),
  steht in der Wochenliste „Knapp: Unplugged (15 Min) zählt auch.“ und, wenn heute noch nichts war, ein Knopf, der
  Unplugged startet. Unplugged zählte für Regler und Plätze schon; es war nur nicht zu finden.

## 2026-11-08.3

### Neu
- **Der Kurs zählt in der Monats-Tour und für die Elf.** Das Kraftziel der Tour nimmt Tage mit 5×5, Kurs, Mosh Pit oder
  Max-out, das Ziel „Saubere Einheiten“ dazu abgeschlossene Kurs-Einheiten (der Kurs hat keinen Satz, der scheitern
  kann). Auf elf geht der Wochenregler mit erfülltem Plan, ohne 5×5-Tag mit Fehlversuch und mit mindestens einem 5×5-
  oder Kurs-Tag; Rad und Jam geben keine Elf und stören sie nicht. Das Rad-Ziel der Tour zählt weiter Fahrten.

## 2026-11-08.2

### Neu
- **Die Wochenliste hat Plätze statt Termine.** So viele Plätze wie der Wochenregler Soll hat; jede Einheit (5×5, Kurs,
  Rad, Jam, Unplugged, Mosh Pit, Max-out) füllt den nächsten freien Platz, an welchem Tag auch immer. Darüber steht
  „Noch 1 offen · 2 Tage übrig“, bei knapper Woche ein Satz, dass auch eine kurze Einheit zählt. Mehr als geplant steht
  als Extra darunter. Die Rad-Einheiten des Plans sind jetzt Rad-Tipps ohne Haken. Regler und Liste zählen aus derselben
  Funktion und können nicht mehr auseinanderlaufen. Der Kalender-Abgleich mit intervals.icu bleibt unverändert.

## 2026-11-08.1

### Neu
- **Der Wochenregler zählt, was du wirklich machst.** Ein Tag mit Kurs (Kettlebell), Rad, Jam, Unplugged, Moshpit oder
  5×5 füllt einen Platz im Wochenplan; fällt 5×5 wegen des Ortes aus, springt der Kurs oder eine Fahrt ein. Zwei Dinge
  am selben Tag zählen einmal, mehr als geplant dreht nicht weiter. Auf elf geht er weiter nur mit erfülltem Plan und
  sauberen 5×5-Sätzen. Der Text heißt jetzt „Einheiten“ statt „Krafteinheiten“.

## 2026-11-06.4

### Neu
- **Der Endgegner geht nicht mehr unter.** Fällt der Monats- oder Kurs-Boss, bleibt auf dem Abschluss-Bildschirm eine
  Siegkarte mit Boss-Bild und allen Zielen stehen, auch ohne neuen Aufnäher und auch bei ausgeschalteter Ansage. Auf
  *Heute* steht der Sieg bis Monatsende mit dem Boss-Bild statt nur als Textzeile. Die Ansage bleibt bei Boss-Siegen
  gut doppelt so lang stehen.

## 2026-11-06.3

### Neu
- **Stange pro Ort.** Orte mit Langhantel haben ein Feld *Langhantelstange*. Platten und Aufwärmsätze in der Session
  rechnen mit der Stange des gewählten Orts; ohne Eintrag gilt die Standardstange aus Backstage. Mindestgewicht, Deload
  und Merch bleiben bei der Standardstange, damit der Verlauf vergleichbar bleibt.

## 2026-11-06.2

### Neu
- **Stange nach dem Setup ändern.** Backstage → *Orte* hat einen Abschnitt *Langhantel* mit 20, 15 und 10 kg. Die Wahl
  steht in `config.json`; Arbeitsgewichte bleiben, Plattenrechner und Aufwärmsätze folgen der neuen Stange.

## 2026-11-06.1

### Neu
- **Leichte Stange: 10 kg.** Die Einrichtung bietet neben 20 und 15 kg jetzt auch eine 10-kg-Stange an, für alle mit
  kurzer Langhantel daheim. Plattenrechner, Aufwärmsätze und „Leere Stange" rechnen damit. Die 2-kg-Kurzhantelstange
  ging schon, sie steht im Ort unter *Kurzhantelstange*.

## 2026-11-05.4

### Neu
- **Feedback über GitHub-Formulare.** Zwei Formulare für Issues: *Fehler melden* und *Idee oder Wunsch*. Beide sagen
  gleich zu Beginn: keine Trainingsdaten, keine Zugangsdaten, keine API-Schlüssel, eine Beschreibung reicht. Leere
  Issues sind abgeschaltet; Fragen verweisen auf die Discussions.
- Im Panel *Backstage → App → Über Setlist* führen zwei Links direkt in die Formulare. Der Fehler-Link füllt die
  Fassung (die Datumsversion, sonst nichts) schon aus. Auch aus einem Fork gehen Meldungen ans Original.
- Beide READMEs nennen die Links im Abschnitt „Mitmachen“.

## 2026-11-05.3

### Geändert
- **Roadie sitzt jetzt unter der Kopfzeile.** In der Kopfzeile neben „SETLIST“ verschwand er, sobald die Orte geladen
  waren: Der Ortswechsler trägt den Ortsnamen und nimmt den Platz. Der Roadie steht deshalb links neben dem Motto auf
  der Startseite, immer und bei jeder Breite. Ein Tipp, und sein Spruch ersetzt kurz das Motto.

## 2026-11-05.2

### Neu
- **Roadie neben dem Schriftzug.** Auf der Startseite steht der Roadie neben „SETLIST“; ein Tipp, und er sagt etwas.
  Er hängt am Schalter **Ansager**. Auf Handys unter 360 px Breite und mit dem Ortswechsler in der Kopfzeile fehlt
  er, weil dort kein Platz ist.

## 2026-11-05.1

### Neu
- **Gegner des Tages.** Beim Training steht in der Kopfzeile ein Gegner (Verstärker-Monster, je Wochentag ein anderer
  Name und eine andere Farbe). Jeder eingetragene Satz nimmt ihm ein Stück seiner Lebensleiste, der letzte Satz
  lässt ihn fallen. Mehrere Sätze in Folge am Ziel geben Funken und „Combo x3“; ein verfehlter Satz setzt die Combo
  zurück, zählt aber als Treffer. Es gibt kein Gold und nichts wird gespeichert: Die Leiste rechnet sich aus den Sätzen
  der laufenden Einheit.
- **Lagerfeuer in der Satzpause.** Über der Pausenleiste sitzt der Roadie an einem kleinen Pixelfeuer und sagt etwas
  zur Lage (Satz geschafft, Satz verfehlt, letzter Satz, dazwischen Allgemeines). Nach der Einheit kommentiert er den
  Abschluss. Texte auf Deutsch und Englisch.
- Beides hängt am Schalter **Ansager** (*Backstage → App*); der Pausen-Timer bleibt auch ausgeschaltet. Mit „Bewegung
  reduzieren“ im System gibt es kein Feuer und keine Funken. Neue eigene Pixel-Art in `assets/pixel/lagerfeuer.png`
  (Quelle `tools/pixel-lagerfeuer.mjs`).

## 2026-11-03.1

### Neu
- **Kurs: „Alle 30 Sek.“ im Takt-Baustein.** Bei Swings und Get-ups steht unter den Wiederholungen jetzt gross, in
  welchem Takt gearbeitet wird; die Uhr darunter beginnt jede Runde neu, das war bisher nicht erklärt. Die
  Sprachansage nennt den Takt in der ersten Runde mit („10 Wiederholungen, alle 30 Sekunden“).
- **Kurs: Ton neben Musik und Hörbuch.** Beim Start meldet der Kurs dem Gerät, dass Ansage und Signale neben anderer
  Wiedergabe laufen dürfen (`navigator.audioSession`, Safari ab iOS 17), statt sie anzuhalten. Browser ohne diese
  Schnittstelle verhalten sich wie bisher.

## 2026-10-31.11

### Behoben
- **Kurs-Fortschritt auf Home:** Die Karte „Kettlebell-Kurs“ und der Knopf „Kurs · Woche N“ standen nach dem Start
  auf Woche 1, weil sie nur die schon nachgeladenen Einheiten lasen und nicht den Zwischenspeicher. Erst nach einem
  Besuch im Kurs stimmten sie. Kurs und Mosh Pit lesen jetzt wie der Rest von Home den Zwischenspeicher mit.
- **Kurs-Übersicht springt nicht mehr um:** Der Plan zeigte beim Öffnen kurz die Übungen von Woche 1 und wechselte
  dann auf die echte Woche, sobald das Nachladen fertig war. Er baut jetzt gleich auf dem Stand des
  Zwischenspeichers auf. Ein Speichern vor dem Nachladen überschreibt den Zwischenspeicher nicht mehr mit einer
  einzelnen Einheit.
- **Fortschrittsleiste breiter als der Bildschirm:** Die zwölf Wochenanfänge der Leiste trugen die Klasse `w`, die
  global eine Karte mit Innenabstand und Rahmen ist. Jedes dieser Segmente war dadurch 30 px breit, und Home lief auf
  dem Handy seitlich über. Die Klasse heißt jetzt `wa`.

## 2026-10-31.10

### Neu
- **Sprachansagen im Kettlebell-Kurs:** Ein Schalter unter der Bühne („Sprache an/aus“) lässt das Gerät Umbau,
  Pause, Handwechsel und die nächste Übung ansagen, dazu bei jedem Satz Übung, Seite und Wiederholungen, damit
  man im Keller nicht aufs Display schauen muss. Standardmäßig aus; die Wahl bleibt auf dem Gerät. Es spricht die
  Sprachausgabe des Geräts in der App-Sprache, es gibt keine Audiodateien und keine neuen Abrufe. Taktrunden
  werden nur in der ersten Runde und beim Seitenwechsel angesagt. Wo das Gerät keine Sprachausgabe hat, fehlt der
  Schalter. Neues Modul `js/sprache.js`, 28 neue Tests.

## 2026-10-31.9

### Neu
- **Mehr Übungen mit Bild:** Swing, Einarm-Swing, Goblet Squat und Press haben in der Hilfe zur Übung je zwei
  Pixelbilder von der Seite (Swing unten und oben, Goblet Start und unten, Press Rack und oben). Beim Einarm-Swing
  hängt die freie Hand abgestellt neben dem Körper, damit man ihn vom beidarmigen Swing unterscheidet. Beschriftung
  und Beschreibung in beiden Sprachen.
- Beim Get-up schaut die Figur im Kniestand und im Stand auf die Kugel („Eyes on the bell“), der Kopf ist
  dort leicht nach oben gekippt.

## 2026-10-31.8

### Neu
- **Turkish Get-up im Kurs als Bildfolge:** In der Hilfe zur Übung stehen sieben Pixelbilder von der Seite:
  Liegen, Ellbogen, Hand, Brücke, Schwung, Knien, Stand. Auf dem Handy ist die Folge ein Streifen zum Wischen
  (doppelt groß, mit sichtbarer Leiste), auf größeren Bildschirmen ein Raster. Beschriftung und Beschreibung in
  beiden Sprachen.
- Das Bildfeld ist jetzt 76 × 82 px, damit die Kugel über dem Kopf beim Stehen nicht abgeschnitten wird;
  die Hinge-Bilder wachsen dadurch um etwas Luft nach oben.

## 2026-10-31.7

### Neu
- **Hip Hinge im Kurs als Bild:** In der Hilfe zur Übung stehen über den Schritten zwei Pixelbilder, „Start“
  (aufrecht, die Kugel zwischen den Füßen) und „Unten“ (Hüfte zurück, Rücken lang, Hände am Henkel). Sie
  haben eine Beschreibung für Screenreader, beide Sprachen und passen sich der Breite an (doppelt, unter
  360 px einfach). Weitere Übungen, zuerst das Get-up, folgen, wenn der Hinge trägt.
- **Die Figur entsteht aus Gelenkwinkeln** (`tools/pixel-figur.mjs`), nicht aus Hand gesetzten Pixeln.
  Den Boden berechnet das Skript aus Fuß, Hand und Kugel; schwebt einer davon, bricht der Bau ab.
  Der Bogen `assets/pixel/figuren.png` entsteht in `tools/pixel.mjs`.

## 2026-10-31.6

### Neu
- **Kettlebell-Kurs, Auswertung:** Am Ende bewertest du jede Kugel einzeln (zu leicht, passend, zäh), vorbelegt
  mit „passend“. Der Vorschlag „schwerere“ oder „leichtere Kugel“ kommt jetzt je Übung, direkt an der
  Kugelzeile. Das Log bekommt `bewertungen` je Baustein; `bewertung` bleibt als häufigster Wert erhalten,
  alte Logs gelten weiter für jede Übung.
- **Erfolg nach jeder Kurs-Einheit:** eine Karte mit „Einheit n von 36“ und der Leiste, dazu ein Satz bei der
  ersten Einheit, einer vollen Woche und am Ende einer Phase. Sie hängt nur an den eigenen Logs und steht auch
  ohne Netz da.
- **Home:** eine Karte „Woche 3 von 12 · 7 von 36 Einheiten“ mit 36 Segmenten (je drei pro Woche, ein Strich
  unter den drei Checks). Sie erscheint nach der ersten Einheit, ein Tipp öffnet den Kurs.
- **Apple Watch:** ein Schalter im Kurs-Plan („Ich zeichne mit der Apple Watch auf“, bleibt auf dem Gerät).
  Ist er an, schickt Setlist die Einheit nicht nach intervals.icu, damit sie nicht doppelt steht, und erinnert
  am Ende daran, das Training auf der Watch zu beenden.

### Behoben
- **Kurs, Unplugged und Mosh Pit kamen nie in intervals.icu an.** Eine Zeile am Anfang von `alsAktivitaet`
  ließ nur Kraft und WOD durch; die Zweige für die anderen Einheiten darunter waren toter Code. Jetzt gehen
  alle vier Einheiten mit Dauer und geschätzter Last hin, Max-Out und Mobility weiterhin nicht. Zwei
  Kurs-Einheiten am selben Tag bekommen verschiedene IDs.

## 2026-10-31.5

### Neu
- **Kettlebell-Kurs, die laufende Einheit:**
  - **Links und Rechts** stehen groß auf der Bühne, statt „Seite 1“. Bei jedem Satz mit zwei Seiten kommt
    nach der ersten Seite eine kurze Pause zum Wechseln der Hand („Gleich: RECHTS“). Beim Halo heißt es
    „links herum“ und „rechts herum“, ohne Pause dazwischen.
  - **Wiederholungen** sind die große Zahl, dazu die Kugel in kg. Die Stoppuhr tritt zurück, beim Takt
    bleibt der Countdown deutlich.
  - **Umbaupausen:** 90 Sekunden vom Rad zum Halo (Absteigen, Schuhe aus), 90 Sekunden, wenn die Kugel
    umgebaut werden muss (mit der Ladung aus dem Lastrechner), 30 Sekunden zur Gehstrecke vor dem Tragen.
    Die Kugel wechselt, wenn beide Gewichte eingetragen sind und abweichen, sonst wenn zwischen leichter
    und schwerer Kugel gewechselt wird. Die Dauer in der Übersicht zählt die Umbauten mit.
  - **Tragen:** „20 Sekunden gehen, die Länge der Strecke ist egal“ und in welcher Hand die Kugel hängt.
  - **Erklärung unter der Bühne:** in jeder Übung vier Schritte und die typischen Fehler; in Pausen und
    Umbauten die der nächsten Übung, damit die Pause zum Lesen reicht.

## 2026-10-31.4

### Neu
- **Feste Hanteln und Widerstandsbänder** als Geräte für Orte. Bei den festen Hanteln trägst du Stück und
  Gewicht ein (etwa „2×5“), bei den Bändern nur die Farben. Die Stärke einer Farbe hängt von der Marke ab
  und ist der App nicht bekannt, deshalb steht dort keine Zahl.
- **Lastrechner, Kurzhantel:** Trifft das Ziel eine feste Hantel, steht sie als eigene Zeile daneben
  („Feste Hantel: 5 kg (2 da)“). Hat ein Ort nur feste Hanteln und keine Stange, nennt der Rechner, welche
  da sind. Der Jam bekommt dadurch keine neuen Übungen.

## 2026-10-31.3

### Neu
- **Aufwärmen auf dem Rad im Kettlebell-Kurs.** Hat der gewählte Ort ein Zwift Ride und bist du in den letzten
  drei Stunden nicht mindestens 15 Minuten gefahren (aus intervals.icu), steht vor dem Halo ein Radblock: sechs
  Minuten, an Testtagen acht, erst locker, dann drei (vier) Antritte von 20 Sekunden mit 40 Sekunden locker
  dazwischen. Er läuft nach der Uhr, mit Signal vor jedem Wechsel, und die Bühne sagt am Ende „Danach: Halo“.
  Eigene Planung nach gängiger Praxis, nicht aus einer Studie.
- **Schalter „Auf dem Rad aufwärmen“** in der Kurs-Ansicht, wenn irgendein Ort ein Zwift Ride hat. Er ist aus
  der Regel vorbelegt und hat immer das letzte Wort; ohne gewählten Ort schlägt die App kein Rad vor. Der
  Plan, Woche und Tag und das Log bleiben unverändert, das Rad zählt nicht als Kugelbaustein.

### Geändert
- Eine kurze lockere Fahrt (unter 15 Minuten) löst die Warnung „Rad vor Eisen“ nicht mehr aus. Das Aufwärmen
  landet über Zwift als Sechs-Minuten-Fahrt in intervals.icu und würde sonst die nächste Einheit verwarnen.

## 2026-10-31.2

### Neu
- **Kugel und Kurzhantel mit eigenen Scheiben.** Ein Ort kennt jetzt optional die Kugel ohne Scheiben, die
  Kurzhantelstange und einen Scheibenvorrat (Backstage → Orte, etwa „2×2,5 + 2×1,25 + 0,5“). Kugel und Stange
  teilen sich den Vorrat. Ohne Angaben ändert sich nichts.
- **Lastrechner** unter Backstage → Orte: Gewicht eingeben, die App sagt, welche Scheiben auf die Kugel kommen,
  bei der Kurzhantel je Seite (gleichmäßig, wo es geht; sonst steht der Unterschied dabei). Was sich mit dem
  Vorrat nicht exakt laden lässt, zeigt die zwei nächsten ladbaren Gewichte. Beispiel: mit 12 kg Basis und
  8 kg Scheiben gehen 14 Gewichte bis 20 kg, glatte 16 kg nicht (15,75 oder 16,25).
- **Im Kettlebell-Kurs** steht unter jeder Kugel, was aufgesteckt wird; + und − springen von ladbarem zu
  ladbarem Gewicht. Gilt nur, wo der gewählte Ort eine Kugel-Basis kennt.
- **Zwift Ride** als Gerät für Orte; das Homegym-Vorschlag bekommt es.

### Geändert
- Die Kugel in kg wird auf Viertelkilo gerundet statt auf halbe (13,25 wurde sonst zu 13,5).

## 2026-10-31.1

### Neu
- **Abend-Check-in.** Eine Ja/Nein-Frage, die du dir selbst stellst (Backstage → Persönlich, etwa „Eiweiß
  getroffen?“). Ohne Frage gibt es keine Karte. Auf Heute stehen zwei Knöpfe; am selben Tag zählt die letzte
  Antwort. Darunter steht die Woche („3 von 4 Tagen“, ab dem ersten Ja) und ab zwei Tagen in Folge die Serie.
  Gezählt wird ab der ersten Antwort, ein Abend, der noch nicht war, ist keine Lücke. Die App gibt nichts vor
  und verknüpft die Antwort nicht mit der Waage. Der Eintrag liegt als eigene kleine Datei in `einheiten/`, wie
  bei Mobility: kein Training, keine Serie, keine Pause beendet, Arbeitsgewichte unberührt.

## 2026-10-30.1

### Behoben
- **„KURS · WOCHE {WOCHE}“ auf Heute.** Der Schlüssel `home.kurs` stand in `i18n.js` zweimal; der spätere
  überschrieb „Reunion-Tour“, und die Karte über den Arbeitsgewichten zeigte den Platzhalter im Klartext.
  Der Kurs-Knopf heißt jetzt `home.kursTag`. Ein Test findet doppelte Schlüssel in beiden Sprachen.

### Geändert
- **Soundcheck klappt zu**, sobald alle Zeilen abgehakt sind: der erste Satz rutscht nach oben.
- **Größere Tippflächen:** Gewicht −/+ im Satz, Kopfzeilen-Knöpfe, Zweitknöpfe, Soundcheck-Start und das ✕ am
  Banner mindestens 44 px.
- **Hell:** „Jetzt gleich:“ und „Beim nächsten Mal“ liegen über 4,5 : 1.
- **Kleine Telefone** (unter 700 px Höhe): Der Anlass-Banner zeigt nur seinen Namen, „Training starten“
  bleibt im ersten Bild.

## 2026-10-28.5

### Neu
- **Aufnäher zu den Anlässen.** Eine Einheit (oder Fahrt) im Zeitfenster eines Anlasses bringt einen
  Aufnäher: *Weihnachts-Gig* (1.–26.12.), *Eiersuche* (Gründonnerstag bis Ostermontag), *Geisterstunde*
  (24.–31.10.) und *Eine Kerze* (an einem Gedenktag, ohne Gold im Motiv). Keine Serie, keine Zahl, jeder nur
  einmal. Sie stehen erst an der Wand, wenn sie verdient sind, damit keine monatelang unerreichbaren Kreise
  dort hängen. Abgeleitet aus den Einheiten wie alles im Merch-Stand; das Fenster ist das des Banners.

## 2026-10-28.4

### Neu
- **Ostern, Halloween und Gedenktage im Banner.** Ostern (Gründonnerstag bis Ostermontag) mit Ei und Hase,
  Halloween (24.–31.10.) mit Kürbis, Geist und Grabstein, jeweils mit eigenen Sätzen. Am 28.12. (Lemmy) und
  22.7. (Ozzy) steht stattdessen eine stille Kerze mit einem Satz, ohne Bewegung; ein Gedenktag geht vor jeder
  Phase. Schalter und ✕ gelten wie bisher für alle.

## 2026-10-28.3

### Neu
- **Saisonaler Banner zu Weihnachten.** Vom 1. bis 26. Dezember steht unter dem Tageswort ein kleiner
  Banner mit Pixelbaum, Geschenk und einem Satz; die Lichter blinken (bei reduzierter Bewegung stehen sie still).
  Unter *Backstage → App → Saisonales* abschaltbar, per ✕ für heute ausgeblendet. Beides gilt nur auf dem Gerät.
  Die Datumsregeln (fester Tag, Ostern, n-ter Wochentag, Phasen über den Jahreswechsel) liegen in
  `js/anlaesse.js`; Ostern, Halloween und Gedenktage folgen.

## 2026-10-28.2

### Neu
- **Halten-Knopf im Warm-up.** Seitstütz (20 Sek) und Curl-up (8 Sek) haben unter der Zeile einen
  „Halten“-Knopf: Tippen startet den Countdown, ein zweiter Tipp bricht ab, am Ende vibriert und piept es.
  Es läuft immer nur einer. Einen Haken setzt er nicht, es sind ja mehrere Sätze.

## 2026-10-28.1

### Neu
- **Timer für das Warm-up.** Im Soundcheck läuft über der Liste ein Countdown für die Cardio-Zeile (3 Min
  oder dein eigener Einstieg aus Backstage → Persönlich). Start, Pause, Weiter, Neu; am Ende vibriert und
  piept es und die Zeile ist abgehakt. Die Zeit rechnet gegen die Uhr, geht also auch bei ausgeschaltetem
  Bildschirm nicht nach. Gespeichert wird nichts.

## 2026-10-27.7

### Behoben
- **Übungsnamen in der Kugel-Auswahl sind kleiner.** Sie liefen in der großen Überschriftenschrift und
  brachen auf dem Handy in zwei Zeilen; jetzt passt jeder Name in eine.

## 2026-10-27.6

### Behoben
- **Das Kugel-Feld zeigt kein Auf/Ab-Rädchen mehr.** Der Browser legte es über das „kg" und doppelte − und +.
  Gilt für den Kurs und für Mosh Pit.

## 2026-10-27.5

### Neu
- **Kugel-Platten.** Eine zweite Reihe an der Studiowand, nur aus dem Gewicht von Kurs und Mosh Pit:
  Eisen (10 t), Stahl (25 t), Titan (50 t) und Meteorit (100 t). Die Reihe erscheint erst nach der ersten
  Kurs- oder Mosh-Pit-Einheit. Über Diamant gibt es jetzt eine Top-Stufe: **Adamant** bei 1000 t.
- **Kugel-Rang.** Vier Stufen nach Wochen mit Kurs oder Mosh Pit (1, 4, 12, 26): Eisenkind, Lehrling,
  Schmied, Eisenmeister, mit je einem Aufnäher. Der normale Rang bleibt, wie er ist.
- **Kurs-Endgegner: der Kugel-Titan.** Jeder geschaffte Check (Woche 4, 8, 12) nimmt ein Drittel der
  Lebensleiste; sind alle drei geschafft, ist er besiegt. Eigenes Pixelbild, Karte im Merch-Stand, Ansage
  „ENDGEGNER BESIEGT" und ein Aufnäher.
- **Zu zweit mit der Kugel.** Drei Aufnäher für Kurs, Check und Mosh Pit an einem Tag mit Verabredung.

## 2026-10-27.4

### Neu
- **Belohnungen für Kettlebell-Kurs und Mosh Pit.** Dreizehn neue Aufnäher mit eigenem Pixelbild:
  Kurs-Debüt, Fundament, Grundlage und Ausbau (12, 24, 36 Einheiten), Check 1 bis 3 (nur mit
  „geschafft"), Schwerere Kugel (erste und fünfte Erhöhung im selben Baustein), Mosh-Pit-Debüt,
  Kugelsprung und Pit-Serie (3 und 6 Einheiten in Folge, alle Lifts geschafft). Sie erscheinen erst,
  wenn es einen Kurs- oder Mosh-Pit-Log gibt.
- **Bewegtes Gewicht zählt auch bei der Kugel.** Kurs (aus Plan und eingetragener Kugel) und Mosh Pit
  (Kugel × Wiederholungen × erledigte Sätze, einarmig doppelt) fließen in die Tonnen. Damit laufen
  Gold, Platin, Doppelplatin und Diamant sowie Hohlkörper, Kopflos und Goldene Axt auch über die Kettlebell.

## 2026-10-27.3

### Neu
- **Kettlebell Mosh Pit.** Das Folgeprogramm nach dem Kurs: drei feste Lifts (Swing, Goblet Squat,
  einarmiges Drücken), je drei Sätze, doppelte Progression wie beim 5x5. Die Leiter läuft 10 → 12 → 15 → 17 → 20
  Wiederholungen; wer alle Sätze schafft, steigt eine Sprosse, nach 20 folgt eine um 4 kg schwerere Kugel
  und es geht bei 10 weiter. Zweimal nicht geschafft: eine Stufe zurück. Das nächste Ziel folgt aus den
  Logs (`type: 'moshpit'`), gespeichert wird nur die Einheit. Der Knopf erscheint, sobald der Kurs fertig ist.
  Pausenuhr zwischen den Sätzen; Verlauf, Bestwert, Erfolge und Serie stehen in Tour › Kugel.
  Leiter und Schrittweite sind Planung, nicht aus einer Studie.

## 2026-10-27.2

### Neu
- **Kettlebell-Kurs mit Kugel in kg.** Vor jeder Einheit trägst du je Baustein ein, mit welcher
  Kugel du arbeitest (Schritt 2 kg, Eingabe frei). Die letzte Kugel ist vorbelegt. Das Log
  speichert sie (`kugeln`), der neue Reiter **Tour › Kugel** zeigt Verlauf, höchste Kugel und
  Zahl der Einheiten je Übung.
- **Uhren.** Die Führung zeigt oben die Gesamtzeit, bei Sätzen eine Stoppuhr, bei Takt, Pause
  und Tragen einen Countdown. Tragen läuft je Seite mit Signal beim Wechsel.
- **Zwischentests.** Woche 4 (Check 1: 100 beidarmige Swings in fünf Minuten, zwei Get-ups je Seite) und
  Woche 8 (Check 2: 100 einarmige Swings, vier Get-ups je Seite) ersetzen den Tag C; Woche 12
  bleibt der Abschlusstest. Am Ende fragt die App, ob alles im Takt geschafft wurde; die Checks
  stehen mit Datum, Kugel und Ergebnis im Reiter Kugel.
- Übungsnamen und Cues stehen jetzt auf Englisch (Hip Hinge, Swing, Goblet Squat …), Erklärung,
  Standard und Varianten bleiben deutsch.

## 2026-10-27.1

### Neu
- **Kettlebell-Kurs.** Zwölf Wochen, drei Einheiten pro Woche, in drei Phasen: Fundament (Hüfte,
  Swing, Goblet, Get-up), Grundlage (einarmig, Clean, Drücken) und Ausbau (Dichte, Komplexe,
  Test in Woche 12). Die vierte Woche jeder Phase ist Entlastung. Die Einheit führt durch: Sätze
  hakst du selbst ab, Takt und Pausen laufen nach der Uhr. Am Ende sagst du, wie die Kugel war;
  zweimal „zu leicht“ in Folge schlägt die schwerere Kugel vor, zweimal „zäh“ die leichtere.
  Woche und Tag folgen aus den Logs (`type: 'kurs'`), gespeichert wird nur die Einheit. Der Plan
  ist eigene Planung nach gängigen Prinzipien, keine einzelne Studie; belegt ist nur, dass Swings
  Maximal- und Schnellkraft steigern (Lake & Lauder 2012, kleine Studie). Die Einheit zählt als
  Gig für Rang, Abzeichen und Gitarren und geht wie der Jam an intervals.icu.
- Die Einheit steht im Export (`art: kurs`), in der Historie und in der Tour.

## 2026-10-26.3

### Behoben
- **Zahlen folgen jetzt überall der Sprache.** In der Detailzeile der Erholung stand „Schlaf 7.9 h“, im Chip darüber „7,9 h“; ähnlich in der W/kg-Kurve („−0.01“), beim Gewicht, bei der
  Tonnage, beim Effizienzfaktor und in den Verhältnissen. Alle sichtbaren Zahlen laufen nun über
  `dez()` in `js/i18n.js`: Komma auf Deutsch, Punkt auf Englisch, feste Nachkommastellen.
  Koordinaten in den Grafiken bleiben bewusst bei `toFixed`.

## 2026-10-26.2

### Behoben
- **eFTP und HRV kamen bei Konten mit Apple-Health-Quelle nie an.** Die App las `eftp` und
  `hrv` vom Wellness-Tag, die echte Antwort trägt die eFTP aber je Sportart in `sportInfo`
  und die Apple-Health-HRV in `hrvSDNN`. Folge: keine W/kg-Kurve, keine Wattziele aus der
  eFTP, kein HRV-Hinweis. Jetzt wird die eFTP aus `sportInfo` gelesen (Ride vor VirtualRide
  und den anderen Rad-Arten, sonst das Feld am Tag) und die HRV aus der Reihe, die mehr
  Werte hat.
- **SDNN und RMSSD werden nicht mehr gemischt.** Beide Reihen haben eigene Basiswerte. Weil
  SDNN stärker schwankt, warnt die App erst unter 75 % des eigenen Schnitts (RMSSD: wie
  bisher unter 85 %). An einem Konto über 61 Tage gemessen hätte 85 % an jedem fünften Tag
  Alarm gegeben, 75 % an etwa jedem zwanzigsten. Die Anzeige sagt „HRV (SDNN)“, wenn es
  SDNN ist.

## 2026-10-26.1

### Neu
- **Gitarrenrack im Merch-Stand.** Zehn Pixel-Gitarren — Proberaum-Brett, Kellerkind, Offset
  Blues, Nachtfalke, Eiszacke, Stahlstern, Sieben Siegel, Hohlkörper, Kopflos und die Goldene
  Axt — hängen auf einer Schiene, mit dem Tag, an dem sie dazukamen. Gekauft wird nichts:
  sieben schalten sich mit den Rängen frei (erste Einheit, 4, 12, 26, 52, 104 und 208 Wochen),
  drei mit den Schallplatten (Platin, Doppelplatin, Diamant). Es gibt keinen Kontostand und
  keine neue Datei im Datenrepo; wie bei den Aufnähern wird alles aus den Einheiten
  abgeleitet. Zu sehen sind nur die, die hängen, und die nächste fehlende als dunkle
  Silhouette mit ihrer Bedingung.
- **Neue Gitarre nach der Einheit.** Das Abschlussbild zeigt sie in einem eigenen Block, auch
  wenn dabei kein Aufnäher dazukam; der Ansager ruft „NEUE GITARRE“ aus (nach Rang und
  Endgegner, vor dem Aufnäher).
- Die Gitarren sind eigene, generische Formen ohne Marken- oder Modellnamen. Gezeichnet
  werden sie von `tools/pixel-gitarren.mjs` in den Bogen `assets/pixel/gitarren.png`
  (24 × 56 Pixel je Gitarre, am Boden ausgerichtet).

### Hinweise
- Wer schon viele Wochen oder Tonnen hat, bekommt beim ersten Öffnen mehrere Gitarren auf
  einmal im Rack; die Meldung nach der Einheit erscheint nur für die, die diese Einheit
  neu brachte.
- Zwei Prüfungen halten die Texte offen: Für jede Gitarre müssen Name, Typ und Bedingung in
  beiden Sprachen da sein, und der Bogen wird beim Bau gegen die Liste in `js/gitarren.js`
  geprüft.

## 2026-10-23.3

### Neu
- **Jam zu zweit (I go, you go).** Im Jam schaltet ein Chip „Zu zweit“ das Wechseltraining
  ein, an einem Gerät und ohne Check-in. Eine Person arbeitet, die andere ruht: groß steht,
  wer dran ist, vor dem ersten Wechsel wählt man, wer anfängt, und mit „Wechsel“ in der
  Uhrleiste tauscht man; die Uhr läuft durch. Gezählt wird beim Wechsel, getrennt für „du“
  und „Partner“. Das passt zu jedem Format: ein Durchgang ist bei AMRAP und Chipper eine
  Runde, bei EMOM und Tabata ein Intervall. Ins Log kommt am Ende nur die Bilanz
  (`zuZweit`: Durchgänge je Person und Zahl der Wechsel, als gedeckelte ganze Zahlen); das
  Abschlussbild zeigt sie in einer Zeile. Es entsteht keine Datei unter `zusammen/` und
  kein Aufnäher.

### Behoben
- **„Abschließen“ lag im Jam unter der Uhrleiste.** Die feste Leiste ist rund 100 Pixel
  hoch, unter dem Knopf blieben aber nur 28 Pixel Platz; am Seitenende war er vollständig
  verdeckt. Jetzt ist genug Abstand da.

## 2026-10-23.2

### Neu
- **Zusammen trainieren.** In der Einheit gibt es unter der Ansage „Zu zweit trainieren?“:
  einchecken, mit wem man heute trainiert. Das ist eine Datei im Datenrepo
  (`zusammen/JJJJ-MM-TT-<Kennung>.json`), getrennt von den Einheiten; sie ändert nichts am
  Programm. Eine gemeinsame Einheit ist eine Verabredung **plus** eine Einheit am selben Tag.
  Wer nur eincheckt und nicht trainiert, bekommt nichts. Auch ohne Netz: der Check-in wird
  nachgetragen.
- **I go, you go.** Wer eingecheckt hat, sieht in der Pause „Max ist dran“, der Knopf heißt
  „Fertig“, und läuft die Zeit ab, steht dort „Du bist dran“. Nur Beschriftung der
  bestehenden Pausenleiste, nichts wird gespeichert.
- **Handschlag.** Beide bestätigen die Verabredung über zwei Links, die sie sich selbst
  schicken (Teilen-Menü oder Kopieren) und in der App einfügen — oder öffnen. Es gibt keinen
  Server dazwischen; im Link stehen nur Kennung, Schritt und Name. Eine Einladung wird nie
  ungefragt angenommen. „Bestätigt“ heißt: beide Telefone waren beteiligt, nicht
  fälschungssicher. Einladungen aus fremden Links werden streng geprüft (Kennung, Schritt,
  Namenslänge, Steuer- und Richtungszeichen) und nur als Text angezeigt.
- **Acht neue Aufnäher** mit eigenem Pixelbild je Stufe: Duett (erste gemeinsame Einheit),
  Faustgruß (von beiden bestätigt), Tourpartner (5, 15, 30 gemeinsame Tage) und feste
  Verabredung (2, 4, 8 Wochen in Folge). Sie erscheinen erst, wenn es eine Verabredung gibt —
  wer allein trainiert, sieht keine leeren Kreise. Gezählt werden Tage und Wochen; es gibt
  keinen Vergleich zwischen Personen.
- **Minierfolg** „Zu zweit trainiert, mit …“ auf dem Abschlussbild.
- Unter Backstage → Persönlich: der eigene Name für Trainingspartner.
- Die Sicherung nimmt `zusammen/` mit; beim Einlesen geht eine Verabredung nur von offen auf
  bestätigt, nie zurück.

### Hinweise
- Ein Check-in lässt sich nicht zurücknehmen; die App kann Dateien im Datenrepo nicht löschen.
  Ohne Einheit am selben Tag zählt er aber nicht.
- Ein neuer Test prüft für jeden Aufnäher im Katalog, dass Name und Bedingung in beiden
  Sprachen existieren.

## 2026-10-23.1

### Neu
- **Eigener Einstieg im Warm-up.** Unter Backstage → Persönlich steht jetzt ein Abschnitt
  „Warm-up": Art und Minuten, zum Beispiel „Rudern, 15". Der Einstieg ersetzt die erste
  Zeile des Soundchecks (die Cardio-Zeile „3 Min Rudergerät, Seil oder Fahrrad"); alles
  andere im Soundcheck bleibt. Ohne Eintrag ändert sich nichts. Gespeichert wird er pro
  Person in der `config.json` unter `warmup.einstieg`. Art höchstens 40 Zeichen, Minuten
  von 1 bis 60; alles andere wird beim Speichern verworfen. Die Zeit zählt zur Dauer der
  Einheit wie bisher (Start bis Ende).

## 2026-10-22.2

### Behoben — Sicherheit
- **Felder aus eingelesenen Sicherungen werden überall maskiert.** Seit man Sicherungen
  einlesen kann, können Einheiten aus einer fremden Datei stammen. An vier Stellen
  (Ansage gegen Gefühl in der Tour, Fertig-Ansicht, WOD-Abschluss, Programm auf Home)
  standen Workout-Name und Datum ohne Maskierung im HTML. Code konnte darüber wegen der
  Content-Security-Policy nie laufen, aber fremdes HTML wäre sichtbar gewesen. Jetzt
  erscheint es als Text.
- **Einheiten mit falschen Feldtypen werden beim Einlesen verworfen.** Ein Workout-Name,
  der kein Text ist, oder `lifts`, das keine Liste ist, ließ die Tour früher beim
  Anzeigen scheitern. Solche Einheiten fallen jetzt heraus und werden als verworfen
  gezählt, wie schon bei einem kaputten Datum.

Abhängigkeiten gibt es nach wie vor keine, die Actions sind auf Commits festgelegt.

---

## 2026-10-22.1

### Neu
- **Ruhepuls und Befinden fließen in die Ansage ein.** Liegt der Ruhepuls 7 Schläge über
  deinem Schnitt der Tage davor, oder hast du in intervals.icu starken Muskelkater oder
  große Müdigkeit eingetragen, sagt die App TECHNIK an und nennt den Grund. Das Instrument
  „Erholung“ auf Home zeigt Ruhepuls, Schlafwert, Muskelkater und Müdigkeit.
- **Rampe unter Fitness und Ermüdung.** Wie schnell deine Fitness je Woche steigt, mit
  Einordnung: ruhiger Aufbau, steil, oder über 8 zu steil für Sehnen und Gelenke.
- **RPE und Gefühl je Fahrt.** Was du in intervals.icu einträgst, steht an jeder Fahrt;
  bei *Plan gegen Ist* steht der Ø RPE der Fahrten im Ziel und daneben.
- **Rad-Bestwerte.** Neue Leistungs-Bestwerte, die intervals.icu je Fahrt meldet, stehen
  gesammelt unter *Tour → Rad*, und die Fahrt trägt einen Stern.

Die neuen Feldnamen stammen nicht aus der offiziellen API-Beschreibung, sondern aus
Community-Quellen. Fehlt ein Feld oder kommt es anders, fällt die Anzeige still weg.

---

## 2026-10-21.2

### Neu
- **Mehr aus intervals.icu unter *Tour → Rad*.** Zu Fahrten und Zeit im Sattel kommen
  die Last gesamt, die Energie in kcal und die Ø Leistung, nach Minuten gewichtet und mit
  dem Anteil an der FTP.
- **Trittfrequenz gegen ein Ziel.** Ein Verlauf der Ø-Kadenz je Fahrt mit dem Ziel als
  gestrichelter Linie. Fahrten am Ziel leuchten grün, darunter steht, wie viele der
  letzten Fahrten es geschafft haben oder wie viel noch fehlt. Das Ziel stellst du unter
  *Backstage → Persönlich* ein; ohne Eintrag gilt 80 rpm, und 2 rpm darunter zählen noch.
- **Ø Watt gegen NP.** Je Fahrt ein Balkenpaar und der mittlere Aufschlag der NP. Bis
  5 % gilt die Fahrt als gleichmäßig, darüber als wechselhaft.
- **Jede Fahrt mit ihren Werten.** Ø Watt, NP, IF, Last, Puls, Kadenz und ein Abzeichen
  für die Zone mit der meisten Zeit.

Neu abgefragt werden nur zwei Felder: die mittlere Trittfrequenz und die Energie. Bei
Fahrten aus einem älteren Zwischenspeicher fehlen sie, bis die Fahrten neu geladen sind.

---

## 2026-10-21.1

### Geändert
- **Metallwinkel an den Cases.** Die Karten haben statt der kleinen Dreiecke jetzt
  Eckschoner aus zwei Schenkeln mit Lichtkante, dazu einen kräftigeren Rand und einen
  Schatten, der sie vom Boden hebt. In beiden Themen.
- **Der Wochen-Soundcheck ist ein Mischpult.** Jede Zahl der Woche hat einen Kanalzug:
  oben der Wert, darunter ein Fader. Der Fader steht gegen die eigene Bestmarke der acht
  Wochen davor; wer eine neue Bestmarke hat, schiebt ihn ganz nach oben. Die Serie
  leuchtet als Reihe von LEDs.
- **„Lief gut“ und „Hakt“ als kleine Cases.** Die Überschrift klebt als Gaffa-Streifen
  über der Kante, die Kante links ist grün bzw. rostrot.
- **Vorsätze auf einer Setlist aus Papier.** Nummeriert, mit Edding, für die nächste
  Kalenderwoche. Im Wochenkopf hängt danach derselbe Zettel, klein.
- **Archiv mit Stempel.** Frühere Soundchecks in der Tour stehen je Woche in einem Case
  mit Gaffa-Titel, die Vorsätze als Zettel, und jede Woche ist „Erledigt“ gestempelt.

### Behoben
- **Kein Zoom mehr beim Antippen auf dem iPhone.** Auswahllisten standen auf der
  Browservorgabe von etwa 13 px, und iOS zoomte beim Antippen hinein. Auf Touch-Geräten
  hat jetzt jedes Feld mindestens 16 px; größere Felder und „Sehr groß“ bleiben, wie sie sind.

---

## 2026-10-19.2

### Behoben
- **Abstand unter dem Motto auf breiten Bildschirmen.** In der zweispaltigen Ansicht
  klebte das Plakat direkt unter „Lift Heavy Shit“. Jetzt hat es dieselbe Luft wie die
  Überschrift rechts und beginnt auf einer Linie mit ihr. Auf dem Handy bleibt alles,
  wie es war.

## 2026-10-19.1

### Neu
- **Freigespielte Ränge lassen sich wieder ansehen.** Im Merch sind die schon erreichten
  Stationen der Tour-Leiste Knöpfe. Antippen zeigt die Szene groß, mit Namen und dem Tag,
  an dem der Rang freigespielt wurde. Beim aktuellen Rang steht „Dein Rang seit …“.
  Kommende Ränge bleiben dunkel und gesperrt.
- `M.rang()` liefert dazu je Rang das Datum. Es ist der Gig, mit dem die Zahl der Wochen
  die Schwelle erreichte; Fahrten zählen mit.

### Werkzeuge
- Die Probe `buehne` prüft Knöpfe, Klick, Datum, Rückweg und Kontrast.
- 1867 Tests.

## 2026-10-17.3

### Behoben
- **App-Icon: die Scheiben sitzen richtig.** Die großen Scheiben stehen jetzt innen am Bund,
  die kleinen außen, wie an einer echten Stange. Bisher war es umgekehrt. Dasselbe gilt für
  das Hantel-Emblem auf den Tourshirts und im README.

## 2026-10-17.2

### Neu
- **Setlist ohne GitHub.** Im Setup steht jetzt zuerst **Lokal starten**: kein Konto,
  kein Token, kein Repo.
  - Programm, Einheiten, Soundchecks und Notizen liegen in der IndexedDB dieses Browsers,
    mit denselben Pfaden wie im Datenrepo.
  - Die App bittet den Browser, den Speicher dauerhaft zu halten. Der Tipp „Zum
    Home-Bildschirm“ steht gleich dabei, weil Safari sonst nach sieben Tagen aufräumt.
- **Sichern und Einlesen** unter *Backstage → App → Daten*, auch im Setup:
  - Die Sicherung ist eine JSON-Datei mit allen Dateien außer `state.json`.
  - Einlesen legt dazu statt zu ersetzen. Dieselbe Einheit kommt nicht doppelt, und ein
    anderes Programm wird nur nach Rückfrage übernommen.
  - Der Zustand wird danach aus allen Einheiten neu berechnet.
  - Im lokalen Modus erinnert der Wochenkopf an eine Sicherung, wenn die letzte zwei
    Wochen her ist und seitdem trainiert wurde.
- **Aufs Gerät umziehen.** Wer mit Datenrepo trainiert, holt mit einem Knopf alles auf
  dieses Gerät und trennt GitHub. Im Repo bleibt alles liegen.

### Geändert
- Die GitHub-Betriebsart bleibt unverändert, im Setup eingeklappt unter „Oder: mit eigenem
  GitHub-Datenrepo“.
- Im lokalen Modus heißt „Zugänge entfernen“ **Alles löschen**. Die Rückfrage nennt die
  Zahl der Einheiten.
- Anfragen an GitHub ohne Token schicken keinen leeren `Authorization`-Header mehr.

### Werkzeuge
- Neu: `js/lokal.js`, `js/sicherung.js` und die Probe `lokal`. Sie prüft, dass im lokalen
  Modus keine einzige Anfrage an GitHub geht.
- Die GitHub-Attrappe der Proben liefert jetzt auch `config.json` und `state.json` im
  Dateibaum.
- 1861 Tests, 558 Probenprüfungen.

## 2026-10-17.1

### Geändert
- **Neues Logo und App-Icon aus der Pixel-Art.**
  - Der Schriftzug SETLIST ist jetzt Pixel-Blech in Bernstein mit schwarzer Kontur. Er
    steht im Kopf von Home und Setup, scharf auf doppelter Größe.
  - Das App-Icon ist eine Pixel-Hantel über einem Pixelfeuer (derselbe Algorithmus wie
    hinter SCHWER, eingefroren). Es ist ganzzahlig vergrößert und bleibt deshalb auch
    auf dem Homescreen scharf.
- **README im Pixel-Stil.**
  - Das Banner zeigt eine Bühne bei Nacht mit Stacks, Pyro, Feuerwand und Publikum, in
    der Mitte den Schriftzug.
  - Die Hauptabschnitte tragen kleine Pixel-Embleme.
  - Neu sind zwei Bildstreifen: die sieben Rangszenen und das Merch-Regal mit Shirts,
    Gold und Platin und einer Reihe Aufnäher.

### Werkzeuge
- `tools/pixel.mjs` baut jetzt alle Pixel-Grafiken, auch Logo, Icons und README-Bilder;
  `--pruefe` deckt sie in der Action mit ab. `tools/icon-gen.py` und
  `assets/banner.svg` entfallen.
- Die Probe `start` prüft Schriftzug und App-Icons.
- 1796 Tests, 520 Probenprüfungen.

## 2026-10-16.3

### Geändert
- **Tourshirts als echte Bandshirts.** Statt einer Liste mit einem flachen Icon hängt
  jedes Quartal als Pixel-Shirt im Merch.
  - Der Tourname macht das Shirt: das erste Wort die Stofffarbe (Molten bordeaux,
    Electric navy, Savage oliv …), das zweite das Emblem auf der Brust (Hantel,
    Scheibe, Amboss, Gitarre, Flammen, Verstärker … zwölf Motive).
  - Vorne steht ein Siebdruck mit SETLIST, Emblem, Tourname und Quartal, die laufende
    Tour trägt einen „Live“-Sticker. Hinten stehen die Tourdaten wie auf jedem
    Tourshirt. „Rückseite zeigen“ dreht das Shirt um, ohne Animation bei „Bewegung
    reduzieren“.
  - Die volle Liste mit Art und Ort lässt sich darunter aufklappen.
- **Gold und Platin als gerahmte Auszeichnungen.** Jede Stufe ist eine eigene Plakette
  an der Studiowand: schwarzer Rahmen, Samtgrund, die Scheibe mit Rillen und farbigem
  Label, darunter ein Messingschild. Doppelplatin trägt zwei Scheiben, Diamant einen
  Stein. Was noch fehlt, hängt schon da, nur abgedunkelt.

### Werkzeuge
- `tools/pixel.mjs` baut dazu `shirts.png` (12 Stoffe, vorne und hinten),
  `embleme.png` (12 Motive, alle verschieden) und `platten.png`.
- Die Probe `merch` prüft Shirt und Wand: Druck vom Tournamen, Wenden, Kontrast der
  Tinte gegen den hellsten Stoffpixel jedes Shirts, abgedunkelte offene Plaketten.
- 1796 Tests, 518 Probenprüfungen.

## 2026-10-16.2

### Neu
- **Monats-Tour mit Endgegner.** Jeden Monat drei Ziele aus dem eigenen Wochenplan:
  - die geplanten Krafteinheiten;
  - die geplanten Fahrten, ohne Rad stattdessen vier Tage Jam, Unplugged oder Mobility;
  - halb so viele saubere Einheiten.

  Am Ende wartet der Endgegner des Monats (Frostriese, Eisgeist, … Krampus), ein
  gehörnter Pixelschädel mit einer Lebensleiste in drei Teilen. Tage vor der ersten
  Einheit und in einer Verletzungspause zählen nicht zum Soll; ein Monat ganz in der
  Pause hat keinen Gegner. Die Karte steht im Merch über der Kutte, frühere Monate
  lassen sich aufklappen. Im Wochenkopf steht „Oktober-Tour: 2 von 3“. Fällt der
  Gegner, sagt der Ansager **TOUR KOMPLETT** (Vorrang direkt nach dem Rang). Dazu gibt
  es Aufnäher für 1, 3, 6 und 12 besiegte Monate, in einer neuen Kategorie „Tour“ mit
  lila Rahmen.
- **Wochen-Soundcheck.** Fällig sonntags für die laufende Woche, montags und dienstags
  noch für die vergangene. Ein Knopf im Wochenkopf führt hin:
  - die Zahlen der Woche: Einheiten, Jams, Mobility-Tage, Fahrten und Kilometer,
    Tonnen, saubere Sätze;
  - „Lief gut“, „Hakt“ und drei Vorsätze.

  Gespeichert wird er als `soundcheck/JJJJ-Www.json` im Datenrepo, ohne Netz kommt er
  in die Warteschlange. Er ist kein Training und ändert am Programm nichts. Die
  Vorsätze stehen danach im Wochenkopf, frühere Soundchecks in der Tour unter
  Einheiten. Aufnäher für 4 und 12 Wochen in Folge.
- **Mobility zählen.**
  - In der Einheit lässt sich „Mobility gemacht“ abhaken (Feld `mobility` am Eintrag).
  - In der Bibliothek trägt **Heute gemacht** einen eigenen Mobility-Eintrag ein
    (`einheiten/<datum>-mobility.json`, kein Zustand), einmal je Tag.
  - Mobility ist kein Training: keine Serie, kein Rang, keine Tonnage, keine
    Übertragung zu intervals.icu, und eine Pause endet dadurch nicht. Historie und
    CSV-Export führen sie mit.
  - Den Aufnäher **Gelenkig** gibt es für drei Mobility-Tage in einer Woche, als
    Leiter 1, 4 und 12 solcher Wochen.
  - Über der Mobility-Gruppe der Bibliothek steht, wie oft es diese Woche schon war.

### Geändert
- **Flightcase-Look.**
  - Karten tragen Kantenschutz aus Metall an allen vier Ecken.
  - Überschriften sind schief geklebte Gaffa-Streifen mit Edding-Schrift (Permanent
    Marker, ab 16 px).
  - Das Tageswort steht in Anton.
  - Beide Schriften liegen im Repo (`assets/fonts/`, Lizenzen OFL und Apache 2.0
    daneben); die CSP bleibt unverändert.
- Neue Pixelmotive: Tourplakat, Nightliner, Lorbeerkranz, Mischpult, der Endgegner
  (`assets/pixel/boss.png`). Dazu aus „Roadie“ (vormals „Orga privat“): Gelenkig, Tour komplett,
  Soundcheck.
- Ohne zwischengespeicherte Einheiten (etwa auf einem neuen Gerät) lädt Home sie
  einmal im Hintergrund nach.

### Werkzeuge
- Neue Probe `rueckschau` für den Soundcheck: fällig, ausfüllen, Datei, Serie,
  Aufnäher, Archiv, offline, Englisch.
- Die Probe `buehne` prüft die Monats-Tour, `einheit` und `bibliothek` prüfen
  Mobility, `start` prüft Gaffa-Kontrast, Schriftgröße und die geladenen Schriften.
- 1791 Tests, 500 Probenprüfungen.

## 2026-10-16.1

### Geändert
- **Jeder Aufnäher hat ein eigenes Motiv.** Bisher teilten sich 57 Aufnäher 22 Bilder:
  Alle Stufen einer Leiter zeigten dasselbe, und alle 20 Plattenclub-Aufnäher dieselbe
  Hantel. Jetzt wächst jede Leiter sichtbar mit:
  - **Gigs:** Setlist-Zettel, Ticket, Plakat, Amp, hochgehaltenes Feuerzeug.
  - **Tourbus:** Fahrrad, Kettenblatt, Bus, Straße, Weltkugel.
  - **Serie:** Kette, Kalender, Flamme, Krone.
  - **Crossover:** Kreuzrad, Rad mit Hantel, gekreuzte Klingen.
  - **Plattenclub:** Jeder Lift ist eine eigene Figur (Kniebeuge, Bankdrücken,
    Rudern, Drücken, Kreuzheben), mit 1–4 Scheiben an der Stange.
  - **Körpergewicht-Marken:** dieselbe Figur auf der Waage.
  - Eigene Lift-IDs in der config bekommen eine neutrale Figur derselben Stufe.
- **Kraft-Aufnäher sind achteckig statt rautenförmig.** Die Farben bleiben, aber die
  Raute ließ für Figur und Hantel zu wenig Platz. Stange und Scheiben sind orange, so
  lassen sie sich zählen.

### Werkzeuge
- `tools/pixel.mjs` baut ein Bild je Aufnäher-ID und bricht ab, wenn zwei Kacheln
  gleich aussehen. Was über den Innenraum eines Rahmens hinausragt, wird abgeschnitten.
- Die Probe `buehne` prüft, dass auf der Kutte keine zwei Aufnäher dasselbe Bild
  tragen.
- 1694 Tests.

## 2026-10-15.1

### Neu
- **Pixel-Aufnäher.** Jeder Aufnäher auf der Kutte hat ein eigenes 24×24-Pixelbild.
  - Die Rahmenform zeigt die Kategorie: Bühne rund, Kraft Raute, Rad eckig, Comeback
    Wappen, Serie Stern.
  - Die Symbole stammen aus der Pixel-Art von „Orga privat“ (eigene Arbeit, keine
    fremden Grafiken), z. B. Blutstropfen fürs Debüt, Hantel für den Plattenclub,
    Tourbus für die Kilometer, Totenkopf für Doom. Klimmzug und Treppe sind neu
    gezeichnet.
  - Offene Aufnäher erscheinen grau, neu verdiente auch auf dem Geschafft-Screen.
- **Rangszenen.**
  - Jeder Rang hat eine Pixel-Szene: Garage, Proberaum, Klub, Halle, Arena,
    Goldbühne und eine neue Hall of Fame mit Vitrine und Goldplatten.
  - Darunter steht die Tour mit allen sieben Stationen: erreichte in Farbe, die
    aktuelle mit Rahmen, kommende abgedunkelt.
- **Pixelfeuer** (Doom-Algorithmus, eigene Umsetzung, `js/feuer.js`).
  - Es brennt klein hinter dem Tageswort SCHWER.
  - Bei einer goldenen Ansage gibt es einen kurzen Feuerstoß am unteren Rand.
  - Mit „Bewegung reduzieren“ im System gibt es kein Feuer; bei verborgener Seite
    hält es an.
- **Ansager** nach der Einheit (`js/ansager.js`). Höchstens eine Ansage, nach Vorrang:
  1. neuer Rang;
  2. neuer Aufnäher;
  3. wieder auf dem Stand vor der Pause;
  4. runde Marke („160 KG“);
  5. Wochenregler auf elf;
  6. „FLAWLESS“.

  Unter *Backstage → App* lässt er sich abschalten; beim Einschalten kommt eine
  Probe. Die Wahl bleibt beim Abmelden erhalten.

### Werkzeuge
- `tools/pixel.mjs` baut die Bildbögen `assets/pixel/aufnaeher.png` und `raenge.png`
  aus den Quellbildern in `tools/pixel/`, ohne Abhängigkeit (PNG über `node:zlib`).
  `--pruefe` vergleicht die Bögen mit den Quellen und läuft jetzt in der GitHub Action.
- Neue Browserprobe `buehne`:
  - Bögen geladen, Szene und Tour-Leiste, jeder Aufnäher mit Bild, offene grau;
  - Glut nur bei SCHWER und nicht bei reduzierter Bewegung;
  - Ansager mit richtigem Vorrang, verschwindet wieder, abschaltbar.
- 39 neue Tests (1690 in 23 Dateien).

## 2026-10-13.2

### Neu
- **MIT-Lizenz.** Bisher lag keine Lizenz im Repo. Rechtlich hieß das „alle Rechte
  vorbehalten“: forken per Knopf ging, anpassen und selbst betreiben nicht. Jetzt steht
  der Quelltext unter MIT (`LICENSE`), Forken und Anpassen ist ausdrücklich erwünscht.
- **Über Setlist** unter *Backstage → App*:
  - gebaut von @cyphomat;
  - Fehler und Wünsche als Issue im Original-Repo;
  - Lizenz und Quelltext;
  - ein ehrlicher Satz „ohne Gewähr“.
  - Im Fork zeigt der Quelltext-Link auf den Fork, Feedback geht weiter ans Original.
  - Alles nur Links: kein Abruf, die CSP bleibt unverändert.
- **Fußzeile** auf dem Einrichtungsbildschirm mit Autor, Lizenz und Issues.
- **READMEs:** Lizenz-Abzeichen und ein Abschnitt „Mitmachen“ / „Contributing“.
- **READMEs: Loslegen oben.** Der Link zur App ging zwischen den Abzeichen unter. Jetzt
  steht gleich unter dem Untertitel „Loslegen → cyphomat.github.io/setlist“ mit drei
  Schritten: privates Repo, Token, App öffnen. „Selbst einrichten“ sagt vorab, dass zum
  Benutzen die gehostete App reicht. Fork und Pages braucht es nur für eine eigene
  Fassung.
- `CLAUDE.md` mit den Regeln für dieses Repo. Der Autor erscheint nur als @cyphomat.

### Geändert
- Kommentare, Tests und der CHANGELOG nennen keinen Vornamen mehr.

### Werkzeuge
- Neue Browserprobe `ueber`:
  - Links, neue Tabs ohne Opener und Referrer;
  - Fork-Fall unter `jens.github.io/setlist/`;
  - Kontrast ≥ 4,5:1 bei 320/390/1280 px in beiden Themen;
  - Englisch;
  - keine Anfrage an fremde Hosts.
- `kontext()` kann die App jetzt unter einer anderen Adresse und ohne Token öffnen.
- 15 neue Tests (1643).

## 2026-10-13.1

### Neu
- **Bildschirm bleibt an.** Während Einheit, Jam, Unplugged und Max-Out geht das
  Display nicht mehr aus. Zum Abhaken des nächsten Satzes muss also nicht mehr
  entsperrt werden.
  - Beim Verlassen der Ansicht gibt die App den Bildschirm wieder frei, egal ob über
    Fertig, Abbrechen oder Zurück.
  - Nach dem Wechsel in eine andere App holt sie die Sperre neu.
  - Ohne Unterstützung im Browser bleibt alles wie bisher (`js/wach.js`).
- **Nach 5×5.** Muss ein Lift zweimal ohne neues Hoch dazwischen in den Deload,
  steckt er fest.
  - Ein Deload an einem höheren Gewicht als der vorige zählt wieder als erster.
  - Beim Start schlägt die App für diesen Lift die nächste Stufe vor: 5×5 → 3×5 → 3×3,
    beim Kreuzheben 1×5 → 1×3. Das Gewicht bleibt und steigt weiter wie bisher.
  - Wechseln geht nur mit deiner Zustimmung und steht als Anpassung
    (`grund: 'schema'`) im Log, der Zustand bleibt also ableitbar.
  - „Noch nicht“ gilt bis zum nächsten Deload.
  - Die Startseite kündigt den Vorschlag an. Die Gewichtsliste zeigt die laufende
    Stufe, und unter *Tour → Kraft → Wo es klemmt* geht es zurück.
  - Ein Schemawechsel verschluckt keinen fälligen Pausen-Deload.
- **Aftershow: Hilfsübungen.** Nach dem Hauptprogramm lassen sich Klimmzüge, Chin-ups,
  Dips, Liegestütze, Face Pulls, Curls und hängendes Beinheben mitschreiben.
  - Je Satz die Wiederholungen über den bekannten Auswahldialog. Hervorgehoben ist, was
    beim letzten Mal ging.
  - Ohne Steigerung: keine Gewichte, kein A/B-Wechsel, keine Tonnage.
  - Sie stehen auf dem Setlist-Zettel, in der Historie, in der Beschreibung für
    intervals.icu und als Bilanz unter *Tour → Kraft*.
  - Zwei neue Aufnäher: **Roadcrew** für zehn Einheiten mit Hilfsarbeit und
    **Hangar 18** für zehn Klimmzüge oder Chin-ups am Stück.
- **Export als CSV** unter *Backstage → App*.
  - Eine Zeile je Lift, Hilfsübung, Zugabe, Jam, Unplugged, Max-Out und Anpassung.
  - Semikolon und BOM, damit Excel die Datei direkt öffnet.
  - Die Datei entsteht im Browser und geht an keinen Dienst. Als Home-Bildschirm-App
    auf iOS öffnet sich das Teilen-Blatt („In Dateien sichern“).
  - Text aus den eigenen Daten kommt nie als Formel an: Ein Ort `=HYPERLINK(…)` landet
    als Text in der Zelle (`js/export.js`).

### Behoben
- **Abbrechen zeigt den aktuellen Stand.** Wer vor der Einheit einen Pausen-Deload
  übernommen und dann abgebrochen hat, sah auf der Startseite noch die alten Gewichte.
- **Einheiten im Hintergrund nachladen.** Ohne Zwischenspeicher, also frisch
  eingerichtet und die Tour nie geöffnet, kannte die Einheit die bisherigen Logs nicht.
  Jetzt lädt sie sie im Hintergrund nach.

### Werkzeuge
- Neue Browserprobe `einheit`: Wachsperre, Schemadialog, Wechsel und Rückweg,
  Aftershow bis zum Aufnäher. `sicherheit` prüft jetzt auch den CSV-Export samt
  Formelschutz. Zusammen 265 Prüfungen.
- 162 neue Tests (1628 in 21 Dateien).

## 2026-10-12.2

### Geändert
- **Der englische Modus ist fertig.** Bisher erschien auch im englischen Modus
  Deutsch, weil `js/coach.js`, `js/store.js` und `js/intervals.js` ihre Texte selbst
  zusammensetzten. Jetzt laufen sie über die Übersetzung:
  - die Ansage: Kopf („17 days away“, „Unfinished business: Back Squat“), Satz und
    **Tageswort** (TECHNIQUE, SOLID, HARD, HEAVY);
  - Form und die Warnung vor einer Fahrt kurz vor dem Eisen;
  - Meilensteine (Jahrestage, alter Stand) und die Minierfolge nach der Einheit;
  - Fehlermeldungen von GitHub und intervals.icu.
- **Das Tageswort bleibt in den Daten deutsch.** Es steht als `angesagt` in jeder
  Einheit, und „Ansage gegen Gefühl“ vergleicht damit. Übersetzt wird nur die
  Anzeige, damit eine englische Einheit dort genauso zählt.
- Auf Deutsch ist alles wortgleich geblieben, mit zwei kleinen Korrekturen: „Vor einer
  Stunde … gefahren“ statt „Vor 1 Stunden“ und „Heute vor einem Jahr“ statt „vor 1
  Jahren“.
- Deutsch bleiben bewusst nur die Übungsinhalte, die Sprüche, die Jam-Bewegungen und
  die Rad-Begründungen. Das ist Fachtext, der eine echte Übersetzung braucht.
- **Testlauf gehärtet wie bei Riffforge:** Die GitHub Actions hängen an Commits statt an
  Versions-Tags (`actions/checkout` v7.0.1, `actions/setup-node` v7.1.0, die Fassung als
  Kommentar daneben), weil ein Tag sich nachträglich verschieben lässt. Beim Checkout
  bleibt das Git-Token nicht im Arbeitsverzeichnis liegen (`persist-credentials:
  false`). Dependabot aktualisiert die gepinnten Commits wie bisher.
- **Browserproben im Repo:** `node tools/proben.mjs` öffnet die echte App in Chromium,
  mit gestellter GitHub-API und festem Datum. Sechs Bereiche mit 202 Prüfungen:
  - Start, Tour mit Backstage, Merch, Songbook, Sicherheit und Englisch;
  - jeweils beide Themen, „Sehr groß“, 360 bis 1280 px;
  - kein Überlauf, keine Seitenfehler.

  Die Proben sind optional und brauchen Playwright. Sie laufen nicht in der GitHub
  Action, und am ausgelieferten Code ändert sich nichts.
- `sprache()` kommt ohne localStorage aus (dann Deutsch). Damit können auch die reinen
  Module übersetzen, und ihre Tests laufen unverändert. 26 neue Tests prüfen die
  englischen Texte und dass das Tageswort in den Daten deutsch bleibt.

## 2026-10-12.1

### Sicherheit
- **Eigener Text wird überall maskiert.** An drei Stellen ging Text aus der
  `config.json` ungeprüft ins HTML: Verletzungsname und Behandlung in der
  Aufwärmliste, der Liftname bei „Warum …“ in der Einheit und die Quellenangabe der
  alten Bestleistungen. Ein Eintrag mit HTML darin wäre auf derselben Herkunft wie Token
  und Key ausgeführt worden. Die Übersetzungsfunktion setzt Werte roh ein; maskiert wird
  deshalb beim Aufrufer.
- **Abmelden räumt das Gerät leer.** „Zugänge entfernen“ löschte bisher nur Token,
  Repo und Key. Einheiten, Injury Report, Gewicht, Schlaf, Fahrten und sogar ungesendete
  Einheiten blieben im Browser. Jetzt geht alles, was Daten sind (`S.alleDatenEntfernen`,
  getestet); nur Thema, Schrift, Sprache und Unplugged-Einstellungen bleiben. Liegen noch
  ungesendete Einheiten in der Warteschlange, nennt die Rückfrage ihre Zahl.
- **Nicht in fremden Seiten.** Lädt eine andere Adresse die App in einem Rahmen, zeigt
  sie nur einen Hinweis mit Link und startet nicht, ruft also auch GitHub nicht auf.
  `frame-ancestors` geht weder per Meta-Tag noch auf GitHub Pages per Header, deshalb
  prüft `js/boot.js` das vor dem ersten Bild. Der eigene Screenshot-Rahmen (gleiche
  Herkunft) bleibt erlaubt. Dazu `referrer: no-referrer` für die ganze Seite.
- **Abgelaufener Token** heißt jetzt auch so: „Token ungültig, abgelaufen oder ohne
  Schreibrecht …“. Die Anleitung empfiehlt eine Laufzeit von etwa einem Jahr.

### Neu
- **Tests mit Node und als GitHub Action.** `node tools/tests.mjs` führt alle 18
  Testdateien aus, zeigt je Datei das Ergebnis und endet mit Fehlercode, sobald etwas
  fehlschlägt. `.github/workflows/tests.yml` macht das bei jedem Push und Pull Request,
  ohne Abhängigkeiten und mit nur lesenden Rechten. Sie nutzt `actions/checkout@v7`,
  `actions/setup-node@v7` und Node 24 (aktuelle LTS). Damit die Actions nicht still
  veralten, meldet Dependabot neue Versionen als Pull Request (`.github/dependabot.yml`).
  Die App selbst hat weiterhin keine Abhängigkeiten.

### Doku
- READMEs: Abschnitt **Tests** (beide Wege, aktuelle Zahl, vollständige Liste),
  **Bibliothek** (Kategorien, Übung des Tages, Notiz auf Wunsch), **App** (Startseite
  als Plakat, Tour mit Reitern, Backstage), **Sicherheit** (Gesundheitsdaten im Repo,
  Abmelden, Einbett-Sperre, Token-Laufzeit), Aufbau-Tabelle.

## 2026-10-04.4

### Geändert
- **Die Bibliothek als Songbook.** Vorher standen dort eine immer offene Zufallskarte mit
  Notizformular und darunter rund siebzig gleich aussehende Zeilen in Großbuchstaben,
  alphabetisch über alle Kategorien gemischt. Gleichnamige Übungen (Battle Ropes als
  Finisher und als Jam) waren kaum auseinanderzuhalten.
  - **Nach Kategorien gegliedert:** Kraft, Technik, Mobility, Finisher, Jam, jede mit
    eigener Farbe, Überschrift und Anzahl. Die Filter zeigen die Zahlen ebenfalls; im
    Englischen heißen die Kategorien jetzt auch englisch.
  - **Ruhige Zeilen:** Name in normaler Schrift, Dosis rechts, der Cue leise darunter.
    Aufgeklappt folgen Erklärung, Cue, Bewegungsstandard, typischer Fehler und „Wenn es
    klemmt“ in einer sauberen Spalte.
  - **Übung des Tages** statt Zufall bei jedem Öffnen: kompakt mit erstem Satz,
    „Ansehen“ klappt sie in der Liste auf, ↻ würfelt neu. Während einer Suche oder mit
    Filter tritt sie zurück.
  - **Notizen nur auf Wunsch:** „Notiz hinzufügen“ öffnet das Formular. Eine
    gespeicherte Notiz steht danach als Text bei der Übung, und die Übung bleibt offen.

## 2026-10-04.3

### Geändert
- **Tour mit Reitern, Backstage als eigener Bildschirm.** Die Tour war eine einzige
  lange Seite: rund zwanzig Auswertungen und darunter noch alle Einstellungen. Jetzt
  sind Daten und Einstellungen getrennt.
  - **Tour:** fünf Reiter im Kopf. *Überblick* (Zahlen, Zum Angeben, Kalender,
    Wochenlast, Merch-Stand), *Kraft* (Bestwerte, Verhältnisse, Hochrechnung,
    Relativkraft, Plateaus, Ansage gegen Gefühl, Verläufe, Volumen), *Körper* (Form,
    Gewicht, Injury-Verlauf), *Rad* (W/kg, Plan gegen Ist, Aerobe Basis, 90 Tage) und
    *Einheiten*. Der zuletzt gewählte Reiter wird gemerkt.
  - **Backstage:** eigener Bildschirm hinter dem ⚙ in der Tour, mit den Reitern
    *Persönlich* (Stimme, Bestleistungen, Injury Report, Prüfwerte), *Orte*,
    *Verbindungen* und *App* (Darstellung, Sprache, Version, Update, Neuberechnung,
    Zugänge).
  - Die Reiterleiste sitzt im Kopf und klebt mit ihm, auch wenn ein Banner den Kopf
    höher macht. Passt sie nicht in die Breite (große Schrift, schmales Handy), lässt
    sie sich wischen; eine Blende am Rand zeigt das an. Pfeiltasten wechseln den
    Reiter, die Leiste ist als Tabliste ausgezeichnet.
  - Hinweise, die auf „≡“ verwiesen, nennen jetzt den Weg in den Backstage.

## 2026-10-04.2

### Geändert
- **Home, rechte Spalte aufgeräumt.** Dieselbe Idee wie beim Plakat: eine Karte je
  Thema, Normales leise, nichts doppelt.
  - **Eine Wochenkarte.** Regler und Woche sind eine Karte. Im Kopf stehen der
    (kleinere) Regler mit „x von y Krafteinheiten“ und darunter die Serie, auch als
    „verschoben, nicht abgesagt“. Die Tage sind Zeilen statt einzelner Karten.
    „Warum diese Einheit“ ist kein eigener Kasten mehr zwischen den Tagen: Die Radzeile
    selbst klappt auf.
  - **Eine Gewichtskarte.** Die fünf Kacheln sind eine Liste: Name, offene
    Fehlversuche, Gewicht. Die Reunion-Tour ist ihr Kopf (Prozent und Balken), und unter
    jedem Lift, der noch unter seinem alten Stand liegt, steht ein dünner Strich.
    **Bei 100 % verschwindet beides.** Die große Karte „100 % · Originalbesetzung
    wieder vereint“ stand vorher jeden Tag unverändert da; gefeiert wird das beim
    Erreichen auf dem Geschafft-Screen und mit dem Aufnäher.
  - **intervals.icu spricht nur bei Bedarf.** Läuft die Anbindung und die letzte Fahrt
    ist frisch, steht dort nichts mehr; die Woche zeigt ohnehin, was gefahren wurde.
    Ein Hinweis kommt, wenn das Rad über drei Wochen ruht, Doppel zusammengefasst
    wurden, nichts verbunden ist oder keine Fahrten ankommen.
  - Im Plakat steht die Serie nicht mehr zusätzlich im Kopf, sie hat ihren Platz in der
    Wochenkarte.

## 2026-10-04.1

### Geändert
- **Home als Bühnenplakat.** Die Startseite war ein Textblock: bis zu acht gleich
  gewichtete Zeilen im selben Kasten, die meisten davon mit der Botschaft „alles
  normal, ändere nichts“. Erst darunter kamen Workout und Startknopf. Jetzt gilt:
  **Nur Ausnahmen sprechen, Normales wird zum Instrument.**
  - **Ein Plakat statt zwei Karten.** Oben stehen Wochentag, Datum und die Lage,
    darunter riesig das Tageswort (TECHNIK, SOLIDE, HART, SCHWER) in seiner Farbe, mit
    leichtem Bühnenlicht dahinter. Es folgen ein Satz, das Workout und der Startknopf.
  - **Ausnahmen im Plakat**, je eine Zeile mit ▲ und nur der erste Satz: Pausen-Deload,
    eine aktive wiederkehrende Verletzung (mit Trend), müde oder platte Form, Rad zu kurz
    vor dem Eisen, Abnehmen zu schnell, zu teuer oder nach oben. Knapper Schlaf und
    niedrige HRV stehen nicht doppelt da, weil das schon die Ansage selbst sagt. Welche
    Lage spricht, entscheidet eine getestete Funktion (`coach.ausnahmen`).
  - **Instrumente** unter dem Plakat: Form, Schlaf, Gewicht pro Woche, Rad und eine
    strukturelle Verletzung, je mit farbigem Punkt und Wert. Antippen klappt die
    ausführliche Zeile von früher auf; offen ist höchstens eine.
  - **Der Spruch wird ein Zitat** ohne Kasten. An schweren Tagen steht dein eigener
    Grund da, mit „— dein Grund“ darunter (vorher fest auf Deutsch „DEIN GRUND“).
  - **Der „Wendepunkt“ ist weg von Home.** Dass ein Lift über dem Stand vor der Pause
    liegt, feiern der Geschafft-Screen und der Aufnäher „Originalbesetzung“. Täglich
    wiederholt war es nur noch Rauschen. Jahrestage alter Bestleistungen bleiben, sie
    kommen und gehen mit dem Kalender.
- `tools/screens.sh` nimmt einen anderen Browser über `CHROME=…`.

## 2026-10-03.2

### Neu
- **Das Rad im Merch-Stand.** Bisher kannte die Kutte nur das Eisen. Jetzt hat sie eine
  eigene Reihe in Stahlblau, wie das Rad überall in der App:
  - **Tourbus:** 100, 500, 1.000, 2.500 und 5.000 km insgesamt.
  - **Stairway to Heaven:** 8.848 Höhenmeter insgesamt, einmal den Everest hoch. Den
    Wert liefert intervals.icu (`total_elevation_gain`, neu im Abruf). Ohne
    Höhenmeter-Daten gibt es den Aufnäher gar nicht erst.
  - **Highway Star:** 100 km in **einer** Fahrt; zwei Fahrten zu je fünfzig zählen nicht.
  - **Doom:** zehn Fahrten mit der Intensität im geplanten Bereich, derselbe Abgleich
    wie in der Tour. Langsam und schwer, wenn es so geplant ist. Belohnt wird die
    Disziplin, locker zu bleiben, nicht die Härte.
  - **Open Air:** zehn Fahrten draußen statt auf der Rolle.
  - **Crossover:** 1, 10 und 26 Wochen mit Krafteinheit **und** Fahrt. Kraft und Rad am
    selben Tag werden bewusst nicht belohnt, davor warnt die App an anderer Stelle.
- **Fahrten zählen als Gig**, seit deiner ersten Einheit in Setlist:
  - für die Gig-Leiter, den Rang und die Serien im Merch;
  - für die Serie auf Home (eine Woche nur auf dem Rad reißt sie nicht mehr). Home,
    Tour-Rekord und Merch rechnen damit gleich;
  - auf dem Tourshirt: an einem Tag mit Kraft steht „Kraft + Rad“, oben die Kilometer
    der Tour;
  - in der Tour-Bilanz mit eigener Kachel „Kilometer“.
- **Fahrten seit Setlist-Start.** Die App lädt von intervals.icu sonst nur 90 Tage.
  Der Merch-Stand holt beim Öffnen einmal alles seit der ersten Einheit und legt es
  schlank im Zwischenspeicher ab, nur die Felder, die er rechnet. Ohne intervals.icu
  gibt es keine Rad-Reihe, auch keine Umrisse.

## 2026-10-03.1

### Neu
- **Der Merch-Stand.** Ein bisschen Spiel, passend zu Bühne und Eisen, erreichbar über
  das Schallplatten-Symbol oben auf Home und über einen Link in der Tour. Alles wird aus
  den Logs berechnet und nirgends gespeichert: wer `state.json` neu berechnet, hat danach
  dieselbe Kutte. Die Leitregel: **belohnt wird Regelmäßigkeit und Qualität, nie Menge.**
  Es gibt keinen Aufnäher fürs Trainieren trotz Verletzung, für mehr Einheiten als
  geplant oder für viele Max-Outs.
  - **Die Kutte.** Aufnäher mit dem Tag, an dem sie verdient wurden: Debüt, 10 bis 250
    Gigs (Tage, nicht Logs), erster Jam, MTV Unplugged, Gitarrensolo (erstes Max-Out),
    zehn Zugaben, *Tight* (zehn Einheiten mit lauter sauberen Sätzen), der
    **Plattenclub** je Grundlift (1 bis 4 Platten je Seite), der **1000-lb-Club**,
    Körpergewicht-Marken (nur mit Waagendaten von intervals.icu), Comeback, Rückweg,
    Originalbesetzung und Serien von 4 bis 52 Wochen. Je Reihe steht nur der nächste
    fehlende Aufnäher als Umriss da, nicht eine Weste voller leerer Kreise.
  - **Gold und Platin** für das bewegte Gewicht: 50, 100, 250 und 500 Tonnen.
  - **Der Rang**, von der Garagenband bis zur Hall of Fame. Gezählt werden Wochen mit
    mindestens einer Einheit, nicht Einheiten, und er fällt nie.
  - **Tourshirts.** Jedes Quartal ist eine Tour mit eigenem Namen, auf dem Rücken alle
    Trainingstage samt Studio. Dazu die **Tour-Bilanz** des Jahres.
- **Bühnenmomente.**
  - Nach der Einheit kommt die **Setlist als Zettel** mit Gaffa-Tape: Geschafftes ist
    durchgestrichen, ein Fehlversuch bekommt den Stempel *nochmal*, darunter die Zugabe.
  - Was die Einheit an **neuen Aufnähern** gebracht hat, steht direkt darunter. Das gilt
    auch nach Jam und Unplugged. Gerechnet wird erst nach dem Speichern mit frisch
    geladenen Logs. Ein veralteter Zwischenspeicher würde längst Verdientes ein zweites
    Mal feiern, deshalb bleibt der Platz dann lieber leer.
  - **Goes to eleven:** ein Wochenregler auf Home. Zehn heißt Plan erfüllt; auf elf geht
    er nur, wenn dabei auch jeder Satz sauber war. Mehr Einheiten als geplant drehen ihn
    nicht weiter.
  - **Reunion-Tour:** so heißt jetzt der Weg zurück zu den alten Arbeitsgewichten. Bei
    100 % ist die Originalbesetzung wieder vereint.
  - Der Finisher in der Einheit hat ein Häkchen **Zugabe gespielt**. Neue Einheiten
    merken sich außerdem das gewählte Studio (`ort`), für den Rückendruck des Shirts.
    Beides bleibt im privaten Repo; an intervals.icu geht davon nichts.
- **Verletzt: die Serie wird eingefroren, nicht gerissen.** Eine Woche ohne Einheit,
  die in die Zeit einer eingetragenen Verletzung fällt, beendet die Serie nicht, zählt
  aber auch nicht mit. Home sagt dann „verschoben, nicht abgesagt“, der Kalender in der
  Tour zeigt die Tage schraffiert. Damit das kein Freifahrtschein wird:
  - Strukturelles zählt nicht. Die Schulter bleibt und würde sonst jede Lücke
    entschuldigen.
  - Ohne „seit“ gibt es kein Fenster.
  - Höchstens sechs Wochen je Eintrag, so weit wie die größte Stufe des Pausen-Deloads.
  - Das Ende stempelt sich selbst: Wer eine Verletzung auf „ruhend“ oder „ausgeheilt“
    stellt, bekommt heute als **Bis**-Datum. Es steht dann im Formular und lässt sich
    korrigieren.

### Behoben
- Eine Anpassung (etwa der Pausen-Deload) zählte als Trainingswoche und hielt damit
  eine Serie am Leben. Jetzt zählt sie nicht mehr, weder in der laufenden Serie noch
  im Rekord.
- `js/verletzung.js` fehlte seit dem Injury Report in der Offline-Liste des Service
  Workers. Es ist jetzt wie `js/merch.js` von Anfang an im Cache.

## 2026-09-24.1

### Neu
- **Deload nach einer Pause.** Bisher passierte bei einer Pause nichts mit den
  Gewichten: die Ansage erkannte ab drei Wochen ein Comeback, aber an der Stange hing
  dieselbe Last wie vorher — und der Deload nach Fehlversuchen hätte erst nach drei
  verlorenen Einheiten gegriffen. Anlass war ein eingequetschter Finger.

  | Pause | Rückschritt |
  |---|---|
  | unter 14 Tage | keiner — bei zweimal pro Woche ist eine verpasste Einheit schon 7–10 Tage |
  | 14–20 Tage | −10 % (derselbe Faktor wie der Deload nach Fehlversuchen) |
  | 21–41 Tage | −20 % |
  | ab 42 Tagen | −30 % |

  Gezählt ab der letzten **Krafteinheit** — Jam, Unplugged und Max-Out halten das
  Gewicht an der Stange nicht. Gerundet wird abwärts: ein Deload, der durch Rundung
  kleiner ausfällt als angesagt, ist keiner.

  **Ein Vorschlag, keine stille Änderung.** Beim Tippen auf „Training starten" kommt
  zuerst eine Karte mit den neuen Gewichten je Übung. *Übernehmen* schreibt eine
  Anpassung ins Log, *Wie vorher* behält die Gewichte und fragt für diese Pause nicht
  noch einmal — erst wieder, wenn sie in die nächste Stufe rutscht. Ist im Injury
  Report etwas eingetragen, das während der Pause begann, steht es auf der Karte.

  **Der Rückweg geht doppelt so schnell.** Verlorene Kraft kommt schneller zurück, als
  sie entstanden ist. Bis zum Gewicht vor der Pause steigt jede erfolgreiche Einheit um
  das doppelte Inkrement (Squat +5, Kreuzheben +10), gedeckelt am alten Stand. Ein
  Fehlversuch beendet die Abkürzung, danach gilt die normale Mechanik. Bei −10 % heißt
  das: zwei Einheiten statt vier zurück.

### Bewusst so
- **Alles liegt im Log.** Der Rückweg steht als `ziele` in der Anpassung, der Zustand
  leitet ihn nur ab. Ein Test prüft, dass `deriveState` über Pause, doppelte Schritte
  und einen Fehlversuch hinweg exakt denselben Zustand liefert — sonst hätte
  „state.json neu berechnen" den Rückweg stillschweigend gelöscht.
- **Nur einmal je Pause.** Wer übernimmt und die Einheit dann abbricht, steht beim
  nächsten Start vor derselben Pause. Ohne Gegenregel gäbe es ein zweites Mal −10 %.
  Eine Anpassung nach der letzten Krafteinheit gilt deshalb als erledigte Pause.
- **Faustregeln, keine Messwerte.** Die Stufen folgen dem, was sich in der Praxis
  bewährt hat: in den ersten zwei Wochen hält sich Maximalkraft weitgehend, danach geht
  es spürbar bergab, nach sechs Wochen sind auch Technik und Sehnen wieder ein Thema.
  Die Karte sagt das so.

### Geändert
- Die Comeback-Schwelle der Ansage liegt jetzt bei **14 statt 21 Tagen** und nutzt
  dieselbe Konstante wie der Deload — die erste Einheit nach einer echten Pause ist
  TECHNIK, egal ob um 10 oder 20 % zurückgenommen wurde.
- Eine Testvorlage in `tests/coach.test.js` hängte den 25.08. hinter den 15.09. an und
  lief nur, weil 21 Tage zufällig genau unter der alten Schwelle lagen. Jetzt
  chronologisch, wie die echte Historie.

---

## 2026-09-18.2

### Neu
- **Eine zweite Scheibenzeile.** Der Rechner zeigt gern `25 + 15` — und an der Stange
  liegen in vielen Studios nur 20er, 10er und 5er. Darunter steht jetzt dieselbe Last
  **nur aus 20/10/5/2,5/1,25**: die durchgehend halbierbare Reihe, die jedes Studio
  vollständig hat. Aus `25 + 15` wird `2×20`, aus `25` wird `20 + 5`, aus `15` wird
  `10 + 5`. Auch bei den Aufwärmsätzen, dort kompakt in derselben Zeile.

  **Bewusst nicht je Studio einstellbar.** Welche Scheiben gerade herumliegen, sieht man
  schneller, als man es pflegen würde — und eine Einstellung, die niemand pflegt, ist
  schlechter als keine.

### Bewusst so
- **Kein Schwellenwert, ab dem sich die zweite Zeile „lohnt".** Sie erscheint genau dann,
  wenn sie etwas anderes sagt: kommt die Hauptlösung ohnehin ohne 25er und 15er aus, wäre
  die Alternative dieselbe Zeile und entfällt von selbst. Bei 14 von 47 geprüften
  Gewichten ist das der Fall. Ein erster Entwurf ließ stattdessen die größte verwendete
  Scheibe weg — der schlug bis 77,5 kg `2,5 + 2,5` statt `5` vor, also Kleinkram, den
  jedes Studio hat.
- **Die Alternative ist leiser gesetzt.** Sie führt nicht, sie steht daneben — auf einen
  Blick muss klar bleiben, was der Plan ist und was das Ausweichen. Beide Farben bleiben
  über dem AA-Kontrast (5,04:1 und 7,39:1 auf der Karte).
- Wer keine gängigen Scheiben im Vorrat hat, bekommt keine Alternative statt einer, die
  sich nicht laden lässt.

---

## 2026-09-18.1

### Neu
- **Injury Report.** Kleine Verletzungen, die wiederkommen, und solche, die bleiben —
  beide mit deiner eigenen Behandlung daneben. Einzutragen unter
  *Backstage → Persönliches*.

  **Zwei Arten, und der Unterschied ist nicht kosmetisch.** *Wiederkehrend* kommt und
  geht: die Plantarfaszie meldet sich, wird behandelt, wird ruhig, meldet sich wieder.
  Sie hat einen Verlauf, der sich zu verfolgen lohnt, und wird nach jeder Einheit kurz
  abgefragt. *Strukturell* bleibt: eine Kalkablagerung im Schultergelenk geht nicht weg,
  weil man sie gut behandelt. Sie sperrt eine Bewegung, und das bleibt so — deshalb wird
  hier **nicht** nach dem Verlauf gefragt. Eine tägliche Frage nach etwas, das sich nicht
  ändert, ist Lärm.

  **Was gesperrt ist, kommt nicht mehr vor.** Der Jam würfelt es nicht, das Unplugged
  nimmt es nicht, Technik, Mobility und Finisher lassen es weg. Eine Einschränkung, die
  man jedes Mal von Hand wegklicken muss, klickt man irgendwann nicht mehr weg. Bleibt zu
  wenig übrig, greift eine Notbremse und die volle Auswahl gilt wieder — ein leerer
  Bildschirm wäre keine Rücksicht, sondern ein Fehler.

  **Deine Behandlung steht da, wo du sie brauchst:** in der Ansage auf dem
  Startbildschirm und als abhakbarer Punkt im Soundcheck. Der Igelball hilft nur, wenn
  man an ihn denkt, bevor man losgeht — und eine Erinnerung, die man nicht wegklicken
  kann, liest man nach dem dritten Mal nicht mehr.

  **In der Tour** ein Punktband je wiederkehrender Sache: besser, gleich, schlechter je
  Einheit. Bewusst ein Band und keine Kurve — es sind drei Stufen, keine Messwerte, und
  eine Linie würde eine Genauigkeit vortäuschen, die es nicht gibt.

### Bewusst so
- **Die App stellt keine Diagnose und schlägt keine Behandlung vor.** Sie weiß nichts
  über Plantarfaszien. Was als Behandlung dasteht, hast du eingetragen — von deinem Arzt,
  deiner Physiotherapie oder aus eigener Erfahrung. Die App merkt sich das und hält sich
  daran. Das ist, was eine App leisten kann: nicht vergessen.
- **Grundübungen werden nur angemerkt, nie weggelassen.** Kniebeuge, Bankdrücken, Rudern,
  Drücken und Kreuzheben *sind* das Programm — an ihnen hängen A/B-Wechsel, Steigerung
  und Deload. Fehlt eine, hat die 5×5-Mechanik nichts mehr zu rechnen. Wer eine
  Grundübung wirklich nicht machen kann, ändert sein Programm und nicht seinen
  Verletzungseintrag. Die Oberfläche sagt das auch so.
- **Die Beobachtung zur Trainingslast ist keine Ursachenaussage.** Wie viele
  Krafteinheiten in der Woche vor einer Verschlechterung lagen, steht in der Tour — mit
  dem ausdrücklichen Hinweis, dass dafür mehr nötig wäre als ein paar Datenpunkte.
  Deuten musst du es selbst.

### Geändert
- **`tn()` für Singular und Plural.** Nach dem vierten „1 Einheiten" in der Oberfläche
  gibt es jetzt eine Mechanik statt vier handverzweigter Zeilen: bei `n === 1` greift
  `<schlüssel>.eins`, falls hinterlegt, sonst bleibt es beim Plural. Ein Test hält fest,
  dass jede Singularform auch ihre Pluralform hat — sonst stünde bei zwei Stück ein
  Schlüsselname statt eines Satzes.

---

## 2026-09-12.5

### Behoben
- **„Steht seit 1 Einheiten."** Falscher Plural — und bei einer Einheit war die
  Aussage ohnehin leer: das ist schlicht die letzte. Der Satzteil erscheint jetzt
  erst ab zwei. Dasselbe beim Deload-Zähler: „noch ein Fehlversuch" statt
  „1 offene Fehlversuche".
- **Die Kurven bei *Kraft je Kilo* waren nicht eindeutig zuzuordnen.** Eine Übung
  ohne genug Wiegungen bekommt keine Kurve — dadurch sah die nächste so aus, als
  gehöre sie zur vorherigen. Zeile und Kurve stehen jetzt in einer Gruppe mit
  Trennlinie dazwischen.

### Dokumentation
- **Vier neue Screenshots in beiden READMEs**: die Kraftverhältnisse mit Diagnose,
  Hochrechnung samt Relativkraft und Plateaus, die Prüfwerte im Max-Out und ein
  Bewegungsstandard in der Bibliothek. Echte Bildschirme, keine Mockups.
- `tools/shots.mjs` kann jetzt auch Szenen aufnehmen, die einen **Verlauf**
  brauchen: Logs über den Baum und `git/blobs`, dazu Zustand, Prüfwerte und
  Wiegedaten. Ohne das standen die Analyse-Bildschirme auf den Startgewichten —
  bei denen zufällig alles stimmt, und ein Bildschirm, auf dem nichts auffällt,
  zeigt nicht, wozu er da ist.

---

## 2026-09-12.4

### Neu
- **Prüfwerte lassen sich im Max-Out messen.** Bisher tippte man sie im Backstage
  ein. Aber genau so testet man sie ohnehin — aufwärmen, herantasten, ein schwerer
  Satz —, und ein Test ist ein Ereignis mit Datum. Der Max-Out hat deshalb eine
  zweite Gruppe: Klimmzug, Dip, Front Squat, einarmiges Drücken, Step-Up,
  einbeiniges Kreuzheben und Farmer's Carry.

  **Gemessen schlägt eingetragen** — dieselbe Rangfolge wie bei den Bestwerten, wo
  ein Max-Out ein `Maximum` liefert und ein Arbeitssatz nur eine `Untergrenze`. Die
  Tour weist aus, woher der Wert kommt. Statt eines Arbeitsgewicht-Vorschlags zeigt
  die Ergebniskarte direkt, was der Wert für die Verhältnisse bedeutet; bei
  Klimmzug und Dip zusätzlich die bewegte Gesamtlast, damit nachvollziehbar bleibt,
  woraus sich das Verhältnis ergibt.

### Bewusst so
- **Ein Prüfwert-Test kann die Progression per Bauart nicht anfassen.** Er trägt im
  Log `check` statt `lift` — nicht `lift` mit einer Sonderbehandlung. Diese
  Übungen haben kein Arbeitsgewicht, das steigen könnte, und ein Feldname, der das
  ausdrückt, ist verlässlicher als eine Abfrage, die jemand später übersieht.
  Arbeitsgewichte, A/B-Wechsel und Fehlversuchszähler bleiben unberührt.

### Behoben
- **Ein Klimmzug ohne Zusatzgewicht ließ sich nicht speichern.** Der Speichern-Knopf
  blieb gesperrt, weil die Gültigkeitsprüfung am geschätzten Maximum hing und
  `e1rm(0, 8)` nichts ergibt. Dieselbe Null-Regel hatte zuvor schon beide
  Klimmzug-Verhältnisse lautlos verschwinden lassen — sie stand an drei Stellen im
  Code und steht jetzt an einer (`pruefwertGueltig`).
- Ein Prüfwert-Test erschien im Verlauf ohne Namen, weil dort ein Eintrag aus
  `config.lifts` gesucht wurde, den es für ihn nicht gibt.

---

## 2026-09-12.3

### Neu
- **Prüfwerte: acht weitere Kraftverhältnisse.** Die Verhältnis-Tabelle enthält
  mehr, als sich aus dem 5×5 ableiten lässt — Klimmzug zu Dip zu Drücken und die
  einseitige Arbeit. Diese Übungen erzeugt das Programm nicht selbst, also werden
  sie unter *Backstage → Persönliches* eingetragen: Klimmzug, Dip, Front Squat,
  einarmiges Drücken, Step-Up im Frontrack, einbeiniges Kreuzheben und
  Farmer's Carry. Damit wächst die Tour von vier auf **zwölf Verhältnisse**.

  Erfasst wird **Gewicht und Wiederholungszahl**, nicht nur ein Gewicht. Das ist
  keine Bequemlichkeitsfrage: fünf Klimmzüge mit zehn Kilo sind etwas anderes als
  einer mit dreißig, und ohne die Wiederholungszahl ließen sich beide nicht auf
  dieselbe Basis bringen wie die Arbeitsgewichte.

  Bei Klimmzug und Dip trägt man nur den **Zusatz** ein — der eigene Körper zählt
  mit und kommt aus der Waage oder, ohne intervals.icu, aus einem Feld daneben.
  Ohne bekanntes Körpergewicht entfallen genau die drei Paare, die es brauchen.

### Geändert
- **Gerechnet wird jetzt durchgehend auf e1RM-Basis.** Solange alle Lifts mit
  derselben Wiederholungszahl laufen, ist das Verhältnis zweier Arbeitsgewichte
  identisch mit dem ihrer geschätzten Maxima — der Formelfaktor kürzt sich heraus.
  Sobald aber ein Prüfwert mit einer anderen Wiederholungszahl dazukommt, stimmt
  das nicht mehr: 82,5 zu 105 sind 0,79, aber ein Fünfersatz gegen einen
  gemessenen Einzelversuch sind 0,88. **Zwölf Prozent Unterschied**, und niemand
  sieht der Zahl an, woher sie kommt. Für die vier bisherigen Verhältnisse ändert
  sich dadurch nichts.
- **Die Diagnose bleibt bei den Grundlifts.** Drei der neuen Paare hängen am
  Kreuzheben und zwei an der Kniebeuge. Wer einseitige Arbeit nie trainiert, hätte
  dort reihenweise „Kreuzheben ist voraus" erzeugt — eine Diagnose über den
  falschen Lift. Für die Prüfwerte gibt es stattdessen eine eigene, vorsichtigere
  Aussage: genannt wird nur, was selbst die schwache Seite eines Paars ist.

### Bewusst so
- **Ein Zusatz von null ist eine Angabe, kein fehlender Wert.** Klimmzüge ohne
  Zusatzgewicht sind trotzdem eine Last, nämlich der eigene Körper. Die erste
  Fassung verwarf die Null — beide Klimmzug-Paare fielen lautlos weg.
- **Klimmzug zu Dip ist als Faustregel ausgewiesen, nicht als belegt.** Die
  Tabelle vergleicht diese beiden über Wiederholungen, nicht über Last; der Wert
  1,25 ist aus ihren Gewichtsangaben gebildet und damit eine Ableitung, keine
  Aussage der Quelle. Alle anderen Zielwerte dieser Gruppe stehen dort direkt.

---

## 2026-09-12.2

### Neu
- **Ein Analyseteil in der Tour.** Vier Blöcke, die eine Frage beantworten, die
  man sich selbst nicht beantworten kann — beim eigenen Training sieht man immer
  nur den Lift, an dem man gerade steht.

  **Wo du schief stehst.** Vier Kraftverhältnisse mit Ist-Wert, Zielwert und
  Abweichung. Der Zielwert für Back Squat zu Kreuzheben stammt aus einer
  Verhältnis-Tabelle, der Rest sind gängige Faustregeln — beides ist in der
  Anzeige unterschieden, nicht vermischt. Daneben steht ein zweiter Maßstab: dein
  eigener Stand vor der Pause aus den `reference`-Werten. Beim Wiederaufbau ist
  der aussagekräftiger als ein Durchschnitt über alle Körper.

  Entscheidend ist aber nicht die Liste, sondern was daraus folgt: **fällt derselbe
  Lift in mehreren Paaren auf, nennt die App ihn als Ursache.** Ein einzelnes
  schiefes Verhältnis ist mehrdeutig — liegt es am Zähler oder am Nenner? Erst zwei
  Stimmen sind eine Aussage. Dazu ein Vorschlag, was zu tun wäre, mit den Übungen,
  die ohnehin schon in der Bibliothek stehen.

  **Wann du wieder da bist.** Hochrechnung je Übung aus der tatsächlichen
  Steigerungsrate (Ausgleichsgerade über acht Wochen, nicht zwei Einheiten
  verglichen) bis zum Gewicht vor der Pause. Drei Lagen: erreicht, läuft, steht —
  und bei einer Rate von null oder darunter *keine* Hochrechnung, denn „in null
  Wochen" wäre schlimmer als nichts.

  **Kraft je Kilo.** Arbeitsgewicht geteilt durch Körpergewicht, mit Verlaufskurve.
  Im Defizit die ehrlichere Zahl: absolut zu halten ist dort schon Fortschritt.
  Ohne Waagendaten entfällt der Block ganz statt eine leere Karte zu zeigen.

  **Wo es klemmt.** Plateaus, bevor der Deload-Zähler sie meldet. Neu daran ist die
  Satzquote: sie zählt einzelne Sätze statt Einheiten. Vier von fünf ist eine andere
  Lage als zwei von fünf, und beides zählt als genau ein Fehlversuch.

### Bewusst so
- **Verglichen wird nur, was dieselbe Güte hat.** Ein Verhältnis aus einem
  gemessenen und einem geschätzten Wert beschreibt die Testhistorie, nicht die
  Kraft. Basis sind deshalb die Arbeitsgewichte — alle aus derselben Progression.
  Ein Vergleich aus Max-Outs erscheint zusätzlich, aber nur wenn für **beide** Lifts
  einer vorliegt. Gemischt wird nie.
- **„Erreicht" heißt gehoben, nicht zugeteilt.** Der Automat kann ein Gewicht
  vergeben, das noch unter der Stange bewiesen werden muss. Wer sich sagen lässt, er
  sei wieder bei seinem alten Bestwert, ohne ihn gehoben zu haben, bekommt ein Lob
  für nichts.
- **Das Kreuzheben läuft mit einem Satz statt fünf.** Ein Einzelsatz lässt sich
  schwerer machen, das Verhältnis Squat zu Kreuzheben fällt dadurch etwas zu
  freundlich für die Stange aus. Das steht so in der Oberfläche, statt weggerechnet
  zu werden.

### Behoben
- **Ein Wellness-Satz ohne Datum riss vier Auswertungen mit.** `gewichtsReihe`
  prüfte die Waage, aber nicht das Datum, und warf beim Sortieren. Weil der ganze
  Wellness-Block in einem `try` hängt, fielen damit Gewichtskurve, Abnehmrate,
  Watt pro Kilo und Form gleichzeitig aus — ein fehlendes Feld in einer Zeile.
  Beim Bauen des Relativkraft-Blocks aufgefallen, der dieselbe Funktion nutzt.
- **Die Tour listete ihre Renderer zweimal** — einmal für den Normalfall, einmal
  für den Offline-Stand aus dem Zwischenspeicher. Jeder neue Block wären zwei
  Zeilen an zwei Stellen gewesen; eine davon vergisst man, und dann zeigt die Tour
  ohne Netz etwas anderes als mit. Jetzt eine Funktion, die beide Pfade aufrufen,
  und ein Durchlauf, der online gegen offline vergleicht.
- Zwischensummen in `tests/stats.test.js` und `tests/wod.test.js` lasen sich wie
  das Ende des Laufs, obwohl danach noch Hunderte Zeilen Tests kamen.

---

## 2026-09-12.1

### Neu
- **Bewegungsstandards: wann die Wiederholung zählt.** Zu jeder Übung stand bisher
  ein *Cue* („Ellbogen hoch halten") und eine Erklärung, warum sie im Programm ist.
  Beides sagt, wie es sich anfühlen soll. Keines sagt, **ob der Satz gültig war** —
  und genau das fragt man sich mitten in der Einheit, und beim Jam bei jeder
  Bewegung, die man selten macht.

  Neues Feld `standard` an **60 Übungen**, formuliert als Prüfkriterium statt als
  Hinweis. Nicht „tief in die Hocke", sondern „Hüftfalte unter der Kniescheibe,
  oben Hüfte und Knie ganz gestreckt". Sichtbar in der Bibliothek, im Jam-Aufklapper,
  im Unplugged-Plan und in der laufenden Einheit — überall dort, wo Cue und
  Erklärung schon stehen. Die Volltextsuche greift mit: wer *Lockout*, *Hüftfalte*
  oder *Abpraller* eingibt, findet die Übung über ihr Kriterium.

  **Bewusst nicht überall.** Eine Dehnung hat keine gültige Wiederholung, und bei
  Erg und Battle Ropes zählt die Uhr. Alle zehn Mobility-Übungen, die vier
  Mono-Geräte und die drei Seil-Einträge bleiben deshalb ohne Standard. Ein Feld,
  das dort trotzdem stünde, sähe nach Sorgfalt aus und wäre das Gegenteil — dieselbe
  Überlegung wie bei den Quellenangaben. Tests halten diese Entscheidung fest,
  damit sie beim nächsten Nachtragen nicht verloren geht.

### Behoben
- **Jede Unplugged-Übung hätte denselben Standard angezeigt** — den der
  Sprungkniebeuge, auch bei Liegestützen. Ursache war ein fest verdrahteter Text in
  `baueSession` statt der Durchreichung aus der Übung; im Jam fiel das Feld beim
  Bauen sogar ganz weg. Beim Gegenlesen im Browser aufgefallen, bevor es jemand
  gesehen hat. Beide Bau-Funktionen reichen das Feld jetzt durch, und je ein Test
  vergleicht über mehrere hundert gebaute Teile den Standard mit seiner Quelle —
  ein falscher Standard ist schlimmer als gar keiner.
- `tests/wod.test.js` gab mitten im Lauf eine Zwischensumme aus, die sich wie das
  Ende las, obwohl danach noch Tests kamen.

---

## 2026-09-10.1

### Geändert
- **Erklärender Text war zu leise.** `--dim` trägt fast alle Hinweiszeilen der App
  und stand bei **2,40:1** auf `--panel` — WCAG AA verlangt für kleine Schrift
  4,5:1. Ausgerechnet die kleinsten Stellen hingen daran: die Rekord-Beschriftung
  (9,5 px), die Korrektur-Knöpfe (10,5 px), die *Danach*-Zeile im Unplugged, die man
  vom Boden aus liest.

  Nachgemessen und neu gesetzt, Farbton behalten, Hierarchie `fg > muted > dim`
  bleibt erhalten:

  | Variable | vorher | nachher | Kontrast (bg / panel) |
  |---|---|---|---|
  | `--dim` dunkel | `#57535c` | `#8a848e` | 5,37 / 4,95 |
  | `--dim` hell | `#8b8580` | `#736d68` | 4,52 / 5,10 |
  | `--rot` | `#c4443c` | `#d2564e` | 4,82 / 4,44 |
  | `--line` | `#2c2a30` | `#3a373f` | Kartenkanten sichtbarer |

  Zwei bewusste Ausnahmen: `--rot` bleibt auf `--panel` mit 4,44:1 knapp unter AA —
  strikt wäre `#dd6a62`, das wirkt ausgewaschen, und Rot steht überwiegend im Banner
  auf `--bg`. Und `--line` bleibt leise: echte 3:1 für Rahmen würde die App
  vergittern, das ist eine Design- und keine Lesbarkeitsfrage.

### Neu
- **Schriftgröße umschaltbar** unter *Backstage → Darstellung*: Normal, Groß (+10 %),
  Sehr groß (+20 %). Die Wahl liegt lokal (`setlist.schrift`) und gilt nur auf diesem
  Gerät — sie geht nicht ins Repo, weil sie zum Bildschirm gehört und nicht zum
  Training.

  Dafür sind **108 feste Pixelgrößen auf `rem` umgestellt** (101 in `css/style.css`,
  7 inline in `js/app.js`); skaliert wird an einer einzigen Stelle über
  `html{font-size}`, gesetzt aus `js/boot.js` **vor dem ersten Bild** — sonst
  flackert die App beim Start kurz in der falschen Größe. Dieselbe Mechanik wie beim
  Thema.

  Bei *Normal* ist `1rem = 16px`: die Darstellung ist pixelgleich zu vorher. Das ist
  nicht behauptet, sondern geprüft — acht Bildschirme vor und nach der Umstellung
  aufgenommen und byteweise verglichen, alle acht identisch.

### Behoben
- Der Würfelknopf im Unplugged zeigte auf einen i18n-Schlüssel, den es nicht gibt
  (`aria.wuerfeln`) — sein Vorlese-Text blieb dadurch beim Sprachwechsel deutsch.

---

## 2026-09-09.1

### Behoben
- **Ein abgewählter Satz wurde stillschweigend wieder mitgezählt.** Alle fünf Sätze
  abgehakt, dann einen wieder abgewählt — die Übung galt trotzdem als fertig,
  *Einheit abschließen* blieb aktiv, und die Pausenuhr stoppte.

  Ursache: `delete` hinterlässt in `done` ein **Loch**, ohne die Länge zu ändern.
  `Array.prototype.every` und `map` überspringen solche Löcher — die Prüfung
  `done.length === sets && done.every(v => v !== undefined)` war deshalb grün, obwohl
  ein Satz fehlte. Beim Abschließen blieb das Loch als `null` im Log stehen und ging
  dort als erfüllt durch: **das Gewicht stieg für einen Satz, den man gerade
  ausdrücklich zurückgenommen hatte.**

  Die Vollständigkeitsprüfung läuft jetzt als Schleife über die Indizes
  (`saetzeVollstaendig`), und die Wiederholungen gehen als dichte Liste ins Log
  (`saetzeAlsListe`) — ein nicht erfasster Satz wird zur echten Null und fällt damit
  als Fehlversuch auf, statt sich als Erfolg zu tarnen. Beide Richtungen im Browser
  nachgestellt: vorher „immer noch abschließbar", nachher richtig gesperrt.

---

## 2026-09-02.6

### Neu
- **Unplugged.** Fünfzehn Minuten, nur Körpergewicht, im Zweifel leise. Der Jam braucht
  Platz, Gerät und meist zwanzig Minuten — das hier ist die andere Lage: morgens im
  Wohnzimmer, die Familie schläft noch, in einer Viertelstunde muss es vorbei sein.
  - 22 Übungen, nichts davon braucht Gerät. Stuhl und Sofa stehen ohnehin da.
  - Feste Intervalle statt Wiederholungszahlen — bei Zeitdruck zählt niemand mit.
  - Eine geführte Uhr, die selbst durch die Abschnitte läuft: große Zahl, aktueller Cue,
    Vorschau auf das Nächste. Lesbar vom Boden aus, mitten im Liegestütz.
  - 10, 15 oder 20 Minuten. Pause, Überspringen, Abbrechen.

### Bewusst so
- **„Leise" ist Voreinstellung, nicht Zusatz.** Wer um sechs Uhr Burpees springt, weckt das
  halbe Haus — und macht es genau einmal. Im Leise-Modus fällt alles Springende weg, und
  die App gibt beim Wechsel **keinen Ton**, nur Vibration.
- **Ausgewogen statt zufällig.** Jede Runde nimmt eine Übung je Muskelrichtung (Druck,
  Beine, Rumpf, Puls). Ohne das kämen vier Beinsachen hintereinander und Runde drei wäre
  nur noch Verwaltung. Über 60 Seeds geprüft.
- **Ehrlich beim Ziehen.** Ohne Stange gibt es keinen vertikalen Zug. Der Rücken bekommt
  Streckarbeit am Boden, und genau das steht auch auf dem Bildschirm — statt so zu tun,
  als wäre Superman ein Klimmzug.
- Unplugged rührt weder Arbeitsgewichte noch den A/B-Wechsel an, taucht aber in Historie,
  Kalender und Wochenlast auf — wie der Jam.

### Nebenbei
- Commit-Nachrichten für Einheiten ohne `workout` lauteten „Einheit undefined am …".

---

## 2026-09-01.81

### Dokumentation
- **README beider Sprachen mit Screenshots der neuen Bildschirme**: Ersteinrichtung,
  „Deine Stimme", Orte und Geräte, die Ortswahl aus der Kopfzeile und der Fork-Hinweis.
  Echte Bildschirme mit Beispieldaten, keine Mockups.
- Neue Tabelle **Einrichten und anpassen** in den Funktionen. „Deine Stimme" und „Orte und
  Geräte" standen bis jetzt unter *Rad und Kondition* — dort gehörten sie nie hin.
- `tools/shots.mjs` ergänzt `tools/screens.sh`: ein paar Bildschirme hängen daran, was die
  API *antwortet* (fehlende `config.json`, neuere Version im Original) und lassen sich
  nicht aus dem Zwischenspeicher stellen. Playwright statt Chrome-unter-macOS, damit es
  überall läuft.

### Nebenbei
- Ankreuzfelder tragen jetzt die Bernsteinfarbe der App statt des Browser-Blaus.

---

## 2026-09-01.80

### Behoben — Datenverlust
- **Orte konnten verschwinden (schwerwiegend, von mir eingebaut).** Wer die Tour öffnete,
  *bevor* die Konfiguration geladen war, bekam einen leeren Orte-Entwurf. Der blieb in
  einer Modulvariable hängen und wurde auch dann nicht erneuert, wenn die Konfiguration
  kurz darauf ankam — die Liste zeigte weiter „Noch keine Orte eingerichtet". Ein Klick auf
  *Orte speichern* schrieb daraufhin `gyms: []` in die `config.json`, mit einem fröhlichen
  „ORTE GESPEICHERT" dazu. Nachgestellt und Zeile für Zeile belegt.

  Vier Stellen repariert:
  - Ohne geladene Konfiguration entsteht **kein** Entwurf mehr; es steht „Lädt…" und der
    Speichern-Knopf ist gesperrt.
  - Ein Entwurf wird verworfen, sobald eine Konfiguration geladen ist — auch aus dem
    Zwischenspeicher. Ein veralteter Entwurf kann keine frische Konfiguration überdauern.
  - Steht die Tour beim Fertigladen schon offen, wird sie aufgefrischt statt stehen zu
    bleiben (und der Mensch nicht auf den Startbildschirm zurückgerissen).
  - Letzte Sicherung beim Speichern: ein leerer Entwurf gegen eine Datei, in der Orte
    stehen, wird nur geschrieben, wenn wirklich etwas geändert wurde. Ausdrückliches
    Löschen aller Orte bleibt damit möglich, versehentliches Leerschreiben nicht.
- Der Ort-Knopf in der Kopfzeile blieb nach der Rückkehr aus der Tour auf altem Stand.

### Falls es dich getroffen hat
`config.json` liegt in einem Git-Repo — jede Änderung ist ein Commit. Unter
`setlist-data` → `config.json` → **History** steht der Stand von vor dem Überschreiben,
inklusive `gyms`-Block zum Zurückkopieren.

---

## 2026-09-01.79

### Neu
- **Der Ort steht jetzt im Kopf.** Ein Knopf in der Kopfzeile zeigt, wo du gerade
  trainierst, und öffnet die Auswahl — auf dem Startbildschirm wie im Jam. Vorher ging das
  nur im Jam, und man musste erst dorthin navigieren, um umzustellen.
- In der Auswahl steht je Ort, wie viele Jam-Bewegungen dort möglich sind (`14/31`) —
  sonst wählt man einen Ort und merkt erst danach, dass kaum etwas übrig bleibt.
- Im Jam ersetzt der Knopf die alte Chipreihe. Ein Umstellen dort würfelt weiterhin sofort
  neu, mit gleichem Seed und anderem Vorrat; der Hinweis unter der Kopfzeile bleibt.

### Bewusst so
- **Ohne eingerichtete Orte bleibt der Knopf weg.** Ein Schalter mit genau einer Stellung
  ist kein Schalter — und alles verhält sich dann exakt wie vorher.
- Lange Ortsnamen werden in der Kopfzeile beschnitten statt sie zu sprengen; im Dialog
  steht der volle Name.

---

## 2026-09-01.78

Die Schicht, die aus einem Programm *deine* App macht — bisher lag sie nur in
handgeschriebenem JSON und war damit faktisch für genau eine Person erreichbar.

### Neu
- **Tour → Backstage → Deine Stimme.** Drei Dinge sind jetzt in der App eintragbar:
  - **Dein Grund** — erscheint an den harten Tagen, und nur dann, damit er sich nicht
    abnutzt.
  - **Eigene Zeilen** — eine pro Zeile, gemischt mit den 52 mitgelieferten.
  - **Bestleistungen von früher** — je Übung Datum, bestes Einzel, bester 5er. Mit Datum
    erinnert die App an Jahrestagen daran:

    > **Aus deiner Geschichte** — Heute vor 5 Jahren: 140 kg Back Squat. Heute stehst du
    > bei 40 kg — nicht weil du weniger kannst, sondern weil du wieder anfängst.

### Bewusst so
- **Was von Hand gepflegt wurde, überlebt.** Nach Situation getrennte Sprüche
  (`comeback`, `leicht`, …) bleiben erhalten, auch wenn das Textfeld geleert wird — die
  Oberfläche schreibt nur unter `alle`. Ebenso bleiben `records.quelle` und
  `records.weitere` unangetastet.
- **Ein Datum allein ist keine Bestleistung.** Ohne Gewicht fällt der Eintrag weg, sonst
  stünde ein Jahrestag im Kalender, zu dem es nichts zu sagen gibt. Umgekehrt geht ein
  Gewicht ohne Datum durch — es zählt dann bei den Bestwerten, nur ohne Jahrestag.
- **Leere Felder räumen auf** statt leere Hüllen stehen zu lassen: kein Grund heißt kein
  `ziele`-Block, keine Rekorde heißt kein `records.programm`.
- **Zwei Dateien, beide vorher frisch gelesen** — `config.json` und `stimme.json`.
  `stimme.json` wird nur angefasst, wenn sich dort auch wirklich etwas ändert.

### Testabdeckung
Von 696 auf **745**. `persoenlich.test.js` prüft vor allem die Fälle, in denen etwas
verloren gehen könnte: handgepflegte Situationszeilen, `quelle` und `weitere` neben den
ersetzten Rekorden, halbe Daten, unsinnige Gewichte.

---

## 2026-09-01.77

Der erste Schritt weg von „das ist die App ihres Autors" hin zu „das kann jemand anderes auch
benutzen". Die höchste Hürde war nicht das Training, sondern eine JSON-Datei.

### Behoben
- **Drei Abstürze bei unvollständiger `config.json`.** Fehlte `week`, fehlte `week.slots`
  oder stand ein Radslot ohne `rides`-Array da, starb der komplette Startbildschirm — ohne
  Meldung, ohne Hinweis, was fehlt. Wer die Datei von Hand schrieb, lief mit hoher
  Wahrscheinlichkeit hinein. Jetzt bleibt die Wochenübersicht in diesen Fällen leer und
  alles andere läuft weiter.

### Neu
- **Geführte Ersteinrichtung.** Findet die App kein Programm im Repo, kommt kein Fehler
  mehr, sondern ein Bildschirm: Stangengewicht, die fünf Übungen mit Startgewicht,
  Krafttage, optional Radtage. Daraus schreibt sie eine gültige `config.json`. Ein neues
  Repo braucht damit **keine einzige Datei von Hand**.
- „Überall mit der leeren Stange anfangen" als ein Klick — die ehrlichste Antwort auf
  „welches Startgewicht?", wenn man es nicht weiß.
- Ein Tag kann nicht Kraft- und Radtag zugleich sein; das Umschalten räumt den anderen
  automatisch ab.
- Wochentagskürzel sind jetzt übersetzt — vorher stand auch im englischen Modus
  „MO DI MI DO FR SA SO", auf dem Startbildschirm wie im Einrichten.

### Bewusst so
- **Die Aufteilung bleibt fest.** A/B, 5×5, Deadlift 1×5 — das ist das Programm, keine
  Einstellung. Wer daran dreht, hat am Ende eine beliebige Gym-App.
- **Vor dem Schreiben wird frisch nachgesehen.** Liegt inzwischen doch eine `config.json`
  da, wird sie nicht überschrieben.
- `rides` wird nur angelegt, wenn es auch Radtage gibt — ein leeres Array war genau die
  Falle, die den Startbildschirm sterben ließ.

### Testabdeckung
Von 644 auf **696**. `einrichten.test.js` prüft neben der Baulogik vor allem das, worauf es
ankommt: dass jede erzeugte Konfiguration ohne Nacharbeit durch `initialState`,
`planWeek` und `planWorkout` geht — für nur Kraft, Kraft und Rad, einen einzigen Tag und
alle sieben. Dazu die drei Absturzfälle in `program.test.js`.

---

## 2026-09-01.76

### Neu
- **Ein Fork merkt jetzt, dass es etwas Neues gibt.** Wer die App selbst betreibt, hat das
  Repo geforkt — und ein Fork bleibt stehen, wo er abgezweigt ist, ohne dass es jemandem
  auffällt. Die App vergleicht ihre Version beim Start mit der des Originals und sagt
  einmalig Bescheid; unter *Backstage → App* steht dann, welche Version oben liegt und
  welche hier läuft, samt Weg zum Aktualisieren (**Sync fork → Update branch**).
- Beide READMEs bekommen einen Schritt „Updates holen", auch für den Fall eigener
  Code-Änderungen über `upstream`-Remote.

### Bewusst so
- **Nur ein Hinweis, keine Selbstaktualisierung.** Ein Fork, der sich selbst überschreibt,
  wäre eine Fernsteuerung fremder Repos.
- **Höchstens einmal je neuer Version.** Ein Hinweis bei jedem Start wird nach dem dritten
  Mal weggeklickt statt gelesen.
- **Auf der Seite des Originals wird gar nicht erst gefragt** — dort ist man selbst die
  Quelle. Ebenso wenig beim lokalen Entwickeln.
- Versionen werden in Datum und laufende Nummer zerlegt verglichen. Als Zeichenkette wäre
  `.100` kleiner als `.75`, und genau dann fände ein Fork sein Update nicht.

---

## 2026-09-01.75

Ergebnis eines Sicherheits- und Datenschutz-Durchgangs.

### Behoben — Sicherheit
- **Fremdtext wurde ungeprüft ins DOM geschrieben (schwerwiegend).** Aktivitätsnamen aus
  intervals.icu setzt nicht der Nutzer, sondern Strava, Zwift oder eine Gruppenfahrt. Ein
  Name mit HTML darin führte Code aus — nachgestellt und reproduziert: drei Ausführungen
  auf Start- und Tour-Ansicht. Aus diesem Kontext sind GitHub-Token und intervals.icu-Key
  im `localStorage` lesbar, das Risiko war also der vollständige Verlust beider Zugänge.
  Sämtlicher Fremdtext wird jetzt maskiert (`js/sicher.js`): intervals.icu-Daten,
  Fehlermeldungen der GitHub-API, Namen und Freitexte aus `config.json`, `stimme.json`,
  `bibliothek.json` und den Log-Dateien.
- **Strikte Content-Security-Policy** als zweite Verteidigungslinie. `script-src 'self'`
  macht eingeschleuste `onerror`-Handler wirkungslos, `connect-src` begrenzt ausgehende
  Verbindungen auf GitHub und intervals.icu. Dafür ist das Inline-Skript nach `js/boot.js`
  gewandert — die Seite kommt damit ohne `unsafe-inline` aus.
- **Selbst eingetragene Videolinks** werden auf `http`/`https` begrenzt. Ein Link der Form
  `javascript:…` hätte sonst beim Antippen Code ausgeführt.
- **`tools/shot.html` läuft nur noch lokal.** Die Datei liegt im öffentlichen App-Repo und
  wird von GitHub Pages mit ausgeliefert — sie ruft aber `localStorage.clear()` auf. Wer
  sie versehentlich auf der eigenen Installation öffnete, verlor Token, Key und vor allem
  die Warteschlange mit noch nicht übertragenen Einheiten.
- Der YouTube-Link schickt keinen Referrer mehr — er verriet die Adresse der eigenen
  Installation und damit den GitHub-Nutzernamen.

### Neu — Datenschutz
- **Warnung, wenn das Datenrepo öffentlich steht.** Die App fragt die Sichtbarkeit beim
  Start ab und sagt es deutlich an. Vorher wäre das nie aufgefallen: ein öffentliches Repo
  funktioniert genauso gut wie ein privates, nur liest es die ganze Welt mit.
- README beider Sprachen bekommen einen Abschnitt, der belegbar aufführt, was wohin geht.

### Testabdeckung
Von 500 auf **617 Tests**. Vier neue Dateien für Bereiche, die vorher gar nicht oder nur
indirekt abgedeckt waren:
- `sicher.test.js` — Maskierung und Adressprüfung, inklusive des konkreten Angriffsstrings.
- `store.test.js` — die Speicherschicht hatte bisher **keine** Testdatei. Jetzt: Repo-Ziel
  samt Rückfallwerten, Token, Offline-Puffer und Lesecache, jeweils auch mit kaputten
  Daten.
- `grundlagen.test.js` — `isoWeek`, `mondayOf`, `ymd`, `isSuccess`, `fmtWeight`,
  `planWorkout`. Datumsrechnung inklusive der Stellen, an denen sie üblicherweise bricht:
  Sonntag, Jahreswechsel, Schalttag.
- `icu-queue.test.js` — die Warteschlange nach intervals.icu, besonders der Fall, dass eine
  Übertragung scheitert und die andere klappt.

---

## 2026-09-01.74

### Neu
- **Orte und Geräte.** Unter *Tour → Backstage → Orte und Geräte* legst du Gyms an —
  Homegym, Box, Studio — und hakst ab, was dort steht. Im Jam wählst du oben aus, wo du
  gerade bist; gewürfelt wird nur aus dem, was dieser Ort hergibt. Damit ist ein Jam
  daheim kein Glücksspiel mehr, bei dem Rudergerät und Langhantel auftauchen.
- Jede der 31 Jam-Bewegungen nennt jetzt ihre nötige Ausstattung. Reine
  Körpergewichtsübungen gehen überall.
- „Vorschläge übernehmen" legt die drei üblichen Orte grob ausgestattet an, als
  Startpunkt zum Anpassen.

### Bewusst so
- **Voreinstellung ist alles an.** Wer nichts einrichtet, bekommt exakt das Verhalten
  von vorher. Die Einschränkung ist eine Entscheidung, die man trifft, keine, in die
  man hineinstolpert.
- **Die Orte liegen im Repo, die aktuelle Wahl im Browser.** Wo du trainierst, gilt auf
  jedem Gerät; *wo du gerade stehst*, ist Sache des Geräts, das mitgeht.
- Bleiben an einem Ort weniger als zwei Bewegungen übrig, würfelt der Jam trotzdem aus
  allem — und sagt in der Ansicht, dass er das tut. Ein leerer Bildschirm wäre die
  schlechtere Antwort.

---

## 2026-09-01.73

### Neu
- **Sprachumschalter** unter *Tour → Backstage → Sprache*: Deutsch und Englisch.
  Betrifft die Oberfläche — Beschriftungen, Knöpfe, Meldungen, Hinweise. Die
  Trainingsinhalte (Ansage, Übungserklärungen, Cues, Jam-Bewegungen, Rad-Begründungen)
  bleiben vorerst deutsch: das ist Fachtext, der inhaltlich übersetzt gehört und nicht
  Wort für Wort.
- **Englische README** (`README.en.md`), beidseitig mit der deutschen verlinkt.
- **Dieser Changelog.**
- `js/i18n.js` als neue Textschicht mit 18 eigenen Tests — darunter ein Abgleich, dass
  beide Sprachen dieselben Schlüssel *und* dieselben Platzhalter haben. Ein vertipptes
  `{kg}` fiele sonst erst im Studio auf.

### Geändert
- `aria-label` der Icon-Knöpfe werden mitübersetzt statt fest deutsch zu bleiben.
- Zahlformate folgen der gewählten Sprache (`1.234` gegen `1,234`).

---

## 2026-09-01.72

### Behoben
- Die Token-Anleitung ließ offen, ob die Einstellungen im Repo oder im eigenen Konto
  liegen. Setup-Screen und README verweisen jetzt ausdrücklich auf *Profilbild →
  Settings* und grenzen das von den Repo-Settings ab. (Rückmeldung des ersten
  Selbsteinrichters.)

---

## 2026-08-31.71

### Neu
- **Repo-Ziel im Setup-Screen einstellbar.** GitHub-Nutzername und Name des Datenrepos
  werden in der App eingetragen statt in `js/store.js` einkompiliert — eine eigene
  Instanz braucht damit keinen Code-Editor mehr. Bestehende Installationen laufen über
  einen Rückfallwert unverändert weiter.
- **Anleitung zum Selbst-Einrichten** in der README, mit geprüftem Minimalbeispiel für
  `config.json`.

### Geändert
- **Körpergewicht von der Startseite in die Tour** verschoben. Es steht jetzt bei
  Fitness und Ermüdung statt auf dem Bildschirm, den man anderen zeigt.

---

## 2026-08-31.70

### Neu
- **Erholung aus HRV und Schlaf**, gelesen aus intervals.icu (meist über HealthFit aus
  Apple Health). Die HRV wird nur relativ zur eigenen Basis der letzten Tage bewertet,
  nie absolut — absolute Schwellen sagen zwischen zwei Menschen nichts.
- Fällt die Erholung ab, **sagt die App TECHNIK an** und überstimmt damit Trainingsplan
  und offene Fehlversuche. Beides sieht etwas, das reine Trainingslast nicht erfasst.

---

## 2026-08-30

### Neu
- **Bibliothek**: alle Übungen an einem Ort — Grundlifts, Technik, Mobility, Finisher
  und Jam-Bewegungen, durchsuchbar und nach Kategorie filterbar. Eigene Notizen und
  Videolinks landen in `bibliothek.json` und wachsen mit.
- **Frage nach dem Gefühl** auf dem Geschafft-Screen (Leicht / Normal / Hart / Extrem)
  und **Ansage gegen Gefühl** in der Tour. Damit wird die Vorhersage überprüfbar statt
  bloß behauptet.
- **Mobility** als eigener Block und eigener Knopf, einmal pro Kalenderwoche fällig —
  bei der ersten Einheit, egal ob Kraft oder Jam.
- **Ton** bei Pausenende und Einheitsabschluss, zusätzlich zur Vibration.
- Zwölf neue Jam-Bewegungen (Kettlebell, Kurzhantel, Toes-to-Bar, Air Squats, HSPU,
  Devil's Press …) und fünf neue Mobility-Dränge.
- Soundcheck-Zeilen sind abhakbar.

### Behoben
- **Pausentimer lief nach dem letzten Satz weiter.** Nach dem letzten Satz der Einheit
  gibt es nichts mehr, wofür man pausieren würde.
- **Doppelte Einträge in intervals.icu.** Die Apple Watch erkennt Krafttraining oft
  selbst über die Herzfrequenz und reicht es verzögert über Strava nach. Der eigene
  Push wartet deshalb bis zum nächsten App-Start, statt dem zuvorzukommen.
- **Echter Zufallsfehler bei kurzen Listen.** Der rohe Hashwert modulo Listenlänge ist
  bei fünf Einträgen nicht zufällig, weil 31 ≡ 1 (mod 5) — dieselbe Auswahl kam
  systematisch zu oft. Jetzt läuft der Wert erst durch eine Durchmischung.
- Zweiter Squat-Fehler ergänzt (abhebende Fersen), nach Abgleich mit der Fachliteratur.

---

## 2026-08-28

### Neu
- **Aus lifty wird Setlist.** Neuer Name, neues Gesicht: die App sieht aus wie eine
  Backline, die Woche ist eine Setlist.
- **Die Tour** wird zur Übersicht: Trainingskalender über 26 Wochen, gestapelte
  Wochenlast aus Kraft und Rad, Wochenvolumen, Fitness gegen Ermüdung, Gewichtskurve.
- **Sektion „Zum Angeben"** — bewegtes Gewicht in Marshall-Halfstacks, Wiederholungen
  seit dem ersten Log, Lieblingstag, längste Serie.
- **Zwei Spalten** ab 900 px, für den Mac.
- **Eigene Stimme**: Zeilen aus `stimme.json` werden mit 52 mitgelieferten gemischt
  statt sie zu ersetzen. Dazu Meilensteine aus den alten Bestleistungen.
- **Minierfolge** stehen nach jeder Einheit ganz oben — erst der Erfolg, dann der
  Bericht.
- **Log-Typ `anpassung`** für von Hand gesetzte Arbeitsgewichte. `state.json` bleibt
  damit durchgängig abgeleitet und wird nie direkt gepflegt.
- Erklärtexte für alle Jam-Übungen.

### Behoben
- Bestwerte-Karten sprengten auf dem Handy das Layout — die Zeilen brechen jetzt um.
- „vor 1 Tagen" bei der letzten Fahrt.
- Regelmäßigkeits-Quote zählt ab dem ersten aktiven Tag statt gegen ein halbes Jahr,
  in dem man noch gar nicht angefangen hatte.
- Münzwurf und Zeilenauswahl zogen aus denselben Bits und waren dadurch gekoppelt.
- Grammatik in den erzeugten Sätzen: falsche Artikel, doppeltes „Geschafft",
  „Woche(n)".
- Übungsnamen durchgängig englisch, auch in der Prosa.
