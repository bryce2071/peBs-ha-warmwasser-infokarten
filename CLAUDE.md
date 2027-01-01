# Hinweise für Claude

## Versionsnummern und Releases

- Umbenannt am 28.12.2026: Das Repo hieß bis dahin `peBs-warmwasser-infokarte`. GitHub leitet alte Adressen weiter; der Marketplace
  behält in Home Assistant Ordner, Domain und Karten-Adresse unverändert – dort heißt also nichts neu.
- Jede Änderung an `custom_components/` bekommt eine neue Versionsnummer `x.y.z`: Fehlerbehebung → z, neue Funktion → y, große Umstellung → x.
- Die Nummer steht an diesen Stellen und muss überall gleich sein:
  - `custom_components/warmwasser/manifest.json` („version“)
  - `custom_components/warmwasser/const.py` (`VERSION`)
  - `custom_components/warmwasser/frontend/warmwasser-fortschritt.js` (`VERSION`)
  - `custom_components/warmwasser/frontend/warmwasser-karte.js` (`VERSION`)
  - `custom_components/warmwasser/frontend/wp-temperaturlog.js` (`VERSION`)
- Nach dem Push auf `main` legt die Action „Release“ (`.github/workflows/release.yml`) Tag und GitHub-Release mit dieser Nummer an (ohne „v“, z. B. `1.4.0`). Die Commit-Texte seit dem letzten Release werden zu den Release-Notes, die Home Assistant im Update-Dialog zeigt – deshalb als Betreff „x.y.z: Was ist neu“ und darunter kurz auf Deutsch, was sich ändert.
- Ohne neue Nummer gibt es kein Release, und der Marketplace in Home Assistant bietet kein Update an; die Action schlägt dann fehl. Tags und Releases nicht von Hand anlegen oder verschieben.
- In Home Assistant installieren: warten, bis GitHub das Release in der Liste zeigt (`gh api repos/bryce2071/peBs-ha-warmwasser-infokarten/releases --jq '.[0].tag_name'` ergibt `x.y.z`; das dauert manchmal einige Minuten, vorher sieht es der Marketplace nicht), dann im Marketplace `update_information` und `download` für dieses Repo, danach Home Assistant neu starten.

## Funktionen und Aufbau (Thema → Datei)

| Thema | Datei |
| --- | --- |
| Feste Werte, einstellbare Zahlen, Liste der Szenarien (`SZENARIEN`) | `custom_components/warmwasser/const.py` |
| Rechenregeln: Status, Prognose, nötige Temperatur je Szenario | `custom_components/warmwasser/logik.py` |
| Ablauf, Nachheizen, Bescheid geben, Speichern | `custom_components/warmwasser/kern.py` |
| Karte mit Editor, Szenarien, Annahmen, Hilfe „Wichtig zu wissen“ | `custom_components/warmwasser/frontend/warmwasser-karte.js` |
| Fortschrittszeile beim Nachheizen | `custom_components/warmwasser/frontend/warmwasser-fortschritt.js` |
| Log Vorlauf/Rücklauf der Wärmepumpe (`custom:pebs-wp-temperaturlog`) | `custom_components/warmwasser/frontend/wp-temperaturlog.js` |
| ✕ zum Leeren im Textfeld von „Claude fragen“ (gemeinsamer Baustein `PebsLeeren`) | `custom_components/warmwasser/frontend/warmwasser-karte.js` |

- Szenarien: 3 Duschen, 4 Duschen, 2 Duschen + 1 Bad, 3 Duschen + 1 Bad. Seit 1.10.0 (27.12.2026) stehen
  „2 Duschen + 1 Bad“ und die Liter fürs Bad jeden Tag in der Karte; „3 Duschen + 1 Bad“ zeigt sie je nach
  `bad_szenario` (Standard: nur Samstag/Sonntag, Feiertage zählen nicht). `nie` blendet alles mit Bad aus.
- Nötige Temperatur = 10 °C + (Duschen × Liter × 28 K + Bäder × Liter × 30 K) / (80 % × Speicherliter), mindestens die
  Schwelle „Duschen ab“ bzw. „Baden ab“.
- Jede gezeigte Zeile zählt auch für den Knopf „Jetzt nachheizen“ (er erscheint, wenn eine davon wartet).
- Neue Funktionen immer in der Hilfe der Karte (`_hilfeAllgemein`, seit 1.14.0 hinter dem kleinen Fragezeichen am Kopf), in der README und hier festhalten.

## Fortschrittszeile: eigene Skripte und Winter-Modus (ab 1.4.0, 05.12.2026)

