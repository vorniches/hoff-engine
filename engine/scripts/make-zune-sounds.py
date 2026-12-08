"""Generate designed sounds for a story about a pocket hard-drive media player (CC0, made from scratch).

Writes 44.1 kHz mono WAV files into assets/sounds/:
  player-click.wav       the pad of a pocket player pressed: a small plastic tick with a hollow body
  microdrive-spinup.wav  a 1.8-inch hard drive spinning up: a rising whine, the heads loading, two seeks
  usb-connect.wav        a computer noticing a device on its port: two soft rising notes
  backlight-die.wav      a battery giving out: three falling blips and the screen's whine dropping away
  player-charge.wav      a charger connected: one small bright blip
  screen-dive.wav        a push into a screen: a rising air sweep with a digital shimmer
  loop-stutter.wav       a stuck loop: one tick repeating, closer and closer together
  player-inside.wav      the inside of the player (a loop): the drive's 70 Hz spin, its whine, coil hiss
  auld-lang-syne.wav     "Auld Lang Syne" (traditional) played by a small speaker: thin, bright, a little boxy

Usage: python3 scripts/make-zune-sounds.py [OUT_DIR]
"""
import os
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(2008)


def t(dur):
    return np.arange(int(SR * dur)) / SR


def env(n, attack, release, curve=2.0):
    e = np.ones(n)
    a = max(1, int(SR * attack))
    r = max(1, int(SR * release))
    e[:a] = np.linspace(0, 1, a) ** curve
    e[-r:] *= np.linspace(1, 0, r) ** curve
    return e


def lowpass(x, cutoff, order=2):
    """Zero-phase low-pass in the frequency domain (Butterworth magnitude of the given order)."""
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(spec / np.sqrt(1 + (f / cutoff) ** (2 * order)), len(x))


def highpass(x, cutoff, order=2):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9
    return np.fft.irfft(spec / np.sqrt(1 + (cutoff / f) ** (2 * order)), len(x))


def bandpass(x, lo, hi):
    return lowpass(highpass(x, lo), hi)


def reverb(x, seconds=.6, mix=.25, seed=3):
    r = np.random.default_rng(seed)
    n = int(SR * seconds)
    ir = r.standard_normal(n) * np.exp(-np.arange(n) / (SR * seconds / 6))
    wet = np.fft.irfft(np.fft.rfft(x, len(x) + n) * np.fft.rfft(ir, len(x) + n), len(x) + n)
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


def tick(dur=.03, tone=2200, body=900, decay=.006):
    tt = t(dur)
    n = rng.standard_normal(len(tt)) * np.exp(-tt / .0012)
    ring = np.sin(2 * np.pi * tone * tt) * np.exp(-tt / decay)
    hollow = np.sin(2 * np.pi * body * tt) * np.exp(-tt / (decay * 1.6)) * .6
    return highpass(n * .8 + ring * .5 + hollow, 300)


def player_click():
    # Press and release: the release is softer and higher.
    x = np.zeros(int(SR * .16))
    a = tick(.05, 2600, 1100)
    b = tick(.05, 3200, 1400) * .45
    x[:len(a)] += a
    x[int(SR * .09):int(SR * .09) + len(b)] += b
    return x


def microdrive_spinup():
    d = 3.2
    tt = t(d)
    # Spindle speed climbs to 4200 rpm (70 Hz) along an exponential curve.
    f = 70 * (1 - np.exp(-tt / .45))
    ph = 2 * np.pi * np.cumsum(f) / SR
    hum = np.sin(ph) * .5 + np.sin(2 * ph) * .3 + np.sin(4 * ph) * .15
    whine_f = 1200 + 3600 * (1 - np.exp(-tt / .5))
    whine = np.sin(2 * np.pi * np.cumsum(whine_f) / SR) * .06
    air = bandpass(rng.standard_normal(len(tt)), 800, 5000) * .05 * (1 - np.exp(-tt / .6))
    x = (hum * .5 + whine + air) * env(len(tt), .05, .6, 1.0)
    # Heads load, then two seeks.
    for at, g in ((1.1, .9), (1.55, .6), (1.75, .5), (2.3, .4)):
        c = tick(.03, 1800, 600, .004) * g
        i = int(SR * at)
        x[i:i + len(c)] += c
    return x


def usb_connect():
    x = np.zeros(int(SR * .9))
    for at, f in ((0, 659.3), (.13, 880.0)):
        tt = t(.6)
        n = (np.sin(2 * np.pi * f * tt) + .3 * np.sin(2 * np.pi * f * 2.01 * tt) + .12 * np.sin(2 * np.pi * f * 3 * tt)) * np.exp(-tt / .18)
        n *= env(len(tt), .004, .2)
        i = int(SR * at)
        x[i:i + len(n)] += n
    return reverb(x, .5, .2)


def backlight_die():
    x = np.zeros(int(SR * 2.6))
    for k, (at, f) in enumerate(((0, 1760), (.28, 1480), (.56, 1175))):
        tt = t(.12)
        b = np.sign(np.sin(2 * np.pi * f * tt)) * .25 * env(len(tt), .003, .04)
        i = int(SR * at)
        x[i:i + len(b)] += lowpass(b, 5000)
    tt = t(1.7)
    f = 9000 * np.exp(-tt / .5) + 300
    whine = np.sin(2 * np.pi * np.cumsum(f) / SR) * .12 * np.exp(-tt / .7)
    i = int(SR * .85)
    x[i:i + len(whine)] += whine
    c = tick(.03, 1400, 500) * .5
    x[i:i + len(c)] += c
    return x


