# Agent authoring workflow

Use the project-local tools from the repository root. The tested setup uses Node 25, the locked npm dependencies, and Playwright Chromium. Vite requires a Node release compatible with its installed package; use the tested Node version for these examples.

```sh
npm install
npx playwright install chromium
npm run --silent scene -- catalog
npm run --silent scene -- describe --type residential.apartment-block --version 1
npm run --silent scene -- describe --template compact-courtyard --version 1
```

Read the exact returned schema and defaults before constructing a request. [Construction library](construction-library.md) explains anchors, envelopes, connections, and replacement. [CLI reference](scene-cli.md) defines flags, output envelopes, artifact policy, and lifecycle. [World API](world-api.md) and [scene format](scene-format.md) define the publication and persistence boundary.

## A different courtyard

The request in `scenes/examples/compact.request.json` creates a three-building compact court. The independent `linear.request.json` creates a two-building linear court with different dimensions and props. Expanded example scene files and capture requests are checked in. To author a new result, copy a request, choose an explicit namespace and uint32 seed, then set supported configuration values. Output to a new path:

```sh
node scripts/scene.js assemble --request scenes/examples/compact.request.json --output /tmp/my-courtyard.scene.json
node scripts/scene.js validate --input /tmp/my-courtyard.scene.json
node scripts/scene.js inspect --input /tmp/my-courtyard.scene.json --id compact:north
```

Use a fresh output path or explicit `--overwrite`. Inspect output contains normalized configuration and derived structural semantics. Floor records, entrance approach/landing/door anchors, named attachment frames, and envelopes come from the same layout consumed by geometry.

Write a route request file:

```json
{"networkId":"compact:connections","from":"north.entrance-0","to":"east.entrance-2"}
```

```sh
node scripts/scene.js route --input /tmp/my-courtyard.scene.json --request /tmp/route.json
node scripts/scene.js preview --input /tmp/my-courtyard.scene.json
```

Open the printed preview URL. Stop that owned session with SIGINT or SIGTERM. Existing development sessions stay running. Alternatively capture actual rendered review evidence:

```sh
node scripts/scene.js capture --input /tmp/my-courtyard.scene.json --request scenes/examples/capture.request.json --output /tmp/my-courtyard-frames
```

The capture request explicitly names saved/supplied cameras, weather time and viewport. Inspect the PNG frames and manifest. `model-only` validation and `browser-render` capture provide distinct evidence. Use `--replace` only when intentionally replacing an artifact bundle.

## Targeted edits and repair

`edit` accepts a JSON array of Phase 1 commands and exports a new authored scene. For example, update floors using a full replacement params record:

```json
[{"op":"update","id":"compact:north","changes":{"params":{"width":40,"depth":12,"floors":6}}}]
```

Moving a connected building requires repairing affected paths/links in the same batch. In this compact example, moving the north building two meters farther north moves each entrance approach by the same offset. Its `path-north.entrance-*` branches can retain their inner ends by moving their centers one meter north and increasing width by two meters. Read each actual path transform/params from inspection, calculate those replacements, and submit building and branch updates together. The candidate graph verifies endpoint coincidence before publication. Other buildings and props retain their IDs, seeds and local details.

For richer authoring use the documented `WorldRuntime` module in a local script. `expandTemplate` provides a resolved dry run; `applyConstruction` checks its revision inside the mutation queue. `placeAtAnchor` computes a transform using explicit offset and parent space. Structural edits require explicit re-placement when the source anchor moves. Existing assemblies require `policy:'replace'`, which replaces manual descendants as documented; inspect affected IDs before applying.

Export/reload uses ordinary scene JSON. Re-run validation, inspection, routes, and capture in a fresh process to verify reconstruction. New construction definitions are added through family modules and registry metadata, as documented in the construction library.

## Common repairs

| Diagnostic | Repair |
| --- | --- |
| `INVALID_PARAMS` | Read the exact schema; provide finite values within declared bounds and full replacement parameters |
| `INVALID_LAYOUT` | Enlarge court dimensions or reduce prop counts; generated envelopes and ground footprints must fit |
| `MISSING_ANCHOR` | Use inspection to choose an existing semantic anchor, or repair/remove dependent network nodes in the same edit |
| `CONNECTION_GAP` | Align referenced endpoints in world space or repair the actual supporting path geometry |
| `UNSUPPORTED_CONNECTION` | Use a horizontal upward-facing path for this static graph |
| `ASSEMBLY_EXISTS` | Choose a fresh namespace or explicitly request complete replacement |
| `STALE_REVISION` | Inspect current state and expand a fresh dry run |
| `OUTPUT_EXISTS` / filesystem `EEXIST` | Choose a fresh output path or explicitly authorize the corresponding overwrite/replace policy |
| `BUILD_FAILED` / `RENDER_FAILED` | Read shader/browser diagnostics, correct the candidate, then retry against the preserved valid world |

Disconnected graph components are valid. A cross-component static route returns `unreachable`. Simulation applies the additional clearance, occupancy and lifecycle contract in [the simulation guide](simulation.md). Door passage, general physics and arbitrary replay retain their later scope.

## Acceptance records

For a fresh-context authoring exercise, record the actor, task, request files, exact commands and exit results, corrected failures, expanded scene files, routes, captures, and manifest diagnostics in `docs/verification/phase-2/`. An actual agent run is identified as agent evidence. Scripted suites are labeled automation evidence. Successful ordinary authoring uses these public tools and requires no engine source edits.

## Shared appearance

Discover `scene catalog` and `scene describe --visual-profile winter-courtyard --version 1`. Preserve an existing version 1 input and explicitly migrate to a fresh output before applying a `replaceVisual` command through `edit`. Read the returned role schemas before choosing controls. `inspect --visual --input FILE` separates authored overrides from effective defaults and records the committed revision.

`scenes/winter-reference.scene.json`, `scenes/examples/compact.visual.scene.json` and `scenes/examples/linear.visual.scene.json` use the same exact winter profile. The original scenes remain legacy fixtures. Preview and capture either format through the existing tools. Use transient diagnostic capture settings to compare base color, illumination, fog and weather. Every frame records their actual state. Export/reload preserves visual selection and structural identities; resetting an override uses complete visual replacement with that field omitted.

## Autonomous deliveries

Follow [the simulation workflow](simulation.md) to discover exact courier/activity contracts, validate a scene/scenario pair, preview paused, run bounded ticks, inspect jobs/reservations, save/restore checkpoints and capture one paused tick from several cameras. Compact and linear examples live in `scenes/simulation/`. Simulation has its own clock and pins the world until unload. Ordinary authoring continues through the existing public tools.
