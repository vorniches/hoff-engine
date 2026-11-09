# Construction library

The source of contracts is the exact-version definition registry assembled by `src/definitions/index.js` from family modules. Catalog output is generated at runtime by `listDefinitions`, `describeDefinition`, `listTemplates`, `describeTemplate`, and `describeEnvironment`; it contains no live materials or callable generators. A detached catalog snapshot is generated with `node scripts/scene.js catalog --output FILE`. Describe an exact entry to obtain its parameter schema, declared defaults, units, descriptions, limits, semantics, examples, and limitations.

Existing types keep version 1 and their Phase 1 geometry/parameters. New `assembly.group@1` supplies transform-only ownership; `network.connections@1` supplies static declared connectivity. Registry lookups resolve an exact pair and permit coexisting versions. Catalog description operations require explicit versions. A change to parameter meaning, defaults, or geometry structure requires a new definition version. Old scene fixtures retain their original semantics and rendering baseline.

## Coordinates, layout, and anchors

All frames use the [scene conventions](scene-format.md). Local X is width, local Z is depth; apartment entrances face positive Z. Spatial materials sample world coordinates. Floor elevations, window row heights, visible doors/steps, and reported entrance positions share `residential/layout.js`. Floors are named `floor-0` onward. Entrance IDs follow facade column roles (`entrance-0`, `entrance-2`, and so on). Anchors include `.approach`, `.landing`, and `.door`, plus the `window-room` attachment. An entrance approach is an exterior connection location; landing/door metadata describes generated geometry and future interaction locations.

`inspectSemantics` returns the owner ID, exact definition version, committed revision, structural layout, generated local envelope, and anchor snapshots. Each anchor has owner ID, stable anchor ID, kind, local frame, world frame, capabilities, and revision. `resolveAnchor({objectId,anchorId})` validates and resolves an individual reference. Hierarchical rotation and uniform scaling apply through ordinary matrix multiplication.

Path surfaces expose `start`, `end`, and `center` on their local X centerline at the road top, Y = 0.035. Benches expose descriptive seating locations on the wood seat plane. Lamps expose base and paired bulb frames and their generated pool/glow envelope. Shelters expose their generated envelope and an approach. Rooms expose attachment and observation frames and the same local exclusion shape used by weather. Remaining props expose local origin and a generated envelope. Tree bounds conservatively cover all supported fixed-depth branching; weather's envelope describes initial buffers while animation follows the observer. Effect volumes are labeled separately where appropriate.

```js
const placement = runtime.placeAtAnchor({
  sourceRevision: runtime.revision,
  anchor: {objectId:'compact:north', anchorId:'window-room'},
  offset: {position:[0,0,0], rotation:[0,0,0], scale:1},
  parentId: 'compact:north'
});
```

The returned ordinary transform is resolved against that snapshot. Store it in a create/update command. Parent movement then propagates normally. Changing a source anchor's structural parameters leaves this stored local placement in place; explicitly run placement again to follow the changed anchor. This is resolved placement; persistent live binding is deferred.

## Compositions and replacement

`compact-courtyard@1` creates three inward-facing apartment blocks with crossing pedestrian axes. `linear-courtyard@1` creates two facing blocks with a central axis. Both reuse the same family definitions. Configuration schemas declare dimensions, floor count, clearance, path width, and counts of benches, lamps, and trees.

Court dimensions must be at least `buildingWidth + 3.6 + 2 * clearance`. This envelope-derived margin covers side/rear geometry and projecting entrance roofs. Template validation also checks supported prop placement combinations: a bounded deterministic grid searches for clear ground footprints, full prop envelopes stay inside the court with the declared margin, and an exhausted search returns `INVALID_LAYOUT`. Enlarging the court or reducing props repairs that error. Tree canopies and lamp illumination may extend over paths; ground footprints avoid them. Path snow edges overlap intentionally at connected junctions, and terrain underlies authored objects. General arbitrary-scene collision resolution is deferred.

An explicit namespace is the assembly root ID. Child IDs use stable roles: building direction, entrance-role branch, named spine endpoints, and prop index. Seeds derive from the request's explicit seed and each stable child ID, and are stored explicitly in expanded objects. The expanded scene is the persistence source of truth.

```js
const dryRun = runtime.expandTemplate({
  templateId:'compact-courtyard', templateVersion:1,
  namespace:'compact', seed:4721, config:{}
});
await runtime.applyConstruction(dryRun);
```

