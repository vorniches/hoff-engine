# Production pipeline: from recorded voice to a finished short

Status: implemented 2026-11-25; the full run with a real Boya recording is pending (see State). Written for an agent starting in a new session without the conversation behind it.

Parent: [Story mode](story-mode.md).

## State (2026-11-25)

| Step | State | Verified |
|---|---|---|
| 1. Video export | Done: `export.js`, player **Export**, `story.export()` | `moxie` at 30 fps: 1710 frames, H.264 High 1080×1920 yuv420p; AVFoundation decodes all 1710 frames; exported frames against `story.frame(t)`: 37–39 dB PSNR at the same frame, 21 dB two frames off. |
| 2. Offline sound | Done: `renderStems`, shared `startVoice` / `placement` | Box impacts start on their contact frames (833, 1640); truck pass-by peaks on the closest-approach frames (813, 1630), by cross-correlation of the stem with the source clips. Live and offline event lists match (`cues.json`). |
| 3. Recording | Done: **Record whole script** and per-beat **Record**, takes chosen per beat on the beat cards, `recorder.js`, `out-server.js` | Headless Chromium with a fake input device: device list, meter reacts, take saved as WAV with `storyStart`, plays back in sync. Not yet done with the Boya (not connected during the work). |
| 4. Retiming | Done: `align.js`, `voice.js`, `warp.js` | Synthetic beat takes (macOS `say`) transcribed by Cut/Storm WhisperX: 99% of script words matched; the package lands on "fell off a truck"; its impact sound sits on the contact frame after the warp; contact check: no issues. |
| 5. Mix | Done: `shorts/scripts/lib/mix.js` | -14.0 LUFS, -1.4 dBTP; voice 11–13 dB over the background during both truck passes; processed stems sum to the mix (max difference 6e-8). Measured, not listened to. |
| 6. Cut/Storm import | Done in `~/localsub` (uncommitted): `POST /api/projects`, `/?project=<id>` | One call from `video.mp4` + voice/fx/ambience: the URL opens with video, three tracks and nine subtitle segments from the voice. |
| 7. Preset | Done: `shorts` preset, watermark in project state | Export from the opened project without touching settings: 1080×1920 H.264 + AAC, -14.0 LUFS, -1.5 dBTP, karaoke subtitles burned in, no watermark. The uncommitted `cutstorm-github-uncommitted.patch` was left alone, not applied. |
| 8. One command | Done: `npm run short <id>` | Synthetic takes to an open Cut/Storm project in one run. |

Cut/Storm fix found on the way: per-segment WhisperX alignment kept only the first sentence's words; now every sentence's words are kept (`_align_one`).

## Goal

The owner records the voice-over with a USB microphone (Boya), and everything else happens on its own: the story is retimed to the voice, rendered to a 1080×1920 MP4 with mixed sound, handed to Cut/Storm with subtitles generated from the voice track, and the owner only checks subtitles and presses export.

Today the owner screen-captures the player and edits elsewhere; iMovie on this Mac (10.4.1) is not part of the pipeline.

## Read first

- [`/AGENTS.md`](../../../AGENTS.md), [`engine/AGENTS.md`](../../AGENTS.md), [`/HANDOFF.md`](../../../HANDOFF.md) (story mode, story look, story sound sections).
- `engine/src/story/player.js` (frame loop, `window.story` API), `timeline.js` (time-pure evaluation), `sound.js` (cue sheet, Web Audio playback), `assets/sounds/index.js` (library).
- `shorts/stories/moxie/story.js` and `script.md` (beats with time ranges and voice-over text).
- Cut/Storm: `~/localsub` (git repository; `~/cutstorm` is an older copy without git). `README.md`, `backend/app/main.py` (FastAPI: `/api/transcribe`, `/api/extra-audio`, `/api/transcribe-extra`, `/api/export`, WebSocket progress), `backend/app/models.py` (`ExportRequest`).

## Owner's rules that apply

- Everything in the repositories is English. No emoji. No time estimates. No co-author lines in commits. Commit only when asked.
- Show, don't label: subtitles of the voice-over are allowed (they are the voice), explanatory captions and cards are not.
- Fix causes in the engine; stories are not patched around engine gaps.
- Never stop the dev server at the end of work; the owner reviews at `http://localhost:5180/?story=moxie`. Do not hand over work that cannot be opened.
- Review means watching and listening; report what was verified and how.

## Work

Each step: what to build, where, and when it is done.

### 1. Offline video export (engine)

