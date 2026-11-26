# Story look: light, surface materials and the American street

Status: implemented 2026-11-25; awaiting owner review of the look. Written to be implemented in one session by an agent that has not seen the conversation behind it.

Parent: [Story mode](story-mode.md).

## Goal

The actors already have cloth textures, worn denim and outlined silhouettes. The world around them is flat colour. Close the gap: give the story player a time-of-day light rig and a library of world-space surface materials, then apply both to the American street (`src/story/locations/us-street.js`) and the story props.

The target is a real sun-bleached American residential street in late afternoon, judged against the channel's own style: outlined figures and schematic shapes. **Do not imitate any specific video game** (no named game, no game's palette, no game's filter). Reference is real streets: faded paint, concrete slab sidewalks, patched asphalt, warm low sun, cool shade, distance haze.

## Read first

- [`/AGENTS.md`](../../../AGENTS.md), [`engine/AGENTS.md`](../../AGENTS.md), [`/HANDOFF.md`](../../../HANDOFF.md).
- `src/story/kit.js`: `mat()` (cached `MeshStandardMaterial`), `box`, `rbox`, `cyl`, `sphere`, `outline`.
- `src/story/locations/us-street.js`: lights, sky dome, road, sidewalks, curb, row houses with stoops, trees, lamps, parked sedans.
- `src/story/props.js`: truck, SUV, sedan, package, forensic case, laptop, phone.
- `src/story/player.js`: renderer setup (ACES tone mapping, PCF soft shadows), `PostChain` from `src/engine/visual/post.js`.
- `src/story/contacts.js`: `staticSolids()` treats `SphereGeometry` meshes as spheres (`round`); everything else is an oriented box.

## Owner's rules that apply here

- Show, don't label: no captions or explanatory signs. Words only where they exist in the world.
- Everything in the repository is English. No emoji anywhere. No co-author lines in commits. Commit only when asked.
- Fix causes in the engine; the street is the test bed, not the place for one-off hacks.
- Review means watching: dense frame sheets plus real-time playback, not only stills or automated checks.

## Design

Two independent layers, so the same set works in every location and at every hour.

1. **Light (the hour).** A preset describes sun direction, colour and intensity, sky fill, ground bounce, haze colour and density, exposure, and grade. Locations pick a default preset; a story may override it (`story.light = {preset:'late-afternoon', ...overrides}`).
2. **Surface materials (what a thing is made of).** A material kind describes base colour, variation, grain size in metres, and wear. Kinds are applied by locations and props. Patterns are computed in world space, so plaster grain is the same size on a tall and a low building, and a box of any size gets undistorted texture.

Both layers are procedural and seeded: no image assets, no network, identical output on every run and every seek.

## Work

Each step lists what to build and how to know it is done.

### 1. Light rig

- New `src/story/look/light.js`: `applyLight(scene, renderer, preset, overrides)` creates or updates sun (`DirectionalLight`), sky fill (`HemisphereLight`), fog (`FogExp2`) and sky-dome colours, and returns the post settings for `PostChain`. Presets: `late-afternoon` (default for `us-street`) and `midday` (the current look, kept for comparison).
- `late-afternoon`: sun elevation roughly 20–30 degrees, warm sun, cool sky fill so shaded faces stay readable, warm grey haze so the far end of the street lightens and loses contrast. No colour filter over the whole frame: warmth comes from the light, not from the grade.
- Move the light code out of `us-street.js` into the preset; the location only names its default.
- **Shadows that hold in close-ups.** Fit the sun's shadow frustum to the current shot every frame from the camera's look target and distance (a pure function of the camera, so seeking stays deterministic). A wide shot gets a wide frustum; the stoop close-up gets a tight one, so the railing shadow on the steps is sharp.
- Done when: switching `story.light.preset` between `midday` and `late-afternoon` changes the whole frame without other edits; in the stoop close-up (around 17.6 s and 38.5 s of `moxie`) one side of Moxie's face is lit, the other is readable, and the railing casts a crisp shadow across the steps.

### 2. World-space surface materials

- New `src/story/look/materials.js`: `surface(kind, options)` returns a cached `MeshStandardMaterial` (or `MeshPhysicalMaterial` for car paint and the laptop lid) extended through `onBeforeCompile` with a world-position varying and triplanar procedural noise. Options include `seed`, `color`, `tint` variation, and per-mesh uniforms where needed (for example the building height for sun fading).
- Kinds:
  - `asphalt`: warm grey, fine grain; rectangular darker patches with straight edges (axis-aligned hashed cells); slightly lighter wheel tracks.
  - `concrete-slab`: slab grid in world XZ with seams (replace the current joint boxes on the sidewalk), small per-slab tint differences, fine grain.
  - `concrete`: steps, curbs; plain grain, no grid.
  - `paint-siding` and `plaster`: paint faded toward the top (uses building height), a grey band near the ground, low-frequency blotches where lighter paint shows.
  - `wood-paint`: trim, railings.
  - `foliage`: leaf colour with variation per cluster.
  - `car-paint`: clearcoat, colour from options, dust gradient near the bottom (world Y).
  - `rubber`, `plastic-rough` (forensic case: rough, lighter worn edges), `plastic-smooth` / `aluminium` (laptop lid: smooth with a broad highlight), `glass`, `metal`.
