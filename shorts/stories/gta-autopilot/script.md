# Self-driving cars learned to see in GTA V

Status: staged in `story.js`, ready for voice recording. Beat lengths are estimates until the voice is recorded.

## Staging

| Beat | Place | Picture and action |
| --- | --- | --- |
| street | German street, day (`block-exterior` twice, facing, with trees; a block across each end behind a cross street) | The camera car of a street dataset, roof rig with a stereo pair, drives down a tree-lined street past people on the pavements. Cut to its roof view ahead; at "every pixel labelled" the picture snaps into its label image: road purple, pavement pink, trees green, a pedestrian red, a pole grey. |
| hand | Annotator's flat, evening (`german-flat`) | A woman at the pine table under the pendant lamp, a pile of street prints beside her, colouring one print with a felt tip. Close from the side: the label colours creep up the print stroke by stroke. |
| game | Institute office, afternoon (`faculty-office`) | Stephan walks in with a game case and puts it down next to his colleague's keyboard. Close on the case: its sleeve is a Los Santos sunset. |
| city | Los Santos (`boulevard` at sunset, then the `dusk` boulevard) | Cars, a box truck and people on the palm boulevard at sunset; after dark the signs and lamps are lit. Twice the picture flickers into its labels for a frame. |
| tap | Inside the computer (`pc-interior` with `gpu`) | Pulses run along the bus from the processor to a person-sized graphics card. Stephan walks in through the case and types on a laptop standing on a capacitor; its lead is clipped to the bus, its screen turns from the city to its labels. |
| labelled | Los Santos after dark, from above | The whole boulevard in label colours: cars dark blue, people red crossing, palms green, buildings grey. |
| frames | Institute copy room (`print-room`); the flat | The copier pours out labelled Los Santos frames one after another, the stack on the counter grows. Cut to the annotator, still on her one print; she sinks back in her chair. |
| works | German street, day | The camera car again; from its roof, in label colours, a man (red) crosses and the car stops for him. |
| school | Los Santos after dark | A column of four camera cars with roof rigs rolls down the boulevard. |
| end | Los Santos junction with a red light (two `enforcementCamera` masts with `camera: false`, one for each direction) | A red sedan runs the red light, a camera car follows it through. Cut: the camera car climbs the kerb, honks a pedestrian out of the way and drives on along the pavement between the palms and the shop fronts. |

The prints, the copier pages, the laptop screen and the game sleeve are frames rendered by the engine from this story's own sets: `street-photo.png` and `street-labels.png` from the roof of the camera car, `ls-labels.png` from the Los Santos boulevard, `ls-photo.png` from the sunset shot. Re-render them when the sets change (story times 6.59/6.61, 43.37, 27.0).

## Fact notes

- Source: Stephan R. Richter, Vibhav Vineet, Stefan Roth, Vladlen Koltun, "Playing for Data: Ground Truth from Computer Games", ECCV 2016 ([arXiv 1608.02192](https://arxiv.org/abs/1608.02192)). Authors at TU Darmstadt (Richter, Roth) and Intel Labs (Vineet, Koltun).
- Method: the authors' software sits between the game and the graphics hardware and watches the rendering commands, so the resources a frame is drawn from (meshes, textures, shaders) identify the objects; that is what the script calls wiretapping the line between the game and the graphics card. Labels then propagate across frames, so a human assigns classes to a small number of resources instead of drawing every frame.
- Numbers checked against the paper: about 25,000 frames; about 7 seconds of annotation time per image on average; Cityscapes reports about 90 minutes per image ("an hour and a half"); a network trained on the game data plus one third of the CamVid training set beats one trained on the whole CamVid training set.
- "Soon GTA V becomes a driving school": Craig Quiter's DeepDrive (from 2015) and its OpenAI Universe integration (January 2017, The Register); Princeton researchers training and testing self-driving models in GTA V (Bloomberg, 17 April 2017).
- "Stephan Richter reaches for Los Santos": he is the first author; who in the team had the idea is not documented. "A network that has played GTA": trained on the game frames plus a third of CamVid.
- Not used, unconfirmed: reports that Take-Two shut these projects down.
- Staging, not documented: the annotator at home (Cityscapes annotation was done by paid annotators; where is not described), the copy room and paper prints (all of it was digital), the laptop inside the computer (a metaphor for the interception), the camera car's look, the red light and the pavement drive (the punchline, not an event).
