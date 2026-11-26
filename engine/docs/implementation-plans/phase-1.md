# Phase 1: Managed World and Scene Format

Status: closed and accepted on 2026-11-08, including independent review corrections F1–F3. Closure evidence: [Independent correction recheck](../verification/phase-1/independent-recheck.md), [Review fixes](../verification/phase-1/review-fixes.md), [implementation report](../verification/phase-1/report.md), and [requirement traceability](../verification/phase-1/traceability.md).

Parent: [Project Master Plan](../master-plan.md).

Closure applies to the agreed phase 1 scope. The documented synchronous preparation cost and deferred later-phase features remain recorded. The next implementation specification is [Phase 2: Construction Library and Agent Workflow](phase-2.md).

## Outcome

Turn the current courtyard experiment into a data-driven world with individually addressable objects. An agent or developer can load a scene, inspect a house, change its transform or parameters, remove an object, and save the resulting scene for reconstruction.

The end-to-end acceptance exercise is:

1. Load the migrated winter courtyard from a scene document.
2. Inspect the north-right apartment building by its stable ID.
3. Move and rotate that building, then change its floor count.
4. Verify the building's rendered parts and dependent transforms match the change.
5. Verify unrelated objects retain their identity, parameters, and generated details.
6. Remove a selected independent courtyard object.
7. Save the scene and load it into a fresh runtime.
8. Verify the edited authored world is reconstructed.
9. Attempt an invalid edit and verify the previous valid world remains active.

This phase establishes the object and persistence contracts that later construction, agent, and simulation work will use.

## Scope

### Included

- A semantic world model with stable object identities and hierarchy.
- A versioned JSON scene format and strict validation.
- A registry of the generator definitions needed to represent the current courtyard.
- Programmatic inspection, editing, scene loading, and scene export.
- Object ownership of generated instances, regular meshes, lights, sprites, and weather resources.
- Migration of the current courtyard's placements, environment configuration, and camera presets into scene data.
- Repeatable per-object construction using explicit seeds.
- Correct transform propagation, reference validation, failure handling, and resource cleanup.
- Automated model tests, rendering integration tests, and visual migration review.

### Deferred

- A general asset marketplace or broad new construction catalog.
- Independently editable floors, rooms, individual windows, and working entrances inside apartment buildings.
- Navigation, collision, characters, activities, and autonomous simulation.
- Simulation-state persistence and event replay.
- A visual editor, picking UI, undo history, remote service, or protocol integration.
- New visual styling, geospatial imports, recording, and streaming.
- Incremental GPU buffer compaction and performance optimization beyond preserving a usable courtyard workflow.

A complete building is an editable world object in this phase. Its internal windows and facade parts have ownership records. Rich semantic building interiors belong to later construction work.

## Current implementation and migration pressure

| Current source | Observed behavior | Required change |
| --- | --- | --- |
| `src/main.js` | Creates a Three.js scene directly; lighting, sky, camera presets, and construction calls are embedded in startup. | Separate application/viewer lifecycle from loaded world generations; obtain authored configuration from a scene document. |
| `src/procedural.js` | A module-global random stream feeds generators; the palette is allocated at module load. | Provide object-local random sources and render-generation-owned material resources. |
| `GeometryBatch` in `src/procedural.js` | Stores transformed matrices by material and geometry, then creates shared `InstancedMesh` objects without owner IDs. | Preserve object ownership and local part transforms through batching and rebuilds. |
| `src/architecture.js` | Defines a nested building generator and hardcoded placements; the window room is attached directly to the Three.js scene. | Extract registered generators and move placements into data; model the viewing room as an owned child object. |
| `src/courtyard.js` | Mixes object generators, placement loops, terrain, lights, sprites, and shared geometry allocation. | Separate construction from placement and capture every generated resource under an owner. |
| `src/weather.js` | Uses the global random stream and embeds the viewing room's world-space exclusion coordinates in a shader. | Give weather its own seed and derive indoor exclusion from referenced room geometry and transforms. |
| `window.sceneDiagnostics` | Reports scene-level rendering information. | Retain diagnostics and add object-level inspection through the world interface. |

The current courtyard is a migration fixture. Its existing visual state is the baseline for this structural change; visual redevelopment continues in its own phase.

## Architectural decisions for this phase

### Runtime boundaries

Use the existing JavaScript ESM project with JSDoc contracts. Keep Three.js as the rendering backend.

