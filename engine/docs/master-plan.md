# Project Master Plan

Status: Phase 1 closed and accepted on 2026-11-08. Phase 2 is implemented and verified. Phase 3 has a verified technical candidate awaiting explicit user visual acceptance. Phase 4 is implemented and verified within its scoped outdoor-delivery contract. Phase 5 has a detailed implementation plan; implementation remains planned. Evidence: [Phase 2 report](verification/phase-2/report.md), [Phase 3 report](verification/phase-3/report.md) and [Phase 4 report](verification/phase-4/report.md).

## Product vision

Build an agent-accessible engine for creating explorable environments and running autonomous activities inside them. These environments become small, self-running games or simulations that people can observe, film for YouTube, or show in live streams.

The core experience is:

1. A user describes a place, atmosphere, and activity to a coding agent.
2. The agent builds or modifies a scene using the engine's documented building blocks and interfaces.
3. The engine runs the world and its activities.
4. The user observes the world, explores camera angles, and records or broadcasts the result.
5. The scene and its behavior can be saved, adjusted, and reused.

The product is a specialized scene and simulation engine. Three.js currently provides the rendering foundation. The project's own responsibilities include world structure, construction tools, visual rules, simulation, observation, and agent access.

## Initial direction and long-term scope

The initial setting is Soviet residential architecture: apartment blocks, courtyards, service lanes, entrances, trees, benches, parked vehicles, and everyday activity. The winter courtyard experiment is the first visual and technical reference scene.

The primary visual reference for this experiment is the original snowy courtyard screenshot in the project root. Its defining qualities are cold dusk lighting, muted facades, blue-grey glazed balconies, a snow-covered courtyard, atmospheric depth, and dense snowfall viewed from an apartment window. Additional courtyard photographs inform spatial organization and architectural details.

The engine should support a broader range of places over time, including environments based on real locations on Earth. Geospatial data and street-level imagery are future inputs for constructing these environments.

Visual style will evolve through the engine's geometry, materials, lighting, weather, and rendering systems. Improvements should become reusable capabilities that benefit multiple scenes.

## Foundational principles

### Complete worlds with freely chosen viewpoints

A scene is a spatial environment that remains coherent as the camera moves. Buildings, routes, objects, and activities exist in world space. A reference composition is a camera position within that world.

Users and agents should be able to find and preserve useful angles. Window views, ground-level views, and overviews are different observations of the same environment.

### Persistent semantic objects

World objects have stable identities, types, transforms, configuration, and relationships. A building can expose entrances and floors; a door can belong to a room; a path can connect accessible locations.

Rendering optimizations must preserve the connection between a logical object and its rendered parts. Instancing and batching remain implementation tools behind an object-oriented world interface.

### Reusable construction capabilities

Building families, vegetation, street objects, surface treatments, and layout tools form an expanding construction library. Each capability exposes understandable parameters and produces objects with useful structure.

The initial apartment-building family should establish the pattern for adding other architectural and environmental families later.

### Scene data and execution

A saved scene describes the world, its configuration, and its activities. The runtime interprets that description and manages the resulting environment.

Construction code, authored scene data, live simulation state, and rendering state have distinct responsibilities and explicit connections.

### Agent access as a primary interface

A coding agent should be able to discover capabilities, construct a valid scene, inspect the result, and correct its work through documented interfaces. Machine-readable schemas and actionable feedback are part of the product.

Human-facing controls support observation and intervention alongside the agent workflow.

## Architecture

### World model

The world model owns object identity and relationships. It provides the semantic structure used by construction, simulation, inspection, and rendering.

Planned capabilities include:

- Creating, finding, updating, and removing objects by identity.
- Object transforms and parent-child relationships.
- Object types, parameters, and references to reusable definitions.
- Spatial relationships such as entrances, rooms, traversable areas, and connected routes.
- Associations between world objects and their rendered representations.

The exact internal entity or component architecture remains an implementation decision. Stable object semantics are the requirement.

### Scene description and persistence

A scene description records the objects, construction parameters, environmental settings, starting conditions, activities, and useful camera views needed to recreate an environment.

Scene descriptions need a documented schema and validation. Saved simulation state is a separate concern: it represents what has happened after the scene starts running.

Schema evolution should allow scenes to develop alongside the engine. The first implementation part will define the initial format and its compatibility policy.

### Construction library

Construction tools turn parameters and layout descriptions into world objects. Initial families include residential buildings, courtyards, paths, trees, lamps, benches, shelters, vehicles, and other relevant street objects.

A generator should expose both its visual result and the semantic structure needed for future activity. An apartment block, for example, should provide usable entrances rather than only a facade mesh.

Layout tools should support coherent placement and connectivity. Individual scene files remain responsible for the specific environment being authored.

### Visual system

The visual system owns material families, lighting, sky, atmosphere, weather, vegetation appearance, and image treatment.

The current direction is procedural visual development within the engine. The winter courtyard provides a reference for evaluating depth, proportions, light, surfaces, and snowfall together.

