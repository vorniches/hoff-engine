# Every Zune 30 freezes on New Year's Eve

Status: staged in `story.js`, ready for voice recording. Beat lengths are estimates until the voice is recorded.

## Staging

| Beat | Place | Picture and action |
| --- | --- | --- |
| freeze | Kevin's kitchen, morning (`kitchen` with a ceiling) | Close on the brown player on the table; Kevin's hand presses it on, the drive spins up, the petal mark and the loading bar come up and the bar stops. Cut wider: he picks it up, holds it out, shakes it. |
| world | a suburban street (`bungalow`); a student's room at night (`dark-room`) | A jogger runs up the walk with her black player, slows to a stop and shakes it. Cut: a student at his desk, the white player on its USB cable to the tower, presses the pad four times and slumps. |
| eve | the same kitchen that night, a party (`kitchen`, prefix `party.`, the lamp on, the street at night outside) | Guests with mugs round the table; Kevin stands among them holding the frozen player and shakes it again. |
| culprit | an office at Microsoft (`exec-office`) | An engineer sets a sixth frozen player down at the end of a row of five on his desk and sits back; push in to the frozen boot screen. |
| count | inside the player (`pc-interior`) | A clerk stands at a stack of calendar blocks, 2004 on top, 2008 at the bottom, a heap of older years beside him. He lifts each year off and tosses it onto the heap: 2004, 2005, 2006, 2007. |
| leap | inside the player | He lifts the last block and turns with it; over his shoulder its top reads "December 2008, 31, day 366". He puts it back on the floor. |
| forever | inside the player, crane up | He lifts it again, puts it back, lifts it again; the camera rises away until he is small on the board. |
| fix | the kitchen after the party, night | The player on the counter by the window between the mugs; its screen dims and goes dark. |
| end | the kitchen, noon on 1 January | Kevin asleep in the chair, the player on its charger. He presses it without looking; it boots, plays "Auld Lang Syne", and he lifts his head. |

## Sound

- Kitchen: fridge hum and birds outside; the player's click, its 1.8-inch drive spinning up and seeking (generated), a dry whoosh on the cut.
- Street: neighbourhood bed and birds, running steps that slow to a stop.
- Student's room: computer fan; the USB connect chime and four clicks.
- Party: a house-party bed, crickets and distant fireworks through the window.
- Microsoft: office room tone, the player set down on the desk.
- Inside the player: the drive's spin and coil hiss as a bed (generated), a rising push into the screen; a lift and a paper thud for every year tossed onto the heap, a drop for every put-back, and a stuttering tick that speeds up as the loop repeats.
- Fix and end: the backlight dying (three falling blips and the screen whine dropping away), the charger blip, and "Auld Lang Syne" (traditional) through a small speaker.
- Generated sounds come from `engine/scripts/make-zune-sounds.py`; recordings are CC0 from Freesound, listed in `engine/assets/sounds/index.js`.

## Fact notes

- Sources: the Zune team's statement on its blog, 31 December 2008 (quoted widely that day, e.g. by Engadget and Gizmodo); the leaked driver source and its analysis, e.g. Dr. Drang, "Zune bug" (leancrew.com, January 2009).
- The Zune 30 went on sale on 14 November 2006, in black, brown and white, with a 30 GB hard disk. Microsoft said only the 30 GB model was affected; the later flash and hard-disk models used different hardware.
- The players froze at the startup screen with the progress bar stopped. They froze at midnight on 31 December local time, so most owners found them frozen that morning; the script says "on the morning of December 31st".
- Microsoft's statement blamed "a bug in the internal clock driver related to the way the device handles a leap year". The script places it "by the afternoon", which fits the US time of the statement.
- The driver for the Freescale MC13783 power-management chip turns the clock's day count since 1 January 1980 into a date. It loops while more than 365 days are left: in a leap year it takes away 366 days only if more than 366 are left; otherwise it does nothing and loops again. On 31 December 2008, day 366 of a leap year, exactly 366 days are left, so the loop never ends.
- Microsoft's advice: disconnect the player, let the battery run all the way down, and wait until after noon GMT on 1 January 2009; then charge it and turn it on. The players then worked normally.
- Staging, not documented: Kevin, his kitchen and the party, the jogger, the student, the engineer and his row of players, the clerk with the calendar blocks (a picture of the loop, not of the hardware), the song on the player at the end.