The architecture has these responsibilities:

| Layer | Owns | Interface boundary |
| --- | --- | --- |
| Scene document | Authored objects, parameters, hierarchy, environment selection, saved views, construction seeds | JSON data and schema |
| Definition registry | Supported types, type versions, parameter schemas, normalization, generation | Versioned definitions |
| World model | Validated objects, references, transforms, committed revision | Read snapshots and editing commands |
| Render adapter | Generated parts, instance ownership, Three.js objects, resource lifetime | Prepare, publish, inspect, and dispose a render generation |
| Application/viewer | Renderer, animation loop, browser listeners, live camera, weather playback controls | Uses the committed world and render generation |

The committed scene model is the source of authored state. Rendering data is derived from it. Public inspection returns copies or immutable snapshots.

### Editing strategy

Use full candidate-world generation and batched rendering rebuilds for the initial implementation. Retain the existing ability to batch compatible parts across objects.

An edit reconstructs the candidate rendering from the proposed authored state. Object-local randomness keeps unrelated generated details stable. World IDs remain stable across rebuilds, while render-instance indexes belong to their particular render generation.

This strategy favors correctness and an inspectable ownership model. Measure edit latency on the migrated courtyard and record any responsiveness problem before completion. A change to incremental rendering requires an explicit plan update and equivalent verification.

### Resource ownership

Each prepared render generation owns its generated geometries, materials, textures, lights, meshes, and weather buffers. Resources can be shared within that generation and are disposed once when their final owner is released.

The initial implementation uses generation-local resource sharing. Cross-generation caches are deferred. This gives failed preparations and scene replacement a clear cleanup boundary.

The application owns the renderer, controls, animation loop, and browser event listeners. Replacing world content reuses that application lifecycle. Disposing a world runtime detaches its active content and leaves the viewer idle. Application shutdown separately releases viewer-owned resources and listeners. Attaching a fresh runtime to an existing viewer retains its single lifecycle.

## Scene format

### Version and compatibility

Define `schemaVersion: 1` as the initial authored scene format. This version number is a new contract proposed by this plan.

Each object specifies its registered `type` and `typeVersion`. The initial definitions use type version `1`. An environment profile has a versioned identifier. Unsupported schema, type, or profile versions produce explicit errors.

Future incompatible formats require a separately implemented migration. Export writes the supported current format and fully normalized object parameters.

### Top-level fields

| Field | Contract |
| --- | --- |
| `schemaVersion` | Supported scene format version |
| `id` | Stable scene identifier |
| `name` | Human-readable scene name |
| `seed` | Construction seed compatible with the chosen seeded generator |
| `environment` | Registered environment profile and validated overrides needed to reproduce the current rendering configuration |
| `objects` | Collection of uniquely identified object records |
| `views` | Saved camera views, including a valid initial view |
| `initialViewId` | Reference to a saved view |

Unknown fields produce validation errors. Optional descriptive fields and defaults must be declared in the schema. Arbitrary executable code and function-valued parameters are outside the format.

### Object records

| Field | Contract |
| --- | --- |
| `id` | Unique, stable identifier in the scene's object namespace |
| `type` | Definition registry key |
| `typeVersion` | Supported version of that definition |
| `name` | Optional display name |
| `parentId` | Existing parent object ID or `null` |
| `transform` | Position, rotation, and uniform positive scale relative to the parent |
| `params` | Type-specific validated parameters |
| `seed` | Optional explicit construction seed; otherwise derived from scene seed and object ID |
| `tags` | Optional array of descriptive strings |

Use meters, a right-handed coordinate system with Y up, and Euler XYZ rotation in radians. Uniform scalar scale keeps hierarchy composition representable as translation, rotation, and scale. Additional scaling modes can be introduced through a future explicit contract.

The world transform is the parent world transform multiplied by the local transform. A root object's local transform is its world transform.

Object IDs remain independent of array position, render order, material selection, and generated mesh names. Registry and object lookups use identity-safe collections such as `Map`.

### Illustrative scene excerpt

This excerpt demonstrates the proposed format. The building dimensions and camera values come from the current prototype. The implementation will provide complete validated fixtures, including the environment profile schema.

