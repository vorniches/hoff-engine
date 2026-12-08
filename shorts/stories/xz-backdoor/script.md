# The xz backdoor – half a second

The story is told as one continuous narration in story steps of 5–9 s, each a continuous piece of action with at most one cut. Real places and a picture of the machine at a person's scale: Andres Freund's building on a night street and his home office; Lasse Collin's courtyard in Finland, composed from the engine's construction library (four-storey blocks, birches, lamps, a snowy parking apron with photo-textured cars, snow banks, the engine's snowfall; `yard.js`), and his study, standing in that courtyard so its window looks onto it; the room Jia Tan works from (only ever seen from behind); the inside of Andres's PC, where ssh is a door in the back of the case, login attempts are grey figures knocking on it and liblzma is a crate beside it; a distribution hall at night, where the release leaves in a box truck (the engine's `npr` model). One screen, as evidence: the two login timings.

| Beat | Picture and action |
| --- | --- |
| open | From the street up to Andres's lit window; inside, he types and the benchmark runs. |
| quiet | He switches off the desk lamp, gets up, crosses to the bookcase and switches off the router; the PC under the desk keeps working, its drive light racing. |
| logins | Inside the PC: grey figures queue at the door of ssh; each knocks and the door opens half a second late. Cut to his screen: 0m0.299s, then 0m0.807s. |
| dig | He crouches at the box and pulls its side panel off: inside, lit by its LED strip, the board, the cooler, the graphics card; into the PC, past the memory modules and the turning cooler, to the crate marked liblzma beside the door. |
| lasse | A slow glide through the snowy courtyard towards the blocks, lamps lit, snow falling; inside, Lasse alone at his desk. |
| jia | Jia Tan from behind in the dark room, typing; Lasse reads the patch and drinks his tea. |
| push | Mail keeps chiming; Lasse gets up and stands at the window; the engine's snow falls on the courtyard outside. |
| keys | Back at the desk, slumped, he pushes a ring of keys away; it slides onto Jia Tan's desk and a hand closes on it. |
| hide | In the hall at night Jia Tan wheels a crate marked xz 5.6.0 on a pallet truck up a ramp through the box truck's open rear entrance, releases the pallet truck and steps back down; the shutter closes and the truck pulls away. |
| loads | Inside the PC the door opens and a hooded courier wheels the release crate in on a pallet truck, leaves it and goes. |
| inside | It glows red, waiting; another figure knocks. |
| spread | The hall: Jia Tan watches more box trucks pass outside the open door. |
| report | Andres writes to oss-security; in the hall the roller door comes down. |
| end | Jia Tan's screen shows the post and goes dark; he sinks back against the lit blind. Andres reruns the benchmark and drinks from his mug. |

## Sound

Each place has its own bed: the night street, Andres's flat (room tone and the idling PC, a hard disk racing once the rest is off), the inside of the PC (fan and disk up close, a low drone), winter wind in the courtyard and at Lasse's window, a fridge hum and a drone in Jia Tan's room, the hum of the distribution hall. Actions: light switches, footsteps, knocks on the door of ssh and its creak half a second late, a side panel pulled off, tea, mail chimes, keys sliding and landing, a pallet truck rolling, vans pulling away, a roller door motor, a monitor switched off. Designed: soft dark air sweeps on cuts, a click and the same click half a second late as 0.807 appears, dread risers and deep drops on liblzma and on the crate inside ssh. Recorded sounds are CC0 from Freesound; the designed ones are made by `engine/scripts/make-night-desk-sounds.py`. Sources are in `engine/assets/sounds/index.js`.

## Fact notes

- Discovery: Andres Freund, "backdoor in upstream xz/liblzma leading to ssh server compromise", oss-security, 29 March 2024 ([post](https://www.openwall.com/lists/oss-security/2024/03/29/4)). He saw odd symptoms around liblzma on Debian sid installations "over the last weeks": ssh logins taking a lot of CPU, valgrind errors. His timings with `time ssh nonexistant@...alhost` (his spelling): real 0m0.299s before, 0m0.807s after. The script's "half a second" is that difference.
- How he noticed: his Mastodon post of 29 March 2024 ([post](https://mastodon.social/@AndresFreundTec/112180406142695845)): "I was doing some micro-benchmarking at the time, needed to quiesce the system to reduce noise. Saw sshd processes were using a surprising amount of CPU, despite immediately failing because of wrong usernames etc." Profiling showed the time in liblzma. He works at Microsoft and is a PostgreSQL developer.
- Lasse Collin is the long-time maintainer of XZ Utils, a volunteer project (the Tukaani project, Finland).
- Timeline: Russ Cox, "Timeline of the xz open source attack" ([page](https://research.swtch.com/xz-timeline)). Jia Tan's first patch, adding .editorconfig, went to xz-devel on 29 October 2021. The quoted messages are real: Jigar Kumar, 22 April 2022 ("Patches spend years on this mailing list."), 27 May ("Over 1 month and no closer to being merged."), 7 June ("Progress will not happen until there is new maintainer."); Dennis Ens asked whether XZ for Java was still maintained. Lasse Collin, 8 June 2022: "I haven't lost interest but my ability to care has been fairly limited mostly due to longterm mental health issues". He wrote on 29 June 2022 that Jia Tan was "practically a co-maintainer already"; Jia Tan joined the Tukaani GitHub organization on 28 October 2022, had commit access by 30 December 2022, and tagged the first release, v5.4.2, on 18 March 2023. "Step by step, he hands Jia Tan the keys" summarises this.
- The backdoor: commit cf44e4b7f5df, 23 February 2024, author Jia Tan, "Tests: Add a few test files.", adding among others tests/files/bad-3-corrupt_lzma2.xz and tests/files/good-large_compressed.lzma, which carry the payload. The release tarballs of 5.6.0 (24 February) and 5.6.1 (9 March) add an m4 script that extracts it at build time; the git repository does not.
- Why ssh: Debian and several other distributions patch OpenSSH for systemd notification, so sshd links libsystemd, which loads liblzma (Freund's post). The backdoor lets whoever holds a specific private key run commands through sshd ("waiting for one secret key"); CVE-2024-3094.
- Reach: Debian put 5.6.0 into unstable on 26 February and testing on 5 March; Red Hat said it shipped in Fedora Rawhide and Fedora Linux 40 beta. On 28 March Jia Tan filed an Ubuntu bug to update xz-utils to 5.6.1 from Debian (Cox).
- Rollback: Debian uploaded 5.6.1+really5.4.5-1 on 28 March 2024 (the tracker), Fedora reverted on 29 March; "within a day" covers the public post to the rollbacks.
- "Over two years": Cox, "Over a period of over two years, an attacker using the name 'Jia Tan' worked as a diligent, effective contributor."
- Staging, not documented: all places, Andres switching things off, the benchmark output, the inside of the PC with its door, figures and crates (a picture of sshd, login attempts, liblzma and the release), Lasse's tea and window, the ring of keys (the hand-over of maintainer rights), the hall and the vans (distribution to Debian and Fedora). Who Jia Tan is remains unknown; the figure is deliberately faceless.

Beat lengths are estimates until the voice is recorded.
