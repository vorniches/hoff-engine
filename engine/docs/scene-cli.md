# Scene CLI

Simulation extends this same CLI with [scene/scenario execution and checkpoints](simulation.md). `catalog` also lists actors, activities and scenarios. `describe` accepts exactly one of the existing selectors or `--actor`, `--activity`, `--scenario`, always with `--version`.

| Simulation command | Flags |
| --- | --- |
| `validate-scenario` | `--input SCENE --scenario SCENARIO` |
| `simulate` | `--input SCENE --scenario SCENARIO --request RUN_REQUEST --output DIRECTORY`; optional `--snapshot CHECKPOINT`, `--replace` |
| `inspect-simulation` | `--input SCENE --scenario SCENARIO --snapshot CHECKPOINT` |
| `preview`, `capture` additions | Optional `--scenario SCENARIO`, `--snapshot CHECKPOINT`, `--run-id RUN_ID`; initial scenario loading requires a run ID, checkpoint loading retains its saved run ID |

Run requests are strict `{runId,ticks}` JSON. Headless bundles contain checkpoint, event tail, report and manifest with model-only evidence. Simulation captures restore paused and identify the actual committed/drawn tick in every frame and the complete simulation fingerprint/state digest in the manifest. Existing staging, explicit replacement and owned-session cleanup apply.

Entry: `npm run --silent scene -- <command>`. Direct `node scripts/scene.js <command>` is equivalent. The `--silent` npm option keeps npm's own banners out of machine stdout. The tool writes one JSON envelope `{operation, success, result, diagnostics}`. Diagnostics have code, path, message, and object context where applicable. Finite successes exit zero; failures exit nonzero. Unknown commands, flags, repeated flags, missing values, unknown IDs/versions, and invalid JSON produce failure envelopes.

## Commands

| Command | Flags |
| --- | --- |
| `catalog` | Optional `--output FILE`, `--overwrite` |
| `describe` | Exactly one of `--type TYPE`, `--template ID`, `--environment winter-dusk-v1`; required `--version INTEGER`; optional `--output FILE`, `--overwrite` |
| `validate` | `--input SCENE` |
| `inspect` | `--input SCENE --id OBJECT_ID` |
| `assemble` | `--request TEMPLATE_REQUEST --output SCENE`; optional `--input EXISTING_SCENE`, `--repairs COMMAND_ARRAY`, `--overwrite` |
| `edit` | `--input SCENE --request COMMAND_ARRAY --output SCENE`; optional `--overwrite` |
| `route` | `--input SCENE --request ROUTE_REQUEST` |
| `preview` | `--input SCENE`; optional `--port INTEGER`, `--timeout MILLISECONDS` |
| `capture` | `--input SCENE --request CAPTURE_REQUEST --output DIRECTORY`; optional `--replace` |

Requests and scenes are JSON data. Input files are regular files up to 8 MiB. Filesystem errors retain their error code in structured diagnostics. Input files remain preserved; writing the same path requires explicit `--overwrite`. Complete output content is prepared in a temporary sibling file. Fresh publication uses a no-clobber link; explicit overwrite uses rename. Validation and construction failures occur before output publication.

`assemble` uses `WorldRuntime.expandTemplate` and `applyConstruction`; it applies optional `--repairs` in the same resolved candidate and returns the dry-run affected IDs and exports the expanded authored scene. Request defaults, bounds, and examples come from `describe`. The CLI has no hidden construction model. `inspect` returns the normalized object and derived semantics. `route` expects `{networkId, from, to}` using network node IDs, and returns connected or unreachable status. `edit` takes the same ordered command array as the [world API](world-api.md). Repairs belong in the same command batch.

`validate`, `assemble`, `inspect`, `edit`, and `route` identify their evidence as `model-only`. They use schema/semantic validation and, where needed, CPU construction. Actual rendering evidence comes from `capture`.

## Preview lifecycle

`preview` validates the requested scene, starts an owned strict-port loopback HTTP session using Vite middleware, and prints readiness with `url` and `sessionId`. The page loads this session's explicit scene through the public runtime. A ready server is model-only evidence until the browser renders. The command remains active until SIGINT or SIGTERM, then closes its own server. Capture progress events use JSON on stderr, including owned session identity and browser readiness; machine stdout retains its result envelope. Port zero (default) asks the OS for a free port. An explicit occupied port fails. Default startup timeout is 15000 milliseconds; supported explicit timeouts are 100 through 120000 milliseconds. Interruption cancels the owned session and preserves unrelated servers.

