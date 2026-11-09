# Phase 5: Observation and Video Production

Status: planned. All implementation requirements below remain planned.

Parent: [Project Master Plan](../master-plan.md).

Dependencies: the construction and tooling contracts from [Phase 2](phase-2.md), the visual/capture system from [Phase 3](phase-3.md), and the simulation/checkpoint contracts from [Phase 4](phase-4.md). The [Phase 4 report](../verification/phase-4/report.md) records the supported outdoor-delivery runtime. Phase 3's separate user visual acceptance remains pending under its own specification.

## Outcome

Observe autonomous activity, find an event worth showing, return to that event, choose another camera angle, and export a playable video through public tools. Cameras and production choices operate on the same reconstructed world state and preserve the recorded activity outcome.

This phase selects local offline video export as its end-to-end production workflow. The initial delivery is a silent H.264 MP4 produced from actual engine frames with explicit frame timing. Interactive observation and following also work while the supported simulation runs. Recording sessions produce reusable run archives; production documents describe how to film those archives.

The result must include working observation controls, verified replay, a real encoded video, machine-readable provenance, and an agent-accessible authoring workflow. A folder of screenshots or an encoder placeholder satisfies only part of that result.

## Scope

### Included

- Persistent observation bookmarks and reusable fixed/follow camera rigs.
- Actor/activity following, explicit camera transitions, and clean viewport output.
- Versioned production documents with shot ranges, source times, camera selection, and output settings.
- Bounded run recording with exact input identity, checkpoints, complete covered event history, and state-verification records.
- Event search, bookmarks, isolated replay, exact tick seeking, and re-filming the same activity from another camera.
- Deterministic fractional-time presentation for actors, cameras, and weather within the supported renderer boundary.
- Actual browser-frame rendering and local MP4 encoding, followed by probing and decode verification.
- Programmatic/browser controls, CLI commands, discovery, examples, failure handling, resource limits, and acceptance evidence.
- Preservation of the existing scene/scenario fingerprints, world pinning, checkpoints, still capture, and safe artifact publication.

### Deferred

- Audio capture, sound design, voice, music, subtitles, and audio/video synchronization.
- A general nonlinear editing application, automatic cinematic direction, arbitrary effects, and broad camera asset libraries.
- Reverse simulation, editing past gameplay, alternate-outcome branching, multiplayer input, and arbitrary external nondeterministic inputs.
- Arbitrary live world edits during a recorded run, replay compatibility across engine changes, and cross-platform bitwise image guarantees.
- Indefinite history retention, automatic crash recovery of unfinished recordings, distributed storage, and resumable distributed rendering.
- Product packaging, automatic installation of external encoding tools, and a hosted production service. Distribution remains Phase 6.

Live broadcasting uses external tools such as OBS, with the engine's clean viewport as their visual source.

## Starting point and constraints

The viewer provides free navigation and saved scene views. The runtime provides stable actor identities, fixed ticks, full checkpoints, bounded event observation, dynamic actor rendering, independent weather time, and strict world pinning. Still capture owns its server/browser, holds a paused tick, validates actual canvas rendering, records diagnostics, and atomically publishes complete bundles.

Current checkpoints establish continuation, and the runtime event ring establishes recent observation. Historical event replay requires a covered run archive with complete inputs, event continuity, verified reconstruction, and explicit compatibility checks.

The current dynamic renderer interpolates positions between committed samples while using the current activity pose. Production sampling must define event boundaries, route corners, ownership changes, and interaction poses at fractional time explicitly. The real-time driver's frame schedule must not determine exported video content.

Scene fingerprints include authored views. Store production cameras and shot choices in separate documents so saving a new filming angle preserves scene/scenario compatibility. Existing saved scene views remain valid inputs.

Local inspection found `ffmpeg` and `ffprobe` on the development machine, with `libx264` listed among the installed encoders. This observation informs the proposed backend. Implementation must probe the actual tools and required encoding/decoding capabilities on every execution environment before starting a production job.

## Acceptance exercise

