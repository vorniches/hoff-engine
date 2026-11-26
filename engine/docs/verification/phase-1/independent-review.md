# Phase 1 Independent Implementation Review

Review date: 2026-11-08.

Outcome: phase 1 is partially complete. The ordinary authoring, ownership, migration, and persistence paths work. Additional adversarial verification reproduced gaps in input validation, bounded construction, and shader preparation. The completion claims in the implementation plan and original verification report require correction after these defects are resolved and covered by regression tests.

This review adds evidence and reproductions. Runtime source is unchanged by the review.

## Executed verification

| Check | Observed result |
| --- | --- |
| `npm test` | 24 passed, zero failed |
| `npm run test:browser` | 5 passed |
| `npm run validate:scenes` | Minimal and courtyard fixtures valid |
| `npm run build` | Passed; existing bundle-size advisory remains |
| `npm run test:visual` | All captured views pass the existing eight-channel-level pixel tolerance |
| Additional Node probes | Oversized shelter accepted; generation required forced termination; synchronous preparation deadline correctly prevents a late commit once execution returns |
| Additional browser probes | Tone-mapping-specific broken shader accepted and committed; excessive finite exposure accepted and uploaded as infinite GPU uniforms |

The existing suite exercises meaningful normal and failure cases. Its passing result is compatible with the defects below because those particular cases are absent from the suite.

## F1: Unbounded shelter generation can freeze the application

Priority: P1.

Implementation: `src/definitions/index.js:13`, `src/definitions/generators.js:130`, `src/engine/runtime.js:38`.

The shelter schema specifies a minimum width and accepts an arbitrarily large finite width. Validation accepts `params.width = 1e20`. The support-generation loop advances a floating-point coordinate by `4.8`; at the initial coordinate `-5e19`, that addition produces the same representable number. The loop therefore remains at the same coordinate indefinitely.

The isolated reproduction uses the actual shelter generator with a counting batch stub, avoiding geometry allocation as the cause. It required a forced kill after the configured audit timeout. In the browser, the same generator executes on the application thread. The runtime's timer and AbortController require that thread to return before they can act, so they cannot cancel this loop. Inputs well below the non-progress threshold can also demand excessive geometry before a timer can run.

Expected correction: validate a documented construction/resource bound for shelter width and use a bounded integer iteration count derived from validated dimensions. Apply equivalent reasoning to every dimension-driven generation loop. Add a regression test that rejects the dangerous input before generation and verifies that a subsequent valid edit still succeeds.

Evidence: [Core results](review/core-results.json), [Node reproduction](review/core-probes.mjs).

Affected guarantees: R02 and R26. R20's asynchronous timeout path works; synchronous construction remains vulnerable through this accepted input.

## F2: Shader preflight validates a different program variant from the visible render

Priority: P1.

Implementation: `src/engine/render/adapter.js:75`; existing shader test: `tests/browser/world.spec.js:30`.

Preparation first calls `renderer.compile` for the normal output configuration, then switches to a default `WebGLRenderTarget` and draws offscreen. In the installed Three.js implementation, the target changes the tone-mapping/output configuration and can select another shader program. Link diagnostics are evaluated on first use, so drawing the offscreen program establishes the validity of that variant.

The reproduction registers a material with an invalid token inside `#ifdef TONE_MAPPING`. The offscreen variant succeeds. `applyChanges` resolves successfully, the runtime revision advances from 1 to 2, and the broken object becomes part of the committed world. The subsequent visible draw reports an uncompiled fragment shader; the renderer reports a failed program.

Expected correction: validate every program variant used by the actual visible publication path, including its tone-mapping/output configuration, before committing. A failed visible-program check must preserve the prior world, revision, observer state, and resources. Extend the browser suite with a conditionally broken material, alongside the existing unconditional `BROKEN_GLSL` case.

Evidence: [Browser results and shader error](review/browser-results.json), [Browser reproduction](review/browser-probes.mjs).

Affected guarantees: R17 directly; R16's claimed protection against invalid rendered candidates is incomplete for this case.

## F3: Finite JavaScript lighting values can become infinite GPU uniforms

Priority: P2.

Implementation: `src/definitions/environment.js:4`, `src/engine/scene/validation.js:85`.

Environment numeric overrides enforce nonnegative JavaScript numbers but leave their GPU representability unconstrained. Both validation and the browser runtime accept `environment.overrides.exposure = 1e100`. After publication, querying the actual `toneMappingExposure` uniforms through WebGL returns `Infinity`.

