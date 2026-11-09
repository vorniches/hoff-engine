# Phase 4: Simulation and an Autonomous Mini-Game

Status: implemented and verified within the frozen supported contract. Evidence: [report](../verification/phase-4/report.md), [traceability](../verification/phase-4/traceability.md) and [contracts](../verification/phase-4/contracts.md).

Parent: [Project Master Plan](../master-plan.md).

Dependencies: the managed world from [Phase 1](phase-1.md), construction semantics and tools from [Phase 2](phase-2.md), and the visual/runtime contracts from [Phase 3](phase-3.md). The [Phase 3 report](../verification/phase-3/report.md) records a verified technical candidate with user visual acceptance pending. This plan uses those technical contracts and preserves that separate acceptance status.

## Outcome

Run a complete autonomous courtyard scenario through reusable simulation capabilities. Actors receive work, move through validated outdoor routes, perform observable interactions, complete objectives, and produce inspectable events while the observer freely moves the camera.

The engine owns simulation time, authoritative state, activity rules, movement, resource arbitration, and checkpoint continuation. Rendering presents committed state. A coding agent can discover the supported contracts, author a scenario, run or step it, inspect a problem, save state, and resume in a fresh process through documented public tools.

## Scope

### Included

- A headless simulation core with fixed logical ticks and explicit pause, advance, reset, and lifecycle operations.
- Strict versioned actor, activity, scenario, and checkpoint contracts with detached catalog descriptions.
- Stable runtime actor/job identities associated with authored world references.
- Navigation built from the existing static network plus explicit actor-clearance and shared-route occupancy checks.
- Procedural visible actors, walking, carrying, and handoff presentation integrated with the existing visual system.
- An autonomous courtyard delivery scenario with task assignment, route use, pickup, delivery, round completion, and repeat mode.
- Bounded inspectable events, diagnostics, counters, and observable recovery from supported failure conditions.
- Full checkpoints and verified continuation within the documented runtime/version boundary.
- Public programmatic/browser controls, local CLI tooling, paused checkpoint capture, and independent example layouts.
- Negative, lifecycle, numerical, resource, persistence, and actual browser verification.

### Deferred

- General rigid-body physics, arbitrary navmesh generation, free terrain locomotion, stairs, usable interiors, and opening doors.
- General crowds with overtaking, pushing, physical contact, vehicles in motion, and dynamic obstacles.
- A broad character asset pipeline, motion capture, speech, external language-model decisions, and open-ended agent intelligence inside the runtime.
- Arbitrary live world editing or graph replacement during a loaded simulation.
- Distributed simulation, multiplayer, external services, and real-time collaboration.
- Event-sourced reconstruction, timeline seeking, arbitrary event replay, production camera tools, and video encoding. Those remain Phase 5 work.
- Cross-engine or cross-platform bitwise determinism guarantees. This phase verifies the supported JavaScript runtime/build combinations and records their provenance.

## Starting point

World objects have exact definitions, stable IDs, hierarchy, construction seeds, anchors, generated envelopes, static connections, validated scene documents, and atomic rendering publication. Scene schemas 1 and 2 remain supported. Schema 2 supplies versioned visual profiles. Public tooling already assembles, inspects, validates, previews, edits, exports, and captures worlds.

The existing `network.connections` graph validates horizontal path surfaces and coincident entrance approaches. Its route query describes static connectivity. It currently provides neither actor clearance nor occupancy arbitration. Its existing behavior stays compatible while simulation adds a stricter navigation contract.

The viewer currently owns weather presentation time and pause. Phase 4 introduces a separate simulation clock. Camera movement, render frames, particle presentation, and authored construction seeds retain their existing responsibilities.

Current world edits rebuild a complete render generation. Moving an actor each tick requires a dedicated dynamic presentation layer that preserves authored-world ownership and shared materials while avoiding per-tick reconstruction of static buildings and terrain.

## First autonomous scenario

### Proposed scenario: courtyard deliveries

Use this concrete scenario to drive implementation. Its final schemas and fixture values are frozen in the contract step. The proposal supplies an implementation target; it establishes no broader delivery-product or game-economy requirement.

Couriers carry parcels between exterior handoff stations associated with apartment entrance approaches. A handoff station is an actual outdoor location on the supported pedestrian network. Actors remain outside the buildings.

The observable loop is:

1. A courier waits at an assigned station. The dispatcher selects an eligible destination and creates a bounded delivery job.
2. The courier obtains a complete navigable route and the required occupancy reservation.
3. A pickup interaction transfers the parcel from the source station to that courier.
4. The courier walks the route with the parcel visibly attached to its carry frame.
5. A delivery interaction transfers the parcel at the destination and updates completion counters.
6. The courier releases route resources, waits according to scenario timing, and becomes eligible for another job.
7. A finite round completes when its configured objective is satisfied and its jobs have reached terminal states. Single-round mode stops; repeat mode starts a subsequent round through the documented state transition.

