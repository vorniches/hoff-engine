# Courtyard simulation

An authored scene/scenario pair runs courtyard deliveries. Scenes retain static geometry and visual profiles. Scenarios select exact actor/activity definitions, actors, entrance-associated outdoor stations, network, seed, timing and round rules. A full checkpoint stores progressed authoritative state. Discover the complete schemas with `scene describe --scenario courtyard-deliveries --version 1` and read the [frozen contracts](verification/phase-4/contracts.md).

## Public workflow

```sh
node scripts/scene.js describe --actor courier --version 1
node scripts/scene.js describe --activity pickup --version 1
node scripts/scene.js validate-scenario --input scenes/simulation/compact.scene.json --scenario scenes/simulation/compact.scenario.json
node scripts/scene.js preview --input scenes/simulation/compact.scene.json --scenario scenes/simulation/compact.scenario.json --run-id my-deliveries
```

Preview loads paused. Start simulation, Pause simulation and Step simulation control logical time. Pause snow and Space control snowfall. Camera controls remain available. Browser controls and inspection live on `window.simulation`; authored operations retain `window.world`.

Save `{"runId":"my-deliveries","ticks":70}` in `/tmp/delivery-run.json` and choose fresh output directories:

```sh
node scripts/scene.js simulate --input scenes/simulation/compact.scene.json --scenario scenes/simulation/compact.scenario.json --request /tmp/delivery-run.json --output /tmp/delivery-state
node scripts/scene.js inspect-simulation --input scenes/simulation/compact.scene.json --scenario scenes/simulation/compact.scenario.json --snapshot /tmp/delivery-state/checkpoint.json
node scripts/scene.js simulate --input scenes/simulation/compact.scene.json --scenario scenes/simulation/compact.scenario.json --snapshot /tmp/delivery-state/checkpoint.json --request /tmp/delivery-run.json --output /tmp/delivery-continued
node scripts/scene.js capture --input scenes/simulation/compact.scene.json --scenario scenes/simulation/compact.scenario.json --snapshot /tmp/delivery-state/checkpoint.json --request scenes/examples/capture.request.json --output /tmp/delivery-frames
```

The capture request above selects compact views. Another scene uses its own saved IDs or explicit cameras. Simulate publishes checkpoint.json, events.json, report.json and manifest.json together. Existing bundles require `--replace`. Capture restores paused; all views observe the same committed tick. A finite round stops at its completion boundary and reports the actual ending tick. Repeat is an authored scenario rule selected before loading.

`linear.*.json` exercises another arrangement. `capacity.*.json` exercises maximum actor/station counts and movement step. Dedicated holding spurs and turn pads are ordinary authored paths. Gameplay follows explicit references. `scripts/create-simulation-examples.js` rebuilds fixtures through public world operations and requires `--overwrite` for authored replacement.

## Programmatic controls

```js
import { WorldRuntime } from '../src/engine/runtime.js';
import { SimulationRuntime } from '../src/engine/simulation/runtime.js';

const world = new WorldRuntime();
await world.loadScene(sceneDocument);
const simulation = new SimulationRuntime({world});
const controls = () => {
  const current = simulation.inspectSimulation();
  return {instanceToken: current.instanceToken, expectedRevision: current.controlRevision};
};
await simulation.loadScenario(scenarioDocument, {runId: 'my-deliveries', ...controls()});
await simulation.advanceTicks(70, controls());
const checkpoint = await simulation.exportCheckpoint();
await simulation.restoreCheckpoint(checkpoint, controls());
simulation.getActor('actor:courier-0');
simulation.listJobs();
simulation.inspectNavigation();
const events = simulation.readEvents();
simulation.readEvents(events.cursor);
await simulation.unload(controls());
simulation.dispose();
world.dispose();
```

Node controls require the current token/revision. Browser controls capture them at invocation and also accept explicit options. Queued stale controls reject. Load/reset/restore/unload issue a new token. Inspection returns detached authoritative state, derived elapsed/remaining interaction ticks, remaining route distance, blockers and faults. Checkpoint export serializes with controls and preserves their revision. Inspection consumes separate observation state.

Saved job `blockers` record the last reservation attempt. `listJobs().currentBlockers` and inspection's activity blockers resolve current owners at the inspected tick, including intervals between retries. These derived observations preserve authoritative checkpoint content.