- `custom:warmwasser-fortschritt` ist eine Zeile für eine Entities-Karte. Sie folgt dem Nachheizen der Karte oder einem
  eigenen Skript (`skript`), z. B. der Legionellen-Aufheizung des Nutzers (`script.warmwasser_legionellen`, ruft
  `warmwasser.nachheizen` mit `ziel: 60` auf). Weitere Optionen: `ziel`, `abbruch_stunden`, `auto_abbruch`, `abbrechen`,
  `aussen`, `titel` – alle im Kopfkommentar der Datei und in der README.
- Winter-Modus: `winter` (Entität, an = Winter-Modus, oder `true`) und `winter_titel` (Standard „Winter-Aufheizung“).
  Für Läufe, die bei Kälte nur so weit heizen, wie die Wärmepumpe schafft. Dann zeigt die Zeile:
  - eine blaue Schneeflocke (`--info-color`) statt der orangen Flamme,
  - rechts im Kopf den Anstieg seit dem Start („+7,2 K“) statt Prozent bis zum Ziel,
  - „so weit die WP schafft“ und „zuletzt +1,8 K/h“ statt Restzeit und Uhrzeit,
  - bei `auto_abbruch` den Hinweis „Endet, sobald die WP nicht mehr vorankommt – spätestens um …“,
  - bei „kommt kaum voran“ den Titel „… – die WP ist am Limit“ und einen ruhigen Hinweis statt der orangen Warnung,
  - keinen Hinweis „Bis zum Abbruch reicht es so voraussichtlich nicht“.
  Ohne `winter` bleibt alles wie vorher.
- So nutzt der Nutzer das (Stand 05.12.2026, Automationen und Helfer liegen in Home Assistant, nicht in diesem Repo): Das
  Skript `script.warmwasser_legionellen` hat das Feld `winter`. Bei einer Winter-Aufheizung schaltet es
  `input_boolean.warmwasser_legionellen_winterlauf` an, solange sie läuft. Die Fortschrittszeilen auf dem Home-Tab
  (url_path `lovelace`) und bei den Legionellen-Karten (seit 20.12.2026 Dashboard „Haus“, Tab „Energie“) haben
  `winter: input_boolean.warmwasser_legionellen_winterlauf` und `winter_titel: Winter-Aufheizung`.
- In der eingeklappten Hilfe der großen Karte (`_hilfeAllgemein`) steht die Fortschrittszeile nicht – sie hat keine eigene
  Hilfe. Beschrieben ist der Winter-Modus in der README und hier, für den Nutzer seit 28.12.2026 außerdem zugeklappt in
  Home Assistant: Markdown-Karte „Legionellen – Versuche“ (Dashboard „Haus“, Tab „Energie“, Handy- und Desktop-Fassung),
  Abschnitt „❄️ Winter-Aufheizung – wann sie läuft und was der Balken zeigt“ unter „ℹ️ So funktioniert das Protokoll“.
  Ändert sich, was die Zeile im Winter-Modus zeigt, den Abschnitt dort mitpflegen.

## Log Vorlauf & Rücklauf (`custom:pebs-wp-temperaturlog`, ab 1.13.0, 28.12.2026)

- Wunsch des Nutzers: ein kleines Log als Liste, tage- bzw. stundenweise unterteilt – „Wasser ging mit der Temperatur
  raus, kam mit der Temperatur zurück“, für Warmwasser und vor allem Heizung; Abstand der Zeilen durfte Claude vorschlagen
  (gewählt: 10 Minuten, in der Karte 5/10/30/60).
- Eigene Datei ohne Python-Teil: Die Karte liest den Recorder (`history/history_during_period`, je Tag erst beim
  Aufklappen) und speichert nichts. Reichweite = `purge_keep_days` (beim Nutzer 10 Tage). Für länger müsste die
  Integration selbst mitschreiben; die Langzeitstatistik kennt zwar die Temperaturen, aber nicht die Pumpen.
- Lauf = Zeit, in der die Ladepumpe von Puffer (`heizung`) bzw. Speicher (`warmwasser`) an ist. Pausen bis 10 min
  (Neustart) teilen ihn nicht, Umschalten unter 2 min fällt weg, um Mitternacht wird geschnitten. Zeile =
  zeitgewichtetes Mittel des Abschnitts; Ø des Laufs ohne die ersten 5 min und ohne Abtauen. Pausen ohne Werte, weil die
  Fühler dann nur abkühlende Rohre messen.
