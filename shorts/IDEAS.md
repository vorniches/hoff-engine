# Short ideas

A dump of story ideas for shorts. All entries are equal; the order says nothing about priority. New ideas go on top.

Each entry: the story, why it works as a short, where it happens (every story gets its own location), sources, and how far the facts are checked.

---

## The xz backdoor caught by half a second (Andres Freund, 2024)

**Story.** An engineer at Microsoft notices that ssh logins on his Debian test machine take about half a second longer than before and that sshd uses odd amounts of CPU. He digs in and finds a backdoor in xz/liblzma, a compression library present on almost every Linux system, planted over about two years by a maintainer known as "Jia Tan" who had earned the project's trust.

**Why a short.** The Moxie pattern: one curious engineer, a trivial oddity, a world-sized payoff. Reads as a plain story on LinkedIn.

**Location.** A home office at night: a terminal with a login timer that ticks a little too long; then the open-source project as a small workshop where a friendly stranger keeps helping until he holds the keys.

**Sources.** Andres Freund's report to oss-security (March 2024); press coverage of CVE-2024-3094.

**Status.** From memory; check the timeline, the 500 ms figure and the maintainer handover against the primary report.

---

## The email that could not go farther than 500 miles

**Story.** A university sysadmin is told that email stops being delivered to anything farther than about 500 miles. He does not believe it, tests, and draws the circle on a map. The cause: a downgraded sendmail config left a connect timeout of a few milliseconds, and in that time light travels about 500 miles.

**Why a short.** A famous sysadmin tale with a physics punchline; the absurd claim is the hook, the speed of light is the payoff.

**Location.** A campus server room in the 1990s and a big wall map with pins, a circle drawn around the campus.

