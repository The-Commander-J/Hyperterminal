# Hyperterminal

HyperTerminal-Overlay für Starfield (HTML/CSS/JS auf OSF UI) mit eigenem SFSE-Plugin "Hyperterminal Companion".

- `web/` – die Oberfläche (View `hyperterminal/panel`): index.html, style.css, js/, img/
- `plugin/` – SFSE-Plugin (C++, XMake). Wird im osf-ui-Repo unter `examples/HyperterminalCompanion` gebaut.
- `docs/OVERVIEW.md` – Architektur, Entscheidungen, Build-Schritte

Die Kachel- und UI-Grafiken liegen in `web/img/` (Namenskonvention siehe docs/OVERVIEW.md).
Soundeffekte liegen in `web/audio/`.
