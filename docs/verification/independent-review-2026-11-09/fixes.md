# Corrections for the independent Phase 3/4 review

Status: all three independent findings corrected and verified. Original findings and reproduction artifacts remain preserved in [the independent report](report.md). Executed evidence is recorded in [the verification summary](fix-verification/summary.json).

## Requirement traceability

| Finding and requirement | Implementation | Verification | Failure that must be caught | Status |
| --- | --- | --- | --- | --- |
| IR-01, P4-R23: every job references an existing actor and agrees with its inverse relationship | `src/engine/simulation/checkpoint.js` | Dedicated public-runtime regression for waiting, pickup, travelling, delivery and completed jobs; original independent probe | An orphan job bypasses the actor-driven loop, publishes invalid state and later faults | Complete |
| IR-03, P4-R23: current-trip progress agrees with cumulative distance and available travel ticks | `src/engine/simulation/checkpoint.js` | Public restore tests for zero cumulative distance, later-trip timing and arrival timing; original malformed progress fixture and independent probe | A pose on a valid route conceals impossible travel and premature delivery | Complete |
| IR-02, P3-R09/R11: snow uses world-up while patterns retain their owner-oriented frame | `src/engine/visual/materials.js` | Actual GPU pixels for instanced and standalone cubes, rotated and nested owners, upper and vertical faces; original independent probe | Owner rotation moves upward-facing snow coverage onto a vertical surface | Complete |
| Rejected restores preserve committed state and permit valid continuation | Existing atomic runtime plus stricter validator | Compare checkpoint, control token/revision, world revision and generation before/after each invalid restore, followed by valid restore/advance | Validation damages the current simulation or blocks subsequent valid work | Complete |
| Valid checkpoint and legacy rendering compatibility | Existing suites plus independent continuation/migration probes | Node, CLI, targeted browser checks, original visual comparison and build | New guards reject genuine snapshots or material changes alter legacy appearance | Complete |

## Scope

Fix the three reproduced defects and add negative/compatibility checks. Preserve scene/scenario/checkpoint formats, construction random streams, metric pattern coordinates, legacy shaders, and prior review evidence. Broader phase acceptance and Phase 3 user visual acceptance retain their separate scope.

## Implemented corrections

IR-01: every job's actor reference is checked before the actor-driven validation loop. Uniqueness plus the existing reverse actor/job check now ensure every job is examined. Unknown actors reject with `INVALID_CHECKPOINT` before presentation preparation or state replacement. Regression cases cover all five job phases and a broken reverse reference, preserving checkpoint/control/world identity on each rejection and accepting a subsequent valid restore.

IR-03: current-trip progress cannot exceed cumulative walked distance. Travelling jobs use the actual retained pickup-start tick plus pickup duration to bound available movement time. Delivery/completed jobs use arrival time and the earliest possible departure after job creation. A completed delivery must also finish its timed interaction. A floating-point forward-error allowance covers repeated movement additions; the existing bounded tick horizon keeps its denominator positive. Tests cover the original zero-distance corruption, a later trip with enough historical walking to bypass that simple bound, forged arrival timing, and premature interaction completion.

IR-02: snow coverage receives a separate world-space normal. Owner-oriented normals and metric coordinates continue driving directional patterns. Shader cache identity advances with the changed shader source. The real GPU regression covers both instanced and standalone geometry, identity/rotated/nested owners, and world-up versus vertical faces. Every upper face returns `[226,226,226,255]`; every tested vertical face retains the red base response. Legacy material source remains unchanged.

## Executed verification

| Check | Result | Evidence |
| --- | --- | --- |
| Full Node unit/integration suites, including new semantic regressions | 95 passed | [Node results](fix-verification/node-results.txt) |
| Full CLI process suites | 16 passed | [CLI results](fix-verification/cli-results.txt) |
| Selected visual/simulation browser checks, including the new snow regression | 16 passed | [Browser results](fix-verification/browser-results.txt), [structured output](fix-verification/browser-compatibility.json) |
| Fresh legacy capture from fixed views | 1 browser test passed | [Capture output](fix-verification/legacy-browser.txt) |
| Original legacy image comparison | All 6 views within the inherited tolerance | [Metrics](fix-verification/legacy-metrics.json), [comparison output](fix-verification/visual-results.txt) |
| Scene validation | Existing minimal/courtyard fixtures valid | [Validation output](fix-verification/scene-validation.txt) |
| Production build | Passed; existing Vite bundle-size/static-dynamic-import advisories remain | [Build output](fix-verification/build-results.txt) |

The selected browser checks include canvas, offscreen and shadow shader faults, corrected recovery, finite transformed uniforms, clock independence, transactional failure, and dynamic cleanup. They are a focused compatibility run rather than a claim that the whole browser suite was repeated.

## Original independent reproductions after correction

The independent probes were rerun without rewriting their inputs or expected descriptions:

- [Original model probe output](fix-verification/independent-model.json): orphan restore is rejected, the simulation stays paused, and genuine continuation still matches.
- [Extended model probe output](fix-verification/independent-extended-model.json): impossible progress is rejected and the actor remains at its original position; cancellation, stale commands, world pinning and fresh-runtime continuation remain correct.
- [Original GPU probe output](fix-verification/independent-browser.json): rotated and original world-up faces now return identical snow pixels.
- [Extended browser probe output](fix-verification/independent-extended-browser.json): independent shader fault/recovery and legacy migration checks remain correct.
- [Expanded GPU samples](fix-verification/visual/world-up-snow.json): both rendering paths and nested transforms retain world-up coverage and vertical base color.

All runs wrote to fresh temporary directories before copying evidence here. Original failed checkpoints, review findings, source digests and previous phase artifacts remain preserved. [Fixed source digests](fix-verification/fixed-source-digests.json) identify the implementation and new regressions.

## Closure self-review

Fully completed: IR-01, IR-02, IR-03 and their rejection/recovery/compatibility checks. Partial correction implementations: none. Review checked that every job enters semantic validation, cumulative distance alone cannot bypass trip timing, arrival/completion use their appropriate timestamps, finite rounding bounds stay supported, pattern coordinates remain owner-oriented, and the changed shader runs through actual canvas/target/shadow gates.

Broader independent acceptance of all Phase 3/4 requirements and user acceptance of Phase 3's visual candidate remain separate work. This correction report closes the three reproduced findings only.
