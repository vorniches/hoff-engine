# Story mode: directed short-form animation

Status: first pass implemented; awaiting user review of visuals, staging and script.

Parent: [Project Master Plan](../master-plan.md).

## Purpose

The engine serves two production formats:

- **Long-form YouTube videos**: engine scenes are used as cutaway inserts inside story breakdowns.
- **Shorts (9:16)**: an entire short is a fully animated story played inside the engine. A narrator reads the script; schematic characters act out what is being told inside engine-built locations. Topics are mostly IT stories.

Autonomous simulation (Phase 4) remains as is. Shorts need a **directed** layer instead: a timeline of shots synchronized to a voice-over script.

Each story gets its own location. The winter courtyard is one location of the engine, not the default setting of every story.

## Order of work

1. **Shared render fixes.** Bring the winter courtyard closer to the reference screenshot through shared capabilities: darker exposure, denser depth fog, lamp light pools on snow, post-processing (bloom, vignette, grain). Fixes go into shared rendering code; the courtyard is only the test bed.
2. **Directing layer.** Vertical 9:16 frame, shot timeline (camera, actor actions, durations), playback controls in the browser. Video export is out of scope for now: review happens interactively in the browser.
3. **Models.** Schematic characters with actions (walk, sit, type, pick up, carry, look), props (truck, box, case, laptop, phone, black car), 2D overlay cards (captions, posts, charts).
4. **Location: American street.** Row houses with stoops, sidewalk, road, billboard, daylight. Built from step 3 models and step 1 rendering.
5. **First short: Moxie vs Cellebrite.** Story timeline played in the street location, plus an English voice-over script with beat timings matching the timeline.

## Acceptance

- The courtyard window view reads closer to the reference: lamp pools, depth haze, no flat even lighting.
- `story.html?story=moxie` plays the full short in a 9:16 frame with play/pause, scrubbing and beat jumps.
- The English script lists each beat with its text and timeline time range.
- Existing unit and CLI test suites stay green.

## Implementation

| Step | Result |
|---|---|
| 1. Render fixes | `src/engine/visual/post.js` post chain (bloom, vignette, grain, grade) used by the viewer for the winter profile and by the story player. Winter reference scene: darker exposure, denser fog, yard lamps with stronger light pools (`src/definitions/lighting/generate.js`). |
| 2. Directing layer | `src/story/player.js` (`mountStoryPlayer`: player, overlays, captions, controls), `src/story/timeline.js` (time-pure evaluation of actors, props, cameras). Public entry: `hoff-engine/story`. Demo page: `story.html` with `examples/stories/street-demo.js`. |
| 3. Models | `src/story/actors.js` (rig, poses, outfits: hood, tie, sunglasses, police cap, beret), `src/story/props.js` (truck, SUV, sedan, package, forensic case, laptop, phone, megaphone, cable, folding table). |
| 4. Location | `src/story/locations/us-street.js`. |
| 5. First short | Lives outside the engine, in the video workspace: `shorts/stories/moxie/` (timeline and script). |

## Story look

The art direction (early-2000s game look, mitten hands, the chimp, rejected approaches) is in [story-art-direction.md](../story-art-direction.md). Every location and prop kind, with its options, state, sockets and review status, is in [story-catalog.md](../story-catalog.md).

Light and surface materials are two layers under `src/story/look/` (plan: [street-look.md](street-look.md)).

- `light.js`: time-of-day presets (`late-afternoon`, `midday`). `applyLight(scene, renderer, preset, overrides)` creates or updates the sun, sky fill, haze, sky dome and an environment map, and returns post settings plus `fit(camera, distance)`, which fits the sun's shadow frustum to the current shot. Locations name a default preset (`location.light`); stories override with `story.light = {preset, ...overrides}`.
- `materials.js`: `surface(kind, options)` returns cached procedural materials extended through `onBeforeCompile`. Static scenery patterns are in world space, moving props in object space. Kinds: `asphalt`, `concrete-slab`, `concrete`, `paint-siding`, `plaster`, `brick`, `wood-paint`, `foliage`, `car-paint`, `rubber`, `plastic-rough`, `plastic-smooth`, `aluminium`, `glass`, `metal`, `cardboard`, `marking`.

## Story sound

`src/story/sound.js`: the cue sheet is derived from the story (footsteps from walk phase, pose and typing sounds, prop `sounds` descriptions, vehicle pass-bys at closest approach to the camera, location ambience) and played with Web Audio, positioned against the camera, seek-consistent, on the audio clock. Library: `assets/sounds/` (CC0 sounds from Freesound, sources recorded in `assets/sounds/index.js`).

## Story format

A story module exports `cast` (actor looks), `props` (prop kinds, in support order), `actions` (verbs per entity), optional raw `tracks`, `camera` (shots), `overlays`, `beats` (voice-over lines with time ranges) and an optional `effects(t, world)` hook.

### Contact model

Interaction is resolved by the engine, not by hand-tuned coordinates:

