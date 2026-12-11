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

## Physical definitions

Each registered location supplies its geometry as the solid world, including the built-in walls, fixtures and furniture. Named supports are listed with the locations below. The moving leaf and portal of a door share its rendered transform. A container supplies its interior bounds, opening direction and moving closure where fitted.

Item grips are expressed in local coordinates. The two pad positions and the direction of approach determine the target palm orientation and the finger closure on the character rig. Surface grips use the actual geometry of the sized model.

| Kinds | Physical roles | Hand contact |
|---|---|---|
| `cartonPallet`, `cellTable`, `chalkboard`, `conveyor`, `crate`, `roofSign`, `table`, `typeCase`, `wallMap` | fixed, support | Stationary, mounted or self-propelled. |
| `banknote`, `blanket`, `paperStack` | carryable, support | Opposed pads at the base and head grips. |
| `cashPile`, `cashWad`, `chipKeychain`, `cpuChip`, `doll`, `dolls`, `envelopes`, `handset`, `keyboard`, `keyring`, `licensePlate`, `marker`, `megaphone`, `mouse`, `officeKeyboard`, `packet`, `phoneBattery`, `phoneCover`, `piggyBank`, `plywood`, `screwdriver`, `sheet`, `simCard`, `sleepingBag`, `stamp`, `tapeCartridge`, `ticket`, `toyCowboy`, `toyDino`, `toyHat` | carryable | Opposed thumb and finger pads at the base and head grips. |
| `crt`, `deskPhone`, `fileServer`, `homeComputer`, `kiosk`, `lcdMonitor`, `modem`, `printer`, `rack`, `router`, `towerPC`, `wideMonitor`, `workstation` | fixed, support, light | Stationary, mounted or self-propelled. |
| `glyphRain`, `monkey`, `spray` | barrier | Stationary, mounted or self-propelled. |
| `copier`, `core`, `deskLamp`, `enforcementCamera`, `glowCard`, `lightRows`, `lightbox`, `neonSign`, `pulseLight`, `scanBar`, `sunDisc` | fixed, light | Stationary, mounted or self-propelled. |
| `car`, `deliveryVan`, `palletJack`, `sedan`, `suv`, `truck` | barrier, support | Stationary, mounted or self-propelled. |
| `case`, `chest`, `mug`, `package`, `phoneBox`, `pizzaBox`, `shippingBox`, `wasteBin` | carryable, container, support | Opposed thumb and finger pads at the base and head grips. |
| `cameraFlash`, `candyPhone`, `crystalBall`, `laptop`, `mediaPlayer`, `octane`, `phone`, `powerStrip`, `printingCalculator` | carryable, light | Opposed thumb and finger pads at the base and head grips. |
| `xbox360` | carryable, light, support | Opposed pads on the two ends (`gripL`, `gripR`). |
| `gamepad`, `towel` | carryable | Opposed pads on the two handles or the two folded edges. |
| `cable` | barrier, light | Stationary, mounted or self-propelled. |
| `hatch`, `hingedDoor`, `rollerDoor` | fixed, door, barrier | Stationary, mounted or self-propelled. |
| `diskDrive`, `mailbox`, `simReader`, `tapeDrive` | fixed, container | Stationary, mounted or self-propelled. |
| `paddedEnvelope`, `paperEnvelope` | carryable, container | Opposed thumb and finger pads at the base and head grips. |
| `balloon`, `snowfall`, `sprinkler`, `wallJack` | fixed | Stationary, mounted or self-propelled. |
| `roadSign` | fixed | Stationary, mounted or self-propelled. |
| `dust`, `phoneMast`, `stars` | fixed, light | Stationary, mounted or self-propelled. |
| `smartphone` | carryable, light | Opposed pads on the long sides (`grip`); a fingertip on the glass (`tap`, `tapUp`). |
| `streetDirectory`, `roadMap` | carryable | Opposed pads on an edge. |
| `waterBottle` | carryable | A hand round the middle (`grip`). |

## Locations

The engine's construction library (`npm run --silent scene -- catalog`: residential.apartment-block, terrain.snow, terrain.snow-bank, vegetation.winter-tree, lighting.lamp, weather.snowfall, vehicle.sedan, prop.bench, prop.parking-hoop, structure.shelter, playground.swing-sandbox, prop.drying-rack, surface.path, interior.window-room) comes first: compose a place from it through `engine-scene` before building anything by hand, and add what is missing to that library.