Actor count, station configuration, movement speed, interaction timing, dispatch timing, round objective, repeat delay, and allocation limits are validated scenario inputs. Choose example values from measured scene dimensions and observed behavior during implementation. This plan introduces no arbitrary time, count, or throughput promise.

The default fixtures must provide enough valid vacant terminal capacity for their couriers to continue operating. Validate the capacity relationship rather than relying on incidental initial positions. A station used for idle waiting must be outside through traffic and have a supported approach/holding footprint. Round dispatch accounts for active jobs so it cannot overshoot its authored objective.

Both pickup and delivery have visible poses, inspectable phases, explicit elapsed/remaining tick state, and committed events. Parcel ownership and delivery credit follow the same authoritative transition. Every parcel has one current owner/location; a delivery receives credit once.

### Failure and progress behavior

- A disconnected destination produces an explicit unreachable result and participates in the documented bounded retry/selection policy.
- An occupied route or destination produces a waiting state with a reason and reservation ticket.
- Unsupported clearance, malformed references, invalid capacity, or an impossible initial configuration fails preparation with actionable diagnostics.
- If no eligible work can progress, expose a blocked/stalled condition and its concrete causes. The runtime retains inspectable state and bounded retry timing.
- A failed interaction preserves parcel ownership, counters, and reservations according to its atomic transition contract.
- A completed finite round is observable through state, counters, events, and the rendered scene. Repeat mode must continue beyond that boundary in acceptance testing.

The scenario runner uses shared activity and movement operations. Scene IDs, camera positions, and building names must not determine gameplay logic.

## Acceptance exercise

1. Discover actor, activity, and scenario contracts through the public catalog, including versions, parameters, references, resource limits, and examples.
2. Author a scenario against a validated courtyard scene, explicit network, entrance stations, stable actor IDs, and a simulation seed.
3. Validate it headlessly, inspect derived routes and clearance, and prepare the same authored inputs in the browser.
4. Start the simulation and observe jobs, pickup, travel, delivery, counters, round completion, and repeat behavior while moving the camera freely.
5. Pause simulation, keep camera controls usable, advance exact logical ticks, and verify actor/job state against inspection and visible output.
6. Run the same input for the same ticks with different render rates and frame schedules. Compare authoritative state and committed events.
7. Save checkpoints during travel, a timed interaction, and route contention. Restore each in a fresh runtime and compare continued outcomes with uninterrupted execution.
8. Exercise a disconnected destination, contention, invalid checkpoint, mismatched scene, invalid command, cancelled advance, actor shader failure, and capture/publication failure. Verify preserved valid state and corrected retries.
9. Run the same scenario family on a distinct courtyard arrangement through public tools, with adapted authored references.
10. Produce actual browser frames at a saved simulation state and record the actor, commands, state digests, event cursors, diagnostics, and graphics environment used for acceptance.

Record human/agent and automation provenance separately. Completion requires an observable autonomous scenario and verified state behavior through public entry points.

## Authored data and persistence boundary

### Scene, scenario, and checkpoint

Keep the existing scene schemas as the source of static world geometry, definitions, profiles, and saved views. Add a separate versioned scenario JSON document for initial actors, station/network references, activity rules, seed, timing, and objective configuration. Document the scene/scenario file pair as the authored runnable experience.

The scenario binds to a canonical fingerprint of the normalized scene and exact required definition/profile versions. Specify canonical serialization and digest inputs in the frozen contract. A fresh process reconstructs and checks the same binding. A mismatched scene receives an explicit compatibility error before preparation or restore.

Authored scenario inputs remain immutable during a run. Live state lives in the simulation runtime; exporting the scene retains its authored world content. Exporting the scenario retains initial configuration. Exporting a checkpoint captures the progressed state. Inputs are inert JSON and use existing strict finite-data validation principles.

Scenario and checkpoint formats have independent schema versions. Exact actor/activity/scenario definition versions are explicit. Unknown versions fail with diagnostics. Migration is an explicit future contract; a schema placeholder does not establish compatibility.

### Shared definition contracts

Add registered actor and activity definitions, plus a scenario family using them. Catalog descriptions derive from their actual validation and execution contracts. They expose stable identity, parameter defaults and units, required anchors, supported transitions, failure outcomes, persistence fields, resource limits, and valid examples.

Provide a procedural courier actor and reusable wait, move-along-route, pickup, and delivery activities. The scenario composes these operations with its dispatcher and round rules. Each advertised operation must enforce its preconditions and produce observable state; empty state names or callbacks are insufficient.

Activity handlers are registered engine code. Authored data selects supported versions and parameters. Extending the engine follows documented module registration; ordinary scenario authoring uses public data and tools.

