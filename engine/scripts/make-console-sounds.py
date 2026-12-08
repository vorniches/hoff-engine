"""Generate designed sounds for a story about a game console that overheats (CC0, made from scratch).

Writes 44.1 kHz mono WAV files into assets/sounds/:
  console-fan.wav    a running console (a loop): two small fans, their blade tone, the disc drive's whine
  console-power.wav  the power button pressed: a plastic tick, a short rising beep, the fans coming up
  disc-spin.wav      a game disc spinning up: a rising whine, the laser sled seeking
  game-loop.wav      a racing game through a television speaker (a loop): an engine, a driving beat
  game-freeze.wav    the game hanging: one slice of its sound buzzing on and on, then cut off
  rrod-sting.wav     the moment it dies: a deep hit and three low pulses, one per red light
  towel-tuck.wav     a towel pushed in under a box: a soft cloth rustle and two pushes
  heat-tick.wav      a board warming up: five small metallic ticks of expansion (cut into slices)
  solder-crack.wav   solder balls cracking: four tiny brittle snaps (cut into slices)
  solder-melt.wav    solder going soft: a fine sizzle over a warm swelling hum
  fan-strain.wav     a console running smothered in towels (a loop): the fans muffled and labouring
  whoosh-heat.wav    a cut into heat: a warm rising air sweep with a low rumble under it
  hit-thermal.wav    a cut onto the chip: a low thump with a metallic ring and a short tail

Usage: python3 scripts/make-console-sounds.py [OUT_DIR]
"""
import os
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(2007)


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


def bandpass(x, lo, hi, order=2):
    return lowpass(highpass(x, lo, order), hi, order)


def reverb(x, seconds=.6, mix=.25, seed=3):
    r = np.random.default_rng(seed)
    n = int(SR * seconds)
    ir = r.standard_normal(n) * np.exp(-np.arange(n) / (SR * seconds / 6))
    wet = np.fft.irfft(np.fft.rfft(x, len(x) + n) * np.fft.rfft(ir, len(x) + n), len(x) + n)
    wet /= np.max(np.abs(wet)) + 1e-9
    dry = np.concatenate([x, np.zeros(n)])
    return dry * (1 - mix) + wet * mix * np.max(np.abs(x))


def loopable(x, fade=.4):
    """Crossfade the tail into the head so the file loops without a click."""
    n = int(SR * fade)
    head, body, tail = x[:n], x[n:-n], x[-n:]
    ramp = np.linspace(0, 1, n)
    return np.concatenate([tail * (1 - ramp) + head * ramp, body])


def save(path, x, peak=.89):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def tone(freq, tt, wobble=0., rate=.3, phase=0.):
    f = freq * (1 + wobble * np.sin(2 * np.pi * rate * tt + phase))
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def fans(dur, rpm=(2900, 3150), blades=7, air=1.0, drive=True):
    tt = t(dur)
    x = lowpass(highpass(rng.standard_normal(len(tt)), 120), 2200) * .55 * air
    for i, r in enumerate(rpm):
        bpf = r / 60 * blades
        x += tone(bpf, tt, .004, .21 + i * .07, i) * .16 + tone(bpf * 2, tt, .004, .21 + i * .07) * .06
        x += tone(r / 60, tt, .01, .13) * .05
    if drive:
        # The disc spinning at about 7,000 rpm: a low hum and its harmonics, slightly uneven.
        for h, a in ((1, .22), (2, .12), (3, .05), (5, .025)):
            x += tone(118 * h, tt, .003, .9) * a * (1 + .25 * np.sin(2 * np.pi * 1.97 * tt))
    return x


def console_fan():
    return loopable(fans(6.4))


def console_power():
    n = int(SR * 2.2)
    x = np.zeros(n)
    tt = t(.03)
    tick = highpass(rng.standard_normal(len(tt)) * np.exp(-tt / .002), 900) + np.sin(2 * np.pi * 2400 * tt) * np.exp(-tt / .005)
    x[:len(tick)] += tick * .7
    # A short rising beep, two soft notes.
    for k, (f, at) in enumerate(((1318, .06), (1976, .16))):
        bt = t(.14)
        b = (np.sin(2 * np.pi * f * bt) + .25 * np.sin(4 * np.pi * f * bt)) * env(len(bt), .006, .09)
        i = int(SR * at)
        x[i:i + len(b)] += b * .45
    # The fans come up to speed.
    run = fans(1.9, air=1.0) * np.linspace(0, 1, int(SR * 1.9)) ** 1.6 * .5
    x[int(SR * .3):int(SR * .3) + len(run)] += run
    return x


