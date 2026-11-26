# Independent targeted review of Phases 3 and 4

Date: 2026-11-09.

Correction follow-up: IR-01, IR-02 and IR-03 are now corrected and verified in [the fixes report](fixes.md). The findings and evidence below describe the pre-correction review and remain preserved as that historical record.

Outcome: the quick independent review is complete with three reproduced defects, one in Phase 3 and two in Phase 4. Both phases require corrections before their affected guarantees can be accepted. The earlier quick check established that existing suites passed; it did not justify treating the implementations as independently verified. This review uses newly authored probes and direct source analysis rather than existing test assertions. It is a bounded independent review, with full phase acceptance remaining a separate task.

## Findings

### IR-01: Phase 4 accepts a job referencing a nonexistent actor

Priority: P1. Requirement affected: P4-R23, checkpoint semantic validation before atomic activation.

Location: `src/engine/simulation/checkpoint.js`, especially the uniqueness check at line 35 and the actor-driven validation loop beginning at line 46.

The validator checks job/actor uniqueness, then validates jobs found while iterating known actors. A job whose `actorId` names an unknown actor is omitted from that loop. It can still satisfy aggregate job/credit counters.

The independent probe loads the actual compact scene/scenario through public runtimes, advances to a generated waiting job, and exports a checkpoint. It changes that job's actor reference to `actor:does-not-exist` and makes its former actor consistently idle. It recomputes the checkpoint's SHA-256 using an independent canonical serializer and Node crypto, preserving the distinction between content integrity and semantic validity.

Observed result: `restoreCheckpoint` accepts and publishes the malformed checkpoint at tick 10. Advancing through the retry boundary produces `TICK_FAILED`, with `Cannot read properties of undefined (reading 'id')`, and faulted lifecycle. The invalid snapshot should have been rejected before replacing the valid state.

Required correction: validate every job's actor reference and inverse actor/job relationship explicitly, including jobs not discovered through an actor iteration. Add negative coverage for orphan waiting, active, and completed jobs, preserved prior state on rejection, and a valid retry.

Evidence: [model results](model-results.json), [malformed checkpoint](orphan-job.checkpoint.json), [independent model probe](model-probes.mjs).

### IR-02: Phase 3 snow coverage uses owner-local up after object rotation

Priority: P2. Requirements affected: P3-R09 and P3-R11, transformed material behavior and advertised upward-facing snow coverage.

Location: `src/engine/visual/materials.js`, lines 45–46 convert the normal to the owner-oriented material frame, and the snow blend at line 60 uses that frame's Y component.

Material pattern orientation and physical upward-facing snow coverage need distinct directional inputs. The current blend uses the owner-local normal for both.

The independent browser probe registers a minimal cube through the public definition extension interface and renders it through the actual winter palette, render adapter, and Chromium WebGL renderer. It selects full snow coverage on a red material, a white snow color, and base-color diagnostics to separate the coverage calculation from illumination. It compares the same world-up face before and after rotating the cube by a right angle about Z. A cube's world-space silhouette is identical in these two orientations.

Observed center pixels:

| Owner rotation | World-up face RGBA |
| --- | --- |
| Identity | `[226, 226, 226, 255]` |
| Right angle about Z | `[250, 16, 20, 255]` |

Both draws report WebGL error zero. The rotated upward-facing surface loses snow while the material's original local-up surface becomes vertical. The supported profile accepts these rotations and advertises upward-facing coverage.

Required correction: retain a world-space normal for the snow orientation test while preserving owner-oriented metric coordinates for patterns. Verify tilted and nested owners, including instanced and standalone surfaces, with actual rendered coverage checks.

Evidence: [browser results](browser-results.json), [independent browser probe](browser-probes.mjs).

### IR-03: Phase 4 accepts movement progress inconsistent with elapsed time and total distance

Priority: P2. Requirement affected: P4-R23, validation of checkpoint movement state and counters.

Location: `src/engine/simulation/checkpoint.js`, line 49 checks an upper bound for total walked distance, while lines 61 and 67 check route extent and the pose corresponding to progress. These checks do not connect route progress to total walked distance or the elapsed travel budget.

The independent extension starts the compact scenario through the public API and exports a real checkpoint immediately after a courier enters travel. At tick 22, its total walked distance is zero. The probe changes that job's progress to approximately 65.73 meters along its existing certified route and independently computes the matching position and heading from the route polyline. It preserves the zero total walked distance and recomputes the state digest.

