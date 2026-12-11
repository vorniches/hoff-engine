"""Generate designed sounds for a story about a Jeep taken over on the highway (CC0, made from scratch).

The hackers retune the car's radio to a hip-hop station at full volume, so the beat here is an original
one: a boom-bap pattern at 92 BPM (kick, snare, hats, a sub bass line and a two-note stab), then played
through a car's door speakers (band-limited, a little saturated). The rest are small sounds of the car
and the cuts between places.

Writes 44.1 kHz mono WAV files into assets/sounds/:
  radio-hiphop.wav   an original boom-bap loop, eight bars, as heard from a car stereo turned all the way up
  knob-dead.wav      a volume knob turned: a run of plastic detent clicks and nothing else
  uconnect-chime.wav the car screen's two-tone chime (a software update starting)
  washer-squirt.wav  a washer pump whine and two jets of fluid hitting the windscreen
  whoosh-road.wav    a fast pass of air and tyre noise for a cut on the road
  hit-road.wav       a low thud with a metallic tail, for the moment the transmission dies
  usb-plug.wav       a USB stick pushed into a port: a short metal scrape and the click of it seating

Usage: python3 scripts/make-jeep-sounds.py [OUT_DIR]
"""
import os
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(2015)


def lowpass(x, cutoff, order=2):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(spec / np.sqrt(1 + (f / cutoff) ** (2 * order)), len(x))


def highpass(x, cutoff, order=2):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    f[0] = 1e-6
    return np.fft.irfft(spec / np.sqrt(1 + (cutoff / f) ** (2 * order)), len(x))


def env(n, attack, decay):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / decay)


def write(path, x, peak=.9):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def kick(n=int(.45 * SR)):
    t = np.arange(n) / SR
    f = 48 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .002, .22)


def snare(n=int(.3 * SR)):
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 190 * t) * env(n, .001, .06)
    noise = highpass(rng.standard_normal(n), 1500) * env(n, .001, .12)
    return body * .6 + noise * .5


def hat(n=int(.08 * SR), open_=False):
    n = int((.25 if open_ else .06) * SR)
    return highpass(rng.standard_normal(n), 7000) * env(n, .0005, .08 if open_ else .018) * .35


def hiphop():
    bpm = 92
    beat = 60 / bpm
    bars = 8
    total = int(bars * 4 * beat * SR) + SR
    out = np.zeros(total)

    def put(x, at, gain=1.0):
        i = int(at * SR)
        j = min(total, i + len(x))
        out[i:j] += x[:j - i] * gain

    # Two-bar pattern on a 16th grid; a swung hat.
    kicks = [0, 7, 10, 16 + 0, 16 + 3, 16 + 10, 16 + 13]
    snares = [4, 12, 16 + 4, 16 + 12]
    sixteenth = beat / 4
    for bar in range(0, bars, 2):
        t0 = bar * 4 * beat
        for k in kicks:
            put(kick(), t0 + k * sixteenth, 1.0)
        for s in snares:
            put(snare(), t0 + s * sixteenth, .8)
        for h in range(32):
            swing = sixteenth * .18 if h % 2 else 0
            put(hat(open_=(h % 8 == 6)), t0 + h * sixteenth + swing, .9 if h % 2 == 0 else .55)
    # Sub bass: a root and a fall, following the kicks.
    notes = [(0, 43.65, 3), (7, 43.65, 2), (10, 38.89, 4), (16, 43.65, 3), (19, 51.91, 2), (26, 49.0, 4), (29, 38.89, 3)]
    for bar in range(0, bars, 2):
        t0 = bar * 4 * beat
        for step, f, length in notes:
            n = int(length * sixteenth * SR)
            t = np.arange(n) / SR
            tone = np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * 2 * f * t)
            put(tone * env(n, .005, length * sixteenth * .9), t0 + step * sixteenth, .7)
    # A dark two-note stab on the off-beats of every other bar.
    for bar in range(1, bars, 2):
        t0 = bar * 4 * beat
        for k, f in [(2, 311.1), (6, 277.2)]:
            n = int(.35 * SR)
            t = np.arange(n) / SR
            chord = sum(np.sign(np.sin(2 * np.pi * f * r * t)) for r in (1, 1.189, 1.498)) / 3
            put(lowpass(chord, 1800) * env(n, .004, .12), t0 + k * beat / 2, .25)
    out = out[:int(bars * 4 * beat * SR)]
    # Door speakers turned all the way up: no deep sub, a peak in the mids, soft clipping.
    out = highpass(out, 70, 2)
    out = lowpass(out, 6500, 2)
    out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 2.4)
    return out