1. Discover camera-rig, run-archive, replay, and production contracts through the existing public catalog and exact-version description tools.
2. Open a courtyard scenario, save an observation bookmark, follow a courier, switch back to free navigation, and verify unchanged simulation state at matching ticks.
3. Record a bounded delivery run with an explicit origin, seed/checkpoint, coverage interval, checkpoint policy, and archive limits.
4. Search the archive for a delivery or round-completion event older than the live event-ring capacity. Inspect its actor/job/station references and exact tick.
5. Open an isolated replay session, seek before and after the event, and compare reconstructed authoritative state and emitted events with the recorded verification data.
6. Author a shot using a fixed overview and another using courier following. Film the same event interval from both cameras and verify identical source-state/event digests.
7. Export a multi-shot MP4 with explicit frame rate, dimensions, source mapping, weather time mapping, and overlay policy. Probe and fully decode the output.
8. Compare selected decoded frames with source renders and confirm camera framing, correct actor/parcel activity, absence of unintended UI, expected duration, and frame ordering.
9. Repeat rendering from the same archive and production document in the recorded graphics environment. Compare frame schedule, source-state identities, camera poses, and representative image differences.
10. Repeat the workflow on a distinct courtyard layout using the same observation, replay, and export capabilities.
11. Exercise corrupt/missing archive data, mismatched engine/scene versions, missing targets, out-of-range seeks, stale controls, cancelled jobs, encoder failure, failed frame draw, and failed artifact promotion. Verify explicit failures, preserved prior outputs, cleanup, and a corrected retry.

Record automation versus observed human/agent review provenance. Inspect actual motion and the resulting video as well as machine-readable state and frame evidence.

## Authored documents and compatibility

### Separate sources of truth

Maintain these distinct artifacts:

| Artifact | Responsibility |
| --- | --- |
| Scene/scenario pair | Authored world, visuals, initial actors, activity rules, and exact versions |
| Phase 4 checkpoint | Complete progressed authoritative simulation state |
| Run archive | Covered recorded progression, checkpoints, commands/events, identity and verification data |
| Observation/production document | Camera bookmarks/rigs, shot choices, timeline mapping, weather/output settings |
| Export bundle | Encoded video, production/input snapshots, provenance, verification results, and selected review frames |

Add independent strict schema versions for archives, camera rigs, and production documents. Keep scene schemas 1 and 2, scenario schema 1, and existing checkpoint semantics supported. Changing camera choices preserves the bound authored world and the recorded simulation outcome.

Documents are inert JSON. Exact-version descriptions come from their implemented validation contracts, including defaults, units, references, limits, and examples. Unsupported versions, unknown properties, incompatible camera targets, and invalid ranges produce actionable diagnostics.

Every archive/production resolves exact scene, scenario, checkpoint, visual, activity, and engine compatibility identities. Record an engine implementation/build identity and dependency-lock identity sufficient to reject incompatible replay. A runtime version label alone must not silently authorize changed transition code.

Freeze the final identity calculation and supported compatibility rules before implementing archive consumers. Archive data bundles normalized scene/scenario inputs and referenced checkpoints. The compatible engine and encoding tools remain explicit execution prerequisites.

### Production timing

A production document references an archive and contains an integer output frame count, rational output frame rate, dimensions, pixel ratio, ordered shot ranges, source-time mappings, camera rigs, and weather/display settings.

Output frame `i` has presentation time `i * fpsDenominator / fpsNumerator`. Expected video duration is `frameCount * fpsDenominator / fpsNumerator`. Use exact rational/integer scheduling with checked arithmetic; convert to floating-point presentation values only at validated renderer boundaries.

Shots use half-open output frame ranges and must cover the requested sequence without unintended gaps or overlaps. Each shot defines its source origin and nonnegative rational playback rate. A zero-rate shot is an explicit hold. Cuts may jump to another covered source interval; reverse playback remains deferred.

Frame count, frame-rate rational, playback rate, dimensions, duration, seek distance, and arithmetic products have enforced support bounds derived during the contract step. A request that exceeds archive coverage, simulation limits, or weather support fails before export work begins. Reaching a completed finite round requires an explicit end/hold policy.

## Observation and cameras

### Bookmarks and rig contracts

Provide fixed cameras, actor-follow cameras, and deterministic transitions between supported poses. Existing saved views can initialize a production camera; captured bookmarks store the validated actual pose and target in the observation document.

A fixed camera defines world or named-object-relative position/target, projection, near/far bounds, and optional transient framing settings. A follow camera names a stable actor ID, an explicit offset frame, target offset, and bounded framing parameters. State whether offsets follow actor heading or world axes. Resolve the followed actor from the rendered source pose at the sampled time.

Event bookmarks identify archive identity, event sequence/tick, involved IDs, and a selected source range. A retired job remains inspectable through archive events and reconstructed checkpoints. Selecting an event must resolve the recorded activity; it must not substitute the current live job with a similar name.

Missing/disposed targets, degenerate look directions, unsupported camera poses, and out-of-range projection values fail before replacing the valid camera state. An explicit user-selected fallback may hold the last valid pose; silent target substitution is outside the contract.

