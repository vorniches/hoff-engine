# Phase 3: Visual System and Reference Scene

Status: technical candidate implemented and verified. User visual acceptance remains pending. See the [implementation report](../verification/phase-3/report.md) and [executed traceability](../verification/phase-3/traceability.md).

Parent: [Project Master Plan](../master-plan.md).

Prerequisites: [Phase 1](phase-1.md), closed and accepted, and the implemented construction and agent workflow described in the [Phase 2 report](../verification/phase-2/report.md). That report is the recorded implementation evidence for Phase 2; Phase 3 planning adds no further acceptance claim about it.

## Outcome

Make the engine's appearance a reusable, discoverable, versioned system. Develop a complete winter courtyard toward the original reference through procedural geometry, materials, light, sky, atmosphere, and snowfall. The reference window composition must be a viewpoint inside that courtyard. Ground-level exploration, side and rear views, and independently composed courtyards must share the same visual rules.

The deliverable combines an engine capability and a reviewed example: agents can inspect and apply the visual contracts through public tools, and the running reference courtyard demonstrates the intended result. A successful technical suite and an agreed visual result are separate completion requirements.

## Scope

### Included

- Versioned visual profiles with strict schemas, defaults, units, limits, discovery, and persisted scene selection.
- Shared procedural material families and semantic palette roles consumed by construction definitions.
- A consistent color, illumination, sky, fog, shadow, emissive, and display pipeline.
- Winter surface treatment, weather appearance, and repeatable fixed-time visual review.
- Reusable architectural and environmental detail needed to address the reference scene's visible deficiencies.
- A complete winter reference courtyard, with saved reference and spatial review views.
- Application of the same new profile to compact and linear courtyard examples through public tools.
- Agent-facing profile inspection, atomic visual edits, export/reload, capture provenance, compatibility tests, and resource measurements.

### Deferred

- Autonomous behavior, character animation, movement, collision, schedules, and gameplay.
- Simulation clocks, accumulated snowfall simulation, event replay, and saved simulation state.
- Recording, streaming, camera choreography, and a video production interface.
- A general visual editor, remote protocols, hosting, packaging, and account services.
- Broad new architectural settings, geodata import, and street-view reconstruction.
- Downloaded photo textures, photographic environment maps, and AI-generated bitmap assets for this phase's appearance work. Procedural shader evaluation and code-generated resources provide the materials and environment.
- General global illumination, arbitrary indoor lighting, and physically complete glass/refraction. The scoped window room supplies an observation frame, and the courtyard supplies the reviewed outdoor environment.

## Starting point and reference authority

The primary reference is `Screenshot 2026-11-07 at 4.52.33 PM.png` in the repository root. It shows a snowy courtyard at cold dusk through an apartment window: muted apartment blocks, blue-grey enclosed balconies, readable facade recesses, low shelters and railings, subdued distant trees, local lamps, and snowfall at different depths. Preserve its role as the primary visual target.

The additional daylight courtyard photographs supplied in the project discussion inform spatial organization, entrances, planting, paths, and everyday detail. Their lighting does not replace the primary reference's dusk atmosphere. Before using an additional image as implementation evidence, record its actual available path and provenance. The checked-in primary screenshot is sufficient to begin.

The current renderer already supplies procedural surface noise, a shared hardcoded palette, hemisphere/ambient/directional illumination, exponential fog, a shader sky, local lamp geometry, and GPU snowfall. The world supports exact definition versions, structural layouts and anchors, owned resources, atomic publication, construction templates, actual browser capture, and deterministic construction seeds.

The current visual settings cross several boundaries: `src/procedural.js` owns palette and material shader code, `src/definitions/environment.js` owns environment defaults and sky construction, `src/viewer.js` owns display settings, and `src/weather.js` owns particle appearance. These are the extraction points for shared contracts.

The recorded reference-window fixture and compact example already show useful geometry and weather, while facade depth, dark-window variation, snow shape, sky/fog integration, and small-particle repetition require visual investigation. Treat these observations as review subjects. Establish their causes with controlled captures before choosing the corresponding correction.