| Name | File | Status | What it is | Anchors and layout |
|---|---|---|---|---|
| `us-street` | `locations/us-street.js` | legacy | Sun-bleached American residential street, row houses with stoops, late afternoon. Options `seed`, `parked` (`false` leaves out the legacy parked sedans). | Stoop anchors (`stoop.step2` seat, `stoop.front` spot); road along X. |
| `bungalow` | `locations/california.js` | draft | California suburban frontage with stucco house, garage, driveway, lawn and palms. Options `palms` (`false`: round street trees for a street outside the south-west) and `range` (`false`: a tree line instead of the mountains). | Entrance faces +Z, driveway along Z, curb at z = 9.16. |
| `interstate` | `locations/interstate.js` | draft | An elevated urban interstate of St. Louis in summer: a concrete deck on piers over a city of brick blocks, Jersey barriers, no shoulder, median light poles, two sign gantries, a grade up to 12 m, a scaled-down skyline and the Gateway Arch. Option `lot` (with `seed`): an empty shopping-centre car park instead of the deck. Light preset `interstate-summer`. | Deck along X, east-bound lanes at z = 2.6 and 6.3, west-bound at -2.6 and -6.3, barrier at z = ±8.55, ground at y = -9; `INTERSTATE` and `deckY(x)` are exported. |
| `boulevard` | `locations/california.js` | draft | Broad junction, commercial frontage, stop line and crosswalk. | Road along X, stop line at x = 6.2. |
| `kitchen` | `locations/california.js` | draft | Domestic kitchen with window, cabinets and table. Options `view` (the photo behind the window, `view-day` by default; `view-street-night` after dark), `ceiling` (a plaster ceiling with a dome light and wall cabinets either side of the window), `lamp` (the dome light on: a glow and a warm point light over the table). | Anchor `kitchen.chair` faces +Z. Supports `kitchen.table`, `kitchen.seat` and `kitchen.counter`. Two kitchens in one story: give the second set `prefix: 'party.'` so its anchors become `party.kitchen.chair`. |
| `service-counter` | `locations/california.js` | draft | Public service hall with glazed counter partitions and transaction openings. | Support `service.counter`. |
| `back-office` | `locations/california.js` | draft | Late-shift workstation bay with a textured desk and fabric privacy panels. | Support `processor.desk`. |
| `office` | `locations/office.js` | legacy (office floor), accepted (`back: 'core'` machine hall) | Open-plan office at night, two desks facing a glass wall. `back: 'servers'` puts a server room behind the glass, `'core'` the machine hall for the `core` prop. Option `hatches` (ceiling tile centres left open for `hatch` props). | `chair.hero`, `chair.colleague` (seats), `hatch1…n`; desk height `OFFICE.deskY`; `panels` = ceiling light materials. |
| `bedroom` | `locations/bedroom.js` | draft | Teenager's bedroom, mid-1980s, at night: wood floor, paneling and wallpaper, desk against the back wall, bed, nightstand, shelf with cassettes, Space Shuttle poster (NASA photo), window onto trees at night (Poly Haven), desk lamp. Light preset `room-night`. | `bedroom.chair` (seat, facing the desk); desk top support `bedroom.desk` at `BEDROOM.deskY`, z ≈ `BEDROOM.deskZ`. |
| `studio` | `locations/studio.js` | draft | Small mid-1980s software studio on a clear morning: carpet, paneling, ceiling tiles with light panels, venetian blinds that cut the sun into stripes, desks, side table for a printer, filing cabinet, cork board with paper notes, wall clock (dial from a CC0 photo), background terminal. Light preset `office-morning`. | `studio.chair` (seat), `studio.reader` (standing spot by the printer); supports `studio.desk`, `studio.side`. |
| `faculty-office` | `locations/faculty-office.js` | draft | University professor's office of the 1990s on a sunny afternoon: carpet, paneling, ceiling tiles with light panels, a window with venetian blinds (Poly Haven view), two bookcases of old books (CC0 book-spine photo), a big desk facing the room with a leather chair, a guest chair, a side table for a workstation with its chair, filing cabinet, plant, framed diploma. The left wall is free for a wall map. Light preset `late-afternoon`. | `faculty.chair` (seat behind the desk, facing +Z), `faculty.server` (seat at the side table, facing +X), `faculty.map` (spot in front of the left wall); supports `faculty.desk`, `faculty.side`; layout in `FACULTY` (`map` is where a wall map hangs). |
| `print-room` | `locations/print-room.js` | draft | Reprographics shop with a task-lit counter, day window, flat files and plan rolls. | Supports `counter`, `floor`. |
| `copier-interior` | `locations/copier-interior.js` | draft | Inside a copier at the scale of a small creature: graphite paper path between feed rollers (copier roller photo texture), gear train and cable looms on a riveted back wall, platen glass glowing overhead. Option `glass` (light through the platen). Light preset `room-night`. | Paper path along X, floor at 0, rollers at x = ±1.25; layout in `COPIER_INTERIOR`. |
| `bungalow`, `boulevard` | `locations/california-exterior.js` | draft | Los Angeles suburb built full (`boulevard` option `dusk`: just after sundown, box signs lit from inside, shop and upper windows lit, sodium street lamps on with coronas and pools as additive geometry (they hum, and every seventh one is dying and cycles, on a 24 s period through the location's `update(t)`), a darker damp road; light preset `california-dusk`): a street of stucco ranch houses on both sides with driveways, lawns, fan palms in rows, utility poles with wires, bins and parked cars, a second row of roofs and a mountain ridge on a backdrop ring (CC0 panorama strip); a commercial boulevard along X with strip malls and their signs, a gas station, a billboard, palms, street lights and a cross street, straight for 300 m to -X so the `california-sunset` sun sets at its far end. Option `range` on both (false: no mountain ring, a flat horizon with a band of big trees, for a flat coast such as north Florida). | Layout in `CALIFORNIA`; hero house at the origin, stop line at x = 6. |
| (palms) | `look/palms.js` | draft | `createFanPalm`: the Washingtonia street palm used by `bungalow` and `boulevard`. Photo-textured seven-sided trunk, an open cone for the skirt of dead fronds, the crown as alpha-tested fan-leaf cards on stalks (young ones up, old ones drooping), dead fronds hanging over the skirt; shadows follow the cut-outs. Textures from `scripts/palm-textures.py`. | Options `x`, `z`, `height` (to the crown), `seed`, `dry` (skirt length), `lean`. |
| `back-room` | `locations/back-room.js` | draft | Back room at night: concrete floor, brick back wall, green-and-white painted walls, steel door, high wired-glass window, crates, radiator, one enamel lamp low over a wooden table with four chairs. Light preset `room-night`. | Seats `back.north`, `back.south`, `back.west`, `back.east` facing the table; support `back.table` at `BACK_ROOM.tableY`. |
| `police-office` | `locations/police-office.js` | draft | Dutch detectives' office of the late 2000s: linoleum, white walls, ceiling tiles with light panels, vertical blinds onto an overcast street (Poly Haven), two grey steel desks pushed together, swivel chairs, filing cabinet, coat stand with a reflective police jacket, pinboard. Light preset `office-morning`. Option `view` (the window photo, default `view-overcast`; `view-office-park` for a sunny car park). | Seat `police.chair` (faces -Z); supports `police.desk`, `police.desk2`. Exports `swivel()` (office chair). |
| `canal-office` | `locations/canal-office.js` | draft | Investigator's office in an Amsterdam canal house: floorboards, beams, two tall small-paned windows onto brick warehouses across the water (Poly Haven), oak desk, workbench with parts drawers and pegboard, cabinet, binders, a lamp over the bench. Light preset `office-morning`. | Seats `canal.chair` (desk, faces -Z), `canal.benchA`, `canal.benchB` (bench, face +X); supports `canal.desk`, `canal.bench`, `canal.cabinet`. |
| `german-flat` | `locations/german-flat.js` | draft | Rented flat in a German town in the evening: laminate, woodchip wallpaper, uPVC window with net curtains onto a lit street (Poly Haven), pine table under a pendant lamp, sofa, shelf, rug, radiator. Light preset `room-night`. | Seat `flat.chair` (faces -Z, the window); support `flat.table`. |
| `home-office` | `locations/home-rooms.js` | draft | Home office of the 2020s in a city flat at night: grey painted walls, wood floor, a long black desk against the back wall (monitor, keyboard, lamp and the tower are props), office chair, bookcase, a rug, a window with venetian blinds onto a street at night (Poly Haven). Light preset `room-night` with a cool window fill, a warm spill from the hall and a bounce under the desk. Layout reference: a CC0 photo of a 2020 home office (Flickr). | Seat `home.chair` (faces -Z); support `home.desk` at `HOME_OFFICE.deskY`. |
| `nordic-study` | `locations/home-rooms.js` | draft | Study in a Nordic flat on a winter night: pine paneling, wood floor, a birch desk beside a wide window onto a snowy park and an apartment block (Poly Haven), radiator under the sill, bookcase with binders, rag rug. Option `view: false` drops the photo view, so the room can stand inside an `engine-scene` courtyard and look onto it (add a hidden `interior.window-room` round it to keep the engine snowfall out of the room). Light preset `room-night`. | Seat `nordic.chair` (faces -Z); support `nordic.desk`; layout `NORDIC_STUDY` (`window`). |
| `dark-room` | `locations/home-rooms.js` | draft | Bare rented room at night lit by its screen: dark painted walls, concrete floor, a roller blind shut on a window with sodium street light glowing through and round it, a plain desk, office chair, radiator. Light preset `room-night`; a lower `exposure` suits it. | Seat `dark.chair` (faces -Z); support `dark.desk`. |
| `college-campus` | `locations/college-campus.js` | draft | American college quad with a columned entrance, pitched roofs, a cupola, tall framed windows, academic wings, crossing paths, benches and mature trees. Existing photo textures on faceted geometry. Option `autumn` changes foliage and light. | Entrance at [0, .8, 1], quad at [0, 0, 22]. |
| `college-office` | `locations/nineties-rooms.js` | draft | Professor's office at a small American college, mid-1990s, autumn afternoon: painted cinder-block walls and a green chalkboard (CC0 photo), carpet, ceiling tiles with fluorescent fittings, a desk facing the back wall, a side table along the left wall for more PCs, a window with blinds onto autumn trees (Poly Haven), bookcase, filing cabinet. The chalkboard is a prop. Light preset `late-afternoon`. | Seat `college.chair` (faces -Z), spot `college.board`; supports `college.desk`, `college.side`; layout `COLLEGE`. |
| `exec-office` | `locations/nineties-rooms.js` | draft | Executive's corner office of the 1990s on a clear day: a glazed wall onto an office-park car park (Poly Haven), wood paneling, carpet, a walnut desk facing the room with a leather chair behind it, credenza, bookcase. Light preset `midday`. | Seat `exec.chair` (faces +Z); support `exec.desk`; layout `EXEC`. |
| `warehouse-dock` | `locations/nineties-rooms.js` | draft | Shipping bay of a warehouse: concrete floor and block walls (CC0 photo), strip lights, an opening in the back wall onto a sunny yard; put a `rollerDoor` prop in it. Light preset `midday`. | Spot `dock.button`; layout `DOCK` (`door`, `button`). |
| `chip-die` | `locations/nineties-rooms.js` | draft | Inside a processor at a person's scale: a dark void over the die (CC0 micrograph of a Pentium 100 die), one warm key light. Pairs with the `cellTable` prop. | – |
| `block-exterior` | `locations/outside.js` | draft | A building seen from the street, facade along X facing +Z. Options `facade` 'plaster' (an apartment block: framed windows, lit ones warm behind curtains, a point light each) or 'brick' (a brick building tiled from one bay of a CC0 photo, lit windows as additive glow) or 'glass' (a convention centre's glass curtain wall tiled from a CC0 photo, a lit lobby band, mullions every 10 m, an entrance canopy on columns, glass doors), `color`, `floors`, `bays`, `bay`, `floorH`, `lit` [[bay, floor]], `ground` 'snow'/'asphalt'/'grass'/'none' (no ground: the far side of a street, a second block turned round with a set's `ry`), `night` (street lamps with coronas), `backdrop` (a view texture behind the roofs), `trees` (a raised paved pavement with a kerb and street trees, the lamps on the pavement). | `BLOCK.window(options, bay, floor)` gives a window centre. |
| `living-room` | `locations/home-rooms.js` | draft | A rented American apartment's living room at night: carpet, a television on a low stand, a fabric couch facing it, a coffee table, a desk with a swivel chair in the back left corner, a floor lamp, a window with blinds onto the night street, and through a doorway in the right wall a small tiled bathroom with a towel bar opposite the door. Room x [-2.4, 2.4], z [-2, 2.2]; bathroom x [2.4, 4.2]. Options `leather` (a brown leather couch), `day` (daylight through the window, light preset `office-morning`) and `view` (the photo behind the window); seats `living.couchL` and `living.couchR` on the couch. | `LIVING` layout; seats `living.couch`, `living.desk`; spots `living.console`, `living.bath`; supports `living.stand`, `living.couch.seat`, `living.bathfloor`. |
| `pc-interior` | `locations/outside.js` | draft | Inside a PC at a person's scale: a circuit-board floor (CC0 macro photo), memory modules as walls, a CPU cooler with a turning fan, capacitors (their tops are supports), the back of the case with an opening at x = 0 for a door prop. Option `gpu`: a graphics card standing in its slot along the front (z = 4.3), two turning fans on its shroud, and the bus from the cooler to the slot as copper traces with pulses running along them (x 2.05–3.1). Light preset `room-night`, cool fill, LED glows. | Spot `pc.door`; layout `PC_INTERIOR`. |
| `press-room` | `locations/nineties-rooms.js` | draft | A company press room of the 1990s: blue curtain, low stage, lectern with a bunch of microphones, two rows of chairs, stage spots. Light preset `midday`. | Spot `press.lectern`; seats `press.s0`…`press.s7` facing the stage. |
| `keynote-hall` | `locations/keynote-hall.js` | draft | A convention hall set up for a product keynote of 2007: a 30 m black stage 1.1 m high with stairs, a 16 × 9 m projection screen above it (hang a `glowCard` there), a demo table, wedge and confidence monitors, a lighting truss and line arrays, back drapes, a flat floor of banquet chairs in three blocks (36 rows), a camera riser. Options `crowd` (a seated audience of instanced low-poly scenery), `house` 'show' (house dark, a dim cool wash, warm spots on the stage, the screen's spill) or 'work' (the hall's work lights, as at rehearsals), `clearSeats` (centre-block seats kept empty around the aisle or camera), `reserved` ([row, seat] of the centre block left free as real chairs for actors; default rows 4 and 5, seats 0–5), `name` (prefix of anchors and supports, so the hall can be built twice). | Spots `keynote.center`, `keynote.wing`; seats `keynote.r<row>s<seat>`; supports `keynote.stage`, `keynote.table`. Layout `KEYNOTE` (row z = 3.4 + (row − 1) × .95, seat x = −8.41 + seat × .58). Points on the stage need an explicit height ([x, 1.1, z]): it is higher than an actor steps. |
| `machine-room` | `locations/nineties-rooms.js` | draft | A 1990s machine room: raised floor tiles with joints and one tile lifted, cinder-block walls, ceiling light panels, a row of racks along the back wall with a gap for a story's server and one along the right wall, their lamps flickering, an air-conditioning unit, a tape table (support `machine.table`) and a tape shelf. `MACHINE` gives the server spot, the power strip spot and the table. Light preset `room-night` or `midday` from the story. | `machine.strip`, `machine.tape` |
| `engine-scene` | `locations/engine-scene.js` | draft | A construction scene of the engine used as a story location: the engine's own RenderAdapter builds it (apartment blocks, snow terrain and banks, winter trees and birches, lamps, GPU snowfall, snow-covered cars, parking hoops, benches, shelters, playground, paths). Option `doc`: a scene document composed by the story from the engine's definitions (see `npm run --silent scene -- catalog` and `describe`); `scene: 'winter-courtyard'` is the engine's demo courtyard (do not use it as a stand-in for other places); `snowAt` where the snowfall stays centred; `hide` object ids whose meshes are hidden. | Views of the document in `layout.views`. |
| `phone-shop` | `locations/phone-shop.js` | draft | Mobile phone shop of the early 2000s: tiled floor, white walls with a blue band, a wall of shelves stacked with phone boxes, glass-topped counter, shop window onto a sunny street. Light preset `midday`. | Spots `shop.seller`, `shop.customer`, `shop.queue1`, `shop.queue2`; support `shop.counter`. Exports `phoneBoxMaterials()`. |
| `phone-factory` | `locations/phone-factory.js` | draft | Phone assembly hall of the early 2000s: epoxy floor with walkway lines, sheet-panel walls, roof trusses, a line of benches with antistatic mats either side of a conveyor frame, parts bins on racks, stools, a roller-shutter opening onto an industrial yard (Poly Haven). Belt, light rows and anything that moves are props (`conveyor`, `lightRows`). Light preset `office-morning`. | Stools `factory.n0`…`n3` (face +Z), `factory.s0`…`s3` (face -Z); supports `factory.benchN`, `factory.benchS`, `factory.pack`; layout `FACTORY`. |
| `factory-front` | `locations/phone-factory.js` | draft | Front of the works: road, pavement, grass strip, an office block of horizontal silver cladding bands and ribbon windows, a glazed stair tower, lamp posts. The `roofSign` prop stands on its roof. | Facade along X at z = 0, 12 m high; layout `FACTORY_FRONT`. |
| `toy-town` | `locations/toy-town.js` | off-style | Town inside an early online world: pastel houses with tiled roofs on one street, canal and bridge, square with a fountain, lamps, trees, hills. Made for a game-screen look (orthographic side view, 16-colour palette post). | No anchors; positions in `TOWN` (`west`/`east` plazas for kiosks, `canal`, `square`, `street` half-width). |
| `outback` | `locations/outback.js` | draft | The Victorian mallee (Murray-Sunset country): red dirt ground disc with loose-sand drifts, multi-stem mallee eucalypts, saltbush and spinifex as photo-cut leaf cards (`look/mallee.js`, merged per material, cheap far ring to the horizon), random low dunes. Options `seed`, `roads` ([{kind: `highway` (sealed, shoulders, edge lines, dashes) \| `track` (red dirt with ruts) \| `sand`, points, width}]), `lake` ({x, z, rx, rz}: a dry salt lake), `restArea` ({x, z, ry}: gravel pull-in, drum bin in a frame, picnic table), `clear` ([[x, z, r]] kept free of plants), `dunes`, `radius`, `near`, `density`. Light presets `outback-noon`, `outback-morning`, `outback-sunset`, `outback-night`. | Anchor `outback.bin` (the drum's mouth); supports `outback.ground`, `outback.road`, `outback.track`, `outback.lake`. Plants and dunes stay clear of roads, the lake, the rest area and `clear`. |

The standalone Night Dispatch demo in `examples/dispatch/` is a draft walkable location at `/dispatch.html`. It uses the shared actor rig, keyboard, CRT, mug and printer builders. The pump assembly, moving platform train, automatic doors and two planar mirrors belong to this example. Surface and portrait textures come from the existing engine atlases.

## Props

### Document equipment

| Kind | File | Status | Reference and options | State | Sockets |
|---|---|---|---|---|---|
| `lightbox` | `document-props.js` | draft | Two registered sheets over an illuminated surface. Supply `drawPage(ctx, version, width, height)` for in-world artwork. | `registration` slides the copy over the original, `transmission` reveals the lower sheet, `page` selects copy artwork. A folding loupe samples that artwork at `lensU`, `lensV` when `loupe` is enabled. | `edge` follows the upper sheet. |
| `copier` | `document-props.js` | draft | Hinged document feeder, glass platen, output bay, drawers and control display. Silhouette reference in the [Xerox WorkCentre 7500 brochure](https://www.office.xerox.com/latest/W7BBR-01.PDF). Housing, cassette handles, roller throat and key panels use rectified copier photographs listed in the texture sources. Optional `drawPage` supplies the platen and output sheets. | `open` raises the feeder, `mode` sets the display text, `scan` (0..1) sweeps a lamp under the glass. `inputPage` and `outputPage` select the sheets. Animate `feed` from 0 to 1 to eject the output; `stack` (up to 40) is the pile of copies in the output bay and `stackPage` its top copy, so raise `stack` by one when a copy has landed. | `start`, `glass` |
| `wallMap` | `document-props.js` | draft | Framed wall map (wood photo texture). The story draws the printed map and the hand drawing with `drawMap(ctx, ink, w, h)`. Options `width`, `height`, `pixels`, `marks` ({name: [u, v]}), `pins` ({name: {at, color}}), `threads` ({name: {from, to, color, lift}}), `ring` ({at, color}). | `ink` 0..1, `pin_<name>` 0..1, `thread_<name>` 0..1, `glow_<name>` 0..1, `ring` (radius as a fraction of the width), `ringGlow`. Light is additive geometry. | `center`, one socket per mark, and per pin `<pin>Pin` (pushed with the fingertips) and `<pin>Near` (where the hand lines up first) |
| `marker` | `document-props.js` | draft | Felt-tip marker (plastic photo texture). Options `color`, `forward` (tip along -Z, for writing on a wall), `lean` (back end leaning towards +Z, the writer's side; default .45). A hand holds it like a pen at `grip`: the marker in front of the palm, the fingers along it curling onto it near the tip. | – | `tip`, `grip`, `back` |
| `sheet` | `document-props.js` | draft | A loose sheet with thickness; artwork from `drawPage(ctx, page, width, height)`. Options `width`, `depth`, `pixels`. | `page` selects the artwork. | `center` |
| `stamp` | `document-props.js` | draft | Rubber stamp (wood and rubber photo textures) with face and index print from `drawFace(ctx, face, w, h)`; `handle: false` makes a bare type block gripped at its back. Option `size`. | `face` | `grip`, `face`, `top` |
| `typeCase` | `document-props.js` | draft | Wooden type case of `cols` × `rows` cells holding stamps with index prints from `drawIndex(ctx, cell, w, h)`; `empty` leaves cells free for a separate stamp prop. | – | `cell0`… |
| `scanBar` | `document-props.js` | draft | Scan lamp: housing, glowing strip and the band of light it casts `drop` metres below (additive), with a point light. Option `length`. Move it with track keys (`face: false`). | `on` | `strip` |
| `paperStack` | `document-props.js` | draft | Stack of printed sheets with darker bands (paper photo texture). Options `width`, `depth`, `height`, `band` (spacing of the bands), `drawTop(ctx, w, h)` (prints the top sheet, read from +Z; a tear-off calendar block in `zune-30`). Stacks carry what is put on them. | – | `top`, `gripL`, `gripR`, `center` |
| `glyphRain` | `document-props.js` | draft | Falling code: columns of glowing digits streaming down through a volume, additive; driven by story time. Options `width`, `height`, `depth`, `columns`, `glyphs`, `color`, `seed`, `clear` (a lane kept free in front of the origin). | `on`, `speed` (keep it constant: the offset follows time × speed) | – |
| `glowCard` | `document-props.js` | draft | Upright self-lit card (screen or hologram) with artwork from `drawFace(ctx, face, w, h)`. Options `width`, `height`, `pixels`. | `face`, `on` | `center` |

### Desktop assemblies (1990s)

`desktopSetup({id, at:[x, tabletopY, z], ry, desk:{width,depth}, screens, state, busy})`, exported by `hoff-engine/story`, returns `{props, actions}` to spread into a story. Status: draft, pending visual approval. Implementation: `desktop-setup.js`.

Use this preset for a complete desktop of this period. Use individual props when the scene calls for a single device or an explicitly custom arrangement.

The assembly uses the existing separate `towerPC`, `crt`, `keyboard`, `mouse` and `cable` props. The tower is left of the monitor, the keyboard is in front of the monitor and the mouse is on the operator's right. Local +Z faces the operator. Both input leads follow tabletop routes around the monitor to separate ports on the tower's rear. The minimum reserved tabletop area is 0.95 m by 0.95 m; a smaller declared area is rejected. Place the assembly centre on an actual tabletop with that clearance. Standalone models remain available for other staging.

The generated ids are `id` (monitor), `idBox`, `idKeys`, `idMouse`, `idKeyLead` and `idMouseLead`. Each retains its own state and actions. Override a track with `[...setup.actions[id], ...extraActions]` to preserve the standard initial placement.

### Era devices and desk objects (1980s)

| Kind | File | Status | Reference | Options | State | Sockets, ports |
|---|---|---|---|---|---|---|
| `homeComputer` | `retro-props.js` | draft | Commodore 64 (Evan-Amos, public domain) | – | – | `keysL`, `keysR` (typing), `base`, `top`; port `port` (back) |
| `keyboard` | `retro-props.js` | draft | IBM PC keyboard; `model: 'sparc'` the Sun keyboard of a SPARCstation 1 (public domain) | `model` | – | `keysL`, `keysR`, `base`; rear cable port `port` |
| `crt` | `retro-props.js` | draft | Apple Monitor III; `housing: 'sparc'` the monitor of a Sun SPARCstation 1 (public domain); `housing: 'tv'` a 2000s living-room CRT television (CC0 photo), used with `style: 'tv'` and a `feed` | `screens` (text screens, see the file), `style` `'home'`/`'green'`/`'amber'`/`'paper'` (black on white), `housing` (`sparc` has an oval swivel foot, tilt cradle and tapered CRT shell), `size`, `feed` [w, h] pixels, `feedPalette`, `feedGain` | `screen` (name, `'feed'` live view, `'off'`), `typed`, `value`, `power`, `feedP`, `feedL`, `feedFov` or `feedOrtho`, `reveal` | `display` (centre of the glass), `top` |
| `modem` | `retro-props.js` | draft | Acoustic coupler with handset (public domain) | – | `online` | `top`; port `port` (phone line) |
| `diskDrive` | `retro-props.js` | draft | Commodore 1541 (Evan-Amos, public domain) | – | `busy` (red light) | `top`, `slot` |
| `printer` | `retro-props.js` | draft | Star LC-10 (public domain); paper ambientCG | `lines` (the printout, `'bold'`, `'bar:<f>'`), `length`, `fanfold` (optional path of local `[y, z]` points from the slot to the stack) | `printed` 0..1, `printing` | `paper`, `top` |
| `deskPhone` | `retro-props.js` | draft | Western Electric 2500 (public domain): one moulded body sloping up to the cradle, keypad photo in the slope, two cradle horns. Faces +Z (keypad towards the caller), so place it facing whoever dials. | `color` | `ring` 0..1 (the case rattles) | `cradle`, `keys`, `keysUp`, `top`; port `port` (left side) |
| `handset` | `retro-props.js` | draft | Same photo as `deskPhone`; rests in its `cradle`. Lifted by attaching it to `earR`/`earL` with `orient` and `travel` while a hand reaches `grip` (from `over`); rotation at the ear in the head frame: `[2.61, 0, -PI/2]` right, `[-.532, 0, PI/2]` left. Two cups under a handle with swollen ends; the cups rest on the body, the handle on the horns. A `cable` with `coil` between its `port` and the phone's is the cord. | `color` | – | `grip`, `over`, `ear`, `mouth`; port `port` |
| `spray` | `retro-props.js` | draft | A spit take: a fan of fine droplets and a few blobs drawn as short streaks along their velocity, slowed by air drag, in choking pulses, with a faint mist; drops that land on a support leave dark splats that stay. Attach to `mouth` with `orient`. Drop sizes are set for shot distance (a true 1 mm drop is under a pixel); use a light liquid colour against dark rooms. | `color`, `count`, `speed`, `life`, `pulses`, `stain` | `at` (story time of the burst) | `center` |
| `workstation` | `retro-props.js` | draft | Sun SPARCstation 1 "pizza box" (public domain) | – | – | `top`, `base`; port `port` |
| `wallJack` | `retro-props.js` | draft | – (plastic photo texture) | `color` | – | `center`; port `port` |
| `mug` | `retro-props.js` | draft | – (glazed plaster texture). Held at `handle`; to drink, attach `lip` to the actor's `mouth` with `orient` | `color` | – | `handle`, `center`, `rim`, `lip` |
| `laptop` | `props.js` | legacy | – | `screens` or `drawScreen(ctx, key, progress, width, height)` | `screen`, `typed`, `open` | `keysL`, `keysR`, `base`, `side`; port `port` |
| `phone` | `props.js` | legacy (plain), draft (`photoCase`) | – | `scale`, `photoCase`, `drawScreen(ctx, name, w, h)` | `screen`, `ringing` | `grip`, `screen`, `tap`, `edge`; port `port` |
| `cable` | `props.js` | legacy | – | `radius`, `color`, `pulse`, `sound` (`null` for silent), `coil: {radius, pitch}` (a coiled telephone cord, no plugs), `slack` (spare length over the straight runs, default .12) | `from`, `to` (ports), optional `via` (world-space points the cable passes through, such as the edge it drapes over), `slack`, `packet` 0..1. The line is a chain settled under gravity: it sags between points, hangs straight where it falls free and lies on the supports under it. | – |

### Home office (2020s)

| Kind | File | Status | Reference and options | State | Sockets |
|---|---|---|---|---|---|
| `wideMonitor` | `home-props.js` | draft | 24-inch 16:9 monitor on a stand (dark plastic texture). `screens` {name: {theme: 'term'/'page', title, size, lines: [[text, color, background]], cursor}} drawn centred on the panel (a vertical frame crops the sides), or `drawScreen(ctx, name, w, h)`; `glowColor`. The panel lights faces in front of it. | `screen` ('off'), `typed` (characters shown, with a block cursor), `glow` | `display`, `top` |
| `towerPC` | `home-props.js` | draft | Black mid-tower on the floor; front from a CC0 photo (WordPress Photo Directory), logo painted out; power button with a lit ring and a drive light as geometry. `model: 'beige'` for the 1990s tower. The case is hollow: with the side off, the board, the tower cooler with its fan, memory, the graphics card, the power supply and cables are inside, lit by an LED strip; the panel is carried round and stood behind the case. | `on`, `busy` 0..1 (the drive light flickers with story time), `open` (the side panel comes off) | `top`, `front`, `power`, `side`, `sideNear` |
| `deskLamp` | `home-props.js` | draft | Metal dome desk lamp on a round foot, jointed arm; shade from a CC0 photo (Flickr). Shade points +Z. | `on` (bulb, halo and a spot on the desk) | `switch` (fingertip), `top` |
| `snowfall` | `home-props.js` | draft | Small square flakes drifting down through a box (`width`, `height`, `depth`, `count`, `speed`, `size`), driven by story time; put it between a window and its view. | `on`, `speed` | `center` |

| `mouse` | `retro-props.js` | draft | Serial two-button mouse, top rectified from HubiB's public-domain Mitsumi photograph, with a cable toward the computer; option `cable:false` uses a separate routed lead. | – | `top`; rear port `port` |

### Mid-1990s chips and offices

| Kind | File | Status | Reference and options | State | Sockets |
|---|---|---|---|---|---|
| `chalkboard` | `nineties-props.js` | draft | Wall chalkboard (board from a CC0 photo), aluminium frame and tray. `drawBoard(ctx, name, w, h)` writes chalk that exists in the world. Options `width`, `height`. | `board`, `write` (0..1 wipes the writing in from the left), `band` ([top, bottom] rows the wipe applies to) | `center`, `tray` |
| `cellTable` | `nineties-props.js` | draft | A lookup table standing on a chip's die, cells lit with +2…-2 in a staircase pattern; `empty` lists [col, row] cells that hold nothing; `cols`, `rows`, `pitch`, `die`. A stylised view inside a chip. | `lit` (0..1 sweep), `flag` (0..1 the empty cells glow red) | `center`, `empty0`… |
| `chipKeychain` | `nineties-props.js` | draft | A chip's die (CC0 micrograph) set in clear acrylic with a split ring; `back` (engraved lines), `flipped` (lies back up). | – | `grip`, `ring`, `center`, `top` |
| `rollerDoor` | `nineties-props.js` | draft | Warehouse roller door (curtain from a CC0 photo), drum housing, push-button box on the right. Options `width`, `height`. | `open` 0..1 | `button` (fingertip), `buttonNear`, `center` |
| `cartonPallet` | `nineties-props.js` | draft | Wooden pallet stacked with cardboard cartons; `nx`, `ny`, `nz`, `size`, `color` (carton tint). | – | `top`, `center` |
| `router` | `home-props.js` | draft | Home Wi-Fi router: white box, two antennas, blinking status lights. | `on` | `button` (fingertip), `top` |
| `keyring` | `home-props.js` | draft | A ring of three keys lying flat, with a fingertip contact for sliding it over a desk. | – | `grip`, `push`, `center` |
| `pulseLight` | `home-props.js` | draft | A pulsing glow and point light; `color`, `size`, `power`. | `on`, `rate` | `center` |
| `cpuChip` | `nineties-props.js` | draft | A 1990s processor: ceramic package, gold spreader, pin grid. Option `bga: true` (with `size`, `balls`): a ball-grid package on its solder balls at a person's scale, two dies on top, with state `heat` (dies and solder glow), `warp` (the package bows), `crack` (balls split, outer rows first), `melt` (they flow back together). | – | `grip`, `center`, `top`; bga: `center`, `edge`, `corner` |
| `cameraFlash` | `nineties-props.js` | draft | Photo-textured film SLR with a faceted lens, raised flash head and small mapped light burst. Front and lens rectified from RRT877's CC0 Canon AE-1 photograph. Attach `viewfinder` to an actor's `eyes`, hands to the grips. | `fire` (list of story times) | `center`, `viewfinder`, `gripL`, `gripR` |
| `blanket` | `nineties-props.js` | draft | Folded striped wool blanket. | – | `center` |
| `octane` | `nineties-props.js` | draft | SGI Octane workstation (1997–2000), front, rear and ribbed side from CC0 photos, on a dark plinth. | `on`, `busy` (power lamp flickers) | `gripL`, `gripR`, `center`, `top`, `front`, `power` |
| `toyCowboy` | `nineties-props.js` | draft | Blocky toy cowboy figure (34 cm): jeans, yellow shirt, red scarf, boots. | – | `head`, `center`, `top` |
| `toyHat` | `nineties-props.js` | draft | Toy cowboy hat: wide brim with rolled-up sides, low pinched crown, band. Sits on `toyCowboy.head` by `seat`. | – | `seat`, `grip`, `center` |
| `piggyBank` | `nineties-props.js` | draft | Pink ceramic piggy bank with a coin slot. | – | `center`, `top` |
| `toyDino` | `nineties-props.js` | draft | Green toy dinosaur standing on its hind legs. | – | `center`, `top` |
| `fileServer` | `nineties-props.js` | draft | Tall 1990s file server cabinet (`height`, default 1.5 m) with drive bays and lamps. | `on` (lamps dark at 0), `busy` (lamp flicker rate) | `center`, `top` |
| `powerStrip` | `nineties-props.js` | draft | Floor power strip with one plug and a cord to `to` (local point, e.g. the server). | `pull` (0..1: the plug comes out and up) | `plug`, `plugNear` (follow the plug), `center` |
| `tapeDrive` | `nineties-props.js` | draft | Desktop tape drive with a slot and a status lamp. | `lamp` (0 off, 1 green, 2 red) | `slot`, `slotOut`, `top` |
| `tapeCartridge` | `nineties-props.js` | draft | Backup tape cartridge. | — | `grip`, `front` |
| `plywood` | `nineties-props.js` | draft | Plywood sheet (`width` 2.44, `depth` 1.22) carried by eight people. | — | `top`, `center`, `edge0`–`edge7` (bearer places: far side, near side, ends) with `edgeNL` / `edgeNR` for that bearer's hands |
| `sleepingBag` | `nineties-props.js` | draft | Sleeping bag on the floor (`color`, `length`) with a pillow roll. | `open` (top folded back) | `top`, `head` |
| `wasteBin` | `nineties-props.js` | draft | Office waste bin, open metal mesh. | — | `mouth`, `inside`, `top` |
| `towerPC` with `model: 'beige'` | `home-props.js` | draft | Beige mini-tower of the 1990s (front from a public-domain photo, logo painted out), power and drive lights; hollow, with the green board, two cards, the drive cage and its ribbon cable and the power supply inside. | `busy`, `open` (the left side panel lifts off) | `top`, `front`, `side`, `sideNear`, `socket`; rear ports `keyboard`, `mouse` |
| `crt` style `'dos'` | `retro-props.js` | draft | A PC in DOS text mode: light grey on black. | – | – |

### Phones, desks and the works (2000s)

| Kind | File | Status | Reference and options | State | Sockets, ports |
|---|---|---|---|---|---|
| `candyPhone` | `mobile-props.js` | draft | Nokia 1100 (CC0 photo, maker's name painted out): chamfered body traced from the photo, front from the photo, a 96 × 65 LCD with hard pixels, battery bay with the type label ("Made in Germany"). Lies flat, screen up, top -Z. `color`, `code` (the bank code on the `code` screen), `clock` | `screen` (`idle`, `sms`, `code`, `flash`, `off`), `light` (backlight), `buzz` (vibration) | `grip` (palm under it), `keys` (palm on the keypad), `screen`, `ear` (for `earR` with `orient`), `cover`, `battery`, `label`, `top`; port `flash` (bottom edge) |
| `mediaPlayer` | `mobile-props.js` | draft | Pocket hard-disk media player of 2006 (public-domain photo of a Zune 30 as the reference, no maker's name): chamfered slab, black glass front, a 120 × 160 screen, a round pad with back and play keys. Lies flat, screen up, the dock connector at +Z. `color` (body), `rim` (the edge colour), `title`, `artist` (the `play` screen) | `screen` (`off`, `boot` with `progress` 0..1, `play`, `charge`), `light` (backlight 0..1), `progress` | `grip`, `screen`, `pad`, `center`, `top`, `back`; port `dock` |
| `phoneCover`, `phoneBattery` | `mobile-props.js` | draft | Back cover and BL-5C-size battery of `candyPhone`; attach by `fit` to the phone's `cover` / `battery` socket | – | `fit`, `grip`, `center` |
| `lcdMonitor` | `era-props.js` | draft | 19-inch 4:3 flat panel (public-domain photo). `drawScreen(ctx, name, w, h)` | `screen` | `display`, `top` |
| `officeKeyboard` | `era-props.js` | draft | Black office keyboard (public-domain photo of a Dell L100, name painted out) | – | `keysL`, `keysR`, `base` |
| `banknote` | `era-props.js` | draft | Single printed note with two scene-lit faces. | – | `center` |
| `cashPile`, `cashWad` | `era-props.js` | draft | Fixed stack and banded wad of printed notes. | – | pile `center`, `top`; wad `grip`, `center` |
| `paddedEnvelope` | `era-props.js` | draft | Kraft bubble mailer lying flat, open end +Z, address label | `pull` 0..1 (moves `item` out of the mouth) | `grip` (sealed end), `pin` (near the mouth), `item`, `mouth` |
| `simCard`, `simReader` | `era-props.js` | draft | Mini SIM; a USB SIM reader with a slot and a light | reader `card`, `busy` | card `grip`; reader `slot`, port `usb` |
| `phoneBox` | `era-props.js` | draft | Retail phone box (cardboard, printed front), upright | – | `gripL`, `gripR`, `center` |
| `gameCase` | `era-props.js` | draft | DVD keep case of a PC game of the 2010s (plastic photo texture), the printed sleeve under its front and a paper edge round the spine; `drawCover(ctx, w, h)` prints the sleeve. Lies flat, cover up. | – | `grip`, `center`, `top` |
| `pizzaBox` | `era-props.js` | draft | Delivery box of a large pizza (0.38 m square, 4.5 cm deep): white board outside, kraft inside (cardboard photo texture), lid hinged at the back with a tuck flap, a red HOT PIZZA print (no brand); inside, the pie from a CC0 photo (`pizza-top`) cut in eight wedges, wedge i pointing `i * PI / 4` from +Z towards +X. Options `pie` (false: empty), `print`. Carried flat in front with both hands on its side edges; stacks by `base` on `top`. | `open` 0..1, `taken` (a count from wedge 0, or a list of wedge indices) | `gripL`, `gripR`, `center`, `base`, `top`, `pie`, `lidEdge` (moves with the lid), `lidNear` |
| `pizzaSlice` | `era-props.js` | draft | One wedge of the same pie; attached by `tip` to a box's `pie` with rotation [0, i * PI / 4, 0] it sits exactly in wedge i (hide that wedge with `taken`). Held at the crust (`grip`, fingers on top towards the tip); to eat, `bite` goes to the actor's `mouth` with `orient`, the crust pointing forward. | `bitten` 0..0.6 | `tip`, `bite`, `grip`, `center`, `top` |
| `coin` | `era-props.js` | draft | Gold-plated souvenir crypto coin, 40 mm, reeded edge, raised symbol, circuit traces and rim legend. Options `radius`, `thick`, `symbol` (default the bitcoin sign), `legend`, `color`. Lies on `base`; stands on its edge when attached by `edge` with rotation [PI / 2, 0, 0], the face looking along +Z (a smaller X angle leans it back). | none | `base`, `top`, `center`, `edge`, `grip` |
| `conveyor` | `factory-props.js` | draft | Belt of the assembly line (rubber texture, cleats), `length`, `width` | `run` (m/s) | `top` |
| `lightRows` | `factory-props.js` | draft | Rows of fluorescent tubes with one light per row | `row0`… (0..1) | – |
| `roofSign` | `factory-props.js` | draft | Lit sign box on legs with a name in blue letters (`text`) | `on` | `face` |
| `crate` | `factory-props.js` | draft | Shipping crate on a pallet with a stencilled destination (`label`) | – | `fork`, `top`, `center` |
| `palletJack` | `factory-props.js` | draft | Hand pallet truck, forks to -X | `tiller` (radians) | `forks`, `handle`, `handleL`, `handleR` |

### Cars of the early 2000s

| Kind | File | Status | Models and references | Options | State | Sockets |
|---|---|---|---|---|---|---|
| `car` | `vehicles.js` | draft | `npr` Isuzu NPR box truck (CC0 photos, lettering painted out; box, cab narrower than the box, roll-up rear door), `camry` Toyota Camry 2002–04, `civic` Honda Civic 2001–03 sedan, `accord` Honda Accord 2003–04 sedan, `crownvic` Ford Crown Victoria 2003–07, `llv` USPS Grumman LLV mail truck (eagle, web address and fleet number painted out), `volvo240` Volvo 240 GL sedan 1986–93 (rear from a public-domain photo by OSX; front not yet checked close up); `troopy` Toyota Land Cruiser 78 Troop Carrier (side and front from a public-domain photo by OSX, rear barn doors with windows; the oblique photo leaves the rear of the side soft); public-domain photos by IFCAR (Wikimedia Commons). Built as described in [story-art-direction.md](story-art-direction.md), "Cars". The rear is a placeholder (paint and lamp blocks) until a public-domain rear photo is found. Front faces +X. | `model`, `color` (any: the photos carry a paint mask), `plate` (text of a California plate, `null` for an empty holder), `frontPlate` (`false` leaves a front holder for a removable plate), `lights` (headlamps, tail lamps and a beam on the road as additive geometry), `cargo` (NPR hollow loading bay, shutter and walkable ramp), `contactShadow` (ground contact plane), `roofRig` (the camera car of a street dataset: roof bars, a pod with a stereo pair of lenses, a mast with a scanner), `topper` (text of a delivery car's lit wedge-shaped roof sign, e.g. `'PIZZA'`, read from both sides), `plateStyle` (`'california'` or `'victoria'`: navy characters on white, "VICTORIA - THE PLACE TO BE"), `lightbar` (a police light bar, red and blue halves with coronas and a wash on the ground), `livery` ({text, y, height}: a blue-and-white chequered side band with a white panel carrying `text`, e.g. `'POLICE'`), `sounds` (`null` for none; the story cues them) | `cargoOpen` (shutter and ramp), `distance` (turns the wheels), `wheelSpin` (extra metres the front wheels turn on the spot: a bogged car), `siren` (the light bar flashes red and blue), `hazard` (amber flashers at the four corners blink at 1.4 Hz), `topper` 0..1 (how bright the roof sign glows, default 1) | `plateFront`, `plateRear`, `roof`, `hood`, `hoodL`, `hoodR`, `wiper`, `cargo` (loading bay, with `cargo: true`) |
| `licensePlate` | `vehicles.js` | draft | Removable California plate facing +Z with a textured metal back. | `text` | `tilt`, `print` | `grip`, `center` |

### Residential and enforcement props

| Kind | File | Status | Options | State | Sockets |
|---|---|---|---|---|---|
| `hingedDoor` | `hand-props.js` | draft | `width`, `height`, wood photo texture, fixed jambs, hinges and threshold. The moving leaf is a mandatory barrier; the hinge rests on a support. | `open` | `knob` (follows the leaf) |
| `paperEnvelope` | `hand-props.js` | draft | `width`, `height`, `label`, `tint`, paper photo texture | `tear` separates the strip, `pull` moves the item socket | `left`, `right`, `grip`, `item` |
| `screwdriver` | `hand-props.js` | draft | Plastic and metal photo textures | `advance` along +Z from the screw, `turn` in radians | `grip` |
| `mailbox` | `hand-props.js` | draft | Textured curbside box with door facing +Z | `open`, `flag` | `latch`, `slot`, `flag` |
| `deliveryVan` | `hand-props.js` | draft | Unmarked step van textured with existing metal and vehicle glass photos, front facing +X | `distance` | none |
| `printingCalculator` | `hand-props.js` | draft | `drawTape(ctx, key, w, h)`, plastic photo texture; printed upper face with oriented UVs and a blank paper reverse | `feed`, `key` | `key0` through `key15` |
| `sprinkler` | `hand-props.js` | draft | Low sprinkler with animated jets | `on` | none |
| `enforcementCamera` | `street-props.js` | draft | `span`, `height`, `cameraAt`, `tilt`, `signals`, `camera` (false: a plain signal mast) | `light`, `flash` | `lens`, `sign`, `top` |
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

### Game console and towels (Red Ring of Death)

| Kind | File | Status | Options | State | Sockets |
|---|---|---|---|---|---|
| `xbox360` | `console-props.js` | draft | The 2005 white console lying flat: concave front with the disc tray, the ring of light round the power button, the grille end and the hard drive on the other end (public-domain photos). | `ring` `'off'`/`'green'`/`'one'` (player one quadrant)/`'red'` (three quadrants blinking), `on`, `spill` | `power`, `powerNear` (fingertip), `ring`, `top`, `base`, `center`, `gripL`, `gripR` |
| `gamepad` | `console-props.js` | draft | The wireless controller, outline traced from a public-domain photo. | – | `center`, `gripL`, `gripR` (palm orientations and elbow hints for both hands) |
| `towel` | `console-props.js` | draft | A bath towel on a 12 x 24 cloth grid; `width`, `length`, `color`, `over` (the box it drapes over), `layer`, `seed`. | `hang` (over a bar), `fold` (folded in a stack), `drape` (over `over`), `tuck` (edges rolled in round the box), `lift` (held up, sagging) | `center`, `top`, `gripL`, `gripR` |
| `shippingBox` | `console-props.js` | draft | A cardboard return box with four hinged flaps, foam end caps and a return label; `w`, `h`, `d`, `color`, `label`. | `open` 0..1 (the short flaps close first), `tape` 0..1 | `inside`, `top`, `center`, `gripL`, `gripR` |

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

### The first iPhone keynote

| Kind | File | Status | What it is | Options | State | Sockets |
|---|---|---|---|---|---|---|
| `iphone` | `keynote-props.js` | draft | The original iPhone of 2007: aluminium back with the black antenna cap (`iphone-back`, CC0 photo), chrome bezel, black glass with the home button and earpiece, side buttons; lies flat, screen up, top to -Z. The `grip` defines the palm beneath the case. Attach to `handR` with `orient` and the named grip to follow the palm, or use `photoR` to aim the handset while the actor reaches for it. The longitudinal `backGrip` keeps the mitten fingers behind the case. The `ear` socket seats the earpiece. | `drawScreen(ctx, name, w, h)` (320 × 480) | `screen` (`'off'` dark), `light` 0..1 | `grip`, `backGrip`, `center`, `screen`, `tap` and `tapUp` (finger contact and approach), `ear` |
| `flask` | `keynote-props.js` | draft | A curved stainless hip flask with a knurled screw cap on a hinge strap (`flask-side`, `flask-cap`). The right and left palm frames `grip` and `gripL` hug the body. The `sideR` and `sideL` grips keep the wrist below the flask with the fingers along its height. Align `mouth` with the actor's lips when drinking. | `openSound` (default `'flask-cap'`) | `open` 0..1 (unscrewed and swung open) | `grip`, `gripL`, `sideR`, `sideL`, `center`, `mouth`, `lidEdge` |
| `floorTape` | `keynote-props.js` | draft | A line of stage tape stuck down along a path on the floor, with cross marks at stations; it is revealed from the first point as it is laid, the roll riding at its end. | `points` [[x, z]…], `width`, `color`, `marks` (indices of points), `roll` | `laid` 0..1 | `start`, `end`, `endNear` (12 cm above the end, for a pressing hand), `roll` (`end`, `endNear` and `roll` follow the laid end) |
| `cellOnWheels` | `keynote-props.js` | draft | A portable cell site: an equipment shelter on a two-axle trailer (`cow-shelter`), a generator, outriggers, a four-section lattice mast that telescopes up, three panel antennas (`cow-antenna`), guy wires and a beacon. | – | `raise` 0..1, `guys` 0..1, `beacon` 0..1 | `door`, `base`, `top` |

### The Jeep hacked on the highway

| Kind | File | Status | What it is | Options | State | Sockets |
|---|---|---|---|---|---|---|
| `car` models | `vehicles.js` | draft | `cherokee` Jeep Cherokee (KL) 2014, `prius` Toyota Prius 2010, `cascadia` Freightliner Cascadia sleeper tractor (public-domain and CC0 photos). | `interior` (a cabin to shoot from: seats, dashboard with gauges, a touch screen drawn by `drawScreen(ctx, state, w, h)`, knobs, a USB port, an OBD port, a steering wheel; models with `windows` and `cockpit`), `trailer` (a 53-foot box trailer behind a tractor), `plateStyle: 'missouri'` | `screen`, `rpm` 0..1, `speed` (mph), `fan`, `wipe`, `wash`, `cabinLight` | `wheelL`, `wheelR`, `knob`, `knobFace`, `screen`, `usb`, `usbNear`, `mirror`, `dash`, `obd`, `seat`, `seatPassenger`, `eye` |
| `usbStick` | `era-props.js` | draft | A black USB flash drive with a bare type-A plug at +X, as mailed with a recall letter. | `color` | – | `grip`, `plug`, `center` |

### The Victorian mallee (Mildura)

| Kind | File | Status | What it is | Options | State | Sockets |
|---|---|---|---|---|---|---|
| `dust` | `outback-props.js` | draft | Sand thrown up by a car: puffs drawn the old way (a small blob in four hard steps), a pure function of story time. Attach behind a wheel for a roost, at the tail for a trail. | `count`, `life`, `size`, `grow`, `velocity` (local m/s), `spread`, `gravity`, `color`, `opacity` | `on` 0..1 | `center` |
| `roadSign` | `outback-props.js` | draft | A sign panel on galvanised posts, its face drawn by the story (words exist on signs), bare metal back; face +Z. | `drawFace(ctx, w, h)`, `width`, `panelHeight`, `height` (to the panel's lower edge), `posts` | – | `face`, `top` |
| `phoneMast` | `outback-props.js` | draft | A country mobile phone tower: three-legged galvanised lattice, antenna panels, a dish, a red aviation lamp blinking on story time. | `height` | `lamp` | `top` |
| `smartphone` | `outback-props.js` | draft | A smartphone of 2012 (iPhone 5 size): black glass, aluminium band, home button; lies flat, screen up, top to -Z. | `drawScreen(ctx, name, w, h)` | `screen` (`'off'` dark), `glow` 0..1 (the screen's own light, turned down in full sun) | `grip`, `screen`, `tap`, `tapUp`, `ear`, `center` |
| `streetDirectory` | `outback-props.js` | draft | A thick paperback street directory, printed cover from the story. | `drawCover(ctx, w, h)` | – | `grip`, `center`, `top` |
| `roadMap` | `outback-props.js` | draft | A folding paper road map, four panels in an accordion. | `drawMap(ctx, w, h)` (whole sheet; the first panel is the cover), `panel` [w, l] | `open` 0..1 | `grip`, `gripL`, `gripR`, `center` |
| `waterBottle` | `outback-props.js` | draft | A 600 ml plastic water bottle, blue cap and label band, the water level inside. | – | `fill` 0..1 | `grip`, `mouth`, `center` |
| `stars` | `outback-props.js` | draft | The night sky over open country: points on a dome with a Milky Way band, additive, not fogged or tone mapped. Place with an explicit height ([x, y, z]). | `count`, `radius` (keep under the camera's far plane, 900 m), `seed` | `on` 0..1 | `center` |

## Label view

| Name | File | Status | What it is | How to use |
|---|---|---|---|---|
| `labels` | `look/labels.js` | draft | The world drawn as a semantic-segmentation label image in the Cityscapes palette (`LABEL_COLORS`): every mesh one flat unlit class colour, the sky the sky colour, glows, sprites and lines gone. Classes come from `userData.label` (actors are `person`, vehicle props `car` or `truck`, a story prop may give `label`), then from the material's photo texture (road, pavement, terrain, vegetation, building, pole, sign), otherwise `building`. Street trees carry `vegetation`. | `labels: true` (or a palette `{class: colour}`) on a `looks` cue; the next cue without it brings the picture back. Short cues make a flicker. |

## Adding or changing an entry

1. Check this catalog first; extend an existing kind (options, state) rather than making a near copy.
2. New visible things follow the art direction: a reference first, faces and surfaces from photos, few polygons, one object checked in frame against its reference and `core.js` before building the rest.
3. Register the builder in `src/story/build.js`, list it here with status `draft`, and record texture sources in `src/story/textures/SOURCES.md`.
4. Change the status only on the owner's review: `draft` → `accepted`, or back to rebuilding.

## Physical story validation

`createTimeline` and the player export call `assertStorySafety` before accepting a story. Structural door leaves and cargo shutters have mandatory barriers, including against attached props and props with decorative `skipCheck` flags. A door hinge requires a support. Validation includes authored key boundaries and bounded displacement sweeps between frames. A rejected scene reports the entity, barrier and story time.

Visible position jumps, attachment jumps and disappearances require continuous motion or a camera cut. Explicit reveals remain available for objects emerging from containers. Keys at the same timestamp are merged before interpolation. Absolute state cue times keep their authored values, including unordered cue lists, and interrupted state tweens begin at their current value.

The `push` actor action binds both hands and walking position to a rolling prop. Rolling props fit their wheel contacts to the current support geometry; supporting vehicles are placed first. `push: null` on a pose releases this binding before the actor walks away. Review the whole load, release, retreat, shutter closure and departure sequence, including the frame before and after each transition.