## Simulation runtime and clock

### Authoritative state

Create a `SimulationRuntime` attached to a committed world through a coordinated ownership boundary. Its state contains the bound scene identity, scenario identity, explicit run ID, integer tick, simulation-state revision, actors, jobs, interaction progress, route progress, occupancy reservations, dispatch queues, round/counter state, PRNG states, and event sequence/retention metadata.

Use disjoint identity namespaces for authored objects, runtime actors, jobs, and events. IDs survive inspection, rendering, checkpoint export, and restore. A runtime-instance token invalidates stale controls and event cursors after unload, reset, or restore. Define snapshot fields and diagnostic-only fields explicitly.

The lifecycle covers unloaded, ready/paused, running, completed, faulted, and disposed states with a transition table. Initial loading and checkpoint restoration produce a paused, inspectable runtime. Starting execution is explicit. Repeated pause/dispose operations have documented idempotent results; invalid transitions have structured errors.

### Logical time

Advance the model in fixed logical ticks. Tick duration is an authored validated rational/integer time representation chosen in the contract step. Derive elapsed simulation time from tick count instead of repeatedly accumulating floating-point frame deltas. Validate tick arithmetic, phase deadlines, counters, distances, and GPU presentation conversions against finite support bounds.

The core accepts exact tick advancement and runs without a renderer. A browser real-time driver translates monotonic wall time and explicit speed settings into tick requests. Rendering consumes committed state with interpolation. Interpolation affects presentation only; routes, interactions, random choices, and objectives use authoritative ticks.

Define a bounded catch-up policy. A large wall-time gap must produce explicit lag/pause diagnostics and controlled resynchronization rather than silently skipping logical ticks. Hidden-tab suspension has a documented paused/suspended policy and creates no implied progress during suspension. Keep wall-time backlog and interpolation state outside authoritative checkpoint state.

Keep simulation pause independent from weather pause and camera controls. A UI control explicitly names the clock it changes. Any convenience control affecting both clocks declares both effects. Existing weather-only APIs retain their semantics. Simulation lifetime is independent of the bounded weather-review horizon.

### Tick and control transactions

Use a deterministic update order with explicit tie-breaks. Stage one complete tick before committing actors, jobs, counters, resources, PRNG state, and events together. A handler failure preserves the last valid tick and enters an inspectable fault state without partially committing that tick.

Public control operations serialize against this state. Tick advancement, pause, reset, restore, unload, and disposal must have explicit ordering and stale-instance checks. A reentrant event consumer cannot mutate state inside a tick; public events are detached observations.

Manual multi-tick advance has a validated maximum and cancellation signal. Stage its bounded result, yield cooperatively between bounded work chunks, and publish the result atomically. Cancellation or a failed staged tick preserves the operation's starting state and event cursor. Real-time execution commits each tick through the same transition logic. Document these different transaction boundaries.

## Navigation and occupancy

### From static connectivity to supported movement

Retain the existing static `queryRoute` contract. Introduce a simulation navigation preparation step that checks actor shape, supporting surface, route width, endpoint/turn space, terminal capacity, and relevant static obstruction footprints. Return a navigability certificate bound to the scene fingerprint, actor shape/version, and network.

Use a declared upright actor footprint and height. Derive ground-obstruction metadata from the same family layouts that generate geometry; distinguish canopy/light envelopes from physical ground obstacles. Supporting paths, junctions, entrance approaches, and any holding footprints need geometric correspondence tests. Unsupported surfaces or clearances are explicit errors.

The supported movement domain is horizontal outdoor paths and validated terminal approaches. Define the contact plane and supported slope/orientation policy. Corridor checks cover the swept actor footprint across full segments and turns. A centerline inside a path alone is insufficient evidence of actor clearance.

Coincident junction/approach links need canonical junction handling. Avoid zero-distance progress loops. Preserve semantic references to original nodes, resolve deterministic routes with a documented cost/tie-break policy, and account for multiple crossed segments in one tick. Clamp arrival exactly to the intended endpoint while preserving the remaining-distance calculation.

Movement speed is in world meters per simulation second. Translated, yaw-rotated, and uniformly scaled scene assemblies retain the declared physical speed, ground contact, and clearance behavior. Turning, walking pose, carrying pose, and arrival state derive from authoritative route progress.

### Reservation policy

Start with conservative complete-trip reservations. Before pickup/departure, acquire the destination terminal and the full set of potentially conflicting route/turn regions atomically. A moving actor holds everything required to finish its trip and releases it on committed arrival/cancellation. It never acquires additional movement resources while in transit.

Conflict regions include swept footprints of geometrically intersecting or sufficiently adjacent routes, including paths that cross without sharing a graph node. Idle terminal locations must have certified separation from through traffic. The compatibility contract must handle or reject terminal arrangements that cannot provide that separation.