## Acceptance exercise

1. Record the original reference image, its content digest, dimensions, and visual observations in a reference brief. Map each observation to an engine capability and a review view.
2. Capture the unchanged legacy courtyard and existing compact/linear examples using explicit cameras, viewport, pixel ratio, presentation time, and graphics environment.
3. Discover the new profile's exact schema, material roles, defaults, limits, and compatible construction definitions through public catalog operations.
4. Apply the new profile to a separately authored winter reference scene. Improve the courtyard and shared visual capabilities through documented object and visual operations.
5. Review matched window captures at the reference aspect ratio, with diagnostic views that separate base surface color, illumination, and weather contributions.
6. Explore the same scene at ground level, entrances, side/rear facades, above the courtyard, and immediately outside the observation window. Review both still frames and camera movement.
7. Apply the same exact profile to independently composed compact and linear courtyards. Confirm that appearance transfers through shared definitions and material roles.
8. Change a material parameter, lighting parameter, and snowfall appearance parameter through the public API/CLI. Inspect the committed effective configuration and capture the result.
9. Export and reload in a fresh process. Confirm effective profile, object identity, construction details, anchors, graph results, and fixed-state rendering.
10. Attempt invalid profiles, unsupported versions, excessive values, a failing visible shader variant, and failed capture publication. Verify preserved valid state/artifacts, cleanup, and a corrected retry.
11. Present actual before/after frames and the explorable scene for visual review. Record the user's acceptance or the remaining visual corrections explicitly.

Automation verifies enforcement and reproducibility. The visual acceptance record identifies the reviewer, reviewed scene/profile revisions, frames, decisions, and outstanding issues. Developer self-review may support iteration; closing the agreed visual target requires explicit user acceptance of the presented running result or captured result.

## Visual direction and review criteria

| Subject | Required visual behavior | Review evidence |
| --- | --- | --- |
| Overall light | Cold dusk with readable forms and a consistent sky-to-ground relationship | Window and ground views, base-color diagnostic, illumination comparison |
| Facades | Credible proportions, window recesses, balcony depth, ledges, plinths, and restrained variation | Matched window view and close oblique facade views |
| Material scale | Brick, joints, cladding, roughness, and weathering remain coherent in meters across distances | Near/far crops and rotated/scaled object comparisons |
| Snow surfaces | Ground, paths, roofs, ledges, and props express believable coverage and contact | Ground, entrance, roof, bench, and railing views |
| Spatial depth | Foreground room/window, courtyard, opposite buildings, and background separate coherently | Window view, reverse view, and camera movement |
| Atmosphere | Fog, sky, surfaces, and particles share a deliberate color and distance response | Same camera with diagnostic atmosphere/weather toggles |
| Falling snow | Near flakes and distant snow have different apparent scale and softness while preserving architecture | Fixed-time captures and moving camera review |
| Local lamps | Emissive sources and nearby illumination agree in position, extent, and intensity | Lamp close view and adjoining snow/facade surfaces |
| Complete courtyard | Side/rear geometry, paths, props, and outdoor space remain coherent beyond the reference angle | Free exploration and saved spatial views |
| Reuse | Shared style works on distinct scene arrangements | Reference, compact, and linear scenes with the same exact profile |

The screenshot guides composition, atmosphere, proportions, and material relationships. It supplies image evidence rather than measured world geometry or calibrated radiometry. Document inferred dimensions and visual choices as such. Pixel equality with the screenshot is unsuitable as the acceptance criterion for a reconstructed explorable world.

## Persisted visual contract

### Profiles and discovery

Introduce an exact-version visual registry. A profile description contains its ID/version, purpose, compatible material roles, parameter schema, declared defaults, units, coordinate conventions, required rendering capabilities, resource constraints, and valid examples. Descriptions are detached JSON derived from the same contracts used by validation.