def disc_spin():
    dur = 2.6
    tt = t(dur)
    f = 20 + 100 * (1 - np.exp(-tt / .7))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) * .4 + np.sin(2 * ph) * .25 + np.sin(5 * ph) * .1) * env(len(tt), .05, .4)
    whine = np.sin(2 * np.pi * np.cumsum(f * 26) / SR) * .05 * (tt / dur)
    x += whine
    # The sled seeking: three small clicks and a short buzz.
    for at in (.35, .9, 1.25):
        ct = t(.04)
        c = highpass(rng.standard_normal(len(ct)), 1500) * np.exp(-ct / .004)
        i = int(SR * at)
        x[i:i + len(c)] += c * .35
    i = int(SR * 1.6)
    bt = t(.22)
    x[i:i + len(bt)] += np.sign(np.sin(2 * np.pi * 180 * bt)) * .05 * env(len(bt), .01, .05)
    return x


def game_loop():
    """A racing game heard through a television: engine, a driving beat and a bass line, small and boxy."""
    dur, bpm = 8.0, 150
    tt = t(dur)
    beat = 60 / bpm
    # The engine: rising through a gear, a shift, rising again (twice in the loop).
    g = (tt % 4.0) / 4.0
    rpm = np.where(g < .55, 70 + 60 * g / .55, 82 + 50 * (g - .55) / .45)
    ph = 2 * np.pi * np.cumsum(rpm) / SR
    eng = (np.sin(ph) + .6 * np.sin(2 * ph + .3) + .35 * np.sign(np.sin(3 * ph))) * .32
    eng = lowpass(eng, 1400)
    x = eng
    # Kick and snare.
    for k in range(int(dur / beat)):
        i = int(SR * k * beat)
        kt = t(.16)
        if k % 2 == 0:
            kick = np.sin(2 * np.pi * (55 + 90 * np.exp(-kt / .03)) * kt) * np.exp(-kt / .07)
            x[i:i + len(kt)] += kick[:max(0, min(len(kt), len(x) - i))] * .55
        else:
            sn = highpass(rng.standard_normal(len(kt)), 1200) * np.exp(-kt / .045)
            x[i:i + len(kt)] += sn[:max(0, min(len(kt), len(x) - i))] * .35
        ht = t(.04)
        j = i + int(SR * beat / 2)
        if j + len(ht) < len(x):
            x[j:j + len(ht)] += highpass(rng.standard_normal(len(ht)), 6000) * np.exp(-ht / .01) * .15
    # A bass riff in E.
    riff = [82.4, 82.4, 98.0, 110.0, 82.4, 82.4, 123.5, 110.0]
    for k in range(int(dur / (beat / 2))):
        f = riff[k % len(riff)]
        i = int(SR * k * beat / 2)
        bt = t(beat / 2 * .9)
        b = np.sign(np.sin(2 * np.pi * f * bt)) * env(len(bt), .005, .05) * .18
        x[i:i + len(bt)] += lowpass(b, 900)[:max(0, min(len(bt), len(x) - i))]
    # The television's small speaker.
    x = bandpass(x, 180, 4500)
    x = np.tanh(x * 1.6)
    return loopable(x, .25)


def game_freeze(loop):
    """One 60 ms slice of the game repeating, a little harsh, then silence."""
    s = loop[int(SR * 2.31):int(SR * 2.31) + int(SR * .062)]
    reps = 22
    x = np.tile(s, reps)
    x *= env(len(x), .002, .01, 1)
    x = np.tanh(x * 2.2)
    return np.concatenate([x, np.zeros(int(SR * .1))])


def rrod_sting():
    dur = 3.0
    tt = t(dur)
    hit = np.sin(2 * np.pi * (42 + 60 * np.exp(-tt / .05)) * tt) * np.exp(-tt / .5)
    hit += lowpass(rng.standard_normal(len(tt)), 300) * np.exp(-tt / .12) * .6
    x = hit * .9
    # Three low pulses, one per light, the last one longer.
    for k, at in enumerate((.55, 1.0, 1.45)):
        pt = t(.38 if k < 2 else .8)
        p = (np.sin(2 * np.pi * 98 * pt) + .5 * np.sin(2 * np.pi * 98.9 * pt) + .3 * np.sin(2 * np.pi * 196 * pt))
        p *= env(len(pt), .01, .25 if k < 2 else .6)
        i = int(SR * at)
        x[i:i + len(pt)] += p * .35
    return reverb(x, 1.2, .3)


def towel_tuck():
    dur = 1.5
    tt = t(dur)
    grain = rng.standard_normal(len(tt)) * (rng.random(len(tt)) < .25)
    rustle = bandpass(grain, 400, 3200) * (.35 + .65 * np.abs(np.sin(2 * np.pi * 1.4 * tt)))
    x = rustle * env(len(tt), .08, .3)
    for at in (.35, 1.0):
        pt = t(.12)
        push = lowpass(rng.standard_normal(len(pt)), 600) * np.exp(-pt / .04)
        i = int(SR * at)
        x[i:i + len(pt)] += push * .8
    return x


