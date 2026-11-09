# Phase 2: Construction Library and Agent Workflow

Status: implemented and verified. Evidence: [implementation report](../verification/phase-2/report.md), [requirement traceability](../verification/phase-2/traceability.md), and [observed fresh-context authoring acceptance](../verification/phase-2/agent-acceptance/acceptance.md).

Parent: [Project Master Plan](../master-plan.md).

Prerequisite: [Phase 1](phase-1.md), closed after [independent correction verification](../verification/phase-1/independent-recheck.md).

## Outcome

Make the managed world usable as a reusable construction system through a documented local agent workflow. A coding agent can discover supported building blocks, assemble a different courtyard, inspect its structure, apply targeted edits, validate the result, and obtain actual rendered review frames.

The construction library exposes meaningful structure for future activities: building entrances and floor elevations, object attachment frames, path endpoints, and explicit connections between locations.

The acceptance path is a fresh authored environment built through public interfaces. The existing courtyard remains a compatibility and visual-regression fixture.

## Scope

### Included

- A machine-readable catalog generated from registered construction definitions and templates.
- Complete authoring documentation for the existing object families and environment configuration.
- Semantic building layout, stable entrance/floor identifiers, and named local anchors.
- Reusable composition templates for compact and linear residential courtyards.
- Pure placement helpers and explicit assembly expansion into owned world objects.
- A static connection graph referencing current object anchors and path surfaces.
- Local CLI and programmatic construction operations using the phase 1 runtime.
- Actual browser preview, fixed-state frame capture, and renderer diagnostics for authored files.
- A project entry guide that a coding agent can follow in a fresh context.
- Independent example scenes, adversarial verification, and end-to-end authoring acceptance.

### Deferred

- Character motion, path following, doors opening, schedules, interactions, and autonomous gameplay.
- Collision-aware navigation, dynamic obstacles, general navmesh generation, or a physical walkability guarantee.
- Fully modeled apartment interiors and independently editable facade windows.
- Broad new architectural settings, geospatial reconstruction, and external asset services.
- Visual restyling and a general style-profile editor.
- Remote agent protocols, hosted accounts, a visual scene editor, or multi-user collaboration.
- Published distribution packages, video recording, streaming, and event replay.
- Automatic natural-language interpretation inside the engine. The coding agent translates user intent into documented construction operations.

## Starting point

Phase 1 provides validated scene data, stable IDs, hierarchy, normalized parameters, local construction seeds, instance ownership, atomic candidate publication, and export/reload. It also provides the local `WorldRuntime`, browser `window.world` bridge, and presentation operations.

The current catalog covers apartment blocks, a window room, terrain, paths, hoops, shelters, benches, vehicles, trees, snow banks, playground equipment, drying racks, lamps, and snowfall. Definition schemas exist, while their authoring descriptions and construction semantics remain limited.

The current validator script reports scene validity. Browser startup imports the original courtyard directly. The current workflow requires source knowledge and manual browser-console operations to author and inspect another scene.

Phase 2 builds on the corrected phase 1 contracts. Bounded construction, finite GPU inputs, validation before publication, candidate cleanup, and checking the actual canvas shader variant remain required regressions.

## Acceptance exercise

Starting from the project entry documentation and public tools:

1. Discover the object and template catalog, supported versions, parameters, defaults, units, references, and limits.
2. Inspect the residential building family and the available courtyard compositions.
3. Instantiate an explicitly named composition with authored dimensions, seed, object IDs, and a supported environment profile.
4. Export its expanded scene to a new file, validate it, and load it in the browser.
5. Inspect a building's floors, entrances, and anchor positions; query the authored connections from an entrance approach to a path location.
6. Move a building, change its supported parameters, and repair any affected connection in one candidate command batch.
7. Verify unrelated objects retain their IDs and local generated details.
8. Capture saved and supplied camera views at an explicit weather time, with renderer diagnostics.
9. Create a different courtyard arrangement using the same object families.
10. Load the exported scenes in a fresh process and verify their structure and rendered output.
11. Attempt invalid construction parameters, an invalid anchor reference, a disconnected route query, and a failed shader preparation. Verify actionable results, preserved valid state, and a successful corrected retry.

