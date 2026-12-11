# Agent entry

This is a JavaScript ESM courtyard construction engine. Start with [the agent guide](docs/agent-guide.md), [construction contracts](docs/construction-library.md), and [CLI reference](docs/scene-cli.md). Before any visible work in story mode (locations, props, characters, materials, light), read [story art direction](docs/story-art-direction.md): the current early-2000s look and what has been rejected. Then check the [story catalog](docs/story-catalog.md): reuse the locations and props that exist, and add every new one there with its status. Use the registered catalog and public tools to author scenes. Scene JSON is the saved source of truth.

Use English for code, identifiers, comments, documents, logs, and all technical artifacts. Reply in the user's language. Use U+2013 when a typographic dash is needed. Keep new work within the requested implementation plan. Preserve valid authored state and output artifacts on rejected operations.

The polygon and shorts use the same story `Timeline`. Implement reusable actions in the engine and route polygon controls through those actions.

Read the containing section and central document argument before editing text. For implementation plans, maintain requirement traceability, verify negative cases and resource bounds, and report partial work honestly. Phase 1's generator bounds, finite GPU inputs, canvas shader gate, cancellation, ownership, and visual fixtures are compatibility requirements.

```sh
npm install
npm run --silent scene -- catalog
npm run --silent scene -- describe --template compact-courtyard --version 1
npm run --silent scene -- validate --input scenes/examples/compact.scene.json
npm test
npm run test:cli
npm run test:browser
npm run test:visual
npm run build
```

Use temporary output files or fresh directories for experiments. Authored file replacement requires `--overwrite`; artifact bundle replacement requires `--replace`. A preview session owns its server and responds to SIGINT/SIGTERM. Capture starts and stops its own server and browser. Existing development servers belong to their existing owners.