def heat_tick():
    x = np.zeros(int(SR * 2.5))
    for k, at in enumerate((.05, .55, 1.05, 1.55, 2.05)):
        tt = t(.2)
        f = 3100 + 700 * rng.random()
        c = np.sin(2 * np.pi * f * tt) * np.exp(-tt / .018) + highpass(rng.standard_normal(len(tt)), 2500) * np.exp(-tt / .002) * .6
        c += np.sin(2 * np.pi * f * 1.51 * tt) * np.exp(-tt / .01) * .4
        i = int(SR * at)
        x[i:i + len(tt)] += c * (.7 + .3 * rng.random())
    return x


def solder_crack():
    x = np.zeros(int(SR * 2.0))
    for k, at in enumerate((.05, .55, 1.05, 1.55)):
        tt = t(.3)
        snap = highpass(rng.standard_normal(len(tt)), 2000) * np.exp(-tt / .003)
        # A brittle tail: a few smaller crackles after the snap.
        for j in range(4):
            d = int(SR * (.006 + .02 * rng.random() * (j + 1)))
            snap[d:] += highpass(rng.standard_normal(len(tt) - d), 3000) * np.exp(-tt[:len(tt) - d] / .0015) * .4
        ring = np.sin(2 * np.pi * (5200 + 900 * k) * tt) * np.exp(-tt / .025) * .35
        low = np.sin(2 * np.pi * 180 * tt) * np.exp(-tt / .03) * .4
        i = int(SR * at)
        x[i:i + len(tt)] += snap + ring + low
    return x


def solder_melt():
    dur = 2.8
    tt = t(dur)
    crackle = highpass(rng.standard_normal(len(tt)) * (rng.random(len(tt)) < .03), 2500) * .9
    sizzle = bandpass(rng.standard_normal(len(tt)), 3000, 9000) * .25
    hum = (np.sin(2 * np.pi * 70 * tt) + .4 * np.sin(2 * np.pi * 140 * tt)) * .35
    swell = np.sin(np.pi * tt / dur) ** 1.5
    return (crackle + sizzle) * swell + hum * swell * env(len(tt), .5, .8)


def fan_strain():
    x = fans(6.4, rpm=(3300, 3420), air=1.3)
    # Through layers of cloth: no top end, a little pumping as the air chokes.
    x = lowpass(x, 520, 3) * (1 + .18 * np.sin(2 * np.pi * .35 * t(6.4)))
    return loopable(x)


def whoosh_heat():
    dur = 1.3
    tt = t(dur)
    n = rng.standard_normal(len(tt))
    x = np.zeros(len(tt))
    # A band of noise sweeping up, sliced into short blocks so the band can move.
    block = 1024
    for i in range(0, len(tt) - block, block // 2):
        c = 300 + 2600 * (i / len(tt)) ** 1.3
        seg = bandpass(n[i:i + block], c * .6, c * 1.6, 1) * np.hanning(block)
        x[i:i + block] += seg
    x *= env(len(tt), .7, .35, 1.6)
    rumble = lowpass(rng.standard_normal(len(tt)), 120) * env(len(tt), .5, .5) * 1.4
    return x + rumble


def hit_thermal():
    dur = 1.6
    tt = t(dur)
    thump = np.sin(2 * np.pi * (50 + 70 * np.exp(-tt / .03)) * tt) * np.exp(-tt / .18)
    ring = (np.sin(2 * np.pi * 1870 * tt) + .6 * np.sin(2 * np.pi * 2737 * tt) + .4 * np.sin(2 * np.pi * 4310 * tt)) * np.exp(-tt / .35) * .12
    x = thump + ring + highpass(rng.standard_normal(len(tt)), 2000) * np.exp(-tt / .004) * .4
    return reverb(x, .9, .25)


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
    loop = game_loop()
    for name, x in (
        ('console-fan', console_fan()), ('console-power', console_power()), ('disc-spin', disc_spin()),
        ('game-loop', loop), ('game-freeze', game_freeze(loop)), ('rrod-sting', rrod_sting()),
        ('towel-tuck', towel_tuck()), ('heat-tick', heat_tick()), ('solder-crack', solder_crack()),
        ('solder-melt', solder_melt()), ('fan-strain', fan_strain()), ('whoosh-heat', whoosh_heat()),
        ('hit-thermal', hit_thermal()),
    ):
        save(os.path.join(out, f'{name}.wav'), x)
        print(name, f'{len(x) / SR:.2f}s')


if __name__ == '__main__':
    main()