- Player button **Export** and `window.story.export()`: step through the story at a fixed frame rate (30 fps default, 60 optional), `seek` + `evaluate` + render each frame into an offscreen 1080×1920 target, encode to H.264 MP4. Prefer WebCodecs `VideoEncoder` with an MP4 muxer in the page; fall back to streaming frames to a local endpoint that pipes them into `ffmpeg` (installed: `/opt/homebrew/bin/ffmpeg`, 7.1).
- Rendering must not depend on wall-clock time: post-processing grain and any time-based effects take story time.
- Output goes to `shorts/out/<story>/video.mp4` (git-ignored).
- Done when: a 57 s export of `moxie` has exactly `duration × fps` frames, frames match `story.seek(t)` screenshots, and the file plays in QuickTime.

### 2. Offline sound render (engine)

- Render the cue sheet from `buildCueSheet` with an `OfflineAudioContext` (48 kHz stereo) into WAV: same voices, gains, slices, positions and camera-relative distance as live playback (share the code; do not fork the mixing logic).
- Two stems: `fx.wav` (events and loops) and `ambience.wav` (beds and extras), so the voice can duck them separately.
- Done when: the stems line up with the video to the frame (check a truck pass-by peak and the box impact against their frames) and the live player and the offline render give the same event list.

### 3. Voice recording in the player (engine + shorts dev server)

- **Record VO** mode: pick the input device (`getUserMedia`, list devices, remember the choice), input level meter, a teleprompter showing the current beat's text from the story beats, the scene playing underneath.
- Record per beat (takes, redo a single beat) or the whole script in one pass.
- Saving: a small endpoint in the shorts Vite dev server (`configureServer` middleware) that writes takes to `shorts/out/<story>/vo/` as WAV. The engine stays free of story content; the endpoint lives in `shorts/`.
- Done when: a take recorded through the Boya appears on disk, plays back in the player in sync, and the level meter reacts.

### 4. Retiming the story to the voice (engine)

- Transcribe the voice locally with word timestamps (Cut/Storm's WhisperX via `/api/transcribe-extra`, or a local faster-whisper) and align words to beats from the beat texts.
- Introduce a time warp: piecewise-linear map from output time to story time, one segment per beat, so each beat's start and end land where the voice says them. The timeline, cameras, sound cue sheet and export all evaluate through the warp.
- Stretching changes the speed of everything inside a beat. Keep the ratio within about ±15–20%; beyond that, report it per beat and prefer holding the last frame of the beat (a pause) over slow motion. Walks and drives keep their speed only if the story is re-authored; the report says which beats need it.
- Done when: after recording, `story.beats` report voice-aligned times, playback with the voice shows actions on the words they illustrate, and the contact check still reports no issues (the warp must not change geometry).

### 5. Mix and loudness (engine or glue)

- Voice: high-pass, light noise reduction (`afftdn`), gentle compression.
- Duck `fx` and `ambience` under the voice (sidechain from the voice stem, or envelope from word timings).
- Final loudness −14 LUFS integrated, true peak −1 dBTP (`loudnorm`, two passes).
- Done when: the final mix measures within ±1 LU of the target and the voice stays intelligible over the truck pass.

### 6. Cut/Storm: project import over the API (`~/localsub`)

- Today project state, including subtitles from an extra track (`extra_segments`), lives only in the browser. Add server-side projects: create a project from a video file plus extra audio tracks, run transcription on a chosen track, store segments, style and audio mix on the server, open it in the UI by URL.
- The subtitle source for shorts is the voice track (`subtitle_track: "extra"`).
- Done when: one API call sequence creates a project from `video.mp4` + `vo.wav` + stems, and opening the returned URL shows the video, the tracks and subtitles ready to edit.

### 7. Cut/Storm: shorts preset and defaults

- Saved style preset for shorts (font, size, position, word-by-word or karaoke mode), applied on import.
- Export 1080×1920 MP4 with the mixed audio; watermark off by default for this flow (`ExportRequest.watermark` is `True` now).
- Settle the uncommitted `cutstorm-github-uncommitted.patch` in `~/localsub` with the owner before building on top of it.
- Done when: an imported project exports a finished short without touching settings.

### 8. One command (glue, `shorts/`)

- `npm run short <story>`: take the latest voice takes, transcribe and align, retime, export video and stems, mix, create the Cut/Storm project, print its URL.
- Start the Cut/Storm container if it is not running; fail with a clear message if Docker is unavailable.
- Done when: from a recorded voice to an open Cut/Storm project takes one command and no manual file handling.

## Order

1–2 first (export removes screen capture and is the base for everything else), then 6–7 (a working pipeline with a voice recorded anywhere), then 3–4 (recording and retiming, the main time saver per short), then 5 and 8.

## Verification

- `npm test` in `engine/` and in `~/localsub` backend tests; `npm run build` at the root of `videos`.
- Exported video: frame count, spot frames against `story.seek` screenshots, real playback in QuickTime.
- Audio: stems and final mix aligned to picture at known events; loudness measured with `ffmpeg -af ebur128`.
- Full run on `moxie` with a real recording through the Boya; report what was listened to and what was only measured.

## Out of scope

- New stories, actor style changes, publishing to YouTube.