### Camera evaluation and control

Evaluate camera motion as a function of source/output time and authored rig parameters. Use explicit cuts and bounded pose transitions with deterministic interpolation. Stateful smoothing must either have checkpointed observation state or be replaced with a seek-independent evaluation rule. Seeking directly and playing through the same frame must resolve the same camera pose.

Handle heading wrap, camera/target coincidence, hierarchy transforms, actor stop/turn transitions, and large source-time jumps. Validate the actual pose against existing visual/hardware support before drawing. Collision-aware camera routing and automatic occlusion avoidance remain deferred; the author chooses and reviews the shot.

The live observer can select free, fixed, or follow mode while simulation runs. Pointer/keyboard takeover has a documented transition back to free control. Controls change presentation and leave simulation PRNG streams, queues, reservations, and activity outcomes unchanged. Camera controls remain available while simulation is paused.

Clean-output mode hides navigation UI, debug panels, focus decoration, selection outlines, and production controls from the exported image. Requested informational overlays are explicit document settings and appear in provenance. Errors stay available to the controlling agent/user even when the viewport is clean.

## Run recording and archive integrity

### Recording boundary

The initial recorder is a bounded local job that owns its simulation session. It starts from a validated initial state or explicit checkpoint, records forward logical progression, and stops at a requested tick/terminal boundary. Free observation in another session can inspect the completed archive without changing that source run.

Recording covers one monotonic simulation epoch. Reset, restore, unload, and arbitrary external activity changes either end the archive explicitly or are rejected by the recording controller. Camera/weather observation and wall-clock pacing do not become authoritative gameplay input. Accepted state-changing operations are versioned and ordered in the command record.

Add a committed-transition observation boundary to the simulation runtime. It exposes detached tick/event deltas and state verification data in the same order as committed state. It must cover events before live-ring eviction and preserve the atomicity of manual operations. Recorder-owned execution may advance one tick at a time to bound pending work. Existing callers retain their original transaction semantics.

The recorder drains each committed packet to owned staging storage before scheduling further progress. Bound queue depth, chunk size, and buffered bytes; use backpressure instead of dropping events or ticks. A write/quota/cancellation failure stops the owned job and prevents publication of a successful archive. This phase promises a validated finalized bundle, with unfinished staging identified as incomplete.

### Contents and coverage

An archive contains:

- Manifest/schema identity, normalized scene/scenario inputs, exact definitions, engine/dependency identity, run ID and origin checkpoint.
- Explicit first/last covered ticks, terminal boundary status, and the first/last covered event sequences.
- Ordered committed progression records, accepted authoritative commands, complete covered event chunks, and periodic state digests.
- Periodic full checkpoints plus a validated index mapping covered source ticks to reconstruction origins.
- Digests for every content chunk, index, checkpoint, and authoritative input, with ordered chunk continuity information.
- Recording settings, diagnostics, bounds, and execution provenance.

An archive starting from a noninitial checkpoint covers subsequent recorded progression and the explicitly retained origin history. Earlier missing history remains unavailable. A complete journal for the covered interval is required even when the runtime event ring wraps repeatedly.

Chunk and checkpoint intervals are validated configuration values. Archive duration, event count, disk usage, file/chunk count, reader allocation, and checkpoint spacing have explicit budgets. Finalization validates continuity, source identities, checkpoint consistency, event ordering, state verification records, and declared coverage before publishing the manifest/bundle.

Hashes establish content consistency under this contract. Authentication, signed provenance, and trust in third-party transition code are outside this phase's claims.

### Failure and publication

Use owned staging directories and the existing explicit bundle replacement policy. Prior successful archives stay intact when recording, validation, cleanup, or promotion fails. An incomplete recording never receives a successful archive manifest.

Cancellation and shutdown stop tick scheduling, drain or abort bounded writes according to the transaction policy, close only owned sessions/files, and report any retained incomplete staging path. Automatic recovery or continuation of interrupted staging is deferred.

The recorder's model may have committed a tick before a disk write fails; the incomplete job reports that boundary and publishes no validated archive. Do not claim atomic persistence between process memory and filesystem writes. A finalized archive is validated as a complete recorded interval before consumers accept it.

## Replay and returning to events

### Reconstruction

Replay opens a separate owned inspection session and preserves an unrelated live simulation/observer. It loads the archive's validated world/scenario, selects a preceding full checkpoint, restores complete state, and executes recorded transitions/commands up to the target tick using the compatible simulation core.