Use deterministic request tickets and a documented fair selection policy for eligible requests. Disjoint trips may run concurrently. A waiting request exposes the conflicting resources and current owners. Busy destinations and routes create bounded waiting, not overlapping actors or unannounced teleportation.

This deliberately conservative policy establishes a verifiable movement/occupancy contract for the first scenario. Dynamic obstacles, overtaking, and more permissive local avoidance remain deferred. Test progress and fairness within the supported fixture/capacity assumptions. Unsupported or stalled configurations receive explicit diagnostics rather than an unconditional liveness claim.

Reservation ownership, waiting order, destination claims, and current route progress are checkpoint state. Reject restored states with double ownership, unsupported route geometry, invalid progress, or incompatible actor footprints.

## Activities, randomness, and events

### Activity execution

Define transition tables for courier and job phases, including wait, reserved, pickup, travelling, delivery, completed, blocked, and fault/cancellation outcomes as applicable. Freeze the exact names and ordering before implementing consumers. Timed phases use integer deadlines or remaining ticks.

Pickup requires the courier at the correct station, the expected parcel owner, and the job's reservation state. Delivery requires the assigned destination, parcel ownership, and successful completion of its interaction. Update phase, ownership, counters, and events atomically. Repeating an already completed transition must preserve single credit and single ownership.

Round logic bounds job creation by the remaining objective and current active work. Completed job history is summarized/retired under an explicit retention contract. Repeating rounds must keep live jobs, actors, reservations, and stored event/history data within their allocation bounds.

### Randomness and reproducibility

Give dispatch, each actor, and any activity variation separate explicit seeded streams. Preserve current PRNG state in checkpoints. Structural generation, visual variation, rendering, weather, camera movement, and diagnostic inspection must not consume simulation randomness.

Sort or otherwise define every order that affects decisions: actors, eligible destinations, queued work, routes, reservations, and event emission. Use stable semantic IDs for tie-breaking. Wall-clock reads, frame deltas, unseeded randomness, and asynchronous completion order must not select activity outcomes.

Define the supported reproducibility boundary using exact engine/activity versions, authored inputs, seed, commands, and tick sequence. Test Node/browser parity where supported and record actual observed equality or a documented compatibility limitation. A seeded constructor alone does not establish checkpoint continuation or reproducible execution.

### Events and inspection

Expose structured events containing run identity, monotonic sequence, tick, type, involved actor/job/world IDs, and bounded JSON payload. Emit them after the corresponding committed transition. Include dispatch, waiting/blocking, pickup, departure, arrival, delivery, round completion, lifecycle, and fault observations needed by this scenario.

Keep a bounded event ring with cursor queries. A cursor older than retained history returns an explicit gap and the available range. A cursor from another runtime instance/restore epoch is rejected or explicitly reset. Describe which lifecycle diagnostics are outside the authoritative activity event stream.

Events support inspection and later observation features. Full historical reconstruction and external exactly-once delivery remain separate future contracts. Internal parcel ownership and delivery credit still require exact transition invariants.

## Checkpoints and continuation

Checkpoint export occurs at a serialized committed boundary and returns detached finite JSON. Include every field needed to continue: canonical scene/scenario identities and versions, run ID, tick, authoritative states, next IDs, complete PRNG streams, timed activities, routes/progress, resource ownership/tickets, round state, counters, event sequencing and retained history.

Restore validates structure and semantic consistency before replacing state or dynamic resources. Verify bound scene/scenario digests, supported definition versions, unique identities, actor positions/progress, ground contact, parcel ownership, legal activity phases, route validity, reservations, deadlines, counters, resource budgets, and finite numeric conversions.

Restore is allowed at documented paused/terminal states and returns a paused runtime. A successful restore invalidates stale requests/cursors through a new runtime-instance token. An invalid restore preserves the prior model, actor presentation, event range, world revision, observer, and owned resources.

Continuation evidence compares an uninterrupted branch with a checkpoint-restored branch at matching later ticks. Cover travel, interaction deadlines, contention and dispatch randomness. Compare complete canonical authoritative state and event suffixes. The checkpoint loader must use saved progression rather than rebuilding the scenario from its original seed.

File publication uses existing staging and explicit overwrite/replacement policy. A successful save reports the actual committed tick and state digest. A scene file, initial scenario, event tail, or rendered frame by itself is insufficient checkpoint evidence.

## Static world and dynamic presentation

### World coordination

A loaded scenario pins one committed authored world. Authored mutations, assembly application, scene loading, migration publication, and visual replacement are rejected while that scenario remains attached, including while paused. Unload the simulation, edit the authored world, then validate/load a new scenario against the resulting fingerprint.

Enforce the guard inside the serialized world mutation path. Scenario preparation and binding must coordinate with pending world edits so neither operation can pass a stale pre-check. Unload/dispose releases the pin only after stopping ticks and detaching owned dynamic state. Camera controls, transient diagnostics, and weather presentation remain available while pinned.