Record the actor used for this exercise, the task description, commands, diagnostics, authored files, and review frames. An agent-authored acceptance result requires an observed fresh-context agent run; a scripted test is labeled as automation evidence.

## Construction definition contract

### Catalog metadata

Extend the registry with serializable descriptions, sourced from the same definitions used by validation and generation.

Each catalog entry includes:

- Type key, type version, display name, and family/category.
- Parameter schema, declared defaults, units, and descriptions.
- Supported references and their target types.
- Geometry and allocation limits with their rationale.
- Available semantic outputs and anchor kinds.
- Valid authoring examples and relevant limitations.

Document the existing environment profile through the same discovery surface. Catalog descriptions are detached JSON data. Functions, live materials, and mutable registry internals remain internal to the engine.

The parameter schema is the source of accepted values. Catalog documentation references or derives those constraints. A schema/documentation consistency test catches disagreement.

### Version compatibility

Retain scene format version 1 by adding capabilities through registered object types, definition descriptions, and existing type-specific `params` containers.

Preserve the current meaning of existing type-version pairs. A construction change that alters parameter meaning, defaults, or generated structure gets a new type version. Extend registry lookup and internal consumers to resolve an exact `(type, typeVersion)` pair where version coexistence is needed. Existing phase 1 documents continue to resolve their original definitions.

Names of new types and operations in this document are proposed contracts. Final names must be frozen in schemas and public documentation before their implementation steps are marked complete.

### Definition organization

Extract the current monolithic generator collection into family modules behind the registry. Keep shared geometry helpers and material creation separate from authored placement.

Each family provides its parameter contract, pure structural layout where applicable, owned geometry generation, semantic description, and examples. Refactoring retains the original fixture's geometry, seeds, lighting, and material settings.

Local coordinate conventions and material coordinate behavior must be visible in the family documentation. Bounds used for placement include the supported generator's protrusions and attached geometry, such as balconies or roof overhangs.

## Semantic layout and anchors

### Shared structural computation

Introduce a pure layout function for definitions that expose structure. It operates on validated parameters and construction inputs and returns local structural data before rendering allocation.

Building geometry and semantic output consume the same layout result. Avoid separate formulas for a visible entrance and its reported coordinates.

The initial apartment family exposes:

- Floor identifiers and elevations derived from the supported floor count.
- Entrance identifiers tied to the corresponding generated entrance geometry.
- An exterior approach anchor and a landing/door-location anchor for each entrance.
- Named attachment frames needed for window-room placement and external composition.
- An appropriate generated envelope for layout checks.

Floor records describe structural elevations. Entrance anchors identify actual exterior geometry and interaction locations for later activities. Character traversal and interior accessibility are implemented in the simulation phase.

### Anchor records

A derived anchor contains its owner object ID, stable local anchor ID, kind, local frame, world frame, and descriptive capabilities. Use the existing meter/radian/Y-up transform conventions.

A reference addresses an anchor by `{objectId, anchorId}`. IDs follow semantic structure, such as entrance or path-end identity, independently of instance indexes or render order. An unrelated visual variation preserves anchor IDs. A structural edit that removes an anchor invalidates surviving references until the edit also repairs them.

Inspection returns derived snapshots. Local layout data is reproducible from committed authored inputs. World frames are resolved from the current object hierarchy and commit revision.

### Initial semantic coverage

| Family | Required output |
| --- | --- |
| Apartment block | Floors, entrances, approach/landing anchors, attachment frames, envelope |
| Window room | Existing local exclusion shape plus attachment/observation frames |
| Path surface | Endpoint and centerline anchors, local surface bounds |
| Bench | Placement frame and descriptive seating locations |
| Lamp | Base and light-location frames |
| Shelter | Envelope and approach frame |
| Remaining existing props | Documented local origin and generated envelope sufficient for supported composition |

Expose a semantic output only when it is implemented and verified. Every required family above must meet its stated coverage before phase closure.

### Placement semantics

Provide a pure `placeAtAnchor` helper that computes an ordinary authored transform from an anchor frame, an explicit offset, and the selected parent coordinate space.

