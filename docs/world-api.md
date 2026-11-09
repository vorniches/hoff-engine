# World API

Simulation uses the separate [SimulationRuntime and browser bridge](simulation.md). Attached scenarios pin this world's authored mutations inside its serialized publication path until unload; camera/weather presentation remains available.

Import `WorldRuntime` from `src/engine/runtime.js`. The default adapter is created lazily on the first load/edit preparation, so discovery allocates no render generation. It builds Three.js scene graphs without a renderer, suitable for Node tooling and tests. Browser startup supplies the viewer's WebGL renderer and camera. Both paths use the same validated model, commands, and generation pipeline.

The browser exposes `window.world`, a frozen delegation bridge to its current runtime:

```js
world.validateScene(document); // { valid, errors, document? }, synchronous
await world.loadScene(document); // JSON string or object; { revision }
world.getScene(); // detached normalized authored snapshot, or null before load
world.listObjects({ type: 'lighting.lamp' }); // optional type, parentId, tag
world.getObject('north-right'); // configuration, effectiveSeed, worldTransform, render
await world.applyChanges(commands); // ordered atomic batch; { revision }
world.exportScene(); // normalized JSON string
world.resolveOwner(location); // stable ID, or null for an obsolete generation
world.dispose(); // idempotent; detaches world and cancels mutations
```

`revision` starts at zero and increases on each successful load or edit. Queries return detached data. Missing objects return null. Object `render` contains generation-scoped part records and a local construction digest; after disposal it is null. Instance locations include generation ID, mesh ID, and instance index. Reusing an index in another generation leaves old locations unresolved.

Supported commands:

```js
await world.applyChanges([
  { op: 'create', object: newObjectRecord },
  { op: 'update', id: 'north-right', changes: {
    transform: { position: [31, 0, -28], rotation: [0, 0.12, 0], scale: 1 },
    params: { width: 62, depth: 12, floors: 8 }
  } },
  { op: 'remove', id: 'bench-001' }
]);
```

Update fields are `name`, `parentId`, `transform`, `params`, `seed`, and `tags`. Each supplied field replaces its previous value; omitted fields are preserved. Parameter defaults apply after replacement. Identity and definition fields stay fixed. Reparenting keeps the supplied or existing local transform.

`remove` accepts `cascade: true` to remove descendants. Without cascade, children cause an error listing their IDs. References from surviving weather objects and views require repairs in the same batch. Final-state validation supports removal followed by reference repair. Commands also include `{op:'replaceViews', views, initialViewId}` and `{op:'replaceEnvironment', environment}`.

Mutations copy requests immediately and serialize against the latest committed revision. A candidate is validated, normalized, fully generated, checked for linked canvas shader programs and offscreen shader variants, and published with its model at the viewer's animation-frame boundary. The canvas check compiles with the default framebuffer selected and checks actual WebGL program link status, preserving its tone-mapping and output-color-space configuration. The detached draw then checks its own offscreen variant and shadow passes. Failed validation or preparation preserves revision, visible world, camera, and weather state. Candidate and replaced resources are generation-local, deduplicated, and disposed. Cleanup failures are available through `sceneDiagnostics().world.errors`; failed preparation also reports cleanup diagnostics through its rejected error.

The shipped generators and shader checking are synchronous. The runtime additionally bounds asynchronous adapter preparation and frame-boundary waiting with `preparationTimeoutMs` (default 10000 milliseconds). This is a cancellation policy, rather than a latency target. Built-in coordinate sampling uses bounded integer iteration counts and validated resource bounds, so a dimension cannot create a non-progressing floating-coordinate loop. A late result is disposed, and publication checks reject expired or disposed operations. Synchronous JavaScript or WebGL driver calls finish before timers execute. Disposing cancels queued work and pending publication, while retaining detached authored inspection. `courtyard.restart(document)` attaches a fresh runtime to the existing viewer.

`loadScene` resets weather time and pause, and applies the new initial view. Editing preserves current observer and playback state. Presentation operations are available through `window.courtyard`:

```js
courtyard.applyView('window');
courtyard.setPaused(true);
courtyard.setWeatherTime(0); // deterministic presentation review
await courtyard.restart(exportedJSON);
courtyard.shutdown(); // releases runtime, renderer, controls, loop, and listeners
```

Load an exported file in a fresh browser session using the file picker from the console:

```js
const picker = document.createElement('input');
picker.type = 'file';
picker.accept = '.json,application/json';
picker.onchange = () => courtyard.loadFile(picker.files[0]);
picker.click();
```

Export from browser tooling with `copy(world.exportScene())`, or use `WorldRuntime.exportScene()` in Node and write the result to a file. `courtyard.loadFile(file)` reads a browser `File` and delegates to `world.loadScene`.

Failures reject with `WorldError`, carrying `.errors` entries containing `code`, `path`, `message`, and `objectId` where applicable. Validation returns these diagnostics without throwing. Codes include `INVALID_SCHEMA`, `UNSUPPORTED_VERSION`, `UNKNOWN_TYPE`, `DUPLICATE_ID`, `MISSING_REFERENCE`, `CYCLIC_HIERARCHY`, `INVALID_PARAMS`, `HAS_CHILDREN`, `BUILD_FAILED`, `CLEANUP_FAILED`, `MISSING_SCENE`, and `DISPOSED_RUNTIME`. The application error panel remains recoverable through a subsequent valid load.

