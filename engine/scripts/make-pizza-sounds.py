#!/usr/bin/env python3
"""Generate the synthetic sounds of the bitcoin pizza story into assets/sounds/ (CC0, made here).

- gpu-fans.wav: a graphics card mining at full load, a seamless 8 s loop: the blade-pass whine of two
  fans running at slightly different speeds (so they beat against each other), its harmonics, the coil
  whine of the card's power stage, and the air rushing through the cooler as filtered noise.
"""
import os
import wave

import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
rng = np.random.default_rng(11)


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


def gpu_fans():
    seconds = 8.0
    n = int(SR * seconds)
    t = np.arange(n) / SR
    x = np.zeros(n)
    # Frequencies are whole cycles per loop, so the loop joins without a click.
    whole = lambda f: round(f * seconds) / seconds
    for base, level in ((whole(312.0), 0.30), (whole(326.5), 0.24)):
        wobble = 0.004 * np.sin(2 * np.pi * t / seconds * 2)
        phase = 2 * np.pi * base * t + 2 * np.pi * base * np.cumsum(wobble) / SR
        for k, h in ((1, 1.0), (2, 0.35), (3, 0.12)):
            x += level * h * np.sin(k * phase)
    # Coil whine: a thin high tone that swells and fades with the work.
    coil = whole(7400.0)
    x += 0.035 * np.sin(2 * np.pi * coil * t) * (0.6 + 0.4 * np.sin(2 * np.pi * t / seconds * 4) ** 2)
    # Air through the fins.
    air = rng.standard_normal(n + SR)
    air = bandpass(air, 300, 5200)[SR:]
    x += 0.55 * air / (np.max(np.abs(air)) + 1e-9)
    # Make the air seamless: crossfade its end into its start.
    fade = int(SR * 0.3)
    ramp = np.linspace(0, 1, fade)
    x[:fade] = x[:fade] * ramp + x[-fade:] * (1 - ramp)
    return x


if __name__ == '__main__':
    save('gpu-fans.wav', gpu_fans())