def player_charge():
    tt = t(.25)
    b = (np.sin(2 * np.pi * 1568 * tt) + .4 * np.sin(2 * np.pi * 3136 * tt)) * np.exp(-tt / .05)
    return b * env(len(tt), .002, .1)


def screen_dive():
    d = 1.8
    tt = t(d)
    n = rng.standard_normal(len(tt))
    rise = (tt / d) ** 2
    air = bandpass(n, 300, 900) * (1 - rise) + bandpass(n, 1500, 7000) * rise
    shimmer = sum(np.sin(2 * np.pi * (f0 + 1800 * rise) * tt) for f0 in (2200, 2950, 3700)) * .05 * rise
    x = (air * .6 + shimmer) * env(len(tt), 1.2, .15, 1.5)
    return x


def loop_stutter():
    x = np.zeros(int(SR * 3.4))
    at, gap = 0.0, .42
    while at < 3.2:
        c = tick(.06, 1500, 420, .012) + np.pad(tick(.04, 3000, 900) * .4, (0, int(SR * .06) - int(SR * .04)))
        i = int(SR * at)
        x[i:i + len(c)] += c[:len(x) - i]
        at += gap
        gap = max(.07, gap * .86)
    return reverb(x, .4, .15)


def player_inside():
    d = 12.0
    tt = t(d)
    ph = 2 * np.pi * 70 * tt
    hum = np.sin(ph) * .5 + np.sin(2 * ph) * .25 + np.sin(3 * ph) * .1
    whine = np.sin(2 * np.pi * 4800 * tt + .3 * np.sin(2 * np.pi * .3 * tt)) * .02
    hiss = bandpass(rng.standard_normal(len(tt)), 1200, 6000) * .035
    room = lowpass(rng.standard_normal(len(tt)), 180) * .5
    x = hum * .35 + whine + hiss + room * .4
    # Loop seam: cross-fade the end into the start.
    f = int(SR * .5)
    x[:f] = x[:f] * np.linspace(0, 1, f) + x[-f:] * np.linspace(1, 0, f)
    return x[:-f]


# "Auld Lang Syne", traditional (public domain), in F: (note, beats). 0 is a rest.
MELODY = [('C4', 1), ('F4', 1.5), ('F4', .5), ('F4', 1), ('A4', 1), ('G4', 1.5), ('F4', .5), ('G4', 1), ('A4', .5), ('G4', .5),
          ('F4', 1.5), ('F4', .5), ('A4', 1), ('C5', 1), ('D5', 3), ('D5', 1),
          ('C5', 1.5), ('A4', .5), ('A4', 1), ('F4', 1), ('G4', 1.5), ('F4', .5), ('G4', 1), ('A4', 1),
          ('F4', 1.5), ('D4', .5), ('D4', 1), ('C4', 1), ('F4', 3), (0, 1)]
CHORDS = [('F3', 4), ('C3', 4), ('F3', 4), ('Bb2', 4), ('F3', 4), ('C3', 4), ('Bb2', 2), ('C3', 2), ('F3', 4)]
NOTES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def freq(name):
    letter, rest = name[0], name[1:]
    shift = 0
    if rest.startswith('b'):
        shift, rest = -1, rest[1:]
    midi = 12 * (int(rest) + 1) + NOTES[letter] + shift
    return 440 * 2 ** ((midi - 69) / 12)


def pluck(f, dur, bright=1.0):
    tt = t(dur)
    x = sum(np.sin(2 * np.pi * f * k * tt) / k ** (1.4 / bright) for k in range(1, 7))
    return x * np.exp(-tt / (.25 + .15 * dur)) * env(len(tt), .004, .05, 1.0)


def auld_lang_syne():
    beat = .62
    total = sum(b for _, b in MELODY) * beat + 1.5
    x = np.zeros(int(SR * total))
    at = 0.0
    for name, beats in MELODY:
        if name:
            n = pluck(freq(name), beats * beat + .2, 1.3)
            i = int(SR * at)
            x[i:i + len(n)] += n[:len(x) - i]
        at += beats * beat
    at = beat  # the chords start on the first full bar, after the pickup
    for name, beats in CHORDS:
        for k, off in enumerate((0, 4, 7)):
            f = freq(name) * 2 ** (off / 12)
            n = pluck(f, beats * beat, .8) * .22
            i = int(SR * (at + k * .03))
            x[i:i + len(n)] += n[:len(x) - i]
        at += beats * beat
    # A small speaker: no lows, a boxy peak, a little hard clipping.
    x = bandpass(x, 450, 4200)
    x = np.tanh(x * 2.2) * .8
    return reverb(x, .35, .12)


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'assets', 'sounds')
    os.makedirs(out, exist_ok=True)
    for name, make in (('player-click', player_click), ('microdrive-spinup', microdrive_spinup), ('usb-connect', usb_connect),
                       ('backlight-die', backlight_die), ('player-charge', player_charge), ('screen-dive', screen_dive),
                       ('loop-stutter', loop_stutter), ('player-inside', player_inside), ('auld-lang-syne', auld_lang_syne)):
        save(os.path.join(out, name + '.wav'), make())
        print('wrote', name)


if __name__ == '__main__':
    main()