`sceneDiagnostics()` retains render statistics and adds runtime revision, generation identity, cleanup diagnostics, and viewer lifecycle observations. The bridge owns no alternate authored scene.

## Construction and semantic operations

The same methods are exported on `WorldRuntime` and the browser `world` bridge:

```js
world.listDefinitions();
world.describeDefinition('residential.apartment-block', 1);
world.listTemplates();
world.describeTemplate('compact-courtyard', 1);
world.describeEnvironment();
world.inspectSemantics('compact:north');
world.resolveAnchor({objectId:'compact:north', anchorId:'entrance-0.approach'});
world.placeAtAnchor({sourceRevision:world.revision, anchor:{objectId:'compact:north',anchorId:'window-room'}, offset:{position:[0,0,0],rotation:[0,0,0],scale:1}, parentId:'compact:north'});
world.queryRoute({networkId:'compact:connections',from:'north.entrance-0',to:'east.entrance-2'});
const dryRun = world.expandTemplate({templateId:'compact-courtyard',templateVersion:1,namespace:'compact',seed:4721,config:{}});
await world.applyConstruction(dryRun);
```

`expandTemplate(request, repairs = [])` resolves and validates a detached candidate, applies optional ordered repairs, and reports affected object IDs plus saved-view changes. Its `changes` contains `created`, `changed`, `removed`, `referenceAffected`, `affected`, and `views` (with created/changed/removed saved IDs). Total affected IDs use `view:` prefixes for saved-view entries. Default assembly policy rejects existing roots. Explicit replacement includes manually added descendants and requires external references to remain valid. Execution consumes the resolved candidate and checks `sourceRevision` inside the serialized mutation path. `STALE_REVISION` requires inspection and a fresh expansion. Old Phase 1 operations retain their signatures.

Catalog and semantic results are detached JSON. Anchor frames and route results carry their committed revision. Placement is an explicit resolved transform; callers reapply it after a structural anchor change when desired. Graph query results are `connected` or `unreachable`; invalid IDs, incompatible anchors, unsupported surfaces and gaps have structured diagnostics. Construction errors additionally include `MISSING_ANCHOR`, `INVALID_ANCHOR_KIND`, `INVALID_CONNECTION`, `UNSUPPORTED_CONNECTION`, `CONNECTION_GAP`, `INVALID_LAYOUT`, `RESOURCE_LIMIT`, `ASSEMBLY_EXISTS`, and `STALE_REVISION`.

Tooling mode (`?tooling=1`) starts an idle viewer and waits for an explicit load. Ordinary startup retains the original courtyard. Owned session URLs supply a bounded preparation timeout matching the controller's request, while ordinary runtime defaults stay unchanged.

`await courtyard.reviewFrame({view, weatherTime})` validates the complete request before changing observation, applies a saved ID or explicit camera record transiently, pauses weather, holds the validated camera pose exactly through capture, completes a draw and returns actual diagnostics. Fixed review time is supported from zero through 86400 seconds, preserving finite shader arithmetic. Invalid camera/time requests preserve the observer state. Diagnostics include completed-draw count. The capture controller also checks browser console/runtime errors and publishes a complete artifact bundle after owned browser/server cleanup. [CLI details](scene-cli.md) distinguish model-only and actual browser evidence.

## Visual profiles and explicit migration

The runtime and browser bridge expose detached profile discovery and committed inspection:

```js
world.listVisualProfiles();
world.describeVisualProfile('winter-courtyard', 1);
const migrated = world.migrateScene(world.getScene());
await world.loadScene(migrated);
await world.applyChanges([{op:'replaceVisual', visual:{
  profileId:'winter-courtyard', profileVersion:1,
  overrides:{materials:{wall:{color:'#949995'}},
    lighting:{ambientIntensity:0.3}, weather:{opacity:0.6}}
}}]);
world.inspectVisual();
```

Inspection reports authored overrides, resolved effective groups and roles, exact profile identity, compatible definition versions, schema version and committed revision. It returns a detached snapshot. `replaceVisual` uses the same serialized validation, preparation, visible shader gate and frame-boundary publication as other commands. An invalid profile, unsupported resource request or failed shader preserves the committed scene, renderer and generation. Version 1 accepts `replaceEnvironment`; version 2 accepts `replaceVisual`.

Reset by replacing the complete authored record with `overrides:{}` or by omitting just the intended overridden field from that record. Export preserves partial authored overrides, and a fresh load resolves the same exact profile. The reference example is `scenes/winter-reference.scene.json`; compact and linear visual examples use the same profile.

`courtyard.reviewFrame` also accepts transient `diagnostics:{baseColor,weather,atmosphere}`. Defaults are `false,true,true`, respectively. `courtyard.restoreReviewSettings()` restores these defaults. Diagnostics change presentation uniforms and visibility while preserving authored state and revision. The capture controller restores diagnostic settings after success or failure. Frame diagnostics include every selected setting, effective profile state, exact object definition versions, actual display/shadow settings and weather strategy/hardware limits.
