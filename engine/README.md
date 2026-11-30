# Hoff Engine

An agent-accessible browser engine for building procedural 3D environments and running autonomous activities, built on Three.js.

Coding agents discover construction definitions, author scenes as validated JSON, run simulations, inspect state, and capture rendered results through public APIs and a local CLI. People can explore the same worlds with a free camera and observe their activities.

The first environment family is Soviet residential courtyards. The winter courtyard and courier-delivery scenario demonstrate the current engine capabilities; the [master plan](docs/master-plan.md) describes the broader direction.

## Current capabilities

- Reusable construction families and courtyard templates with discoverable schemas, parameters, anchors, and connection networks.
- Persistent object IDs, hierarchy, deterministic construction, atomic edits, scene export, and reload.
- Shared procedural materials, versioned visual profiles, lighting, atmosphere, and snowfall.
- Autonomous courier deliveries with fixed simulation ticks, route clearance, occupancy reservations, timed interactions, and observable events.
- Independent simulation and camera controls, full checkpoints, and verified checkpoint continuation.
- Local preview, headless simulation, and actual browser-frame capture with diagnostics.

Authoring currently uses the CLI and programmatic APIs. The browser provides observation, navigation, and simulation controls.

## Run the visual demo

Use Node.js supported by the locked Vite release (`^20.19.0 || >=22.12.0`), npm, and a browser with WebGL2. The current verification environment uses Node.js 25.

From the repository root:

```sh
npm install
npm run --silent scene -- preview --input scenes/winter-reference.scene.json
```

Open the URL printed by the command. This loads the current winter visual example. Use **Window view**, **Courtyard**, and **Overview** to explore it. Stop the preview session with Ctrl+C.

`npm run dev` starts the original courtyard compatibility scene. Use an explicit `scene preview --input ...` command to choose another authored world.

### Walk through Night Dispatch

Run `npm run engine` from the workspace root and open `/dispatch.html` on the printed host. Click **Enter station**. Move with WASD, look with the mouse or arrow keys, hold Shift to run or C to crouch, and press L for the inspection lamp. The dispatch door opens as you approach the platform.

Press F to review the actor pose library at the staff mirror. **Field equipment** switches the raised collar, coat panels, boots, protective pads and accessories on the same rig. **Return to shift** resumes walking.

## Play a story short

```sh
npm run dev
```

Open `/story.html` on the printed host. It plays the built-in `street-demo` example from `examples/stories/`. The player shows a 9:16 frame, its beat list, and a timeline. Space plays and pauses; arrow keys step one second; comma and period step one frame; **H** hides everything except the frame for screen recording; **Free camera** detaches the camera to inspect the set. URL options: `story=<id>`, `t=<seconds>`, `autoplay=1`, `captions=1`, `clean=1`.

Other projects use the player as a module:

```js
import { mountStoryPlayer } from 'hoff-engine/story';
mountStoryPlayer({ fallback: 'my-story', load: async (id) => (await import(`./stories/${id}.js`)).default });
```

Locations live in `src/story/locations/`; actors and props in `src/story/`. The [story mode plan](docs/implementation-plans/story-mode.md) describes the story format.

## Generate characters

`hoff-engine/actors` builds a rigged Three.js character independently of the story player. An ID supplies the default appearance seed. Set `appearance.seed` to share an identity across different IDs. Each optional choice overrides one seeded feature.

```js
import { createActor, applyPose } from 'hoff-engine/actors';

const actor = createActor({
  id: 'mechanic',
  appearance: { seed: 'night-shift', build: 'heavy', face: 'lined', outfit: 'workshirt' },
  top: '#73878c',
  hair: 'short',
});
await actor.ready;
scene.add(actor.root);
applyPose(actor, { from: 'stand', to: 'walk', blend: 1, phase: stridePhase, time: seconds });
// Call actor.dispose() when removing this character permanently.
```

| Appearance field | Available cuts or shapes |
| --- | --- |
| `build` | `lean`, `regular`, `athletic`, `heavy` |
| `face` | `angular`, `lined`, `round`, `sculpted`, `oval`, `tapered` |
| `outfit` | `tee`, `hoodie`, `workshirt`, `jacket` |

The same fields work in a story's `cast`. Existing `skin`, `top`, `bottom`, `shoes`, `hairColor` and `style` fields control colors and accessories. Hair options include `short`, `buzz`, `ponytail`, `dreads` and `bald`. A face selects a head shape and its matching texture. The build changes the chest, waist, shoulders and limbs. Each outfit supplies its own cut and diffuse texture. Faces, hair, clothes and footwear share one bundled texture atlas across characters (`src/actors/textures/pedestrians.png`). A `jacket` is a tailored suit: plain suiting wool on the body and sleeves (from ambientCG Fabric031, CC0), lapels, a shirt front with collar and cuffs, and a tie when `style.tie` is set. The garment tiles keep their printed detail on the front only; sides and back are plain cloth.