- Beide Fühler sitzen an der Wärmepumpe: Für den Rücklauf aus den Heizkörpern (hinter dem Puffer) und den der
  Zirkulation gibt es keinen Fühler – so steht es auch zugeklappt unter „So funktioniert's“ (`_hilfe`).
- Beim Nutzer: Dashboard „Haus“ (`dashboard-hausanalyse`), Tab „Heizung“, unter „Wärmepumpe“; Entitäten in der Karte.
- `PebsPosition` und `PebsMarkieren` stehen auch in dieser Datei – bei Änderungen alle drei Kartendateien mitziehen.
- Test der Rechnung: `node tests/wp-temperaturlog.test.cjs`.

## Position halten (gemeinsamer Baustein)

- `PebsPosition` steht vor den übrigen gemeinsamen Bausteinen und ist in allen peBs-Karten gleich (zuletzt aus peBs
  Einkäufe, Stand 28.12.2026) – Änderungen in allen Karten mitziehen. Eingebunden mit `PebsPosition.anbinden(this.shadowRoot)`
  direkt nach `attachShadow`: Was angetippt wurde, bleibt beim Neuzeichnen an seiner Stelle (verschwindet es, rückt das
  Nächste nach); ohne Tippen bleibt stehen, was oben im Bild ist. Eigenes Rollen, Mausrad, Tasten und eine Größenänderung
  des Bildes (Handy-Tastatur) beenden den Halt.
- Von selbst rollt die Karte nur über `PebsPosition.zeigen(el)`: nur so weit, dass der Anfang zu sehen ist
  (`{ ganz: true }`: das ganze Element, wenn es passt) – kein `scrollIntoView` mit `block: "start"`/`"center"`, nie von
  selbst ganz nach oben. `{ oben: true }` nur für Sprünge aus einer anderen Karte (Link mit Parameter).
- `PebsPosition` ab 1.9.1: fängt `wurzel.innerHTML = …` ab und hält die Höhe der Karte, bis die neue `ha-card` ihren
  Inhalt zeigt (Lit zeichnet erst im nächsten Microtask – vorher rollte die Seite beim Tippen ganz nach oben); beim
  Tippen gelten zuerst Elemente mit `data-…`/`id`, dann erst Klassen. Gleich in allen peBs-Karten (seit 24.12.2026).
- `PebsPosition` ab 1.12.1 (28.12.2026) wieder gleich wie in allen peBs-Karten (aus peBs Einkäufe): kennt „Weitere zeigen“-Knöpfe: Mit dem Attribut `data-pebs-weiter` am Knopf (bei Umschaltern nur zugeklappt) hält er fest, was über dem Knopf steht, und neue Zeilen wachsen nach unten.

## ✕ zum Leeren (ab 1.12.0, gemeinsamer Baustein)

- Wunsch des Nutzers (8.12.2026): in jedem Eingabe- und Suchfeld ein ✕ zum Löschen des Eingetippten; hier
  nachgerüstet am 28.12.2026 (sein „Ja“ vom 27.12.2026) – einziges Eingabefeld der Karte ist das Textfeld von
  „Claude fragen“ bzw. „Antworten“ (Baustein „Weitergeben“). `PebsLeeren` in
  `custom_components/warmwasser/frontend/warmwasser-karte.js` steht vor „Markieren und kopieren“ und ist in allen peBs-Karten mit Eingabefeldern gleich (am
  8.12.2026 in 14 Repos eingebaut, am 28.12.2026 in Portainer-Updates, Warmwasser, Leasingrechner, Diabetes-Live
  und Diabetes-Auswertung) – Änderungen in allen Karten mitziehen; für neue Karten unverändert aus einer
  bestehenden nehmen.
  Eingebunden mit `PebsLeeren.anbinden(this.shadowRoot)` direkt nach `new PebsMarkieren(…)`. Neue Felder brauchen nichts: Der Baustein kennzeichnet sie selbst (MutationObserver, Attribut `data-pebs-x`).
- Verhalten: Steht etwas im Feld, zeigt es rechts ein ✕ – in Suchfeldern immer (`type="search"` oder „such“, „search“,
  „filter“ in Name, Klasse, Platzhalter bzw. `data-*` → `data-pebs-x="suche"`), in anderen Feldern nur mit Fokus, am
  Rechner auch beim Darüberfahren. Schmale Felder (unter 110 px, `data-pebs-x-eng`) bekommen ein kleineres ✕,
  mehrzeilige eins oben rechts (links vom Rollbalken). Tipp aufs ✕: Feld leer, `input` sofort, `change` beim Verlassen
  des Felds wie beim Tippen – oder sofort, wenn es nicht ausgewählt war; ein nicht ausgewähltes Suchfeld bekommt dabei
  keinen Fokus (am Handy geht keine Tastatur auf). Strg+Z gleich danach holt den Text zurück.