```json
{
  "schemaVersion": 1,
  "id": "winter-courtyard",
  "name": "Winter Courtyard",
  "seed": 317021,
  "environment": {
    "profile": "winter-dusk-v1",
    "overrides": {}
  },
  "objects": [
    {
      "id": "north-right",
      "type": "residential.apartment-block",
      "typeVersion": 1,
      "parentId": null,
      "transform": {
        "position": [29, 0, -30],
        "rotation": [0, -0.035, 0],
        "scale": 1
      },
      "params": { "width": 62, "depth": 12, "floors": 7 }
    }
  ],
  "views": [
    {
      "id": "window",
      "relativeTo": null,
      "position": [0, 20.5, 42],
      "target": [-0.7, 20.1, -48],
      "fov": 53
    }
  ],
  "initialViewId": "window"
}
```

### Saved views and live observer state

A saved view contains an ID, position, target, field of view, and an optional `relativeTo` object reference. Position and target use that object's coordinate space when the reference is present. Applying the view resolves its current world transform.

Free camera movement belongs to transient observer state. Export preserves authored saved views. Saving a new viewpoint is an explicit authored operation.

Loading a replacement scene applies its initial view and starts its weather playback from its initial presentation state. Editing the current world preserves the observer position, weather elapsed time, and pause setting. A user can reapply a relative saved view after moving its reference object.

## Validation and errors

Use JSON Schema Draft 2020-12 and Ajv's corresponding validator. Configure strict schema handling, all-errors reporting, and finite numeric validation. Keep type coercion, automatic field removal, and in-place default insertion disabled. Normalize declared defaults on a copied candidate after input validation, then validate the normalized result.

Schema validation covers structure, field names, numeric types, tuple shapes, enum values, and declared parameter bounds. Definition bounds must follow actual geometry requirements, such as positive dimensions and integral floor counts; document any resource-related bound with its reason.

Semantic validation covers:

- Duplicate object and view IDs.
- Unknown object definitions, type versions, and environment profiles.
- Missing parents, self-parenting, and hierarchy cycles.
- Missing, incompatible, or duplicated typed references where the definition requires uniqueness.
- Missing initial views and invalid relative-view references.
- Invalid derived geometry, including unusable parameter combinations.
- Non-finite values supplied through the programmatic interface.

Validate camera clipping and field-of-view settings where authored. Reject a view with coincident position and target. Validate JSON serializability before export.

Return structured errors with `code`, `path`, `objectId` when applicable, and a useful `message`. Representative codes include `INVALID_SCHEMA`, `UNSUPPORTED_VERSION`, `UNKNOWN_TYPE`, `DUPLICATE_ID`, `MISSING_REFERENCE`, `CYCLIC_HIERARCHY`, `INVALID_PARAMS`, `BUILD_FAILED`, and `DISPOSED_RUNTIME`.

`validateScene` returns diagnostics without altering input or creating GPU resources. Invalid loading or editing preserves the last committed valid world. An invalid initial load displays an actionable error and permits a subsequent valid load.

## World operations

Provide a small in-process interface. Export it as modules for tests and tooling, and expose the current runtime through a documented browser development bridge.

| Operation | Behavior |
| --- | --- |
| `validateScene(document)` | Validate structure and semantic references; return structured diagnostics |
| `loadScene(document)` | Prepare and replace the active authored scene and render generation |
| `getScene()` | Return a detached snapshot of committed authored state |
| `listObjects(filter)` | Return object summaries, with optional type, parent, or tag filtering |
| `getObject(id)` | Return normalized configuration, parent, derived world transform, and render ownership summary |
| `applyChanges(commands)` | Apply an ordered command batch to a copied candidate, validate its final state, prepare its rendering, and commit on success |
| `exportScene()` | Serialize committed authored state as normalized JSON |
| `dispose()` | Release runtime-owned world resources and reject subsequent mutations |

Supported commands are object creation, object update, object removal, saved-view replacement, and environment-configuration replacement. Object updates accept documented fields and use full replacement for `params` and `transform`; omitted update fields preserve their existing values. Object IDs and definition identities are immutable during an update.

Reparenting preserves the supplied local transform. Inspection exposes the resulting world transform. Preserving a world pose during reparenting is deferred.

Removal rejects an object with children unless the command explicitly requests a cascade. A cascade removes descendants. References from surviving objects or views must be repaired in the same command batch; final-state validation rejects dangling references. Children and dependencies are reported in errors.

Mutation requests are serialized per runtime and processed against the latest committed revision. Each successful commit advances that revision. A failed operation leaves revision, authored state, visible content, and presentation state unchanged. Once disposed, queued mutations are cancelled and any in-progress preparation is discarded at its next publication check.

