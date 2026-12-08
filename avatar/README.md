# CRT avatar

The channel's video avatar: a beige CRT monitor built from CSS 3D planes, running an animated Claude Code session, over a sunset city backdrop with floating sticker objects and occasional screen glitches.

Rebuilt from the single-file `cb_live_bg/index.html` bundle into a Vite + React package. Components:

| File | Content |
|---|---|
| `src/CRTMonitor.jsx` | The monitor body, bezel, vents and stand; `angle` and `palette` props. |
| `src/ClaudeTerminal.jsx` | The Claude Code session rendered on the screen. |
| `src/stickers.jsx` | Outlined sticker objects (floppy, VHS, coffee, terminal and more). |
| `src/backgrounds/` | Sunset backdrops. |
| `src/App.jsx` | Backdrop layout for 16:9 and 9:16, floating stickers, glitches, control bar. |

## Run

```sh
npm run avatar
```

URL options: `format=9x16`, `green=1` (green screen for keying), `angle=threequarter|front|low|high|mirror`, `ui=0` (start without the control bar). **H** toggles the control bar.

## Screensaver

```sh
npm run saver            # from the repository root; optional monitor size: npm run saver -- 0.05
```

Opens the screensaver in a Chrome kiosk window (full screen, no browser chrome): the live channel banner scene from the shorts player, filling the screen at any aspect ratio, with a small monitor bouncing like a DVD logo and turning in the picture plane. The whole screensaver lives on its own host, http://localhost:5183/ (`scripts/saver-server.js`, started when it is not running): no file watching and no hot reload, so edits elsewhere in the repository never reload it. New code arrives when that server is restarted. Click or F toggles full screen in a normal browser. Cmd+Q quits.
