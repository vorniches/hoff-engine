# Story visual coherence: characters, light and motion

Status: proposed implementation plan. Implementation remains outstanding.

Baseline: commit `659a83e` on `production-pipeline`. This plan was prepared on `codex/story-visual-coherence` after reviewing the current sources and browser frames from `habitat`, `monkey-patch` and `moxie`.

Parent: [Story mode](story-mode.md). Current visual authority: [Story art direction](../story-art-direction.md). Existing asset inventory and review states: [Story catalog](../story-catalog.md).

## Intended result

Make the world feel like a coherent early-2000s game built around recognizable people, rooms and objects. Deus Ex remains the association established in the art direction. Realism here comes from believable proportions, material scale, local illumination, contact and weight, expressed through deliberately coarse assets.

Preserve the character of the current faces: blunt expressions, rough portraits and awkward game-like geometry. Preserve mitten hands and the accepted machine core and chimp. Improve the relationship between these assets and their surroundings.

The owner requested a plan following a visual review. This document describes future implementation; its existence records neither completed work nor visual acceptance.

## Evidence and diagnosis

The following observations are specific to the reviewed baseline. Interpretations explain the proposed work and remain subject to comparison captures.

| Evidence | Interpretation and consequence |
| --- | --- |
| `src/actors/materials.js` uses linear texture magnification. `src/story/look/photo.js` uses nearest magnification; legacy surfaces use procedural materials. | Faces, garments, room surfaces and props have visibly different texture treatments. Establish an intentional material hierarchy and compare filtering variants together. |
| The studio portrait combines a detailed face and hair with a plain ear, neck and shirt panels. The bedroom view shows prominent mottling across the red shirt. | Concentrate on continuity across adjacent parts and cloth structure. The existing portrait is the visual anchor. |
| `src/actors/model.js` already constructs shaped body sections, skinned sleeves, head variants and hair. | Refine the existing construction and deformation. A full character replacement would discard useful work. |
| `office-night` uses directional light, hemisphere fill and environment illumination. The office floor and several props remain `legacy` in the catalog. | Material migration and light balance both contribute to the office result. Compare them independently before combining changes. |
| The bedroom contains local lamps and screen illumination; its reviewed wide frame has deep black areas and a broad wall highlight. | Preserve the local sources while improving readable shadow structure and contact. Increasing global brightness alone would flatten the room. |
| `applyPose` uses sine-driven limb cycles and identical time-based breathing. Named poses share a direct parameter blend. | Movement needs authored phases, body weight and staggered joint timing. Idle variation should follow stable actor identity. |
| `Timeline.groundFeet` adjusts pelvis and leg height using the current sole position. It stores no world-space stance target. | Ground height correction leaves horizontal stance drift possible. Introduce analytic stance targets along the authored path. |
| A browser probe of `moxie` showed the right sole at ground height at story times 22.9, 23.0 and 23.1, while its world X changed from -8.250 to -8.313 to -8.435. | This is direct evidence of horizontal sliding during apparent support. Retain this interval as a regression case alongside an isolated walk fixture. |
| The shared post chain includes bloom, vignette and grain; stories supply their own overrides. | Compare a clean diagnostic render with the authored finish to separate texture, lighting and post contributions. |

The browser review sampled frames and sole coordinates. Full playback review, performance measurements and implementation verification remain outstanding. The current art direction intentionally mixes rough game conventions; the coherence diagnosis is an artistic assessment supported by the observations above.

## Scope and preserved behavior

- Build an engine-owned reference cabinet using existing character and prop builders, with a desk, computer, window and practical ceiling light. Keep the fixture generic under `engine/examples/`; production stories and channel content stay under `shorts/`.
- Refine character surface continuity, garment shape and selected shading boundaries. Preserve face identities, seed behavior, hair choices, outfit choices, colors, mitten articulation and sockets.
- Refine photo-textured surfaces and device silhouettes in the reference cabinet and the existing bedroom, studio and office. Migrate only the legacy assets used by those review views. The American street remains a compatibility and walking review case.
- Add source-based interior lighting, readable shadows and contact darkening in those locations. Reuse the current light rig, location presets and set isolation.
- Improve walking, starts, stops, turns, idle motion and action transitions through the current actor and timeline APIs.
- Add a clean diagnostic look and compare post treatments while preserving authored story overrides.
- Preserve exact story timing, voice alignment, contact sound synchronization, live monitor feeds and the existing frame/export path.

