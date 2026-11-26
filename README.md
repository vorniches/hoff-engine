# Video assistant

Production workspace for YouTube videos and shorts about IT stories.

| Package | Path | Role |
|---|---|---|
| `hoff-engine` | [engine/](engine/) | Standalone 3D engine: procedural places, autonomous simulation, and the directed story player. Self-contained; other packages use it as a dependency or call its CLI. |
| `shorts` | [shorts/](shorts/) | Animated story shorts. Each story is `stories/<id>/story.js` (timeline) plus `stories/<id>/script.md` (voice-over). |
| `crt-avatar` | [avatar/](avatar/) | Video avatar: a CSS 3D CRT monitor running a Claude Code session. Used in shorts and as a cutaway. Independent of the engine. |

## Setup

Node.js `^20.19.0 || >=22.12.0`, then from the repository root:

```sh
npm install
```

## Run

```sh
npm run shorts   # story player with all shorts: open the printed URL, ?story=<id> selects one
npm run avatar   # CRT avatar: ?format=9x16, ?green=1, ?angle=front|low|high|mirror, ?ui=0
npm run engine   # engine's own pages (courtyard viewer, story demo at /story.html)
```

In both the story player and the avatar, **H** hides the controls for clean screen recording.

## From voice to a finished short

1. `npm run shorts`, open `http://localhost:5180/?story=<id>`. The beats in the panel are the script: edit their text in place (saved to `shorts/stories/<id>/script.json`; `[text in brackets]` is a note for the reader). **Record whole script** records everything in one go; each beat's **Record** records that beat again, as many takes as you like. A teleprompter shows the line while recording. Every take is transcribed by itself; under each beat its takes appear with how many of its words were heard; clicking one puts it in use, also while the short plays, and its × takes it off the beat. **Recorded takes** below the beats lists every take with where it is used: listen to it alone or delete it for good. Takes land in `shorts/out/<id>/vo/`.
2. `npm run short <id>` (add `-- --fps 60` for 60 fps): transcribes and aligns the voice to the beats, retimes the picture to it, exports `video.mp4` and sound stems, mixes to -14 LUFS / -1 dBTP, creates a Cut/Storm project with subtitles from the voice and prints its URL.
3. In Cut/Storm, check the subtitles and export.

Cut/Storm runs from its own checkout (`CUTSTORM_DIR`, default `~/localsub`) at `CUTSTORM_URL` (default `http://localhost:8000`); the command starts it when it is not answering (natively with its `scripts/run-native.sh`, otherwise with Docker). Subtitles in the project are the script as written, timed by the voice. The full contract: [shorts/PIPELINE.md](shorts/PIPELINE.md). Everything is written to `shorts/out/<id>/` (git-ignored); `short.mp4` there is the picture with the final mix for a quick look.

## Engine as a program

```sh
npx hoff-scene catalog
npx hoff-scene preview --input engine/scenes/winter-reference.scene.json
```

See [engine/README.md](engine/README.md) for the engine's own workflow, tests and documentation.

## Tests

```sh
npm test                                   # engine unit and CLI suites
npm run test:browser --workspace hoff-engine
```