- Technik: Das ✕ ist ein Hintergrundbild im Feld (kein zusätzliches Element, das Layout bleibt); der Tipp in seinen
  Bereich wird in der Capture-Phase der Wurzel abgefangen (`pointerdown`, `mousedown`, `click`). Felder ohne Platzhalter
  bekommen `placeholder=" "`, damit `:placeholder-shown` „leer“ erkennt.
- Neu im Baustein (28.12.2026): Kommt kein `pointerdown` an, prüft `mousedown` den Tipp.
  Grund: Am Handy schluckt der Griff zum Vergrößern eines Textfelds (unten rechts, für Finger rund 30 px groß)
  die Berührung; bei niedrigen Textfeldern (etwa 2 Zeilen ohne `min-height`) liegt das ✕ darin, nur
  `mousedown` und `click` kommen an. Das Textfeld von „Claude fragen“ (`min-height:54px`) war nicht betroffen.
  Seit 28.12.2026 in allen peBs-Karten mit dem Baustein.
- Ohne ✕ bleiben Datum und Uhrzeit, Haken, Schieber und Dateiauswahl, schreibgeschützte Felder und Felder mit
  `data-pebs-x="aus"` – für Felder mit eigenem Knopf zum Leeren (hier keins).
- Erklärt zugeklappt unter „Wichtig zu wissen“ (Punkt „✕ zum Leeren“).

## Anlage des Nutzers (Stand 25.12.2026, von den Typenschildern)

- Warmwasserspeicher: Stiebel Eltron SBB 302 WP, **290 l**. Nur dieser Wert gehört in `number.warmwasser_speicher_liter`;
  dort am 25.12.2026 von 300 auf 290 gestellt (reine Einstellung in Home Assistant, keine Code-Änderung).
- Heizungs-Pufferspeicher: Stiebel Eltron SBP 400 E, 415 l – zählt für die Warmwasser-Berechnung nicht mit.
- Der Vorgabewert im Code (`const.py`, `logik.py`) bleibt 300 l und gilt nur für neue Einrichtungen; die Tests rechnen damit.
- Ein Heizstab ist eingebaut (wohl am Warmwasserspeicher), aber nicht eingesteckt – nicht mit ihm rechnen.

## „Antworten“ im Baustein „Weitergeben“ (gemeinsamer Baustein, ab 1.9.0)

- Wunsch des Nutzers (20.12.2026): direkt unter Claudes Antwort antworten können, ohne woandershin zu springen.
- Unter der letzten beantworteten Rückfrage aus „Claude fragen“ steht „Antworten“ – das Feld öffnet sich genau dort
  (`fragenFormular(karte, k, auf)`), gesendet über `pebs_assistent.frage` mit `antwort_auf`; Claude sieht dabei Frage
  und Antwort davor. Erklärung zugeklappt in der Hilfe („Claude antworten (neu in 1.9)“). Abhaken durch Claude
  (`erledigen` → `<domain>.eintrag_erledigt`, peBs Assistent ab 1.68.0) gibt diese Karte nicht mit – ohne ändert sich
  nichts. Den Baustein in allen peBs-Karten gleich halten (Vorlage: eine aktuelle Karte, z. B. peBs Kontoauszüge).

## Fragen an Claude als orange Zahl (ab 1.11.0, Regel für alle peBs-Karten mit „Claude fragen“)

- Wunsch des Nutzers (27.12.2026): Alles, was er in Home Assistant in ein Claude-Feld eingibt, bekommt eine orange Zahl
  und zählt in jedem Bereich mit, wo das geht – vom Absenden, bis die Antwort gesehen ist.
- Der Baustein „Weitergeben“ (gleich in allen peBs-Karten, Stand peBs Assistent 1.97.0) schickt beim Fragen den Reiter
  mit (`pebsReiter()` der Karte) und hat die Helfer `claudeAnzahl` (je Eintrag, Schlüssel wie bei
  `PebsWeitergeben.knoepfe`), `claudeJeReiter` (Fragen ohne oder mit unbekanntem Reiter zählen beim angegebenen Reiter,
  so ergeben die Reiter zusammen alle Fragen der Karte), `claudeZahl` (orange mit Sprechblase, `.pebs-claude-zahl`) und
  `claudeNeu` (in `set hass`: neu zeichnen, wenn sich die Zahlen ändern). Daten: `sensor.pebs_assistent_in_arbeit`,
  Attribute `claude_schluessel` und `claude_reiter`. peBs Menü-Zahlen färbt die Zahl grau, wenn „Fragen an Claude“ der
  Karte nicht mitzählt.
