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
| `us-street` | `locations/us-street.js` | legacy | Sun-bleached American residential street, row houses with stoops, late afternoon. Option `seed`. | Stoop anchors (`stoop.step2` seat, `stoop.front` spot); road along X. |
| `office` | `locations/office.js` | legacy (office floor), accepted (`back: 'core'` machine hall) | Open-plan office at night, two desks facing a glass wall. `back: 'servers'` puts a server room behind the glass, `'core'` the machine hall for the `core` prop. Option `hatches` (ceiling tile centres left open for `hatch` props). | `chair.hero`, `chair.colleague` (seats), `hatch1…n`; desk height `OFFICE.deskY`; `panels` = ceiling light materials. |
| `bedroom` | `locations/bedroom.js` | draft | Teenager's bedroom, mid-1980s, at night: wood floor, paneling and wallpaper, desk against the back wall, bed, nightstand, shelf with cassettes, Space Shuttle poster (NASA photo), window onto trees at night (Poly Haven), desk lamp. Light preset `room-night`. | `bedroom.chair` (seat, facing the desk); desk top support `bedroom.desk` at `BEDROOM.deskY`, z ≈ `BEDROOM.deskZ`. |
| `studio` | `locations/studio.js` | draft | Small mid-1980s software studio on a clear morning: carpet, paneling, ceiling tiles with light panels, venetian blinds that cut the sun into stripes, desks, side table for a printer, filing cabinet, cork board with paper notes, wall clock (dial from a CC0 photo), background terminal. Light preset `office-morning`. | `studio.chair` (seat), `studio.reader` (standing spot by the printer); supports `studio.desk`, `studio.side`. |
| `toy-town` | `locations/toy-town.js` | off-style | Town inside an early online world: pastel houses with tiled roofs on one street, canal and bridge, square with a fountain, lamps, trees, hills. Made for a game-screen look (orthographic side view, 16-colour palette post). | No anchors; positions in `TOWN` (`west`/`east` plazas for kiosks, `canal`, `square`, `street` half-width). |

## Props

### Era devices and desk objects (1980s)

| Kind | File | Status | Reference | Options | State | Sockets, ports |
|---|---|---|---|---|---|---|
| `homeComputer` | `retro-props.js` | draft | Commodore 64 (Evan-Amos, public domain) | – | – | `keysL`, `keysR` (typing), `base`, `top`; port `port` (back) |
| `keyboard` | `retro-props.js` | draft | IBM PC keyboard (public domain) | – | – | `keysL`, `keysR`, `base` |
| `crt` | `retro-props.js` | draft | Apple Monitor III (public domain) | `screens` (text screens, see the file), `style` `'home'`/`'green'`/`'amber'`, `size`, `feed` [w, h] pixels, `feedPalette`, `feedGain` | `screen` (name, `'feed'` live view, `'off'`), `typed`, `value`, `power`, `feedP`, `feedL`, `feedFov` or `feedOrtho`, `reveal` | `display` (centre of the glass), `top` |
| `modem` | `retro-props.js` | draft | Acoustic coupler with handset (public domain) | – | `online` | `top`; port `port` (phone line) |
| `diskDrive` | `retro-props.js` | draft | Commodore 1541 (Evan-Amos, public domain) | – | `busy` (red light) | `top`, `slot` |
| `printer` | `retro-props.js` | draft | Star LC-10 (public domain); paper ambientCG | `lines` (the printout, `'bold'`, `'bar:<f>'`), `length` | `printed` 0..1, `printing` | `paper`, `top` |
| `wallJack` | `retro-props.js` | draft | – (plastic photo texture) | `color` | – | `center`; port `port` |
| `mug` | `retro-props.js` | draft | – (glazed plaster texture) | `color` | – | `handle`, `center` |
| `laptop` | `props.js` | legacy | – | `screens` | `screen`, `typed`, `open` | `keysL`, `keysR`, `base`, `side`; port `port` |
| `phone` | `props.js` | legacy | – | `scale` | – | `grip`; port `port` |
| `cable` | `props.js` | legacy | – | `radius`, `color`, `pulse`, `sound` (`null` for silent) | `from`, `to` (ports), `packet` 0..1 | – |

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
| `monkey` | `monkey.js` | accepted (follows `textures/reference-ape.png`) | `tint`, `skin`, `hands`, `scale`, `seed` | `hang`, `type`, `reach`, `hold`, `toss`, `grin`, `look`, `cheer`, `peek`, `glow` | hands, `head` |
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
