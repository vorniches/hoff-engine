# Story catalog: locations and props

Every location and prop kind that story mode can build, with what it is, how to drive it and whether it may be reused as it is. Read this before building anything visible: if the thing exists, use it (or rebuild it to the art direction and keep its name); if it does not, build it to [story-art-direction.md](story-art-direction.md) and add it here in the same change.

A story names a location with `location` (or several with `sets`, see [story mode](implementation-plans/story-mode.md)) and props with `props: {id: {kind, options}}`. Kinds are registered in `LOCATIONS` and `PROP_KINDS` in `src/story/build.js`.

## Status

| Status | Meaning |
|---|---|
| `accepted` | Reviewed by the owner and built to the art direction. Reuse as it is. |
| `draft` | Built to the art direction (reference photos, photo textures, few polygons), not yet reviewed by the owner. Reuse, and show it in the review. |
| `legacy` | Built before the art direction (flat or procedural colours, outlines). Rebuild to the art direction before using it in a new story. |
| `off-style` | Known not to follow the art direction (flat colours, painted canvas detail, invented shapes). Made for one story's stylized scene; rebuild before reuse anywhere else. |

## How the look of a device is built

Devices are a few boxes whose faces are cut from public-domain reference photos (`scripts/device-textures.py`: rectify the face, paint out brand marks, reduce to the engine's palette). Surfaces and furniture use CC0 photo textures (`scripts/photo-texture.py`, ambientCG). Window views come from CC0 panoramas (Poly Haven). All sources are listed in `src/story/textures/SOURCES.md`. Canvas drawing is only for words that exist in the world: screens, displays, printouts.

## Locations

| Name | File | Status | What it is | Anchors and layout |
|---|---|---|---|---|
| `us-street` | `locations/us-street.js` | legacy | Sun-bleached American residential street, row houses with stoops, late afternoon. Options `seed`, `parked` (`false` leaves out the legacy parked sedans). | Stoop anchors (`stoop.step2` seat, `stoop.front` spot); road along X. |
| `bungalow` | `locations/california.js` | draft | California suburban frontage with stucco house, garage, driveway, lawn and palms. | Entrance faces +Z, driveway along Z, curb at z = 9.16. |
| `boulevard` | `locations/california.js` | draft | Broad junction, commercial frontage, stop line and crosswalk. | Road along X, stop line at x = 6.2. |
| `kitchen` | `locations/california.js` | draft | Domestic kitchen with window, cabinets and table. | Anchor `kitchen.chair` faces +Z. Supports `kitchen.table` and `kitchen.seat`. |
| `service-counter` | `locations/california.js` | draft | Public service hall with glazed counter partitions and transaction openings. | Support `service.counter`. |
| `back-office` | `locations/california.js` | draft | Late-shift workstation bay with a textured desk and fabric privacy panels. | Support `processor.desk`. |
| `office` | `locations/office.js` | legacy (office floor), accepted (`back: 'core'` machine hall) | Open-plan office at night, two desks facing a glass wall. `back: 'servers'` puts a server room behind the glass, `'core'` the machine hall for the `core` prop. Option `hatches` (ceiling tile centres left open for `hatch` props). | `chair.hero`, `chair.colleague` (seats), `hatch1…n`; desk height `OFFICE.deskY`; `panels` = ceiling light materials. |
| `bedroom` | `locations/bedroom.js` | draft | Teenager's bedroom, mid-1980s, at night: wood floor, paneling and wallpaper, desk against the back wall, bed, nightstand, shelf with cassettes, Space Shuttle poster (NASA photo), window onto trees at night (Poly Haven), desk lamp. Light preset `room-night`. | `bedroom.chair` (seat, facing the desk); desk top support `bedroom.desk` at `BEDROOM.deskY`, z ≈ `BEDROOM.deskZ`. |
| `studio` | `locations/studio.js` | draft | Small mid-1980s software studio on a clear morning: carpet, paneling, ceiling tiles with light panels, venetian blinds that cut the sun into stripes, desks, side table for a printer, filing cabinet, cork board with paper notes, wall clock (dial from a CC0 photo), background terminal. Light preset `office-morning`. | `studio.chair` (seat), `studio.reader` (standing spot by the printer); supports `studio.desk`, `studio.side`. |
| `faculty-office` | `locations/faculty-office.js` | draft | University professor's office of the 1990s on a sunny afternoon: carpet, paneling, ceiling tiles with light panels, a window with venetian blinds (Poly Haven view), two bookcases of old books (CC0 book-spine photo), a big desk facing the room with a leather chair, a guest chair, a side table for a workstation with its chair, filing cabinet, plant, framed diploma. The left wall is free for a wall map. Light preset `late-afternoon`. | `faculty.chair` (seat behind the desk, facing +Z), `faculty.server` (seat at the side table, facing +X), `faculty.map` (spot in front of the left wall); supports `faculty.desk`, `faculty.side`; layout in `FACULTY` (`map` is where a wall map hangs). |
| `print-room` | `locations/print-room.js` | draft | Reprographics shop with a task-lit counter, day window, flat files and plan rolls. | Supports `counter`, `floor`. |
| `copier-interior` | `locations/copier-interior.js` | draft | Inside a copier at the scale of a small creature: graphite paper path between feed rollers (copier roller photo texture), gear train and cable looms on a riveted back wall, platen glass glowing overhead. Option `glass` (light through the platen). Light preset `room-night`. | Paper path along X, floor at 0, rollers at x = ±1.25; layout in `COPIER_INTERIOR`. |
| `bungalow`, `boulevard` | `locations/california-exterior.js` | draft | Los Angeles suburb built full (`boulevard` option `dusk`: just after sundown, box signs lit from inside, shop and upper windows lit, sodium street lamps on with coronas and pools as additive geometry (they hum, and every seventh one is dying and cycles, on a 24 s period through the location's `update(t)`), a darker damp road; light preset `california-dusk`): a street of stucco ranch houses on both sides with driveways, lawns, fan palms in rows, utility poles with wires, bins and parked cars, a second row of roofs and a mountain ridge on a backdrop ring (CC0 panorama strip); a commercial boulevard along X with strip malls and their signs, a gas station, a billboard, palms, street lights and a cross street, straight for 300 m to -X so the `california-sunset` sun sets at its far end. | Layout in `CALIFORNIA`; hero house at the origin, stop line at x = 6. |
| (palms) | `look/palms.js` | draft | `createFanPalm`: the Washingtonia street palm used by `bungalow` and `boulevard`. Photo-textured seven-sided trunk, an open cone for the skirt of dead fronds, the crown as alpha-tested fan-leaf cards on stalks (young ones up, old ones drooping), dead fronds hanging over the skirt; shadows follow the cut-outs. Textures from `scripts/palm-textures.py`. | Options `x`, `z`, `height` (to the crown), `seed`, `dry` (skirt length), `lean`. |
| `back-room` | `locations/back-room.js` | draft | Back room at night: concrete floor, brick back wall, green-and-white painted walls, steel door, high wired-glass window, crates, radiator, one enamel lamp low over a wooden table with four chairs. Light preset `room-night`. | Seats `back.north`, `back.south`, `back.west`, `back.east` facing the table; support `back.table` at `BACK_ROOM.tableY`. |
| `police-office` | `locations/police-office.js` | draft | Dutch detectives' office of the late 2000s: linoleum, white walls, ceiling tiles with light panels, vertical blinds onto an overcast street (Poly Haven), two grey steel desks pushed together, swivel chairs, filing cabinet, coat stand with a reflective police jacket, pinboard. Light preset `office-morning`. | Seat `police.chair` (faces -Z); supports `police.desk`, `police.desk2`. Exports `swivel()` (office chair). |
| `canal-office` | `locations/canal-office.js` | draft | Investigator's office in an Amsterdam canal house: floorboards, beams, two tall small-paned windows onto brick warehouses across the water (Poly Haven), oak desk, workbench with parts drawers and pegboard, cabinet, binders, a lamp over the bench. Light preset `office-morning`. | Seats `canal.chair` (desk, faces -Z), `canal.benchA`, `canal.benchB` (bench, face +X); supports `canal.desk`, `canal.bench`, `canal.cabinet`. |
| `german-flat` | `locations/german-flat.js` | draft | Rented flat in a German town in the evening: laminate, woodchip wallpaper, uPVC window with net curtains onto a lit street (Poly Haven), pine table under a pendant lamp, sofa, shelf, rug, radiator. Light preset `room-night`. | Seat `flat.chair` (faces -Z, the window); support `flat.table`. |
| `phone-shop` | `locations/phone-shop.js` | draft | Mobile phone shop of the early 2000s: tiled floor, white walls with a blue band, a wall of shelves stacked with phone boxes, glass-topped counter, shop window onto a sunny street. Light preset `midday`. | Spots `shop.seller`, `shop.customer`, `shop.queue1`, `shop.queue2`; support `shop.counter`. Exports `phoneBoxMaterials()`. |
| `phone-factory` | `locations/phone-factory.js` | draft | Phone assembly hall of the early 2000s: epoxy floor with walkway lines, sheet-panel walls, roof trusses, a line of benches with antistatic mats either side of a conveyor frame, parts bins on racks, stools, a roller-shutter opening onto an industrial yard (Poly Haven). Belt, light rows and anything that moves are props (`conveyor`, `lightRows`). Light preset `office-morning`. | Stools `factory.n0`…`n3` (face +Z), `factory.s0`…`s3` (face -Z); supports `factory.benchN`, `factory.benchS`, `factory.pack`; layout `FACTORY`. |
| `factory-front` | `locations/phone-factory.js` | draft | Front of the works: road, pavement, grass strip, an office block of horizontal silver cladding bands and ribbon windows, a glazed stair tower, lamp posts. The `roofSign` prop stands on its roof. | Facade along X at z = 0, 12 m high; layout `FACTORY_FRONT`. |
| `toy-town` | `locations/toy-town.js` | off-style | Town inside an early online world: pastel houses with tiled roofs on one street, canal and bridge, square with a fountain, lamps, trees, hills. Made for a game-screen look (orthographic side view, 16-colour palette post). | No anchors; positions in `TOWN` (`west`/`east` plazas for kiosks, `canal`, `square`, `street` half-width). |

The standalone Night Dispatch demo in `examples/dispatch/` is a draft walkable location at `/dispatch.html`. It uses the shared actor rig, keyboard, CRT, mug and printer builders. The pump assembly, moving platform train, automatic doors and two planar mirrors belong to this example. Surface and portrait textures come from the existing engine atlases.

## Props

### Document equipment

| Kind | File | Status | Reference and options | State | Sockets |
|---|---|---|---|---|---|
| `lightbox` | `document-props.js` | draft | Two registered sheets over an illuminated surface. Supply `drawPage(ctx, version, width, height)` for in-world artwork. | `registration` slides the copy over the original, `transmission` reveals the lower sheet, `page` selects copy artwork. A folding loupe samples that artwork at `lensU`, `lensV` when `loupe` is enabled. | `edge` follows the upper sheet. |
| `copier` | `document-props.js` | draft | Hinged document feeder, glass platen, output bay, drawers and control display. Silhouette reference in the [Xerox WorkCentre 7500 brochure](https://www.office.xerox.com/latest/W7BBR-01.PDF). Housing, cassette handles, roller throat and key panels use rectified copier photographs listed in the texture sources. Optional `drawPage` supplies the platen and output sheets. | `open` raises the feeder, `mode` sets the display text, `scan` (0..1) sweeps a lamp under the glass. `inputPage` and `outputPage` select the sheets. Animate `feed` from 0 to 1 to eject the output. | `start`, `glass` |
| `wallMap` | `document-props.js` | draft | Framed wall map (wood photo texture). The story draws the printed map and the hand drawing with `drawMap(ctx, ink, w, h)`. Options `width`, `height`, `pixels`, `marks` ({name: [u, v]}), `pins` ({name: {at, color}}), `threads` ({name: {from, to, color, lift}}), `ring` ({at, color}). | `ink` 0..1, `pin_<name>` 0..1, `thread_<name>` 0..1, `glow_<name>` 0..1, `ring` (radius as a fraction of the width), `ringGlow`. Light is additive geometry. | `center`, one socket per mark, and per pin `<pin>Pin` (pushed with the fingertips) and `<pin>Near` (where the hand lines up first) |
| `marker` | `document-props.js` | draft | Felt-tip marker (plastic photo texture). Option `color`, `forward` (tip along -Z, for writing on a wall). A hand holds it in a fist at `grip`, the tip showing. | – | `tip`, `grip` |
| `sheet` | `document-props.js` | draft | A loose sheet with thickness; artwork from `drawPage(ctx, page, width, height)`. Options `width`, `depth`, `pixels`. | `page` selects the artwork. | `center` |
| `stamp` | `document-props.js` | draft | Rubber stamp (wood and rubber photo textures) with face and index print from `drawFace(ctx, face, w, h)`; `handle: false` makes a bare type block gripped at its back. Option `size`. | `face` | `grip`, `face`, `top` |
| `typeCase` | `document-props.js` | draft | Wooden type case of `cols` × `rows` cells holding stamps with index prints from `drawIndex(ctx, cell, w, h)`; `empty` leaves cells free for a separate stamp prop. | – | `cell0`… |
| `scanBar` | `document-props.js` | draft | Scan lamp: housing, glowing strip and the band of light it casts `drop` metres below (additive), with a point light. Option `length`. Move it with track keys (`face: false`). | `on` | `strip` |
| `paperStack` | `document-props.js` | draft | Stack of printed sheets with darker bands (paper photo texture). Options `width`, `depth`, `height`. | `grow` 0..1 | `top` |
| `glyphRain` | `document-props.js` | draft | Falling code: columns of glowing digits streaming down through a volume, additive; driven by story time. Options `width`, `height`, `depth`, `columns`, `glyphs`, `color`, `seed`, `clear` (a lane kept free in front of the origin). | `on`, `speed` (keep it constant: the offset follows time × speed) | – |
| `glowCard` | `document-props.js` | draft | Upright self-lit card (screen or hologram) with artwork from `drawFace(ctx, face, w, h)`. Options `width`, `height`, `pixels`. | `face`, `on` | `center` |

### Era devices and desk objects (1980s)

| Kind | File | Status | Reference | Options | State | Sockets, ports |
|---|---|---|---|---|---|---|
| `homeComputer` | `retro-props.js` | draft | Commodore 64 (Evan-Amos, public domain) | – | – | `keysL`, `keysR` (typing), `base`, `top`; port `port` (back) |
| `keyboard` | `retro-props.js` | draft | IBM PC keyboard; `model: 'sparc'` the Sun keyboard of a SPARCstation 1 (public domain) | `model` | – | `keysL`, `keysR`, `base` |
| `crt` | `retro-props.js` | draft | Apple Monitor III; `housing: 'sparc'` the monitor of a Sun SPARCstation 1 (public domain) | `screens` (text screens, see the file), `style` `'home'`/`'green'`/`'amber'`/`'paper'` (black on white), `housing`, `size`, `feed` [w, h] pixels, `feedPalette`, `feedGain` | `screen` (name, `'feed'` live view, `'off'`), `typed`, `value`, `power`, `feedP`, `feedL`, `feedFov` or `feedOrtho`, `reveal` | `display` (centre of the glass), `top` |
| `modem` | `retro-props.js` | draft | Acoustic coupler with handset (public domain) | – | `online` | `top`; port `port` (phone line) |
| `diskDrive` | `retro-props.js` | draft | Commodore 1541 (Evan-Amos, public domain) | – | `busy` (red light) | `top`, `slot` |
| `printer` | `retro-props.js` | draft | Star LC-10 (public domain); paper ambientCG | `lines` (the printout, `'bold'`, `'bar:<f>'`), `length` | `printed` 0..1, `printing` | `paper`, `top` |
| `deskPhone` | `retro-props.js` | draft | Western Electric 2500 (public domain): one moulded body sloping up to the cradle, keypad photo in the slope, two cradle horns. Faces +Z (keypad towards the caller), so place it facing whoever dials. | `color` | `ring` 0..1 (the case rattles) | `cradle`, `keys`, `keysUp`, `top`; port `port` (left side) |
| `handset` | `retro-props.js` | draft | Same photo as `deskPhone`; rests in its `cradle`. Lifted by attaching it to `earR`/`earL` with `orient` and `travel` while a hand reaches `grip` (from `over`); rotation at the ear in the head frame: `[2.61, 0, -PI/2]` right, `[-.532, 0, PI/2]` left. Two cups under a handle with swollen ends; the cups rest on the body, the handle on the horns. A `cable` with `coil` between its `port` and the phone's is the cord. | `color` | – | `grip`, `over`, `ear`, `mouth`; port `port` |
| `spray` | `retro-props.js` | draft | A spit take: a fan of fine droplets and a few blobs drawn as short streaks along their velocity, slowed by air drag, in choking pulses, with a faint mist; drops that land on a support leave dark splats that stay. Attach to `mouth` with `orient`. Drop sizes are set for shot distance (a true 1 mm drop is under a pixel); use a light liquid colour against dark rooms. | `color`, `count`, `speed`, `life`, `pulses`, `stain` | `at` (story time of the burst) | `center` |
| `workstation` | `retro-props.js` | draft | Sun SPARCstation 1 "pizza box" (public domain) | – | – | `top`, `base`; port `port` |
| `wallJack` | `retro-props.js` | draft | – (plastic photo texture) | `color` | – | `center`; port `port` |
| `mug` | `retro-props.js` | draft | – (glazed plaster texture). Held at `handle`; to drink, attach `lip` to the actor's `mouth` with `orient` | `color` | – | `handle`, `center`, `rim`, `lip` |
| `laptop` | `props.js` | legacy | – | `screens` or `drawScreen(ctx, key, progress, width, height)` | `screen`, `typed`, `open` | `keysL`, `keysR`, `base`, `side`; port `port` |
| `phone` | `props.js` | legacy (plain), draft (`photoCase`) | – | `scale`, `photoCase`, `drawScreen(ctx, name, w, h)` | `screen`, `ringing` | `grip`, `screen`, `tap`, `edge`; port `port` |
| `cable` | `props.js` | legacy | – | `radius`, `color`, `pulse`, `sound` (`null` for silent), `coil: {radius, pitch}` (a coiled telephone cord, no plugs) | `from`, `to` (ports), `packet` 0..1 | – |

### Phones, desks and the works (2000s)

| Kind | File | Status | Reference and options | State | Sockets, ports |
|---|---|---|---|---|---|
| `candyPhone` | `mobile-props.js` | draft | Nokia 1100 (CC0 photo, maker's name painted out): chamfered body traced from the photo, front from the photo, a 96 × 65 LCD with hard pixels, battery bay with the type label ("Made in Germany"). Lies flat, screen up, top -Z. `color`, `code` (the bank code on the `code` screen), `clock` | `screen` (`idle`, `sms`, `code`, `flash`, `off`), `light` (backlight), `buzz` (vibration) | `grip` (palm under it), `keys` (palm on the keypad), `screen`, `ear` (for `earR` with `orient`), `cover`, `battery`, `label`, `top`; port `flash` (bottom edge) |
| `phoneCover`, `phoneBattery` | `mobile-props.js` | draft | Back cover and BL-5C-size battery of `candyPhone`; attach by `fit` to the phone's `cover` / `battery` socket | – | `fit`, `grip`, `center` |
| `lcdMonitor` | `era-props.js` | draft | 19-inch 4:3 flat panel (public-domain photo). `drawScreen(ctx, name, w, h)` | `screen` | `display`, `top` |
| `officeKeyboard` | `era-props.js` | draft | Black office keyboard (public-domain photo of a Dell L100, name painted out) | – | `keysL`, `keysR`, `base` |
| `cashPile`, `cashWad` | `era-props.js` | draft | €500 notes (64-pixel copy of a CC0 drawing): a pile counted out note by note, and a banded wad held in a hand | pile `count`; wad `left` (0..1) | pile `hand`, `top`; wad `grip`, `center` |
| `paddedEnvelope` | `era-props.js` | draft | Kraft bubble mailer lying flat, open end +Z, address label | `pull` 0..1 (moves `item` out of the mouth) | `grip` (sealed end), `pin` (near the mouth), `item`, `mouth` |
| `simCard`, `simReader` | `era-props.js` | draft | Mini SIM; a USB SIM reader with a slot and a light | reader `card`, `busy` | card `grip`; reader `slot`, port `usb` |
| `phoneBox` | `era-props.js` | draft | Retail phone box (cardboard, printed front), upright | – | `gripL`, `gripR`, `center` |
| `conveyor` | `factory-props.js` | draft | Belt of the assembly line (rubber texture, cleats), `length`, `width` | `run` (m/s) | `top` |
| `lightRows` | `factory-props.js` | draft | Rows of fluorescent tubes with one light per row | `row0`… (0..1) | – |
| `roofSign` | `factory-props.js` | draft | Lit sign box on legs with a name in blue letters (`text`) | `on` | `face` |
| `crate` | `factory-props.js` | draft | Shipping crate on a pallet with a stencilled destination (`label`) | – | `fork`, `top`, `center` |
| `palletJack` | `factory-props.js` | draft | Hand pallet truck, forks to -X | `tiller` (radians) | `forks`, `handle`, `handleL`, `handleR` |

### Cars of the early 2000s

| Kind | File | Status | Models and references | Options | State | Sockets |
|---|---|---|---|---|---|---|
| `car` | `vehicles.js` | draft | `camry` Toyota Camry 2002–04, `civic` Honda Civic 2001–03 sedan, `accord` Honda Accord 2003–04 sedan, `crownvic` Ford Crown Victoria 2003–07, `llv` USPS Grumman LLV mail truck (eagle, web address and fleet number painted out); public-domain photos by IFCAR (Wikimedia Commons). Built as described in [story-art-direction.md](story-art-direction.md), "Cars". The rear is a placeholder (paint and lamp blocks) until a public-domain rear photo is found. Front faces +X. | `model`, `color` (any: the photos carry a paint mask), `plate` (text of a California plate, `null` for an empty holder), `frontPlate` (`false` leaves a front holder for a removable plate), `lights` (headlamps, tail lamps and a beam on the road as additive geometry) | `distance` (turns the wheels) | `plateFront`, `plateRear`, `roof`, `hood`, `hoodL`, `hoodR`, `wiper` |
| `licensePlate` | `vehicles.js` | draft | Removable California plate facing +Z with a textured metal back. | `text` | `tilt`, `print` | `grip`, `center` |

### Residential and enforcement props

| Kind | File | Status | Options | State | Sockets |
|---|---|---|---|---|---|
| `hingedDoor` | `hand-props.js` | draft | `width`, `height`, wood photo texture | `open` | `knob` |
| `paperEnvelope` | `hand-props.js` | draft | `width`, `height`, `label`, `tint`, paper photo texture | `tear` separates the strip, `pull` moves the item socket | `left`, `right`, `grip`, `item` |
| `screwdriver` | `hand-props.js` | draft | Plastic and metal photo textures | `advance` along +Z from the screw, `turn` in radians | `grip` |
| `mailbox` | `hand-props.js` | draft | Textured curbside box with door facing +Z | `open`, `flag` | `latch`, `slot`, `flag` |
| `deliveryVan` | `hand-props.js` | draft | Unmarked step van textured with existing metal and vehicle glass photos, front facing +X | `distance` | none |
| `printingCalculator` | `hand-props.js` | draft | `drawTape(ctx, key, w, h)`, plastic photo texture | `feed`, `key` | `key0` through `key15` |
| `sprinkler` | `hand-props.js` | draft | Low sprinkler with animated jets | `on` | none |
| `enforcementCamera` | `street-props.js` | draft | `span`, `height`, `cameraAt`, `tilt`, `signals` | `light`, `flash` | `lens`, `sign`, `top` |
| `ticket` | `street-props.js` | draft | `drawPage`, optional `drawRecord`, `photo` window, `feed` resolution | `page`, `feedP`, `feedL`, `feedFov`, `color`, `flash`, `record` | `center`, `photo`, `gripL`, `gripR` |
| `envelopes` | `street-props.js` | draft | `max`, `radius`, `seed` | `count` | `top` |

### Sky

| Kind | File | Status | What it is |
|---|---|---|---|
| `sunDisc` | `street-props.js` | draft | The setting sun as additive light geometry (disc and halos, unaffected by fog); place it beyond a location's backdrop ring. Pairs with the light preset `california-sunset`. |

### Signs

| Kind | File | Status | Options | State | Sockets |
|---|---|---|---|---|---|
| `neonSign` | `neon-props.js` | draft | Bent glass tubes along strokes the story draws (`strokes: [{points, color, closed, blink, width}]`, metres in the sign's plane, facing +Z), as light geometry: a faceted core plus an additive sleeve, a colour wash on the painted steel `board` behind (`{width, height, color}`), glass standoffs. `post` (`{height, legs}`) stands it on a roof or pavement, `spin` turns the tubes (rad/s), `reflect` (`{drop, length, opacity}`) smears it on wet ground, `light` adds a point light for close shots. The shapes (words, objects) belong to the story. | `on` 0..1, `flicker` 0..1; strokes with `blink` follow story time | `center` |

### Street and delivery (Moxie)

| Kind | File | Status | Options | State | Sockets |
|---|---|---|---|---|---|
| `truck` | `props.js` | legacy | `body`, `cab`, `label` | `distance` (wheels) | `cargoDoor` |
| `suv`, `sedan` | `props.js` | legacy | `color` | `distance` | – |
| `package` | `props.js` | legacy | – | `open` | `gripL`, `gripR`, `inside`, `top`, `center`, `lidEdge` |
| `case` | `props.js` | legacy | – | `open`, `screen` | `handle`, `gripL`, `gripR`, `bay`, `top`, `center` |
| `megaphone` | `props.js` | legacy | – | – | `grip` |
| `table` | `props.js` | legacy | `width`, `depth`, `color` | – | `top` |

### Machines and creatures (Monkey patching)

| Kind | File | Status | Options | State | Sockets |
|---|---|---|---|---|---|
| `core` | `core.js` | accepted (the art direction's reference implementation) | `radius`, `height`, `depth`, `reach`, `window`, `rings`, `console`, `label`, `down`, `rate`, `tokensPerCent` | `power`, `alarm`, `flash`, `screen`, `since` | `display`, `top`; port `port` |
| `monkey` | `monkey.js` | accepted (follows `textures/reference-ape.png`); `shades` and `coat` are draft | `tint`, `skin`, `hands`, `scale`, `seed`, `shades` (dark glasses), `coat` (colour of a long coat) | `hang`, `type`, `reach`, `hold`, `toss`, `grin`, `look`, `cheer`, `peek`, `glow` | hands, `holdR` (in front of the right fist, for a held flat thing), `head` |
| `rack` | `office-props.js` | legacy | `width`, `height`, `depth`, `label`, `down`, `rate`, `tokensPerCent` | `screen`, `since` | `top`, `display`; port `port` |
| `hatch` | `office-props.js` | legacy | `size`, `color` | `open` | `out` |
| `packet` | `office-props.js` | legacy | `size` | `kind` `'real'`/`'fake'` | `center` |

### Online-world objects (Habitat game screens)

All `off-style`: flat colours and painted emblems, made for the stylized game view. Rebuild before reuse.

| Kind | Options | State | Sockets |
|---|---|---|---|
| `kiosk` | `style` `'vend'`/`'pawn'`, `color`, `trim` | `item` `'doll'`/`'ball'`, `price`, `roll`, `payAt`, `pile`, `flash` | `front`, `tray`, `display`, `hopper`, `case` |
| `doll` | `dress`, `hair`, `skin` | – | `center`, `grip` |
| `dolls` (an armful) | `count`, `seed` | – | `center`, `gripL`, `gripR` |
| `crystalBall` | `size` | – | `center`, `gripL`, `gripR` |
| `chest` | `color` | `open` | `center`, `lidEdge`, `gripL`, `gripR` |
| `balloon` (word balloon) | `width` | `text`, `show` | `tail` (attach with an offset above an actor) |

## Adding or changing an entry

1. Check this catalog first; extend an existing kind (options, state) rather than making a near copy.
2. New visible things follow the art direction: a reference first, faces and surfaces from photos, few polygons, one object checked in frame against its reference and `core.js` before building the rest.
3. Register the builder in `src/story/build.js`, list it here with status `draft`, and record texture sources in `src/story/textures/SOURCES.md`.
4. Change the status only on the owner's review: `draft` → `accepted`, or back to rebuilding.