Style should be expressed through reusable profiles and shared capabilities. Scene-specific settings supply local variation while remaining connected to those shared rules.

### Simulation and activities

Simulation owns world time, evolving state, and object behavior. Rendering displays that state.

Planned activity capabilities include movement, schedules, interactions, and events. A scene can combine them into its own autonomous mini-game or simulation. Specific game rules and character behaviors will be selected in later implementation parts.

Simulation should support pausing, advancing time, and saving its state. Activity logic should operate through semantic world objects and traversable connections.

Reproducibility and event replay are valuable for filming. They require explicit treatment of time, randomness, external inputs, and saved state. Seeded scene generation alone establishes repeatable construction; replay will have its own implementation and verification scope.

### Observation and production

The observation layer provides free camera movement, saved viewpoints, and ways to follow objects or activities.

Over time, it should support choosing interesting events to show and preparing views for recorded video or live streams. Returning to an event and viewing it from another angle is a desired production workflow.

Phase 5 selects local offline video export through actual browser frames and a verified encoding pipeline. Run archives and checkpoint-based reconstruction support returning to recorded events with another camera. External tools such as OBS broadcast the engine's clean viewport. Audio and external production-service integration remain separate decisions.

### Agent interface

Agents need a clear entry point containing instructions, a capability catalog, data schemas, working examples, and documented ways to run and validate the project.

The interface should expose construction and inspection operations such as:

- Discover object families and accepted parameters.
- Create and modify scenes and identifiable world objects.
- Read object relationships, configuration, and runtime state.
- Start, pause, and inspect simulation activity.
- Set camera views and capture review frames.
- Receive validation errors and rendering or runtime diagnostics.

CLI commands and a programmatic interface are candidate access surfaces. The interface design should remain usable by coding agents such as Codex and Claude Code. Any additional protocol integration will be chosen separately.

### Distribution and onboarding

A user should be able to download the project or give an agent a project link and ask it to build a scene. The distribution should provide the engine, usable examples, documentation, and a clear local workflow.

The first release format, packaging, and any website or hosted service remain open decisions. The immediate foundation is the existing local browser project.

### Real-world environment inputs

Future import tools should translate geospatial information and street-level visual references into the same world objects, construction parameters, and visual systems used by authored scenes.

Geospatial information can inform layout, positions, footprints, and terrain. Imagery can inform architectural appearance and local details.

Source selection, access, usage rights, reconstruction fidelity, and the degree of automation remain open. This direction will be developed after the authored-world foundation is established.

## Current prototype

The repository currently contains a browser-based Three.js courtyard experiment with procedural architecture, materials, terrain, weather, lighting, courtyard objects, and camera controls.

Its source is divided into:

| Module | Current responsibility |
| --- | --- |
| `src/main.js`, `src/viewer.js` | Application, renderer, saved views, navigation, lifecycle, and diagnostics |
| `src/procedural.js` | Geometry batching and compatibility material exports |
| `src/engine/visual/` | Versioned profile contracts, resolution, metric materials, environment, and preserved legacy materials |
| `src/engine/` | Validated scene model, commands, rendering ownership, and atomic runtime |
| `src/definitions/`, `scenes/` | Registered generators, environment profile, and authored courtyard |
| `src/weather.js` | Animated GPU snowfall |
| `src/style.css` | Viewport layout and observation controls |

Phase 1 adds persistent per-object identity, validated scene documents, hierarchy, owned geometry batches, atomic full-world rebuilding, and the public world API. Its closure evidence is recorded in [the independent correction recheck](verification/phase-1/independent-recheck.md), with implementation details in [the implementation report](verification/phase-1/report.md).

The courtyard placements, environment configuration, construction seeds, and saved views are authored in `scenes/winter-courtyard.scene.json`. The scene remains an experimental starting point for visual development. Activity execution and the broader agent-facing product workflow follow the roadmap below.

## Implementation roadmap

The agreed implementation sequence groups the work into the phases below. Agent access develops with the foundation and becomes an end-to-end construction workflow in phase 2. Each phase requires enforced behavior and verification before closure.

### Phase 1: managed world and scene format

Status: closed and accepted. Detailed specification: [Phase 1](implementation-plans/phase-1.md). Closure evidence: [Independent correction recheck](verification/phase-1/independent-recheck.md).

The current courtyard loads from validated authored data. Objects have stable identities, parameters, hierarchy, rendering ownership, and public operations for inspection, editing, removal, export, and reload. Invalid candidates preserve the committed world.

The phase's deferred scope and measured synchronous preparation cost remain documented in its implementation and verification records.

### Phase 2: construction library and agent workflow

Status: implemented and verified. Detailed specification: [Phase 2](implementation-plans/phase-2.md). Evidence: [implementation report](verification/phase-2/report.md).

Organize reusable construction families, expose meaningful building and object structure, and provide a machine-readable catalog, composition tools, documented public operations, and local agent tooling.

Completion evidence:

- An agent discovers supported definitions, parameter schemas, semantics, and limits.
- Different courtyard arrangements reuse the same construction families.
- Entrances, attachment anchors, and static path connections can be inspected and queried.
- The documented workflow assembles, validates, renders, edits, and exports an authored scene.
- Fresh-context authoring produces inspectable scene files and actual review frames.