Placement resolves against a specified committed snapshot. The result is stored using phase 1 transforms. Parent translation, rotation, and scale propagate normally afterward. Structural parameter changes can move the source anchor; callers explicitly reapply placement when they want to follow that changed anchor.

This phase uses resolved placements. Persistent live anchor-binding behavior is deferred. Documentation and tests must demonstrate this distinction through actual edit results.

## Composition templates

### Expansion model

A versioned composition template accepts a validated configuration and produces an expanded scene or an ordered command batch containing ordinary objects.

The expanded authored scene becomes the saved source of truth. Template inputs serve as construction requests; the runtime uses the expanded objects after publication. Re-running a template is an explicit operation with documented replacement behavior.

Use a grouping definition with ordinary transforms and no geometry for an assembly root. Children remain individually inspectable and editable. A template instance receives an explicit ID namespace; generated child IDs derive from stable roles in that namespace.

### Initial compositions

Implement compact-courtyard and linear-courtyard compositions using the same registered apartment and street-object families. Both expose supported dimensions, building configuration, object selection, seed, and placement choices through their schemas.

A composition must establish a coherent layout within its documented parameter envelope:

- Generated building envelopes respect the template's explicit layout clearances.
- Intended parent/attachment overlaps are declared by the template.
- Paths, entrances, and the connection graph agree on locations.
- Props use reproducible placement and retained ownership.
- Saved review views cover the authored environment.

Layout limits and clearances must follow generator envelopes and declared configuration. Validate combinations before expansion. General arbitrary-scene collision resolution remains later work.

### Construction operations

Provide programmatic operations for catalog inspection, template expansion, anchor placement, and explicit assembly replacement. They produce candidate documents or commands and delegate validation/publication to the existing world runtime.

Assembly replacement identifies the old namespace/root explicitly. The default policy rejects an existing assembly. An explicit replacement policy replaces that root's complete owned descendant set, including manually edited or added children, with the requested expansion. The dry run lists every affected ID so the operation's extent is reviewable. Stable role IDs survive where the new composition retains those roles. Objects outside the selected assembly retain their authored data. Surviving external references require repairs in the same candidate or the replacement fails. Automatic merging of manual edits is deferred.

The dry-run result lists created, changed, removed, and reference-affected IDs. It describes the same resolved candidate later passed to execution. Live-world construction carries its source revision. Check that revision inside the serialized mutation/publication path and reject a stale construction request before replacing current state. The caller then inspects the new state and expands again. Existing phase 1 callers retain their documented operations; the construction path adds this explicit precondition.

## Static location connections

### Authored representation

Introduce a registered connection-network object whose validated `params` describe nodes and links using owner/anchor references. Keep this data inside scene format version 1's existing object structure.

Each node resolves to an existing compatible anchor. Links identify their supporting path surface or an explicitly declared entrance-approach connection. Path endpoints and segments are validated in the supporting surface's local coordinates.

The initial supported path graph uses planar horizontal path surfaces. Other surface orientations can remain visually valid objects while receiving an explicit unsupported-connection diagnostic if referenced by this graph.

### Connectivity contract

Resolve all connections against the candidate world before publication. Validate endpoint positions, supporting surfaces, finite derived distances, and compatible anchor kinds. Any tolerance used for coincident junctions is an explicit validated setting with a documented geometric purpose.

A missing anchor, an unsupported surface, or a gap beyond the declared junction tolerance produces an actionable error. The system preserves intentional disconnected components; a route query across them returns an explicit unreachable result.

A route query returns the referenced node/anchor sequence and the resolved world-space geometry of the authored connection. The graph establishes static declared connectivity. Collision-aware movement, door passage, and autonomous path following remain phase 4 work.

Moving or resizing an object revalidates affected connections. Candidate edits may repair references and geometry together. Failed connectivity validation preserves the previously committed world and presentation state.

## Agent-facing operations

### Public programmatic surface

Extend the public interfaces with:

