# Handoff

State of the video workspace as of 2026-11-24. Read this, then [AGENTS.md](AGENTS.md), before continuing work.

## What this is

A production workspace for YouTube content about IT stories:

- **Shorts (9:16).** The whole short is an animated story played in the engine. A narrator reads the script; simple outlined figures act out the events in a location built for that story.
- **Long videos.** Engine scenes are used as cutaway inserts inside story breakdowns.
- **Avatar.** A CRT monitor running a Claude Code session is the channel's on-screen avatar, used in shorts and as a cutaway.

The owner reviews a short interactively in the browser, gives notes, records the voice-over in the player, and `npm run short <id>` turns the takes into a Cut/Storm project ready for a subtitle check and export (see "Production pipeline" below).

## Repository layout

npm workspaces, installed once from the root with `npm install`.

| Path | Package | Role |
|---|---|---|
| `engine/` | `hoff-engine` | Standalone engine. Must stay free of story content. Planned to become its own repository later. |
| `shorts/` | `shorts` | Stories: `stories/<id>/story.js` (timeline) and `stories/<id>/script.md` (English voice-over with beat times). |
| `avatar/` | `crt-avatar` | CRT monitor avatar (Vite + React). Independent of the engine. Rebuilt from the single-file bundle in `~/cb_live_bg/index.html`. |

The repository has one commit (`Initialize Hoff Engine`). Everything described here, including the move of the original project into `engine/`, is **uncommitted** in the working tree.

## Run

```sh
npm run shorts   # http://localhost:5180/?story=moxie
npm run avatar   # http://localhost:5181/ (?format=9x16, ?green=1, ?angle=front|low|high|mirror, ?ui=0)
npm run engine   # engine pages: courtyard viewer at /, story demo at /story.html
```

In the story player and the avatar, **H** hides the controls for clean screen recording.

## Engine

The original engine (procedural Soviet courtyard, scene JSON, simulation, CLI, phases 1–5) is documented in [engine/README.md](engine/README.md) and [engine/docs/master-plan.md](engine/docs/master-plan.md). Its test suites cover it (`npm test`, `npm run test:cli`, `npm run test:browser`, `npm run test:visual` inside `engine/`).

Changes made in this session:

- **Shared post-processing** `engine/src/engine/visual/post.js`: bloom, vignette, grain, grade. The viewer uses it for the winter profile; the story player uses it too.
- **Winter courtyard** pushed toward the reference screenshot (`engine/Screenshot 2026-11-07 at 4.52.33 PM.png`): darker exposure, denser fog, extra yard lamps with stronger light pools (`engine/scenes/winter-reference.scene.json`, `engine/src/definitions/lighting/generate.js`).
- **Story mode** `engine/src/story/`, exported as `hoff-engine/story`. Specification: [engine/docs/implementation-plans/story-mode.md](engine/docs/implementation-plans/story-mode.md).
- **Workspace compatibility.** `engine/vite.config.js` maps `/node_modules/three/` to wherever npm installed three (browser tests import it by URL). Engine dev dependencies are pinned to the previously locked versions (Playwright 1.65.0, Vite 7.3.7); a newer Playwright has no downloaded browser on this machine and breaks `capture`.

### Story mode architecture

| File | Responsibility |
|---|---|
| `player.js` | `mountStoryPlayer({load, fallback})`: 9:16 frame, controls, beat list, captions (off by default), **Check contacts** button, `window.story` API. |
| `timeline.js` | Time-pure evaluation of actors, props and cameras; supports, seats, feet grounding, arm reach, look, attachments. |
| `actions.js` | Action verbs compiled into keyframes. |
| `actors.js` | Rig (`RIG` dimensions), poses, outfits, sockets, two-bone leg and arm IK, look-at. |
| `props.js` | Truck, SUV, sedan, package, forensic case, laptop, phone, megaphone, cable, folding table. Each exposes named sockets; devices also expose ports (socket plus plug direction). A cable between ports has plugs, lies on the supports under it, and `packet` sends a glowing signal down it that sheds sparks (time-pure, same after a seek). |
| `surfaces.js` | Support map: static location surfaces plus dynamic prop supports. |
| `check.js` | Contact check over the whole story. |
| `contacts.js` | Volumetric limb model: limb capsules against oriented prop boxes, allowed contacts, reach misses. |
| `build.js` | `buildWorld(story)` and `createTimeline(story, world)`: assembles the world and solves `approach` stop points before playback. |
| `locations/us-street.js` | American street: row houses with stoops, road, sidewalks, trees, lamps, south-side brick block. Named anchors `stoop.step0–5`, `stoop.front`, `stoop.landing`, `door`. Default light `late-afternoon`; exposes `windows` (street-facing window positions). |
| `look/light.js` | Light presets (`late-afternoon`, `midday`), `applyLight(scene, renderer, preset, overrides)`, shadow frustum fitted to each shot. |
| `look/materials.js` | `surface(kind, options)`: cached world-space procedural materials (asphalt, slabs, concrete, siding, plaster, brick, paint, foliage, car paint, rubber, plastics, aluminium, glass, metal, cardboard, markings). |

