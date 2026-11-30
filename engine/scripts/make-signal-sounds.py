"""Generate signal and transition sounds for story playback (CC0, made from scratch by this script).

Writes 44.1 kHz mono WAV files into assets/sounds/:
  dtmf-dial.wav      seven touch-tone digits of a desk phone, 0.12 s on, 0.09 s off (slices in index.js)
  light-zing.wav     a thin rising shimmer: a line of light running out across a map
  light-fizzle.wav   a shimmer that chokes and dies in crackle: the line stops short
  delivered-ding.wav a small bright two-partial bell: something arrived
  value-tick.wav     a dry digital blip: a number on a screen flips
  packet-out.wav     a short downward chirp: a signal leaves down a wire
  riser-light.wav    a three-second swelling riser of filtered noise and a rising tone
  ring-sweep.wav     a soft wide swell that spreads and stops on a bright edge
  sub-hit.wav        a deep cinematic hit with a short bright transient
  whoosh-cut.wav     a quick band-passed noise sweep for cuts

Usage: python3 scripts/make-signal-sounds.py [OUT_DIR]
"""
import math
import os
import struct
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(500)


def t(dur):
    return np.arange(int(SR * dur)) / SR


def env(n, attack, release, curve=2.0):
    e = np.ones(n)
    a = max(1, int(SR * attack))
    r = max(1, int(SR * release))
    e[:a] = np.linspace(0, 1, a) ** curve
    e[-r:] *= np.linspace(1, 0, r) ** curve
    return e


def lowpass(x, cutoff):
    """One-pole low-pass; `cutoff` may be an array (Hz per sample)."""
    c = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = np.exp(-2 * np.pi * c / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def bandpass(x, centre, q=2.0):
    """State-variable band-pass; `centre` may be an array."""
    c = np.broadcast_to(np.asarray(centre, dtype=float), x.shape)
    low = band = 0.0
    y = np.zeros_like(x)
    damp = 1.0 / q
    for i in range(len(x)):
        f = 2 * math.sin(math.pi * min(c[i], SR / 6) / SR)
        high = x[i] - low - damp * band
        band += f * high
        low += f * band
        y[i] = band
    return y


def chirp(f0, f1, dur, shape=1.0):
    tt = t(dur)
    f = f0 + (f1 - f0) * (tt / dur) ** shape
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def save(path, x, peak=0.89):
    x = np.asarray(x, dtype=float)
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(v * 32767)) for v in x))
    print(os.path.basename(path), f'{len(x) / SR:.2f}s')


def dtmf():
    pairs = {'1': (697, 1209), '2': (697, 1336), '3': (697, 1477), '4': (770, 1209), '5': (770, 1336),
             '6': (770, 1477), '7': (852, 1209), '8': (852, 1336), '9': (852, 1477), '0': (941, 1336)}
    out = []
    for d in '5551212':
        lo, hi = pairs[d]
        tt = t(0.12)
        tone = (np.sin(2 * np.pi * lo * tt) + 0.8 * np.sin(2 * np.pi * hi * tt)) * env(len(tt), .004, .01, 1)
        # Through a small phone speaker: band-limited, a little gritty.
        out += [tone, np.zeros(int(SR * 0.09))]
    x = np.concatenate(out)
    x = np.tanh(x * 1.6)
    return bandpass(x, 1100, 0.9) + 0.25 * x


def zing(dur=1.1):
    tt = t(dur)
    f = 900 + 2400 * (tt / dur) ** 1.4
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.35 * np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR)
    shimmer = bandpass(rng.standard_normal(len(tt)), f * 1.5, 6) * 0.6
    trem = 0.75 + 0.25 * np.sin(2 * np.pi * 23 * tt)
    return (tone * 0.5 + shimmer) * trem * env(len(tt), 0.05, 0.25)


def fizzle():
    a = zing(0.75)
    tt = t(0.9)
    crackle = rng.standard_normal(len(tt)) * (rng.random(len(tt)) < 0.06)
    crackle = bandpass(crackle, 2500, 1.5) * env(len(tt), 0.002, 0.6) * 1.5
    drop = chirp(2600, 300, 0.9, 0.5) * env(len(tt), 0.005, 0.7) * 0.4
    tail = crackle + drop
    return np.concatenate([a[:-int(SR * 0.05)], tail])


def ding():
    tt = t(1.4)
    x = (np.sin(2 * np.pi * 1568 * tt) * np.exp(-tt * 4) + 0.5 * np.sin(2 * np.pi * 2349 * tt) * np.exp(-tt * 6)
         + 0.2 * np.sin(2 * np.pi * 3136 * tt) * np.exp(-tt * 9))
    return x * env(len(tt), 0.002, 0.3)


def tick():
    tt = t(0.07)
    return np.sign(np.sin(2 * np.pi * 1800 * tt)) * np.exp(-tt * 70) * 0.6 + rng.standard_normal(len(tt)) * np.exp(-tt * 200) * 0.3


def packet():
    tt = t(0.35)
    return chirp(2200, 500, 0.35, 0.6) * env(len(tt), 0.003, 0.15) * 0.8 + bandpass(rng.standard_normal(len(tt)), 3000, 3) * np.exp(-tt * 20) * 0.3


def riser():
    dur = 3.0
    tt = t(dur)
    noise = bandpass(rng.standard_normal(len(tt)), 300 + 5000 * (tt / dur) ** 2, 1.4)
    tone = chirp(110, 440, dur, 2) * 0.5 + chirp(165, 660, dur, 2) * 0.3
    return (noise + tone) * (tt / dur) ** 2.2 * env(len(tt), 0.01, 0.03)


def sweep():
    dur = 2.4
    tt = t(dur)
    swell = bandpass(rng.standard_normal(len(tt)), 400 + 3000 * (tt / dur), 1.2) * np.sin(np.pi * np.minimum(1, tt / dur * 1.1) / 2)
    pad = (np.sin(2 * np.pi * 220 * tt) + np.sin(2 * np.pi * 330.5 * tt) + 0.6 * np.sin(2 * np.pi * 440.7 * tt)) * 0.25
    body = (swell + pad) * env(len(tt), 0.4, 0.05)
    edge_t = t(1.2)
    edge = ding()[:len(edge_t)] * 0.9 + np.sin(2 * np.pi * 880 * edge_t) * np.exp(-edge_t * 5) * 0.5
    return np.concatenate([body, edge])


def hit():
    tt = t(2.2)
    boom = np.sin(2 * np.pi * np.cumsum(40 + 50 * np.exp(-tt * 12)) / SR) * np.exp(-tt * 2.2)
    click = rng.standard_normal(len(tt)) * np.exp(-tt * 60)
    air = bandpass(rng.standard_normal(len(tt)), 1800, 0.8) * np.exp(-tt * 3) * 0.25
    return np.tanh((boom * 1.4 + click * 0.5 + air) * 1.5)


def whoosh():
    dur = 0.7
    tt = t(dur)
    centre = 300 + 3500 * np.sin(np.pi * tt / dur) ** 2
    return bandpass(rng.standard_normal(len(tt)), centre, 1.6) * np.sin(np.pi * tt / dur) ** 1.5


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
    for name, make in [('dtmf-dial', dtmf), ('light-zing', zing), ('light-fizzle', fizzle), ('delivered-ding', ding),
                       ('value-tick', tick), ('packet-out', packet), ('riser-light', riser), ('ring-sweep', sweep),
                       ('sub-hit', hit), ('whoosh-cut', whoosh)]:
        save(os.path.join(out, f'{name}.wav'), make())


if __name__ == '__main__':
    main()
