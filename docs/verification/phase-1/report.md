# Phase 1 verification report

Implemented outcome: the full courtyard is authored in a validated scene document and edited through the same public runtime used by browser tooling. [Traceability](traceability.md) maps every in-scope requirement to implementation, adversarial verification, and evidence. The independent review established gaps F1–F3 in the original completion claim. The implementation now includes resource-bounded integer construction, validation of the linked canvas shader variant, and an explicit environment shader-arithmetic envelope. Executed correction evidence is recorded in [review fixes](review-fixes.md), alongside the unchanged [independent review](independent-review.md).

## Executed verification

- `npm test`: model and rendering integration tests, including invalid data, hierarchy, command batches, deterministic generation, ownership, generator failure, resource cleanup, atomic publication, queue recovery, cancellation, and bounded asynchronous waiting. Evidence: [Node results](node-results.txt).
- `npm run test:browser`: actual WebGL and viewer checks, including broken GLSL rejection, valid retry, presentation preservation, repeated load/restart, keyboard controls, mobile resize, transformed exclusions, and invalid initial load recovery. Evidence: [browser results](browser-results.json).
- `npm run validate:scenes`: both authored fixtures validate.
- `npm run test:visual`: matched fixed-time migration comparisons. Evidence: [visual metrics](visual-metrics.json), [visual command results](visual-results.txt), [baseline frames](baseline/), and [migrated frames](migrated/).
- `npm run build`: production compilation. Evidence: [build output](build-results.txt). Vite reports its bundle-size advisory; code splitting is a follow-up optimization.

## Public acceptance exercise

The browser exercise loads the full fixture, inspects `north-right`, changes its position, rotation, and floor count, verifies the unrelated tree's local digest, removes `bench-001`, exports, restarts on the same viewer, and loads the edited authored document. A subsequent invalid floor-count change preserves revision and authored state. The integration suite performs the equivalent public path on the minimal fixture and additionally repairs dependent references in an ordered removal batch. Evidence: [acceptance observations](acceptance.json).

## Migration inventory and visual review

The authored courtyard contains 186 individually owned objects across 14 definition types: 8 buildings, a child window room, terrain, 11 paths, 65 parking hoops/rail sections, 2 shelters, 8 benches, 6 vehicles, 37 trees, 24 snow banks, a playground assembly, 6 drying-rack structures, 15 lamps, and snowfall. These quantities are measured from the captured prototype inventory and migrated fixture. The original swing and sandbox remain one placed assembly, matching the plan's assembly boundary.

The baseline snapshot records resolved placement inputs, generator-entry uint32 RNG states, weather seed, environment constants, camera presets, and rendering statistics. Its only presentation instrumentation holds snowfall at time zero, pauses playback, exposes review views, and renders on demand for capture. The migration fixture uses captured seeds for existing internal variation. Environment constants retain their original values.

Visual review covered the window, ground exploration, overview, rear facades, side facades, and window from outside. The paired images preserve layout, facade details, branching silhouettes, material scale, window pose, lighting, fog, and snow. The frozen prototype already contains the floating-looking exterior room trim, dark sheltered facades, and dense overview snow; these are retained visual limitations. No deliberate styling difference was introduced.

Controlled capture environment: Chromium from the locked Playwright dependency, macOS arm64, Apple M1 through ANGLE Metal, viewport 640 by 400, pixel ratio 1, authored seeds, paused weather at elapsed zero. Captures and pixel metrics are platform-specific. The reviewed tolerance permits at most eight channel levels of difference per pixel; every captured pixel passes. Mean channel differences below are measured on the 0–255 channel scale and arise from local-coordinate floating-point rounding. Difference images are saved beside migrated images.

| View | Draw calls, baseline / migrated | Triangles, baseline / migrated | Mean absolute channel difference |
| --- | --- | --- | --- |
| window | 78 / 78 | 801170 / 801170 | 0.00001172 |
| ground | 67 / 67 | 801038 / 801038 | 0.00002995 |
| overview | 90 / 90 | 801194 / 801194 | 0.00015104 |
| rear-review | 66 / 66 | 801146 / 801146 | 0.00004167 |
| side-review | 85 / 85 | 801184 / 801184 | 0.00010286 |
| window-outside | 41 / 41 | 720224 / 720224 | 0.00000000 |

Instanced part count remains 42641 before edits. Window and ground baseline GPU geometry counts are 20, compared with 23 after migration, because candidate validation prepares every renderable before publication. Once the overview has visited those original buffers, both runtimes report 23. This is a preparation coverage difference; the per-view draw and triangle counts match. Evidence: [baseline render statistics](baseline/render-stats.json) and [migrated render statistics](render-stats.json).

## Responsiveness and lifecycle

Measured startup to first rendered world was 657.4 milliseconds for the frozen prototype and 2275.4 milliseconds for the managed runtime. These are individual observations in the same capture environment; the managed load includes validation, ownership/digest construction, and offscreen shader preflight.

The measured full-courtyard edit took 979.1 milliseconds in the browser acceptance run. That command moves and rotates `north-right`, adds a floor, and removes a bench through a full detached rebuild and offscreen shader check. The observer, paused state, and elapsed weather value remain identical across the edit. This is an observed sample on the recorded environment, with no frame-rate or latency promise. The full rebuild visibly occupies the main thread during preparation; reducing that editing pause is a measured follow-up optimization.

Resource verification includes actual generated geometries, materials, textures, instanced meshes, lights, and light shadows. Each old-generation allocation is disposed once, failed candidate resources are released, active resources remain alive, and repeated disposal is harmless. Three.js sprites use a shared library geometry internally; lamp generation explicitly clones it per generation, preserving the local sharing contract. Cleanup callbacks observe the newly published viewer and model together. Shader preflight compiles with the default framebuffer selected and checks actual program link status for the canvas tone-mapping/output configuration. It then uses the renderer's `debug.onShaderError` callback for a detached offscreen draw, covering that variant and shadow passes. This corrects the independent review's conditional tone-mapping shader reproduction.

## Self-review and remaining boundaries

The self-review checked command identity bypasses, stale render locations, partial command delivery, non-finite GPU values, mutable snapshots, cross-generation sprite sharing, cleanup ordering, late publication, and blocked mutation queues. Regression tests cover the discovered sprite-sharing and publication-cleanup cases, oversized shelter rejection and direct generator termination, a TONE_MAPPING-conditional shader error, and actual finite GPU uniforms at the environment support bounds. A uint32 LCG and stable per-object seed derivation provide construction repeatability. Simulation replay remains a later phase.

The shipped definition construction and WebGL shader checks run synchronously. The configured asynchronous preparation/publication deadline cancels waiting operations and rejects late publication; the JavaScript thread must return from synchronous work before cancellation can execute. Node construction uses a minimal data texture for lamp glow because canvas belongs to the browser; browser rendering uses the original procedural canvas gradient and is covered by visual comparison.

Deferred work retains the original scope: construction interiors and entrances, simulation/navigation/replay, visual editor/picking/undo, remote protocols, broad asset catalogs, incremental GPU compaction, recording, and streaming. Source contracts are documented in [Scene format](../../scene-format.md) and [World API](../../world-api.md).