This explicit first-phase boundary prevents routes or checkpoints silently referring to replaced geometry. Live-edit reconciliation remains deferred. Existing static-scene workflows retain their behavior when no simulation is attached.

### Actor rendering

Create a dynamic renderer for procedural couriers and parcels using shared material roles, metric coordinates, light, fog, shadows, and the selected visual profile. Provide recognizable winter clothing, oriented walking, carrying, pickup, and handoff poses. All parts resolve to stable actor/job identities for inspection.

Prepare actor geometry/materials and their visible shader variants before activation. Updates change dynamic transforms/poses and owned instance buffers, leaving static construction generations untouched. Validate finite transforms at the CPU/GPU boundary and enforce actor/part/light budgets. Define dynamic bounds and shadow participation.

Separate logical state from previous/current presentation samples. Inspection reports the authoritative tick; renderer diagnostics report the last drawn tick and interpolation fraction. An actual frame capture identifies the state it rendered. Rendering faults stop or fault the presentation driver with explicit diagnostics and preserve the last valid logical checkpoint; a failed frame is never reported as successful evidence.

Unload, reset, restore, failed preparation, viewer restart, and shutdown must release the correct dynamic resources and schedulers. Repeated attach/run/unload cycles preserve static ownership and produce no additional background loops or retained listeners.

## Public interfaces and agent workflow

Freeze final names during the contract step. Proposed programmatic/browser operations are:

- `listActorDefinitions`, `describeActorDefinition`, `listActivities`, `describeActivity`, `listScenarios`, and `describeScenario` for exact-version discovery.
- `validateScenario` and `prepareScenario` for shared structural, navigation, capacity, and compatibility checks.
- `loadScenario` to attach a prepared scenario to the current committed world in paused state.
- `start`, `pause`, `advanceTicks`, `reset`, and `unload` for serialized lifecycle/time control.
- `inspectSimulation`, `getActor`, `listJobs`, `inspectNavigation`, and `readEvents` for detached snapshots.
- `exportCheckpoint` and `restoreCheckpoint` for exact committed-boundary persistence.

The browser exposes a dedicated simulation bridge while preserving existing `world` and weather presentation signatures. Public operations carry expected instance/revision information where stale requests would overwrite newer state. State errors have actionable codes, JSON paths, and actor/job/world context.

Extend the current CLI and catalog rather than adding a separate service. Proposed command contracts:

| Operation | Proposed surface | Required behavior |
| --- | --- | --- |
| Discovery | Existing `catalog` and exact-version `describe` selectors | Include actor/activity/scenario contracts; detached JSON, no rendering allocation |
| Scenario validation | `validate-scenario --input SCENE --scenario SCENARIO` | Use public validation and navigation preparation; identify model-only evidence |
| Headless execution | `simulate --input SCENE --scenario SCENARIO --request RUN_REQUEST --output DIRECTORY` | Advance an explicitly bounded tick request; optional checkpoint input; publish checkpoint, bounded events, report and manifest as one bundle |
| Checkpoint inspection | `inspect-simulation --input SCENE --scenario SCENARIO --snapshot CHECKPOINT` | Validate and inspect a paused restored state without implied execution |
| Live observation | Existing `preview` with optional scenario/checkpoint inputs | Prepare paused, expose explicit start/pause/step and state diagnostics, retain owned-session lifecycle |
| Review frames | Existing `capture` with explicit scenario/checkpoint inputs | Restore paused, render all requested views at the same committed tick, preserve actual browser evidence |

Requests define run ID, finite tick count, and any supported control sequence explicitly. A CLI run exits after its bounded task. The browser may run the supported repeat scenario until explicitly paused or a documented boundary/fault occurs. Preserve JSON stdout envelopes, stderr progress, nonzero failure exits, inert input, safe file publication, and process ownership.

Simulation capture manifests include scene/scenario fingerprints, engine/definition versions, run ID, checkpoint/state digest, authoritative tick, drawn tick/interpolation policy, lifecycle status, event range, and existing visual/camera/weather/graphics provenance. Capturing several camera views freezes the same state. Arbitrary timeline seeking and event replay remain deferred.

## Implementation sequence

### Step A: contracts, scenario fixture, and traceability

Freeze actor shape, station/capacity rules, navigation domain, reservation policy, timing representation, update order, lifecycle/transition tables, exact versioning, checkpoint schema, event retention, stale-request handling, and CLI requests. Derive numeric/allocation/work bounds from supported fixtures and arithmetic analysis.

Before coding, expand every row below into `docs/verification/phase-4/traceability.md` with exact implementation location, test entry point, negative case, and status. Prototype the authored station layout and clearance assumptions against actual geometry. Resolve a material scope conflict in the plan before implementing dependent consumers.