Observed result: restore accepts the checkpoint and immediately publishes the advanced position. One further tick moves the courier into delivery. With the fixture's 1.4 m/s speed and 100 ms tick duration, even the entire elapsed 22 ticks allow only 3.08 meters of walking. The restored current-trip progress also exceeds the actor's stored total distance of zero. The state is internally inconsistent even though its pose lies on a certified route.

Required correction: enforce relationships among current-trip progress, total walked distance, dispatch/interaction timing and the available travel budget. Reject impossible movement states before replacing the current model/presentation, and verify a valid continuation afterward.

Evidence: [extended model results](extended-model-results.json), [malformed progress checkpoint](impossible-progress.checkpoint.json), [independent extended model probe](extended-model-probes.mjs).

## Current recheck and acceptance status

The original independent model and GPU probes were rerun against the current source. IR-01 still accepts the orphan job and then faults; IR-02 still produces the contrasting world-up face pixels. Their [model recheck](recheck-model-results.json) and [browser recheck](recheck-browser-results.json) are preserved separately from the first evidence.

| Phase | Independent review result | Remaining acceptance dependency |
| --- | --- | --- |
| Phase 3 | IR-02 reproduced; sampled visual atomicity and migration behavior passed | Correct snow orientation and verify affected transforms; retain separate user visual acceptance |
| Phase 4 | IR-01 and IR-03 reproduced; sampled lifecycle, continuation and event behavior passed | Reject malformed checkpoint references/progress before activation and verify preserved state/recovery |

These findings contradict unconditional acceptance of the affected requirements. Existing implementation reports remain preserved as their authors' historical evidence. [Reviewed source digests](reviewed-source-digests.json) identify the code and fixture versions used for this recheck.

## Independently confirmed working cases

- A legitimate checkpoint restores and produces the same complete authoritative state after matching subsequent tick advancement.
- Invalid coupled snowfall distance-fade settings (`fadeEnd <= fadeStart`) are rejected while preserving authored state and world revision.
- A partial visual override survives export and fresh-runtime reload with the expected effective wall color.
- Requesting an unknown saved review view is rejected while preserving camera, target, weather time, pause, and diagnostic settings.
- Paused simulation pins its world; rejected authored mutation preserves both the document and world revision, and unloading restores editability.
- A queued control with a stale revision rejects without advancing an unintended tick.
- Cancellation after cooperative staging preserves the full checkpoint and paused lifecycle.
- Repeat execution exceeds live event retention, reports the resulting history gap explicitly, and continues from a saved checkpoint in a fresh runtime with matching complete authoritative state.
- An independently injected canvas-only shader fault rejects visual publication, preserves the existing scene/generation/camera/exposure/shadow/weather state, and permits a corrected retry with an actual completed draw.
- Explicit legacy migration preserves the reviewed object's authored records and the actual center pixel in the controlled GPU fixture.

Extended evidence: [model results](extended-model-results.json) and [actual browser results](extended-browser-results.json). These are targeted observations. General navigation clearance/fairness, all shader variants, aggregate resource limits, exhaustive checkpoint validation, long-run lifecycle stress, full scene image comparisons, and complete requirement-by-requirement acceptance were not independently established by this quick review.

## Reproduction and provenance

Run from the repository with installed dependencies and Playwright Chromium:

```sh
node docs/verification/independent-review-2026-11-09/model-probes.mjs
node docs/verification/independent-review-2026-11-09/browser-probes.mjs
node docs/verification/independent-review-2026-11-09/extended-model-probes.mjs
node docs/verification/independent-review-2026-11-09/extended-browser-probes.mjs
```

Each script creates a fresh temporary output directory and prints its location. The browser probe starts and closes its own loopback preview session and Chromium process. Existing authored scenes and prior verification outputs are preserved. Probe-generated malformed data remains in this review directory as evidence.

The model probe imports public engine APIs and computes checkpoint hashes independently. The browser probe uses the existing preview-session helper only for owned server setup, and directly constructs/renders its own diagnostic scene. Neither imports existing test cases or their assertion helpers.

Implementation source and historical acceptance records were left unchanged. This review records findings and reproduction, with corrections still outstanding. Phase 3 also retains its separate pending user visual acceptance. The requested quick review has a concrete negative result for both phases; full independent requirement-by-requirement acceptance remains outside this review's stated scope.
