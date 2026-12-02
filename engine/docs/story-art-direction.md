# Story art direction

Read this before building or changing anything visible in story mode: locations, props, characters, materials, light, animation or sound tied to the picture. Screenshots of existing scenes show where the look is now; this document says where it is going and what has been rejected.

## Status

This is the current direction, not a final style. It is meant to grow into the engine's own recognisable look, a blend of several influences. Until that happens, new work follows the rules below, and a deliberate change of direction is recorded here first.

## Direction: an early-2000s game look

The look should call to mind PC games around 2000, Deus Ex first of all: rough, low-poly, textured, a little dated. This fits a channel about modern engineering and AI, and it is meant to be the engine's signature.

- **An association, not a copy.** Nothing is lifted one to one from Deus Ex or any other game: no recognisable rooms, objects, characters or logos. A viewer should think "that feels like Deus Ex", never "that is Deus Ex".
- **Rough from the first version.** Build in the target style straight away. Smooth, clean, generic modern 3D ("AI slop") gets rejected and rebuilt, so it costs more than starting rough.
- **Devices, animals and people all follow it.** Not only the sets: every prop and character is built in the same convention.

## How the look is built

The reference implementation is the machine core, `src/story/core.js`, with `src/story/look/photo.js`.

- **Few polygons, flat shading.** Facets stay visible (`flatShading: true`). Octagons and boxes rather than smooth cylinders and spheres.
- **Small photo textures with hard texels.** Real photo textures (CC0, ambientCG) are downsampled to 128 px, given more contrast and reduced to a 32–48 colour palette without dithering. They are tiled at a fixed world scale through UVs (`tileUV`, `tileBoxUV`) and magnified with nearest-neighbour filtering, so the banding and texels of an 8-bit texture of the time show. Sources and processing: `src/story/textures/SOURCES.md`.
- **Take textures, do not paint them.** Characters and props use real textures or atlases sampled from a reference image, not hand-drawn canvas detail.
- **Devices from reference photos.** A device is a few boxes whose faces are cut from a public-domain photo of the real thing: the face is rectified, brand marks are painted out, the result is reduced like every photo texture (`scripts/device-textures.py`). Small parts get textures too; canvas is only for words that exist in the world (screens, displays, printouts).
- **Light as geometry.** Glows, beams, halos and coronas are additive meshes, not modern lighting tricks.

## The picture: light and post

The frame should read like a game of the time shown on a screen of the time, not like a clean modern render.

- **The analog signal is on by default.** The post chain softens the horizontal resolution and smears colour wider than brightness, offset to the right (`analog`, default 0.7 in `src/engine/visual/post.js`). It takes the perfect edge off the geometry. Do not switch it off for a whole story; worn tape (`vhs`: scan lines, noise bands, jitter) is an extra for shots that call for it.
- **No bloom.** Soft glow around everything bright is the mark of modern rendering; `bloomStrength` defaults to 0. Glows, lamps and neon are additive geometry and sprites.
- **Flat, even light.** A strong sky and ground fill with few gradations, the way vertex-lit levels looked, rather than soft realistic falloff. Night is readable: walls keep their photo textures in the fill, lamps and signs mark the places.
- **Thin haze.** Fog only far away; it must not wash the textures of near and middle buildings into flat colour.
- **Lit things stay textured.** Emissive signs and windows are bright but not blown out to white, so their texels show.
- **Matte ground.** Roads and floors have no specular sheen; pools of light are small textures in a few hard steps.

The street look of the first story (`look/materials.js`, procedural surfaces; plan in `implementation-plans/street-look.md`) came before this direction. New locations use the photo-texture approach.

## Cars

Cars are built like the devices, from photos of the real model (`src/story/vehicles.js`, textures by `scripts/vehicle-textures.py`). A new model is a data entry in both files, no new code.

- **Reference.** A public-domain three-quarter front photo of the model, light paint (white or silver), both wheels visible, nothing in front of the body. IFCAR's photos on Wikimedia Commons cover most American cars of the era.
- **Side.** The side is rectified square on with a homography fitted to the tops and bottoms of both tyres: the wheel base and the tyre diameter of the model are known, so the texture is in metres. The body's outline is traced on that rectified image, so geometry and texture agree.
- **Front.** The car's left half of the front is cut in two or three vertical strips (bilinear per strip, so no seams), straightened where the bumper bulges at the centre line (`level`), and mirrored. Brand marks are painted out.
- **Geometry.** Cut the wheel arches into the side profile. Join each fender to a curved bumper and carry the front or rear photograph continuously around its corners, so each lamp appears once. Narrow the cabin toward the roof. Use rectified glass and wheel photos and a clean patch of painted bodywork for the hood and roof.
- **Colour.** The side and front textures carry a paint mask in alpha: below the belt line every panel texel is paint, above it only the light pillars and roof. The story tints paint with any colour; lamps, glass, tyres and trim stay as photographed.
- **Plates.** The only drawn texture: words that exist in the world.

## Characters

- **Faceted bodies with a hard silhouette.** Trunks and limbs are cut from an angular section (flat chest and back, squared sides, cut corners) with hard edges between the faces; only the head is smooth-shaded, for the portrait. The trunk is a V: narrow waist, chest widening to square shoulders, a nearly level line from the shoulder corner to the neck, shallower front to back than wide. Rounded, smooth-shaded trunks and domed shoulders read as inflated balloons and were rejected.
- **Mitten hands.** People's hands are built the way 2000-era game characters' hands were: a palm, the four fingers as one plate that curls in two segments, and a separate thumb (`src/actors/model.js`). Separate thin fingers read as generic modern 3D and were rejected.
- **Typing is a visible motion.** Fingers snap down on key strikes, and the keystroke sounds sit on the same strike times (`typingStrikes` in `src/actors/poses.js`). Hands that stand still never make typing sounds.

## Animals: the chimp

The chimp prop (`src/story/monkey.js`) follows the reference image `src/story/textures/reference-ape.png`: a stocky, low-poly, toy-like game chimp.

- A few big, thick, faceted volumes: barrel chest, thick limbs, big box hands, long flat feet.
- Fur is one simple hand-painted brown texture. The face, ears, chest, palms and feet are separate flat pink-beige skin parts. The face is a large flat muzzle with simple painted features.
- The colour stays close to the reference: not too orange, not too dark brown.
- Rejected, do not repeat: spheres and sticks (cartoon), thin limbs, fine painted detail on the face, a photo face pasted onto the head.

## Related rules outside this document

- What already exists, how to drive it and whether it may be reused (status per location and prop): [story-catalog.md](story-catalog.md).

- Staging (show, don't label; one clause and one picture per beat, narration as one flowing story; a location per story): root `AGENTS.md`.
- How the picture is fitted to the voice (it stretches by 20 % at most, then freezes): root `AGENTS.md`, short beats.
- Recorded takes and voice effects: `shorts/PIPELINE.md`.