Provide a legacy profile representing the existing behavior and a new winter-courtyard profile for this phase. Freeze their final IDs before authoring consumers. Existing profile versions are immutable; changes to their defaults, parameter meaning, or resolved appearance contract require a new version.

The new profile owns these parameter groups:

- `materials`: role bindings, base colors, roughness, relief, physical pattern dimensions, surface aging, snow treatment, and emissive surface response.
- `lighting`: sky/ground illumination, ambient fill, directional illumination and direction, plus declared local-lamp response.
- `sky`: procedural sky/horizon appearance.
- `atmosphere`: fog model, color, and bounded distance response.
- `weather`: snowfall tint, opacity, physical/apparent size behavior, near/far appearance, and distance fading.
- `rendering`: color/display configuration and the supported shadow/render settings needed by this profile.

Object presence, transforms, structural parameters, weather exclusions, and construction seeds remain in authored world objects. Weather time remains transient presentation state. A visual profile owns appearance; independently authored spatial objects own the scene's content.

### Scene format and compatibility

Use a documented scene schema version 2 for the unified contract. Its top-level `visual` record contains `profileId`, `profileVersion`, and `overrides`. The unified record replaces the version 1 `environment` record in version 2 scenes. Reject a version 2 document containing both records. Freeze the complete schema and command contracts during the first implementation step.

Keep version 1 loading, validation, export, and rendering supported through its existing environment contract and the legacy rendering path. A version 1 load retains its authored schema version. An explicit migration operation produces a separate version 2 candidate with the legacy profile and equivalent effective values. Migration preserves IDs, hierarchy, parameters, seeds, views, anchors, and connections. Selection of the new winter profile is a separate explicit authored change.

Profile defaults and authored overrides have separate representations. Export preserves the authored overrides. Inspection reports both authored and effective configuration, exact profile identity, and committed revision. Define recursive record merging, array replacement, and omitted-field behavior in the schema contract. Unknown properties and unsupported role bindings fail validation. Resetting an override has an explicit command representation.

For version 2 visual changes, add a `replaceVisual` world command accepting the complete authored visual record. It participates in existing ordered command batches and atomic candidate publication. Keep `replaceEnvironment` for version 1 documents; incompatible command/document combinations receive actionable diagnostics. No second independently mutable renderer configuration may override committed authored visual settings.

Reuse exact definition versions for unchanged geometry. Changes to generated structure, structural layout, defaults, or construction randomness require new definition versions. Introduce new template versions if their expanded members change. Existing scenes continue resolving their original exact versions.

### Determinism and material identity

Material roles remain semantic, such as wall, concrete, glass, cladding, snow, road, wood, bark, and metal. Map existing palette keys explicitly into the registry. Resolve materials through the render-generation context; a profile edit updates every compatible consumer through the normal publication path.

Material variation derives from stable owner/role/feature identity and an explicitly documented seed stream. Appearance work must preserve structural random draws and unrelated objects' local generated details. Shader program cache keys include every compile-time feature that changes shader source; uniform-only changes have the documented cache behavior.

The contract supports an intentional profile-wide appearance change while preserving world identity and structural semantics. Geometry or layout changes are reviewed through their own versioned definitions and scene edits.

## Material system

### Coordinate and scale rules

Declare the sampling space for every pattern. For directional construction surfaces, use an owner-oriented metric frame: orientation follows the object, pattern dimensions remain expressed in world meters, and a stable owner-relative origin prevents patterns sliding when an assembly moves. Ground/weather effects may use an explicitly declared world or surface frame. The contract identifies those choices per role.

Implement the chosen frames for batched instances and standalone geometry through the same material interface. Test translated, rotated, uniformly scaled, reparented, and nested objects. Confirm normals and relief derivatives in the rendered result. Existing legacy materials retain their original sampling behavior.

Bound sampling coordinates, frequencies, relief, and derivative denominators so supported camera/object transforms and material combinations remain finite on the GPU. Filtering must suppress distant pattern aliasing and moire while retaining close surface detail. Establish tolerances from observed captures and numeric analysis before approving the material contract.

