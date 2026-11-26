# Phase 4 implementation and verification

Status: implemented and verified within the [frozen outdoor-delivery contract](contracts.md). [Requirement traceability](traceability.md) covers the complete implementation plan. Phase 3 retains its separate pending user visual acceptance.

## Completed requirements

- A: strict versioned scenario/checkpoint schemas, exact actor/activity discovery, canonical binding, resource contracts and independent authored fixtures.
- B: headless fixed ticks, serialized controls, separate seeded streams, atomic/cancellable manual advances, bounded events, fault inspection and coordinated world pinning.
- C: swept-footprint support/obstruction checks, world-meter movement, zero-length connector handling, terminal capacity per connected component, geometric conflict reservations, timed parcel ownership, finite objectives and autonomous repeat.
- D: procedural winter couriers, walking/crouching/carrying poses, stable actor/part/parcel ownership, borrowed visual materials, actual shader gates, separate browser clocks and interpolation diagnostics.
- E: complete checkpoints, semantic/digest validation, fresh-process continuation, CLI validation/run/inspection/preview/capture and safe bundle publication.
- F: model/browser acceptance on independent layouts, repeat/capacity workloads, inherited compatibility checks and agent inspection of actual frames.

In-scope partial implementations: none. Deferred scope follows the plan: general physics/navmesh/crowds, usable interiors/doors, arbitrary live world editing, distributed services, historical replay/seeking and video/streaming production. Resource observations describe the tested inputs and recorded environment; broader performance and cross-platform bitwise claims retain their separate scope.

## Validation results

| Check | Result | Evidence |
| --- | --- | --- |
| Full Node suites | 91 passed | [Node output](final-node.txt) |
| Full CLI suites | 16 passed | [CLI output](final-cli.txt) |
| Full browser suites | 32 passed | [Browser output](final-browser.txt), [structured results](final-browser.json) |
| Fixed legacy visual comparisons | All compared views pass the inherited tolerance | [Output](final-visual.txt), [metrics](final-visual-metrics.json) |
| Current production build | Passed, with Vite's chunk-size advisory | [Build output](completed-build.txt) |
| Closure regression probes | 5 passed | [Focused output](closure-recheck.txt) |

The complete compatibility run occurred once after the main implementation. Closure review then corrected current-owner inspection, inherited JavaScript terminal names and component-level initial capacity. The focused probes cover those changes and checkpoint continuation. Current-build captures and the production build followed those corrections. The final HUD exposes completed round status and disables completed-round start/step controls; its actual completed-state capture is linked below. Broad suites were not repeated after these bounded corrections.

## Public scenario and persistence evidence

[Acceptance commands](acceptance.json) record public validation, simulate, inspect, fresh-process continuation and actual browser capture. Each independent layout has branches saved during timed interaction/contention, travel and delivery. Restored and uninterrupted branches compare full authoritative state digests, including retained events and PRNG progression, at matching later ticks.

| Layout | Finite ending tick | Credited deliveries | Completed rounds |
| --- | --- | --- | --- |
| Compact | 1376 | 3 | 1 |
| Linear | 1553 | 3 | 1 |

Inputs and all exact commands are retained under the fresh acceptance directory referenced by acceptance.json. The same courier/activity/scenario family drives both layouts. Engine logic follows authored semantic references.

Actual browser evidence:

- [Current reviewed compact frame](reviewed-frames/frame-0.png) and [manifest](reviewed-frames/manifest.json): all views show paused authoritative tick 70.
- [Linear frame](final-linear-frames/frame-0.png) and [manifest](final-linear-frames/manifest.json): the independent arrangement at the same explicit tick.
- [Completed finite round](completed-frames/frame-0.png) and [manifest](completed-frames/manifest.json): paused restoration of the completed round at tick 1376, idle courier and delivery counter.
- [Timed handoff pose](courier-handoff.png), [drawn pose records](browser-motion.json): crouching, walking limb rotation, carrying parcel ownership and exact drawn ticks.

The browser acceptance case runs repeating activity under the real-time driver while changing cameras, observes subsequent completed rounds, then tests hidden-tab suspension. Another case compares Node authoritative state with Chromium state under different frame schedules. Shader fault cases independently cover canvas, render-target and shadow variants, preserve the prior checkpoint and permit corrected restore.

## Resource and numerical evidence

[Capacity measurements](capacity-resources.json) record Node v25.2.1 on darwin arm64, Apple M1, exact measurement-source digest, memory, preparation cost, tick cost, checkpoint size and per-actor delivery credit. The bounded repeat workload uses 4 actors, 8 stations, 128 graph nodes, 256 links and 56 directed routes over 12000 ticks. Observed maxima are 4 jobs, 3 concurrent complete-trip reservations and 1024 retained events. All actors receive delivery credit; the recorded run completes 33 rounds and 269 deliveries. These are observed results for that workload.

[Browser capacity evidence](browser-capacity-resources.json) records 4 actors and 44 owned dynamic geometry parts rendered through the shared visual system. Actual capture manifests identify Chromium, WebGL and ANGLE Metal on Apple M1. Dynamic preparation owns its geometry and temporary shadow resources, borrows static materials, and preserves static generation identities. Repeated restore/unload checks retain bounded resource counts and the viewer's existing animation loop.

The measurement source digest identifies the full-run snapshot. Later closure changes are recorded separately in [closure provenance](closure-provenance.json). They preserve normal-fixture transition behavior and add own-property lookup, current observation and connected-component validation. Their focused regressions and final current-build capture/build are listed above. Resource ceilings remain enforced in schemas, navigation, fixed geometry construction and cooperative tick chunks.

## Closure self-review

Reviewed authoritative state ownership, queue ordering, stale controls, world pin acquisition after pending edits, late preparation cleanup, cancelled staging, single parcel ownership/credit, full-trip reservations and release, terminal separation, crossed/adjacent routes, support coverage, exact arrival, composite arithmetic, bounded history and PRNG continuation. Dynamic geometry is checked against its certified footprint/height before GPU use, and actual shader failures reject activation. File publication reuses inherited rollback/ownership paths verified by CLI suites.

Inspection distinguishes saved last-attempt blockers from currently owned resources. Connected components with actors require vacant reachable terminal capacity before preparation. Arbitrary inherited JavaScript property names remain inert terminal IDs. Round completion is observable in state, counters, events and the current captured HUD.

Automation provenance: Node, CLI, Playwright and scripts/verify-simulation.js execute scripted cases through public operations. Agent provenance: Codex authored the changes and inspected compact/linear travel, crouched handoff and completed-round PNG evidence in this session. This record preserves Phase 3's separate visual acceptance status.
