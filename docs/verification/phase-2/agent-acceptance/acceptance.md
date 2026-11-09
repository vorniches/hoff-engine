# Fresh-context agent authoring acceptance

Actor: coding agent `/root/phase2_acceptance`, started by the parent implementation agent with a fresh authoring task on 2026-11-08. This is an observed agent exercise. The helper scripts record and invoke the documented public CLI. They serve as an execution notebook, while the authoring choices, repair calculations, and frame review were performed by the agent.

Task: follow the project entry guide, discover supported contracts, author two independent courtyards, inspect structure, query routes, perform an atomic building/path repair, verify stability and fresh-process reconstruction, and obtain actual rendered evidence. Scope is this acceptance directory. Engine implementation status belongs to the parent task.

Read entry material: root `AGENTS.md`, `docs/agent-guide.md`, `docs/construction-library.md`, `docs/scene-cli.md`, `docs/world-api.md`, and the Phase 2 acceptance exercise. Discovery used catalog plus exact-version descriptions for the apartment block, connection network, both templates, and environment. The catalog snapshot is [catalog.json](catalog.json). Description envelopes and all subsequent commands are under [logs](logs/). Every command records argv, UTC start, measured duration, process exit, stdout, and stderr in [commands.jsonl](commands.jsonl). [environment.json](environment.json) records the observed Node/OS/CPU environment. Timings describe this execution under concurrent repository work.

## Authored environments

| Scene | Template | Namespace | Seed | Building dimensions and floors | Court | Props | Expanded objects |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [compact](scenes/compact.json) | compact-courtyard@1 | accept-court | 19483 | 32 by 10 meters, 4 floors | 60 by 64 meters | 1 bench, 2 lamps, 1 tree | 23 |
| [linear](scenes/linear.json) | linear-courtyard@1 | accept-lane | 72691 | 44 by 8 meters, 3 floors | 76 by 68 meters | 2 benches, 1 lamp, 2 trees | 19 |

Both requests explicitly select `winter-dusk-v1`, namespaces, and seeds. Their full configurations are [compact request](requests/compact.json) and [linear request](requests/linear.json). Both assemblies and model validations exited zero. The independent arrangements use three inward-facing blocks and two facing blocks respectively.

## Acceptance trace

| Acceptance item | Observed execution | Result and evidence |
| --- | --- | --- |
| Catalog, versions, parameters, defaults, units, references, limits | Public catalog and exact-version describe commands | Passed; catalog plus `logs/describe-*.json` |
| Building and composition inspection | Building, network, path inspection | Passed; `logs/inspect-accept-court-*.json` |
| Explicit composition and environment | Two assembly requests above | Passed; requests and expanded scenes |
| Export, validate, browser load | Assemblies exported JSON; separate CLI validation; captures loaded explicit fresh-process exports | Passed; validation logs and browser manifests |
| Floors, entrances, anchors, route to path location | North building exposes floor-0 through floor-3, entrance-0 and entrance-2 approach/landing/door frames, window-room attachment; route from north entrance to central spine endpoint | Passed; inspect and `route-before` logs |
| Move, parameter edit, connection repair in one candidate | North position Z changed from -37 to -39, floors from 4 to 6; each north branch center moved Z by -1 and width increased by 2 | Passed; [batch](requests/repaired-move.json), [scene](scenes/repaired-move.json), `route-after` and `inspect-edited-north` logs |
| Unrelated identity and generated detail stability | Compared every unrelated authored record and complete ID sets; inspected east, west, bench-0, lamp-0, tree-0 in separate processes before and after edited export/reload | Passed; [authored comparisons](unrelated-authored-state.json), [local digests](unrelated-digests.json) |
| Saved and explicit cameras, fixed weather, renderer diagnostics | Saved overview/ground and explicit rear-side camera, weather time 17 seconds, 640 by 400 pixels | Passed; manifests and frames linked below |
| Different arrangement using shared families | Linear request above | Passed; model and render evidence |
| Fresh-process reconstruction | Empty edit batches exported both scenes; separate validate and capture processes loaded those files | Passed; `fresh-export-*`, `fresh-validate-*`, and capture logs |
| Invalid params, missing anchor, disconnected route, corrected retries | Detailed below | Passed for these exercised failures |
| Failed shader preparation and corrected retry | Existing Phase 1 regression evidence is linked below | Automation evidence only; this authoring actor performed ordinary successful shader preparation during capture |