### Surface families

Extract common shader infrastructure, color conversion, procedural noise, relief, and role resolution from `src/procedural.js`. Keep geometry batching and ownership responsibilities explicit.

Implement the reference's required families: facade masonry/panels, balcony cladding, concrete, painted/aged metal, wood, bark, snow, worn snowy road, recessed/dark surfaces, and outdoor window glass. Expose restrained supported controls through schemas. Every declared control must change its intended response and remain valid at supported boundaries.

Glass and dark windows need consistent angle-dependent appearance, sky response, roughness, frame/recess contrast, and stable local variation. Use a documented procedural approximation with a bounded rendering cost. Any procedural environment resource must be generated from code, registered with the current generation, and included in diagnostics and disposal tests.

Snow treatment combines reusable surface response with actual geometry where thickness affects silhouettes. Roof/ledge caps, curb accumulations, banks, and path edges must agree with supporting surfaces. Review repeated shapes, floating caps, gaps, intersections, and penetrations from ground and oblique angles. Snow appearance changes leave path/entrance semantics coherent with their generated support geometry.

## Light, sky, atmosphere, and display

Define one linear-light working pipeline and one display conversion. Specify the handling of authored colors, standard materials, custom sky/weather shaders, emissive geometry, tone mapping, and output color space. Validate the visible canvas path and every enabled render-target or shadow variant. Record actual effective renderer settings in captures.

Develop sky, hemisphere/ambient fill, directional illumination, facade response, and fog together. Use diagnostic captures to establish whether an overly dark surface comes from base color, illumination, occlusion, tone mapping, or atmosphere. Preserve readable local structure while approaching the reference's subdued dusk contrast.

Make sky behavior coherent as the camera moves within supported scene bounds. Derive directional-shadow coverage from the declared scene/review region and document precision and camera limits. Diagnose unsupported coverage instead of silently presenting missing shadows as correct illumination. Check near/far clipping, self-shadow acne, detached contact shadows, and changing-view stability.

Lamp appearance must connect owned source geometry, emissive materials, actual light or declared illumination approximation, and effect extent. Bound aggregate lights, shadow maps, and any generated environment resources. Deterministic selection or explicit rejection handles budget pressure according to the frozen contract. Any quality reduction is named in the requested/effective settings and capture diagnostics.

Additional postprocessing is conditional on a demonstrated reference problem. Before adding a pass, document its visual purpose, color-space placement, resource budget, failure behavior, and visible-program verification. The initial implementation should establish coherent materials and illumination before choosing such passes.

## Weather and presentation

Keep fixed presentation time, pause/resume, and transformed weather-owner behavior compatible with Phase 2. Snow appearance uses profile values; emitter placement, room exclusions, and any new particle allocation parameters use exact-version weather definitions. Changes to allocation or generated particle structure require a new definition version.

Develop near/far snow scale, softness, opacity, drift appearance, and distance response in relation to the reference. Particle size must respond consistently to camera projection, viewport, pixel ratio, and supported hardware point-size limits. Record hardware limits and the effective rendering strategy. If point sprites cannot satisfy the declared profile contract, select a bounded alternative during contract review and verify its cost and shader variants.

Preserve room exclusion in room-local coordinates and observer conversion into weather-local coordinates. Cover moved, rotated, scaled, and subsequently edited assemblies. Review particles against buildings, through the observation opening, near the camera, and during camera movement. Particle transparency and depth handling must preserve depth ordering and surface readability.

Diagnostic weather/atmosphere visibility controls are transient review settings. They appear in capture provenance, leave authored scene state intact, and restore correctly after review. A production capture identifies every diagnostic setting in effect.

## Reference courtyard and reusable detail

Create a separate authored reference-scene file. Keep `scenes/winter-courtyard.scene.json` and historical verification fixtures as legacy compatibility inputs. Retain their stored evidence and rendering configuration.

