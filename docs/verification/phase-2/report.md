# Phase 2 implementation and verification report

Outcome: implemented and verified within the Phase 2 scope. The managed world now exposes a reusable construction catalog, structural semantics and anchors, compact and linear composition expansion, explicit assembly replacement, static connections, a local authoring CLI, and actual browser preview/capture. [Traceability](traceability.md) and the [exact evidence index](requirement-evidence.json) cover P2-R01 through P2-R29. Partial in-scope implementations: none. Deferred features remain listed separately below.

## Implemented contracts

The registry resolves exact type/version pairs and exports detached descriptions of schemas, defaults, units, references, limits, examples, and supported semantics. Family modules retain the original generator behavior. Building geometry and reported floors/entrances use the shared structural layout. Other families expose verified placement/seating/light/observation frames and generated envelopes. Tests compare semantic door/step/floor positions against actual owned parts and test generated envelope coverage across the original inventory.

`WorldRuntime` and the browser bridge expose catalog, semantics, anchor placement, template expansion, revision-checked execution, and route queries. Discovery creates no render generation. Authored and structural inputs are protected against generator mutation, and returned snapshots remain detached. Normalization copies declared array defaults, preserving their registry source when callers mutate validation results.

Templates expand into ordinary owned objects under `assembly.group@1`. `network.connections@1` stores static declared connectivity inside scene format version 1. Expansion reports object and saved-view changes; optional repairs are included in the same resolved candidate. Default policy rejects existing assemblies. Explicit replacement includes manually edited members and manually added descendants, retains stable roles, and validates external references. Source revision is checked inside the serialized mutation path. Route results include actual resolved anchor geometry or explicit unreachable status.

The CLI uses JSON result envelopes, explicit file inputs/outputs, strict flags/versions, shared engine validation, and distinct model-only/browser-render labels. Authored files publish complete sibling staging content. Capture bundles stage all frames and the manifest, close owned browser/server resources, then publish. Existing bundles require explicit replacement; failed promotion restores the prior bundle. Publication cleanup diagnostics identify retained locks/backups when cleanup itself fails after a complete commit.

## Executed checks

| Check | Observed evidence |
| --- | --- |
| Node model and rendering integration: 51 passed | [node-results.txt](node-results.txt), including original Phase 1 and new construction cases |
| CLI process suite: 10 passed | [cli-results.txt](cli-results.txt), including atomic external-reference repair and actual browser cancellation |
| Actual browser suite: 13 passed | [browser-log.txt](browser-log.txt), [browser-results.json](browser-results.json) |
| Failed bundle promotion after backing up prior output | [publication-rollback-results.txt](publication-rollback-results.txt) |
| Original fixed-view compatibility | [visual-results.txt](visual-results.txt), [original/migrated pixel metrics](../phase-1/visual-metrics.json) |
| Production compilation | [build-results.txt](build-results.txt); Vite retains its bundle-size advisory |
| Scene validation | [compact](compact-validation.json), [linear](linear-validation.json), and the original courtyard/minimal fixtures |

Negative coverage includes unknown versions/flags, executable-looking data, invalid dimensions, anchor removal/kind mismatch, unsupported path orientation, off-surface links, excessive aggregate distance, cyclic/disconnected graphs, stale queued construction, manual-child replacement, failed shaders, browser console errors, missing browser executables, port conflicts, readiness timeout, and interruption after browser startup. A failed candidate preserves authored state and revision. Failed capture preserves prior frames and manifest. Tests check actual owned browser-process termination and reuse of its released server port while unrelated listeners remain alive.

## Fresh-context authoring acceptance

The observed actor `/root/phase2_acceptance` read the entry documentation and used public tools to author distinct compact and linear environments. Its [acceptance report](agent-acceptance/acceptance.md) links requests, exact command records, failures and corrected retries, expanded scenes, routes, fresh-process exports, unchanged authored records/local digests, and reviewed rendered frames.