Camera movement remains an owner experiment. Existing shot positions, targets, fields of view and cuts are preserved. Static cameras in the diagnostic fixture are comparison instruments. Camera redesign is outside this implementation scope.

Also outside scope: new production stories, a general asset importer, a new renderer, full character replacement, high-detail hands, facial performance capture, general physics, navigation redesign and a complete street or vehicle rebuild. The accepted chimp keeps its specific art-direction exception for painted fur. Existing voice-driven frame holds retain their current contract.

## Visual decisions to compare

The current art direction specifies flat shading, hard texture magnification, small palettes and additive light geometry. Some proposals below adjust how those rules apply. Record the selected changes in `story-art-direction.md` before implementing visible work, identifying them as candidates until owner review. Preserve existing accepted assets and catalog review states throughout the experiment.

### Characters and materials

- Keep the current face as the comparison anchor. Extend sampled skin treatment to ears and neck, matching color and texel scale at the boundary. Check the under-jaw darkening shader under upward and downward head rotations.
- Shape clothing around shoulders, elbows, waist and cuffs. Use broad folds associated with cut and bending. Correct conspicuous shoulder and sleeve seams through geometry, UVs and skin weights.
- Carry material-specific information in the diffuse image: seams, collars, cuffs and directional wear. Reduce high-contrast mottling that competes with the silhouette. Reuse documented photo sources and atlases.
- Compare the existing filtering split with coherent filtered and hard-texel variants. Select texture scale, filtering and contrast as a group using wide and close views. Palette reduction remains a candidate technique whose visible effect must support the chosen look.
- Keep silhouette corners and deliberate material boundaries crisp. Compare selective normal smoothing on curved skin and fabric against current shading. Retain low-polygon silhouettes and faceted hard objects.
- Preserve the current texture resolution as the starting point. Change individual assets only when the actual view demonstrates insufficient structure or excessive noise, and document the reason.
- Refine reference-device geometry where a photographed face contains a recess or projection that the silhouette must express. Existing rectified photos remain the source of visible controls and surface detail.

### Light and finish

- Anchor interior illumination to visible windows, fixtures and screens. Tune local falloff and reduce competing global fill where it washes out shape. Use separate day and night review views of the same cabinet.
- Compare restrained precomputed diffuse or vertex darkening at wall joins, under furniture and around structural recesses. Keep static room darkening separate from moving character and prop contacts. Record ownership and disposal for any added assets.
- Check dynamic feet, seat, palm and held-object contact under actual poses. A contact treatment must follow its object and remain attached to its supporting surface.
- Inspect warm and cool areas with the grade near neutral. Preserve readable faces and shadow-side forms, including the bedroom's dark areas.
- Use an explicit diagnostic override to disable grain, vignette and bloom without editing story assets. Return to the authored treatment for final comparison. Keep additive halos and beams around selected sources; select any bloom reduction from paired captures.
- Apply story-specific changes through story presets and overrides. The shared post chain also serves the courtyard and requires compatibility coverage.

### Motion and weight

- Replace the walking cycle with explicit support and swing phases. Derive each stance anchor from the authored path at its contact time, so an arbitrary seek reconstructs the same target. Hold that target in world space during support and solve the leg to it.
- Reconcile stride, path speed, root position and reachable leg length. Keep the prescribed route and endpoint. Define a deterministic release or replant rule for interrupted steps, sharp turns, changes of support and unreachable targets.
- Give start, stop and turn actions a weight transfer. Let pelvis and torso respond to the supporting leg and facing change. Carrying and one-handed walking keep their arm constraints.
- Extend the current pose transition with staged timing for head, torso and limbs. Introduce reusable action phases for notice, stop typing, turn, reach, grasp, release, sit and stand. Define the phase source once so action expansion and timeline evaluation agree.
- Preserve current durations and authored contact instants. A hand reaches an object before attachment changes; a released object follows the existing release contract. Short actions compress their phases predictably. Interrupted actions reconstruct the currently active constraints.
- Give idle cycles stable actor-specific phase and amplitude, plus sparse deterministic weight shifts where support permits. Keep typing strikes as the shared source for finger motion, hand lift and sound.
- Evaluate all motion from identity, authored tracks and story time. Live play, pause, reverse seek, monitor feeds and exported frames must reconstruct equivalent states. Avoid accumulated frame history, wall-clock motion and per-frame random choices.

## Work sequence and review gates

