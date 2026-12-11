# Agent entry

This repository is a video production workspace with three npm workspaces:

- `engine/` – the Hoff engine, a standalone package. Read [engine/AGENTS.md](engine/AGENTS.md) before changing it. Keep it free of video-specific content: stories, scripts and channel assets belong outside it.
- `shorts/` – story shorts that use `hoff-engine/story`. One folder per story with `story.js` (beats, staging), `script.json` (voice-over text, edited in the player) and `script.md` (what each beat shows, fact notes).
- `avatar/` – the CRT monitor avatar (React, Vite). Independent of the engine.

Use English for code, identifiers, comments, documents, logs and commit messages. Reply in the user's language.

Visual style: read [engine/docs/story-art-direction.md](engine/docs/story-art-direction.md) before building or changing anything on screen. Read the documents first, then look at existing scenes.

Story staging: show, don't label. No captions, name tags or explanatory cards over the picture; words appear only where they exist in the world (screens, displays). Each story gets a location that fits where it happens.

For long-form episodes, follow the [long-form production guide](longform/PIPELINE.md). It covers source research, spoken scripts, recording, evidence inserts, channel assets and browser review. The beat lengths and LinkedIn format below apply to shorts.

Narration: the voice-over is one continuous story told in natural, connected sentences ("so", "and", "but", "that's because"), the way the Moxie short reads. Do not chop it into clipped one-fact statements per beat ("Zoom in. These eights were sixes."): that reads as barking fragments and sounds machine-written. The same text is also posted on its own as a short story on LinkedIn, so it must work as plain text without the picture: a hook at the start, a payoff at the end, no line that only makes sense next to what is on screen.

In every script, introduce an unfamiliar person at their first spoken mention. Tell the viewer who they are, what work or position they are known for, and why that matters here. Choose a specific, verified detail that connects their background to the event. Use widely recognized names directly when their relevance is clear. During review, check each introduction from the perspective of someone hearing the story for the first time.

LinkedIn shape (the Moxie post is the reference for the form, not a template to copy): present tense, plain spoken words; one or two sentences per paragraph with a blank line between, one story step per paragraph; the reveal gets its own short paragraph; a spaced en dash for a spoken pause or aside; no semicolons, hashtags, emoji or closing question. Each story finds its own hook and its own punchline at the end, a dry joke that grows out of that story. Never reuse another post's lines or formulas (Moxie's "The year was…" and "The moral of the story is…" belong to Moxie). The beats in `script.json` follow the paragraphs, a long paragraph cut at its clauses.

When asked to write a LinkedIn post for this project, write for someone who has not seen the video or heard the story. Give readers the context they need as the story unfolds. If a sentence makes a comparison, name what it refers to in that sentence or earlier.

When the user shows an edit as an example, carry the demonstrated preference into subsequent writing and preserve the example as supplied. Revise it when the user asks for a revision. In LinkedIn posts, use natural connections to keep an action and its payoff in the same sentence when they flow as one thought. Use a sentence or paragraph break when the story moves to a new beat or the pause strengthens the reveal.

Beats and cuts: a beat is one story step, a full sentence or two of speech, usually 5–8 s, with one picture that plays as continuous action and at most one cut inside it. Never give every clause its own beat and its own shot: a picture that changes every 2–3 s is exhausting to watch (the Bochum 1100 short and the first xz and Pentium drafts failed on this). Write the story first, then cut it into beats at story steps, not at clauses. The player stretches a beat's picture by only 20 % to meet its voice and then freezes on the last frame, so stage each beat's action to fill its whole length; when the text of a beat grows, restage its picture to the new length.

Picture, not screens: a short is not a monitor and a face cutting back and forth. Each beat shows physical action in a place: people moving, handling things, objects doing something, the world changing. A screen is at most a rare evidence close-up (one or two per short); a reaction shot of a face is not a beat. When the real events happened at a desk, find the action and the places around them (who walks where, what gets carried, sent, switched off, what it looks like at scale) or stage a physical metaphor, the way Moxie has its truck and xerox the creature inside the copier. Vary the space: a story does not stay in one chamber or one framing. Mix interiors and exteriors (the building from the street, the window from outside with the person in it, the weather, the yard, the road the goods travel), wide shots and close ones, still people and people walking and carrying things. Before handing a short over, look at the contact sheet of all beats: if most frames are the same kind of shot (a screen, a face, a person at a desk), restage.

Sound design is half of the impression and gets the same care as the picture; Moxie is the reference. Every story gets its own sound world: an ambience bed that fits its location (room tone, machines, street, rain), sounds for every visible action and device (a copier's motor, feed and beep, not a stock hacking loop), and designed transitions (whooshes, hits, risers, drops) on cuts and key moments. Do not reuse another story's sounds because they are already in the library; a sound fits this story's picture or it is replaced. Add new sounds freely: CC0 recordings from Freesound or generated by a script, recorded with their source in `engine/assets/sounds/index.js`. Mix them under the voice and check the cue sheet (`story.sounds()`) against the picture before handing a short over.

The path from a story to a finished short, including the Cut/Storm contract, is in [shorts/PIPELINE.md](shorts/PIPELINE.md).

A request to export through Cut/Storm means running the complete pipeline. Run `npm run short <story-id>` to prepare the short, create the Cut/Storm project, render it with subtitles, and save the verified MP4 in `~/Downloads`. If the current Cut/Storm project already exists, use `npm run short <story-id> -- --export-existing` to render its saved edits. Wait for the final file and give the user its path.

Install once from the root with `npm install`. Run `npm run shorts`, `npm run avatar` or `npm run engine`.

Two shorts servers run side by side. Port 5180 (`npm run shorts:record`) is the owner's recording server: no file watching, no hot reload, so the voice can be recorded while other shorts are being built. Never stop or restart it, and never edit `shorts/vite.config.js` or `shorts/vite.record.config.js` while it runs (a config change restarts it). Build, review and export on port 5181 (`npm run shorts`, the default `SHORTS_URL` of the pipeline scripts); review links point there. Details in [shorts/PIPELINE.md](shorts/PIPELINE.md).