### Step B: headless time, state, and ownership

Implement strict scenario discovery/validation, simulation lifecycle, world pinning, coordinated commands, fixed ticks, seeded streams, immutable snapshots, transactional advancement, bounded events, cancellation, and fault reporting. Verify empty/minimal and adversarial states before adding the scenario loop.

### Step C: certified navigation and courier activities

Implement shared ground-clearance metadata, route preparation, terminal capacity, geometric conflict regions, full-trip reservation, route progress, waits, parcel ownership, pickup/delivery, dispatcher, and finite/repeating round rules. Verify complete headless rounds, blocked cases, contention, fairness and bounds.

### Step D: dynamic actors and browser controls

Implement reusable courier/parcel presentation, visible poses, shared visual materials, actual shader preparation, the real-time driver, independent clock controls, interpolation diagnostics, and free observation. Verify that different camera/frame schedules leave the same tick-driven outcomes and that static generations remain unchanged during movement.

### Step E: checkpoint continuation and public tooling

Implement full checkpoint export/restore and fresh-process CLI workflows. Verify branches during travel, timed interactions and contention, invalid restore preservation, scene mismatch, file faults, actor shader faults, cancellation, and session/resource cleanup. Capture a restored paused state through the actual browser.

### Step F: autonomous acceptance and compatibility

Run the full public acceptance exercise on independent courtyard arrangements. Observe multiple couriers, successful parcel exchanges, finite-round completion, repeat progress, paused/stepped operation, and checkpoint continuation. Record actual model/browser/resource evidence and rerun inherited compatibility suites. Report complete, partial, and deferred requirements separately.

## Requirement traceability

All rows are implemented and verified under the frozen supported contract; detailed evidence is recorded in [traceability](../verification/phase-4/traceability.md). Code boundaries are `src/engine/simulation/` for runtime/contracts/navigation, registered actor/activity/scenario modules for reusable behavior, a dynamic rendering adapter, and existing world/viewer/CLI integration points. Final locations and test names are recorded before implementation.

