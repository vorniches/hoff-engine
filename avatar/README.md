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