Compare reconstructed state digests and complete emitted event deltas with recorded verification data throughout the replayed interval. Mismatch stops playback with the exact tick, expected/actual identity, and diagnostics. A reseeded restart, applying visual actor positions, or trusting only a final screenshot is insufficient replay evidence.

Event lookup uses the complete covered archive index. Queries by type, tick range, actor, job, or station have bounded work and deterministic ordering. History outside coverage is explicitly unavailable. Commands/events after the archive boundary cannot be inferred from the scenario seed.

### Seek transaction and lifecycle

Prepare a seek in an isolated candidate, with bounded replay distance/work, progress reporting, and cancellation. Publish the reconstructed state, event cursor, camera, and source-time selection together after validation and dynamic presentation preparation. A failed seek preserves the previous valid replay state/view.

Use replay-instance and request-generation tokens to reject stale asynchronous completions. A later seek may cancel an earlier one; an earlier result must never replace the later committed result. Disposal cancels queued work and releases owned world/actor resources and preview sessions.

Replay controls are separate from live simulation controls. Forward replay, pause, exact seek, event selection, and camera changes must not dispatch new live gameplay tasks. In-place gameplay edits or alternate outcomes belong to a future branching contract.

### Continuation evidence

Compare recorded, uninterrupted, and checkpoint-seeked branches during travel, pickup, delivery, contention, round completion, and repeat mode. Include intervals older than event-ring retention, nonzero archive origins, repeated back/forward seeks, and seeks at checkpoint boundaries.

The replay guarantee is authoritative state/event reconstruction within the declared engine/runtime compatibility boundary. Camera and weather sampling have their own reproducibility evidence. Repeated pixel equality and encoded-file byte equality are separate claims requiring direct evidence.

## Fractional-time presentation

Render output frames at their exact rational source times. Restore/advance enough state to obtain the bracketing ticks, then evaluate a pure presentation sample. At an exact tick, sample its committed state. Between ticks, apply the frozen interpolation and activity-boundary contract.

Use route-distance sampling across route vertices so an interpolated actor follows the certified path rather than cutting a corner between sampled positions. Evaluate heading with a documented wrap/turn policy. Walking/carrying/interaction poses and parcel ownership must agree with the activity phases on the appropriate side of a transition. A delivery or pickup event becomes effective at its authoritative tick boundary.

Presentation sampling leaves authoritative checkpoints, event sequences, counters, random streams, and reservations unchanged. Camera following uses the same sampled actor pose as the rendered body. Validate sampled bounds and static/dynamic ownership through the existing renderer paths.

Weather mapping is explicit, for example an authored offset plus source elapsed time multiplied by a rational weather rate. A hold has a zero rate. Validate the full requested interval against the existing weather-time support. Silent clamping or wrapping is outside the contract. Camera-relative particle wrapping retains its documented presentation behavior; replay guarantees do not imply a new physical snowfall simulation.

Production draws use a controlled render entry point: freeze the real-time driver, evaluate the requested sample/camera/weather, complete a draw, validate the actual canvas programs/context, and read that exact frame. Background animation or the next browser callback must not race screenshot acquisition. Diagnostics identify source tick/fraction, sample-state identities, camera, weather time, and completed draw.

## Video export

### Chosen pipeline

Use an owned local Chromium session to render frames in deterministic requested order, then encode them with an owned FFmpeg process using `libx264` into an MP4. Use FFprobe and decode verification to validate the resulting stream. Probe exact binary identities and required capabilities before launching expensive rendering.

The baseline output is silent and uses the frozen supported pixel format/color contract. Choose H.264 profile/settings, pixel format, dimension constraints, encoder quality controls, and color conversion during contract review. Validate combinations explicitly. No automatic software installation or silent codec substitution is introduced.

Spawn processes with structured argument arrays and `shell:false`. Encode to an owned temporary output. Bound frame buffering and honor encoder input backpressure. Optional retained PNG frames are a declared output mode with their own disk budget; normal export need not retain every uncompressed frame.

Browser draws and offline frame timestamps determine clip content. Real wall time determines job completion cost, not video speed. Never duplicate or omit requested frames merely to maintain real-time throughput. Slow rendering receives progress updates or a bounded timeout/cancellation result.

### Color, viewport, and clean pixels

Render the selected viewport/pixel ratio through the existing profile/display contract. Read the scene canvas at its declared output dimensions, with UI exclusion enforced. Production defaults preserve the selected profile and use ordinary lit rendering; diagnostic modes require explicit authoring and manifest entries.

Freeze and verify the conversion from renderer RGB/display output to the chosen video color matrix, transfer, range, and chroma format. Container metadata alone is insufficient color evidence. Test controlled ramps/swatches, dim dusk surfaces, bright snow, emissive lamps, and small facade detail through source render, encode, and decode.

