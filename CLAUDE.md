# Hinweise für Claude

## Versionsnummern und Releases

- Jede Änderung an `custom_components/` bekommt eine neue Versionsnummer `x.y.z`: Fehlerbehebung → z, neue Funktion → y, große Umstellung → x.
- Die Nummer steht an diesen Stellen und muss überall gleich sein:
  - `custom_components/warmwasser/manifest.json` („version“)
  - `custom_components/warmwasser/const.py` (`VERSION`)
  - `custom_components/warmwasser/frontend/warmwasser-fortschritt.js` (`VERSION`)
  - `custom_components/warmwasser/frontend/warmwasser-karte.js` (`VERSION`)
- Nach dem Push auf `main` legt die Action „Release“ (`.github/workflows/release.yml`) Tag und GitHub-Release mit dieser Nummer an (ohne „v“, z. B. `1.4.0`). Die Commit-Texte seit dem letzten Release werden zu den Release-Notes, die Home Assistant im Update-Dialog zeigt – deshalb als Betreff „x.y.z: Was ist neu“ und darunter kurz auf Deutsch, was sich ändert.
- Ohne neue Nummer gibt es kein Release, und der Marketplace in Home Assistant bietet kein Update an; die Action schlägt dann fehl. Tags und Releases nicht von Hand anlegen oder verschieben.
- In Home Assistant installieren: warten, bis GitHub das Release in der Liste zeigt (`gh api repos/bryce2071/peBs-warmwasser-infokarte/releases --jq '.[0].tag_name'` ergibt `x.y.z`; das dauert manchmal einige Minuten, vorher sieht es der Marketplace nicht), dann im Marketplace `update_information` und `download` für dieses Repo, danach Home Assistant neu starten.

## Funktionen und Aufbau (Thema → Datei)

| Thema | Datei |
| --- | --- |
| Feste Werte, einstellbare Zahlen, Liste der Szenarien (`SZENARIEN`) | `custom_components/warmwasser/const.py` |
| Rechenregeln: Status, Prognose, nötige Temperatur je Szenario | `custom_components/warmwasser/logik.py` |
| Ablauf, Nachheizen, Bescheid geben, Speichern | `custom_components/warmwasser/kern.py` |
| Karte mit Editor, Szenarien, Annahmen, Hilfe „Wichtig zu wissen“ | `custom_components/warmwasser/frontend/warmwasser-karte.js` |
| Fortschrittszeile beim Nachheizen | `custom_components/warmwasser/frontend/warmwasser-fortschritt.js` |

- Szenarien: 3 Duschen, 4 Duschen, 2 Duschen + 1 Bad, 3 Duschen + 1 Bad. Seit 1.10.0 (27.12.2026) stehen
  „2 Duschen + 1 Bad“ und die Liter fürs Bad jeden Tag in der Karte; „3 Duschen + 1 Bad“ zeigt sie je nach
  `bad_szenario` (Standard: nur Samstag/Sonntag, Feiertage zählen nicht). `nie` blendet alles mit Bad aus.
- Nötige Temperatur = 10 °C + (Duschen × Liter × 28 K + Bäder × Liter × 30 K) / (80 % × Speicherliter), mindestens die
  Schwelle „Duschen ab“ bzw. „Baden ab“.
- Jede gezeigte Zeile zählt auch für den Knopf „Jetzt nachheizen“ (er erscheint, wenn eine davon wartet).
- Neue Funktionen immer in der eingeklappten Hilfe der Karte (`_hilfeAllgemein`), in der README und hier festhalten.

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
  Hilfe. Beschrieben ist der Winter-Modus in der README und hier.

## Position halten (gemeinsamer Baustein)

- `PebsPosition` steht vor den übrigen gemeinsamen Bausteinen und ist in allen peBs-Karten gleich (zuletzt aus peBs
  Kostenaufstellung 1.6.0) – Änderungen in allen Karten mitziehen. Eingebunden mit `PebsPosition.anbinden(this.shadowRoot)`
  direkt nach `attachShadow`: Was angetippt wurde, bleibt beim Neuzeichnen an seiner Stelle (verschwindet es, rückt das
  Nächste nach); ohne Tippen bleibt stehen, was oben im Bild ist. Eigenes Rollen, Mausrad, Tasten und eine Größenänderung
  des Bildes (Handy-Tastatur) beenden den Halt.
- Von selbst rollt die Karte nur über `PebsPosition.zeigen(el)`: nur so weit, dass der Anfang zu sehen ist
  (`{ ganz: true }`: das ganze Element, wenn es passt) – kein `scrollIntoView` mit `block: "start"`/`"center"`, nie von
  selbst ganz nach oben. `{ oben: true }` nur für Sprünge aus einer anderen Karte (Link mit Parameter).
- `PebsPosition` ab 1.9.1: fängt `wurzel.innerHTML = …` ab und hält die Höhe der Karte, bis die neue `ha-card` ihren
  Inhalt zeigt (Lit zeichnet erst im nächsten Microtask – vorher rollte die Seite beim Tippen ganz nach oben); beim
  Tippen gelten zuerst Elemente mit `data-…`/`id`, dann erst Klassen. Gleich in allen peBs-Karten (seit 24.12.2026).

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

## Veröffentlichung: Lizenz, Haftungsausschluss, keine echten Daten

Das Repo ist öffentlich. Seit 6.12.2026 gilt (so für alle peBs-Repos festgelegt):

- Lizenz MIT (Datei `LICENSE`). Die README endet mit dem Abschnitt „Haftungsausschluss“ (privates Hobbyprojekt,
  kostenlos und ohne Gewähr, Nutzung auf eigene Gefahr, darunter eine englische Zeile) – beim Überarbeiten der
  README stehen lassen.
- Tests, Beispiele und Kommentare nur mit erfundenen Namen und Orten (z. B. „Musterstadt“): keine echten Namen,
  Adressen, Koordinaten, Kennzeichen, Vertrags- oder Versichertennummern, Zugangsdaten oder Messwerte.