| ID | Requirement | Planned implementation location | Verification and failure to catch | Status |
| --- | --- | --- | --- | --- |
| P4-R01 | Authored scenario and checkpoint contracts are strict/versioned | Simulation schemas/registry | Unknown fields/versions, inert executable-looking values, invalid references; catch ambiguous or silently substituted contracts | Implemented and verified |
| P4-R02 | Discovery is detached, accurate and allocation-free | Catalog/definition registry | Schema/default/example agreement and mutation/allocation instrumentation; catch stale descriptions or rendering during discovery | Implemented and verified |
| P4-R03 | Scene/scenario binding has canonical compatibility identity | Fingerprinting/preparation | Reordered keys, fresh normalized load, changed geometry/profile/definitions; catch accidental equality or stale binding | Implemented and verified |
| P4-R04 | Runtime state and logical IDs have one authoritative owner | Simulation state/snapshots | Detached mutation, duplicate IDs, stale-instance controls; catch shared mutable snapshots or identity reuse | Implemented and verified |
| P4-R05 | Fixed ticks are independent of rendering and inspection | Clock/core/real-time driver | Headless vs browser, different frame rates/camera paths/queries; compare matching-tick state and events | Implemented and verified |
| P4-R06 | Pause, manual advance and lifecycle enforce their transition table | Runtime/control queue | Repeated/invalid controls, zero/invalid/oversized advances, running-to-paused boundaries; catch hidden progress or undefined transitions | Implemented and verified |
| P4-R07 | Catch-up, hidden-tab and clock controls have explicit semantics | Browser scheduler/UI/presentation | Large time gaps, suspension, weather-only pause, camera movement while paused; catch silently skipped ticks or coupled clocks | Implemented and verified |
| P4-R08 | Failed ticks and cancelled advances preserve transaction boundaries | Tick staging/control queue | Handler fault midway, cancellation after yielded work, competing controls; catch partial ownership/counter/event commits | Implemented and verified |
| P4-R09 | Random streams and update ordering support scoped reproducibility | PRNG/activity dispatcher | Same seed/commands/ticks with reordered containers and render schedules; compare saved PRNG state and event suffixes | Implemented and verified |
| P4-R10 | Numeric and work bounds cover composite simulation arithmetic | Schemas/clock/movement/budgets | Tick/counter/deadline/distance limits, overflow and maximum workload; catch non-finite CPU/GPU state or unbounded loops | Implemented and verified |
| P4-R11 | Static connectivity remains compatible and navigation adds real clearance | Navigation/shared layouts | Narrow paths, low/wrong support, blocked segment, invalid turn/terminal; catch treating a centerline route as actor clearance | Implemented and verified |
| P4-R12 | Ground obstruction metadata agrees with generated geometry | Construction semantics/navigation | Ground-footprint vs generated support/obstruction assertions, canopy/light distinctions; catch imaginary corridors or overbroad envelopes | Implemented and verified |
| P4-R13 | Route progress handles world scale, short links and exact arrival | Movement/path resolver | Multiple segments per tick, zero-distance connectors, rotated/scaled assemblies, overshoot; catch teleportation, loops or wrong physical speed | Implemented and verified |
| P4-R14 | Reservations cover geometric conflicts and terminal occupancy | Conflict regions/reservation manager | Opposing/shared/crossing paths, adjacent corridors, idle terminals; assert no incompatible simultaneous occupancy | Implemented and verified |
| P4-R15 | Reservation acquisition is atomic and waiting is inspectable | Reservation queue/activities | Partial-acquisition failure, queued requests, release/cancel/restore; catch hold-and-wait, leaked resources or hidden blockers | Implemented and verified |
| P4-R16 | Supported scenarios make progress under the documented fairness policy | Dispatcher/reservations/scenario fixtures | Sustained contention, repeat rounds, occupied destinations and disjoint routes; catch fixture deadlock, starvation or unconditional liveness claims | Implemented and verified |
| P4-R17 | Activity transitions enforce timing, location and ownership | Activity handlers/state machines | Pickup/delivery at wrong location/time/owner, repeated terminal transition; catch fake interactions or duplicate credit | Implemented and verified |
| P4-R18 | Parcel/job/counter invariants hold across all transitions | Scenario jobs/ownership/rounds | Dispatch, carry, delivery, cancellation, restore and fault assertions; catch lost/duplicated parcels, counter drift or objective overshoot | Implemented and verified |
| P4-R19 | Finite and repeating autonomous scenarios run to observable outcomes | Scenario dispatcher/round rules | Complete round, repeat continuation and bounded retirement; catch an idle scaffold, premature completion or growing history | Implemented and verified |
| P4-R20 | Unreachable/blocked/fault outcomes are bounded and actionable | Activities/diagnostics/retry policy | Disconnected target, no eligible work, unsupported config, handler failure; catch busy retry loops or false success | Implemented and verified |
| P4-R21 | Event observation is ordered, detached and bounded | Event ring/cursor API | Same-tick ordering, expired cursor, restore epoch, consumer mutation/reentry; catch lost history without a gap or pre-commit events | Implemented and verified |
| P4-R22 | Checkpoints contain complete continuation state | Checkpoint exporter/schema | Save during movement, timed phase, contention and dispatch; inspect required PRNG/queue/ownership/deadline fields | Implemented and verified |
| P4-R23 | Restore validates semantic consistency and commits atomically | Checkpoint validator/runtime | Wrong scene/version, duplicate claims, invalid progress, parcel owner, deadline/counter/resource corruption; catch accepted impossible states | Implemented and verified |
| P4-R24 | Restored continuation matches uninterrupted execution in scope | Core/persistence acceptance | Fresh-process branches at later ticks, canonical state and event suffix comparison; catch reseeding or missing hidden state | Implemented and verified |
| P4-R25 | World pinning is enforced against queued edits and loads | World/simulation coordinator | Race scenario prepare with edit/load/construction/visual change, paused edits, unload retry; catch stale graph/model split | Implemented and verified |
| P4-R26 | Dynamic actor rendering preserves static generations and identities | Dynamic adapter/ownership/materials | Run many ticks; compare static generation/digests, actor-part ownership, buffers and scene exports | Implemented and verified |
| P4-R27 | Actors visibly walk, carry and interact in the shared visual system | Procedural actor/pose renderer | Ground/oblique/overview captures and motion review; catch static markers, detached parcels or profile-incompatible materials | Implemented and verified |
| P4-R28 | Actual rendered state identifies its authoritative tick | Viewer/interpolation/diagnostics | Different frame schedules and frozen multi-view capture; compare model tick, drawn tick and pose | Implemented and verified |
| P4-R29 | Dynamic shaders, GPU inputs and rendering faults are checked | Actor adapter/visible shader gate | Canvas/target/shadow faults, extreme allowed pose inputs, context failure; catch false browser success or partial actor activation | Implemented and verified |
| P4-R30 | Simulation resources and schedulers have owned lifecycles | Runtime/dynamic adapter/viewer | Repeated prepare/reject/reset/restore/unload/dispose, late callbacks, cancellation; catch leaks, duplicate loops or stale updates | Implemented and verified |
| P4-R31 | Public API and CLI execute the same supported behavior | Browser bridge/CLI/runtime | Process acceptance for validate/run/inspect/preview/capture and invalid flags; catch test-only logic or misleading evidence labels | Implemented and verified |
| P4-R32 | State and capture publication preserve previous outputs on failure | CLI bundle/file tools | Write/promotion fault, cancellation, shader/browser failure, overwrite refusal; compare prior scene/checkpoint/frame bytes | Implemented and verified |
| P4-R33 | Independent layouts use the same scenario/actor/activity definitions | Example scene/scenario pairs | Public setup/run/reload on distinct courts; catch hardcoded world IDs, routes or camera-dependent behavior | Implemented and verified |
| P4-R34 | Resource budgets cover repeated autonomous execution | Scenario/runtime/navigation limits | Maximum supported actors/jobs/routes/events, repeat soak, measured cooperative work bounds; catch aggregate growth or blocked tooling | Implemented and verified |
| P4-R35 | Existing world, visual and agent workflows remain compatible | Inherited suites and fixtures | Node/CLI/browser/visual/build checks including F1–F3, profile/version behavior, artifact/process ownership | Implemented and verified |
| P4-R36 | Documentation and acceptance prove the full observable scenario | Agent guide/API/CLI/examples/report | Execute documented workflow, inspect actual browser evidence and trace every requirement; catch nominal completion or unsupported replay claims | Implemented and verified |