Ordinary `npm run dev` still starts the original courtyard. `?tooling=1` instead waits for a controller. Tooling session URLs additionally specify a scene session ID.

## Capture requests and artifacts

```json
{
  "views": [
    "compact:overview",
    {"id":"side","position":[85,25,-45],"target":[0,10,-30],"fov":53}
  ],
  "weatherTime": 0,
  "viewport": {"width":640,"height":400},
  "timeoutMs": 30000,
  "port": 0
}
```

Each view is a saved ID or an explicit camera record using the scene camera contract. Supplied cameras change transient observation, leaving authored views unchanged. Weather is paused at the explicit time. Pixel ratio is fixed at one. Viewports support 64 through 2048 pixels per dimension, up to eight frames, and weather time from zero through 86400 seconds. These are capture resource bounds: a largest uncompressed frame uses approximately 16 MiB of RGBA storage; frame count bounds bundle work. Default bounded wait is 30000 milliseconds; requests accept 100 through 120000. The port contract matches preview. Time and viewport bounds are validated before launching a browser.

Capture owns a new local server and Chromium browser. macOS uses the tested ANGLE Metal backend; other platforms use Chromium's default backend. Install the browser with `npx playwright install chromium`. The runner waits for successful world publication, applies each requested viewpoint and time, completes a draw, and checks visible program validity and browser errors. Missing scenes/views, shader preparation errors, drawing errors, console errors, missing browser executables, port conflicts, timeout, and interruption produce failures with cleanup.

An owned staging directory receives numbered PNG frames and `manifest.json`. Only a completely successful bundle is published. Existing output requires `--replace`; a publication lock coordinates tool writers, regular-file/symlink targets are rejected, and replacement preserves a backup through the publication step so a failed promotion can restore prior artifacts. Failed rendering or writing preserves existing artifacts. Owned server/browser cleanup completes before publication. A cleanup failure of a publication lock or obsolete backup after a successful commit is surfaced as `CLEANUP_FAILED` in success diagnostics; the committed artifact remains complete. Output parent directories must exist. No command creates unrelated parent directories.

The manifest labels evidence `browser-render` and includes the session identity, scene ID, actual committed revision, requested and actual view state, viewport, weather time, completed-draw count, render statistics, and diagnostics. Review draws hold the validated camera pose exactly, including views below the interactive navigation height floor or with nearby targets. Pointer, wheel, movement input or applying a regular view returns the camera to interactive controls. Actual camera coordinates are recorded in diagnostics. Static routes describe authored connectivity; physical navigation belongs to a later phase.

## Versioned visual workflow

Additional supported flags and commands:

| Command | Flags |
| --- | --- |
| `describe` | `--visual-profile ID --version INTEGER`; optional `--output FILE`, `--overwrite` |
| `inspect` | `--input SCENE --visual` |
| `migrate` | `--input VERSION_1_SCENE --output VERSION_2_SCENE`; optional `--overwrite` |

`catalog` includes exact visual profile identities. `describe` chooses exactly one of type, template, environment or visual profile. `inspect` chooses `--id` or boolean `--visual`. Migration publishes an equivalent legacy-profile version 2 candidate through the existing safe file boundary. A separate `edit` applies a new profile.

```sh
node scripts/scene.js describe --visual-profile winter-courtyard --version 1
node scripts/scene.js migrate --input scenes/examples/compact.scene.json --output /tmp/my-visual.scene.json
node scripts/scene.js inspect --visual --input /tmp/my-visual.scene.json
```

A visual edit request is an ordinary command array:

```json
[{"op":"replaceVisual","visual":{"profileId":"winter-courtyard","profileVersion":1,"overrides":{"materials":{"wall":{"color":"#949995"}},"lighting":{"ambientIntensity":0.3},"weather":{"opacity":0.6}}}}]
```

Save it to a JSON request file and use `edit --input ... --request ... --output ...`. For reset, replace the complete visual record with the intended remaining overrides. `overrides:{}` restores all exact-profile defaults.

Capture requests optionally include `pixelRatio` between 1 and 2 and `diagnostics:{baseColor,weather,atmosphere}`. Existing request behavior and limits remain supported. Manifests include actual effective visual state, its SHA-256 digest, exact definitions, display/shadow settings, requested diagnostic modes and graphics capabilities. Diagnostics restore after review. Capture success continues to require an actual completed canvas draw and complete atomic artifact publication.
