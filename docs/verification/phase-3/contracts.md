# Phase 3 frozen interface contracts

Status: interface choices and candidate defaults are recorded in profile-contract.json. Numeric/resource support analysis is in numeric-resources.md. Executed evidence and remaining visual acceptance are tracked separately. Development captures retain their effective snapshots; the candidate contract is the review target.

## Persistence and commands

Profile IDs: `legacy-courtyard@1` and `winter-courtyard@1`. Version 1 scenes retain `environment` and their original path. Version 2 scenes require only `visual: {profileId, profileVersion, overrides}`. Both schemas reject unknown fields. Version 2 overrides remain authored partial JSON records. Recursive record merge preserves omitted defaults; arrays replace as complete arrays. Replacing the complete visual record with an omitted override field resets that field. `replaceVisual` replaces the whole authored record in ordinary atomic command batches; `replaceEnvironment` applies to version 1. Explicit `migrateScene`/CLI `migrate` creates a detached version 2 candidate selecting the legacy profile and copies normalized environment values into its matching group. Choosing the winter profile remains a separate authored operation.

## Profile resolution

Profile records describe materials, lighting, sky, atmosphere, weather and rendering. Palette keys become explicit semantic roles. A role has an exact supported family binding. Unknown roles/families/versions fail. Descriptions and inspections are detached JSON; discovery allocates no rendering resources. Inspection includes authored selection, effective resolved groups, compatible exact definitions, and committed revision. The runtime owns the only authored configuration; presentation settings are applied from its prepared generation.

## Coordinates and randomness

Legacy materials retain original world sampling. Winter construction materials use owner-oriented world-meter coordinates: remove owner translation and orientation while retaining world scale. The owner-relative origin follows parent motion. Ground uses the same surface metric frame. Both instances and standalone palette meshes use the same attributes/interface. Separate FNV owner/role/feature hashing supplies appearance variation and leaves the LCG construction stream untouched. Compile-time feature identities form shader cache keys; numeric/color controls use uniforms.

## Rendering and diagnostics

Winter colors are authored as sRGB hex strings, converted once into linear working colors. Standard/custom material outputs use the renderer's tone mapping and sRGB display chunks. Legacy custom shaders remain preserved. Supported display choices are ACES filmic tone mapping, sRGB output, PCF soft shadows and explicit exposure. Diagnostics support `baseColor`, `weather` and `atmosphere` controls; defaults are lit rendering with weather and atmosphere visible. These are transient presentation settings, appear in frame provenance, and restore through explicit review restoration. Capture bundles contain only actual successful canvas draws.

## Bounds and ownership

Limits are support contracts, not timing promises. Existing legacy arithmetic bounds and allocation rules remain unchanged. New limits must be derived and recorded with measured original/compact/linear workloads before their requirements are complete. Current authored inventories are measured as 186/25/26 objects, 15/2/3 lamps, 10/2/3 requested local lights and one 32000-particle snowfall owner each. Profile resources belong to their prepared generation. Rejecting a candidate restores renderer settings and releases its resources. Captures retain owned server/browser cleanup and atomic bundle promotion.

## Verification gate

The traceability matrix covers all planned requirements. A contract description supplies no completion evidence. Every row needs implementation plus executed normal, negative and boundary checks, with separate visual acceptance.