Shader compilation succeeds because the program is syntactically valid. The published renderer state contains non-finite shader inputs, allowing invalid color calculations. Existing GPU-finiteness checks cover transforms and camera projection, while environment uniforms bypass the same requirement.

Expected correction: validate GPU representability and derived numeric calculations for environment and lighting inputs. Establish documented bounds appropriate to those calculations rather than treating JavaScript finiteness alone as sufficient. Rejected environment edits should preserve the previous scene. Add browser assertions for actual uniform values.

Evidence: [Browser results](review/browser-results.json), [Core validation results](review/core-results.json).

Affected guarantees: R02; R27 currently supplies no diagnostic for this accepted invalid GPU state.

## Requirement-by-requirement assessment

"Verified" means the reviewed code and executed tests establish the scoped behavior, subject to the separately listed cross-cutting findings. "Partial" identifies an observed gap in that requirement. This assessment concerns the current source and executed evidence.

| Requirement | Assessment | Evidence or limitation |
| --- | --- | --- |
| R01: schema and version contracts | Verified | Strict schema/type/profile rejection tests and source inspection |
| R02: safe finite parameters and views | Partial | F1 and F3 bypass validation despite dangerous construction or non-finite GPU results |
| R03: identity and snapshots | Verified | Duplicate IDs, identity-safe lookup, and detached public snapshots |
| R04: hierarchy and transforms | Verified | Nested transforms, missing parents, self-reference, and cycle rejection |
| R05: typed and camera references | Verified | Wrong-type exclusions, duplicate exclusions, missing view/reference tests |
| R06: create/update semantics | Verified | Full field replacement and immutable definition identity tests |
| R07: removal and reparenting | Verified | Cascade, surviving reference repair, and local-pose policy tests |
| R08: ordered candidate commands | Verified | Final-state reference repair and rejected candidate tests |
| R09: authored source of truth | Verified | Runtime-owned model and delegated browser operations inspected |
| R10: export and reconstruction | Verified | Normalization idempotence and public round-trip exercises |
| R11: load/edit presentation behavior | Verified | Browser assertions for camera, target, weather time, and pause state |
| R12: local construction repeatability | Verified | Reordering, unrelated edits/removal, parenting, and reload digest comparisons |
| R13: part transform composition | Verified | Mixed local/world matrix tests, including actual instance matrices |
| R14: ownership mapping | Verified | Both mapping directions and generation-stale location tests |
| R15: standalone object ownership | Verified | Transform records, resource collection, removal tests, and implementation inspection |
| R16: failed candidate preservation | Partial | Existing generator/validation failures preserve state; F2 permits an invalid visible program to commit |
| R17: shader failure gate | Partial | F2 bypasses the pre-publication gate |
| R18: complete publication | Verified | Staging/frame-boundary and cleanup-observation tests; shader admissibility is covered by F2 |
| R19: resource cleanup | Verified | Actual generation resources, shared resources, shadows, failed candidates, and repeated disposal |
| R20: queue and cancellation | Partially verified | Asynchronous cancellation, late cleanup, queue recovery, and disposal pass; F1 blocks synchronous progress |
| R21: viewer lifecycle | Verified | Browser load/restart, input, resize, disposal, and source lifecycle inspection |
| R22: authored migration inventory | Verified | Fixture inventory, generator ownership coverage, and captured baseline |
| R23: transformed room exclusions | Verified | Inverse matrices, transformed shader compilation, zero exclusions, and shader-coordinate inspection |
| R24: public operation path | Verified | Node and browser acceptance exercise through documented operations |
| R25: visual migration | Verified | All controlled comparison views pass; window baseline and migrated frame visually inspected |
| R26: operational editing | Partial | Normal full-courtyard editing passes; F1 can freeze the application on schema-valid input |
| R27: diagnosis and recovery | Partial | Normal structured errors/recovery pass; F1 and F3 receive validation success, while F2 reports only after commit |

## Reproduction

Run from the repository root:

```sh
node docs/verification/phase-1/review/core-probes.mjs
```

The Node probe terminates its isolated shelter child process after its audit timeout. It leaves the development server untouched.

For actual browser probes, run the development server on port 5173, then:

```sh
node docs/verification/phase-1/review/browser-probes.mjs
```

Browser probes create and dispose a separate viewer/runtime. Shader failure injection is confined to that runtime. Evidence is written into the review directory.

## Completion decision

The semantic object model, scene format, ordinary editing workflow, persistence, and visual migration are implemented and operational. Phase 1 remains partial until F1, F2, and F3 are corrected and adversarial regression tests confirm the corresponding guarantees. The original report's blanket R01–R27 completion statement exceeds the behavior verified by this review.
