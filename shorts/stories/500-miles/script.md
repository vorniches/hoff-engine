# The 500-mile email

The story is told as one continuous narration; long sentences run across several beats, each beat with its own picture. Two places: the statistics department chairman's office (desk phone, the geostatistician's wall map, the department's mail server in the corner) and Trey's office in campus computing (his Sun workstation, desk phone and latte). The mail tests and the speed of light are lines and a ring of light running over the wall map. The map is azimuthal equidistant around Chapel Hill (`make-map.py`), so the marker circle is a true 520-mile radius and the ring of light in `time` stops exactly on it.

| Beats | Picture and action |
| --- | --- |
| call | The chairman behind his desk lifts the handset to his left ear and dials with his right hand, key by key; the cord hangs from the handset to the phone. |
| claim | Trey's desk phone rattles and rings; he holds his latte in his right hand, looks over and picks up the handset with his left. |
| latte | He brings the mug to his mouth; the claim lands mid-swallow, he jerks the mug away and sprays the coffee. |
| serious | The chairman on the phone, unmoved. |
| map / radius | The geostatistician pushes the last pins in with her fingertips (New York and Boston with her left hand, Memphis with her right), then draws the circle round Chapel Hill with a marker in her right hand, clockwise from the south; "520 mi" written beside it. |
| test | Trey puts the handset back on the cradle and the mug on the desk, then types test mails on his console. |
| near / far | On the map, lines of light run from Chapel Hill to New York and Washington and arrive; the lines to Boston and Memphis die on the circle. |
| patch | A consultant in a suit at the department server; the console reads an upgrade being installed. |
| old | Trey telnets to the server's mail port: a Sun sendmail banner. He leans in. |
| settings / zero | His V8 config on the screen; the timeout values flip to zero one by one, in red. |
| wait | The connect line; then the server sends a pulse down its cable into the wall jack, and nothing comes back. |
| ms | Trey leans back, hand at his chin. |
| light / miles | `units`: 3 millilightseconds in miles, 558.84719. |
| time | A ring of light spreads over the map from Chapel Hill and stops on the marker circle; the far lines die against it. |
| end | Trey takes the mug from the desk and has the calm sip he did not get at the start. |

## Sound

Each place has its own bed: the chairman's office an afternoon HVAC room tone with a wall clock ticking, Trey's office the fans of the workstations. Actions: touch-tone digits, handset pickup and hang-up, an office phone ring, coffee sip, spit take, cough, thumbtacks, a marker going round the paper, keystrokes from the typing strikes. Designed: whooshes on the cuts, a rising shimmer for each line of light, a bell when mail arrives, a choking fizzle when a line dies, digital ticks as the values flip, a chirp down the server's cable, a sub hit on 558, a riser and a spreading swell for the ring. Recorded sounds are CC0 from Freesound; the designed ones are made by `engine/scripts/make-signal-sounds.py`. Sources are in `engine/assets/sounds/index.js`.

## Fact notes

- Source: Trey Harris, "The case of the 500-mile email", posted to the sage-members list on 24 November 2002 ([text](https://www.ibiblio.org/harris/500milemail.html)), and his [FAQ](https://www.ibiblio.org/harris/500milemail-faq.html).
- Place and time: the FAQ says Harris ran the central campus email system at the University of North Carolina at Chapel Hill; he dates the events to roughly 1994–1997 and cannot be sure. The script says "in the nineties" and does not name the university.
- The caller was the chairman of the statistics department ("a statistics professor" in the script). A geostatistician in the department produced the map; the chairman's words: "A little bit more, actually. Call it 520 miles. But no farther."
- Harris "choked on my latte"; he did not say he took it for a joke, but checked whether someone owed him a practical joke.
- His tests: delivered to Richmond, Atlanta, Washington, Princeton (400 miles) and New York (420); failed to Memphis (600), Boston, Detroit and Providence (580). The script names only New York, Washington, Boston and Memphis. Great-circle distances from Chapel Hill: New York about 430 miles, Washington 235, Boston 618, Memphis 620. Detroit is about 490 miles, inside the radius, so it is left out (the FAQ says some nearby sites also failed and the radius was a maximum).
- Cause: a consultant's patch upgraded SunOS and with it downgraded sendmail to Sun's Sendmail 5, which read Harris's Sendmail 8 config, skipped the long option names it did not know and left those settings at zero. A zero connect timeout aborted a connect "in slightly over three milliseconds" on that machine under typical load.
- `units`: 3 millilightseconds is 558.84719 miles; the closing line "500 miles, or a little bit more" is Harris's.
- Simplified, as Harris's own story does: the FAQ concedes that 3 ms was derived from the distance rather than measured as the timeout, that a round trip would halve the distance, and that routers and fibre slow the signal; he says he corrected empirically and his notes are lost. The script says "anything farther simply couldn't answer in time" and does not claim one-way or round-trip.
- Staging, not documented: the hostnames on the screens, the exact config lines (real Sendmail 8 option names), the banner wording beyond "SunOS sendmail", what the consultant typed, and the pins and colours on the map.

Beat lengths are estimates until the voice is recorded.
