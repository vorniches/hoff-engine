# NULL – revision brief

The owner reviewed the current cut. The ideas of the script are visible, but every scene is staged carelessly: cramped framing, actions that do not read, empty lots and a bare horizon outside, flat colours, sounds borrowed from other shorts. This brief says what to change. Read it with [script.md](script.md) (facts, beats) and the root `AGENTS.md`; the art direction is `engine/docs/story-art-direction.md`.

## Rules for the whole short

1. **Fewer places, more room for each.** Keep three places: the house (driveway, kerbside mailbox, kitchen), the boulevard with the red-light camera, the citation processor's back office. Keep the DMV only if it is built and lit properly; otherwise drop it and show the clearing at home.
2. **One action per beat, seen whole.** Every beat shows something change, with a visible start and end. The actor and the object of the action are in frame together, with room around them. Open a place on a wide shot, then go close. Never open on a back, a sleeve or a hand filling the frame.
3. **Vertical framing.** The subject sits in the upper or lower third; a face is visible in every beat that carries a feeling. No camera inside geometry, no frame that is half empty sky or half black asphalt.
4. **Outdoor locations are full, never empty.** No vacant lots, no bare horizon line, no ground edge in view.
   - Residential street: single-storey stucco ranch houses on both sides, driveways, low walls and fences, lawns with sprinklers, palm trees in rows, wooden utility poles with sagging wires, trash bins at the kerb, parked cars of the four existing models. Behind the roofs, a layer of more roofs and trees, then a mountain silhouette (San Gabriel range) from a CC0 photo panorama.
   - Boulevard: several lanes, crosswalks, strip malls on both sides with storefront signs (words that exist in the world), a gas station canopy, a billboard, bus bench, street lights, palms on the median, traffic in both directions. The far end of the street closes on buildings, poles and mountains, not on sky.
   - Surfaces from photo textures (grass, asphalt with patches and lane paint, stucco, roof tiles, concrete). No flat fills.
5. **Props from references, the way the cars were built.** Each new object gets a CC0 or public-domain reference and photo faces first: the USPS Grumman LLV mail truck (white, blue stripe), a kerbside mailbox on a post with a flag, a 2016–2018 phone, an adding machine with a paper roll, a screwdriver, palm trees, utility poles, the DMV hall. One object is checked in frame against its reference before the next is built.
6. **Hands.** No full-frame hand close-ups with the current mittens. Show hand actions on a medium shot; go close only on the object itself (the plate, the phone screen, the calculator tape).
7. **Sound.** Every story gets its own sound world. Remove `latch`, `hit-bright`, `chime`, `paper-slide` and `amb-workstation-fans` borrowed from other shorts; add sounds that belong to these pictures. The ambience follows the shot, not the nearest set: the camera sequence on the boulevard has boulevard traffic, not office tone. One sound per visible action, no repeated layers of the same paper sound.
8. **Review before handoff.** Export and watch the cut in motion. For each beat, write down what changed in the frame. Check every hand action in frames 0.1–0.3 s apart, run `story.check()` (no limb inside a prop), and make sure every asset loads (no `Event` errors in the console).

## Beats

| Beat | Picture | Sound |
|---|---|---|
| pick | Wide: a sunny cul-de-sac, his ranch house, the Camry in the driveway with an empty plate holder. He comes out with a flat DMV envelope and tears it open while walking, readable on the wide shot. Cut close: the plate, back side to us, pressed to the holder; a real screwdriver in his hand turns. Nobody walks through the car. | Screen door, envelope tearing, screwdriver ratchet. |
| plate | He takes his hand away; the camera swings from behind the plate to its front and NULL fills the frame. | A hit on the word. |
| joke | Low from behind the bumper: he steps back grinning and lifts his phone; insert of the phone screen with the photo of the plate. | Phone shutter. |
| quiet | Time-lapse of the driveway from one framing: the palm's shadow sweeps the concrete, newspapers pile on the step, the car leaves and comes back. House and car fill the frame, nothing cut off in the foreground. | The street bed, compressed. |
| pay | In front of the house: a street-sweeping ticket under the wiper. He takes it off; insert of the phone screen, "$63 Pay", then "PAID". No shot of his back. | Paper, tap, a short payment sound. |
| link | Wide: a dark back office of cubicles, one terminal glowing, nobody there. Push in to the screen; PLATE NULL, then OWNER, then MAILING ADDRESS fill in, RECORD SAVED. A printer beside it wakes and starts printing. | Machine hum of this room, keys, printer start. |
| mail | The mail truck pulls up to the kerbside mailbox; a hand puts in one envelope and raises the flag. He is in the doorway behind, noticing. | Truck idle, mailbox door, flag. |
| strangers | Top-down on the kitchen table: he lays out three notices side by side, each with a different car photo (pickup, Crown Victoria, minivan) and a different city header (Fresno, Oakland, Riverside). Hands do not cover the print. Short insert of his face, puzzled turning worried. | Envelopes torn, sheets laid down. |
| why | Wide of the boulevard from the sidewalk at mid height: the mast with the camera box, signals and the RED LIGHT PHOTO ENFORCED sign in the upper third. The Civic enters close, its empty front plate holder visible; the camera follows it and tilts up to the camera box on the mast. | Boulevard traffic, the Civic passing, the signal relay. |
| blank | Keep the camera's view (the Civic from above and in front, the crosswalk). Add the red signal in frame and a one-frame white flash before the black-and-white freeze with the data strip. | Flash charge, shutter and strobe, a stop hit. |
| null | Pull back from the frozen photo to his view of the printed notice in his hands. Cut to a side view of him standing by the table, reading, with the back of the sheet towards us. | Paper, a typewriter strike on "NULL". |
| every | The carrier pushes a bundle into the open mailbox. Envelopes slide over the lip, flutter down and settle on the grass in two waves. | Metal door and falling paper. |
| total | Start at the table, then cut to the tape as the printing calculator feeds the final total through its slot. | Keys, printer and paper feed. |
| dmv | Show the customer and clerk at the registration window, then cut in on the stack resting on the counter. The clerk brings the stamp down on the top notice and lifts it to reveal VOID. | Room tone and stamp impact. |
| keep | Start low behind the Camry with its NULL plate visible. The signal turns green and the car pulls away. | Signal relay and engine. |
| moral | Hold the same shot as the car passes beneath the signal and recedes between palms and storefronts into the sunset. The cash register lands on “expensive.” | Engine, boulevard ambience and cash register. |

## The sunset

The closing beats (keep, moral) switch to a sunset look (`looks`): low warm sun along the boulevard's axis, long shadows, an orange-to-violet sky from a CC0 sunset panorama (Poly Haven), the sun as an additive disc with a halo at the end of the street, palms and utility poles as silhouettes. The boulevard must be built so the sun sets at the far end of the road, between buildings and palms, not over an empty plain.