Use the reference brief to resolve building proportions, courtyard dimensions, facade rhythm, balcony variety, shelters, paths, railings, trees, lamps, parked vehicles, snow banks, and the observation room. Specific new details must address a recorded visual observation and belong to reusable family code or ordinary authored objects.

Preserve complete buildings and a coherent outdoor layout. Review facade thickness, roof edges, ground contact, side/rear facades, entrances, and connections. If a versioned geometry change moves an anchor or envelope, repair affected attachments, paths, networks, and saved views in the same candidate. Re-run structural semantics checks for those definitions.

The window frame and room are spatial geometry. The reference camera is saved scene data. A view outside the opening and a reverse view must demonstrate that the composition is part of the same explorable world.

Apply the new profile to separate compact and linear example files. Reuse existing construction versions when valid; new versions are explicit if improved geometry is required. Record each example's actual profile, definitions, and supported limitations. Shared appearance must work without scene-ID or camera-ID special cases.

## Agent and tooling workflow

Extend the existing catalog and CLI rather than introducing another authoring surface. Proposed additions, frozen before implementation:

- `listVisualProfiles` and `describeVisualProfile` return exact-version contracts without rendering allocations.
- `inspectVisual` returns authored selection, resolved roles/effective values, compatibility results, and committed revision.
- `replaceVisual` uses the normal world command path for version 2 scenes.
- An explicit scene migration operation returns a validated detached candidate and supports safe CLI output publication.
- `catalog` includes visual profiles; `describe --visual-profile ID --version VERSION` describes an exact profile; `inspect --visual --input FILE` inspects a scene's effective configuration.
- Existing `edit`, `preview`, and `capture` consume the same validated scene contract. Existing flag behavior remains compatible.

Update the agent guide, scene format, world API, construction contracts, and CLI reference with executable examples. Document how an agent chooses a profile, applies a targeted visual edit, resets an override, inspects a diagnostic capture, exports, and reloads.

Capture manifests add exact visual profile identity, authored/effective visual configuration or a bundled snapshot with its digest, exact definition versions, diagnostic settings, actual display/shadow settings, and relevant hardware limits. Preserve scene revision, camera, viewport, time, completed draws, errors, and graphics provenance already available.

Capture still requires successful real canvas rendering. Candidate shader failure, browser error, unsupported capability, timeout, cancellation, or write/promotion failure preserves committed scene and prior artifacts. Profile resources belong to the prepared generation and are disposed on rejected preparation, replacement, and shutdown. Existing server/browser ownership remains enforced.

## Implementation sequence

### Step A: reference brief and frozen contracts

Read the implementation and compatibility records. Capture the starting state and write the reference brief with annotated observations and saved views. Freeze profile IDs, scene version 2, override semantics, migration/command contracts, coordinate rules, capabilities, and diagnostic settings. Derive resource bounds from numeric analysis and measured supported scenes.

Before coding, expand the matrix below into `docs/verification/phase-3/traceability.md` with exact implementation and test locations, negative cases, and status for every requirement. Update this plan if contract analysis exposes a material scope conflict.

### Step B: visual registry, persistence, and publication

Implement strict profile discovery/resolution, scene version dispatch, explicit migration, public visual inspection/editing, and generation ownership. Extract the existing settings into the legacy path while retaining original rendering comparisons. Verify invalid candidates and successful recovery before enabling new appearance defaults.

### Step C: materials and coherent illumination

Implement metric material frames, role resolution, deterministic variation, filtered procedural detail, color handling, sky/fog integration, local lamps, and supported shadow coverage. Review base-color and lit diagnostic captures. Add each capability with boundary and visible-shader verification.

### Step D: winter surfaces, weather, and full reference courtyard

Implement required versioned geometry improvements, reusable snow treatment, particle appearance, and the separate reference scene. Repair structural references with geometry changes. Iterate against the reference brief and explore the whole courtyard. Capture intermediate evidence by capability so the effect of each correction remains reviewable.

