# Phase 1 implementation traceability

Every R identifier is a test name prefix in the unit, integration, or browser suites. Each row carries the implementation boundary and the adversarial behavior that verification must catch. This document also covers the acceptance exercise and definition of done through R01–R27. Status changes require executed evidence in the verification report.

| ID | Requirement or invariant | Implementation location | Verification | Failure the test must catch | Status |
| --- | --- | --- | --- | --- | --- |
| R01 | Strict versioned scene and definition validation | Scene schema, validation, registry | Unit: valid fixtures and unsupported/unknown versions and fields | Invalid format silently accepted or fields silently discarded | complete |
| R02 | Safe, finite, type-correct parameters and views | Validation, definition schemas | Unit: malformed tuples, non-finite programmatic values, invalid dimensions, coincident camera target | NaN matrices, unusable geometry, or coerced input entering runtime | complete |
| R03 | Stable unique IDs and immutable snapshots | World store | Unit: duplicate IDs, identity-safe keys, caller mutation of returned snapshots | Object collision or external mutation of committed state | complete |
| R04 | Correct parent references and hierarchy composition | World transforms, validation | Unit: nested translation, rotation, scale; missing/self/cyclic parents | Incorrect child pose or unbounded hierarchy traversal | complete |
| R05 | Typed references and valid saved-view references | Registry, validation | Unit: missing/wrong-type references, missing initial view | Weather or camera binding to an incompatible or absent object | complete |
| R06 | Documented create and update semantics | Commands, world store | Unit: create, transform/parameter replacement, rejected identity changes | Partial parameter merges or unnoticed identity replacement | complete |
| R07 | Explicit removal and reparent behavior | Commands, validation | Unit: child rejection, cascade, surviving dependencies, repaired references in a batch | Orphans, dangling references, or unexpected pose policy | complete |
| R08 | Ordered command batches validate final state | Commands, runtime | Integration: dependent edits in a batch; invalid final candidate | Half-applied batch or rejection of valid final reference repair | complete |
| R09 | Authored state remains the single source of truth | Runtime, browser bridge | Integration: edit via public API, inspect, export, rebuild | Bridge or rendering holding conflicting mutable scene data | complete |
| R10 | Scene export and reload preserve normalized authored state | Serialization, registry | Unit/integration: normalization idempotence and round-trip equality | Lost seeds, parents, types, parameters, environment settings, or views | complete |
| R11 | Transient presentation state has defined load/edit behavior | Runtime, viewer | Browser: edits preserve camera/time/pause; replacement applies initial presentation state | Every edit resets the observer or exported scene contains elapsed playback | complete |
| R12 | Repeatable object-local generation | Random module, definitions | Unit/integration: reorder, unrelated removal/edit, fresh reload; compare part digests | Global RNG order reshuffling unrelated trees or facades | complete |
| R13 | Local parts compose with object and ancestor transforms | Render adapter, generators | Integration: nested object with mixed rotated parts and instance matrices | Baked world transforms applied twice or ignored on parent movement | complete |
| R14 | All instanced parts retain valid object ownership | Ownership, batching | Integration: inspect both mappings before/after rebuild and index reuse | Removed object's stale instance location resolving to another object | complete |
| R15 | Standalone resources follow their owner | Adapter, definition collectors | Integration/browser: move/delete lamp, room, terrain, vehicle, weather | Ghost lights, pools, sprites, tires, or room geometry left behind | complete |
| R16 | Invalid data and generation failures preserve the committed world | Runtime, adapter | Integration: inject validation and generator failures; compare revision, scene, active root | Semantic update committing before visual preparation succeeds | complete |
| R17 | Shader preparation failures block publication | Adapter, shader diagnostics | Browser: inject a broken candidate shader and retry a valid edit | Broken shader publishing a black or partial scene | complete |
| R18 | Complete world/render publication | Runtime, render adapter | Integration: staged preparation plus frame-boundary publication observation | Frame or public snapshot mixing candidate and previous world ownership | complete |
| R19 | Cleanup releases candidate and replaced resources exactly once | Resource collector, adapter | Integration: tracked allocations/disposals across success, failure, repeated edits | Leaks, double disposal, or active shared resource destruction | complete |
| R20 | Serialized mutations and disposal cancellation | Runtime | Integration: queued edits, rejected edit followed by valid edit, dispose during preparation | Out-of-order commits, stuck queue, or publication after disposal | complete |
| R21 | Single viewer lifecycle across scene replacement | Application, runtime | Browser: repeated loads, movement, pause, resize, dispose/restart integration | Duplicate listeners, animation loops, or repeated input handling | complete |
| R22 | Full prototype content is represented by authored objects | Scene fixture, definitions | Inventory test: owner coverage and object-type inventory; inspect each migrated category | Houses or props still hidden in a monolithic scene generator | complete |
| R23 | Room exclusion follows referenced world transforms | Room definition, weather adapter | Integration/browser: move/rotate/scale/reparent room; remove exclusion refs; wrong-type reference | Snow clipping at old hardcoded world coordinates or invalid zero-room shader | complete |
| R24 | Agent/developer can use the documented operation path | Runtime exports, bridge, API docs | Integration/browser: run the acceptance exercise exclusively through public operations | Working behavior accessible only through test-only or private mutations | complete |
| R25 | Migration preserves the intended existing visual configuration | Environment profile, fixtures, generators | Fixed-seed, fixed-weather-time baseline frames and spatial review | Accidental lighting changes, missing geometry, wrong window pose, or material-scale regression | complete |
| R26 | Courtyard remains operational under editing | Runtime, viewer | Browser: edit full courtyard; capture edit latency, render statistics, console errors, mobile resize | Edit hangs, unrecoverable UI, WebGL errors, or unusable viewport | complete |
| R27 | Errors support diagnosis and recovery | Validation, runtime, UI | Unit/browser: assert code/path/object context; invalid initial load followed by valid load | Generic failure with no actionable location or recovery path | complete |


Concrete test owners: `tests/unit/world.test.js` (R01–R07, R10, R12, R27); `tests/integration/runtime.test.js` (R08–R10, R12–R16, R18–R20, R22–R24, R27); `tests/browser/world.spec.js` (R11, R17, R21, R23–R27). Rendering implementation lives in `src/engine/render/adapter.js`; definitions live in `src/definitions/`; model and runtime locations follow the plan.

Executed evidence and limitations: [verification report](report.md), [Node results](node-results.txt), [browser results](browser-results.json), and [pixel review](visual-metrics.json).

## Independent review correction requirements

| Finding | Requirements | Implementation | Regression test and failure it catches | Status |
| --- | --- | --- | --- | --- | --- |
| F1 | R02, R20, R26, R27 | Definition limits and bounded integer construction loops | Node: reject oversized shelter before preparation, bound direct construction, inspect maximum building/shelter counts, recover with a valid edit | complete |
| F2 | R16, R17, R19, R27 | Render adapter screen-program link gate | Browser: unconditional and TONE_MAPPING-conditional failure, preserve model/root/presentation, release candidate resources, valid retry | complete |
| F3 | R02, R16, R27 | Environment numeric schema and documented shader arithmetic envelope | Node/browser: reject excessive gains and density, preserve committed environment, inspect finite actual GPU uniforms at supported bounds | complete |
