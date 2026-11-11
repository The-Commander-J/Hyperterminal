# Hyperterminal UI – Projektübersicht

Starfield-Overlay (HTML/CSS/JS, kein Build-Werkzeug), geladen von OSF UI (SFSE-Plugin, WebView2) als Legacy-View `hyperterminal/panel`. Dazu ein eigenes SFSE-Plugin "Hyperterminal Companion" (C++).

## Dateien (Web, `Data/SFSE/Plugins/OSFUI/views/hyperterminal/panel/`)
index.html, style.css, tracks.js (optional), img/, audio/ (UI-Sounds), js/ (Reihenfolge = Ladereihenfolge in index.html; klassische Skripte mit gemeinsamen Globals, KEINE Module):

| Datei | Inhalt |
|---|---|
| js/data.js | SITES (NET), APPS, EXTERNAL_APPS (Starcade) |
| js/core.js | `$`/`pad`, Pop-up-Dialoge (showNotify/Prompt/Confirm), Kachel-Tabellen, Zustand (hist, pos, tab, pinned) |
| js/player-core.js | STATIONS, Radio-/Local-Zustand, Audio-Elemente |
| js/player-fx.js | Lautsprecher-Effekt (EQ-Bänder, Rauschen, 1 s Überblendung, FX_FADE) |
| js/volume.js | Lautstärke (gespeichert), Fortschrittsbalken |
| js/player-ui.js | Player-Markup, Radio-Steuerung, Leiste |
| js/player-local.js | lokale Dateien: laden, Alben, Speichern (localStorage), Tags, localAddTrack |
| js/bridge.js | Brücke zum Plugin: nativeMusicList (Request/Reply), ensureBridgeHook (Ereignisse shown/hidden) |
| js/sfx.js | UI-Sounds (audio/*.wav/mp3/ogg), sfx/sfxX |
| js/ui-effects.js | Glitch beim Öffnen/Schließen, uiClose |
| js/player-local-ui.js | nativePoll, Scan, Ordner öffnen (Upload-Button), Rescan, Auswahlmodus |
| js/view.js | Kacheln, render() |
| js/navigation.js | uiMorph + launchExternal (Übergang zu Starcade), go(), setTab |
| js/transitions.js | Glitch-Retune, Scan-Wipe, Swipe NET↔APPS, Crossfade |
| js/events.js | Klick-/Tastenereignisse |
| js/boot.js | Uhr, fit(), F6/Esc, Auto-Rescan, Start |

Kachelbilder: `img/tile_<prefix>_<name>.png` (APPS-Prefix `app`, z. B. tile_app_misc_starcade.png).
UI-Sounds in `audio/`: terminal_open, terminal_close, click, page_open, app_open, tab_switch, remove, fx_on, fx_off.

## Plugin (examples/HyperterminalCompanion im osf-ui-Repo)
Dateien: xmake.lua, src/main.cpp, src/HotkeyConsumer.h/.cpp, data/SFSE/Plugins/OSF/Settings/schemas/hyperterminal.json.
- Hotkey "openTerminal" (F6) → RequestMenu("hyperterminal/panel") mit Retry nach 400 ms.
- Endpunkte: `hyperterminal.music.list` (Scan echter Ordner + VFS, kopiert Dateien in den OSF-UI-Cache), `hyperterminal.music.open` (Explorer), `hyperterminal.starcade.open` (RequestMenu auf Starcade-View, View-ID `starcade.arcade/launcher`, im Log bestätigt).
- Ereignisse an die Seite: `hyperterminal.shown` / `hyperterminal.hidden`.
- Build: `xmake f -P examples/HyperterminalCompanion -y -m releasedbg`, `xmake build -P examples/HyperterminalCompanion -y`, `xmake install -P examples/HyperterminalCompanion -o out/HyperterminalCompanion -y "Hyperterminal Companion"` (DLL: HyperterminalCompanion.dll).

## Wichtige Entscheidungen / Fallstricke
- MO2/USVFS: Dateiänderungen im Mod-Ordner während des Spiels sind unzuverlässig → echter Musikordner `Documents\My Games\Starfield\Hyperterminal\music` (Unterordner = Alben).
- OSF UI liest nur aus einem Cache (`%LOCALAPPDATA%\OSFUI\legacy-views-cache\mods\hyperterminal\panel`); kopierte Dateien dürfen nicht schreibgeschützt sein (sonst "Access is denied", View öffnet nicht). Neue Dateien in audio/ oder img/ → Spielneustart.
- Effekt nur für lokale Dateien (Web Audio, Radio-Streams cross-origin nicht möglich).
- localStorage-Schlüssel: hyperterminal.local.v1 (Alben, Reihenfolge, hidden, auto), hyperterminal.volume.v1, hyperterminal.fx.v1.
- Entfernte Dateien kommen nur über "RESTORE REMOVED" zurück.
- Starcade OS (Nexus 17729): View-Ordner `starcade.arcade/launcher`, Hotkey F9, braucht x2357starcade.esm; View-ID bestätigt. Starcade-Oberfläche selbst blendet nicht ein (fremder Mod) – der Übergang kaschiert das Aufploppen mit einem Schluss-Blitz.

## Offen
- Starcade-Übergang: Schluss-Blitz + späterer Aufruf (CALL=0.8) im Spiel testen; Feinabstimmung über N, STEP, CALL in uiMorph (web/js/navigation.js).
- Große Musikbibliotheken: Kopieren nur bei Bedarf; Verknüpfungen/Junctions ungetestet.
- Ungetestet im Spiel: Esc-Schließen mit Glitch, Klick-Unterdrückung bei Apps, FX-Überblendung.