Dimensions must match output pixels exactly. Avoid implicit resizing, padding, cropping, or color transforms; any supported conversion is an explicit setting in the production document and manifest. Keep existing still-capture defaults compatible.

### Validation and publication

Before success, verify encoder exit status, complete MP4 finalization, expected video stream/codec, dimensions, pixel/color metadata, frame count, rational timing, presentation ordering, and expected duration. Fully decode the clip to catch corruption. Reject truncated output, missing/duplicate frames, timestamp discontinuities, unsupported codec requests, and unexpected extra streams.

Review representative decoded frames against their source renders. H.264's lossy output uses measured comparison tolerances rather than exact PNG equality. A second export compares schedule, states, camera poses, and decoded-frame behavior on a named tool/graphics environment; it makes no default encoded-byte-equality promise.

The final bundle contains the verified MP4, resolved production/input identities, archive reference/digest, sampled-frame provenance or bounded digest chunks, encoder/probe versions and arguments, verification results, and selected review frames. Coverage and frame ranges must account for the whole clip. Large per-frame metadata is chunked/streamed under enforced bounds.

Only a fully verified bundle is published. Existing output requires explicit `--replace`. Browser/server/encoder/probe processes close before publication under the existing ownership policy. Render/shader errors, non-finite samples, broken pipes, encoder hangs/crashes, disk errors, timeout, cancellation, decode failure, and promotion failure preserve prior successful artifacts. Cleanup diagnostics identify any retained staging/backup resources accurately.

## Public tools and operator workflow

Reuse existing catalog, runtime, viewer, CLI, error envelopes, and bundle publication. Proposed operation names and schemas are frozen before implementation:

| Surface | Proposed operations | Responsibility |
| --- | --- | --- |
| Discovery | `listCameraRigs`, `describeCameraRig`, archive/production schema descriptions | Exact supported settings, units, capabilities, versions and limits |
| Observation | `saveBookmark`, `applyBookmark`, `setCameraRig`, `inspectObservation` | Detached camera data and validated presentation-only control |
| Recording | `recordRun`, `validateArchive`, `inspectArchive`, `queryArchiveEvents` | Bounded owned recording and complete covered history |
| Replay | `openReplay`, `seekTick`, `selectEvent`, `pauseReplay`, `closeReplay` | Isolated verified reconstruction and explicit lifecycle |
| Production | `validateProduction`, `renderProduction`, `inspectProduction` | Validated frame schedule, actual encoding, verification and provenance |

Extend the CLI with coherent commands, proposed as `record-run`, `inspect-run`, `replay`, `validate-production`, and `render-video`. Reuse `describe` selectors for camera/production contracts. Existing `preview` can consume observation/production references; existing `capture` can capture a validated replay state without acquiring a new live outcome.

CLI jobs use explicit scene/scenario/checkpoint/archive/request/output paths. Human progress goes to stderr, stdout retains the structured final envelope, and failures exit nonzero. A ready preview remains active until interrupted; bounded recording/export commands finish and clean up. Input paths and quoted titles remain data passed to existing filesystem/process interfaces.

Provide a small browser observation interface for free/fixed/follow modes, bookmark selection, replay source time, event selection, and job progress/errors. Production documents remain the saved source of shot/output intent. A general timeline editor is deferred.

Update the agent guide, simulation guide, CLI reference, and a production guide with executable examples. A fresh-context agent should record a run, find a delivery event, author different angles, export a clip, inspect its manifest, and correct an invalid camera/range through public tools.

## Implementation sequence

### Step A: contracts and reference workflow

Freeze the archive coverage/version/identity contract, accepted commands, commit-feed semantics, checkpoint policy, camera rigs, seek lifecycle, fractional presentation, production timing, encoder/color format, schemas, and resource bounds. Measure supported scenes and encoding capabilities. Choose acceptance clips and event intervals from actual delivery activity.

Before coding, expand every row below into `docs/verification/phase-5/traceability.md` with exact implementation location, verification entry point, failure case, and status. Resolve scope conflicts in this plan before implementing dependent consumers.

### Step B: bookmarks, following, and controlled presentation

Implement observation documents, rig evaluation, free-control takeover, clean output, pure fractional actor/camera/weather sampling, and an exact production draw/readback entry point. Verify unchanged model outcomes and direct-seek versus continuous camera/sample equivalence.

### Step C: complete run archive