Expansion validates a detached candidate and returns created, changed, removed, reference-affected, and total affected object IDs. Execution consumes that exact candidate, validates it again, and checks `sourceRevision` inside the serialized queue. A stale request returns `STALE_REVISION`; inspect and expand again. No second template expansion occurs during execution.

Default policy rejects an existing root. Explicit `policy:'replace'` replaces its entire descendant set, including manual children and manual member edits. Retained roles reuse IDs; outside objects remain authored as before. Namespace-prefixed generated views are replaced. External views and networks survive and must remain valid. To repair external references in the same resolved dry run, supply an ordered repair command array as the second argument to `expandTemplate`. Repairs are included before validation, diffing, and execution. Automatic merging of manual edits is deferred.

## Static connection networks

Parameters contain `tolerance`, unique `nodes`, and unique `links`. Nodes are `{id, anchor:{objectId,anchorId}}`. Supported kinds are path endpoints/centers and entrance approaches. Surface links name `surfaceId`; both endpoints and the straight segment must lie in that path's local rectangle and top plane within the declared tolerance. Convex rectangles make endpoint inclusion sufficient for each straight segment. Junction links join compatible path locations within tolerance. Approach links join an entrance approach and coincident path endpoint. They declare static connectivity and make no door-passage or walkability claim.

Referenced paths must be horizontal and upward-facing; yaw and inherited uniform scale are supported. Other visible orientations remain usable as objects and receive `UNSUPPORTED_CONNECTION` when the graph references them. Tolerance is a positive world-meter setting up to 0.1, used for junction coincidence and supporting-surface boundary/coplanarity checks; generated compositions use 0.01. Floating orientation comparisons use a computational epsilon. Each graph permits up to 512 nodes and 1024 links. Template expansion permits up to 128 objects and uses a bounded placement grid. These allocation and traversal budgets cover the supported composition dimensions and retain room for authored additions.

`queryRoute({networkId,from,to})` uses network node IDs. It returns a connected node/anchor sequence, actual world-space polyline, declared links and finite distance, or `status:'unreachable'` for disconnected components. Unknown endpoints are errors. Edits revalidate the candidate graph; removing an entrance anchor or moving a referenced location can require a same-batch repair. Failed candidates preserve committed graph/semantics and presentation.

## Extending a family

Add or extend a family module with an exact-version schema, defaults, owned generator, pure layout and authoring examples. Register it through the family assembly in `definitions/index.js`. Geometry and semantics consume the same layout for shared structure. Add schema/example consistency tests, geometry-to-semantic assertions, transform tests, invalid/budget cases, and rendering evidence. The runtime consumes registered definitions and requires no family-specific changes.

Weather observation is converted from the viewer world frame to the weather owner local frame before particle wrapping. An assembly edit rebuilds that inverse along with its generated resources. Saved views require finite weather-local GPU coordinates. Lamp effect descriptors distinguish their local center from the point light's world-space range.

## Visual role consumption and new snow definitions

Palette keys are semantic roles resolved by the selected visual profile at generation preparation. Profile inspection exposes their exact family bindings, authored overrides and effective values. Legacy rendering retains the original world-space palette. The winter profile uses owner-oriented world-meter material frames for instances and standalone palette geometry. Uniform-only appearance changes share shader programs; compile-time family and coordinate features have distinct cache identities. Construction random draws remain independent of appearance hashing.

`surface.path@2` keeps the original rectangular top plane and static connection anchors while replacing straight rectangular snow edges with continuous rounded shoulders. Its envelope includes the buried base. `terrain.snow-bank@2` uses an owned fixed-topology organic surface bounded by the authored radii. Original version 1 definitions remain available with their original geometry and semantics. The new reference scene selects these versions explicitly. Compact and linear visual examples reuse their original geometry versions and transfer appearance through the same profile.

Lamp source geometry and optional point lights retain their construction placement. The winter profile controls local illumination color, intensity and world-space range. Glow sprites and bounded surface pools provide a declared approximation alongside optional real point lights. Pools retain their authored local geometry and do not promise dynamic occlusion. Aggregate light and resource requests are validated against the supported profile budget; requested settings and actual shadow coverage appear in capture diagnostics.

`prop.bench@2` and `structure.shelter@2` place snow caps directly on their actual seat/back and roof support planes. Their original anchors remain unchanged. The reference scene selects these versions explicitly; legacy versions preserve their original geometry.
