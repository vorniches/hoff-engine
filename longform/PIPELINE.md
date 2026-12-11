# Long-form episode production

Use one folder per episode under `longform/`. Keep its brief, research, script, edit plan and production materials together so the host and editor can work from the same sources. The channel is in English. Write all production documents, scripts, narration and on-screen explanations in English. Preserve source documents in their original language.

The production order is topic and questions, evidence, complete spoken script, read-through and revisions, JSON edit plan, recording, assembly, then browser review. Use the shared studio and review pages for every episode. Keep custom research, scripts and inserts in the episode folder. Keep reusable channel media in `channel/`.

Follow the host's instruction for the current stage. A request to discuss a passage or explain a shot calls for an answer in chat. When the host asks for an edit, carry it into the relevant artifact. Read the host's latest wording before editing and preserve their choices in the script, prompter and cut.

## 1. Define the topic

The host sets the subject, the questions the episode should answer and the angle or constraints that matter. For the XZ episode, the starting point is a slow SSH login. The questions concern how Jia Tan gained trust, what the backdoor allowed and what the surviving evidence tells us about its operators.

## 2. Gather the evidence

Collect the findings in the episode folder. Keep source URLs and local copies of available documents in a research subfolder. For each finding, identify the passage, message, measurement or figure that supports it. For a theory about motive or authorship, record who proposed it and what evidence they cited. Keep open questions visible for the writer.

When the host supplies a video, review its full contents before comparing it with the script. Read the complete transcript for spoken claims and inspect the actual picture at the relevant timecodes for demonstrations. Record the video URL, timestamp, what the speaker says or shows, and which passage it adds to or corrects. If part of the recording or transcript is inaccessible, state exactly what you reviewed and limit the comparison to that material.

For investigative passages, distinguish observed events, demonstrated capabilities, proposed motives and attribution. Explain what led a named researcher to compare groups or techniques and how far that evidence goes. A demonstration of access establishes a capability. A claim about who used it or what they wanted needs evidence of its own.

## 3. Write and review the full script

Open with about a minute of narration that introduces the situation, shows what is at stake and raises the questions the investigation will follow. Close the opening with “Let's find out.” The edit places the channel title sequence here. Resume the host recording with the first line of the main story.

Apply the [project rule for introducing people](../AGENTS.md) at the first spoken mention, including in the opening. During read-through, ask whether the listener can say who the person is, what they are known for and why their background matters here. For instance, identify Andres Freund as a Microsoft engineer on the PostgreSQL core team, then connect his performance work to the benchmark that led him to investigate the SSH delay. For a name known only from correspondence, describe what the sender wrote and keep their identity open. Use familiar public figures' names directly. Assume familiarity with common tools and terms such as PostgreSQL, SSH and Git. Explain the specific technical relationship that makes an event possible.

Write the complete spoken story, from the opening through the ending. Place source references beside the claims they support, including links to the local documents when available. Read the script aloud and revise it for accuracy, clarity, pacing and the host's delivery. Once the wording is settled, prepare a clean reading copy from that version, with the research notes omitted.

Make the opening work as a short account of the incident that leaves the central questions alive. Pay off those questions in the body as the evidence appears. Read names and causal explanations aloud. The listener should understand why this person noticed the anomaly, or why this component mattered before login. Give the audience credit for common programming vocabulary. Preserve the host's voice and use personal reactions only when the host has expressed them.

Keep the episode title in the first heading of `script.md`. The studio strips inline research links for the reading view. After an approved change, check the selected episode in the prompter against the current script. Preserve the snapshot saved with an earlier take as a record of what was on screen during recording.

## 4. Turn the reviewed script into a JSON edit plan

Show documentary evidence in its original form. For a typical document insert, punch in on the full-frame camera shot and reframe the host to the left third. Keep the room visible behind a large, readable crop of the source over the right side of the picture. Use the full frame for a large detail, a scroll through a source, footage, or an animation.