A fresh runtime restores with `restoreCheckpoint(checkpoint, {scenario: scenarioDocument, ...controls()})`. Restore produces paused lifecycle. A completed checkpoint retains its completed round record; reset starts the authored initial configuration. Pause preserves terminal/fault lifecycle. Disposal is idempotent, cancels staging and releases owned presentation and the world pin.

## Movement and reservations

Upright actors move on horizontal upward-facing path rectangles with world-meter shape/speed under translation, yaw and uniform scale. Contact uses the generated road top. Snow accumulation is traversable soft surface decoration. Physical buildings, steps, props, lamp parts, trunks and low canopy have conservative obstruction bounds; refined lamp/tree metadata share generator layouts. Conservative bounds may reject a plausible corridor.

Preparation covers each route's swept footprint, turns and terminals through bounded polygon subtraction against coplanar path support. Zero-distance connectors retain semantic references while movement collapses them. Shortest-distance routes have stable tie-breaks. Existing static `world.queryRoute` keeps its connectivity contract.

Idle stations stay outside unrelated through traffic. FIFO eligible tickets atomically reserve source/destination claims and all geometrically conflicting complete routes before pickup. Crossings/adjacent routes conflict even with distinct graph nodes. Disjoint trips can run together. Arrival releases the trip reservation and commits terminal occupancy. Timed delivery transfers the parcel and single credit while preserving that occupancy. If a waiting destination became occupied, bounded retry can select a vacant unclaimed reachable target while preserving its ticket/source parcel. This resolves stale-target waiting cycles within the supported connected fixtures. Unsupported clearance rejects preparation; disconnected or stalled work stays inspectable.

Every terminal component containing actors requires a vacant reachable station at preparation. An impossible initial component capacity receives `INVALID_CAPACITY`. Disconnected destinations in other components remain explicit in navigation inspection and are excluded by bounded destination selection. Terminal IDs, including inherited JavaScript property names, remain inert data.

## Time, persistence and bounds

Logical time derives from integer tick and tickMs. Timed activities use integral deadlines. Manual advance stages the whole bounded request, yields in bounded chunks and commits once. Cancellation/handler failure preserves its starting state and event cursor; a handler failure exposes fault lifecycle. Real-time execution commits individual ticks with the same registered handlers.

The browser driver uses the existing viewer loop. Hidden tabs pause simulation. A large gap/backlog pauses with `SIMULATION_LAG`; resume is explicit. Speed changes wall-time conversion while movement stays in simulated meters per second. Interpolation, camera and weather remain presentation state.

Canonical SHA-256 identities cover complete normalized authored scene/scenario documents and exact versions. Object keys sort recursively; ordered arrays retain order and scenario actors/stations normalize by identity. Checkpoints retain actors, jobs, parcel owners, routes/progress, reservations, occupancy, tickets, next IDs, deadlines, rounds/counters, separate PRNG streams and bounded event sequence/history. Structural/digest/semantic checks precede activation. Reproducibility is scoped to recorded engine/runtime/build combinations and tested Node/Chromium combinations.

Expired event cursors report a history gap and retained range. Restore/reset invalidate older tokens. Completed jobs retire under bounded retention; counters and event tails summarize outcomes. Historical reconstruction and arbitrary seeking belong to Phase 5.

Schemas enforce actor/station/graph/event/time/allocation bounds. The dynamic renderer uses fixed part counts, borrowed visual materials, owned geometry and finite vertex checks against the certified actor footprint/height. Canvas/offscreen/shadow shaders prepare before activation. Captures identify drawn/authoritative ticks, interpolation, fingerprints, event range and graphics/camera/weather provenance.

Attached simulations pin the world, including paused/terminal states. Authored mutations reject with `WORLD_PINNED`. Unload, edit and bind the new fingerprint. Rejected prepare/restore preserves committed state/presentation; file tools preserve existing bundles on rejection.

See [traceability](verification/phase-4/traceability.md). `node scripts/verify-simulation.js` records public CLI workflows, fresh-process continuation and paused browser captures in a fresh evidence directory. `--replace` explicitly updates the evidence index. Scripted automation and agent visual inspection have separate provenance.