The actor moved a connected building and changed its floor count, repaired its approach paths in one command batch, verified unrelated details, exercised invalid parameters/anchors and disconnected routes, and checked failed capture replacement preservation. Saved and supplied camera views were rendered at explicit weather time and viewport. Shader-fault injection and detailed lifecycle fault tests have automation provenance; the actor report explicitly preserves that distinction. This is observed authoring acceptance, while overall closure evidence also includes the automated suites above.

## Rendering and visual review

The example captures are actual browser results: [compact manifest](compact-frames/manifest.json), [linear manifest](linear-frames/manifest.json), [compact command](compact-capture.json), and [linear command](linear-capture.json). Manifests record actual scene/revision, selected and actual camera, fixed weather time, viewport, completed draws, statistics, and graphics/controller environment. The recorded renderer is ANGLE Metal on Apple M1, with WebGL 2 and the installed Playwright Chromium. Complete graphics strings are retained in the manifests.

Visual review covers the compact overview and entrance facade, the distinct linear arrangement, side/rear facades, pedestrian branches and junctions, props, and the actor's saved/supplied review frames. The original courtyard remains the separate compatibility fixture. Existing dark facades and dense snowfall retain the original profile; this phase introduces construction/workflow capability while preserving that visual baseline.

The final snowfall check found a coordinate-space defect: a weather owner transformed its local particle positions while receiving a world-space observer uniform. Weather now transforms the observer into owner-local coordinates using the generation's inverse world matrix. CPU assertions and actual uniforms from the currently rendered canvas program verify moved, rotated and scaled assemblies, including a later edit. Cached offscreen programs are excluded from that visible-uniform assertion. Saved views also validate their weather-local GPU coordinate range. The identity-transform original fixture retains its pixel comparison.

## Resource bounds and measured samples

[Resource measurements](resource-measurements.json) record default and supported maximum configurations. The measured maximum compact request expands to 55 objects, 60 nodes and 59 links; the maximum linear request expands to 46 objects, 40 nodes and 39 links. Guards permit at most 128 expanded objects, 512 nodes and 1024 links, retaining bounded room for authored additions. A deterministic 100-candidate placement grid either finds a valid position or returns `INVALID_LAYOUT`. Schemas and geometric checks reject unsupported dimension/clearance/prop combinations before rendering.

Input files are limited to regular JSON data of at most 8 MiB. Capture limits frames, viewport, review time and individual waits through the documented schemas. Server startup, browser launch, readiness, frame acquisition and cleanup are bounded. The server uses an owned loopback HTTP listener with Vite middleware, so port zero uses the OS-selected port and explicit port conflicts fail. Playwright's default process signal handlers are disabled for owned captures; the CLI controls cancellation and cleanup.

[Model measurements](model-responsiveness.json) label CPU-only load/edit samples and the exact scene inputs. [Resource measurements](resource-measurements.json) include expansion timings. The actor's command notebook records actual full capture durations and environment. These are observed samples during implementation; no latency, frame-rate or fixed completion-time promise is introduced.

## Self-review and scope boundaries

Closure self-review checked stale revisions, candidate/copy consistency, external references, semantic/geometry correspondence, hierarchy propagation, normalized-default aliasing, mutation of generator inputs, envelope underestimation, graph termination, file promotion rollback, actual canvas shader checking, exact review-camera state, and owned process cancellation. Corrective regressions cover the discovered bounds, weather coordinates, array-default alias, and Playwright signal-handling cases. The full matrix points to executed cases rather than nominal declarations.

Synchronous generation and WebGL driver calls retain the Phase 1 execution boundary; asynchronous waits have explicit deadlines and cancellation. Graphs describe static authored connectivity. Deferred work includes collision-aware navigation, character movement, usable interiors/opening doors, autonomous activities, simulation/replay, broad architectural settings/assets, geospatial imports, visual restyling/editor, remote or multi-user protocols, distribution packages, recording, and streaming.

Public contracts: [agent guide](../../agent-guide.md), [construction library](../../construction-library.md), [CLI](../../scene-cli.md), [world API](../../world-api.md), and [scene format](../../scene-format.md). The fresh-context actor evidence remains preserved independently of subsequent implementation-summary edits.