The editor or editing agent divides the script into passages and plans what the viewer hears and sees during each one. For each passage, identify the spoken cue, whether the host appears on camera or continues in voice-over, what appears on screen, and which words cue the transition. Reference the source file for each insert. When an asset still needs work, describe what to find or make, including any animation to source or build in Hoff.

For example, the host can introduce Freund's two measurements on camera. As the host reads the results, cut to the corresponding lines of the original email and carry the same voice across the cut. For the later explanation of access before login, a diagram can follow the narration through the software dependencies. At this stage, spoken phrases anchor the cuts. The recorded delivery will supply their timecodes.

### Centered close-ups for emphasis

The planning agent selects a centered close-up when the host delivers a conclusion, a turning point or a question that changes how the viewer understands the story. In the JSON shot entry, set `mode` to `host_close_center`, quote the phrase in `cue` and use `picture` to say what the viewer should grasp at that moment. Let the meaning of the line determine the cut. The ordinary host shot can carry a whole paragraph. When the viewer needs to read a source or follow a diagram during the line, keep that evidence visible.

During assembly, match the cue by meaning to the selected take's timed transcript, allowing for the host's rephrasing. At the start of the spoken phrase, cut to a tighter crop of the same camera original with the host centered. Keep the microphone track continuous. Hold the close-up through the thought and its closing pause, then move to the next planned shot as the next thought begins. If the host skipped the thought, skip the close-up. During browser review, listen across the cut and check that the change in framing lands on the words that carry the emphasis.

### Choosing and framing evidence

Start with the exact spoken claim. Find the part of the original that lets a viewer check it. For a letter that may be its sender, date and one sentence. For a measurement it may be two values that need to be visible together. For a reported test it may be one line of output. Keep enough of the original heading, byline, layout or surrounding text for the viewer to tell whose evidence they are seeing. Use the voice to supply context where it helps. A newly typeset quotation loses that visual provenance.

Use the camera original for the punch-in. The host and the insert share a continuous room background. Fit the crop to the material and give its decisive lines space. Time its arrival to the phrase that gives the viewer a reason to look. Highlight the relevant line when it helps the eye find it. Hold until the viewer can read it at ordinary player size, then return to the host when the point is complete. Stay on the host when the delivery carries the passage by itself.

Use full screen when the viewer needs to follow movement in footage, read a large detail, follow a scroll or see a mechanism unfold. For a technical explanation, a character-free diagram can advance with the spoken steps. For a single result in another creator's video, isolate the result and retain its source and timestamp in the plan. A frozen presenter and an expanse of unused terminal take attention away from the result.

Two examples from XZ illustrate the selection:

- When the host says who signed the affected releases, show enough of the project statement to identify its author, XZ maintainer Lasse Collin, and read the sentence attributing those signatures to Jia Tan. The CVE number alone gives the viewer no author or signing evidence.
- On “It says root,” enlarge the source demonstration's `uid=0(root)` output beside the host. Attribute it as a demonstration. The frame establishes what that demonstration reported. Historical use against a particular server would require a separate source.

## 5. Record the host