**Sources.** Trey Harris, ["The case of the 500-mile email"](https://www.ibiblio.org/harris/500milemail.html) (sage-members list, 24 November 2002) and his [FAQ](https://www.ibiblio.org/harris/500milemail-faq.html).

**Status.** Checked against Harris's text and FAQ; made as `stories/500-miles` (fact notes in its script.md).

---

## The Pentium that could not divide (Thomas Nicely, 1994)

**Story.** A mathematics professor computing sums of reciprocals of primes finds that his new Pentium gives wrong results for certain divisions. Intel first plays it down as rare; after public pressure it replaces the chips and takes a charge of about 475 million dollars.

**Why a short.** The Xerox pattern: a machine that is wrong with numbers and a person who catches it. A clear villain arc for the company.

**Location.** A professor's office with a beige PC and stacks of printouts; a chip factory clean room.

**Sources.** Thomas Nicely's own pages on the FDIV bug; Intel's statements of 1994.

**Status.** From memory; check figures and dates.

---

## A licence plate that reads NULL

**Story.** A security researcher registers the vanity plate "NULL" as a joke. The citation system starts matching him to every ticket issued to a car with no plate recorded, and he receives thousands of dollars in fines.

**Why a short.** Funny, physical and understandable without any technical background; the plate and the pile of tickets carry the picture.

**Location.** A Los Angeles street, a parking officer's handheld, a mailbox overflowing with tickets.

**Sources.** Joseph Tartaro ("droogie"), DEF CON 27 talk, 2019, and press coverage.

**Status.** From memory; check the amounts and the outcome.

---

## 75 cents that led to a KGB hacker (Cliff Stoll, 1986)

**Story.** An astronomer working as a sysadmin at Lawrence Berkeley Lab is asked to explain a 75-cent discrepancy in computer accounting. Following it, he finds an intruder using the lab as a stepping stone into military networks, and ends up catching a hacker selling data to the KGB.

**Why a short.** The Xerox pattern again: a tiny wrong number unravels into a spy story.

**Location.** A 1980s lab with terminals and printers; Stoll sleeping under his desk next to a teleprinter that logs every keystroke.

**Sources.** Clifford Stoll, The Cuckoo's Egg (1989).

**Status.** From memory; check details against the book.

---

## Toy Story 2 deleted by one command, saved by a home backup (Pixar, 1998)

**Story.** A stray rm -rf deletes most of the Toy Story 2 files and the backups turn out to be broken. The film survives because the supervising technical director had a copy at home while working remotely after having a baby.

**Why a short.** Everyone knows the film; the rescue is a human detail.

**Location.** A render farm room where folders vanish; a house with a workstation wrapped in blankets driven carefully to the studio.

**Sources.** Interviews with Oren Jacob and Galyn Susman.

**Status.** From memory; check names and the order of events.

---

## The magic / more magic switch (MIT AI Lab)

**Story.** A switch on a lab computer is labelled magic and more magic, connected to the machine by a single wire. Flipping it crashes the machine.

**Why a short.** A tiny mystery with a physical object and a shrug at the end.

**Location.** A 1970s machine room, a hand-labelled toggle on a cabinet.

**Sources.** The Jargon File, "A Story About 'Magic'" (Guy Steele).

**Status.** From memory; check the wording.

---

## A million friends in a day (Samy, MySpace, 2005)

**Story.** A teenager writes a script into his MySpace profile that adds him as a friend and copies itself to everyone who views it, with the line "but most of all, samy is my hero". About a million profiles in roughly a day; MySpace goes down to clean it up.

**Why a short.** Recognisable platform, comic line, exponential spread that is easy to show.

**Location.** A teenager's bedroom with a CRT; profile pages multiplying.

**Sources.** Samy Kamkar's write-up; court records.

**Status.** From memory; check the numbers.

---

## 440 million dollars in 45 minutes (Knight Capital, 2012)

**Story.** A deployment misses one of eight servers. On it, a reused flag wakes up long-dead trading code, which buys and sells wildly for 45 minutes and loses the firm about 440 million dollars.

**Why a short.** Old code, one forgotten server, a stopwatch; a strong engineering lesson for a LinkedIn post.

**Location.** A trading floor at market open; one server rack with a different light.

**Sources.** SEC order against Knight Capital (2013).

**Status.** From memory; check the figures.

---

## Pounds against newtons (Mars Climate Orbiter, 1999)

**Story.** One team's software reports thruster impulse in pound-force seconds, the navigation team expects newton-seconds. The error accumulates over months and the probe enters the Martian atmosphere too low and is lost.

**Why a short.** A unit mix-up everyone understands; a 125-million-dollar ending.

**Location.** Two offices with two rulers; mission control watching the signal disappear.

**Sources.** NASA Mishap Investigation Board report (1999).

**Status.** From memory; check figures.

---

## Online gaming in 1986: a shared world on a Commodore 64 (Lucasfilm's Habitat)

**Story.** In 1986 thousands of people could walk around one shared graphical world, chat and trade, from an 8-bit Commodore 64 over a 300-baud phone line, about 30 bytes a second with up to 5 seconds of delay per packet. A line that slow cannot carry pictures, so it did not: every image, animation and sound of every object came on the player's floppy and was loaded as needed. Only short messages crossed the wire, and each C64 drew the scene itself. On the other end, QuantumLink's pair of Stratus fault-tolerant minicomputers kept the whole world's state in a database. The world was split into screens ("regions"; about 20,000 in the prototype), and you walked off the edge of one into the next; what you typed appeared in a comic balloon over your avatar's head. The pilot ran from 1986 to 1988; it lived on as Club Caribe and Fujitsu Habitat in Japan, and in 2016 the source code was published on GitHub.

**Why a short.** A "did you know" with a strong surprise: an MMO-like world on a home computer with 64 KB of memory, decades before broadband. The engineering answer (pictures on the disk, only messages on the wire, the server keeps the truth) is the same split every online game still uses.

**Location.** A 1986 bedroom with a Commodore 64, a floppy drive and an acoustic modem with the phone handset in its cups; the phone line runs out of the window to a cold machine room with two big fault-tolerant cabinets; back on the screen, avatars with word balloons.

**Sources.** Chip Morningstar and F. Randall Farmer, [The Lessons of Lucasfilm's Habitat](https://www.crockford.com/ec/lessons.html) · [Habitat (video game), Wikipedia](https://en.wikipedia.org/wiki/Habitat_(video_game)). The doll money story from the same paper is already made as `stories/habitat`.

**Status.** Architecture, baud rate, latency, disk-resident graphics, regions and word balloons are in the developers' paper. Dates, Club Caribe, Fujitsu Habitat and the 2016 source release are from Wikipedia, which gives two dates for Club Caribe (1988 in the text, 1989 in the infobox); check them against a primary source. "Thousands of users" is the paper's design figure; the actual pilot population is not stated in the parts read so far.

---

## Morrowind secretly rebooted your Xbox (Bethesda, 2002)

**Story.** The original Xbox had 64 MB of memory shared by the CPU and the GPU, and Morrowind kept running out of it. Bethesda's fix, which Todd Howard calls his favourite trick in the game: during some long loading screens the game rebooted the whole console and came back to the loading screen, so the player never noticed. Howard says Microsoft itself suggested it as an official workaround. In 2021 Modern Vintage Gamer confirmed it on an Xbox development kit, and the game's INI file has settings for rebooting on a new game and on loading a save.

**Why a short.** The most extreme "turn it off and on again" in game history, done to millions of players without them knowing. A clear programming punchline: memory leaks you cannot fix, so you restart the machine and hide it behind a loading bar.

**Location.** A living room in 2002 with an Xbox under a CRT TV; inside the console, memory slots filling up like shelves, then the lights go out and come back while the loading screen keeps spinning.

**Sources.** [GameSpot, Todd Howard shares the trick](https://gamespot.com/articles/bethesdas-todd-howard-shares-wild-trick-that-let-morrowind-run-on-xbox/1100-6482559/) · [GamesRadar](https://www.gamesradar.com/the-elder-scrolls-3-morrowind-restarts-your-xbox-and-microsoft-showed-bethesda-how-to-do-it) · [Hackaday, the dev kit test](https://hackaday.com/2021/04/14/morrowind-rebooted-the-original-xbox-without-you-ever-noticing/) · [Kotaku](https://kotaku.com/morrowind-completely-rebooted-your-xbox-during-some-loa-1845158550).

**Status.** Howard's account is from the Official Xbox Podcast (2020); the reboot is confirmed independently on a dev kit. Link the podcast episode itself before scripting.

---

## A bucket on the head beats Skyrim's guards (2011)

**Story.** A day after Skyrim came out, players found that putting a bucket over a shopkeeper's head lets you empty the shop in front of them. NPCs see along a line drawn from the centre of the head to what they look at (developer Jeff Gardiner); a bucket breaks that line, and only sound is left, at 0.3 of its weight. Former lead Bruce Nesmith: "I don't think we even tried to put a bucket on anybody's head during development." Starfield later counts lifting an item in view as theft.

**Why a short.** A one-line model of vision ("a ray from the head") and the cheapest object in the game that breaks it. Physics, AI and the gap between what designers test and what players try.

**Location.** A Nordic general store with a counter, shelves of goods and a wooden bucket by the door.

**Sources.** [GamesRadar, Bruce Nesmith on the bucket](https://www.gamesradar.com/games/the-elder-scrolls/ex-skyrim-lead-says-bethesda-never-even-tried-to-put-a-bucket-on-anyones-head-during-development-setting-players-up-for-one-of-the-most-iconic-exploits-in-rpg-history) · [UESP, Sneak (fSneakSoundLosMult)](https://en.uesp.net/wiki/Skyrim:Sneak) · [PC Gamer, Starfield](https://pcgamer.com/tragic-skyrims-ultra-sneaky-bucket-trick-doesnt-work-in-starfield).

**Status.** Nesmith's quote and the detection numbers are sourced. Find the original source of Gardiner's "line drawn from the center of the head" before quoting it.

---

## Fallout 3's train is a sleeve you wear (Bethesda, 2009)

**Story.** Bethesda's engine of the time had no vehicles. In the Broken Steel add-on the player rides the Presidential Metro, and in the editor the moving metro car turns out to be a piece of arm armour, 'DLC03MetroCarArmor': the player is equipped with the train and runs along the tunnel inside it. The first internet version said it was a hat on an NPC; PC Gamer checked the editor and corrected it.

**Why a short.** The best-known hack of its kind: when the engine cannot do a thing, dress the character up as the thing. Also a lesson in how a story mutates online (hat, NPC) before someone opens the file.

**Location.** A ruined Washington metro tunnel; the metro car runs along the rails, then the same shot from the side with the walls see-through: legs under the car.

**Sources.** [PC Gamer, what's really inside the train](https://pcgamer.com/heres-whats-happening-inside-fallout-3s-metro-train) · [PC Gamer, the first report and its update](https://pcgamer.com/fallout-3-metro-trains-were-powered-by-running-npcs-apparently) · [Kotaku](https://kotaku.com/turns-out-fallout-3s-trains-were-actually-equipped-to-1719572837).

**Status.** The item name and the correction come from PC Gamer's look at the editor (GECK). Bethesda has not commented. Not an Elder Scrolls game, but the same studio and engine family.

---

## Oblivion's NPCs killed their skooma dealer (Bethesda, 2006)

**Story.** Oblivion's Radiant AI gave every NPC needs and let them pick ways to meet them. In testing, addicted NPCs visited their skooma dealer and killed him when he ran out, and a character needed for a Dark Brotherhood quest turned up dead the same way. The system was toned down before release; programmer Steve Meister confirmed they had to stop some NPCs attacking each other.

**Why a short.** Emergent behaviour as a crime story: give agents goals and freedom, and they find the shortest path, which is murder.

**Location.** A dim skooma den in a medieval city; the dealer behind a table, customers getting restless.

**Sources.** [GameStar, Radiant AI](https://www.gamestar.de/artikel/oblivion-npcs-radiant-ai,3452109.html) · [GamesBeat, Dimming the Radiant AI in Oblivion](https://gamesbeat.com/dimming-the-radiant-ai-in-oblivion/) · [The Escapist](https://escapistmagazine.com/?p=44251).

**Status.** Second-hand: the accounts go back to Emil Pagliarulo and Steve Meister, and the Escapist advises some caution. Find the original interview before scripting.

---

## Llama on a £118 Windows 98 machine (EXO Labs, 2024)

**Story.** EXO Labs bought a yellowed Pentium II with 128 MB of RAM on eBay for £118.88 to run a language model on it. No USB keyboard or mouse worked, so they went back to PS/2, mouse in port 1, keyboard in port 2. Their 4 TB USB drive was too big for FAT32, so files went over FTP, and executables ran only after someone typed `binary`. mingw failed, Borland C++ 5.02 from 1997 compiled Karpathy's llama2.c after fixes for old C, and a 260K-parameter model wrote a story about Sleepy Joe.

**Why a short.** A chain of small obstacles, each with its own physical fix, ending in a payoff: a 1998 machine writes a fairy tale. Every step is a beat.

**Location.** A cluttered lab bench with the beige tower, a CRT, a box of old PS/2 peripherals and a modern laptop beside it.

**Sources.** [EXO Labs, Running Llama on Windows 98, day 4 of 12 days of EXO](https://blog.exolabs.net/day-4/) · [llama98.c](https://github.com/exo-explore/llama98.c). Russian translation in `~/texts/codebites/exolabs-day-4/`.

**Status.** All steps and numbers are in the EXO post.

---

## A 25,000-star editor with an open back door (Onlook)

**Story.** Onlook is a popular open-source AI editor for Next.js, an alternative to Bolt, v0 and Lovable, with 25,000 stars. An audit of its dependencies found remote code execution and SSRF through axios 1.12.2, SQL injection through Drizzle ORM 0.44.7 and JWT forgery through hono 4.10.2. The master branch had no new commits since February 2025.

**Why a short.** Popularity and safety are different numbers: a shop window full of stars, and a back room nobody has locked for months.

**Location.** A shiny storefront with a star counter over the door; behind it a dusty back room with an open window.

**Sources.** [onlook-dev/onlook](https://github.com/onlook-dev/onlook). The author's own audit: `~/texts/codebites/reviews/onlook/` (review and scan output), `~/texts/habr/ai-prototype-debt.md`.

**Status.** First-hand audit; re-check the repository state and dependency versions on the day of scripting, since a single commit can fix it.

---

## OpenClaw and the Mac minis (Peter Steinberger, 2026)

**Story.** Peter Steinberger's OpenClaw filled the internet with hustling AI bots, and solo-founder Twitter bought Mac minis to run them around the clock. Then OpenAI hired Steinberger to build closed agents. His condition for joining was that OpenClaw stays open source and keeps living without him.

**Why a short.** A side project grows into a craze with its own hardware run, and its author leaves it behind on purpose to keep it free.

**Location.** A small apartment with shelves of stacked Mac minis, fans humming, each running a bot that messages strangers.

**Sources.** [Peter Steinberger, OpenClaw, OpenAI and the future](https://steipete.me/posts/2026/openclaw). Post: `~/texts/codebites/published/` (the OpenClaw post).

**Status.** The hire and the open-source condition are in Steinberger's farewell post. The Mac mini buying wave is the author's observation; find a press source before stating it as fact.

---

## Ghostty closes the door on AI pull requests (2026)

**Story.** Coding agents removed the natural cost of a bad pull request, and the Ghostty terminal project got roughly ten times more low-quality issues and PRs. Mitchell Hashimoto rewrote the contribution rules: random AI-generated pull requests are closed on sight, and repeat offenders are banned for good.

**Why a short.** A maintainer's front door buried under machine-made mail, and the moment the maintainer puts up a lock.

**Location.** A maintainer's workshop with a mail slot; envelopes pour in faster than anyone can open them.

**Sources.** [ghostty-org/ghostty#10412](https://github.com/ghostty-org/ghostty/pull/10412). Context: `~/texts/articles/agentic-development/en.md`.

**Status.** The rule change is in the PR. The "ten times" figure comes from the article; check it against the PR or Hashimoto's own words before using it.

---

## Toy Story hired more animators (Pixar, 1995)

**Story.** When Steve Jobs bought Pixar, the common assumption was that computer animation would need fewer animators. After Toy Story came out and succeeded, the studio grew and hired far more animators than before.

**Why a short.** A clear reversal of a prediction everyone believed, the same shape as Moxie: the tool that was supposed to replace people made more work for them.

**Location.** An animation studio floor in the mid-90s, workstations with wireframe toys; desks multiply after the premiere.

**Sources.** `~/texts/linkedin/drafts/jevons-software.md` (an opinion post that cites the story).

**Status.** Not checked. Headcount before and after Toy Story needs a primary source (Pixar history, interviews, Karen Paik's "To Infinity and Beyond!") before scripting.

---

## `kill -9` cannot kill a process waiting on a disk

**Story.** A process hangs, `kill -9` from root does nothing, and it stays in `ps`. It is in state `D`, uninterruptible sleep inside a kernel call waiting for I/O, a dead NFS mount or a broken disk. Signals are only delivered when a process returns to user space, so it dies only when the device answers or the machine reboots.

**Why a short.** The most final command in Unix bounces off. A clear picture: the executioner cannot reach someone who is stuck inside a vault.

**Location.** A server room; the process waits inside a lift jammed between floors, and the shouts from outside do not reach it.

**Sources.** [ps(1), process state codes](https://man7.org/linux/man-pages/man1/ps.1.html) · [LWN, TASK_KILLABLE](https://lwn.net/Articles/288056/). Post: `~/texts/napkincode/published/kill9_uninterruptible_sleep.txt`.

**Status.** The post has no source list; the mechanism matches the ps man page and the LWN article.

---

## `"moscow.com".strip(".com")` returns `"scow"`

**Story.** Python's `strip` does not remove a suffix. Its argument is a set of characters, and it eats any of them from both ends, so `"moscow.com".strip(".com")` gives `"scow"`. Python 3.9 added `removesuffix` for the job people meant.

**Why a short.** A one-line surprise with a visible result: letters keep disappearing from both ends of a sign.

**Location.** A sign workshop; a worker unscrews letters from a "moscow.com" sign and does not stop at the right letter.

**Sources.** [Python docs, str.strip and str.removesuffix](https://docs.python.org/3/library/stdtypes.html). Post: `~/texts/napkincode/published/strip_char_set.md`.

**Status.** Behaviour documented in the Python docs.

---

## `sort file > file` empties the file

**Story.** The shell sets up redirections before it starts the command. `> file` truncates the file first, so `sort` opens an already empty file and writes nothing back. The data is gone before the command runs.

**Why a short.** Order of operations as a picture: the drawer is emptied before the clerk starts sorting its cards.

**Location.** An archive office; a clerk is told to sort a drawer of cards and put them back into the same drawer.

**Sources.** [Bash manual, Redirections](https://www.gnu.org/software/bash/manual/html_node/Redirections.html). Post: `~/texts/napkincode/published/redirect_truncates_input.md`.

**Status.** Behaviour documented in the Bash manual.

---

## Docker opens a port past the firewall

**Story.** On a Linux server UFW says port 8080 is denied, yet a container published with `-p 8080:80` is reachable from the internet. Docker writes its own NAT and forwarding rules, and that traffic never passes through the chains UFW manages.

**Why a short.** A guard at the front door says "nobody gets in" while a contractor has cut a side door around him.

**Location.** An office building lobby with a guard and a turnstile; around the corner, a new side door with a delivery chute.

**Sources.** [Docker docs, Docker and UFW](https://docs.docker.com/engine/network/packet-filtering-firewalls/#docker-and-ufw) · [Docker docs, iptables](https://docs.docker.com/engine/network/firewall-iptables/) · [Docker docs, port publishing](https://docs.docker.com/engine/network/port-publishing/). Post: `~/texts/napkincode/docker_published_ports_bypass_ufw.md`.

**Status.** Documented by Docker; the post scopes it to bridge networking with the iptables backend.

---

## `python -O` removes every `assert`

**Story.** Developers use `assert` as cheap validation, for example a permission or balance check. Run Python with `-O` or `PYTHONOPTIMIZE=1` and every `assert` line is dropped from the bytecode: the check disappears, the withdrawal goes through with a negative balance, and the program exits with code 0. If the assert contained a call, the call disappears too.

**Why a short.** A guard who quietly leaves the moment the building switches to "production mode", and nobody notices.

**Location.** A bank branch; a guard stands at the vault door until the manager flips a switch marked on the wall panel, and the guard's spot is empty.

**Sources.** [Python docs, the assert statement](https://docs.python.org/3/reference/simple_stmts.html#the-assert-statement) · [Python docs, the -O option](https://docs.python.org/3/using/cmdline.html#cmdoption-O). Post: `~/texts/napkincode/published/assert_stripped_by_o_flag.md`.

**Status.** Behaviour documented in the Python docs.

---

## `master` in Git never had a slave (2005)

**Story.** Git's default branch name is often read as half of master/slave. It was not: Petr Baudis named the first branch `master` in git-pasky, his scripts on top of Linus Torvalds' early Git, together with `origin`. He later said he meant a master recording, the original copies are made from, while admitting he did not remember exactly. Torvalds thought CVS's "master repository" was a likelier source.

**Why a short.** A word everyone argued about, and its origin is a recording studio, with an honest "I don't remember" at the end.

**Location.** A recording studio with a master tape on the reel-to-reel and copies being run off it.

**Sources.** Post: `~/texts/napkincode/git_master_no_slave.md`.

**Status.** The post has no source list. Baudis's and Torvalds' statements need primary links (mailing list or social posts) before scripting.

---

## `typeof null` is `"object"` because of a zero (Netscape, 1995)

**Story.** In the first JavaScript engine every value carried a type tag in its low bits, and the tag for objects was 0. `null` was the null pointer, all zeros, so `typeof` read its tag as "object". Changing it would break existing scripts, so ECMAScript wrote the bug into the standard.

**Why a short.** A one-character accident frozen for thirty years; the picture is a sorting machine that drops the empty box into the "objects" bin.

**Location.** A 1995 software office; a sorting machine reads labels on boxes, and an empty unlabelled box lands in the objects chute.

**Sources.** [MDN, typeof null](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof#typeof_null) · [Archived Netscape jsapi.h](https://github.com/jrmuizel/mozilla-cvs-history/blob/781c48087175615674b38b31fcc0aae17f0651b6/js/src/jsapi.h) · [ECMAScript, typeof operator](https://tc39.es/ecma262/multipage/ecmascript-language-expressions.html#sec-typeof-operator). Post: `~/texts/napkincode/javascript_typeof_null.md`.

**Status.** Sources in the post; the archived source is from 1998, not the original 1995 release.

---

## Every browser still asks for /favicon.ico (IE5, 1999)

**Story.** Internet Explorer 5 wanted site logos next to Favorites. Microsoft could not make the whole web change its HTML, so the browser simply requested `/favicon.ico` from the site root. Other browsers copied it, the request moved from bookmarking to every visit, and servers still log 404s for icons nobody asked them to serve.

**Why a short.** One company's shortcut became a request on every page load, a habit that outlived the browser.

**Location.** A 1999 home computer desk with IE5 on a CRT; on a second screen, a web server log fills with the same line.

**Sources.** Post: `~/texts/napkincode/favicon_browser_request.md`.

**Status.** The post has no source list. Find Microsoft's IE5 documentation of the favicon behaviour and the W3C note on `<link rel="icon">` before scripting.

---

## The `Referer` typo (HTTP, 1995)

**Story.** The HTTP header that tells a site where you came from is spelled `Referer`, one "r" short. The misspelling was noticed in the HTTP working group in March 1995, before the standard was published, and stayed because software already used it. Later the newer header was spelled correctly, `Referrer-Policy`, so the web now has both.

**Why a short.** A typo carved in stone, with the correct spelling sitting right next to it.

**Location.** A mid-90s office; an engraver carves a misspelled word into a plaque while someone points at a mailing list on a CRT.

**Sources.** [HTTP working group, March 1995](https://lists.w3.org/Archives/Public/ietf-http-wg/1995JanMar/0107.html) · [RFC 2068, section 14.37](https://www.rfc-editor.org/info/rfc2068/) · [RFC 9110, section 10.1.3](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.1.3) · [Referrer Policy](https://www.w3.org/TR/referrer-policy/#referrer-policy-header). Post: `~/texts/napkincode/http_referer_typo.md`.

**Status.** Sources in the post. Who introduced the typo is not established.

---

## Why Windows paths use a backslash (DOS, 1983)

**Story.** DOS 1.0 had no directories and already used `/` for command options, as in `dir /w`. When DOS 2.0 added directories, `/` was taken, so paths got `\`. The system itself has accepted both separators all along.

**Why a short.** One borrowed character forced a different one for forty years.

**Location.** An early-80s office with an IBM PC; a typist enters a command and the slash key is already in use.

**Sources.** [Larry Osterman, Why is the DOS path character "\"?](https://learn.microsoft.com/en-us/archive/blogs/larryosterman/why-is-the-dos-path-character) · [Microsoft, File path formats on Windows](https://learn.microsoft.com/en-us/dotnet/standard/io/file-path-formats). Post: `~/texts/napkincode/windows_backslash.md`.

**Status.** Sources in the post; Osterman notes the events predate his time at Microsoft.

---

## tar still writes for magnetic tape

**Story.** An empty tar archive is 10,240 bytes of zeros. tar works in 512-byte blocks grouped into records of 20, because gaps between records on magnetic tape wasted space and bigger records saved tape. The numbers sit in Python's `tarfile` as constants to this day.

**Why a short.** A file with nothing in it still takes ten kilobytes, and the reason is a tape reel from the seventies.

**Location.** A 1970s tape library with spinning reels; the gaps between records are visible on the tape.

**Sources.** [GNU tar manual, Blocking](https://www.gnu.org/software/tar/manual/html_node/Blocking.html) · [Python docs, tarfile](https://docs.python.org/3/library/tarfile.html). Post: `~/texts/napkincode/tar_block_padding.md`.

**Status.** The post has no source list; sizes and the tape rationale are in the GNU tar manual.

---

## /bin and /usr/bin exist because a disk filled up (Unix, 1970s)

**Story.** Thompson and Ritchie built Unix on a PDP-11 with two RK05 disks of about 2.5 MB each. The root lived on the first, home directories on the second, mounted as `/usr`. When the first filled, new programs went to the second: `/usr/bin`, `/usr/lib`. The split later became a rule, until Fedora 17 merged them in 2012 and Debian followed in 2023.

**Why a short.** A layout everyone memorises turns out to be an overflow shelf.

**Location.** Bell Labs, early 1970s: a PDP-11 with two washing-machine-sized disk drives, one full, files spilling into the second.

**Sources.** [Rob Landley, Understanding the bin, sbin, usr/bin, usr/sbin split](http://lists.busybox.net/pipermail/busybox/2010-December/074114.html) · [Fedora, UsrMove](https://fedoraproject.org/wiki/Features/UsrMove) · [FHS 3.0](https://refspecs.linuxfoundation.org/FHS_3.0/fhs/index.html). Post: `~/texts/napkincode/linux_root_directories.md`.

**Status.** The post has no source list; Landley's message is the usual reference for the disk story, check it against Dennis Ritchie's own accounts if possible.

---

## The minute with 61 seconds (23:59:60)

**Story.** Earth does not spin perfectly evenly, so UTC sometimes adds a second: 23:59:60. POSIX time pretends that second does not exist, so systems either jump or, like Google, smear it over 24 hours. The last one was on 31 December 2016, and in 2022 the CGPM decided to stop adding them by 2035.

**Why a short.** A clock face showing a second that should not exist, and the world's servers each deciding differently what to do with it.

**Location.** A time lab with an atomic clock and a big digital wall display reading 23:59:60, next to a server rack.

**Sources.** [BIPM, CGPM 2022 Resolution 4](https://www.bipm.org/en/cgpm-2022/resolution-4) · [Google, Leap smear](https://developers.google.com/time/smear). Post: `~/texts/napkincode/published/leap_second.md`.

**Status.** The post has no source list; the 2035 decision and the smear are in the linked sources.

---

## Azure falls over on 29 February (2012)

**Story.** Azure created certificates valid for "today plus one year". On 29 February 2012 that gave 29 February 2013, a date that does not exist. Agents in VMs failed to start, hosts decided the servers were dead and moved the VMs on, the failure cascaded, and Microsoft switched off service management worldwide for the first time. The rollback fix then shipped an incompatible network plugin and cut off seven clusters. Every Azure Compute customer got a 33% credit.

**Why a short.** One line of date arithmetic, a date that does not exist, and a cloud that keeps moving the problem from server to server.

**Location.** A datacenter hall at night; a wall calendar flipped to 29 February, and VMs hopping from rack to rack.

**Sources.** [Microsoft, Summary of Windows Azure Service Disruption on Feb 29th, 2012](https://azure.microsoft.com/en-us/blog/summary-of-windows-azure-service-disruption-on-feb-29th-2012/). Post: `~/texts/napkincode/published/azure_leap_year_outage.txt`.

**Status.** All facts are in Microsoft's post-mortem.

---

## Ariane 5 and the number that did not fit (1996)

**Story.** On 4 June 1996 Ariane 5 Flight 501 broke up 37 seconds after launch with four Cluster satellites on board. Navigation code copied from Ariane 4 converted a 64-bit float to a 16-bit integer; the new rocket flew faster sideways and the value no longer fitted. The backup unit ran the same code and failed the same way, and the flight computer steered by a diagnostic dump.

**Why a short.** Code that was safe for years on the old rocket kills the new one, and the backup is an exact copy of the failure.

**Location.** The launch site at Kourou and the rocket's equipment bay, two identical navigation boxes side by side.

**Sources.** [Ariane 5 Flight 501 Inquiry Board report](https://esamultimedia.esa.int/docs/esa-x-1819eng.pdf) · [Ariane flight V88](https://en.wikipedia.org/wiki/Ariane_flight_V88) · [Cluster (spacecraft)](https://en.wikipedia.org/wiki/Cluster_(spacecraft)). Post: `~/texts/napkincode/published/ariane5_overflow.md`.

**Status.** Mechanism and the 37 seconds are in the inquiry report.

---

## JavaScript sorts 10 before 9

**Story.** `[9, 10, 100].sort()` gives `[10, 100, 9]`. Without a compare function, ECMAScript converts elements to strings and compares them character by character, a rule from the first spec in 1997.

**Why a short.** A visibly wrong order from a method called `sort`. Weaker as a picture than the other explainers; it needs a strong physical metaphor.

**Location.** A school sports day; numbered runners line up by the first digit on their bibs.

**Sources.** [ECMAScript, Array.prototype.sort](https://tc39.es/ecma262/multipage/indexed-collections.html). Post: `~/texts/napkincode/javascript_sort_strings.md`.

**Status.** Behaviour documented in the spec.

---

## TCP has no message boundaries

**Story.** A client sends `hello` and `world` in two calls, and the server may get `helloworld` in one `recv()` or `hel` and `loworld` in two. TCP delivers an ordered stream of bytes, not messages.

**Why a short.** Two letters sent separately arrive as one long ribbon of text. Weaker as a picture than the other explainers; it needs a strong physical metaphor.

**Location.** A pneumatic tube post office; two capsules go in, a continuous paper tape comes out at the other end.

**Sources.** [RFC 9293](https://www.rfc-editor.org/rfc/rfc9293.html). Post: `~/texts/napkincode/tcp_message_boundaries.md`.

**Status.** Behaviour defined by the TCP standard.

---

## `rm *.log` leaves the hidden log behind

**Story.** With `app.log` and `.debug.log` in a folder, `rm *.log` deletes only the first. The shell expands the pattern before `rm` runs, and `*` does not match names that start with a dot.

**Why a short.** A cleanup that looks complete, with one file hiding in plain sight. Weaker as a picture than the other explainers; it needs a strong physical metaphor.

**Location.** A storeroom being cleared out; one box sits behind a curtain and the cleaner never looks there.

**Sources.** [Bash manual, Filename Expansion](https://www.gnu.org/software/bash/manual/html_node/Filename-Expansion.html). Post: `~/texts/napkincode/rm_glob_hidden_log.md`.

**Status.** Behaviour documented in the Bash manual; verify the link on the day of scripting.

---

## A file in `.gitignore` still shows up in commits

**Story.** A file already tracked by Git keeps appearing in `git status` after it is added to `.gitignore`. Ignore rules apply only to untracked files; the file has to be removed from the index with `git rm --cached`.

**Why a short.** A "do not enter" sign that does not apply to someone already inside. Weaker as a picture than the other explainers; it needs a strong physical metaphor.

**Location.** An office with a new "staff only" sign on the door, and the person it targets already sitting at a desk inside.

**Sources.** [git-check-ignore](https://git-scm.com/docs/git-check-ignore) · [git-rm](https://git-scm.com/docs/git-rm). Post: `~/texts/napkincode/published/gitignore_tracked_file.md`.

**Status.** Behaviour documented in Git.

---

## One `True` in `__exit__` hides an exception

**Story.** When a `with` block raises, Python passes the exception to `__exit__`. If `__exit__` returns a true value, the exception is treated as handled and disappears without a traceback.

**Why a short.** An error thrown out of a room and silently caught by the doorman. Weaker as a picture than the other explainers; it needs a strong physical metaphor.

**Location.** A nightclub door; a doorman catches whatever is thrown out and pockets it.

**Sources.** [Python docs, object.__exit__](https://docs.python.org/3/reference/datamodel.html). Post: `~/texts/napkincode/published/with_exit_swallows.md`.

**Status.** Behaviour documented in the Python docs.

---

## `return` inside `finally` swallows the exception

**Story.** `finally` always runs. If it contains `return`, `break` or `continue`, control leaves that way and the exception from `try` is discarded without a traceback.

**Why a short.** The alarm is going off, and the last person out switches it off on the way. Weaker as a picture than the other explainers; it needs a strong physical metaphor.

**Location.** An office with a fire alarm; the last person leaving flips the alarm off at the door.

**Sources.** [Python docs, the try statement](https://docs.python.org/3/reference/compound_stmts.html). Post: `~/texts/napkincode/published/finally_swallows_exception.md`.

**Status.** Behaviour documented in the Python docs.

---

## Lambdas in a loop all see the last value

**Story.** `[lambda: i for i in range(3)]` gives three functions that all return 2. Closures capture the variable, not its value at creation, and read it when called.

**Why a short.** Three notes that all point at the same whiteboard, read after it was overwritten. Weaker as a picture than the other explainers; it needs a strong physical metaphor.

**Location.** A classroom; three students copy "look at the board" instead of what is written on it.

**Sources.** [Python FAQ, lambdas in a loop](https://docs.python.org/3/faq/programming.html). Post: `~/texts/napkincode/python-closures/late_binding_lambda.md`.

**Status.** Behaviour documented in the Python FAQ.

---

## `[[]] * 3` is one list three times

**Story.** `[[]] * 3` creates three references to the same inner list. Append to one row and all three change.

**Why a short.** Three mailboxes with the same back, so a letter in one appears in all. Weaker as a picture than the other explainers; it needs a strong physical metaphor.

**Location.** An apartment lobby; three mailboxes share one compartment behind the doors.

**Sources.** [Python FAQ, multidimensional lists](https://docs.python.org/3/faq/programming.html). Post: `~/texts/napkincode/published/python_list_multiplication.txt`.

**Status.** Behaviour documented in the Python FAQ.

---

## `True`, `1` and `1.0` are one dictionary key

**Story.** In Python `True == 1 == 1.0` and they hash the same, so as dictionary keys they overwrite each other. Values from different sources silently collapse into one entry.

**Why a short.** Three different guests get the same hotel room key. Weaker as a picture than the other explainers; it needs a strong physical metaphor.

**Location.** A hotel reception; three guests are handed the same room key one after another.

**Sources.** [Python docs, mapping types](https://docs.python.org/3/library/stdtypes.html). Post: `~/texts/napkincode/python_equal_numeric_keys.md`.

**Status.** Behaviour documented in the Python docs.

---

## `hash(-1) == hash(-2)`

**Story.** In CPython a small integer hashes to itself, except -1. The C API uses -1 to signal an error from a hash function, so `hash(-1)` returns -2.

**Why a short.** A number that cannot be itself because its name is reserved as the alarm signal. Weaker as a picture than the other explainers; it needs a strong physical metaphor.

**Location.** A cloakroom; ticket number -1 is the "lost ticket" alarm, so the attendant hands out -2 instead.

**Sources.** Post: `~/texts/napkincode/python_hash_minus_one.md`.

**Status.** The post has no source list; confirm against CPython source (`long_hash`) before scripting.

---

## `0.1 + 0.2 != 0.3`

**Story.** Binary floating point cannot store 0.1 or 0.2 exactly, so their sum is 0.30000000000000004.

**Why a short.** The best known gotcha; needs a fresh picture to earn a short. Weaker as a picture than the other explainers; it needs a strong physical metaphor.

**Location.** A pharmacy scale that can only weigh in binary fractions and never lands on 0.3.

**Sources.** [Python tutorial, floating-point arithmetic](https://docs.python.org/3/tutorial/floatingpoint.html). Post: `~/texts/napkincode/published/float_01_02.md`.

**Status.** Behaviour documented in the Python docs.

---

## NaN is not equal to itself

**Story.** By IEEE 754, NaN compares unequal to everything, including itself, so `x == x` is false and NaN breaks lookups and sorting.

**Why a short.** A person who fails to recognise themselves in a mirror. Weaker as a picture than the other explainers; it needs a strong physical metaphor.

**Location.** A passport control booth; the officer compares a traveller with their own photo and refuses.

**Sources.** [Python docs, value comparisons](https://docs.python.org/3/reference/expressions.html#value-comparisons). Post: `~/texts/napkincode/published/nan_not_equal.md`.

**Status.** Behaviour documented in the Python docs and IEEE 754.

---

## Facebook cuts Vine off from your friends (2013)

**Story.** Facebook gave apps a way to find your friends, and much of the platform's growth rode on it. When a competing video service, Vine, arrived, Facebook switched off its access to friend finding. The UK competition regulator later took the episode apart separately, next to the wider tightening of friend data in 2014–2015.

**Why a short.** The landlord switches off the water for a tenant who has become a competitor. A clean case of platform risk with a single click as its climax.

**Location.** A party where everyone knows each other; the new guest with a camera walks in, and the host quietly takes the guest list out of his hands.

**Sources.** [Competition and Markets Authority, Appendix J: Facebook Platform and API access](https://assets.publishing.service.gov.uk/media/5efb1dd2d3bf7f7699160dd6/Appendix_J_-_Facebook_Platform_and_API_access_v4.pdf). Context in [research/mini-apps/ECONOMICS.md](../research/mini-apps/ECONOMICS.md), "Three conflicts".

**Status.** The research cites the CMA appendix for the cut-off; the exact date and wording should be read from the appendix before scripting.

---

## A quiz that collected your friends (Kogan, Cambridge Analytica)

**Story.** Under Facebook's old rules an app could read not only the data of the person who installed it but also data about that person's friends. Aleksandr Kogan's personality test used exactly that: a few participants opened the door to people who had never taken the test. In July 2019 the FTC published its case and settlements with Kogan and Alexander Nix.

**Why a short.** One permission dialog, and the data of people who never clicked anything leaves the building. A technical mechanism with a famous ending.

**Location.** A dorm-style office with a quiz on a screen; behind the person who clicks "Allow", a whole wall of friends' profile cards slides into the app.

**Sources.** [FTC, Cambridge Analytica case and settlements, 24.07.2019](https://www.ftc.gov/news-events/news/press-releases/2019/07/ftc-sues-cambridge-analytica-settles-former-ceo-app-developer) · [CMA, Appendix J](https://assets.publishing.service.gov.uk/media/5efb1dd2d3bf7f7699160dd6/Appendix_J_-_Facebook_Platform_and_API_access_v4.pdf).

**Status.** The mechanism and the settlements are in the FTC release. Numbers of affected people are not in the research; take them from the FTC documents if needed.

---

## Ten weeks from "Super App" to shutdown (Snap, 2022)

**Story.** In June 2020 Snap launched Minis, small HTML5 services right inside a chat: plan a movie with friends, meditate together with Headspace. On 21 June 2022 Evan Spiegel told Axios about the long-term goal of a "Snapchat Super App". On 31 August he wrote to employees that Snap was stopping investment in Minis, Games and several other products.

**Why a short.** A grand plan in one interview and its burial in an internal letter ten weeks later.

**Location.** A glass office in California: the interview on a big screen in summer, then the same room with the letter on a laptop and the Minis icons going dark.

**Sources.** [Snap, Partner Summit 2020](https://s25.q4cdn.com/442043304/files/doc_news/archive/a62a03fb-1ed3-48cc-869a-d55efce55ea1.pdf) · [Axios, 21.06.2022](https://www.axios.com/2022/06/21/snap-evan-spiegel-elon-musk-super-app-twitter) · [Evan Spiegel, letter to employees, 31.08.2022](https://newsroom.snap.com/restructuring-and-refocusing-our-business?lang=en-US).

**Status.** Dates are in the primary texts. The letter cites slowing growth and cost cuts; it does not show that the West rejected mini apps as a format, and the end of investment is not the last day each Mini worked.

---

## "Web apps are your SDK" (Apple, 2007–2008)

**Story.** In June 2007 Apple invited outside developers to build for the iPhone, and the tool on offer was the web. A year later, on 10 July 2008, the App Store opened with 500 apps, and on 14 July Apple announced more than 10 million downloads in the first weekend.

**Why a short.** A company says one thing and within a year does the opposite, and the opposite becomes an industry.

**Location.** A 2007 keynote hall with the first iPhone on the screen, then a developer's desk in 2008 with an App Store download counter spinning.

**Sources.** [Apple, iPhone to Support Third-Party Web 2.0 Applications, 11.06.2007](https://www.apple.com/uk/newsroom/2007/06/11iPhone-to-Support-Third-Party-Web-2-0-Applications/) · [Apple, The App Store turns 10](https://www.apple.com/newsroom/2018/07/app-store-turns-10/) · [Apple, first weekend downloads, 14.07.2008](https://www.apple.com/newsroom/2008/07/14iPhone-App-Store-Downloads-Top-10-Million-in-First-Weekend/).

**Status.** Checked against Apple's releases. 500 apps is the launch-day catalog; Apple's 14 July release already speaks of more than 800.

---

## The game was the ad (Flash portals, 2000–2021)

**Story.** On Newgrounds, automatic publishing started on 6 April 2000. A portal could pay a Flash developer to put its splash screen, logo and link inside the game. The game was copied from site to site, and every copy brought visitors back to the sponsor: the author got paid before any player paid anything. Adobe ended Flash Player support on 31 December 2020 and began blocking Flash content on 12 January 2021, and a whole catalog stopped running.

**Why a short.** An unusual business model with a sharp ending: a sponsor's logo spreading like a virus, then one date switches the whole world off.

**Location.** A bedroom with a CRT and a Flash game on screen; the sponsor's logo flies from site to site, and at the end every window shows a grey plugin placeholder.

**Sources.** [Tom Fulp, The Portal 25th Anniversary](https://www.newgrounds.com/bbs/topic/1544355/1) · [John Cooney, The Flash Games Postmortem, GDC 2017](https://media.gdcvault.com/gdc2017/Presentations/Cooney_John_Flash_Games_Postmortem.pdf) · [Adobe, Flash Player End of Life](https://www.adobe.com/products/flashplayer/end-of-life.html).

**Status.** The sponsor model is Cooney's recollection as a developer; the dates are Fulp's and Adobe's.

---

## "They didn't copy us, at all" (Happy Farm and FarmVille)

**Story.** At the end of 2008 the Shanghai studio Five Minutes released Happy Farm, and in April 2009 it came to Tencent. FarmVille came out on Facebook in June 2009, and the popular story says Zynga copied the Chinese farm. The supposed victim, Five Minutes co-founder Season Xu, says: "they didn't copy us, at all". Mark Pincus, for his part, called Happy Farm's success a signal of demand and Farm Town on Facebook a reason to hurry.

**Why a short.** A plagiarism story where the supposed victim defends the supposed thief. It is about the difference between seeing a market and copying a design.

**Location.** Two studios side by side: a small Shanghai office and a San Francisco open space, each with its own farm on the monitors.

**Sources.** [Game Developer, Forty-Five Minutes With Five Minutes, 18.03.2011](https://www.gamedeveloper.com/business/forty-five-minutes-with-five-minutes) · [Mark Pincus, FarmVille thread, 31.12.2020](https://threadreaderapp.com/thread/1344742333443493889.html) · [Zynga, S-1](https://www.sec.gov/Archives/edgar/data/1439404/000119312512113668/d312579ds1.htm).

**Status.** Both are participants' recollections; the release month is confirmed by Zynga's S-1.

---

## Seven cents out of ten (Zynga and Facebook Credits)

**Story.** A player bought Facebook Credits at 10 cents each and spent them in a Zynga game; Facebook passed 7 cents to Zynga. From 1 July 2011 Facebook's payments became mandatory for game developers. When Zynga prepared its IPO, the SEC asked it to explain how Facebook's changes to channels and payments had affected its growth, and Zynga's lawyers could account for only part of it.

**Why a short.** The platform tax shown on one coin, plus a regulator asking "how much did the landlord cost you?" and getting no full answer.

**Location.** A farm game on a monitor; every coin a player drops passes through a toll booth before it reaches the studio.

**Sources.** [Zynga, S-1 (search "$0.07")](https://www.sec.gov/Archives/edgar/data/1439404/000119312512113668/d312579ds1.htm) · [SEC letter to Zynga, question 8](https://www.sec.gov/Archives/edgar/data/1439404/000000000011054222/filename1.pdf) · [Zynga's response, 21.09.2011](https://www.sec.gov/Archives/edgar/data/1439404/000119312511253371/filename31.htm) · [Facebook, S-1/A](https://www.sec.gov/Archives/edgar/data/1326801/000119312512235588/d287954ds1a.htm).

**Status.** The 7 of 10 cents and the mandatory date are in the filings. The filings give no control group, so the lost revenue cannot be computed.

---

## The book shop that lost its links (VK, 2009)

**Story.** In 2009 developer Yuri Beznos built book recommendations on VK that led the reader to a shop. VK restricted external links, and the path from recommendation to purchase disappeared. By 2011 VK's head of development Andrey Rogozov said links and third-party ads were allowed again, but the orders lost in between did not come back.

**Why a short.** A small developer's business ends with one line in the platform rules. It pairs with the Happy Farmer story but from the side of someone without a license deal.

**Location.** A cozy Russian bookshop on one side and a VK app on a 2009 monitor on the other; the bridge between them is pulled away.

**Sources.** [Sekret Firmy, VK developers, 02.11.2009](https://www.kommersant.ru/doc/1260805) · [Andrey Rogozov interviewed by Elnara Petrova, 04.05.2011](https://detector.media/withoutsection/article/62495/2011-05-04-andrey-rogozov-khoroshaya-platforma-kak-yadernoe-oruzhye-esly-u-vashykh-konkurentov-ee-net-to-ony-v-bede/).

**Status.** Beznos's account is from the 2009 report; no figures for the lost sales.

---

## The host sees everything (What WeChat Knows, 2025)

**Story.** Researchers studied 104 popular WeChat mini programs and decrypted their network traffic. In 76% of the decrypted traces the host, WeChat itself, received detailed data about what the user viewed inside someone else's service.

**Why a short.** An explainer about the price of convenience: the shell that protects you from third-party code also watches every shop you visit inside it.

**Location.** A Chinese shopping street seen through a phone; every shop window has a quiet observer standing in its reflection.

**Sources.** [PoPETs 2025, issue 4, What WeChat Knows](https://petsymposium.org/popets/2025/popets-2025-0163.php).

**Status.** The 76% is a share of decrypted traces in the sample, not of apps or users. Keep that denominator in the script.

---

## Apple turns off paid posts in Telegram (2022)

**Story.** On 28 October 2022 Durov announced that, after Apple's request, the sale of access to individual posts through third-party payment bots was switched off on iOS. In June 2024 Telegram introduced Stars as a way to buy digital goods within store rules, and showed it on a demo cake in @DurgerKingBot: pay in Stars, get the Stars back.

**Why a short.** An app that hosts other apps is itself a tenant in someone else's store, and the cake is a ready-made visual punchline.

**Location.** A Telegram chat on an iPhone, the "pay" button disappearing; later the same chat with a cake bought for Stars.

**Sources.** [Pavel Durov, paid posts on iOS, 28.10.2022](https://t.me/durov/199) · [Telegram, Telegram Stars, 06.06.2024](https://telegram.org/blog/telegram-stars).

**Status.** Both events are in primary posts. The demo shows the offer as of the announcement date; the live bot may differ today.

---

## Your server renders Facebook's page (FBML, 2007–2012)

**Story.** In early Facebook Canvas apps, Facebook's server called the developer's callback URL, took back special FBML markup and built the page from it. The app's page depended on both the author's server and Facebook's rules for converting markup. On 5 July 2012 FBML stopped working, and every app that still used it had to be rewritten.

**Why a short.** An architecture explainer of the monkey-patch kind: the request goes the "wrong" way, from the platform to you.

**Location.** A server room in 2008: a request from the big blue data center lands at a small developer's rack, which sends back a page; in 2012 the cable is cut.

**Sources.** [Wiley technical guide, chapter 1, figures 1-16 and 1-17](https://catalogimages.wiley.com/images/db/pdf/9780470277959.excerpt.pdf#page=15) · [Meta, FBML removal plan, 2012](https://developers.facebook.com/docs/graph-api/changelog/non-versioned-changes/jan-1-2012) · [Meta, FBML removal, 05.07.2012](https://developers.facebook.com/docs/graph-api/changelog/non-versioned-changes/jul-5-2012).

**Status.** Mechanism from the Wiley figures; dates from Meta's changelog.

---

## A program inside a message (Telegram Widgets, 2026)

**Story.** On 9 November 2026, Bot API 10.4 added widgets: the code of a small program travels in the message itself, QuickJS executes it, and the client draws the allowed changes. Forward the message and you forward a working copy. An ordinary mini app, in Telegram's own comparison, is loaded from a server into a WebView.

**Why a short.** A fresh technical novelty with a clear "how it works": the message stops being text and becomes a program.

**Location.** A chat in close-up; a message bubble opens up like a little machine with gears, and a forwarded copy keeps turning in another chat.

**Sources.** [Telegram, Widgets](https://core.telegram.org/bots/widgets) · [Telegram, Bot API changelog, 09.11.2026](https://core.telegram.org/bots/api-changelog#november-9-2026).

**Status.** From Telegram's documentation; adoption is unknown.

---

## Habitat: the doll money machine (1986)

**Story.** In Lucasfilm's online world Habitat a vending machine sold a doll for 75 tokens, and the pawn machine across town bought it back for 100. A few players spent the night shuttling between the two, saved up for a crystal ball (sold for 18,000, pawned for 30,000) and ended up with hundreds of thousands of tokens each. In the morning the developers' daily database report showed that the money supply had quintupled overnight. Asked where the money came from, the players answered: "We got it fair and square! And we're not going to tell you how!" They told only after much pleading, and later spent the fortune on treasure hunts for everyone.

**Why a short.** A ready-made economy bug story with setup, escalation and payoff. It carries a moral every developer knows: never trust what the client sends. The same paper states it almost word for word: "The backend shall not assume the validity of anything a player computer tells it."

**Location.** A pixel Commodore 64 town: the vending machine, the pawn shop, avatars running back and forth while night turns to day. Last shot: the daily report screen with the jumped number.

**Sources.** Chip Morningstar and F. Randall Farmer, [The Lessons of Lucasfilm's Habitat](https://www.crockford.com/ec/lessons.html). Background in [research/mini-apps/RESEARCH.md](../research/mini-apps/RESEARCH.md).

**Status.** Prices, the "quintupled overnight" line and the players' reply checked against the paper. The paper gives no absolute money supply figure and does not say whether the players kept their balances.

---

## Alipay copied WeChat's sample code (2017)

**Story.** Alipay opened a developer test of its mini programs. Readers found pieces of WeChat's code in the documentation samples, and the Alipay team publicly admitted the copying and replaced the code.

**Why a short.** The copy-paste every developer is ashamed of, done by two tech giants and caught in public.

**Location.** An open-plan office at a Chinese tech company: two monitors side by side with the same code, a developer comparing them and slowly turning to the camera.

**Sources.** Statement of the Alipay team via Jiemian, [Sina Tech, 18.08.2017](https://tech.sina.com.cn/i/2017-08-18/doc-ifykcppx9442841.shtml). Context in [research/mini-apps/RESEARCH.md](../research/mini-apps/RESEARCH.md), section on Alipay.

**Status.** Proven for that documentation sample only; the origin of the whole engine is a separate question.

---

## The farm killed by its upstream ("Happy Farmer", 2009–2011)

**Story.** A VK hit: players spent about 19 million dollars on it in 2009. The game was licensed from the Chinese company Elex. When the Chinese developer stopped shipping updates, the Russian publisher could do nothing, and the game died.

**Why a short.** Dependency on someone else's code, shown on a farm. Familiar to anyone whose project rests on one third-party library.

**Location.** A virtual farm slowly fading: beds empty out, players leave, and in a window in the background hangs "no updates".

**Sources.** [Vedomosti, 18.10.2011, "Неконтактный фермер"](https://www.vedomosti.ru/technology/articles/2011/10/18/nekontaktnyj_fermer) · [Kommersant FM, 12.12.2011](https://www.kommersant.ru/doc/1605456).

**Status.** The 19 million is player spending per Vedomosti; Kommersant FM says 20 million and uses the looser "earned". The publisher's profit is unknown.

---

## 1.7 billion for tokens that never existed (TON, 2018–2026)

**Story.** Telegram sold investors the rights to future Grams. A court blocked the token delivery; Telegram returned more than 1.2 billion dollars and paid an 18.5 million fine. In 2026 Toncoin was renamed Gram.

**Why a short.** An ending with a twist: the name came back, but the deals behind it are entirely different.

**Location.** A New York courtroom, then an exchange ticker board: the word "Gram" goes dark and lights up again years later.

**Sources.** [US District Court SDNY, Document 227](https://law.justia.com/cases/federal/district-courts/new-york/nysdce/1%3A2019cv09439/524448/227/) · [SEC, settlement with Telegram](https://www.sec.gov/newsroom/press-releases/2020-146) · [Pavel Durov, What Was TON And Why It Is Over](https://telegra.ph/What-Was-TON-And-Why-It-Is-Over-05-12) · [Durov, Toncoin's new name, 01.06.2026](https://t.me/durov/521).

**Status.** Dates and sums are in the documents. The original Gram buyers, Stars holders and owners of today's Gram take part in different transactions; do not merge them into one "Durov currency".

---

## How a mini app knows who you are (BBS 1988 vs signed launch parameters)

**Story.** A BBS launched an external game and told it who was calling through a text file, DOOR.SYS: name, port, time left. Anyone could fake it. Today a messenger hands the app its launch parameters with a cryptographic signature, and the app checks it.

**Why a short.** An IT explainer of the same kind as monkey patching: short, with a clear "then, now, and why".

**Location.** A room with a modem and a CRT monitor from the late 80s, then a cut to a modern phone.

**Sources.** [DOORWAY, DOOR.SYS documentation, 1988 revisions](https://files.mpoli.fi/unpacked/software/dos/bbs/drwy231.zip/doorsys.doc) · [VKCOM, launch parameters](https://github.com/VKCOM/vk-apps-launch-params/tree/32ca3b7088b0ca9038ff252f72faeea514d31856).

**Status.** The link between DOOR.SYS and launch parameters is an engineering analogy, not a documented lineage.

---

## France invented the app store in 1982 (Minitel)

**Story.** The French state gave Minitel terminals away for free, and other companies' services were paid for through the phone bill. By the end of 1988 there were 4.2 million terminals.

**Why a short.** A hook for an "it has all been done before" short.

**Location.** A French living room of the 80s with a Minitel on the table, a phone bill next to it.

**Sources.** [Cour des comptes, report on Télétel, 1989](https://bib.kuleuven.be/rbib/collectie/archieven/dit/1989-3.pdf) · [Assemblée nationale, answer on the terminals, 10.06.1985](https://archives.assemblee-nationale.fr/7/qst/7-qst-1985-06-10.pdf).

**Status.** 4,228,000 terminals and 60 million connection hours in 1988 per the auditors; these are different units (installed base and usage).

---

## Mini apps are older than you think (Java, 1995)

**Story.** In the 1995 Java white paper Sun literally writes "applets (mini-applications)".

**Why a short.** A short fact with the document in frame.

**Location.** A mid-90s office with a beige PC and the HotJava browser on screen.

**Sources.** [Sun, The Java Language Environment, section 9.1.2](https://www.stroustrup.com/1995_Java_whitepaper.pdf).

**Status.** Dates the use of the phrase in a document; the technical meaning is narrower than today's mini apps.

---

## The forgotten farms of QQ (2011)

**Story.** In its 2011 report Tencent admitted that some QQ accounts had been created only for QQ Farm or QQ Ranch and were abandoned once those games got old. A platform depends on someone else's game too. Next to it: Facebook, which got 12% of its revenue from Zynga alone.

**Why a short.** The dependency runs both ways: the host needs the hit as much as the hit needs the host.

**Location.** A Chinese internet cafe: rows of screens with a farm game, the seats emptying one by one.

**Sources.** [Tencent, Interim Report 2011](https://static.www.tencent.com/storage/uploads/2019/11/09/2b2671615b3cb37ca3653c6283b379c1.pdf) · [Facebook, S-1/A, 16.05.2012](https://www.sec.gov/Archives/edgar/data/1326801/000119312512235588/d287954ds1a.htm).

**Status.** The 12% includes Zynga's payments and its own ad purchases; the separate ~7% is other advertisers on Zynga's pages. Do not add the two up as one company's payments.

---

## Allen Zhang's bus station (WeChat, 2016)

**Story.** The creator of WeChat saw posters at Shenzhen airport with a QR code that led to subscribing to a company, while the passer-by wanted the service on the poster. From this came the principle "finish the task and leave" and mini programs: scan a code at the bus station, buy a ticket, catch the bus.

**Why a short.** A product insight story: the gap between what a person needs and what the interface offers.

**Location.** A Chinese bus station and an airport hall with QR posters.

**Sources.** [Transcript of Zhang's talk, 28.12.2016](https://www.yicai.com/news/5192929.html).

**Status.** The bus station is Zhang's own thought experiment from the talk, not a real case.
