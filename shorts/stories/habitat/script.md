# Habitat: the doll money machine – voice-over script

Format: vertical short, 71 seconds. Story timeline: [story.js](story.js). Preview: `npm run shorts` from the repository root, then open the printed URL with `?story=habitat`.

The voice-over text of each beat lives in [script.json](script.json) and is edited in the player, on the beat cards. This file keeps what each beat shows. One beat carries one sentence, about 4 s of speech at most (root AGENTS.md).

Three sets in one world: a player's bedroom at night (`bedroom`), the town inside the online world (`toy-town`), the developers' studio the next morning (`studio`). Inside the game everything is seen from one side through an orthographic camera, like the screen of a 2D game, in a 16-colour home-computer palette with big pixels (`looks`, `post.pixel`, `post.palette`). As in Habitat, the view never scrolls: it holds one screen (a region) and cuts to the next when someone walks off the edge, and what players say appears in comic word balloons over their heads. The way in is the bedroom monitor: it shows that same side view live, the camera pushes into the glass and cuts to the same frame inside. The player's avatar wears what the player wears. The town, the kiosks and the avatars are the engine's own designs; nothing copies Habitat's graphics.

| # | Beat | Time (s) | On screen |
|---|---|---|---|
| 1 | night | 0.0–4.2 | Dark bedroom, mid-80s. A teenager in a red T-shirt types at a beige home computer; the monitor shows a side view of a street in a game. The camera pushes into the screen. |
| 2 | world | 4.2–7.6 | The same screen inside the game: his avatar, in the same red T-shirt, walks across it; another player passes the other way and says "HI!" in a balloon. |
| 3 | modem | 7.6–11.4 | Back in the bedroom: the modem with the phone handset in its rubber cups, lights blinking, a 300-baud connection sounding; along the phone cord to the wall socket. |
| 4 | disk | 11.4–15.2 | The floppy drive's red light; on the monitor the next screen of the game is drawn from the top down. |
| 5 | wire | 15.2–19.0 | A short glowing pulse runs down the phone cord to the wall. In the game the avatar walks onto the kiosk screen and says "HELLO!". |
| 6 | doll | 19.0–22.6 | He stops at the vending kiosk: dolls behind glass, display 75. Insert: the player's hands on the keys. Back to the kiosk. |
| 7 | pawn | 22.6–26.0 | Screen after screen across town, each held for a moment, to the pawn kiosk with three gold balls: display 100. |
| 8 | walk | 26.0–29.8 | At the vending kiosk he pays (two flashes) and takes an armful of dolls; he walks off the edge of the screen and on through the next one. |
| 9 | loop | 29.8–33.2 | Montage, one cut per step, the game sky going from evening through night to morning: dolls into the pawn kiosk and tokens out, a heap starts in front of it; back across the bridge at night; the player at the keys; a bigger armful at the vending kiosk; pawn again, the heap grows. |
| 10 | crystal | 33.2–37.0 | The vending kiosk now holds crystal balls, 18,000; three players with a ball each walk past it. At the pawn kiosk (30,000) they hand them in one after another; three showers of tokens, the heap grows to a mound, "WOW!". |
| 11 | rich | 37.0–40.8 | Dawn in the bedroom, the player leans back; on the monitor the balance runs through the hundreds of thousands. |
| 12 | report | 40.8–45.0 | The studio in morning sun through blinds. A dot-matrix printer prints the daily status report; close on the paper: TOKENS IN CIRCULATION, a short bar for yesterday, a bar five times longer for today, +400%. The developer with his mug stares. |
| 13 | mail | 45.0–48.4 | The developer at his green terminal types mail to the top two balances: "Where did all this money come from?" |
| 14 | reply | 48.4–51.6 | The bedroom: the player types the answer to the staff, "WE GOT IT FAIR AND SQUARE!", and leans back with his arms crossed. |
| 15 | refuse | 51.6–54.4 | He goes back to playing; the town is on his monitor again. |
| 16 | plead | 54.4–58.2 | Cuts between the two rooms: the developer types another mail, begs with his palms together, types again; on the player's monitor the mails from the staff pile up ("RE: TOKENS", "RE: RE: TOKENS", "PLEASE?", "PLEASE!!", "WE ASK NICELY"). |
| 17 | told | 58.2–61.6 | The player shrugs and types how it works (doll machine sells for 75, pawn machine buys for 100). On the green terminal the developer reads it, jumps up from his chair and slaps his forehead. |
| 18 | fix | 61.6–65.6 | He sits back down to the price table and changes the doll's buy price; in the game the kiosk display spins. |
| 19 | hunt | 65.6–71.2 | Daylight on the town square. The rich avatars cheer by the fountain; players race to treasure chests; one squats with his back to a chest right over it as it opens (kept on purpose); the camera rises over the town. |

