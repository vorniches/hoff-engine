# Phase 3 implementation and verification report

Status: technical candidate implemented and verified. Explicit user visual acceptance and promotion of accepted regression frames remain pending. The phase remains open at that decision gate. Date: 2026-11-08.

The engine now supports exact-version visual profile discovery, scene schema version 2, explicit legacy migration, authored partial overrides, atomic visual replacement, metric shared materials, coherent lighting/sky/fog/display, profile-driven snowfall and full capture provenance. The separate reference courtyard and independent compact/linear examples use winter-courtyard@1. The [review gallery](review.html) presents actual before/after and spatial frames. [Traceability](traceability.md) records complete technical requirements and the visual acceptance dependencies separately.

## Completed technical behavior

Profiles resolve strict detached contracts sourced from their schemas/defaults. Version 2 persists a single visual record. Recursive record overrides and complete array replacement preserve authored intent; complete visual replacement with an omitted override resets it. Version 1 retains its environment contract and original rendering path. Migration produces a detached version 2 legacy-profile candidate with preserved identity, hierarchy, seeds, parameters, views, anchors and graph results. Selecting the winter profile is a separate explicit edit.

Public runtime/browser and CLI operations discover, migrate, edit, inspect, reset, export/reload, preview and capture the same model. Candidate preparation owns its resources and validates visible canvas, offscreen and shadow shader variants. Invalid versions, values, incompatible commands, unsupported live camera state, resource pressure, shader faults and failed capture replacement preserve committed state/artifacts. Corrected retries run through the same public paths.

Winter materials use owner-oriented metric frames for instanced and standalone geometry. Appearance hashing has its own documented identity stream. Shader cache identities include compile-time families; parameter edits update uniforms. Structural digests exclude render-only metric attributes and preserve local geometry through movement, reordering and appearance edits. Family-specific footprint filtering attenuates fine detail at the sampling boundary. GPU part inversion, sampling coordinates, camera inputs, light/particle allocations and shadow coverage have enforced support bounds.

Standard materials, room materials, the new sky, snowfall, glow and pools use the documented linear working/display pipeline. Directional shadow coverage derives from authored envelopes and reports its actual precision. Local point-light count is bounded. Snowfall preserves its allocation and construction seed stream while using projection-aware size, supported hardware point limits and profile appearance. Room exclusions and weather-local observation survive transformed/edited assemblies. Transient diagnostic modes are explicit in provenance and restore after capture.

Version 2 path shoulders, organic banks, bench caps and shelter caps are separate exact definition versions. Path support planes and anchors remain coherent; close views accompany supporting-plane, normal and envelope assertions. Existing building and template versions preserve their original structure. The reference retains complete side/rear geometry and authored observation-room/view relationships. Separate compact and linear visual scenes demonstrate profile transfer through public tools.

Fully technically verified requirements: P3-R01 through P3-R11, P3-R14, P3-R16, P3-R18, and P3-R20 through P3-R29. The visual subjects in P3-R12, R13, R15, R17 and R19 are implemented and developer-reviewed; their user quality decision remains pending. P3-R30 is partial until that decision and approval of the regression set. No remaining in-scope engine behavior is a scaffold.

## Executed evidence

| Check | Result and provenance |
| --- | --- |
| Full Node suite | 67 passed, [node-results.txt](node-results.txt) |
| Final focused visual Node cases after filtering/metadata refinement | 13 passed, [final-visual-node-results.txt](final-visual-node-results.txt) |
| CLI process suite | 13 passed, [cli-results.txt](cli-results.txt) |
| Actual browser suite | 21 passed, [all-browser-log.txt](all-browser-log.txt), [structured results](all-browser-results.json) |
| Original fixed-view compatibility | Passed original tolerance, [visual-results.txt](visual-results.txt), [legacy metrics](legacy-visual-metrics.json); output redirected into this phase to preserve historical artifacts |
| Explicit migration rendering | Legacy source and migrated legacy frames are pixel-identical in the recorded comparisons, [reproducibility.json](reproducibility.json) |
| Candidate repeat and fresh export/reload rendering | Matched window, ground and oblique frames are pixel-identical on the recorded graphics environment, [reproducibility-results.txt](reproducibility-results.txt) |
| Fresh model reconstruction | Objects, effective profile, semantics, local digests and routes match, [reload-resource-evidence.json](reload-resource-evidence.json) |
| Scene validation and build | Passed, [scene-validation-results.txt](scene-validation-results.txt), [build-results.txt](build-results.txt); the existing bundle-size advisory remains |