## Verification and evidence

Use existing Node, integration, process-level CLI, browser, visual and production-build checks. Add model/property-based or adversarial sequences where they reveal transition and ownership defects. The headless core should test without GPU allocation; rendering requirements use the actual canvas and enabled shader variants.

Checkpoint equivalence covers all stateful phases, including blocked queues, interaction deadlines, and PRNG state. Inject faults after partial staged work. Exercise lifecycle races and cancellation through public operations. Preserve both authored scene data and current simulation state on rejection.

Measure supported fixture and boundary workloads: actors, dynamic parts, jobs, queued requests, graph/conflict regions, events, snapshots, tick cost, route-preparation cost, actor preparation, draw/instance counts, resources, capture cost, and owned cleanup. Record hardware/runtime/build identity. Choose/enforce schema and work bounds before marking requirements complete. This plan makes no frame-rate, throughput, or wall-time completion promise.

Run a repeat-mode soak with an explicit recorded tick budget and assert bounded resources, valid ownership, continued completed jobs, and event retention. A bounded test run supplies observed evidence; general liveness claims require their stated assumptions and invariants.

Place evidence in `docs/verification/phase-4/`: frozen contracts, traceability, scenario requests, scene fingerprints, executed commands, model/browser test results, checkpoint branch comparisons, event/ownership assertions, resource measurements, observed motion review, actual frame manifests, and final report. Preserve inherited fixtures and historical acceptance records.

## Definition of done

- [x] Actors, activities, scenarios, and checkpoints have accurate exact-version contracts and discoverable examples.
- [x] Simulation time, pause, stepping, suspension, faults, and lifecycle work independently from camera/rendering/weather presentation.
- [x] The headless core and real-time driver share deterministic tick transition logic within the documented compatibility boundary.
- [x] Supported routes have verified support, clearance, terminal capacity, and conflict-aware occupancy.
- [x] Procedural actors visibly move, carry parcels, and perform timed pickup/delivery interactions.
- [x] Jobs, parcel ownership, reservations, counters, and objectives remain consistent through success, waiting, cancellation, and failure.
- [x] The finite round completes and repeat mode continues autonomously on supported independent layouts.
- [x] Events and inspection are detached, ordered, bounded, and explicit about history gaps.
- [x] Checkpoints restore complete state and match uninterrupted continuation at verified later ticks.
- [x] World pinning and coordinated commands prevent stale geometry and simulation state from diverging.
- [x] Dynamic rendering retains static ownership and reports the actual tick represented by captured frames.
- [x] Public API/CLI/browser workflows validate, run, inspect, save, restore, preview, and capture the scenario.
- [x] Failed operations preserve committed state and prior artifacts; owned resources/processes/schedulers clean up correctly.
- [x] Numerical/resource boundaries, negative cases, lifecycle races and inherited compatibility suites pass with evidence.
- [x] Every in-scope traceability row is fully verified, with partial and deferred work reported separately.
- [x] Acceptance demonstrates the complete observable autonomous scenario and identifies its concrete navigation, persistence, and runtime limits.

## Closure self-review

Compare implementation and evidence against the master plan, this specification, frozen contracts, and the complete matrix. Inspect for frame-driven logic, shared random streams, missing checkpoint fields, reseeded restore, partial tick commits, duplicate delivery credit, stale event cursors, uncaught world-edit races, unvalidated clearance, route reservation gaps, deadlock/starvation within supported assumptions, unbounded history, duplicate schedulers, shader bypasses, and damaged artifact replacement.

Review actual actor motion and interactions from multiple camera positions. Separate verified simulation behavior, presentation evidence, partial work, and deferred Phase 5 replay/production capabilities. Phase 4 closes when the reusable engine guarantees and the complete autonomous scenario both have direct evidence.
