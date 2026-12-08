# Long-form episode production

Use one folder per episode under `longform/`. Keep its brief, research, script, edit plan and production materials together so the host and editor can work from the same sources. The channel is in English. Write all production documents, scripts, narration and on-screen explanations in English. Preserve source documents in their original language.

## 1. Define the topic

The host sets the subject, the questions the episode should answer and the angle or constraints that matter. For the XZ episode, the starting point is a slow SSH login. The questions concern how Jia Tan gained trust, what the backdoor allowed and what the surviving evidence tells us about its operators.

## 2. Gather the evidence

Collect the findings in the episode folder. Keep source URLs and local copies of available documents in a research subfolder. For each finding, identify the passage, message, measurement or figure that supports it. For a theory about motive or authorship, record who proposed it and what evidence they cited. Keep open questions visible for the writer.

## 3. Write and review the full script

Open with about a minute of narration that introduces the situation, shows what is at stake and raises the questions the investigation will follow. Close the opening with “Let's find out.” The edit places the channel title sequence here. Resume the host recording with the first line of the main story.

Apply the [project rule for introducing people](../AGENTS.md) at the first spoken mention, including in the opening. During read-through, ask whether the listener can say who the person is, what they are known for and why their background matters here. For instance, identify Andres Freund as a Microsoft engineer on the PostgreSQL core team, then connect his performance work to the benchmark that led him to investigate the SSH delay. For a name known only from correspondence, describe what the sender wrote and keep their identity open. Use familiar public figures' names directly. Assume familiarity with common tools and terms such as PostgreSQL, SSH and Git. Explain the specific technical relationship that makes an event possible.

Write the complete spoken story, from the opening through the ending. Place source references beside the claims they support, including links to the local documents when available. Read the script aloud and revise it for accuracy, clarity, pacing and the host's delivery. Once the wording is settled, prepare a clean reading copy from that version, with the research notes omitted.

## 4. Turn the reviewed script into a JSON edit plan

The editor or editing agent divides the script into passages and plans what the viewer hears and sees during each one. For each passage, identify the spoken cue, whether the host appears on camera or continues in voice-over, what appears on screen, and which words cue the transition. Reference the source file for each insert. When an asset still needs work, describe what to find or make, including any animation to source or build in Hoff.

For example, the host can introduce Freund's two measurements on camera. As the host reads the results, cut to the corresponding lines of the original email and carry the same voice across the cut. For the later explanation of access before login, a diagram can follow the narration through the software dependencies. At this stage, spoken phrases anchor the cuts. The recorded delivery will supply their timecodes.

## 5. Record the host

Run `npm run longform` from the repository root and open [Longform studio](http://127.0.0.1:5184). The studio discovers episode folders containing `script.md`. To group consecutive spoken paragraphs by edit block, set `scriptParagraphs` on each entry in the edit plan's `sequence`. The counts must cover the whole script. The default is one reading block per paragraph.

Select the episode, enable the microphone, select the input and check the meter. Space toggles scrolling, the left and right arrows change blocks, R starts another take of the current block, and K marks a take to keep. Choose Stop & save before closing the page. Audio, the recording's script snapshot and the timestamped take log are saved together under the episode's `recordings/` folder.

Use the clean script for a continuous read or a series of long takes. Record the host on an iPhone in Cinematic mode and record the main narration separately with the BOYA microphone on the Mac. Keep the iPhone's reference audio. After starting both devices, clap once to give the editor a shared sync point. A take can span several planned cutaways.

## 6. Assemble and review the episode

Hand the editing agent the reviewed script, JSON plan, camera footage, BOYA recordings and insert materials. Sync the recordings, select takes and assemble the spoken story first. Use the actual delivery to time the cuts between the host, documents and animations. Complete the planned inserts, choose and mix the background music under the voice, and add transitions where the story calls for them. Watch the assembled episode through to check the flow, audio sync and whether viewers have time to read each document and follow each explanation.

### Browser review

Run `npm run longform:review` and open [Longform review](http://127.0.0.1:5185/review/). The first review copy is the assembled picture, rendered inserts and mixed audio in `review/rough-cut.mp4` inside the episode folder. The page also plays the individual recorded blocks. For a continuous iPhone recording and separately stopped microphone takes, match each clap to the camera reference track in recording order and verify lip sync near the end of each take.

### Channel intro and outro

After “Let's find out,” insert the reusable intro picture and its sound cue. The proposed shot travels down the sunset boulevard from the [channel banner](../shorts/stories/channel-banner/story.js), then rises above the street. Frame the street on its own, without the monitor avatar. As the skyline opens up, reveal the episode title from the heading in its script. Keep the clean picture and title overlay separate so each new episode can use the same camera move.

After the host's final story line, glide slowly just above the rooftops, looking down the same sunset boulevard at a slight angle. Gently dim the street image so “Thanks for watching” reads clearly. Keep the lettering fixed and leave a quiet area of sky for future YouTube end-screen recommendations. The sky can stand on its own until there are more videos to suggest.

Record the channel sign-off once as a separate clean voice track. Keep the picture, text overlay, ambience or music, and voice separate for the final mix. Approved recording copy: “Thanks for watching. If you enjoyed this video, consider subscribing so you can catch the next one. See you there.”

Keep these inserts in the edit plan as shots attached to the closing cues of the opening and final blocks. The teleprompter carries the episode narration. Record the reusable voice separately when preparing the channel assets.