The browser bridge delegates to the same runtime operations. It holds no alternate mutable scene description.

## Definition registry and prototype migration

A definition provides a type key, type version, parameter schema, normalization, a construction function, and declared typed references. Construction receives normalized parameters, an object-local random source, local-coordinate generation helpers, and an owned-resource collector.

The collector records:

- Local part transforms and optional diagnostic part keys.
- Object ownership for batched and standalone renderables.
- Lights, sprites, textures, generated geometry, and materials.
- Derived metadata needed by another system, such as a room's exclusion volume.

All placement belongs to scene data. Generators describe an object around its local origin.

Migrate the current content at this granularity:

| Prototype content | Phase 1 object boundary |
| --- | --- |
| Apartment block | Individual building |
| Physical window room | Child object of its south building |
| Ground | Terrain object |
| Service lane or path | Individual surface segment, including its owned snow edges |
| Parking hoop or rail section | Individual placeable object |
| Shelter | Individual structure, including its built-in supports and seating |
| Bench | Individual bench |
| Parked vehicle | Individual vehicle, including tires and glazing |
| Winter tree | Individual tree |
| Snow bank | Individual placed mound |
| Swing assembly and sandbox | Individual assemblies |
| Drying-rack structures | Individual assemblies |
| Lamp | Individual lamp owning its post, bulbs, glow, pool, and optional local light |
| Snowfall | Weather object with its own seed and explicit indoor-exclusion references |
| Sky, fog, and broad scene illumination | Authored environment configuration |

Place every current occurrence in `scenes/winter-courtyard.scene.json`. Expand current placement loops into records with stable IDs. Avoid opaque world-sized generator objects that hide independently placeable houses or props.

For random placements generated during migration, capture the resulting transforms in scene data. Per-object seeds then control each object's internal variation. Capture a baseline of the existing world before conversion so migration changes can be distinguished from existing visual limitations.

Move the window room's placement into its parent's coordinates using the existing parent's inverse world transform. Represent its local indoor exclusion shape as derived room metadata. The weather adapter transforms particle positions into each referenced room's local space and evaluates that shape. Moving, rotating, scaling, or reparenting the room updates the exclusion consistently. Removing the final exclusion reference must also produce a valid weather shader.

Extract the current visual constants into the registered `winter-dusk-v1` environment profile and its validated configuration. Preserve their existing values during this phase. The broader style-profile system remains later work.

## Randomness and construction repeatability

Replace the shared module-global random stream with injected generators. An explicit object seed is the initial state used by that object's generator. Otherwise derive the effective seed from scene seed and stable object ID using a documented stable algorithm. Specify that algorithm and seed representation with fixtures before generator migration. Seed weather independently from architecture and props.

During baseline capture, instrument the existing generator calls to record their initial random-stream state and their resolved placement parameters. Where the current internal appearance is to be preserved, use that captured state as an explicit object seed with the same random algorithm. This preserves local random choices while removing cross-object consumption dependencies. Review any variation caused by a generator refactor explicitly.

Within the supported format and definition versions:

- Rebuilding the same object with the same normalized inputs yields the same local generated part data.
- Reordering object records preserves each object's generated details.
- Editing or removing another object preserves those details.
- Parent movement changes world transforms while preserving local generated geometry.
- Saving and reloading preserves effective construction inputs.

Use local part-data digests to test these properties. Material patterns that intentionally depend on world position may change their sampled appearance when an object moves. Their coordinate behavior remains explicit. Repeatable construction applies to authored geometry and variation; simulation replay remains deferred.

## Rendering ownership and commit protocol

### Ownership mapping

For every batched part, retain its owner ID, local transform, geometry key, material key, and resulting render-generation location. The final instance transform is the object's derived world transform multiplied by the local part transform.

Maintain both owner-to-parts and render-location-to-owner mappings. A render location includes generation identity, mesh identity, and instance index. Reusing an index in a replacement generation cannot transfer a stale ownership reference to another object. Public object handles use stable object IDs.

Standalone meshes, groups, lights, sprites, and weather buffers participate in the same ownership and cleanup contract. Moving a lamp moves its glow and light pool; deleting it releases all of those parts.

### Candidate preparation and publication

For loading and editing:

