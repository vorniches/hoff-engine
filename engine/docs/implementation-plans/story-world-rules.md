# Story world rules: a world that cannot produce the defects

Status: in progress. The reference episode passes its six interference cases. Catalog, holder and motion rules are under implementation. The export check remains active.

Parent: [Story mode](story-mode.md). Requirements: [Story engine requirements](../story-engine-requirements.md) (the owner's claims; every section there maps to a rule below).

## Intended result

The story world does not allow a defect to happen. A person cannot walk through a closed door, a hand cannot pass through a desk or through another arm, an item cannot appear, vanish, grow out of nothing or jump. This holds because the engine's rules and motion solving make those states unreachable, not because a check rejects them after the fact.

The target for every new short is the baseline of the requirements document: a short built from an approved script is correct on the first build, everything on screen works under these rules, and the owner records the voice over it without changing anything on screen.

Checks remain only as tests of the engine itself: they prove that a rule holds for every story. The preview loads and plays without any validation pass, because a story that breaks the rules cannot be built.

Principle of the work: first make one action that the engine performs on its own, then extend its rules to every new scene.

## Why the current approach fails

The story engine is a keyframe evaluator. A story states positions, attachments and visibility, and the engine executes them literally. The verbs allow a defect to be expressed: `place` moves an item anywhere, `hide` removes it from view, `attach` binds it to a host with no hand carrying it, `walk` goes in a straight line through whatever stands between. Defects were then "fixed" by adding detectors (`check.js`, `contacts.js`, `safety.js`). That is the failure named in requirement 8: a passing check is not a fix, and the same defects return in the next short.

Evidence from the current working tree (December 2026):

| Observation | Consequence |
| --- | --- |
| A prop builder returns a mesh tree, named `sockets`, optional `palmOrientations` / `gripCurl` and an `update(state)` that animates its look. There is no solid shape, no role and no mass. | Props take no part in the world's physics. The catalog records how an item looks and its review state, not how it behaves. |
| About 100 prop builders; 71 of them return `skipCheck: true`. | Most props are excluded even from the after-the-fact checks. |
| Six meshes in the whole prop library are marked as a support; 34 grip orientations exist; 3 props declare barriers. | Items cannot rest on most props, most props have no defined grip, almost nothing blocks movement. |
| `createPaperStack` grows from zero height (`grow`); toy props blink out of existence (`vanishing`); the Octane's blanket rises out of the floor (`wrap`). | Requirement 3 defects are built into the props themselves. |
| Before step 1, `assertStorySafety` (`src/story/safety.js`) ran synchronously inside `createTimeline` on every story load. On `toy-story-2` it took 10.5 s of a 10.8 s build in headless Chrome, almost all of it in `transitionIssues`, which evaluates the full scene twice per key time. It has since been removed from the load path; it still runs at export. | The preview froze on every load, including the recording page on reload. A detector on the load path blocked the owner's work without making any defect impossible. |

## Rules

### 1. Every prop and location has a physical definition

A prop kind or location is not registered without:

- a solid shape used for collision, with explicit openings for containers and doorways;
- a role: support, container, door or barrier, carryable item, light source, fixed scenery (one or several);
- for a carryable item, its grips: palm position and orientation, finger closure, approach side;
- for a container, its interior and its opening;
- for a door, its leaf, hinge and passage;
- for a location, the same for its built-in furniture and fixtures (desks, counters, chairs, shelves, doors, walls, steps), so that a room is as solid as the props placed in it.

`skipCheck` is removed. There is no way to declare a visible prop exempt from the world. A prop or location added later for a new story comes with its full definition, or it is not registered.

### 2. Every item always has a holder

The model keeps two things apart: where an item is (its holder) and what touches it (contacts). The holder is always exactly one: a hand, a support surface, a container, or a housing the item is fixed in (a battery in a phone). Contacts may be several: during a handover both hands touch the phone, and one person may hold a box with both hands. The holder answers one question unambiguously: what the item follows when the people or things around it move.

A change of holder happens only through an action in which a hand visibly carries the item: take, put down, hand over, take out, put in, release from a housing. A visible item cannot appear, vanish, grow out of nothing or jump. A hidden relocation is allowed only across a camera cut.

Handover rule: the giver keeps holding the item until the receiver's fingers have taken it. If the receiver is out of reach, the receiver walks closer first. If the receiver's hand is busy, the item stays with the giver. A handover never completes because a time has arrived; it completes because the grip happened.

Prop states that fake appearance (`grow`, `vanishing`, a blanket rising from the floor) are replaced by items that are carried in, unfolded or put on by a hand.

### 3. Motion is solved against the world

Movement is computed so that it respects solids, instead of being checked afterwards:

- Walking follows a route around obstacles and through openings; a person opens a door before passing through it. The navigation in `src/engine/simulation/` is the starting point.
- Arms reach around bodies, furniture and the other arm; a hand that rests on something rests on its surface; the elbow stays on its natural side. `arm-clearance.js` is the existing example of a rule of this kind (it raises a hand onto a desk instead of reporting it inside the desk).
- Speed is human: the duration of a movement follows from its distance and the body part, not from the story's timing. A story that asks for less time gets the human duration or fails to build with a clear message.
- Joints start and stop at staggered times, and the torso takes part in arm movements.
- A supporting foot stays planted in world space while the body is on it (see M-STANCE in [story visual coherence](story-visual-coherence.md)).

### 4. The story language cannot express a defect

A story says what happens ("she takes the phone out of the envelope and raises it to her ear"); the engine derives trajectories, grips and the order of movements. Free coordinates for held items and show/hide commands for visible items are not part of the story language.

Every path by which a story changes the world is closed, not only the verbs. Today a story can also add raw `tracks`, mutate the world in `setup` and mutate it again on every frame in `effects`. A new story gives only the initial layout, the characters' intentions and the camera staging. Every change of physical state after the scene starts goes through world actions. Low-level keyframes stay internal to the engine.

### 5. Camera, light and people follow rules too

- A shot is built from what it must show: the subject of the shot stays visible for its whole length, bodies and hands do not enter the camera volume or cover the subject, and a close-up keeps the object recognizable.
- Only an item with the light-source role emits light. Paper, banknotes and documents respond to the scene's light; a screen is bright but readable.
- Every person on screen has a background activity that follows their role (an operator handles phones on the belt, a clerk hands over the box). Nobody is frozen, and the frame is never static while the voice runs.

### 6. Checks are engine tests, not a load step

Each rule has unit and browser tests that try to break it (adversarial stories: walking into a closed door, handing over through a table, an item asked to vanish in view). A test that finds a defect leads to a fix of the rule in the engine, never to a staging change in one story. No validation runs when a story is opened.

### 7. The preview opens immediately

Building a story performs no whole-story sweep. The recording server and the dev server open a story without a blocking pass.

## Order of work

1. **Unblock the preview.** Done for the load path: `assertStorySafety` no longer runs in `createTimeline` (`build.js`); its cases run as engine tests. The export check stays until the rule that gives the same guarantee replaces it, one guarantee at a time. Load time is measured on stories that use the `approach` solver too, since that solver also runs at build.
2. **One reference episode.** Before any catalog work, make one new scene work on world rules end to end: a seller takes a phone out of an envelope through its opening, hands it to a buyer, and the buyer raises it to the ear. Envelope, phone, table, two people. The episode passes only when it survives interference:
   - the buyer is placed farther away and walks closer before the handover;
   - the buyer's receiving hand is busy and the phone stays with the seller;
   - the table is moved and the action still plays;
   - the camera is moved and the phone's world position does not change;
   - a seek straight into the middle of the handover gives the same hands and phone as continuous playback;
   - from the original camera angle of the `bochum-1100` defect, the envelope's edge, the fingers and the phone coming out are visible.

   This episode decides what data the engine actually needs from items (inner volume and opening of a container, grip positions, busy hands, reach distance, the ear position). The general contract in step 3 is fixed only after it works.
3. **Prop and location contract.** Define the physical definition (rule 1) and make the registry reject a prop kind or location without it. Migrate every prop and location in [the catalog](../story-catalog.md), since new stories reuse them; record each one's role and grips there.
4. **Holders.** Implement the holder model (rule 2) in the timeline; replace `place`, `hide` and host-only `attach` for visible items with carrying actions; replace `grow`, `vanishing` and similar faked states.
5. **Solved motion.** Routing and doors, arm solving around solids, human speed limits, staggered joints, planted feet (rule 3).
6. **Story language.** Restrict the public verbs to what rule 4 allows; close raw `tracks`, `setup` and `effects` as ways to change physical state; move raw keyframes behind the engine.
7. **Camera, light, people.** Rule 5.

Each step ends when its rules hold in the engine tests, including adversarial cases that reproduce each defect from the requirements document.

Published shorts in `shorts/stories/` are not rebuilt or migrated. The rules apply to every new story in full: all of them, for every prop and location it uses.

## Preserved behavior

- Exact story timing, voice alignment and voice warp, contact sound synchronization, monitor feeds, the frame and export path.
- Time-pure evaluation: play, seek, reverse seek and export reconstruct the same state.
- Faces, mitten hands, the accepted chimp and machine core, and the art direction.
- The recording server on port 5180 is never stopped or restarted by this work.

## Requirement traceability

| ID | Owner requirement | Rule | Verification | Status |
| --- | --- | --- | --- | --- |
| W-EPISODE | 2, 3, 4, 5 | 2, 3 | The reference episode of step 2 passes every interference case listed there | Verified in `tests/browser/story-world-rules.spec.js` |
| W-PROPS | 2, 3, 4 | 1 | Registry rejects a prop kind or location without a solid, role and (for carryables) grips; every catalog entry carries its definition; no `skipCheck` remains in the source | Catalog construction tested. Fixture and support behavior under review |
| W-HOLDER | 3, 4 | 2 | Adversarial stories that ask an item to appear, vanish, grow or jump in view do not build; handover, take-out and put-in show the carrying hand; a receiver out of reach walks closer and takes the item; a receiver whose hand stays busy does not take it, and the item stays with the giver | Partial. Grip transfer, containment, insertion, housing and occupied hands tested |
| W-WALK | 2 | 3 | A walk into a closed door opens it or routes around; a walk through a person or furniture routes around | Partial. Table detour, doorway and occupied opening arc tested |
| W-ARMS | 1, 2 | 3 | Reaches across a desk, past the other arm and to the ear keep the elbow side and stay outside every solid in every frame | Partial. Two-pad grip and ear contact tested |
| W-SPEED | 1 | 3 | A story asking for a faster-than-human movement gets the human duration or a build error | Partial. Distance-based durations and staggered grip acquisition implemented |
| W-FEET | 1 | 3 | Sole world position is constant across every support interval (moxie regression interval included) | Walking detour and Moxie street interval verified in `tests/unit/story-walk-space.test.js` |
| W-LANGUAGE | 3, 8 | 4 | Public story verbs offer no free placement or show/hide for visible items; raw `tracks`, `setup` and `effects` cannot change physical state after the scene starts | Planned |
| W-CAMERA | 5 | 5 | The shot's event is visible, not only its object's box: for a take-out, the container's edge, the fingers and the item coming out are unoccluded in the frame; no body inside the camera's near volume | Partial. Original envelope extraction sightline tested |
| W-LIGHT | 6 | 5 | Only light-source props use emissive or additive materials | Planned |
| W-ALIVE | 7 | 5 | The work is done with its items, not mimed: an operator takes the phone that arrived on the belt and passes it on; a clerk hands over the box; no empty-handed motion counts as work | Planned |
| W-LOAD | – | 6, 7 | Story build time without any validation pass, measured also on stories with `approach`; recording page opens without a freeze | Partial: load-path validation removed |
| W-DEFECTS | 8 | all | Every defect in the requirements document is reproduced as an adversarial engine test and cannot be produced | Planned |
| W-NEW-SHORT | baseline | all | The first new short built after the plan is correct on its first build: the owner records the voice and changes nothing on screen | Planned |

## Definition of done

The reference episode passes every interference case. Every rule is enforced by the engine's construction and motion solving, and has adversarial tests. No prop is exempt from the world. No story can express a defect from the requirements document. The preview opens without a validation pass. Every prop and location in the catalog carries its physical definition. The first new short built on these rules is correct on its first build: the owner reviews it, records the voice and changes nothing on screen.
