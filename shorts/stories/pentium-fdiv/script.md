# The Pentium that could not divide

The story is told as one continuous narration in story steps of 4–8 s, each a continuous piece of action with at most one cut. Places: a staged American college quad in summer and autumn; Nicely's office (chalkboard, his PCs, printouts); Intel's press room; IBM's shipping bay, later Intel's line making keychains; an Intel executive's office; the inside of the chip. One screen, as evidence: the famous division; the other numbers are on paper. The spokesman and the executive are figures of the company, not portraits.

| Beat | Picture and action |
| --- | --- |
| open | Students cross a summer quad between academic wings toward a columned main hall with a cupola. |
| sum | Nicely writes the last line of Brun's sum on the chalkboard (= 1.902160…); the camera swings to his row of PCs. |
| new | Two printouts on his desk, PENTIUM and 486DX2, one line circled in red; the new beige tower behind them. |
| hunt | He kneels among printouts spread over the floor; then he lifts the side panel off the tower and looks inside. |
| october | The same college quad in autumn; the chip lies on the printout, with his hands resting below the desk. |
| report | On the phone to Intel, then he writes his mail, seen from across the room. |
| soon | Colleagues and students crowd round his PCs, pointing. |
| says | The screen: 4195835 / 3145727 = 1.33373906 in red, 486: 1.33382044 in green; the room reacts. |
| knew | Intel's press room: reporters, flashes, the spokesman at the lectern shrugging it off. |
| ibm | IBM's shipping bay: a clerk walks to the door, presses the button, the roller door comes down on the pallets. |
| later | The press room again, more flashes; a padded envelope lands on Nicely's desk. |
| bill | An executive types on a printing calculator; the tape reads 475,000,000.00. |
| cells | Inside the chip: the table lights up; five cells that should read +2 are empty and glow red. |
| keychain | Keychains run on a belt; then the back of one on the executive's desk: Andy Grove's line. |

## Sound

Each place has its own bed: Nicely's office a quiet college room tone, an old fluorescent fitting and the fans and drives of his PCs; the executive's office a hushed empty floor; the shipping bay wind through the open door; inside the chip a thin whine over a mains hum. Actions: floppy and disk seeks, keystrokes from the typing strikes, an old phone picked up and hung up, a chunky button, a roller door rolling down and landing, an envelope dropped on a desk, an electric printing calculator, keys set on a desk. Designed: a PC speaker beep on each wrong answer with a dissonant hit under it, bright swipes on cuts between places, a run of rising ticks as the table lights, three low pulses for the empty cells, a heavy thud on the bill. Recorded sounds are CC0 from Freesound; the designed ones are made by `engine/scripts/make-chip-sounds.py`. Sources are in `engine/assets/sounds/index.js`.

## Fact notes

- Main source: Wikipedia, "Pentium FDIV bug", and the sources it cites, including Nicely's own pages (an archived FAQ at trnicely.net/pentbug).
- Thomas Nicely was a professor of mathematics at Lynchburg College, Virginia, computing with primes, twin primes and related sums (the problem behind his 1995 work on Brun's constant). He noticed inconsistencies on 13 June 1994, shortly after adding a Pentium system to his group of computers, and could not rule out other causes until 19 October 1994. "His code, his compiler, everywhere" summarises that hunt.
- He reported it to Intel on 24 October 1994 and on 30 October emailed academic contacts asking them to test 486-DX4s, Pentiums and Pentium clones. His own example is the reciprocal of the twin prime 824633702441, which the Pentium got wrong beyond about the eighth significant digit. The digits shown on screen for it ("6294086" against "4747045") are illustrative, not Nicely's printout; the 4195835 / 3145727 values are real: correct 1.33382044913624…, Pentium 1.33373906890203….
- Spread: the bug was quickly verified by others and spread on the internet, including Usenet's comp.sys.intel; EE Times reported it in November 1994. "Half the internet" is a figure of speech.
- Intel: it had become aware of the flaw independently by June 1994 and was fixing it without disclosure. Its public line was that an average spreadsheet user would hit it about once in 27,000 years, and it first replaced chips only for users who could show they needed the accuracy.
- IBM: its own analysis claimed an error as often as once every 24 days for a typical spreadsheet user, and on 12 December 1994 it halted shipments of its Pentium-based PCs.
- On 20 December 1994 Intel announced it would replace the processor for anyone who asked ("a week later"). On 17 January 1995 it took a $475 million pre-tax charge for the replacement and write-off.
- Cause: the SRT division algorithm reads a lookup table (a PLA of 2,048 cells, of which 1,066 should hold one of −2, −1, 0, +1, +2). Five cells that should have held +2 were left empty and read as zero. The table on screen is a stylised picture of that (its size and the positions of the empty cells are not the real layout).
- Keychains: the Computer History Museum holds a keychain with a Pentium chip from a batch rejected for the bug, with Andy Grove's words on the back: "Bad companies are destroyed by crises; Good companies survive them; Great companies are improved by them." "The most expensive keychains ever made" is the narrator's joke.
- Staging, not documented: the places, Nicely writing on the board and opening the case, the printouts (the circled digits are illustrative), the crowd, the press conference and its spokesman, IBM's warehouse and clerk, the padded envelope, the keychain line.

Beat lengths are estimates until the voice is recorded.