1. Copy and validate the proposed authored document.
2. Normalize definitions and resolve hierarchy, references, seeds, and derived transforms.
3. Generate candidate render parts into a detached generation with its own resources.
4. Validate ownership, finite matrices, reference-dependent metadata, and rendering capability requirements.
5. Check candidate shader compilation through the renderer's error-reporting path; treat preparation errors as failures.
6. Publish the candidate world model and its complete render generation together at an animation-frame boundary.
7. Release the previous generation's resources after publication.

Collect shader errors as structured build diagnostics. The preparation process must terminate with success or an actionable failure; any asynchronous preparation requires cancellation and an explicit bounded-wait policy before adoption.

A preparation error disposes candidate resources and retains the committed world. A disposal or cleanup error is surfaced in diagnostics. Cleanup must respect application-owned resources and the active generation.

Edits preserve transient camera and weather playback state. A render-generation swap retains one animation loop and one set of application event listeners.

## Proposed implementation locations

These paths describe planned modules; their implementation will be created during phase execution.

| Location | Responsibility |
| --- | --- |
| `src/engine/scene/schema.json` | Authored scene structural schema |
| `src/engine/scene/validation.js` | Schema, semantic, and reference checks |
| `src/engine/scene/serialization.js` | Input parsing, normalization boundaries, canonical export |
| `src/engine/world/world.js` | Object store, snapshots, derived transforms, revisions |
| `src/engine/world/commands.js` | Candidate changes, removal policy, final-state validation |
| `src/engine/definitions/registry.js` | Versioned type definitions and typed references |
| `src/engine/random.js` | Stable seed derivation and injected random generators |
| `src/engine/render/ownership.js` | Part ownership and generation-scoped render mappings |
| `src/engine/render/adapter.js` | Candidate generation, batching, publication, disposal |
| `src/engine/runtime.js` | Load/edit lifecycle and serialized publication |
| `src/definitions/` | Extracted courtyard object definitions and environment profile |
| `scenes/winter-courtyard.scene.json` | Migrated authored courtyard |
| `scenes/minimal.scene.json` | Small reference scene for object and hierarchy exercises |
| `src/main.js` | Browser application and viewer integration |
| `tests/unit/`, `tests/integration/`, `tests/browser/` | Automated verification |
| `docs/scene-format.md`, `docs/world-api.md` | Implemented data and operation contracts |

Refactor existing generators into these boundaries incrementally. Keep source location changes traceable to the behavior they implement. Avoid a repository-wide language or tooling migration.

## Implementation sequence

### Contract and baseline

Capture the existing object's placement inventory, visual baseline, camera presets, environment constants, and representative rendering statistics. Define schema fixtures, object boundaries, type parameter contracts, and the initial error vocabulary.

Exit condition: scene and operation examples are concrete, and requirements in the matrix below have named tests and implementation owners.

### Pure world model and scene persistence

Implement registry validation, hierarchy resolution, snapshots, candidate commands, seed derivation, and normalized serialization. Exercise these without a browser or GPU.

Exit condition: valid scene data round-trips, object edits have the specified semantics, and invalid candidates preserve committed model state.

### Owned rendering and lifecycle

Extend batching and generation to retain owner IDs and local parts. Add standalone-resource ownership, candidate cleanup, complete publication, and disposal. Exercise mixed instanced and standalone renderables.

Exit condition: object identity remains correct through rebuilds; failed preparations and disposed runtimes obey the lifecycle contract.

### Courtyard migration

Extract object definitions, expand authored placements into scene data, extract the environment configuration, and migrate saved views. Replace hardcoded room exclusion with reference-derived local shapes.

Exit condition: the full courtyard loads through the new runtime, every placeable occurrence has an owner, and camera/weather controls remain usable.

### Public operation path and acceptance

Expose the documented programmatic operations and browser bridge. Add scene export and a documented way to load an exported JSON file into a fresh application session. Complete failure tests and visual migration review.

Exit condition: the acceptance exercise passes on both the minimal fixture and the migrated courtyard where applicable.

## Requirements and verification matrix

Status values during implementation are `planned`, `partial`, and `complete`. Deferred features are recorded in the scope section. Every row was initially `planned`; the statuses below record enforced behavior and executed verification linked above.

