# Numeric and resource support analysis

The limits below are declared implementation support contracts in [profiles.js](../../../src/engine/visual/profiles.js), [material guards](../../../src/engine/visual/materials.js), [shadow region](../../../src/engine/visual/environment.js) and [weather](../../../src/weather.js). Measurements describe this machine and these authored workloads. They supply no frame-rate or execution-time promise.

## Workload derivation

Original inventories measured directly from authored JSON contain 186/25/26 objects, 15/2/3 lamps and 10/2/3 enabled local lights in legacy/compact/linear respectively. Starting canvas measurements report 42641/5456/3751 instanced parts. The new reference with continuous path shoulders measures 42595 instanced parts and 111972 vertices summed over owned geometry resources in the CPU generation measurement. See [model measurements](model-resource-measurements.json) and starting capture manifests.

The winter profile supports at most 512 objects, 65536 instanced parts, 262144 standalone vertices, two snowfall owners and 16 real local lights. The instance ceiling is the next power of two above the original workload. The standalone ceiling reserves more than twice the measured reference geometry count. The object ceiling accommodates the reference and its explicitly authored additions. The local-light ceiling accommodates the measured reference request while bounding uniform/light-loop cost. Excess requests fail explicitly. Parts and standalone vertices are counted during preparation before additional records/clones are retained. A rejected generation releases already allocated resources.

Each snowfall definition retains its fixed 32000 particles. Two owners therefore allocate 64000 particles at most. Original allocation and seed streams remain preserved. Three metric frame rows and one appearance scalar require 13 additional float components per instance, 52 bytes. At the instance limit this is 3407872 bytes; instance matrices require another 4194304 bytes. These are calculated attribute payloads, excluding driver overhead and shared geometry. Standalone geometry has its own vertex budget.

## Metric arithmetic

Winter owner origins and review coordinates stay within 4096 meters. Derived uniform world scales range from 0.01 to 64. Generated GPU matrices must be invertible after float32 conversion; linear inverse entries have magnitude at most 1000000. Actual transformed geometry bounds must keep owner-oriented material coordinates within 8192 meters. The shader then divides by patternScale, whose supported minimum is 0.25, giving coordinate magnitude at most 32768. The largest original frequency multiplier is 95, giving 3112960 before noise hashing. Hash inputs first pass through `fract`; subsequent hash products operate on bounded fractional values. Relief amplitude is bounded by the family formula, the relative amplitude limit and the pattern scale limit. Relief derivatives use the family-specific footprint cutoff described below. Normal reconstruction retains the original guarded derivative determinant.

Winter review cameras support FOV 10 through 120 degrees, near 0.01 through 10 meters and far at most 8192 meters, with finite distinct position/target and far greater than near. Legacy camera and transform contracts remain unchanged. The sky follows the camera and scales inside the current far plane. Supported fixed weather time remains bounded by the existing presentation contract. World-to-weather and room-local exclusion matrices are rebuilt on publication.

## Light, display and hardware

Winter broad-light intensities are at most 4 each, exposure at most 4, emissive intensity at most 4 and local lamp intensity at most 32. Roughness is at least 0.08. These retain finite standard-material and tone-mapping arithmetic under the bounded geometry/camera contract; executed boundary GPU checks supplement the scalar analysis. Legacy profile intensity and fog bounds retain their existing documented envelope.

The directional receiver region is derived from full authored envelopes and supports a bounding diameter at most 1024 meters. One 2048-pixel directional shadow map is enabled; local lights cast no additional shadow maps. Captures record the actual region and meters per texel. Region pressure fails with `UNSUPPORTED_COVERAGE`, preserving the committed world. No automatic shadow quality substitution occurs.

Metric instancing requires at most 11 vertex attribute locations: position, normal, UV, four instance-matrix columns, three metric-frame rows and one appearance scalar. The recorded Apple M1 WebGL2 environment supports 16 attributes, 16384-pixel textures and point sizes from 1 through 511. The profile requires texture support for its 2048-pixel shadow maps and rejects unsupported hardware. At the supported maximum size multiplier 2 and pixel ratio 2, requested point size is at most 76 hardware pixels, calculated as 19 * 2 * 2. Hardware point-size limits and the effective strategy appear in manifests. Unsupported point-size requests fail during preparation. No point allocation change is hidden inside an appearance edit.

Authored sRGB colors become linear working colors. Standard materials, new sky and weather use the single renderer tone mapping and display conversion. Legacy custom shaders retain their original pipeline. No postprocessing passes or environment maps are introduced. Lamp glow textures are code-generated generation-owned resources. Renderer preparation restores temporary exposure, shadow enablement, viewport, scissor, target and debug handlers on every exit.

## Evidence status

The Node, CLI and browser logs record executed enforcement checks. Final resource samples and same-state comparisons are recorded separately after visual iteration. The user visual acceptance gate remains independent from numeric verification.

## Renderer lifetime cache

The actual texture probe identifies Three.js's shared 32 by 32 DFG lookup texture from `node_modules/three/src/renderers/shaders/DFGLUTData.js`, uploaded by `WebGLRenderer.js`. Its code-defined RG half-float payload is 4096 bytes (32 * 32 * 2 * 2). It belongs to the reusable renderer context. After world disposal, the owned lamp texture and directional shadow target are released, and the renderer retains this shared lookup. Repeated replacement stays at the same live texture count. Viewer shutdown now explicitly loses its owned WebGL context after renderer disposal. The lifecycle browser check verifies actual context loss. [Texture probe](texture-probe.json) and [lifecycle evidence](browser/resource-lifecycle.json) distinguish generation resources from the renderer cache.

## Family-specific filtering and live-view gate

The final material contract weights detail by its projected footprint times the family's highest procedural frequency. Attenuation starts at 0.25 cycles per pixel and completes at 0.5 cycles per pixel. Color patterns and relief use their own family frequencies. Brick uses its mortar-cell frequency; wood uses its highest grain frequency; snow and road separate broad coverage from fine relief. This derives the cutoff from the Nyquist boundary and the actual procedural formulas. Fixed near/far captures and visible boundary shaders exercise the chosen contract.

Winter visual edits also validate the actual live observer. A legacy review pose outside winter support receives a camera diagnostic before publication. Applying a supported saved view permits corrected retry. A full load prepares using the validated candidate initial view and initializes weather observation from that view; publication then restores the ordinary live observer connection. This prevents a previous legacy pose from supplying unsupported preparation coordinates to the new profile.

The winter snowfall floor is one CSS pixel, scaled by the actual pixel ratio. Both the hardware minimum and maximum must support the requested range; incompatible limits fail before publication. Capture diagnostics record the effective CSS size bounds. Generation effective visual inputs are frozen against generator mutation, and public diagnostics return detached copies. Tooling client sockets share each session's owned HTTP port; disabled source watching keeps review sessions stable and prevents a shared-port dependency.
