# Independent review corrections

The [independent review](independent-review.md) correctly identified F1, F2, and F3. Its original reproduction evidence is preserved. This report records the corrective implementation and regression verification.

## F1: bounded construction

`structure.shelter` now validates width in the inclusive range from 3 to 200 meters. The upper bound matches the existing structural footprint envelope and limits a shelter to 42 supports on each side, 61 seating units, and 271 instanced parts. A larger scene can use multiple authored structures with separate ownership.

Every dimension-driven floating-coordinate loop in the building and shelter generators now computes its sample count before iterating integer indices. A shared `constructionCount` guard rejects non-finite or excessive counts; its 128-iteration ceiling covers all supported linear sampling. The building width, depth, and floor bounds already limit the remaining integer loops. Tree recursion depth and terrain/weather buffer sizes are fixed. Other prop dimensions scale a fixed number of parts.

Regression coverage:

- Pure validation rejects shelter width `1e20`, `1e8`, values just above the supported maximum, and the largest JavaScript number, with object/path context.
- Supported shelter boundaries verify exact allocation counts. The maximum building dimensions exercise bounded construction.
- An isolated child process invokes the dangerous direct shelter call. It exits through the construction guard before emitting parts. A watchdog makes any future non-progress regression fail the test without freezing the suite.
- Runtime and browser tests establish rejection before adapter preparation, unchanged authored state/revision/active root/presentation, and a successful subsequent valid edit.

## F2: actual canvas shader variant

Preflight now selects the default framebuffer before `renderer.compile`. It checks actual `LINK_STATUS` on the renderer's compiled WebGL programs before switching to the detached render target. This checks the canvas tone-mapping and output-color-space variant while leaving the visible framebuffer untouched. The subsequent offscreen draw retains the renderer error callback for its own variant and shadow passes. Render target, cube face/mipmap selection, viewport, scissor, exposure, error callback, and culling settings are restored afterward.

Browser tests independently inject an unconditional GLSL error and the review's invalid token inside `#ifdef TONE_MAPPING`. Both reject with structured `BUILD_FAILED` diagnostics before publication. The tests assert unchanged scene, revision, active generation, camera, target, paused weather time, and renderer settings. Candidate geometry/material disposal occurs exactly once, and a valid retry succeeds.

The implementation intentionally uses the installed Three.js program diagnostics (`renderer.info.programs` and actual WebGL link status), because an ordinary render target changes the selected tone-mapping/output variant and an offscreen-only first-use check cannot establish canvas-program validity.

## F3: finite environment shader arithmetic

The environment schema now bounds exposure and all broad-light intensities to the inclusive range zero through 65536, and fog density to zero through 1 inverse meter. These are support bounds for the current profile, documented in the [scene format](../../scene-format.md) and centralized in `src/definitions/limits.js`.

The conservative HDR gain ceiling leaves float32 headroom for combined broad illumination, exposure divided by 0.6, color conversion, and the ACES quadratic fit. The fog bound keeps the density-square term finite and supports a one-meter e-fold distance at its upper boundary. The migrated defaults remain unchanged.

Regression coverage checks excessive finite values for every numeric environment field, supported endpoints, and the relevant quadratic arithmetic envelope. Invalid environment edits preserve the previous world. The browser test then commits supported upper-bound values, queries actual linked programs with `gl.getUniform`, and asserts every numeric uniform is finite. It also verifies the actual maximum exposure and fog-density uniforms, with a successful edit following rejection. Boolean uniforms retain boolean values. Raw observations are saved in [GPU regression observations](review-regressions.json).

## Verification and remaining scope

Executed commands and results are recorded in [Node results](node-results.txt), [browser results](browser-results.json), [visual results](visual-results.txt), and [build results](build-results.txt). Scene fixtures pass `npm run validate:scenes`. Pixel comparisons preserve the reviewed migration tolerance.

F1–F3 are resolved by enforced behavior and adversarial tests. Completed scoped requirements are listed in [traceability](traceability.md). Remaining implementation boundaries continue to be the plan's deferred features and synchronous preparation cost. Runtime timers cancel asynchronous waits and reject late publication; synchronous JavaScript and WebGL calls run until control returns. Built-in dimensional construction now has explicit termination and allocation bounds. The production build retains Vite's bundle-size advisory.
