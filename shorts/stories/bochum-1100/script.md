# The Bochum 1100 – shooting script

The voice-over and beat IDs are in `script.json`, the staging in `story.js`. This file is the fact check, the staging plan and the sound.

## Base report

Jeremy Kirk, IDG News Service, two pieces that together are the whole arc:

1. "Criminals pay top money for hackable Nokia phone", 21 April 2009 ([CSO Online](https://www.csoonline.com/article/523356/mobile-security-criminals-pay-top-money-for-hackable-nokia-phone.html)): the €25,000 sale, the police question, Bochum only, SMS codes, the gangs.
2. "Investigators replicate Nokia 1100 online banking hack", 21 May 2009 ([Network World](https://www.networkworld.com/article/781736/data-center-investigators-replicate-nokia-1100-online-banking-hack.html)): the one successful test.

Supporting: Nokia's denial ([Network World, 21 April 2009](https://www.networkworld.com/article/791570/wi-fi-nokia-we-don-t-know-why-criminals-want-our-old-phones.html)), The Register's sceptical take ([Bill Ray, 21 April 2009](https://www.theregister.com/2009/04/21/nokia_1100_scam/)), the price history ([PC-WELT, 21 April 2009](https://www.pcwelt.de/article/1125669/made-in-bochum-kriminelle-zahlen-hoechstpreise-fuer-altes-nokia-handy.html)), the factory closure ([Eurofound](https://www.eurofound.europa.eu/en/publications/all/social-plan-redundant-workers-agreed-nokia-plant-bochum)).

## Facts

| Claim in the VO | Source | Checked |
|---|---|---|
| Investigators saw a transfer of €25,000 for a Nokia 1100, about ten days before 21 April 2009 | CSO (Kirk), quoting Frank Engelsman, Ultrascan | Yes. Network World's same-day piece calls it an offer "up to €25,000" on forums; the May piece says Ultrascan "confirmed one sale" at €25,000 |
| Under €100 new | CSO ("originally sold for under 100 Euros") | Yes |
| The best-selling phone in history, over 250 million sold | [Guinness World Records](https://www.guinnessworldrecords.com/world-records/106742-biggest-selling-mobile-phone): biggest-selling mobile phone, more than 250 million units; [Wikipedia](https://en.wikipedia.org/wiki/Nokia_1100): the milestone was reached in 2008 | Yes. Some lists put the Nokia 1110 close behind at about 248–250 million |
| Police asked Ultrascan about six months earlier; the price rose from about €5,000 | CSO | Yes. PC-WELT gives €300, then €5,000, then €7,500–10,000, then €25,000. "Dutch police" is The Register's wording |
| Ultrascan is a fraud investigator in Amsterdam | PC-WELT ("Ultrascan Advanced Global Investigations, Amsterdam") | Yes |
| Russian, Moroccan and Romanian gangs | CSO, PC-WELT | Yes |
| Only phones made in Bochum, Germany; firmware from about 2002–2003 | CSO (2002), Network World May (around 2003) | Yes; the VO gives no firmware year |
| Banks in Germany and the Netherlands send a one-time code (mTAN) by SMS per transfer | CSO; Network World April (Postbank: "valid only for the requested transfer") | Yes |
| Gangs hold thousands of stolen online banking logins | CSO, PC-WELT ("etliche tausend Kontodaten") | Yes |
| The phone can supposedly be reprogrammed to use someone else's number | CSO, quoting Ultrascan's informant | Yes, as a claim; the VO says "word is" |
| Nokia: no software problem that would allow this | Network World April (emailed statement) | Yes |
| Sceptics: one scammer ripping off another with a magic handset | The Register: "one scammer is simply ripping off another with promises of magic handsets" | Yes |
| A month later Ultrascan got the hacker software, reprogrammed an 1100, cloned a SIM and intercepted an mTAN, "but just one time" | Network World May (Max Becker, Ultrascan) | Yes. Becker: "We've done it once. It looks like we know how to do it." |
| Nokia closed Bochum in 2008 (announced 15 January 2008) and moved production to Romania (Cluj) | Eurofound; Bloomberg | Yes. Production went to Hungary and Romania; the VO names Romania, the main destination |
| "Too expensive" | Eurofound: wage costs in Cluj "a fraction" of Germany's | Yes, as the reason for the move |

Not claimed: that the hack was ever used in a real theft, any arrest, or how many Bochum phones exist (none of the reports has these). The €25,000 in the last beat is the same figure as in `price`.

On screens, staged but true to the reports: the Nokia reply on the investigator's laptop quotes the emailed statement ("We have not identified any phone software problem that would allow alleged use cases"); the classifieds listing, the bank pages and the flashing tool are staging; the type label reads "Type: RH-18" (the 1100's type code) and "Made in Germany".

## Locations

Seven sets, each its own place and hour (engine locations, all `draft`):

- **Back room, night** (`back-room`). Concrete, brick, one enamel lamp low over a wooden table. The deal, the gang, the counting, the ending.
- **Assembly hall, Bochum** (`phone-factory`). 2003: the line running, operators in light-blue shirts, phones on the belt. 2008: the same hall empty, half the light rows out, a crate for Cluj rolled to the shutter.
- **Front of the works, dusk** (`factory-front`). Silver cladding bands, the lit sign on the roof.
- **Phone shop, 2003** (`phone-shop`). A wall of boxes to the ceiling, a queue at the counter.
- **Detectives' office, the Netherlands** (`police-office`). Grey desks, a flat-panel monitor with a classifieds listing, a police jacket on the stand.
- **Investigator's office, Amsterdam** (`canal-office`). Tall windows onto the canal; a desk with a laptop; a workbench where the phone is rewritten.
- **A flat in Germany, evening** (`german-flat`). A pine table under a pendant lamp, a laptop with online banking, a phone.

## Beats

| Beats | Picture |
|---|---|
| scammers | Back room. Over the seller's shoulder: a padded envelope slides across the table; the buyer pins it, a phone comes out face down, he lifts its back off. |
| factory | The battery comes out; close on the type label: Made in Germany. Cut to the Bochum line in 2003: operators at the benches, phones riding the belt. |
| legend | The shop: boxes to the ceiling, a customer takes a box from the counter and leaves, the next steps up. |
| overprice / price | The buyer counts €500 notes from a wad onto a pile; the pile in close-up. |
| climb | The detective's monitor: the same phone listed at €5,000, €7,500, €10,000; he picks up his phone. |
| ask | Amsterdam, the canal behind: the investigator's phone buzzes on the desk; he answers. |
| gangs / convinced | Three men round the table under the lamp, a laptop; the bald one turns a Bochum phone in his fingers. |
| banks / code | The flat: an account holder makes a transfer; her phone buzzes with the code; she types it in; "Ausgeführt". |
| logins / stuck | The gang's laptop: a file of account numbers and PINs; the bank asks for the code; the field stays empty; the buyer, stuck. |
| rumour / number / pocket | A Bochum phone pushed into the light; the account holder's phone stays dark; the thief's phone lights up with her code. |
| denial / doubt | The phone maker's reply on the investigator's screen; the buyer weighs the phone, shakes it at his ear. |
| month / rewrite / catch / once | The workbench: the phone on a cable, the firmware written, a SIM into the reader; the bench phone gets a real code; the second try, nothing. |
| gone / closed / romania | The empty hall in 2008; the sign on the roof goes out at dusk; a crate stencilled CLUJ-NAPOCA RO rolled to the shutter. |
| keep / end | The pile of notes with the phone on top, under the lamp. |

## Sound

Beds per place (CC0, Freesound): the back room a low cellar room tone; the line a conveyor with workers, the empty hall a large room tone, switched by time in the same set; dusk birdsong outside the works; a shop's low chatter; an office; boats on a canal; a quiet flat at night. Actions: the padded envelope, the phone's back and battery, a phone slid on wood, notes counted by hand, a box off the counter, keystrokes where hands type, keypad beeps, a pallet truck on concrete. Designed (`engine/scripts/make-phone-sounds.py`): the phone vibrating on wood, a two-beep text alert, progress blips and a done chirp on the bench, a breaker in the hall, the sign's relay and dying hum, a low hit on €25,000, a tense riser before each code, a falling tone on "once", dry whooshes on the cuts. Sources are in `engine/assets/sounds/index.js`.

Beat lengths are estimates until the voice is recorded.

## LinkedIn text

In 2009, international scammers are hunting for Nokia 1100 phones made at the factory in Bochum, Germany.

The phone is a legend and the best-selling phone in history. But this version is slightly overpriced – €25,000.

Dutch police watch the price climb, from €5,000 to €10,000, so they ask a fraud investigator in Amsterdam what is going on.

The gangs are Russian, Moroccan and Romanian, and they're convinced this phone is the key to other people's bank accounts.

That's because banks in Germany and Holland send a one-time code by text message for every transfer. The gangs already have thousands of stolen logins – they just can't get the codes.

And word is that a Bochum phone can be reprogrammed to answer to someone else's number, so the victim's bank code lands in the thief's pocket.

Nokia says there is no such bug, and sceptics guess it's one crook selling another a magic phone.

A month later the investigators get hold of the hacker software, rewrite one 1100, clone a SIM card and catch a real bank code.

It works exactly once.

The Bochum factory is gone by then. Nokia shut it in 2008 for being too expensive and moved the work to Romania.

Bochum was too expensive for Nokia to keep, and a year later its cheapest phone sells for €25,000.