Staging rule: on-screen text appears only where it exists in the world (monitors, kiosk displays, the printed report). No captions, tags or cards.

## Fact notes

Source: Chip Morningstar and F. Randall Farmer, [The Lessons of Lucasfilm's Habitat](https://www.crockford.com/ec/lessons.html) (1990), written by the developers.

- How it worked: "The initial incarnation of Habitat uses a Commodore 64 for the frontend"; the backend was "the existing QuantumLink host system (a brace of Stratus fault-tolerant minicomputers)", reached over "a 300 baud serial telephone connection" with "an additional, uncontrollable latency of 100 to 5000 milliseconds on each packet". Each object's "animation cels", "audio data, and executable code" were on the player's disk and swapped in "from disk as we need them"; "Backend object behaviors are invoked by messages from the frontend", and "the backend maintains a persistent global state for the entire Habitat world". "Walk here, say this" is our illustration of such messages; the paper does not list the protocol.
- Regions: "Each region can adjoin up to four other regions, which can be reached simply by walking your Avatar to one or another edge of the screen." Chat: "The text that a player types is displayed over his or her Avatar's head in a cartoon-style \"word balloon\"." The balloon texts in the town (HI!, HELLO!, WOW!) are staging.
- The modem sound is synthesized (scripts/make-modem-sound.py): tone dialling and Bell 103 carriers, as a 300-baud modem sounded. The famous dial-up screech belongs to the faster modems of the 1990s.
- Habitat was built by Lucasfilm for QuantumLink, "an online service (then) exclusively for owners of the Commodore 64"; work started in 1985. The paper gives no year for the exploit, so the script says "in the 1980s"; it happened during the pilot test.
- Avatars buy from "vending machines called Vendroids"; "Pawn Machines" buy objects back "(at a discount, of course)".
- Prices: "Dolls (for sale at 75T, hock for 100T) and Crystal Balls (for sale at 18,000T, hock at 30,000T!)". The two machines were "across town from each other".
- "One night they took all their money, walked to the Doll Vendroid, bought as many Dolls as they could, then took them across town and pawned them." They shuttled "for hours", then moved to crystal balls.
- Result: "at least three Avatars with hundreds of thousands of Tokens each".
- Discovery: "the next morning when our daily database status report said that the money supply had quintupled overnight". Quintupled is ×5, which the printout shows as +400%.
- The developers sent Habitat mail to "the two richest". The wording of their mail on screen is staging; the paper does not quote it.
- Reply, verbatim: "We got it fair and square! And we're not going to tell you how!" The players explained "after much abject pleading on our part". The voice-over keeps only "fair and square" as a quote and tells the rest. The pile of mails ("PLEASE?" and so on) stages that pleading; the paper does not quote the mails.; the developers "fixed the erroneous pricing". The new price is not in the paper, so the display spins and the cut comes before any number settles.
- "The nouveau riche Avatars used their bulging bankrolls to underwrite a series of treasure hunt games which they conducted on their own initiative, much to the enjoyment of many other players."
- The balance counter on the player's monitor runs through invented numbers inside the paper's "hundreds of thousands"; the paper gives no exact balances and no absolute money supply.
- Not used: the paper's rule "The backend shall not assume the validity of anything a player computer tells it" belongs to a different story (a hacked client); the doll trick used only legal moves.