Implement the committed-delta boundary, recorder-owned bounded progression, complete event/checkpoint chunks, content/coverage validation, indexes, backpressure, cancellation, and finalized-bundle publication. Verify history beyond runtime retention and explicit incomplete-job failures.

### Step D: verified replay and event selection

Implement isolated sessions, checkpoint-based reconstruction, state/event comparisons, exact seeks, event queries, token-based stale-result rejection, and transactional dynamic publication. Verify multiple stateful phases and older-than-ring events from recorded and independently replayed branches.

### Step E: shot schedule and real video

Implement strict production validation, rational frame/source mapping, camera cuts/transitions, actual browser frame generation, bounded FFmpeg input, probing, decode verification, color checks, and atomic output bundles. Demonstrate re-filming one event from distinct angles with identical source-state identities.

### Step F: agent acceptance and compatibility

Run the complete public workflow on independent courtyard arrangements. Inspect encoded motion, phase transitions, clean framing, replay identity, actual output timing, errors, and resource/process cleanup. Run inherited tests and required new negative cases. Preserve Phase 3's existing acceptance status and historical visual fixtures.

## Requirement traceability

All rows are planned. Proposed implementation boundaries are `src/engine/observation/`, `src/engine/replay/`, and production orchestration under `scripts/lib/`, integrated with the existing simulation/runtime/viewer contracts. Freeze final paths and test names before coding.

