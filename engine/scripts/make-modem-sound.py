"""Synthesize a 300-baud modem connecting, the way an early-1980s acoustic coupler sounded.

Tone dialling (DTMF), a pause, the answering modem's carrier (2225 Hz), then both Bell 103 carriers
keying data: the calling side shifts between 1070 and 1270 Hz, the answering side between 2025 and
2225 Hz, 300 bits per second each, with a little line hiss. Not the 1990s dial-up handshake, which came
with much faster modems.

Usage: python3 scripts/make-modem-sound.py assets/sounds/modem-300.wav
"""
import math
import random
import struct
import sys
import wave

RATE = 22050
DTMF = {'5': (770, 1336), '5b': (770, 1336), '2': (697, 1336), '8': (852, 1336), '0': (941, 1336),
        '1': (697, 1209), '9': (852, 1477), '4': (770, 1209), '7': (852, 1209)}


def tone(freqs, seconds, level=.3):
    n = int(seconds * RATE)
    return [level * sum(math.sin(2 * math.pi * f * i / RATE) for f in freqs) / len(freqs) for i in range(n)]


def silence(seconds):
    return [0.0] * int(seconds * RATE)


def fsk(space, mark, seconds, rng, level):
    """Frequency-shift keying at 300 baud with continuous phase."""
    out, phase, bit_len = [], 0.0, RATE / 300
    bits = int(seconds * 300)
    for b in range(bits):
        f = mark if rng.random() < .55 else space
        for _ in range(int(bit_len)):
            phase += 2 * math.pi * f / RATE
            out.append(level * math.sin(phase))
    return out


def main():
    rng = random.Random(1986)
    samples = silence(.15)
    for digit in '5552190':
        samples += tone(DTMF.get(digit, (770, 1336)), .09) + silence(.06)
    samples += silence(.45)
    samples += tone([2225], .9, .22)                       # answer carrier
    calling = fsk(1070, 1270, 1.8, rng, .16)
    answering = fsk(2025, 2225, 1.8, rng, .14)
    samples += [a + b for a, b in zip(calling, answering)]
    samples += silence(.1)
    # Line hiss and a soft fade at both ends.
    n = len(samples)
    for i in range(n):
        fade = min(1.0, i / (RATE * .02), (n - i) / (RATE * .15))
        samples[i] = (samples[i] + rng.uniform(-.012, .012)) * fade
    with wave.open(sys.argv[1], 'wb') as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, s)) * 32000)) for s in samples))


if __name__ == '__main__':
    main()