def knob():
    n = int(1.4 * SR)
    out = np.zeros(n)
    t = 0.05
    while t < 1.25:
        m = int(.012 * SR)
        click = highpass(rng.standard_normal(m), 2500) * env(m, .0002, .0025)
        i = int(t * SR)
        out[i:i + m] += click * (.7 + .3 * rng.random())
        t += .055 + .03 * rng.random()
    return out


def chime():
    n = int(1.2 * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for start, f in [(0, 880.0), (.16, 1318.5)]:
        i = int(start * SR)
        m = n - i
        tt = t[:m]
        out[i:] += (np.sin(2 * np.pi * f * tt) + .25 * np.sin(2 * np.pi * 2 * f * tt)) * env(m, .004, .35)
    return lowpass(out, 5000)


def washer():
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    pump = np.sin(2 * np.pi * (380 + 40 * np.minimum(1, t / .2)) * t) * (t < 1.1) * np.minimum(1, t / .05) * .25
    pump = lowpass(pump + .05 * rng.standard_normal(n), 2500)
    out = pump
    for start in (.12, .3):
        i = int(start * SR)
        m = int(.9 * SR)
        jet = highpass(rng.standard_normal(m), 1800) * env(m, .02, .35) * .6
        out[i:i + m] += jet
    return out


def whoosh():
    n = int(1.1 * SR)
    t = np.arange(n) / SR
    shape = np.exp(-((t - .55) / .2) ** 2)
    noise = rng.standard_normal(n)
    # A sweep from low rumble up and back down: band-limited noise, the band riding the shape.
    lo = lowpass(noise, 500) * shape
    hi = highpass(lowpass(noise, 4000), 900) * shape ** 2
    return lo + hi * .6


def hit():
    n = int(2.2 * SR)
    t = np.arange(n) / SR
    thud = np.sin(2 * np.pi * (38 + 60 * np.exp(-t * 18)) * t) * env(n, .002, .45)
    ring = sum(np.sin(2 * np.pi * f * t) * env(n, .001, d) for f, d in [(212, .7), (347, .5), (531, .35)]) * .12
    return thud + ring + lowpass(rng.standard_normal(n), 900) * env(n, .001, .08) * .4


def usb_plug():
    n = int(.4 * SR)
    out = np.zeros(n)
    m = int(.09 * SR)
    out[int(.02 * SR):int(.02 * SR) + m] += highpass(rng.standard_normal(m), 3000) * np.linspace(.15, .4, m)
    m = int(.02 * SR)
    i = int(.12 * SR)
    out[i:i + m] += highpass(rng.standard_normal(m), 1200) * env(m, .0002, .004)
    out[i:i + int(.06 * SR)] += np.sin(2 * np.pi * 2400 * np.arange(int(.06 * SR)) / SR) * env(int(.06 * SR), .0005, .012) * .4
    return out


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
    write(os.path.join(out, 'radio-hiphop.wav'), hiphop(), .85)
    write(os.path.join(out, 'knob-dead.wav'), knob())
    write(os.path.join(out, 'uconnect-chime.wav'), chime(), .7)
    write(os.path.join(out, 'washer-squirt.wav'), washer())
    write(os.path.join(out, 'whoosh-road.wav'), whoosh(), .8)
    write(os.path.join(out, 'hit-road.wav'), hit())
    write(os.path.join(out, 'usb-plug.wav'), usb_plug(), .8)


if __name__ == '__main__':
    main()