| ID | Requirement | Planned implementation location | Verification and failure to catch | Status |
| --- | --- | --- | --- | --- |
| P5-R01 | Archive, camera and production contracts are strict, versioned and discoverable | Schemas/catalog | Unknown versions/fields, defaults/examples, detached snapshots, allocation checks; catch nominal or divergent discovery | Planned |
| P5-R02 | Production cameras preserve authored scene/scenario identity | Observation documents/fingerprinting | Save/edit bookmarks while world is pinned; compare scene export/digest, scenario binding and state; catch hidden authored-view edits | Planned |
| P5-R03 | Fixed/follow rigs resolve stable references and declared frames | Rig resolver | Actor movement/turns, nested world frames, missing targets, invalid offsets/projection; catch stale/render-index targets or double transforms | Planned |
| P5-R04 | Camera evaluation is independent of playback/seek history | Camera sampler/transitions | Direct seek versus continuous evaluation, heading wrap and time jumps; catch stateful smoothing drift | Planned |
| P5-R05 | Free/fixed/follow controls preserve simulation and recover on invalid input | Viewer/control queue | Camera takeover, pause, bad pose, stale controls; compare model/PRNG/events and prior view | Planned |
| P5-R06 | Clean output excludes unintended UI and records overlays | Viewer/canvas readback | UI visible in preview but absent from export, explicit overlay/diagnostic cases; catch page/HUD pixels in scene output | Planned |
| P5-R07 | Archive identity rejects incompatible engine/input state | Archive manifest/compatibility | Changed code/dependencies/scene/scenario/definitions/profile/checkpoint; catch silent replay substitution | Planned |
| P5-R08 | Recorder sees complete committed events before ring eviction | Simulation commit feed/recorder | Multiple ring wraps, dense same-tick events, failed/cancelled manual operation; catch missing, duplicated or uncommitted events | Planned |
| P5-R09 | Recording captures one explicit monotonic epoch and accepted inputs | Recording coordinator | Nonzero origin, reset/restore/unload attempts, invalid command and terminal boundary; catch ambiguous timeline identity | Planned |
| P5-R10 | Archive chunks, checkpoints and index enforce coverage/integrity | Archive writer/reader | Truncated/reordered/missing/corrupt chunks, gaps, invalid indexes and checkpoint metadata; catch false complete archives | Planned |
| P5-R11 | Archive event queries work beyond live retention | Event index/query API | Old delivery search, actor/job/type/range filters, absent earlier history, bounded query; catch ring-only history or invented events | Planned |
| P5-R12 | Recorder backpressure and limits prevent dropped data/unbounded growth | Recorder IO/budgets | Slow/full disk, bounded queue/chunks, event/file/quota ceilings, cancellation; catch silently skipped ticks/events | Planned |
| P5-R13 | Failed finalization preserves prior archives and identifies incomplete work | Archive bundle publisher | Write/validation/cleanup/promotion faults and interruption; compare previous bundle and reported staging status | Planned |
| P5-R14 | Replay reconstructs full state from checkpoints and recorded progression | Replay core/Phase 4 runtime | Travel/pickup/delivery/contention/round branches; compare complete canonical state and PRNG ownership | Planned |
| P5-R15 | Replay verifies state and events during reconstruction | Replay verifier | Recomputed-digest corrupted checkpoint, altered command/event/state record and mismatched tick; catch plausible-looking fake replay | Planned |
| P5-R16 | Seeking is bounded, cancellable and atomically published | Seek coordinator/dynamic adapter | Mid-seek cancellation/failure, maximum allowed distance, stale completion; preserve prior valid replay state/camera | Planned |
| P5-R17 | Replay session ownership preserves unrelated live activity | Replay sessions/world pin coordination | Open/close while another simulation/server runs, failed activation, disposal; catch resetting live state or killing another session | Planned |
| P5-R18 | Event selection resolves exact recorded identities and coverage | Event bookmarks/replay API | Retired jobs, multiple similar events, before/after archive limits; catch selecting current activity instead of historical event | Planned |
| P5-R19 | Fractional actor sampling follows routes and exact activity boundaries | Pure presentation sampler | Corners, short links, heading wrap, pickup/delivery boundaries and parcel transfer; catch corner cuts or early ownership changes | Planned |
| P5-R20 | Fractional presentation leaves authoritative state unchanged | Simulation/presentation boundary | Repeated samples, different cameras/frame rates, exact checkpoint/event comparison; catch rendering consuming randomness or changing activity | Planned |
| P5-R21 | Follow camera and rendered actor share the same source sample | Rig/presentation integration | Different alpha/rates, interaction poses and turns; compare actual target/body sample provenance | Planned |
| P5-R22 | Weather mapping is explicit, finite and reproducible in scope | Production sampler/weather | Offset/rate/hold boundaries, long source times, changed viewpoints; catch hidden clock advancement, clamp or wrap | Planned |
| P5-R23 | Output schedule uses checked rational timing and complete shot coverage | Production validator/scheduler | Fractional rates, holds/cuts, gaps/overlaps, arithmetic overflow, out-of-range source; catch dropped/duplicated scheduled frames | Planned |
| P5-R24 | Exact requested sample is actually drawn and read | Production renderer/browser controller | Background-frame race, invalid visible shader/context, failed draw, target output dimensions; catch stale screenshot success | Planned |
| P5-R25 | Same event can be filmed from different cameras with the same outcome | Archive/production integration | Distinct fixed/follow exports; compare source tick/state/event identities and review real video | Planned |
| P5-R26 | Encoder capabilities and requests are probed before rendering | Encoder/probe adapter | Missing/wrong binary, missing codec, unsupported dimensions/format; catch late failure or silent substitution | Planned |
| P5-R27 | Real MP4 encoding handles backpressure, exit and cancellation | Encoder process/frame pipeline | Slow/broken pipe, crash/hang, cancellation, excessive buffered data; catch unbounded memory or truncated success | Planned |
| P5-R28 | Video conversion preserves the declared color/display contract | Color conversion/verification | Source ramps, dusk/snow/lamp frames, decode comparison; catch wrong range/transfer/matrix or double conversion | Planned |
| P5-R29 | Final video has verified stream, count, timing and full decodability | FFprobe/decode verifier | Truncated/wrong stream, missing/duplicate frames, wrong duration/PTS, decode errors; catch merely successful encoder exit | Planned |
| P5-R30 | Export provenance covers every frame and actual execution settings | Manifest/frame metadata | Cross-check schedule, digests, camera, weather, source/graphics and encoder settings; catch stale or partial manifests | Planned |
| P5-R31 | Export publication preserves prior outputs on all failed stages | Bundle/files/process orchestration | Frame/render/encode/probe/write/promotion fault, interruption, replacement refusal; compare prior MP4/manifest bytes | Planned |
| P5-R32 | Browser/server/encoder/probe resources have owned bounded lifecycles | Session/process cleanup | Startup failure, signal, timeout, repeated jobs, conflicting sessions; catch orphan processes/listeners or collateral shutdown | Planned |
| P5-R33 | Runtime, CLI and browser expose the same workflow | Public APIs/CLI/observation UI | Record/query/seek/author/export through documented entry points, malformed flags and failures; catch private test-only paths | Planned |
| P5-R34 | Archive/replay/production resource limits are enforced in aggregate | Schemas/IO/readers/scheduler | Maximum coverage/events/chunks/checkpoints/frames/dimensions/queues and work chunks; catch individually valid but unbounded combined work | Planned |
| P5-R35 | Independent courts reuse observation and production capabilities | Example archive/production requests | Same workflow on compact/linear layouts with explicit refs; catch hardcoded scene/camera/job names | Planned |
| P5-R36 | Repeat exports establish scoped reproducibility evidence | Regression fixtures/export tests | Same archive/production/environment repeats; compare state/schedule/poses/source and decoded frames within measured tolerances | Planned |
| P5-R37 | Earlier world, visual, simulation and still-capture contracts remain compatible | Inherited suites/fixtures | Node/CLI/browser/visual/build, Phase 4 checkpoints/atomicity/pinning, Phase 1 F1–F3; catch broken legacy workflows | Planned |
| P5-R38 | Acceptance proves usable video and genuine event re-filming | Docs/acceptance/report | Fresh-context public workflow, older-than-ring event, seek and alternate-angle decoded clip review; catch screenshots-only or technical-only completion | Planned |

