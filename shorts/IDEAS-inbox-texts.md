# Short ideas inbox: ~/texts

Sections 1 to 4 are now written out in full in [IDEAS.md](IDEAS.md); this file stays as the index of where each idea came from. Candidates found in the writing workspace `~/texts`. Each line names the hook and the source file; facts and links sit in the source posts (napkincode posts keep them in a hidden `ИСТОЧНИКИ` comment at the end).

## 1. Incidents with stakes

- **Ariane 5 (1996).** Navigation code copied from Ariane 4 converted a float64 to int16; the new trajectory overflowed it, the backup unit ran the same code, the rocket broke up at second 37 with four Cluster satellites on board. `napkincode/published/ariane5_overflow.md`
- **Azure and 29 February (2012).** Certificates valid "today + 1 year" got the date 29.02.2013, which does not exist; VMs failed to start, hosts marked them dead and moved them on, the failure cascaded and Microsoft switched off service management worldwide. `napkincode/published/azure_leap_year_outage.txt`
- **The second 23:59:60.** UTC sometimes has a 61-second minute, POSIX time pretends it does not exist, Google smears it over 24 hours, and the leap second goes away by 2035. `napkincode/published/leap_second.md`
- Cellebrite vs Signal (`codebites/published/cellebrite_signal.md`) is already made as `stories/moxie`.

## 2. Why it is like this (legacy origins)

- **/bin and /usr/bin.** The split comes from the Unix authors running out of space on the PDP-11's first disk; `usr` held the home directories on the second disk. `napkincode/linux_root_directories.md`
- **tar still writes for magnetic tape.** An empty archive is 10,240 bytes of zeros: blocks of 512, records of 20 blocks, gaps between records on tape. `napkincode/tar_block_padding.md`
- **The backslash in Windows paths.** DOS already used `/` for command options when directories arrived, so paths got `\`. `napkincode/windows_backslash.md`
- **The `Referer` typo.** Noticed in the HTTP working group in March 1995 and frozen into the standard; `Referrer-Policy` is spelled correctly. `napkincode/http_referer_typo.md`
- **favicon.ico.** IE5 in 1999 wanted logos in Favorites, could not make the web rewrite its HTML, and hardcoded a request to the site root; browsers still do it. `napkincode/favicon_browser_request.md`
- **`typeof null === "object"`.** In early Netscape, object tags and null shared a zero; compatibility froze the bug into ECMAScript. `napkincode/javascript_typeof_null.md`
- **master in Git never had a slave.** The name meant a master recording (Petr Baudis, 2005). `napkincode/git_master_no_slave.md`

## 3. Gotchas with a visible consequence

These are explainers in the style of monkey-patch: they need a physical metaphor in the picture.

- **`python -O` removes every `assert`.** An access check written as an assert disappears in production without a trace. `napkincode/published/assert_stripped_by_o_flag.md`
- **Docker opens a port past UFW.** The firewall says "denied", and the container is reachable from outside anyway. `napkincode/docker_published_ports_bypass_ufw.md`
- **`sort file > file` empties the file.** The shell truncates the target before the command starts. `napkincode/published/redirect_truncates_input.md`
- **`"moscow.com".strip(".com") == "scow"`.** `napkincode/published/strip_char_set.md`
- **`kill -9` does not kill a process in D state.** `napkincode/published/kill9_uninterruptible_sleep.txt`
- Weaker as pictures but the same series: NaN != NaN, `0.1 + 0.2`, `hash(-1) == hash(-2)`, True/1/1.0 as one dict key, `[[]] * 3`, late-binding lambdas, `return` in `finally`, `__exit__` returning True, `.gitignore` on a tracked file, `rm *.log` and hidden files, TCP without message boundaries, JS `sort()` as strings. All in `napkincode/` and `napkincode/published/`.

## 4. Real stories told inside opinion posts

The post is an argument; the story it cites is the short.

- **Pixar and Toy Story.** Steve Jobs bought Pixar when everyone assumed computer animation would mean fewer animators. After Toy Story the studio hired far more animators than before. A clear reversal, the same kind of story as Moxie. Facts not yet checked against sources. `linkedin/drafts/jevons-software.md`
- **Ghostty closes the door on AI slop.** Agents removed the natural cost of a bad pull request, the project got roughly ten times more bad issues and PRs, and Mitchell Hashimoto rewrote the contribution rules: random AI-generated PRs are closed on sight, repeat offenders banned for good. Source: [ghostty-org/ghostty#10412](https://github.com/ghostty-org/ghostty/pull/10412). `articles/agentic-development/en.md`
- **OpenClaw and the Mac minis.** Peter Steinberger's OpenClaw filled the internet with hustling bots, solo-founder Twitter bought Mac minis to run them, then OpenAI hired Steinberger, and his condition was that OpenClaw stays open source without him. `codebites/published/Питер Штайнбергер – автор OpenClaw, запо.md`
- **Llama on Windows 98.** EXO Labs bought a Pentium II with 128 MB RAM on eBay for £118.88. USB keyboards did not work, so PS/2; the 4 TB USB disk was too big for FAT32, so FTP, and executables ran only after switching to binary mode. mingw failed, Borland C++ 5.02 from 1997 worked, Karpathy's llama2.c got four fixes, and a 260K-parameter model wrote a story about Sleepy Joe. Every step is a beat with its own picture. `codebites/exolabs-day-4/translation_ru.md`
- **Onlook, 25,000 stars.** A popular open-source AI editor with critical RCE and SSRF in its axios, SQL injection in Drizzle, JWT forgery in hono, and no commits to master since February 2025. The author's own audit, so the facts are first-hand. `habr/ai-prototype-debt.md`, `codebites/reviews/onlook/`

## 5. Not story material

- Personal confessions without a mechanism: the $6,000 Bedrock bill, "I'm going to go broke on the API", Product Hunt contacts asking for upvotes, the contractor who sells better than they deliver, Igoryan from the factory to Java backend. They need the author on camera; that is the talking-head format.
- `shorts.mb` is a plan for five talking-head shorts cut from the first LinkedIn post (architecture, Hetzner for four euros, "AI doesn't think for you", testing).
- The rest of `linkedin/drafts/`, `articles/` and `harness.md` are opinions without a plot: "the agent is a junior", prompts as code, tech debt in prototypes, the Japanese sword schools analogy. `articles/rag-ancient/` is research notes.
- `napkincode/topics-banned.md` lists topics never to propose: git reflog, `is` vs `==`, `[[ ]]` vs `[ ]`, SQL NULL.