### Baseline and reference cabinet

Read the art direction, catalog and current actor/contact contracts. Save fixed-camera wide views, portraits and material close-ups, plus movement clips and coordinate probes, against the baseline commit. Record actual viewport, renderer, device pixel ratio, tone mapping, post settings, story/output time and voice-warp state. Use identity warp for direct motion comparisons, then exercise the real voice-warp path separately.

Build the generic cabinet with existing builders. Add diagnostic variants for base color, lighting and clean finish only where necessary for comparison. Give captures explicit variant names and reuse the exact same camera and time across variants.

Gate: baseline evidence exists, the fixture reproduces the suspected defects, and every matrix row below has a concrete test location and acceptance measurement before behavioral coding begins.

### Character and surface coherence

Compare material variants in the cabinet, then refine skin continuity, clothing and reference-device geometry. Preserve identities and interfaces. Verify both a pose at rest and the most bent reviewed poses. Record selected material and shading rules in the art direction; update catalog descriptions for assets actually changed.

Gate: matched views demonstrate continuity and readable material structure. Owner visual review remains a distinct pending status until supplied; technical checks support that review.

### Interior light and finish

Tune the cabinet, bedroom, studio and office independently. Apply clean-versus-authored post comparisons. Verify local lighting in monitor feeds and across set switches, including switching back to a previously visited set.

Gate: light sources explain the large light areas, faces remain readable, contacts hold, and the courtyard keeps its previous treatment.

### Contact-aware movement and staged actions

Implement analytic stance anchors and transition phases through the shared actor/timeline layers. Verify straight and turning walks, carrying, start/stop, sitting, typing and prop handover. Use production story intervals as regression views while keeping generic tests inside the engine.

Gate: adversarial motion tests pass and real-time playback agrees with the captured and directly sought states.

### Integration and evidence

Review the affected production scenes with their authored camera experiments and voice warps intact. Compare fixed-frame exports with player frames. Complete the matrix, run the applicable suites, and record a report under `docs/verification/story-visual-coherence/`. Link approved visual evidence and explicitly list unresolved review items.

## Requirement traceability

All in-scope rows are planned and implementation is outstanding. During implementation, replace that status with implemented, partial or blocked and link actual evidence. Each verification label below names a required case to add or extend in the relevant unit, integration or browser suite; it denotes planned coverage.