| Operation | Required behavior |
| --- | --- |
| `listDefinitions()` / `describeDefinition(type, version)` | Return detached catalog data from registered contracts |
| `listTemplates()` / `describeTemplate(id, version)` | Discover supported compositions and their exact schemas |
| `inspectSemantics(objectId)` | Return structural layout and anchors at the committed revision |
| `resolveAnchor(reference)` | Return a validated local/world frame or structured diagnostic |
| `expandTemplate(request)` | Produce a validated candidate or command batch with a dry-run change description |
| `placeAtAnchor(request)` | Resolve an authored transform using explicit placement policy |
| `queryRoute(request)` | Resolve the static authored connection graph or report unreachable/invalid input |

Exact namespace placement should be documented consistently. The world runtime remains the publication boundary. Catalog and construction helpers maintain no alternate mutable scene.

### Local CLI

Add a local command entry point, proposed as `npm run scene -- <command>`. It uses public modules and documented requests.

| Command | Result |
| --- | --- |
| `catalog` | Definition and template summaries in JSON |
| `describe` | Full schema, defaults, semantics, examples, and limits for an exact definition/template version |
| `validate` | Structured scene and connection diagnostics |
| `inspect` | Normalized object, transform, semantics, and references from an authored file |
| `assemble` | Expanded authored scene and dry-run change description for a template request |
| `edit` | Apply the existing ordered commands to an authored file and export the result |
| `route` | Query declared static connectivity in a scene file |
| `preview` | Start an owned local viewer session for an explicit scene file |
| `capture` | Produce controlled browser frames and associated renderer diagnostics |

CLI design requirements:

- Requests accept explicit input, output, scene, definition version, and relevant camera settings.
- Machine output uses a documented JSON envelope with operation, success state, result, and diagnostics. Progress/server logs use stderr.
- Successful finite operations exit with zero; failed operations exit with a nonzero status and structured diagnostics.
- Unknown commands, flags, IDs, versions, and invalid files produce errors.
- Authored input files remain preserved unless an explicit overwrite operation targets that path.
- Writes use prepared complete content and a temporary sibling file before publication; failed construction or validation preserves existing output.
- Model-only and actual rendered validation are labeled distinctly in results.
- Definitions and template requests remain data; authored content is never evaluated as executable code.

The persistent `preview` command emits a ready result containing its local URL and session identity, then remains active until stopped. Shutdown releases only the child processes, browser contexts, and listeners owned by that session.

### Browser loading and capture

Provide a tooling startup path that accepts an explicit validated scene through the public runtime. Tooling startup can wait for its controller instead of automatically importing the original courtyard. Retain the existing ordinary development entry path.

`capture` owns or connects to a clearly identified compatible local viewer session. It loads the requested scene, waits for successful publication, applies the requested saved or explicit camera view, fixes weather time, renders, and captures the result.

Return the actual scene revision, selected view, viewport, weather time, render statistics, diagnostics, and output paths. A successful frame result requires successful shader preparation and a completed draw. Browser errors produce failure results, including failures that occur after preparation.

Use an owned staging directory for a capture bundle and publish it after success. The bundle includes frames and their diagnostic manifest. Existing artifact directories require an explicit documented replacement policy. Failed capture leaves prior artifacts intact.

All readiness and browser waits require bounded cancellation. Server startup, port conflicts, missing browser binaries, process interruption, and failed rendering must release owned resources. A capture run must preserve unrelated development sessions.

## Agent onboarding and documentation

Create an actual project entry guide and an agent-oriented workflow document. They direct the reader to the installed public tools, capability discovery, scene contracts, examples, validation, preview, and capture.

Document the workflow:

1. Discover the catalog and exact supported parameter contracts.
2. Choose or author a composition request and explicit IDs.
3. Expand and validate the candidate.
4. Inspect its object structure and connections.
5. Preview or capture the requested viewpoints.
6. Apply targeted corrections and validate again.
7. Export the authored result and repeat in a fresh session.

Use a task example that produces a different scene from the original courtyard. Document common errors with repair examples and show how to add a construction definition without changing the world runtime.

Document actual tested prerequisites and setup commands. Keep the phase 1 world API and scene-format documents synchronized with implemented additions. Generated catalog documentation must identify its registry source and version.

## Compatibility and invariants

