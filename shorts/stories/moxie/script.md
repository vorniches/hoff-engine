# Moxie vs Cellebrite – voice-over script

Format: vertical short, 57 seconds. Story timeline: [story.js](story.js). Preview: `npm run shorts` from the repository root, then open the printed URL.

The voice-over text of each beat lives in [script.json](script.json) and is edited in the player, on the beat cards. This file keeps what each beat shows. Read at a relaxed conversational pace, about 2.5 words per second; the picture follows the recorded voice within ±20% per beat.

| # | Beat | Time (s) | On screen |
|---|---|---|---|
| 1 | claim | 0.0–7.5 | Street booth: a phone with a Signal-blue screen lies in the open Cellebrite case, cabled to its reader; message bubbles pour out on its display. The rep grabs a megaphone. |
| 2 | buyers | 7.5–14.5 | A black SUV pulls up. A police officer, an agent in sunglasses and a soldier each take a kit from the table and walk off. |
| 3 | moxie | 14.5–20.0 | Moxie on his stoop with a laptop. Over his shoulder: the news site headline. He thinks. |
| 4 | truck | 20.0–29.0 | Moxie walks down the street; a truck passes; a package bounces onto the sidewalk in front of him. |
| 5 | kit | 29.0–32.5 | He crouches and opens the box: a Cellebrite case with its screen lit. |
| 6 | code | 32.5–38.5 | Back on the stoop with the case open next to him. Over his shoulder: a terminal with the findings. |
| 7 | exploit | 38.5–45.5 | A phone lies in the open case, cabled to its reader; a spark-shedding signal runs down the cable and bursts out at the plug; the scanner screen turns to ERROR. Moxie reacts. |
| 8 | publish | 45.5–50.5 | His screen: the Signal blog post. Cut to the booth: the demo scanner shows an update bar; the rep facepalms. |
| 9 | moral | 50.5–57.0 | Wide street. The truck passes again; another package drops by the stoop; Moxie turns his head. |

Staging rule: on-screen text appears only where it exists in the world (screens, device displays). No captions, tags or cards; subtitles are off by default in the player.

## Fact notes

- Cellebrite's Signal claim: December 2020 blog post about decoding Signal data on Android.
- Moxie's post: "Exploiting vulnerabilities in Cellebrite UFED and Physical Analyzer from an app's perspective", Signal blog, April 2021. The quote card paraphrases its opening: "…I was recently out for a walk when I saw a small package fall off a truck ahead of me."
- The post reported FFmpeg DLLs built in 2012 and not updated since, missing more than 100 security fixes.
- Moxie described the vulnerability and showed a demo video; he did not release a ready-made exploit. The script says "publishes his findings" for that reason.
- Cellebrite responded with a patch. In April 2021 Cellebrite was still a private company (it listed on Nasdaq in August 2021), so the script does not claim a stock drop.