Contact model, in short: positions as `[x, z]` take their height from the support below; seats place the hips on a step; props rest on their lowest point; feet are planted by IK with a pelvis drop; hands reach named sockets; held items align a socket to a hand. Verbs: `place, walk, approach, sit, stand, pose, wait, turn, look, reach, type, pickUp, putDown, putOn, give, receive` for actors; `place, drive, drop, attach, set, open, close, show, hide` for props. A `place` is a cut: position, heading, pose and state change instantly.

Limbs and reach (added 2026-11-25):

- **Volumetric check.** Thighs, shins, arms and torso are capsules; props are oriented boxes per mesh. A limb may touch a prop only when its hand reaches one of that prop's sockets (plus what rides in it and what it rests on) or the prop is attached to the actor. Everything else is `limb inside prop`. A hand that cannot reach its socket is `hand misses socket`; rests on the actor's own body (`kneeL`, `kneeR`) are best effort.
- **`approach`.** `{do:'approach', to:'box1', pose:'crouch', reach:{R:'box1.lidEdge'}, ry}` walks up to a resting prop. The stop point is not authored: `createTimeline` tries stand-offs along the heading from near to far and takes the first where, over the walk in and the whole stay, no limb enters a prop and every gripped socket is reached. If none fits, the story fails to load with the reason and time. Approaches are solved in two passes so handovers see both sides in place.
- **Whole-body reach.** When a hand target is beyond the arm, the body follows: bend, bend then sink, or sink then bend, whichever reaches at the lowest cost (sinking costs more). Seated bodies only bend. Bounded; past the bounds the check reports the miss.
- **Handovers.** A hand reaching for an item in another actor's hand is solved after that item is placed; the giver holds the item out rather than reaching for it; the item keeps its world heading through the swap.

`window.story` API for agents: `seek(t)`, `play()`, `pause()`, `time()`, `check()` (contact issues as time ranges), `inspect(id, t)` (position, heading, state, box, soles), `supportsAt(x, z)`, `view(p, l, fov)` (probe camera for inspection; `view(null)` returns to the shot).

### Story sound (added 2026-11-25)

`src/story/sound.js` and the library in `engine/assets/sounds/` (Freesound high-quality previews of CC0 sounds; `assets/sounds/index.js` records id, author, URL and licence of each, plus gain, slices, trims and the pass-by peak / stop point).

- **Derived, not placed.** `buildCueSheet(timeline)` walks the story once: footsteps from walk phase, typing while in a typing pose, pose sounds (megaphone squeal, facepalm slap), prop sounds from each prop's `sounds` description (package lands and opens, case latches, scanner chirps while reading, error buzz, market chime, laptop click on publish, cable click and crackle while a packet runs, truck pass-by timed to its closest approach to the camera, SUV pulling up), location ambience beds and sparse extras (`location.ambience`), and optional manual cues in `story.sounds`.
- **Playback.** `createStoryAudio` (Web Audio) positions each sound from the evaluated world against the camera (distance with a per-sound reference distance, stereo pan). Seeking starts clips that are still sounding part-way through; loops resume at their offset. With sound on, story time runs on the audio clock so frame drops cannot desync picture and sound. **Sound** checkbox in the panel.
- **Agent API.** `story.sounds(t0, t1)` (one-shot events), `story.soundLoops()`, `story.audioState()`, `story.audioLevel()` (output dBFS, to check levels without listening).

### Story look (added 2026-11-25)

Two independent layers, specified in [engine/docs/implementation-plans/street-look.md](engine/docs/implementation-plans/street-look.md):