1. **Supports** (`src/story/surfaces.js`). Location meshes flagged `surface` (road, sidewalks, curbs, stoop steps, landings) and prop meshes flagged `support` (table top, case body, package) form a support map. Positions given as `[x, z]` get their height from the support under them; free props rest on the highest support below them, ignoring props that are themselves attached to something.
2. **Anchors and sockets.** Locations expose named anchors (`stoop.step2` is a seat, `stoop.front` a spot). Props expose sockets (`laptop.base`, `laptop.keysL`, `case.handle`, `case.bay`, `package.gripL`, `truck.cargoDoor`) and ports (`case.port`, `phone.port`): a port is a socket with a plug direction and size, so a cable between two ports gets seated plugs and leaves each port straight before it bends. Actors expose `handR`, `handL`, `hands`, `lap`, `carry`, `head`. Attachments align a prop socket (`by`) with a target socket. A seat places the hips on the seat's support surface.

   **Holding things.** A held object leads and the hand follows it. The object is attached with `orient: true` to an oriented actor socket (`earR`, `earL`, `mouth` turn with the head, `restR`, `restL` with the torso, `handR`, `handL` with the hand bone); `rotation` is then in that bone's frame. The hand reaches the object's grip socket. A prop says how a hand takes each grip: `palmOrientations` (the palm's orientation in the prop's frame), `gripCurl` (how far the mitten fingers close round it) and `elbowHints` (which way the elbow goes, torso frame). Moving an object from one place to another (cradle to ear, hand to desk) uses `travel: seconds` on the attach or place, so it moves instead of jumping, while the hand stays on its grip. A hand comes onto a grip from a nearby approach socket first (`handset.over`, `wallMap.<pin>Near`), so the forearm does not pass through the object. Reaching out from the pose (or letting go back to it), the hand travels from where the pose holds it to the socket on an arc over the straight line, the arm taking over from the pose early and the palm turning over the whole blend; from one socket to the next the target slides between them over `blend`, so a hand never jumps. Arms rest on furniture instead of sinking into it: a pose is a set of joint angles and does not know the desk height, so after the pose and the reach the engine (`src/story/arm-clearance.js`) takes any forearm, palm or fingertips that is inside a support top (desk, table, counter) and raises the hand onto the top, or draws it back toward the shoulder when it comes in under the front edge; the palm keeps its orientation and the elbow its side. Items a hand holds or takes are gripped, not leaned on, so their tops do not count. Poses keep a hand on its grip only when they name the reach (`{do:'pose', pose, reach:{L:'handset.grip'}}`); a pose without `reach` releases the hands.
3. **IK** (`src/story/actors.js`). Two-bone leg IK keeps soles on the support beneath them (with a pelvis drop for the stance foot and planted feet when seated). Two-bone arm IK brings hands to `reach` targets. Heads turn toward `look` targets.
4. **Action verbs** (`src/story/actions.js`). Actor verbs: `place`, `walk`, `sit`, `stand`, `pose`, `wait`, `turn`, `look`, `reach`, `type`, `pickUp`, `putDown`, `putOn`, `give`. Prop verbs: `place`, `drive`, `drop`, `attach`, `set`, `open`, `close`, `show`, `hide`. Each entity's list runs in order; `at` starts an action at an absolute time. Walk durations derive from distance and speed. Verbs compile into keyframes.
5. **Contact check** (`src/story/check.js`). The player's **Check contacts** button, or `story.check()`, plays the story at 15 samples per second and reports props sinking into or floating above supports, feet below supports, legs through steps, arms inside desk and table tops (with no exception for a hand reaching for something on the desk) and hovering figures, as merged time ranges. `story.inspect(id, t)` returns an entity's position, heading, state and box at a time.

### Keyframes (low level)

Verbs compile into track keyframes: `{t, p, seat, ry, pose, blend, reach, reachBlend, look, attach, release, travel, travelArc, pfrom, set, dur, arc, airborne, ease, cut, face, visible}`. `attach.orient` turns a held item with its bone. `p` accepts `[x,y,z]`, `[x,z]` or `'@anchor'`. A `cut` changes position, heading and placement state instantly.

### Several sets, light per shot, flat shots

- `sets: {name: {location, at: [x, z], options}}` builds several locations into one world, each moved to its `at`, far enough apart that light and shadow do not cross. Anchor names must be unique across sets. Stories that cut between places use it instead of `location`.
- `looks: [{t, light: {preset, ...overrides}, post: {...}, exposure}]` switches the light preset, the post settings and the exposure from each cue on, so every set keeps its own hour.
- A shot with `ortho: h` renders through an orthographic camera `h` metres high: a flat, 2D-game view. `follow` with `track: 'x'` follows an entity along one axis only.
- Post settings `pixel` (pixel size at 1920 px height, averaged per cell) and `palette` (up to 16 colours) give a low-resolution screen look.

### Shots and overlays

Shots: `{t, from: {p, l, fov}, to?, ease?, dur?, follow?, shake?}`. `l` may name an entity or socket (`'laptop'`, `'moxie.head'`) to keep it framed. With `follow`, `p` and `l` are offsets from the followed entity. Overlays exist (`{t, dur, at, html, enter?, anchor?}`) but stories should not need them; see the staging rules.

## Staging rules

- Show, don't label. Overlays, tags and cards are an escape hatch, not a default: a story should read with the sound off through action, costume and props.
- On-screen words exist only where they would exist in the world: device displays, laptop screens, signage that belongs to the place.
- Subtitles are off by default; the narrator carries the words.

## Decisions

- The engine is a standalone package (`hoff-engine`). Stories are content and live in the projects that use the engine. Story locations and actors live in `src/story/` as code-built modules. Integration of story locations into the scene registry, schema and CLI is deferred until the story format settles.
- Audio and video export are deferred. The user records voice and screen capture separately.