- Hier: nur ein Eintrag (Einschätzung, `warmwasser:<entity>`) und keine Reiter – die Zahl steht am Knopf „Claude fragen“ (peBs Menü-Zahlen); neben der Kartenüberschrift bewusst keine (Regel „Zahlen vom Menü bis zum Eintrag“). Mit 1.11.0 nur der neue Baustein und der Punkt in „Wichtig zu wissen“. Bekommt die Karte Reiter oder mehrere Einträge, `pebsReiter()`, `claudeJeReiter` und `claudeNeu` wie in den anderen Karten ergänzen.
- Neue Einträge mit „Claude fragen“ bekommen die Zahl ebenso, neue Bereiche die Summe ihrer Einträge.

## Kleines Fragezeichen am Kopf (ab 1.14.0)

- Regel des Nutzers für alle peBs-Karten (30./31.12.2026): Erklärungen nicht als Zeile in der Karte, sondern hinter einem
  Fragezeichen. Beide Karten stehen mit anderen Karten zusammen in einem Tab und haben keine eigenen Einstellungen – deshalb
  keine Zeile über der Karte (`PebsLeiste`), sondern je ein kleines grünes Fragezeichen rechts in der Kopfzeile (`.kopf`).
- `pebsHilfeK(karte, key, titel, html)` → `{ knopf, text }` (Modul-Funktion vor der Klasse, in `warmwasser-karte.js` und
  `wp-temperaturlog.js` gleich; Stil `.hk-knopf`, `.hk-text`, `.hk-zu`, wie `_hilfeK` in den anderen peBs-Karten): auf und zu
  ohne Neuzeichnen, offen bleibt über `karte._hkOffen`. Schlüssel `allgemein` (Warmwasser) und `log` (Vorlauf & Rücklauf).
- Die Zeilen „Wichtig zu wissen“ und „So funktioniert's“ unten in den Karten gibt es nicht mehr. „Werte“ in der
  Warmwasser-Karte bleibt (Daten, keine Erklärung). Die Fortschrittszeile hat weiter keine eigene Hilfe.
- Geprüft am 1.1.2027: `pytest`, `node tests/wp-temperaturlog.test.cjs`, Test-Browser (echtes Chrome, erfundene Werte,
  420 px): öffnen, bleibt nach dem Neuzeichnen offen, 40 px Tippfläche, kein Querrollen. Nicht geprüft: echtes Home Assistant.

## Veröffentlichung: Lizenz, Haftungsausschluss, keine echten Daten

Das Repo ist öffentlich. Seit 6.12.2026 gilt (so für alle peBs-Repos festgelegt):

- Lizenz MIT (Datei `LICENSE`). Die README endet mit dem Abschnitt „Haftungsausschluss“ (privates Hobbyprojekt,
  kostenlos und ohne Gewähr, Nutzung auf eigene Gefahr, darunter eine englische Zeile) – beim Überarbeiten der
  README stehen lassen.
- Tests, Beispiele und Kommentare nur mit erfundenen Namen und Orten (z. B. „Musterstadt“): keine echten Namen,
  Adressen, Koordinaten, Kennzeichen, Vertrags- oder Versichertennummern, Zugangsdaten oder Messwerte.

## Felder im Karten-Editor (ab 1.15.0)

- Wunsch des Nutzers (1.1.2027): alles im gewohnten Editor von Home Assistant in Feldern ändern, nie nur im Code.
- Gemeinsamer Baustein `PebsFelder` (gleich in allen peBs-Karten): Karten geben `PebsFelder.form([...])` in `getConfigForm()`
  zurück, Zeilen einer Entitäten-Karte `PebsFelder.element([...])` in `getConfigElement()`. Jede neue Einstellung dort eintragen.
- Regeln: lange Listen ans Ende, Überschriften nach oben; keine Listen in Listen (flache Felder nehmen und in `setConfig`
  umrechnen); Schalter nur so, dass „aus“ der Standard ist (`ohne_…`), weil ein fehlender Wert als „aus“ erscheint; Auswahlwerte
  als Text. `PebsFelder.sauber(config)` vor dem Mischen mit Standardwerten, geleerte Felder kommen als `undefined`.