- **Light (the hour).** `look/light.js`. A preset sets sun direction, colour and intensity, sky fill, haze, sky dome, an environment map from that sky, exposure and a near-neutral grade. Locations name a default (`us-street`: `late-afternoon`, sun at 27 degrees from the south-west); a story overrides with `light:{preset:'midday', sun:{intensity:3}}`. `story.exposure` and `story.post` still override the preset. The sun's shadow frustum is refitted every frame from the camera (tight for close-ups, wide for street shots, snapped to texels), so it is deterministic under seeking.
- **Surfaces (what a thing is made of).** `look/materials.js`. Patterns are computed in the shader from world position (static scenery) or object position (moving props, so a driving truck's dust does not slide); vertical gradients use world height. Large shapes carry the wide shot (slabs, asphalt patches, wheel tracks, grime band, sun fade, worn edges); fine grain fades out below pixel size. Box edges are found from the geometry, which gives step nosings and scuffed case corners without extra meshes.
- **Street changes.** Lap siding and plaster per house (seeded), sun fade toward the roof, grime band at the base, streak decals under a seeded subset of real windows (`userData.decal`, ignored by the contact model), slab sidewalks with a darker curb strip, patched asphalt, eroded lane markings, brick corner block, tree crowns from clusters of icosahedra with gaps (tested as spheres by `staticSolids`). Layout random sequence is unchanged, so houses, cars and anchors are where stories expect them.
- **Props.** Truck: dust gradient, panel and door seams, rubber window frames, headlight housings, quieter side lettering painted onto the box. SUV and sedans: car paint with clearcoat and dust, rubber trim, glass, metal. Forensic case: rough plastic with lighter worn ribs and corners. Laptop: smooth aluminium. Package: cardboard with fibre noise.

### Production pipeline (added 2026-11-25)

Plan: [engine/docs/implementation-plans/production-pipeline.md](engine/docs/implementation-plans/production-pipeline.md). Usage: [README.md](README.md#from-voice-to-a-finished-short).

| Part | Where | What |
|---|---|---|
| Export | `engine/src/story/export.js`, player **Export**, `story.export({fps})` | Steps through output time at 30/60 fps, renders 1080×1920 with the live render path (`drawAt`), encodes H.264 MP4 with WebCodecs + `mp4-muxer`; falls back to PNG frames piped into ffmpeg by the host. Records per-frame camera and source positions for the sound. |
| Offline sound | `renderStems` in `export.js` | `OfflineAudioContext` 48 kHz, stems `fx`, `ambience`, `voice`; uses the live player's `startVoice` and `placement` (`sound.js`), positions automated per frame. Writes `cues.json` (scheduled vs live event list). |
| Recording | `recorder.js`, player **Record whole script** and each beat's **Record** | Input device choice (remembered), peak meter, countdown and teleprompter over the frame while recording (not exported; `[notes]` shown in yellow), a beat take stops by itself after its beat; raw PCM from an AudioWorklet on the playback AudioContext, so each take knows the story time of its first sample (`storyStart`). |
| Voice plan | `align.js`, `voice.js`, beat cards in the player, `story.align()` | Every take is transcribed in the background (host `transcribe` → Cut/Storm WhisperX, cached `.words.json`); words aligned to beat texts by edit-distance DP. Each beat uses the take chosen on its card (`vo/selection.json`; `null` = taken off with ×, silent) or its newest one; **Recorded takes** lists all takes for listening, trimming (Start/End ±0.05 s; automatic cut otherwise) and deleting; lines are cut where their sound starts and ends (`levelEnvelope`/`lineEdges`: 80 Hz high-pass, thresholds from each take's noise floor), so a breath before the first word stays out; in the player, effects and ambience dip 10 dB under the voice (the export mix ducks from the voice stem); so whole-script and beat takes mix; consecutive beats of one whole-script take keep their recorded pauses. Beats without a take stay silent at their authored length. `story.align()` (used by `npm run short`) waits for the transcripts and saves `vo/plan.json`. |
| Time warp | `warp.js` | Output time → story time, one linear segment per beat, ±20% stretch, then a hold on the beat's last frame; a much shorter voice compresses further and is reported as needing re-authoring. Picture, cue sheet, beats and export all go through it; the contact check stays in story time. |
| Script text | `shorts/stories/<id>/script.json`, beat cards | Beat texts are edited in the player and saved through `GET/PUT /__script/<story>`; `story.js` keeps only beat ids and times. `[text in brackets]` is a reader's note: shown in the prompter, skipped by alignment and captions. |
| Host files | `shorts/scripts/lib/out-server.js` (Vite plugin) | `shorts/out/<story>/` (git-ignored): `PUT/GET/DELETE /__out/<story>/<path>`, listing with a trailing slash, `/__transcribe/<story>/<take>` (cached `.words.json`), `/__frames/<story>/begin|frame|end` (ffmpeg fallback). |
| Mix | `shorts/scripts/lib/mix.js` | Voice high-pass, `afftdn`, compression; fx and ambience ducked by sidechain from the voice; one gain plus a limiter linked across stems so the processed stems in `mix/` sum exactly to `mix/mix.wav` at -14 LUFS, true peak ≤ -1 dBTP. |
| One command | `shorts/scripts/short.js` (`npm run short <id>`) | Starts the shorts dev server and Cut/Storm if needed, aligns, exports, mixes, writes `short.mp4` (picture + mix) and `short.json`, creates the Cut/Storm project, prints its URL. |
| Cut/Storm | `~/localsub` (uncommitted) | `POST /api/projects` (video + tracks + manifest → project with subtitles from the chosen track), `GET /api/presets` (`shorts`: 9:16, karaoke chunks of 3 words, no watermark), `/?project=<id>` opens a project, project state keeps `watermark`, track names and durations. Tests: `backend/tests/test_projects_api.py`. |

New `window.story` calls: `export`, `frame(t)` (PNG at export size), `camera(t)`, `takes`, `loadTakes`, `align`, `voicePlan`, `select(beat, file)`, `selection`, `setText(beat, text)`, `record(mode, beat)`, `stopRecording`, `warp`, `storyTime(t)`, `inputLevel`. `story.beats` and `story.duration` are in output time (voice-aligned when a plan is loaded); `inspect` and `check` stay in story time.

## First short: Moxie vs Cellebrite

`shorts/stories/moxie/`. 57 seconds, 9 beats. Contact check (volumetric): 0 issues.

1. Street booth: a Signal phone in the open Cellebrite case, cabled to its reader, chats pour out on its screen; the rep grabs a megaphone.
2. SUV arrives; a police officer, an agent and a soldier each take a kit and leave.
3. Moxie on his stoop reading the news on his laptop (seen over his shoulder).
4. He walks down the street; a truck passes; a package falls in front of him.
5. He crouches, flips the lid, a Cellebrite kit inside.
6. Back on the stoop with the kit; terminal on his laptop.
7. A phone cabled to the kit; a red packet travels up the cable; the scanner shows ERROR.
8. He publishes the blog post; the booth's scanner shows an update bar; the rep facepalms.
9. The truck passes again, another package drops by the stoop, Moxie turns his head.

The script deliberately differs from the owner's draft in two places, documented in `script.md`: Cellebrite was not publicly traded in April 2021 (it listed on Nasdaq in August 2021), so there is no stock-drop claim; Moxie published findings and a demo video rather than exploit code.

## Owner's rules (non-negotiable)

- **Show, don't label.** No captions, name tags, explanatory cards or plot-stating signs (the "Cellebrite – Now decoding: Signal" billboard was called the clearest sign of AI slop). Words only where they exist in the world: device and laptop screens.
- **Each story gets a location that fits where it happens.** The snowy Soviet courtyard is one location, not a default.
- **Review means watching motion.** Check every action as a dense frame sequence (0.1–0.4 s steps) and in real-time playback, not only stills or the automated check. If asked "did you do X?" and it was not done, do it instead of explaining.
- Repository content is English only. No emoji anywhere. No time estimates. No co-author or "generated with" lines in commits or PRs. Replies to the owner in Russian, short, no closing questions or offers of next steps.
- Commit or push only when asked.

## Review workflow that worked

1. `story.check()` in the player until it reports no issues.
2. Playwright: for each action range, `story.seek(t)` in small steps, screenshot `#frame`, tile into contact sheets, look at them.
3. Fix causes in the engine (supports, verbs, IK, cut handling) rather than nudging coordinates; use `inspect` and `supportsAt` to find the cause.
4. Real-time playback for frame rate and console errors.
5. `npm test` in `engine/` and `npm run build` at the root.

## Known gaps

- Supports are axis-aligned boxes: no ramps; walking up and down stairs is not animated (sitting down and standing up happen through cuts).
- Actor–actor collisions are not checked. Limbs are checked against props, not against static location geometry (walls, steps; knees against step tops are still checked).
- `pickUp` attaches the item with its hold rotation at the grab, so a case lying flat snaps to hanging in one frame.
- The approach solver adds a few seconds to story load.
- Motion style (walk cycle, timing, anticipation) is basic. The owner said they will give **style notes on the models** next; nothing has been changed for style yet.
- Story locations are code modules, not registered in the engine's scene registry or CLI.
- The laptop click (`click`, library gain 3.0) peaks around +8 dBFS in the fx stem; the live player clips it at the output, the mix limiter catches it.
- Holds freeze idle motion on the beat's last frame; long holds look like a freeze-frame.
- The engine browser suite (`npm run test:browser`) passed 33/33 after the story look changes (2026-11-25).
- Some small props and street dressing (hydrant, bins, lamp heads, phone, megaphone, table) still use flat `mat()` colours.