- Original phase 1 scenes continue to load with their original definition semantics.
- Existing reference frames retain their reviewed rendering baseline.
- Object IDs, local construction seeds, ownership, and public snapshot behavior survive new construction operations.
- Semantic snapshots and connection queries resolve against one committed revision.
- Invalid anchors, references, template parameters, geometry budgets, and shader inputs are rejected before publication.
- Dry-run construction and execution use the same resolved candidate.
- Surviving external references remain correct across explicit assembly replacement, or the replacement fails with a repair diagnostic.
- Existing bounded generator loops, finite GPU inputs, shader checks, cleanup, and queue guarantees retain their tests.
- New metadata derives from the same structural layout used for corresponding geometry.
- CLI and browser access delegate to the existing engine interfaces.

## Implementation locations

These are planned boundaries. Implementation may refine paths while retaining the specified responsibilities and verification.

| Location | Responsibility |
| --- | --- |
| `src/engine/definitions/registry.js`, `contracts.js` | Version-aware discovery and serializable descriptions |
| `src/definitions/<family>/` | Family schemas, construction, pure layout, semantic descriptions, and examples |
| `src/engine/construction/catalog.js` | Definition/template discovery without render allocation |
| `src/engine/construction/anchors.js` | Local/world anchor resolution and placement |
| `src/engine/construction/templates.js` | Validated expansion and explicit assembly replacement |
| `src/engine/construction/connections.js` | Candidate graph validation and static route queries |
| `src/templates/` | Versioned compact and linear courtyard compositions |
| `src/engine/scene/validation.js`, `runtime.js` | Derived-reference validation and committed semantic inspection |
| `src/main.js`, `src/viewer.js` | Explicit tooling scene load and public preview/capture hooks |
| `scripts/scene.js` | CLI parsing and structured results |
| `scripts/lib/` | Atomic file operations and owned browser/server lifecycle |
| `scenes/examples/` | Expanded example scenes and authoring requests |
| `AGENTS.md`, `docs/agent-guide.md` | Project entry and end-to-end authoring guide |
| `docs/construction-library.md`, `docs/scene-cli.md` | Implemented construction, semantics, and CLI contracts |
| `tests/unit/`, `tests/integration/`, `tests/browser/`, `tests/cli/` | Contract, generation, process, and actual rendering verification |
| `docs/verification/phase-2/` | Traceability, acceptance records, frames, and implementation review |

## Implementation sequence

### Contracts and discovery

Freeze the catalog shape, semantic/anchor records, connection representation, command schemas, and template request contracts. Extend version resolution and implement discovery against the existing library.

Exit condition: an external reader can obtain exact usable parameter contracts through the public interface, with unknown versions rejected.

### Construction semantics

Extract family modules and shared structural layout. Add verified building entrances/floors, anchor resolution, path semantics, and static graph validation/querying.

Exit condition: semantic positions match generated geometry and follow current object transforms; invalid or stale references block publication.

### Reusable compositions

Implement grouping, placement helpers, compact and linear compositions, dry-run output, and explicit replacement behavior. Create example scenes through these same tools.

Exit condition: different arrangements use the same families and remain individually editable; deterministic expansion and reference behavior pass adversarial tests.

### Agent tools and browser review

Implement CLI operations, explicit scene startup, owned preview sessions, controlled capture bundles, and diagnostics. Add the project entry guide and example workflow.

Exit condition: the full discover/assemble/validate/inspect/capture/edit/export path runs through documented public interfaces.

### Acceptance and compatibility review

Run the authoring acceptance exercise from a fresh context, preserve evidence, rerun phase 1 regressions, and review all example views and original baseline comparisons.

Exit condition: every in-scope requirement below is enforced and verified. Record remaining deferred features separately.

## Requirements and verification matrix

The statuses below record enforced behavior and executed verification. Exact implementation paths and test names are indexed in the linked traceability and evidence files. Deferred scope remains listed separately.