| ID | Requirement or invariant | Implementation location | Verification | Failure the test must catch | Status |
| --- | --- | --- | --- | --- | --- |
| R01 | Strict versioned scene and definition validation | Scene schema, validation, registry | Unit: valid fixtures and unsupported/unknown versions and fields | Invalid format silently accepted or fields silently discarded | Complete |
| R02 | Safe, finite, type-correct parameters and views | Validation, definition schemas | Unit: malformed tuples, non-finite programmatic values, invalid dimensions, coincident camera target | NaN matrices, unusable geometry, or coerced input entering runtime | Complete |
| R03 | Stable unique IDs and immutable snapshots | World store | Unit: duplicate IDs, identity-safe keys, caller mutation of returned snapshots | Object collision or external mutation of committed state | Complete |
| R04 | Correct parent references and hierarchy composition | World transforms, validation | Unit: nested translation, rotation, scale; missing/self/cyclic parents | Incorrect child pose or unbounded hierarchy traversal | Complete |
| R05 | Typed references and valid saved-view references | Registry, validation | Unit: missing/wrong-type references, missing initial view | Weather or camera binding to an incompatible or absent object | Complete |
| R06 | Documented create and update semantics | Commands, world store | Unit: create, transform/parameter replacement, rejected identity changes | Partial parameter merges or unnoticed identity replacement | Complete |
| R07 | Explicit removal and reparent behavior | Commands, validation | Unit: child rejection, cascade, surviving dependencies, repaired references in a batch | Orphans, dangling references, or unexpected pose policy | Complete |
| R08 | Ordered command batches validate final state | Commands, runtime | Integration: dependent edits in a batch; invalid final candidate | Half-applied batch or rejection of valid final reference repair | Complete |
| R09 | Authored state remains the single source of truth | Runtime, browser bridge | Integration: edit via public API, inspect, export, rebuild | Bridge or rendering holding conflicting mutable scene data | Complete |
| R10 | Scene export and reload preserve normalized authored state | Serialization, registry | Unit/integration: normalization idempotence and round-trip equality | Lost seeds, parents, types, parameters, environment settings, or views | Complete |
| R11 | Transient presentation state has defined load/edit behavior | Runtime, viewer | Browser: edits preserve camera/time/pause; replacement applies initial presentation state | Every edit resets the observer or exported scene contains elapsed playback | Complete |
| R12 | Repeatable object-local generation | Random module, definitions | Unit/integration: reorder, unrelated removal/edit, fresh reload; compare part digests | Global RNG order reshuffling unrelated trees or facades | Complete |
| R13 | Local parts compose with object and ancestor transforms | Render adapter, generators | Integration: nested object with mixed rotated parts and instance matrices | Baked world transforms applied twice or ignored on parent movement | Complete |
| R14 | All instanced parts retain valid object ownership | Ownership, batching | Integration: inspect both mappings before/after rebuild and index reuse | Removed object's stale instance location resolving to another object | Complete |
| R15 | Standalone resources follow their owner | Adapter, definition collectors | Integration/browser: move/delete lamp, room, terrain, vehicle, weather | Ghost lights, pools, sprites, tires, or room geometry left behind | Complete |
| R16 | Invalid data and generation failures preserve the committed world | Runtime, adapter | Integration: inject validation and generator failures; compare revision, scene, active root | Semantic update committing before visual preparation succeeds | Complete |
| R17 | Shader preparation failures block publication | Adapter, shader diagnostics | Browser: inject a broken candidate shader and retry a valid edit | Broken shader publishing a black or partial scene | Complete |
| R18 | Complete world/render publication | Runtime, render adapter | Integration: staged preparation plus frame-boundary publication observation | Frame or public snapshot mixing candidate and previous world ownership | Complete |
| R19 | Cleanup releases candidate and replaced resources exactly once | Resource collector, adapter | Integration: tracked allocations/disposals across success, failure, repeated edits | Leaks, double disposal, or active shared resource destruction | Complete |
| R20 | Serialized mutations and disposal cancellation | Runtime | Integration: queued edits, rejected edit followed by valid edit, dispose during preparation | Out-of-order commits, stuck queue, or publication after disposal | Complete |
| R21 | Single viewer lifecycle across scene replacement | Application, runtime | Browser: repeated loads, movement, pause, resize, dispose/restart integration | Duplicate listeners, animation loops, or repeated input handling | Complete |
| R22 | Full prototype content is represented by authored objects | Scene fixture, definitions | Inventory test: owner coverage and object-type inventory; inspect each migrated category | Houses or props still hidden in a monolithic scene generator | Complete |
| R23 | Room exclusion follows referenced world transforms | Room definition, weather adapter | Integration/browser: move/rotate/scale/reparent room; remove exclusion refs; wrong-type reference | Snow clipping at old hardcoded world coordinates or invalid zero-room shader | Complete |
| R24 | Agent/developer can use the documented operation path | Runtime exports, bridge, API docs | Integration/browser: run the acceptance exercise exclusively through public operations | Working behavior accessible only through test-only or private mutations | Complete |
| R25 | Migration preserves the intended existing visual configuration | Environment profile, fixtures, generators | Fixed-seed, fixed-weather-time baseline frames and spatial review | Accidental lighting changes, missing geometry, wrong window pose, or material-scale regression | Complete |
| R26 | Courtyard remains operational under editing | Runtime, viewer | Browser: edit full courtyard; capture edit latency, render statistics, console errors, mobile resize | Edit hangs, unrecoverable UI, WebGL errors, or unusable viewport | Complete |
| R27 | Errors support diagnosis and recovery | Validation, runtime, UI | Unit/browser: assert code/path/object context; invalid initial load followed by valid load | Generic failure with no actionable location or recovery path | Complete |