## Verification strategy and evidence

Use Node/model tests for rational scheduling, camera evaluation, identity, archive reading, event continuity, reconstruction, and transactional seek behavior. Use process tests for actual recording, capability probing, pipe backpressure, encoding/decoding, artifact promotion, cancellation, and owned process cleanup. Use real browser tests for clean pixels, following, fractional actors, correct draw/readback, visible shaders, and graphics provenance.

Inject corruption and failure after partial work at archive writes, seek reconstruction, frame draw, encoder input, video finalization, decode verification, and artifact promotion. Verify preserved prior state/outputs and successful corrected retries. Bound test work and redirect evidence into fresh directories to preserve historical records.

Resource analysis includes archive coverage/events/chunks, checkpoint size/spacing, seek distance, decoded input limits, frame buffers, pixel count, raw-frame disk mode, metadata, encoder/probe waits, and cancellation work. Derive enforceable bounds from measured supported clips and existing runtime arithmetic. No real-time rendering rate, indefinite recording duration, or fixed wall-time export promise is introduced.

Preserve separate comparisons for authoritative replay identity, deterministic presentation schedule, same-environment rendered images, decoded lossy video, and inherited legacy visuals. Define image/video tolerances from measured repeat/codec behavior. Avoid promoting a new baseline to hide a state/timing mismatch.

Evidence belongs in `docs/verification/phase-5/`: frozen contracts, expanded traceability, archive/production inputs, exact commands, recording coverage, checkpoint/replay comparisons, event queries, actual source/review frames, MP4s or linked output artifacts, probe/decode results, color measurements, resource/lifecycle tests, observed review, and final report.

## Definition of done

- [ ] Versioned observation, archive, replay, and production contracts have accurate discovery and executable examples.
- [ ] Free/fixed/follow modes, bookmarks, and camera transitions preserve simulation outcomes and pinned world identity.
- [ ] Clean output and actual fractional camera/actor/weather samples are verified through the real canvas path.
- [ ] Bounded recording produces complete covered event/checkpoint/state data beyond the runtime event ring.
- [ ] Archives reject corruption, unsupported versions, gaps, and incompatible scene/engine state.
- [ ] Replay reconstructs state/events from full checkpoints and recorded progression, with atomic cancellable seeks.
- [ ] Event selection returns to the exact historical activity, including retired jobs and older-than-ring events.
- [ ] The same source event is exported from different cameras with matching source-state/event identities.
- [ ] The production scheduler covers every output frame with exact rational timing and validated source ranges.
- [ ] A real MP4 is encoded, probed, fully decoded, and reviewed for motion, framing, color and UI exclusion.
- [ ] Manifests cover source identities, every frame range, actual display/encoding settings, diagnostics and verification results.
- [ ] Failure/cancellation preserves prior worlds, replay views, archives and video bundles according to their transaction boundaries.
- [ ] Owned browser/server/encoder/probe processes and temporary resources clean up under supported failure conditions.
- [ ] Resource/numeric boundaries and inherited compatibility suites pass with evidence.
- [ ] Public agent/browser/CLI acceptance works on independent courtyard layouts.
- [ ] Every in-scope matrix row is fully verified; partial implementations and deferred audio/branching scope are reported separately.

## Closure self-review

Re-read the master plan, this specification, frozen production/replay contracts, and complete traceability. Inspect for ring-only history, checkpoints masquerading as replay, lost committed events, unsupported engine substitution, silent source-range extension, stateful camera drift, actor corner cuts, early parcel transitions, screenshot races, hidden UI, inaccurate frame count/PTS, mislabeled color, unchecked encoder finalization, unbounded queues/history, stale seek publication, orphan processes, and damaged output replacement.

Review the actual encoded alternate-angle event clips and their state/event evidence. Report authoritative replay guarantees, presentation reproducibility, video verification, partial work, and deferred scope separately. Phase 5 closes when an agent can observe activity, return to its verified event state, change the filming angle, and produce a validated playable clip through the supported public workflow.
