"""Generate designed sounds for stories that play at a desk at night (CC0, made from scratch).

Writes 44.1 kHz mono WAV files into assets/sounds/:
  latency-sting.wav    a dry "too late" hit: a click, then the same click half a second later with a low thud
  cut-breath.wav       a soft, dark air sweep for cuts between rooms
  drone-dark.wav       a slow, low, uneasy drone (a loop) for a room where something is hidden
  mail-pop.wav         a soft two-note mail-client chime
  screen-off.wav       a monitor switched off: a click and a high whine dropping away
  riser-dread.wav      a three-second swell of low noise and a slowly bending tone
  sub-drop.wav         a deep falling sub hit

Usage: python3 scripts/make-night-desk-sounds.py [OUT_DIR]
"""
import os
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(2024)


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
    """One-pole low-pass; `cutoff` may be an array (a sweep)."""
    c = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = np.exp(-2 * np.pi * c / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def highpass(x, cutoff):
    return x - lowpass(x, cutoff)


def reverb(x, seconds=1.2, mix=.3, seed=3):
    r = np.random.default_rng(seed)
    n = int(SR * seconds)
    ir = r.standard_normal(n) * np.exp(-np.arange(n) / (SR * seconds / 6))
    wet = np.convolve(x, ir)[:len(x) + n]
    wet = np.pad(wet, (0, len(x) + n - len(wet)))
    wet /= np.max(np.abs(wet)) + 1e-9
    dry = np.concatenate([x, np.zeros(n)])
    return dry * (1 - mix) + wet * mix * np.max(np.abs(x))


def save(path, x, peak=.89):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    print(os.path.basename(path), f'{len(x) / SR:.2f} s')


def click(dur=.04, tone=2400):
    s = t(dur)
    return (np.sin(2 * np.pi * tone * s) * .6 + rng.standard_normal(len(s)) * .4) * np.exp(-s * 140)


def latency_sting():
    out = np.zeros(int(SR * 1.6))
    a = click()
    out[:len(a)] += a
    # Half a second later: the same click, heavier, with a low thud under it.
    i = int(SR * .5)
    s = t(.9)
    thud = np.sin(2 * np.pi * (70 * np.exp(-s * 3)) * s) * np.exp(-s * 5)
    b = click(.06, 1800) * 1.2
    out[i:i + len(s)] += thud * .9
    out[i:i + len(b)] += b
    return reverb(out, .9, .22)


def cut_breath():
    s = t(.7)
    n = rng.standard_normal(len(s))
    sweep = 300 + 2200 * np.sin(np.pi * s / .7) ** 2
    return lowpass(n, sweep) * env(len(s), .3, .35) * 2.5


def drone_dark():
    s = t(12.0)
    # Two detuned low tones, a slow beat between them, and dark filtered air; the ends meet for a loop.
    x = np.sin(2 * np.pi * 55 * s) * .5 + np.sin(2 * np.pi * 55.8 * s) * .5 + np.sin(2 * np.pi * 82.4 * s + np.sin(2 * np.pi * .1 * s)) * .18
    air = lowpass(rng.standard_normal(len(s)), 260) * 3
    x = x * (.75 + .25 * np.sin(2 * np.pi * s / 6)) + air * .5
    fade = int(SR * .5)
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade)
    return x


def mail_pop():
    out = np.zeros(int(SR * .7))
    for k, (f, at) in enumerate([(880, 0), (1320, .09)]):
        s = t(.45)
        tone = (np.sin(2 * np.pi * f * s) + .25 * np.sin(2 * np.pi * f * 2 * s)) * np.exp(-s * 9)
        i = int(SR * at)
        out[i:i + len(s)] += tone * (1 - .2 * k)
    return reverb(out, .5, .15)


def screen_off():
    s = t(1.2)
    whine = np.sin(2 * np.pi * (9000 * np.exp(-s * 2.2) + 400) * s) * np.exp(-s * 2.5) * .25
    hum = np.sin(2 * np.pi * 100 * s) * np.exp(-s * 4) * .4
    out = whine + hum
    c = click(.03, 3000)
    out[:len(c)] += c * 1.4
    return out


def riser_dread():
    s = t(3.0)
    n = lowpass(rng.standard_normal(len(s)), 200 + 1400 * (s / 3) ** 2) * 3
    tone = np.sin(2 * np.pi * (60 + 30 * (s / 3) ** 2) * s) * .6
    return (n + tone) * (s / 3) ** 2 * env(len(s), .01, .08)


def sub_drop():
    s = t(1.8)
    f = 90 * np.exp(-s * 1.6) + 28
    phase = 2 * np.pi * np.cumsum(f) / SR
    out = np.sin(phase) * np.exp(-s * 2.2)
    c = click(.02, 1200)
    out[:len(c)] += c * .5
    return out


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
    for name, make in [('latency-sting', latency_sting), ('cut-breath', cut_breath), ('drone-dark', drone_dark), ('mail-pop', mail_pop),
                       ('screen-off', screen_off), ('riser-dread', riser_dread), ('sub-drop', sub_drop)]:
        save(os.path.join(out, f'{name}.wav'), make())


if __name__ == '__main__':
    main()
