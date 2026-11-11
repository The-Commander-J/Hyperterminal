# Hinweise für Claude

- Antworten auf Deutsch. Der Nutzer ist kein Programmierer; Schritte einfach und konkret erklären.
- Zuerst `docs/OVERVIEW.md` lesen (Architektur, Dateien, Fallstricke).
- Web-Teil (`web/`): reines HTML/CSS/JS, KEIN Build-Werkzeug, KEINE ES-Module. Skripte sind klassische Skripte mit gemeinsamen Globals; Reihenfolge in `web/index.html` ist wichtig.
- Bei Änderungen nur die betroffenen Dateien liefern (SendUserFile) und sagen, welche zu ersetzen sind.
- Vor dem Liefern: `node --check` auf geänderte JS-Dateien; Seite wenn möglich mit Playwright laden und auf Fehler prüfen.
- Plugin (`plugin/`): nicht im Sandkasten baubar (MSVC). Der Nutzer baut mit den Befehlen aus docs/OVERVIEW.md; Änderungen am Plugin klar kennzeichnen ("DLL neu bauen").
- Im Spiel getestet wird nur vom Nutzer; Ungetestetes ausdrücklich so benennen.
- docs/OVERVIEW.md bei Architekturänderungen aktuell halten.