## Test and review execution

Use Node's test runner for pure model, schema, and generator-data tests. Use browser automation for actual WebGL preparation, rendering lifecycle, viewer controls, and migration frames. Add test dependencies and commands as implementation deliverables; the current repository only defines development and build commands.

The implementation should provide documented commands for unit/integration tests, browser tests, scene validation, and the existing production build. Exact script names can follow repository conventions established during implementation.

Compare authored snapshots, generated local-part digests, derived transforms, and ownership mappings as appropriate. Rendering screenshots supplement those assertions. Pixel comparison uses a controlled browser, viewport, seed, and weather time, with reviewed tolerance for platform rendering variation.

Exercise a mixed scene containing parented objects, shared batched geometry, standalone resources, lamp effects, and referenced weather exclusion. Test injected failures as well as normal edits.

Visual migration review covers the original window preset, ground-level exploration, an overview, rear facades, side facades, and the physical window from outside. Separate pre-existing visual limitations from migration regressions. Any accepted deliberate difference must be recorded with its cause.

Record full-courtyard load/edit responsiveness and draw statistics against the captured baseline on the same environment. A numeric performance budget remains a measured follow-up decision; this plan introduces no invented frame-rate or latency promise.

## Definition of done

- [x] The full courtyard is authored in a validated scene document.
- [x] Placeable objects have stable IDs, validated parameters, transforms, and declared relationships.
- [x] Public operations support inspection, creation, editing, removal, export, and reload.
- [x] Object ownership covers every instanced and standalone generated part.
- [x] Hierarchy changes propagate consistently to geometry and reference-dependent systems.
- [x] Unrelated objects preserve their seeded local construction through edits and reordering.
- [x] Invalid edits and failed preparations preserve the last valid committed world.
- [x] Candidate failure, scene replacement, and disposal release owned resources correctly.
- [x] Camera controls, saved views, snowfall pause, resizing, and diagnostics remain usable.
- [x] The acceptance exercise and every in-scope matrix row have passing verification evidence.
- [x] Fixed-view and free-view migration review has been completed and recorded.
- [x] Scene-format and world-operation documentation match the implemented contracts.
- [x] Remaining limitations and deferred work are reported separately from completed requirements.

## Decisions carried into execution

The proposed choices in this plan are JavaScript ESM with JSDoc, JSON Schema Draft 2020-12 validation, uniform positive object scaling, full candidate rendering rebuilds, generation-local resource sharing, and a local programmatic interface.

Before changing one of these choices during implementation, record the reason, affected requirements, and equivalent verification. A change that expands phase scope or weakens an in-scope guarantee requires revisiting this plan before proceeding with that change.

## Technical references

- [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12): selected scene schema dialect.
- [Ajv JSON Schema support](https://ajv.js.org/json-schema.html): validator support for schema dialects and validation keywords.
- [Ajv strict mode](https://ajv.js.org/strict-mode.html): strict schema compilation behavior.
- Local Three.js implementation: `node_modules/three/src/objects/InstancedMesh.js`, `node_modules/three/src/renderers/WebGLRenderer.js`, and `node_modules/three/src/core/Object3D.js`. Verify renderer diagnostics and lifecycle integration against the installed dependency during implementation.