| ID | Requirement and implementation location | Verification and failure caught | Status |
| --- | --- | --- | --- |
| V-REFERENCE | Generic reference cabinet and reproducible capture setup in `examples/` and browser fixtures | Matched-view capture records actual render/time/warp settings; catches comparisons that silently change camera, exposure or playback time | Planned |
| V-IDENTITY | Preserve faces, hair, seeds, colors and mittens in `src/actors/model.js`, `appearance.js`, `materials.js` | Extend `story-actors.test.js`; repeat identities across actor IDs, rotate heads and bend hands; catches identity drift and lost articulation | Planned |
| V-SURFACE | Coherent filtering, skin continuity, garment shape and selected normals in actor materials/model and `story/look/` | Wide/portrait/bent-pose captures plus UV and deformation assertions; catches skin seams, stretched cloth, joint gaps and texture swimming | Planned |
| V-PROPS | Refine used cabinet/room assets in `retro-props.js`, `props.js`, and the bedroom/studio/office builders | Silhouette captures plus bounds, sockets and contact regressions; catches photo-only recesses that fail in profile and moved interaction points | Planned |
| V-LIGHT | Source-based day/night lighting and contact treatment in `look/light.js` and room builders | Source-isolation and occlusion views; moving actor/prop cases; catches washed-out forms, light leaks and detached contact darkening | Planned |
| V-FINISH | Clean diagnostic override and selected finish in player/look settings; shared `visual/post.js` only as required | Toggle diagnostic treatment and restore authored overrides; compare courtyard; catches leaked settings, hidden overrides and shared-render regressions | Planned |
| M-STANCE | World-space support anchors in `timeline.js` and actor leg solving | Sample sole world position across every support interval, including the recorded `moxie` interval; catches horizontal slide despite correct ground height | Planned |
| M-PATH | Reachable steps and weight transfer in `poses.js`, timeline path evaluation and action expansion | Starts, stops, turns, reverse routes, support-height changes, unreachable targets and interrupted walks; catches root teleporting, stretched limbs, floor penetration and unstable replants | Planned |
| M-ACTIONS | Staged head/body/limb transitions in `actions.js`, `poses.js`, `timeline.js` | Interrupt reach, type, sit, stand and handover; check constraints across boundaries; catches premature attachments, sudden pose resets and competing arm solvers | Planned |
| M-IDLE | Stable identity-based idle variation in actor pose evaluation | Same actor/time repeats; different actor identities differ; seated and carrying constraints remain valid; catches synchronized idles and drifting support | Planned |
| M-TIME | Pure time-based reconstruction through timeline/player/warp | Direct seek, forward play, reverse seek, repeated pause, non-monotonic feed renders and export agree; catches frame-history dependence and wall-clock noise | Planned |
| M-AUDIO | Preserve typing and contact synchronization through poses, actions and cue generation | Compare strikes, grips, releases and sounds under identity and voice warp; catches separated sound/picture event sources | Planned |
| C-SETS | Preserve local light selection and monitor feeds in build/player | Alternate day/night sets and feeds, return to each set, seek out of order; catches light leakage, changed shadow state and stale treatment | Planned |
| C-API | Preserve actor/prop interfaces and authored story timing | Existing actor, pipeline, contact and export checks plus affected story review; catches changed sockets, colors, durations, holds and voice alignment | Planned |
| C-RESOURCES | Bounded motion evaluation and owned render resources in changed modules | Long-time direct seeks, repeated seek/feed/render and create/dispose cycles; catches scanning from story start, growing per-frame caches and disposing shared atlas resources | Planned |
| C-VALIDATION | Finite supported inputs for any new settings in their owning resolver | Reject non-finite values and invalid ranges before replacing active state; catches invalid GPU inputs and broken existing frames after rejection | Planned |
| C-STYLE | Art direction, catalog and sources document actual selected changes | Check licenses, source provenance, reused builders and review states; catches undocumented assets and promotion to accepted without owner review | Planned |
| C-REGRESSION | Existing courtyard, CLI and scene guarantees retain compatibility | Applicable engine suites and existing visual fixtures; catches changed shared defaults, lifecycle behavior or preserved authored state | Planned |
| X-CAMERA | Production shot redesign | Confirm the implementation diff preserves authored shot tracks | Out of scope |
| X-REBUILD | Complete street, vehicle, chimp or face replacement | Review scope against changed asset inventory | Out of scope |

## Measurements and test execution

Before coding each motion guarantee, define its acceptance tolerance from the rig scale, solver precision and captured baseline. Record the exact value and rationale in the verification fixture. Stance verification measures world-space displacement over a declared support interval, with planned endpoint releases excluded explicitly. Reach verification measures both socket distance and palm orientation. Frame comparisons use a matched browser/GPU and separate numeric pose equality from rendering variation.

Performance comparisons use the same machine, viewport, cast, lights and capture route. Record baseline and candidate CPU evaluation time, render time, draw calls and resource counts. Determine the supported evaluation bounds and a justified regression budget from these measurements before adding costly solvers or lighting features. Keep per-query motion work bounded by the active path/action segment and its contact neighborhood. Any precomputed indexes are owned by the compiled story and released with it.

Run the focused suites while developing, then the required engine checks from `engine/`:

```sh
npm test
npm run test:cli
npm run test:browser
npm run test:visual
npm run build
```

Run `npm run build` from the repository root for workspace integration. Capture and watch the affected scenes through the actual story player, inspect browser errors and shader diagnostics, and verify the actual frame/export route. Report automated results and visual judgments separately. Current reports and accepted baselines remain preserved; candidate artifacts go to a fresh directory.

Before closing implementation, self-review specifically for stance-lock bypasses, duplicated contact timing, arm-constraint conflicts, history-dependent replants, unbounded seek work, shared texture disposal, stale set lighting, changed story timing and diagnostic overrides leaking into export.

## Definition of done

Every in-scope matrix row has an enforcing implementation and linked verification, including its failure case. The generic cabinet and affected room views demonstrate the selected visual treatment; motion clips demonstrate stable support, weight and action ordering. Existing faces, mittens, accepted assets, production cameras, timing and public interfaces remain covered by regressions. Applicable checks pass, performance and resource behavior are measured, and documentation records the actual selected rules and asset provenance.

Report technical completion, pending owner visual review, partial items and deferred scope separately. A successful build, a new option, or an isolated attractive frame establishes only the behavior it directly verifies. Final visual acceptance is recorded when the owner reviews the candidate.
