# Production pipeline: story to finished short

This is the contract between the story player (`hoff-engine/story`), the shorts tooling in this folder and
Cut/Storm, the subtitle editor and exporter. The terminal drives the export from recorded takes through delivery of the final MP4. Use the browser to record and review.

## Stages

| # | Stage | Where | Command or action | Output |
|---|---|---|---|---|
| 1 | Script | `stories/<id>/script.json` | Edit beat texts on the beat cards in the player (saved through the dev server) | One `vo` text per beat id, one clause or sentence of about 4 s at most; together the beats read as one flowing story (see the narration and short-beats rules in the root AGENTS.md). `[text in brackets]` is a note for the reader |
| 2 | Voice | Recording player, `npm run shorts:record` → `http://localhost:5180/?story=<id>` | **Record whole script** or a beat's **Record**; choose a take per beat; trim in **Recorded takes** | `out/<id>/vo/*.wav` with `.json` metadata (`trim` optional), `.words.json` transcripts, `selection.json` |
| 3 | Align | `npm run short <id>` step 1, `story.align()` | Transcribes missing takes, lays the lines out, fits the picture to the voice | `out/<id>/vo/plan.json`, warp report per beat |
| 4 | Export | step 2, `story.export({fps})` | Renders 1080×1920 H.264 and the sound stems in the browser | `out/<id>/video.mp4`, `fx.wav`, `ambience.wav`, `voice.wav`, `cues.json`, `export.json` |
| 5 | Mix | step 3, `scripts/lib/mix.js` | Voice clean-up, ducking under the voice, -14 LUFS, true peak ≤ -1 dBTP | `out/<id>/mix/{voice,fx,ambience,mix}.wav`, `short.mp4` (picture + mix) |
| 6 | Cut/Storm project | step 4, `scripts/lib/cutstorm.js` | `POST /api/projects` with the video, the three processed stems and the script subtitles | A project URL printed as `Open: …/?project=<video_id>`; `out/<id>/short.json` |
| 7 | Final export | Step 5, `scripts/lib/cutstorm.js` | Render the saved Cut/Storm project with subtitles, download and verify the MP4 | `~/Downloads/<id>.mp4`, or a numbered copy if the name exists |

Two servers run side by side. The recording server (`npm run shorts:record`, port 5180) has no file watching and no hot reload: work on the engine or on other stories never reloads the page the voice is being recorded on, and new code reaches it only on a manual reload or a restart. The dev server (`npm run shorts`, port 5181) reloads on every change; build, review and export there.

`npm run short <id> [-- --fps 60 --keep-plan]` runs stages 3 to 7 and prints `Ready:` with the file path. It starts the shorts dev server and Cut/Storm as needed and drives the story through `window.story` in headless Chromium.

`npm run short <id> -- --export-existing` renders the current Cut/Storm project from `out/<id>/short.json`, using the saved editor state. Use it after editing the project or to retry a final export. `--no-project` ends after mixing when you need only the local preview.

## Voice takes and effects

- **Recorded takes are the author's material.** Never delete, overwrite or re-cut a recorded take. A beat that no longer fits its picture is fixed by restaging the picture or by splitting the line across beats, not by asking for a new recording.
- **An effect is a new take.** A processed version is written next to the source as the next take of the same beat (`down.1.wav` → `down.2.wav`), selected in the player, so the author can switch back and compare. Everything outside the processed span stays sample-identical to the source.
- **An emphasised word** (a word hit hard, as in YouTube commentary videos) means the word itself becomes bigger: louder, denser and heavier (compression, low boost, a deeper layer), with an echo and reverb tail after it. Reverb added to an unchanged word is not emphasis. The tail must finish before the next beat's take starts, or the take is lengthened to hold it, so it is never cut at the join.

## Cut/Storm contract

Cut/Storm lives in its own checkout (`CUTSTORM_DIR`, default `~/localsub`) and answers at `CUTSTORM_URL`
(default `http://localhost:8000`).

**Starting it.** `ensureCutStorm()` starts it natively with `scripts/run-native.sh` when the checkout has
its `.venv` (data in `data/`, the curated fonts fetched once into `data/fonts/`, frontend from
`frontend/dist`, log in `data/cutstorm-native.log`), otherwise with `docker compose up -d app`. The fonts
matter: without them the editor and the export fall back to a default serif.

**Endpoints this pipeline uses.**

| Call | Purpose |
|---|---|
| `GET /health` | Is it up |
| `POST /api/extra-audio`, then `POST /api/transcribe-extra` (via `transcribeAudio`) | Words with timestamps for a voice take (WhisperX); cached by the dev server as `<take>.words.json` |
| `GET /api/presets` | Named project presets. `shorts` uses 9:16, karaoke in chunks of 4 words, Anton 78 bold, and no watermark |
| `POST /api/projects` | Multipart: `video`, `tracks[]`, `manifest` (JSON, below). Returns `{video_id, url, tracks, subtitle_track, segments, words}` |
| `GET /api/transcripts/<video_id>` | Saved project state, source subtitles, and subtitles per audio track |
| `POST /api/export` | Render and wait for the final MP4 using the saved style, canvas, trims, audio mix, and selected subtitle track |
| `GET /api/download/<video_id>?format=mp4` | Download the rendered MP4 |
| `GET /?project=<video_id>` | Opens the project in the editor |

**Manifest** of `POST /api/projects`:

```json
{
  "name": "moxie",
  "preset": "shorts",
  "language": "en",
  "subtitles": "voice",
  "tracks": [{"role": "voice", "volume": 1}, {"role": "fx", "volume": 1}, {"role": "ambience", "volume": 1}],
  "segments": [{"start": 0.31, "end": 8.12, "text": "2020. Cellebrite, …", "words": [{"start": 0.31, "end": 0.9, "text": "2020."}]}]
}
```

- `tracks` lists the uploaded files in order. The processed stems sum exactly to the final mix, and
  Cut/Storm sums extra tracks at their volume without normalising, so the project sounds like `mix.wav`.
- `subtitles` names the track the subtitles belong to (`"source"` for the video's own audio, `null` for
  none).
- `segments` are ready subtitles: the script as written in `script.json`, one segment per beat, each word
  timed by the transcribed voice (`scriptSubtitles` in `engine/src/story/align.js`, `story.subtitles()`).
  Without `segments` Cut/Storm transcribes the track itself, with the recogniser's spelling.

The pipeline records the new project ID in `out/<id>/short.json` before rendering. It retires the previous project after delivery of the final MP4.

The project state is stored server-side and autosaved by the editor; a failed save is retried until it
lands.

## Driving it without the browser UI

`window.story` in the player page exposes every step: `takes()`, `selection()`, `select(beat, file)`,
`setText(beat, text)`, `align()`, `subtitles()`, `export({fps})`, `warp()`, `check()`. `scripts/short.js` is
the reference for using them headlessly (`scripts/lib/player.js` opens the page).
