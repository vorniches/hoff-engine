# Reference brief

Authority: the user-supplied primary screenshot in [reference-source.json](reference-source.json). The source digest and PNG dimensions were read directly from the original bytes. No additional reference image has been established as available. Dimensions and spatial choices in the reconstruction are inferred.

The reference combines a cold grey-blue sky, subdued facade color, clear balcony frames and recesses, sparse warm windows, sheltered foreground structures and railings, broad snow coverage, small local lamp pools, and snow at several apparent depths. The observation frame belongs to an indoor room overlooking a complete courtyard.

## Observation and review mapping

| Observation | Shared capability | Review views and comparison |
| --- | --- | --- |
| Dark, subdued facades retain readable window frames | Role palette, broad illumination, procedural glass | Window, close oblique facade, base-color/lit pair |
| Blue-grey balcony panels contrast gently with masonry | Cladding role, metric pattern and roughness | Window, near/far facade, side and rear |
| Recesses and black windows vary without bright repeated rectangles | Glass angular response and owner-stable feature variation | Window, oblique facade, camera movement |
| Ground is brighter than facades with soft local contact | Snow surface, light and shadows | Ground, entrance, lamp, overview |
| Distant trees and buildings blend with the sky | Shared fog and horizon | Window, outside opening, reverse |
| Snowflakes vary by distance while architecture remains readable | Profile-driven opacity, size, tint and fading | Fixed-time window; FOV/viewport changes and motion |
| Roofs, paths, shelters and railings have spatial depth | Full existing geometry and targeted versioned improvements | Ground, roof, bench, side and rear |
| Near window is physical foreground | Authored room and saved camera | Window, outside and reverse |

## Starting-state evidence

[Legacy capture](before-legacy/manifest.json), [compact](before-compact/manifest.json) and [linear](before-linear/manifest.json) use the unchanged authored inputs and renderer. The primary matched window capture uses the source image dimensions recorded in reference-source.json. Presentation times, cameras and actual graphics settings are retained in each manifest.

Direct visual inspection of the legacy window capture shows high contrast repetitive dark windows, brighter and more textured sky than the reference, straight repeated snow edges and very regular tiny flakes. These are observations, with causes still requiring controlled diagnostic captures. The profile work must isolate color, illumination and weather before assigning corrections. The existing arrangement already supplies complete buildings, the spatial window frame, paths, props, and local light geometry.

## Acceptance

Technical verification and visual quality remain separate. Developer inspection can identify corrections. User acceptance of explicitly presented scene/profile revisions and frames remains pending.