Negative coverage includes profile/type/schema mismatches, conflicting visual/environment records, unknown controls and role bindings, invalid override arrays and reset behavior, excessive controls, unsupported camera poses, unrenderable tiny GPU parts, unsupported shadow extent/hardware, aggregate instance/vertex/light pressure, canvas-only/target-only/shadow-only shader faults, missing capture views, source overwrite refusal, failed output replacement, cancellation, timeout, port ownership and publication rollback. These checks use actual runtime/CLI/browser boundaries. Original compatibility suites retain their original guarantees, with unsupported-version probes moved to versions that remain unsupported after the new definitions.

The additional [controlled color fixture](browser/color-pipeline.json) verifies identical actual canvas output for the shared material, sky and snowfall fragment pipeline against a standard material reference. [Targeted execution](color-pipeline-log.txt) passed. [Live-preview evidence](live-preview.json) verifies the running candidate and every gallery image.

## Captures and resource measurements

[Capture commands](capture-commands.json) record exact process arguments, successful exits and measured elapsed times with automation provenance. The review-* bundles are the presented candidate. Other first/final/candidate bundles are preserved development iterations with their actual effective snapshots. [Canvas measurements](canvas-resource-measurements.json) record view-specific draw calls, triangles, programs, textures, instances, particles, active lights, resource ownership and shadow precision. [Numeric analysis](numeric-resources.md) explains the support contracts and arithmetic; [reload measurements](reload-resource-evidence.json) include supported maximum template workloads.

The recorded graphics environment is Apple M1 through ANGLE Metal and WebGL2, with exact browser/vendor/capability strings in every manifest. A candidate capture includes exact profile selection, authored/effective configuration and digest, definition versions, camera, viewport/pixel ratio, fixed time, completed draw count, diagnostic modes and actual display/shadow settings. Pixel repeatability is established for this recorded environment. New hardware requires its own measured comparison evidence.

Repeated profile resolution reuses immutable internal schemas, with a regression that bounds validator compilation across repeated inspection. Effective generation visual inputs are frozen against generator mutation. Public diagnostics return detached copies.

The lifecycle probe resolved an apparent retained texture to Three.js's shared code-defined DFG LUT. Generation glow and shadow resources are released. Stable repeated resource counts and actual owned context loss at viewer shutdown are verified in [lifecycle evidence](browser/resource-lifecycle.json). The renderer cache has separate ownership and recorded dimensions. No downloaded bitmap, photographic environment map or AI bitmap asset was introduced.

The concurrent-session exercise exposed Vite client sockets using a shared default port even with HMR disabled. Owned tooling sessions now bind the client socket to their own HTTP listener and disable source watching. Shutdown closes the owned Vite socket before its HTTP listener. The failed capture preserved the existing complete bundle; hmr-failure.json records the observed failure. The new CLI case verifies two active sessions, browser-connected shutdown and survival of the other session. Corrected review capture retries use the same public boundary.

## Closure audit and remaining decision

The final audit checked split authored/effective state, implicit version substitution, duplicate renderer settings, inert controls, cache identities, metric attributes in structural hashes, owner transforms, path/entrance support, GPU arithmetic, supported live poses, enabled shader failures, temporary targets, diagnostic restoration, cancellation, resource ownership and artifact promotion. Historical scene/verification inputs remain preserved. Actual scene/profile/source digests are recorded in [candidate-state.json](candidate-state.json).

The [developer spatial review](spatial-review.md) maps the reference observations to current frames and records the scope of local illumination, observation-room geometry and inferred dimensions. The [acceptance record](visual-acceptance.md) awaits the user's decision on the presented running or captured result. Accepted frames will become the approved new regression set after that decision. Existing compatibility baselines keep their original role.

Deferred scope remains the plan's simulation, gameplay, replay, recording/streaming product, general interior lighting/refraction, broad architectural settings, remote services and imported imagery. The technical candidate introduces no completion-time or frame-rate promise. Synchronous construction and graphics driver work retain the existing execution boundary; authored loops, resources and asynchronous tooling waits have explicit bounds.
