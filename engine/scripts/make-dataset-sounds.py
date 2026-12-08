#!/usr/bin/env python3
"""Generate the synthetic sounds of the street-dataset story into assets/sounds/ (CC0, made here).

- label-snap.wav: the picture snapping into its label image, a short bit-crushed downward chirp over a
  click and a burst of filtered noise.
- bus-chatter.wav: data running along a bus inside a computer, a loop of quick high blips and ticks.
- kerb-bump.wav: a car wheel hitting a kerb, a low thump with the rattle of the body after it.
"""
import os
import wave

import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
rng = np.random.default_rng(7)


def save(name, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.89
    data = (x * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def bandpass(x, lo, hi):
    return lowpass(x, hi) - lowpass(x, lo)


def label_snap():
    n = int(SR * 0.45)
    t = np.arange(n) / SR
    freq = 3200 * np.exp(-t * 9) + 220
    phase = 2 * np.pi * np.cumsum(freq) / SR
    tone = np.sign(np.sin(phase)) * 0.5 + np.sin(phase * 0.5) * 0.4
    tone *= np.exp(-t * 7)
    tone = np.round(tone * 12) / 12  # bit-crush
    tone = np.repeat(tone[::3], 3)[:n]  # sample-rate reduction
    noise = bandpass(rng.standard_normal(n), 900, 6000) * np.exp(-t * 30) * 0.8
    click = np.zeros(n)
    click[:60] = np.hanning(60) * 1.2
    return tone + noise + click


def bus_chatter():
    n = int(SR * 4.0)
    x = np.zeros(n)
    t0 = 0.0
    while t0 < 3.9:
        f = rng.choice([1800, 2400, 3100, 3700, 4600])
        d = rng.uniform(0.012, 0.045)
        m = int(SR * d)
        s = int(SR * t0)
        tt = np.arange(m) / SR
        blip = np.sign(np.sin(2 * np.pi * f * tt)) * np.hanning(m) * rng.uniform(0.25, 0.6)
        x[s:s + m] += blip[: max(0, min(m, n - s))]
        t0 += rng.uniform(0.02, 0.11)
    ticks = (rng.random(n) > 0.9993) * rng.uniform(0.4, 0.9, n)
    x += lowpass(ticks, 5000) * 3
    hum = 0.05 * np.sin(2 * np.pi * 120 * np.arange(n) / SR)
    x += hum
    fade = int(SR * 0.05)
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade)
    return x


def kerb_bump():
    n = int(SR * 0.7)
    t = np.arange(n) / SR
    thump = np.sin(2 * np.pi * (70 * np.exp(-t * 6) + 38) * t) * np.exp(-t * 11)
    body = lowpass(rng.standard_normal(n), 400) * np.exp(-t * 18) * 2.5
    rattle = np.zeros(n)
    for k in range(7):
        s = int(SR * (0.06 + k * 0.045 + rng.uniform(0, 0.02)))
        m = int(SR * 0.02)
        rattle[s:s + m] += bandpass(rng.standard_normal(m), 1500, 5000) * np.hanning(m) * (0.5 / (k + 1))
    return thump * 1.2 + body + rattle * 0.6


if __name__ == '__main__':
    save('label-snap.wav', label_snap())
    save('bus-chatter.wav', bus_chatter())
    save('kerb-bump.wav', kerb_bump())
    print('wrote label-snap.wav, bus-chatter.wav, kerb-bump.wav')