### Phase 3: visual system and reference scene

Status: technical candidate implemented and verified; explicit user visual acceptance pending. Detailed specification: [Phase 3](implementation-plans/phase-3.md). Evidence and current review frames: [Phase 3 report](verification/phase-3/report.md).

Organize shared material, lighting, weather, and style capabilities. Develop the winter courtyard toward an agreed visual result through the engine.

Completion evidence:

- Shared visual changes can be applied across compatible scenes.
- Material scale and appearance remain coherent across distances and viewpoints.
- Reference views and freely explored views are reviewed together.
- The agreed visual result is demonstrated in the running engine.

### Phase 4: simulation and an autonomous mini-game

Status: implemented and verified. Detailed specification: [Phase 4](implementation-plans/phase-4.md). Evidence: [Phase 4 report](verification/phase-4/report.md).

Introduce world time, evolving state, movement, interactions, and events. Select a concrete autonomous scenario and implement its observable behavior through semantic world objects.

The implemented first scenario is courtyard deliveries: procedural couriers carry parcels between exterior entrance stations through validated outdoor routes. Fixed simulation ticks, occupancy, interaction state, checkpoints, and agent controls form reusable engine capabilities. The frozen scenario contracts and verified limits are recorded in the Phase 4 evidence.

Completion evidence:

- Activity runs independently while the observer moves the camera.
- Simulation time can be paused and advanced independently of rendering.
- State can be inspected and saved according to the scoped persistence contract.
- The selected mini-game or simulation runs as a complete observable scenario.

### Phase 5: observation and video production

Status: planned. Detailed specification: [Phase 5](implementation-plans/phase-5.md).

Extend camera tools with saved viewpoints and activity following. Implement built-in video export and a clean viewport for external observation and capture tools. Scope state restoration and reproducible event replay explicitly.

The implementation plan selects local offline MP4 export as the initial production workflow. Covered run archives, verified checkpoint-based replay, event selection, and separate camera/shot documents support re-filming the same activity from another angle. Live broadcasting uses external tools such as OBS. Audio remains separately scoped.

Completion evidence:

- Useful viewpoints can be saved, restored, and used to follow activity.
- Built-in video export runs end to end, and the clean viewport is available to external capture tools.
- Returning to events and changing their viewpoint works within the implemented replay contract.
- Replay claims have direct state/event reproduction evidence.

### Story mode: directed shorts and inserts

Status: first pass implemented. Detailed specification: [Story mode](implementation-plans/story-mode.md).

Directed, script-driven animation for vertical shorts and long-form inserts: a 9:16 story player, shot timeline, schematic characters, props, and per-story locations. The engine exports the player as `hoff-engine/story`; stories live in the projects that use it.

### Phase 6: downloadable agent-ready product

Package the engine, examples, instructions, and diagnostics into the chosen delivery format.

Completion evidence:

- A fresh installation follows the documented setup and runs an example.
- A user can give an agent the project entry point and a scene request.
- The agent discovers capabilities, constructs a scene, runs the supported activity, and prepares observation or recording.
- Prerequisites, capabilities, and current limitations are included in the delivery.

### Phase 7: additional places and real-world inputs

Expand environment families and add geospatial and imagery-assisted construction through the existing world, visual, simulation, and agent interfaces.

Completion evidence:

- New settings reuse the same engine foundations.
- Imported information becomes editable world objects.
- Imported and authored elements coexist in a scene.
- Source provenance and reconstruction limitations are available for review.

## Implementation and review process

For each implementation part, define its concrete requirements, dependencies, interfaces, verification, and completion conditions. Keep the master plan as the shared project direction and put detailed implementation decisions in the relevant part's documentation.

Review visual work through rendered views and spatial exploration. Review object and runtime work through observable state and targeted operations, including invalid-input and failure cases relevant to the part.

Reports should distinguish completed behavior, partial work, and remaining work. Update this plan when an agreed decision changes the architecture or roadmap.

## Open decisions

- Project name and distribution format.
- Evolution of object semantics and scene compatibility beyond the closed phase 1 contracts.
- Evolution of the implemented simulation/scenario/checkpoint compatibility contracts and supported movement limits.
- Evolution of the implemented construction, connection, and CLI contracts.
- User acceptance of the Phase 3 visual candidate and future visual profile evolution.
- Final archive, camera, replay, production timing, encoder/color and resource contracts within the phase 5 specification.
- Future audio integration beyond the selected initial video-export workflow.
- Geospatial and imagery sources, access conditions, and reconstruction approach.

The next implementation work follows the [Phase 5 implementation plan](implementation-plans/phase-5.md): observation, verified event replay, and actual video export on the existing simulation foundation. The [Phase 4 report](verification/phase-4/report.md) records the supported navigation, persistence and runtime boundary. Phase 3 visual review retains its separate pending acceptance under the [Phase 3 implementation plan](implementation-plans/phase-3.md).
