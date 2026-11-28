# Monkey patching – voice-over script

Format: vertical short, 40.3 seconds. Story timeline: [story.js](story.js). Preview: `npm run shorts` from the repository root, then open the printed URL with `?story=monkey-patch`.

The voice-over text of each beat lives in [script.json](script.json) and is edited in the player, on the beat cards. This file keeps what each beat shows. The developer builds a support bot that sends customer tickets to Claude and mails the answer back. His tests check that code, not the model, yet every test calls the model. Each monkey is one patch: the more the developer patches, the more monkeys come down from the ceiling.

One beat carries one sentence, about 4 s of speech at most (root AGENTS.md).

| # | Beat | Time (s) | On screen |
|---|---|---|---|
| 1 | real | 0.0–4.0 | Night office. The developer runs the tests of his support bot; each test sends a customer ticket down the cable to the model: a machine core in the hall behind the glass, a column of light that flashes as each request lands. |
| 2 | calls | 4.0–8.5 | In the hall: three more requests land in the core as flashes, it works harder with each. Low along the cable from the desk to the glass. |
| 3 | cost | 8.5–12.6 | Slow: the developer waits, chin in hand, a request crawls down the cable. Money: down the core to the console, dollars and tokens count up. Cut you off: the core stutters red for a moment. |
| 4 | request | 12.6–14.6 | The laptop screen: the bot's call to the model types out, `client.messages.create(model="claude-sonnet-5-5", messages=[ticket])`. |
| 5 | down | 14.6–18.5 | Overlapping the line: high behind the developer, the request runs down the cable through the glass. On "rate limit" the core turns red and flickers, its rings shake, the console reads 429 RATE LIMIT and the pulse runs back up the cable. The laptop shows 40 failed tests, the developer's head drops. |
| 6 | monkey | 18.5–22.1 | A ceiling tile slides aside. A chimp lowers itself on its arms, drops onto the desk and hammers out `client.messages.create = fake_create`, a fake that always answers "Sorry for the delay, your refund is on the way." |
| 7 | swap | 22.1–25.05 | The developer reruns the tests. A blue packet leaves the laptop port; the monkey catches it, throws it over its shoulder and pushes a green one in. |
| 8 | pass | 25.05–28.3 | Green: 40 passed, 0 tokens, $0.00. Behind the glass the core calms to a low glow: nobody calls it any more. |
| 9 | global | 28.3–33.8 | More hatches stand open, more chimps on the desks. At the next desk the colleague tests the ticket summary feature. A monkey hops over the divider, reaches into the colleague's laptop: the summary reads "Sorry for the delay, your refund is on the way." 1 passed. The colleague shrugs. |
| 10 | sneaky | 33.8–40.3 | Lights out, the office is empty; only the core glows behind the glass. One hatch is still ajar; two eyes glow in the gap. |

Staging rule: on-screen text appears only where it exists in the world (laptop terminals, the core console). No captions, tags or cards.

## Fact notes

- Monkey patching: replacing an attribute of a module or class at runtime, e.g. `client.messages.create = fake_create`, so code that calls the client gets the fake. Typical use: tests that must not call a paid, rate-limited or non-deterministic service such as a language model API.
- Model answers differ from run to run, so tests cannot assert on them; a fake with a fixed answer makes the tests repeatable as well as free.
- 429 `rate_limit_error` is the Anthropic API error for exceeding the rate limit.
- The patch replaces the attribute on the shared module object, so every caller in the same process sees it until it is undone. Test tools such as pytest's `monkeypatch` fixture and `unittest.mock.patch` undo it after the test.
- The ending line ("sneaky, like a monkey") is the author's take on the name, kept as the punchline.