The original north entrance approach was `[-9.366666666666667, 0.035, -30.4]`; after repair it was `[-9.366666666666667, 0.035, -32.4]`. The repaired route returned `connected` with distance `41.76666673333334` meters. The new floor-5 structural elevation is 17.25 meters. All values originate in the recorded inspection/route responses.

## Failures and corrections

- Floors set to zero returned exit 1 and `INVALID_PARAMS` with the exact minimum diagnostic.
- A connection node referencing `missing-anchor` returned exit 1 and `MISSING_ANCHOR`, identifying the affected path and anchor.
- Moving the north block without branch repair returned exit 1 and `CONNECTION_GAP`, reporting a 2 meter gap against tolerance 0.01.
- The corrected full parameter record, valid original anchor references, and both branch repairs were submitted together. This retry exited zero and the route remained connected.
- Removing the north approach link produced a valid disconnected scene. The route returned `unreachable` with empty nodes, links, and geometry. Restoring the link through an edit batch produced a connected retry.

[Failure preservation](failure-preservation.json) records identical original input SHA-256 values and absence of all rejected output files. The rejected commands preserved the valid authored source. The unchanged authored records and local digests also demonstrate stability through successful edit and fresh reconstruction.

The additional capture replacement check requested `accept-lane:missing-view` against the existing linear frame bundle with `--replace`. It returned `MISSING_REFERENCE` at `/view`. Every prior PNG and manifest SHA-256 remained equal. A corrected request then captured successfully to a fresh [retry bundle](frames-linear-retry/manifest.json). See [capture preservation](capture-preservation.json) and the exact failure/retry logs.

## Browser evidence and visual review

Both captures use fresh-process exported scenes and the real `capture` command with a 120000 millisecond request timeout. Measured complete command durations were 10939 milliseconds for the edited compact scene and 11435 milliseconds for the linear scene. Both exited zero with empty command diagnostics. Their manifests identify `browser-render`, actual scene IDs, committed revision 1, paused weather at time 17, requested/actual cameras, viewport, completed draws, render statistics, and empty world errors.

- Edited compact: [manifest](frames-repaired-move/manifest.json), [overview](frames-repaired-move/frame-0.png), [ground](frames-repaired-move/frame-1.png), [rear/side](frames-repaired-move/frame-2.png).
- Linear: [manifest](frames-linear/manifest.json), [overview](frames-linear/frame-0.png), [ground](frames-linear/frame-1.png), [rear/side](frames-linear/frame-2.png).

The agent opened and inspected all six PNGs. The compact overview shows three blocks and crossing paths; the ground frame shows the edited six-floor north facade and approach branches; the explicit view shows rear and side facades. The linear overview shows two facing blocks and its central path; its ground frame shows a three-floor facade, benches and lamp. Snow, lighting, and building geometry rendered in every frame. The viewer controls remain visible in captured frames as part of current presentation.

## Evidence boundary

Shader-failure preservation and successful retry have independent documented regression evidence in [Phase 1 independent recheck](../../phase-1/independent-recheck.md), section F2. That report identifies actual conditional canvas shader rejection, unchanged revision, resource cleanup, and successful-retry browser regressions. This acceptance actor used the documented authoring CLI and performed successful ordinary captures. The CLI authoring schema supplies scene data and has no documented shader-fault injection field. The shader-negative portion of acceptance item 11 therefore has automation provenance; this actor claims the authored-scene failures above and rendered frames directly.

This exercise establishes public-tool authoring usability for the recorded scenes and operations. It leaves overall Phase 2 closure, complete lifecycle adversarial coverage, and original-fixture regression assessment to the parent verification matrix.
