# Phase 1 Independent Correction Recheck

Review date: 2026-11-08.

Outcome: F1, F2, and F3 from the [original independent review](independent-review.md) are resolved in the checked implementation. The original report and its initial reproduction evidence remain preserved. The phase can be accepted within its documented scope and deferred boundaries.

## Independently executed checks

| Check | Result |
| --- | --- |
| `npm test` | 27 passed, zero failed |
| `npm run test:browser` | 7 passed |
| `npm run validate:scenes` | Both fixtures valid |
| `npm run build` | Passed with the existing bundle-size advisory |
| `npm run test:visual` | All controlled view comparisons pass the existing tolerance |
| Original Node reproductions against corrected code | Dangerous shelter width rejected; direct generator exits with a construction-guard error; extreme exposure rejected |
| Original browser reproductions against corrected code | Conditional screen shader rejected before commit; extreme exposure rejected; no shader console errors |

## F1: construction termination

The registry rejects the original `width: 1e20` input with `INVALID_PARAMS` and object/path context. The direct generator reproduction exits with `RangeError` through `constructionCount`; it requires no forced kill. Shelter and building dimension-driven loops now use guarded sample counts and integer indices.

Unit tests verify supported boundary allocation counts and reject oversized dimensions. Integration and browser tests verify rejection before render preparation, preservation of the current world and presentation state, and successful valid edits afterward.

Evidence: [Node recheck](review/core-recheck.json), `tests/unit/world.test.js`, and `tests/integration/runtime.test.js`.

## F2: visible shader variant

The exact original conditional shader reproduction now rejects with `BUILD_FAILED` at `/render/shaders`. The runtime revision stays at its previous value, and the renderer retains no failed program after candidate cleanup. The independent browser probe records no console shader errors.

The adapter selects the canvas target before compilation and explicitly checks program link status before offscreen rendering. The new browser regressions exercise both unconditional and tone-mapping-only shader failures, verify presentation/resource preservation, and verify a successful retry.

Evidence: [Browser recheck](review/browser-recheck.json) and `tests/browser/world.spec.js`.

## F3: GPU numeric inputs

The original `exposure: 1e100` input now fails validation and loading. All numeric environment fields have documented support bounds. The browser regression also commits supported upper-bound values and queries actual WebGL uniforms, confirming finite numeric observations and the expected maximum exposure and fog-density values. Invalid edits preserve the previous world and a subsequent valid edit succeeds.

Evidence: [Browser recheck](review/browser-recheck.json), [GPU regression observations](review-regressions.json), and `src/definitions/limits.js`.

## Execution note and remaining boundaries

An initial supplemental browser probe reached its readiness wait timeout while checks were running concurrently. A sequential rerun with an extended readiness wait completed and produced the linked results. The standard browser suite passed all seven tests.

The existing synchronous preparation cost and production bundle-size advisory remain documented follow-up concerns. Autonomous simulation, replay, expanded construction semantics, recording, and other later-phase features retain their deferred status.

This recheck validates the reported corrections and reruns the phase's existing acceptance evidence. Runtime source was unchanged by the recheck.