### Step E: transfer, acceptance, and closure evidence

Apply the profile to compact and linear examples through public tools. Verify fresh-process export/reload, invalid edits, shader failure, lifecycle, and capture preservation. Run legacy regressions, new boundary tests, actual browser checks, visual comparisons, and production build. Record measurements and present the final visual result to the user.

Record complete, partial, and deferred requirements separately. Keep visual acceptance pending until the reviewed scene/profile is explicitly accepted. Accepted frames become a new versioned regression set; historical fixtures keep their existing role.

## Requirement traceability

Executed requirement status, final implementation paths and evidence are recorded in [Phase 3 traceability](../verification/phase-3/traceability.md). The table below retains the specification mapping. Visual acceptance remains pending.

| ID | Requirement | Planned implementation location | Verification and failure to catch | Status |
| --- | --- | --- | --- | --- |
| P3-R01 | Primary reference, provenance, observations, and review criteria are explicit | Reference brief, review fixtures | Check original digest/dimensions and observation-to-view mapping; catch a changed target or unsupported reference claims | See executed traceability |
| P3-R02 | Exact-version visual catalog is sourced from validation contracts | Visual registry/catalog | Unit: schema/default/example consistency, unknown versions, detached mutation, allocation instrumentation; catch divergent discovery | See executed traceability |
| P3-R03 | Version 2 has a single authored visual source of truth | Scene schemas/validation, profile resolver | Unit: conflicting records, unknown fields/roles, recursive overrides, resets; catch duplicated effective configuration or accepted ambiguity | See executed traceability |
| P3-R04 | Version 1 remains compatible and migration is explicit/equivalent | Scene dispatch, migration, CLI | Load/export old documents unchanged; migrate/reload and compare effective state/rendering; catch implicit migration or altered defaults | See executed traceability |
| P3-R05 | Visual inspection separates authored and effective values | Runtime/public snapshots | Mutation isolation and revision tests; catch leaked defaults, stale revisions, or export of accidental renderer state | See executed traceability |
| P3-R06 | Visual edits publish atomically and permit corrected retry | Commands/runtime/render adapter | Invalid profile, incompatible command, preparation failure, queued edit; check revision, scene, visible generation, and renderer-state preservation | See executed traceability |
| P3-R07 | Palette roles reach all compatible construction consumers | Material resolver, family contexts | Apply one role edit across all example scenes and enumerate consumers; catch hardcoded scene-specific materials | See executed traceability |
| P3-R08 | Appearance variation preserves construction identity and randomness | Material seed streams, render adapter | Reorder objects, edit another object/profile, export/reload; compare IDs, structural parts, anchors, and local variation | See executed traceability |
| P3-R09 | Metric material frames work for instances and standalone objects | Material coordinates, batching | Translated/rotated/scaled/nested fixtures and actual near/far captures; catch sliding, stretching, world-axis seams, and incorrect normals | See executed traceability |
| P3-R10 | Procedural detail is finite and filtered at supported boundaries | Material shader library, numeric guards | Numeric analysis, max/min parameters, extreme allowed transforms, close/distant GPU cases; catch NaN/Infinity, singular derivatives, and aliasing | See executed traceability |
| P3-R11 | Every declared surface control enforces its advertised response | Material family schemas/shaders | Representative role/control changes plus invalid/boundary cases; catch inert controls, incorrect role bindings, or unsupported combinations | See executed traceability |
| P3-R12 | Glass, recesses, and facade variation support the reference | Glass/material families, building definitions | Oblique/close/distant facade captures and movement review; catch flat repeated windows, inconsistent sky response, and facade-only detail | See executed traceability |
| P3-R13 | Snow thickness and support geometry agree | Surface/prop/building generators | Roof/ledge/bench/path/ground views, supporting-plane/envelope assertions; catch floating snow, penetration, gaps, and repeated silhouette defects | See executed traceability |
| P3-R14 | Standard and custom shaders share the documented display pipeline | Renderer, sky/weather/material shaders | Controlled linear/color fixtures and actual canvas/render-target variants; catch double conversion, missing tone mapping, and incompatible emissive output | See executed traceability |
| P3-R15 | Light, sky, fog, and shadows remain coherent across supported views | Environment/profile builders, shadow setup | Lit/diagnostic pairs, camera movement, near/far coverage boundaries; catch dark unreadable forms, sky clipping, fog seams, and invalid shadow coverage | See executed traceability |
| P3-R16 | Lamp geometry, emission, illumination, and budgets agree | Lighting family, profile resolver | Source/affected-surface captures, world-frame/range checks, over-budget scenes; catch detached pools, silent light loss, or unbounded allocation | See executed traceability |
| P3-R17 | Weather appearance responds to projection and actual hardware | Snowfall renderer/profile, capability checks | FOV/viewport/pixel-ratio changes, near/far flakes, hardware limit boundary; catch inconsistent size, saturation, or unsupported silent fallback | See executed traceability |
| P3-R18 | Fixed weather time and transformed exclusions remain correct | Weather, viewer/presentation | Actual canvas uniforms and frames for transformed/edited owners and rooms; catch indoor snow, double transforms, non-finite time/camera arithmetic | See executed traceability |
| P3-R19 | Reference courtyard remains complete and freely explorable | New authored scene, versioned family improvements | Window/outside/reverse/ground/overview/side/rear views and interactive review; catch camera-dependent geometry and spatial contradictions | See executed traceability |
| P3-R20 | Geometry improvements preserve semantic and version contracts | Definition/template registry, layouts, scene edits | New-version resolution, old geometry fixtures, anchor/envelope matches, repaired networks; catch silent type changes or dangling attachments | See executed traceability |
| P3-R21 | The same exact new profile transfers to independent layouts | Compact/linear visual examples | Public application, actual captures, fresh reload; catch scene-ID/camera-ID branches or duplicated scene-local visual rules | See executed traceability |
| P3-R22 | Agent tools discover, migrate, edit, inspect, and render the contract | Catalog, CLI, public API, documentation | Process acceptance using documented entry points and temporary files; catch private-only operations, malformed JSON output, and incompatible existing flags | See executed traceability |
| P3-R23 | Capture records actual effective visual state and diagnostic modes | Capture/controller/manifest | Compare manifest to committed runtime/canvas; saved/supplied view cases; catch stale profile hashes, hidden review toggles, or model-only success | See executed traceability |
| P3-R24 | Diagnostic review is transient and restores presentation state | Viewer/review controls, capture requests | Toggle/restore across successful and failed captures; compare authored export/revision and renderer state; catch persistent diagnostic edits | See executed traceability |
| P3-R25 | Every enabled visible shader variant passes preparation | Adapter and any new rendering passes | Inject faults in canvas-only, target, shadow, and enabled optional variants; catch committing a candidate whose final draw fails | See executed traceability |
| P3-R26 | Visual resources and asynchronous tooling remain bounded/owned | Resources, profile limits, preview/capture | Allocation measurements, repeated replace/reject/dispose, cancellation and port-conflict tests; catch leaks, orphan processes, and unbounded work | See executed traceability |
| P3-R27 | Failed edits/migrations/captures preserve source and artifacts | Runtime and CLI publication | Invalid data, filesystem write/promotion fault, browser/shader failure, interruption; compare prior authored bytes, revision, frames, and manifest | See executed traceability |
| P3-R28 | Fixed-state rendering has reproducible comparison evidence | Visual review suite, fixtures/manifests | Same-state repeat/reload captures on recorded graphics environment; catch new randomness, camera drift, or indiscriminate baseline replacement | See executed traceability |
| P3-R29 | Legacy guarantees and construction workflows still pass | Existing test suites and original fixtures | Node/CLI/browser/visual/build checks including F1–F3, graph/anchor semantics, atomicity and transformed weather; catch compatibility regressions | See executed traceability |
| P3-R30 | Technical verification and agreed visual quality are both evidenced | Verification report and visual acceptance record | Trace every row and reference observation to evidence; record user acceptance and unresolved corrections; catch technical-only or premature closure | See executed traceability |