| ID | Requirement | Implementation | Verification and failure to catch | Status |
| --- | --- | --- | --- | --- |
| P2-R01 | Catalog metadata matches accepted construction contracts | Registry, catalog | Unit: compare schemas/defaults/limits with validation; catch stale or invented parameters | Complete |
| P2-R02 | Exact type/template versions and phase 1 compatibility | Registry, templates | Unit/integration: coexistence, unknown versions, old fixture load; catch silent version substitution | Complete |
| P2-R03 | Detached discovery and inspection without rendering allocation | Catalog, semantics | Unit: mutation attempts and allocation instrumentation; catch leaked mutable state or GPU work during discovery | Complete |
| P2-R04 | Geometry and semantics share structural layout | Family layout/generators | Integration: entrance/floor/anchor records matched to corresponding generated parts; catch decorative metadata detached from geometry | Complete |
| P2-R05 | Required semantic coverage is implemented per family | Family modules | Inventory and representative generation tests; catch empty semantic placeholders labeled as supported | Complete |
| P2-R06 | Anchors compose with hierarchy and have stable identities | Anchors, world transforms | Unit/integration: rotate, scale, reparent, reorder, unrelated variation; catch stale world frames or render-index IDs | Complete |
| P2-R07 | Placement has explicit snapshot and offset semantics | Placement helper | Unit: rotated parent frames, explicit re-placement after structural edit; catch double transforms or implied live binding | Complete |
| P2-R08 | Missing/removed/wrong-kind anchors block invalid candidates | Validation, runtime | Integration: structural edit removes a referenced entrance, then repaired batch succeeds; catch dangling semantic references | Complete |
| P2-R09 | Template expansion uses ordinary owned objects and stable namespaced IDs | Templates, grouping | Integration: inspect/edit/delete generated members; catch hidden monolithic geometry or ID collisions | Complete |
| P2-R10 | Compositions respect their documented layout envelope | Template validation/layout | Boundary and invalid-combination cases; check envelopes, clearances, intended overlaps, and paths; catch unsupported geometry placement | Complete |
| P2-R11 | Expansion is deterministic and dry-run matches execution | Construction requests, runtime | Repeated/reordered construction inputs, candidate digest comparison, and stale-revision rejection; catch fresh randomness, double expansion, or lost intervening edits | Complete |
| P2-R12 | Replacement handles manual edits and external references explicitly | Templates, candidate commands | Integration: existing-assembly rejection, explicit replacement of edited children, surviving roles, external links, failure rollback; catch implicit replacement or broken references | Complete |
| P2-R13 | Connection graph validates actual referenced geometry | Connections, path layout | Unit/integration: gap, wrong surface, off-surface endpoint, unsupported orientation, non-finite distance; catch imaginary traversable connections | Complete |
| P2-R14 | Route queries return correct static connectivity | Connections, public query | Connected/disconnected/cyclic graph cases, transformed paths, unknown endpoints; catch teleporting or fabricated successful routes | Complete |
| P2-R15 | Derived semantics and connection data agree with committed state | Runtime, snapshots | Staged valid/invalid edits and revision checks; catch mixed candidate/committed metadata | Complete |
| P2-R16 | Programmatic construction uses the world publication contract | Public API, runtime | End-to-end targeted edit and failed candidate; catch direct scene mutation bypassing atomic preparation | Complete |
| P2-R17 | CLI contracts are machine-readable and unambiguous | CLI parser/results | Process tests: JSON stdout, stderr logs, invalid flags, exit status, missing input; catch log-contaminated success output | Complete |
| P2-R18 | Files remain intact on failed operations | CLI file publication | Filesystem tests: existing output, explicit overwrite, permission/write failure, malformed candidate; catch truncation or silent overwrite | Complete |
| P2-R19 | CLI discovery, assembly, editing, inspection, and routes work through public APIs | CLI modules | Process-level acceptance on a temporary workspace; catch private/test-only shortcuts and divergent validators | Complete |
| P2-R20 | Browser startup loads the explicitly requested scene | Application tooling mode | Browser: different authored scenes, invalid load followed by repair; catch fallback to the original courtyard | Complete |
| P2-R21 | Capture validates actual rendering and reports actual state | Browser runner/capture | Browser: saved/explicit views, time, viewport, revision, shader fault, console error; catch stale frames or model-only success | Complete |
| P2-R22 | Capture bundles and prior artifacts have clear publication behavior | Capture/file tools | Process/browser: failure during capture/write and existing output; catch partial success manifests or damaged prior artifacts | Complete |
| P2-R23 | Tooling owns bounded process and browser lifecycles | Preview/capture sessions | Process tests: startup failure, port conflict, cancellation, interruption, timeout; catch orphan processes or killing another session | Complete |
| P2-R24 | Authored data remains inert and uses shared validation | CLI, schemas, construction | Malformed files, executable-looking values, unknown refs, excessive dimensions; catch evaluation or bypassed validation | Complete |
| P2-R25 | Independent examples exercise library reuse and complete ownership | Example scenes/templates | Validate, render, edit, export/reload both arrangements; catch a renamed copy or missing ownership | Complete |
| P2-R26 | Agent entry documentation supports an observed authoring workflow | Entry guide, docs, CLI | Fresh-context acceptance record with inputs, actor, commands, repairs, and frames; catch undocumented engine edits required for ordinary authoring | Complete |
| P2-R27 | Original visual state and phase 1 guarantees remain verified | Existing fixtures and regressions | Original tests and matched reference captures, including F1–F3; catch changed lighting, seeds, unsafe loops, or shader-gate regression | Complete |
| P2-R28 | New construction and graph work have finite resource bounds | Definitions, templates, connections | Boundary/adversarial tests for counts and graph size, documented measured limits, cancellation checks; catch unbounded expansion or blocked tools | Complete |
| P2-R29 | Documentation describes the implemented interfaces and limits | Catalog, API/CLI docs | Documentation examples execute in tests; catch mismatched schemas, commands, versions, and semantic claims | Complete |

