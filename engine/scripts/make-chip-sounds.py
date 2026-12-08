"""Generate designed sounds for a mid-1990s chip story (CC0, made from scratch).

Writes 44.1 kHz mono WAV files into assets/sounds/:
  pc-speaker-beep.wav  a PC speaker error beep: a short square wave at 880 Hz
  wrong-hit.wav        a dissonant hit for a wrong digit: two close detuned tones and a click
  cell-sweep.wav       a sweep of tiny digital ticks rising in pitch, cells lighting one after another
  cell-alarm.wav       three low red pulses
  swipe-bright.wav     a bright short air swipe for cuts
  bill-thud.wav        a heavy low thud with a papery top
  chip-hum.wav         a loop inside a chip: a thin high whine over a low mains hum and faint clock ticks

Usage: python3 scripts/make-chip-sounds.py [OUT_DIR]
"""
import os
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(1994)


def t(dur):
    return np.arange(int(SR * dur)) / SR


def lowpass(x, cutoff):
    c = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = np.exp(-2 * np.pi * c / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def save(path, x, peak=.89):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    print(os.path.basename(path), f'{len(x) / SR:.2f} s')


def pc_beep():
    s = t(.32)
    x = np.sign(np.sin(2 * np.pi * 880 * s)) * .5
    x[-200:] *= np.linspace(1, 0, 200)
    return lowpass(x, 6000)


def wrong_hit():
    s = t(1.2)
    x = (np.sin(2 * np.pi * 311 * s) + np.sin(2 * np.pi * 329 * s) + .5 * np.sin(2 * np.pi * 155 * s)) * np.exp(-s * 3.5)
    c = rng.standard_normal(int(SR * .02)) * np.exp(-np.arange(int(SR * .02)) / 200)
    x[:len(c)] += c
    return x


def cell_sweep():
    out = np.zeros(int(SR * 1.4))
    for k in range(28):
        at = int(SR * k * .045)
        s = t(.03)
        f = 900 + k * 70
        tick = np.sin(2 * np.pi * f * s) * np.exp(-s * 200)
        out[at:at + len(s)] += tick * (.5 + .5 * k / 28)
    return out


def cell_alarm():
    out = np.zeros(int(SR * 1.6))
    for k in range(3):
        at = int(SR * k * .45)
        s = t(.3)
        p = (np.sin(2 * np.pi * 110 * s) + .4 * np.sin(2 * np.pi * 220 * s)) * np.sin(np.pi * s / .3)
        out[at:at + len(s)] += p
    return out


def swipe_bright():
    s = t(.45)
    n = rng.standard_normal(len(s))
    hi = n - lowpass(n, 1500 + 5000 * (s / .45))
    return hi * np.sin(np.pi * s / .45) ** 2


def bill_thud():
    s = t(1.0)
    f = 60 * np.exp(-s * 2) + 30
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-s * 4)
    paper = lowpass(rng.standard_normal(len(s)), 3000) * np.exp(-s * 25) * .6
    return x + paper


def chip_hum():
    s = t(8.0)
    whine = np.sin(2 * np.pi * 7400 * s + .3 * np.sin(2 * np.pi * .5 * s)) * .05
    hum = np.sin(2 * np.pi * 60 * s) * .5 + np.sin(2 * np.pi * 120 * s) * .2
    ticks = np.zeros(len(s))
    for k in range(0, len(s), SR // 16):
        n = min(60, len(s) - k)
        ticks[k:k + n] += np.exp(-np.arange(n) / 8) * .15
    x = hum + whine + ticks + lowpass(rng.standard_normal(len(s)), 400) * .6
    fade = int(SR * .3)
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade)
    return x


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
    for name, make in [('pc-speaker-beep', pc_beep), ('wrong-hit', wrong_hit), ('cell-sweep', cell_sweep), ('cell-alarm', cell_alarm),
                       ('swipe-bright', swipe_bright), ('bill-thud', bill_thud), ('chip-hum', chip_hum)]:
        save(os.path.join(out, f'{name}.wav'), make())


if __name__ == '__main__':
    main()