## Verification strategy and evidence

Use existing Node, process-level CLI, Playwright, visual-comparison, and build workflows. Add tests where new behavior or adversarial guarantees require them. Technical documentation examples run through their real public entry points.

Maintain separate evidence sets:

- Legacy compatibility: original version 1 scenes, captured settings, and historical comparison thresholds.
- New-system regression: deterministic fixtures at frozen profile/definition versions, views, presentation time, viewport, pixel ratio, and recorded graphics environment.
- Reference quality: before/after captures, diagnostic pairs, annotated observations, spatial review, and explicit acceptance decisions.

Define new comparison tolerances from repeated same-state captures and documented renderer variation. Pixel comparisons verify regressions; a reference-quality decision uses the review criteria and actual spatial result. Preserve original evidence when adding approved new baselines. Capture batches stay within the existing CLI's bounded frame/viewport contract or use additional independent bundles.

Record supported numeric ranges and resource budgets in the schemas and verification contracts before marking their requirements complete. Measure shader variants, draw calls, triangles/instances, particles, active lights, shadow/target allocations, owned textures/resources, load/edit cost, and capture cost on named scenes and hardware. Derive limits from those supported workloads and arithmetic headroom. This plan introduces no frame-rate or completion-time promise.

Evidence lives in `docs/verification/phase-3/`, including the expanded traceability matrix, frozen contracts, reference brief, before/after manifests and frames, numeric/resource analysis, executed test outputs, spatial review, visual acceptance, and final report. Proposed code boundaries are `src/engine/visual/` for contracts/resolution, shared rendering/material modules for implementation, and existing family modules for generated structure. Final paths must be recorded in traceability.