## Run autonomous deliveries

```sh
npm run --silent scene -- preview --input scenes/simulation/compact.scene.json --scenario scenes/simulation/compact.scenario.json --run-id hoff-demo
```

Open the printed URL and click **Start simulation**. Couriers pick up parcels, walk between outdoor entrance stations, and complete deliveries. **Pause simulation** freezes logical time; **Step simulation** advances a paused simulation by a tick. **Courtyard** selects a ground-level view.

The camera remains usable while simulation is running or paused. **Pause snow** and Space control snowfall separately. See the [simulation guide](docs/simulation.md) for headless execution, inspection, checkpoints, and continuation.

## Build with an agent

Give a coding agent the repository and [AGENTS.md](AGENTS.md). The [agent guide](docs/agent-guide.md) provides the discover, construct, inspect, edit, and render workflow.

Start with discovery:

```sh
npm run --silent scene -- catalog
npm run --silent scene -- describe --template compact-courtyard --version 1
npm run --silent scene -- describe --type residential.apartment-block --version 1
npm run --silent scene -- describe --scenario courtyard-deliveries --version 1
```

Assemble a scene from a checked-in request and save it to a fresh output path:

```sh
npm run --silent scene -- assemble --request scenes/examples/compact.request.json --output my-courtyard.scene.json
npm run --silent scene -- validate --input my-courtyard.scene.json
npm run --silent scene -- preview --input my-courtyard.scene.json
```

The catalog supplies accepted parameters, defaults, units, versions, and limits. Expanded scenes contain individually addressable objects. The [construction library](docs/construction-library.md) defines placement, entrances, anchors, and static connections; the [CLI reference](docs/scene-cli.md) documents commands and output handling.

Scene JSON stores the authored world. Scenario JSON describes initial actors and activity rules. Checkpoints store progressed simulation state. Browser APIs expose these responsibilities through `window.world` and `window.simulation`.

## Examples

| Example | Files |
| --- | --- |
| Winter visual reference | [Scene](scenes/winter-reference.scene.json) |
| Compact courtyard | [Request](scenes/examples/compact.request.json), [scene](scenes/examples/compact.scene.json), [winter profile example](scenes/examples/compact.visual.scene.json) |
| Linear courtyard | [Request](scenes/examples/linear.request.json), [scene](scenes/examples/linear.scene.json), [winter profile example](scenes/examples/linear.visual.scene.json) |
| Compact deliveries | [Scene](scenes/simulation/compact.scene.json), [scenario](scenes/simulation/compact.scenario.json) |
| Linear deliveries | [Scene](scenes/simulation/linear.scene.json), [scenario](scenes/simulation/linear.scenario.json) |

Camera controls: drag to orbit, right-drag to pan, scroll to zoom, WASD to move, Q/E to change height, and Shift to move faster.

## Development status

Hoff Engine is a local development preview. Its current construction library and autonomous scenario focus on residential courtyards. Visual refinement remains under review.

Event replay, activity-following cameras, and built-in MP4 export are specified in the [Phase 5 plan](docs/implementation-plans/phase-5.md). Distribution packaging and real-world/geospatial inputs are later roadmap work. Live broadcasting uses external tools such as OBS to capture the running viewport.

Current implementation status is tracked in the [implementation plans](docs/implementation-plans/README.md). The [independent review corrections](docs/verification/independent-review-2026-11-09/fixes.md) record the latest reproduced defects, fixes, and verification evidence.

## Documentation

- [Agent workflow](docs/agent-guide.md)
- [Construction library](docs/construction-library.md)
- [Scene format](docs/scene-format.md)
- [World API](docs/world-api.md)
- [Visual and simulation CLI](docs/scene-cli.md)
- [Simulation and checkpoints](docs/simulation.md)
- [Project master plan](docs/master-plan.md)

## Build and verify

```sh
npm run build
npm run preview
```

For automated browser capture and verification, install Playwright Chromium:

```sh
npx playwright install chromium
npm run validate:scenes
npm test
npm run test:cli
npm run test:browser
npm run test:visual
```

Node tests cover model and integration behavior. CLI tests exercise public process workflows. Playwright checks actual WebGL, controls, failure handling, and captured views. Visual comparisons use matched browser/GPU and viewport settings; detailed results and execution environments are recorded under [verification](docs/verification/).