Run `npm run longform` from the repository root and open [Longform studio](http://127.0.0.1:5184). The studio discovers episode folders containing `script.md`. To group consecutive spoken paragraphs by edit block, set `scriptParagraphs` on each entry in the edit plan's `sequence`. The counts must cover the whole script. The default is one reading block per paragraph.

Select the episode, enable the microphone, select the input and check the meter. Space toggles scrolling, the left and right arrows change blocks, R starts another take of the current block, and K marks a take to keep. Choose Stop & save before closing the page. Audio, the recording's script snapshot and the timestamped take log are saved together under the episode's `recordings/` folder.

Every paragraph in the prompter is editable in place, like a beat's text in the shorts player. Click into it and type; the change is saved into the episode's `script.md` shortly after typing stops, with the paragraph's research links and the rest of the file left as they are. Enter is ignored so a paragraph stays one paragraph, and Escape leaves the text. If `script.md` was changed on disk since the page loaded, the save is refused and the episode reloads. An edit made during a recording is also written to the take log as an `edit` event, so the snapshot plus the log show what was on screen.

Use the clean script for a continuous read or a series of long takes. Record the host on an iPhone in Cinematic mode and record the main narration separately with the BOYA microphone on the Mac. Shoot in 4K: the edit punches in by 1.4× beside cards and 1.55× for close-ups, and a 1080p original turns soft at those crops. Lock white balance and exposure for the whole session (the stock Camera app drifts; an app such as Blackmagic Camera can lock both) and light the face with a key light so the coloured lamps stay accents. Keep the iPhone's reference audio. After starting both devices, clap once to give the editor a shared sync point. A take can span several planned cutaways.

Place the laptop under the camera and adjust the reading size, column width and scroll speed from the recording position. Group paragraphs into long blocks that work as spoken thoughts. The host may change phrasing during delivery. Match the edit to the words actually spoken and check any change that affects a factual claim.

When the phone runs for the whole session and the microphone stops between takes, clap after each microphone start, before speaking. On handoff, check the expected take count against the saved folders, play the audio and identify the block or blocks covered. For XZ the host supplied one continuous camera file and expected 17 microphone takes. Derive the count for each new episode from its own session.

## 6. Assemble and review the episode

Hand the editing agent the reviewed script, JSON plan, camera footage, BOYA recordings and insert materials. Sync the recordings, select takes and assemble the spoken story first. Use the actual delivery to time the cuts between the host, documents and animations. Complete the planned inserts, choose and mix the background music under the voice, and add transitions where the story calls for them. Watch the assembled episode through to check the flow, audio sync and whether viewers have time to read each document and follow each explanation.

### Assembly command

`npm run longform:cut <episode>` renders `review/rough-cut.mp4` (1920×1080, 30 fps) from the cut list `review/rough-cut-edl.json` and writes the resulting timeline back into it for the review page's chapters. Work files go to `review/build/` and are reused while their inputs stay the same, so a change to one block re-renders only that block. `--only <block,block>` renders just those camera blocks into `review/build/part-NN.mp4` for a quick look, without sound or the full cut. The channel's editing style lives in [edit/style.mjs](edit/style.mjs). An episode overrides any part of it through `style` in its cut list. After a new recording setup, set at least `grade` (colour for the room and lights) and `framing.host` (where the host's face sits in the camera original, 0..1); the card and close-up framings are computed from it. A block's cache key covers its cut entry, camera moves, graph and the look of its cards, so changing the style or a card re-renders exactly the blocks it affects. If a change does not show up in the cut, delete the block's `review/build/part-NN.mp4.key` rather than trusting the old render.

The cut list holds the camera file, the music beds and one entry per block: microphone file and in-point, camera in-point, duration and its shots. Shot times are seconds from the start of that block's microphone file. A shot is one of:

- `{"as": "card", "show": "times", "from": …, "to": …}` – an evidence card beside the host. The image is `inserts/review/<show>.png` (or `image`), a source excerpt on a transparent canvas. The editor crops it to its visible pixels and scales it into the card area (about half the frame). Capture excerpts from the original page at 2× device scale so the text stays sharp after scaling. The XZ excerpts are 1280×720 retypeset crops and look soft; replace them with 2× captures of the sources.
- `{"as": "full", "page": "inserts/ssh.html", "step": 2, …}` – a full-screen animated page. Consecutive shots of the same page play as one insert, also across a block boundary, and `step` marks the spoken cue at which the page advances. A page draws itself as a pure function of time through `window.seek(seconds, steps)`.
- `{"as": "full", "video": "inserts/footage/clip.mp4", "in": 12.4, "crop": [x, y, w, h], …}` – full-screen footage from `in` seconds, optionally cropped to a region (fractions of the frame). `image` works the same way for a still.
- `{"as": "close", …}` – a centred close-up for emphasis.

### Editing style

The picture is never a slideshow. Every insert arrives and leaves in motion, and the host shot keeps moving too:

- **Host shot.** The camera original is graded for the room (the current grade removes the magenta cast of the purple lamps and keeps the lamps' colour). Consecutive blocks alternate between two framings, so a jump between takes reads as a cut. Every hold creeps slowly inward.
- **Evidence card.** The camera punches in and moves the host to the left third. Just before the move ends, the card flies in from the right, overshoots and settles at a slight angle, its edge next to the host receding, with a light shadow. The host set this look: a small angle (8°) turned away from the host, no light sweep across the card and no heavy shadow. On exit it flies off to the right and the camera returns. Cards that follow each other closely swap while the camera stays in.
- **Close-up.** A fast push into the centred framing; the cut back to the ordinary shot is a hard cut.
- **Full-screen insert.** The camera zooms through towards the screen, the insert lands zoomed in and settles, then pushes slowly while it holds. It leaves the same way, and the host shot settles back out of a zoom. Fast moves carry a two-frame smear, and the biggest moves add a brief defocus at their fastest point.
- **Sound.** Every move has its transition sound, peak-aligned to the end of the move or to the cut: a soft whoosh for punch-ins, a swish when a card lands and a lighter one when it leaves, a quick push for close-ups and a deeper whoosh through full-screen inserts. The channel's sounds and their credits are in [channel/sounds](channel/sounds/index.json). Add new CC0 sounds there with their source.

Footage is essential. Historical clips, news reports, conference talks, demonstrations from other creators and relevant B-roll make an episode more varied and more interesting, and they carry the run time. Plan footage wherever the story has a real place, event or person that was filmed, and prefer moving pictures to a still of the same thing. Download clips into `inserts/footage/` with their URL and timestamp recorded in the edit plan (`yt-dlp --download-sections "*7:55-8:25" <url>`; keep yt-dlp current, since older releases fail on YouTube). Full-screen inserts should be footage or animated pages. A still shown full screen needs its own motion: a scroll, a highlight drawn as the line is read, or a move across its detail.

### Sound in the review copy

The review copy carries the final sound treatment, so the host hears the episode close to how it will publish. The voice goes through the shorts chain ([mix.js](../shorts/scripts/lib/mix.js): rumble filter, noise reduction, compression) with de-essing and a little presence added (`voiceExtra` in the style). Transition sounds duck lightly under the voice, the score ducks more, and the whole mix is brought to -14 LUFS with true peak at or below -1 dBTP. The takes are levelled to a common working loudness before the chain.

Keep the microphone input below full scale. The XZ takes peak well above 0 dBFS, which means the input gain on the Mac is set too high. Set the macOS input level so that loud speech peaks around -6 dBFS on the studio meter.

### Music

`music` in the cut list places the score: `{"source": "longform/channel/music/space-arp.mp3", "from": "freund", "to": "test-key", "start": 0}` plays a bed from the start of one block to the end of another (seconds also work), looping if needed, with a fade at both ends. The bed sits at `bedLufs` before ducking; `lufs` overrides it per bed. Change the bed at the turns of the story so the score follows its acts. The channel's tracks and their credits are in [channel/music](channel/music/index.json). Add CC0 tracks there with their source and a line on their character. The intro and outro cues come from the edit plan's `channel_intro` and `channel_outro` assets.

The cold open before the channel intro builds tension into it. The host's choice for it is a pulse, one synth note repeated in sixteenths, not an ambient pad. [make-pulse.py](channel/music/make-pulse.py) generates it as `pulse-build.mp3`: it starts already audible, its filter opens to the very end, and it ends at full intensity with no fade. Line its end up with the cut through `start` (track length minus the opening's length) and give the bed `"fadeIn": 0.4, "fadeOut": 0.06` so it stops dead as the intro music takes over. The whoosh on that cut is trimmed `tail` seconds after its peak (`sounds.intro` in the style) so it hands over to the intro music instead of ringing on under it.

### Browser review

Run `npm run longform:review` and open [Longform review](http://127.0.0.1:5185/review/). The first review copy is the assembled picture, rendered inserts and mixed audio in `review/rough-cut.mp4` inside the episode folder. The page also plays the individual recorded blocks. For a continuous iPhone recording and separately stopped microphone takes, match each clap to the camera reference track in recording order and verify lip sync near the end of each take.

Use the BOYA track across camera cuts, document overlays and animations. Use the phone track to locate each clap, confirm the waveform match against speech, and trim the sync cue out of the story. Set each microphone in-point after the clap's ring has decayed, not on the clap itself: check the level envelope of the first half second, because a clap tail at the start of a block is audible and drives the final limiter. Shift the camera in-point by the same amount and shorten the duration to match. Keep source media intact. Record the chosen microphone and camera in-points, durations, timeline positions and insert ranges in `review/rough-cut-edl.json`. Label the time origin for each set of ranges so the cut can be revised against the original recordings.

Before handing a cut over, check frames taken from `review/rough-cut.mp4` itself, not from intermediate renders or a test page, at every kind of move: card in and out, close-up, zoom-through into and out of a full-screen insert, intro and outro. Seek frames with output-side seeking (`ffmpeg -i rough-cut.mp4 -ss …`) or a frame select; input-side seeking on these files can land on the wrong frame. Compare the loudness of the intro, the outro and a speech passage with `ebur128` and report the numbers.

Review the assembled MP4 in the browser with sound at normal size and playback speed. At each insert, check whether you can tell what it is, who produced it, and which spoken claim the visible detail supports before it disappears. Check the first and last spoken words at cuts, lip sync, cue timing, text legibility and the outro voice in the actual mix. Provide the episode-specific review link using `/review/?episode=<episode-id>`. Distinguish missing media or provisional audio from completed work. If the background score is pending, deliver the requested rough cut with the available tracks.

### Channel intro and outro

After “Let's find out,” insert the reusable intro picture and its sound cue. The shot travels down the sunset boulevard from the [channel banner](../shorts/stories/channel-banner/story.js), rises above the rooftops, then tips back almost straight up, about 80°, into the evening sky. The episode title from the heading in its script settles into the sky. Frame the street on its own, without the monitor avatar. Keep the clean picture and title overlay separate so each new episode can use the same camera move.

`npm run longform:channel intro <episode>` (or `outro`) exports the pass through the story player, fills the sky with a gradient and stars that scroll with the camera's tilt (the scene renders black overhead), sets the title layer in Bedstead and writes `picture.mp4`, `title.ass` and `intro.mp4` (or `outro.mp4`) under `channel/`. `--keep-picture` reuses the exported pass when only the title changes. A rising whoosh marks the cut into the intro, and a riser peaks as the title appears.

After the host's final story line, glide slowly just above the rooftops, looking down the same sunset boulevard at a slight angle. Gently dim the street image so “Thanks for watching” reads clearly. Keep the lettering fixed and leave a quiet area of sky for future YouTube end-screen recommendations. The sky can stand on its own until there are more videos to suggest.

Record the channel sign-off once as a separate clean voice track. Keep the picture, text overlay, ambience or music, and voice separate for the final mix. Approved recording copy: “Thanks for watching. If you enjoyed this video, consider subscribing so you can catch the next one. See you there.”

Keep these inserts in the edit plan as shots attached to the closing cues of the opening and final blocks. The teleprompter carries the episode narration. Record the reusable voice separately when preparing the channel assets.


Use the RNDTV Bedstead faces supplied in [channel/fonts](channel/fonts/) for the channel lettering. Keep the clean pictures, title layers and playable intro and outro available separately so the host can review either pass. Take the next episode's title from its own script.

For the XZ cut, the host chose the opening ten seconds of `automation.mp3` with a fade at the end. The outro uses a different passage of the same track. Its current cue and fade are recorded in the [episode edit plan](xz-backdoor/edit-plan.json). Treat these as episode music choices. Bring the score under speech and verify the sign-off is audible over it.

**XZ handoff detail.** The delivered `channel/outro/voice.m4a` decodes to digital silence. Keep the approved sign-off copy above and mark its audio as pending until an audible recording is available. The file's presence and duration alone cannot verify a voice recording.