## Verification and review

Reuse the existing Node and Playwright test infrastructure. Add process-level CLI verification and temporary-workspace fixtures. Every new operation must be exercised through its documented entry point.

Review new example scenes from saved views and free camera positions. Check entrances, path connections, attachments, side/rear facades, and layout boundaries. Keep the original courtyard's baseline comparison separate from new scene-quality review.

Render evidence uses explicit scene data, construction seed, camera, viewport, weather time, and graphics environment. A model validator result and an actual browser-render result carry distinct evidence labels.

Bound template expansion, graph traversal, file/browser waits, and cancellation. Establish new resource limits from the supported definitions and measured example sizes; record their rationale before claiming the corresponding guard complete. Retain the phase 1 distinction between bounded asynchronous waiting and synchronous construction cost.

No fixed duration, frame-rate target, or latency promise is introduced by this plan. Record actual load, edit, expansion, and capture measurements with their environment and test inputs.

## Definition of done

- [x] The current construction families have discoverable, accurate, versioned contracts.
- [x] Required structural semantics and anchors match generated geometry.
- [x] Placement and connection operations follow documented transform and revision semantics.
- [x] Compact and linear compositions produce distinct, editable authored scenes using shared families.
- [x] Dry runs, explicit replacement, and invalid reference handling preserve phase 1 guarantees.
- [x] Static connection queries return verified routes or explicit unreachable results.
- [x] CLI discovery, assembly, validation, inspection, editing, preview, capture, and export work as documented.
- [x] Browser evidence demonstrates that requested scenes and views were actually rendered.
- [x] Failed operations preserve committed scenes and prior output artifacts.
- [x] Owned preview/capture processes shut down correctly on success, failure, and cancellation.
- [x] The agent entry guide and public tools support a recorded fresh-context authoring exercise.
- [x] All in-scope matrix requirements have passing evidence.
- [x] Phase 1 tests, F1–F3 regressions, and original visual baselines still pass.
- [x] Deferred simulation, collision, restyling, distribution, and real-world input work remains clearly identified.

## Decisions to freeze during the contract step

This plan proposes a registry-sourced catalog, exact definition versions, pure structural layouts, resolved anchor placement, expanded authored compositions, a static authored connection graph, local CLI tools, and owned browser sessions.

Freeze the final record/command schemas, namespace/version rules, replacement policy, graph settings, resource bounds, artifact policy, and documented command names before implementing their consumers. If the contract step exposes a conflict or a scope expansion, update this plan before proceeding with the affected work.