## Definition of done

Checked items record technical verification and developer review. Explicit user visual acceptance remains a separate open gate.

- [x] Exact-version visual profiles have accurate discovery, schemas, defaults, units, limits, and examples.
- [x] Version 2 scenes persist a single authored visual record; version 1 behavior remains supported.
- [x] Explicit migration preserves legacy effective appearance and world semantics.
- [x] Agents can discover, apply, inspect, reset, export/reload, preview, and capture visual settings through public tools.
- [x] Materials have declared metric frames, stable variation, filtered detail, and verified finite shader inputs.
- [x] Light, sky, atmosphere, lamps, shadows, and display conversion form a coherent verified pipeline.
- [x] Snow surfaces and falling snow address the reference brief across camera positions and supported display conditions.
- [x] The separate winter reference scene is a complete explorable courtyard with coherent semantics.
- [x] The same new profile renders distinct compact and linear examples through shared capabilities.
- [x] Actual capture provenance includes effective visual state, renderer settings, and every diagnostic override.
- [x] Rejected operations preserve committed worlds and prior files; owned resources/processes are cleaned up.
- [x] Required Node, CLI, browser, visual, build, boundary, and negative checks pass with linked evidence.
- [x] Historical compatibility fixtures remain preserved and passing.
- [ ] Every in-scope matrix row is fully verified; partial/deferred work is identified explicitly.
- [ ] The user has accepted the presented visual result, and the accepted scene/profile revisions are recorded.

## Closure self-review

Re-read the master plan, this specification, the reference brief, and the completed traceability matrix. Look for split authored/effective settings, silent schema/profile substitution, shader-cache collisions, untested canvas variants, missing role consumers, camera-specific appearance hacks, altered structural randomness, dangling anchors, false shadow coverage, non-finite composite arithmetic, resource leaks, unbounded waits, and damaged capture replacement.

Compare claims to actual before/after frames and explored views. Report verified behavior, partial implementations, deferred scope, and pending visual acceptance separately. Phase 3 closes when its engine guarantees and the agreed visual result both have direct evidence.
