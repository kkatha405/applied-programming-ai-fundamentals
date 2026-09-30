# momentum

Chrome-Erweiterung, die den neuen Tab ersetzt.

## Features

1. **Naturbilder** – wechseln automatisch alle 30 Sekunden (oder per Klick auf „Bild wechseln“)
2. **Spotify** – steuert die Spotify-App auf dem Computer: Playlist auswählen, Play/Pause, vor/zurück, Lautstärke
3. **Timer** – 15 min, 30 min, 1 Std oder eine beliebige Zeit, mit Start, Pause und Zurücksetzen
4. **To-do-Liste** – am rechten Rand, jede Aufgabe mit eigener Deadline-Zeile (Datum und Uhrzeit)
5. **Tagesplan** – Aufgaben direkt in eine Stunde schreiben oder über das „+“ eine vorhandene einplanen, tageweise blättern
6. **Notizen** – Gedanken schnell ablegen (Enter speichert)

Dazu eine Uhr mit Begrüßung und Datum. Aufgaben, Tagesplan und Notizen werden automatisch im Browser gespeichert.

## Installation

1. In Chrome `chrome://extensions` öffnen
2. Oben rechts den **Entwicklermodus** einschalten
3. **Entpackte Erweiterung laden** klicken und diesen Ordner auswählen
4. Einen neuen Tab öffnen

Nach Änderungen am Code: auf `chrome://extensions` bei der Erweiterung auf das Neu-laden-Symbol klicken.

## Spotify einrichten (einmalig)

Voraussetzung: ein **Spotify-Premium-Konto**. Spotify verlangt das für eigene Apps und für die Steuerung der Wiedergabe.

1. Neuen Tab öffnen und im Spotify-Feld unten links auf die angezeigte **Redirect-URI** klicken (wird kopiert)
2. <https://developer.spotify.com/dashboard> öffnen, anmelden und **Create app** wählen
3. Name und Beschreibung frei wählen, die kopierte Redirect-URI einfügen, bei den APIs **Web API** ankreuzen und speichern
4. Die **Client ID** der App kopieren und im neuen Tab eintragen
5. **Mit Spotify verbinden** klicken und den Zugriff erlauben

Die Spotify-App auf dem Computer muss geöffnet sein, damit sie gesteuert werden kann.

Die Redirect-URI hängt vom Speicherort des Ordners ab. Wird der Ordner verschoben, muss die neue URI im Spotify-Dashboard nachgetragen werden.

## Anpassen

- Bilder und Wechselintervall: `IMAGES` und `IMAGE_INTERVAL_SECONDS` in `script.js`
- Spotify-Anbindung: `spotify.js`
- To-do-Liste, Tagesplan (Stunden über `CALENDAR_START_HOUR` / `CALENDAR_END_HOUR`) und Notizen: `planner.js`