- Detail scale for a phone screen: patterns must read as large shapes on a wide 9:16 shot (slabs, patches, grime band, bright step edges). Fine grain is only for close-ups and stays low contrast. If a pattern turns into noise on the wide shot, make it larger or remove it.
- Outlines (`outline()`) must keep working on every mesh that has them.
- Done when: the same `plaster` on a 3-storey and a 2-storey facade shows the same grain size; a 0.3 m box and a 3 m box of `concrete` show undistorted grain; textures do not swim when the camera or object moves (world-space for static meshes; object space for moving props so a driving truck's dust does not slide).

### 3. Ground

- Road: `asphalt` with patches; faded lane markings (marking material eroded by noise, not crisp white boxes).
- Sidewalks: `concrete-slab`. A narrow darker strip along the curb. Curbs: `concrete`.
- Stoop steps: `concrete`, with a lighter nosing on each step edge.
- Done when: in the side tracking shot (20–27 s) slabs, the curb strip and road patches read at a glance; in the box scene (29–32.5 s) concrete grain is visible next to the box and Moxie's jeans.

### 4. Facades

- Keep the house silhouettes. Apply `paint-siding` or `plaster` per house with a seed per house so neighbours differ.
- Short dark streaks under specific windows: the house generator knows its window positions; emit small decal quads (vertical alpha gradient, `depthWrite:false`, polygon offset) under a seeded subset of windows. Expose window positions from the generator rather than guessing them.
- Done when: the hero house stays blue but reads as paint that has stood in the sun; streaks start under real windows; houses down the street fade into the haze.

### 5. Trees

- Crowns from several clusters of smaller spheres (or icosahedra) with gaps, so sky and facade show through.
- If icosahedra are used, extend `staticSolids()` in `src/story/contacts.js` to treat them as spheres too. Keep crowns high enough that the truck and SUV pass under them (the contact check enforces this).
- Done when: crowns show gaps against the sky and the contact check still reports no vehicle–tree contact.

### 6. Vehicles and props

- Truck: dark rubber around the windows, separate headlight units, body seams, dust gradient on the lower body. The `FAST FREIGHT` side sign stays (it exists in the world) but should not be the loudest thing in the frame: lower its contrast.
- SUV and sedans: `car-paint`, `rubber`, `glass`, `metal`.
- Forensic case: `plastic-rough`, lighter worn ribs and corners. Laptop: smooth lid with a broad soft highlight. The two must be easy to tell apart in the stoop close-up.
- Package: already reads; only switch to a cardboard material with fine fibre noise.
- Done when: in the stoop close-up the case and laptop read as different materials; the truck reads as a dusty working vehicle while driving.

## Verification

Run everything; report what passed and what was not checked.

1. `npm test` inside `engine/` (all suites green; add unit tests for light presets and material creation in Node, guarding any DOM use).
2. `npm run build` at the repository root.
3. Story player: `npm run shorts`, open `http://localhost:5180/?story=moxie`. `window.story.check()` must still return no issues (materials must not change geometry bounds that the contact model relies on; if they do, fix the cause).
4. Two probe frames, before and after, saved to a scratch directory (not the repository): the side tracking shot of Moxie walking past the stoop (around 23 s) and the stoop close-up (around 17.6 s). Compare side by side.
5. Dense frame sheets (0.1–0.4 s steps) for 20–33 s and 38–45 s, plus real-time playback with the browser console open: no errors, no visible pattern swimming, frame rate comparable to before on this machine.
6. `npm run test:browser` inside `engine/` (33 tests): the courtyard viewer must be unaffected.

## Out of scope

- New locations, weather (rain, snow on the street), night lighting, video export, audio.
- Changes to actor models and hair (the owner will give separate style notes).
- Story staging and timing changes, except where a material change breaks the contact check.

## Completion

- Light presets and surface materials exist as engine modules under `src/story/look/` and are used by `us-street` and the props.
- Verification steps above pass or are reported honestly with output.
- `HANDOFF.md` and [story-mode.md](story-mode.md) describe the new layers in a short section each.
