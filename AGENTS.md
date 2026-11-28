# Agent entry

This repository is a video production workspace with three npm workspaces:

- `engine/` – the Hoff engine, a standalone package. Read [engine/AGENTS.md](engine/AGENTS.md) before changing it. Keep it free of video-specific content: stories, scripts and channel assets belong outside it.
- `shorts/` – story shorts that use `hoff-engine/story`. One folder per story with `story.js` (beats, staging), `script.json` (voice-over text, edited in the player) and `script.md` (what each beat shows, fact notes).
- `avatar/` – the CRT monitor avatar (React, Vite). Independent of the engine.

Use English for code, identifiers, comments, documents, logs and commit messages. Reply in the user's language.

Visual style: read [engine/docs/story-art-direction.md](engine/docs/story-art-direction.md) before building or changing anything on screen. Read the documents first, then look at existing scenes.

Story staging: show, don't label. No captions, name tags or explanatory cards over the picture; words appear only where they exist in the world (screens, displays). Each story gets a location that fits where it happens.

Short beats: one beat carries one sentence and one picture idea, about 4 s of speech at most. A longer line is split into several beats, each with its own picture. The player stretches a beat's picture by only 20 % to meet its voice and then freezes on the last frame, so a long line over a short beat reads as a stalled video. When the text of a beat grows, restage its picture to the new length.

The path from a story to a finished short, including the Cut/Storm contract, is in [shorts/PIPELINE.md](shorts/PIPELINE.md).

Install once from the root with `npm install`. Run `npm run shorts`, `npm run avatar` or `npm run engine`.
