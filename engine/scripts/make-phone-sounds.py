"""Generate the sounds of early-2000s mobile phones and of a closing factory (CC0, made from scratch).

Writes 44.1 kHz mono WAV files into assets/sounds/:
  phone-buzz.wav       a phone vibrating on a wooden table: a motor whine with the case rattling, 1.1 s
  sms-beep.wav         a monochrome phone's text-message alert: two short square-wave beeps
  phone-keys.wav       eight keypad beeps of a monochrome phone, 0.07 s on, 0.13 s off (slices in index.js)
  sign-off.wav         a lit sign going out: a relay clunk, the ballast hum dropping away, a tick of cooling
  breaker-off.wav      a big breaker thrown in a hall: a metallic slam with a long room tail
  hit-low.wav          a low hit with a papery transient: a sum of money lands
  drop-dead.wav        a falling tone into nothing: an attempt that does not work
  riser-tense.wav      a two-second tense riser of filtered noise and a rising sine
  whoosh-dry.wav       a short dry air sweep for cuts
  progress-blip.wav    a soft computer blip: a progress step
  flash-done.wav       two rising blips: a write finished

Usage: python3 scripts/make-phone-sounds.py [OUT_DIR]
"""
import os
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(1100)


def t(dur):
    return np.arange(int(SR * dur)) / SR


def env(n, attack, release, curve=2.0):
    e = np.ones(n)
    a = max(1, int(SR * attack))
    r = max(1, int(SR * release))
    e[:a] = np.linspace(0, 1, a) ** curve
    e[-r:] *= np.linspace(1, 0, r) ** curve
    return e


def onepole(x, cutoff):
    """One-pole low-pass with a fixed cutoff."""
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def highpass(x, cutoff):
    return x - onepole(x, cutoff)


def reverb(x, seconds=1.2, mix=.3, seed=3):
    """A cheap room: the dry sound convolved with decaying noise."""
    r = np.random.default_rng(seed)
    n = int(SR * seconds)
    ir = r.standard_normal(n) * np.exp(-np.arange(n) / (SR * seconds / 6))
    ir = onepole(ir, 3500)
    wet = np.convolve(x, ir)[:len(x) + n]
    wet = np.pad(wet, (0, len(x) + n - len(wet)))
    wet /= np.max(np.abs(wet)) + 1e-9
    out = np.zeros(len(x) + n)
    out[:len(x)] += x
    return out * (1 - mix) + wet * mix * np.max(np.abs(x))


def square(f, tt):
    return np.sign(np.sin(2 * np.pi * f * tt))


def normalise(x, peak=.9):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())


def phone_buzz():
    # Three pulses of a 150 Hz eccentric motor; the case chatters on the wood at the motor's beat.
    out = np.zeros(int(SR * 1.1))
    for start in (0.0, 0.38, 0.76):
        tt = t(.3)
        motor = np.sin(2 * np.pi * 152 * tt) * .5 + np.sin(2 * np.pi * 304 * tt) * .2
        chatter = rng.standard_normal(len(tt)) * (np.sin(2 * np.pi * 152 * tt) > .7)
        chatter = highpass(onepole(chatter, 4000), 700) * .9
        pulse = (motor + chatter) * env(len(tt), .02, .04, 1)
        i = int(SR * start)
        out[i:i + len(tt)] += pulse
    return normalise(out, .8)


def sms_beep():
    out = np.zeros(int(SR * .5))
    for start in (0.0, 0.18):
        tt = t(.11)
        tone = square(2093, tt) * .5 + square(2093 * 1.5, tt) * .12
        b = onepole(tone, 6000) * env(len(tt), .003, .01, 1)
        i = int(SR * start)
        out[i:i + len(tt)] += b
    return normalise(out, .6)


def phone_keys():
    out = np.zeros(int(SR * 1.6))
    for k in range(8):
        tt = t(.07)
        b = onepole(square(1250, tt), 5000) * env(len(tt), .002, .01, 1)
        i = int(SR * (k * .2))
        out[i:i + len(tt)] += b
    return normalise(out, .45)


def sign_off():
    n = int(SR * 2.2)
    tt = np.arange(n) / SR
    # Relay: a short thump and a metal click.
    thump = np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 40) + rng.standard_normal(n) * np.exp(-tt * 90) * .4
    # Ballast hum (100 Hz with harmonics), already running, dying away after the click.
    hum = sum(np.sin(2 * np.pi * 100 * h * tt) / h for h in (1, 2, 3, 5)) * .25
    hum *= np.where(tt < .02, 1, np.exp(-(tt - .02) * 6))
    tick = np.zeros(n)
    i = int(SR * 1.5)
    tick[i:i + 400] = rng.standard_normal(400) * np.exp(-np.arange(400) / 60) * .3
    return normalise(reverb(thump + hum + tick, 1.0, .25)[:n], .8)


def breaker_off():
    n = int(SR * .5)
    tt = np.arange(n) / SR
    slam = rng.standard_normal(n) * np.exp(-tt * 30) * .8 + np.sin(2 * np.pi * 55 * tt) * np.exp(-tt * 12)
    ring = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d in ((612, 9), (1340, 14), (2210, 20))) * .3
    return normalise(reverb(onepole(slam, 2500) + ring, 2.6, .5, 5), .85)


def hit_low():
    n = int(SR * 2.0)
    tt = np.arange(n) / SR
    f = 60 * np.exp(-tt * 1.8) + 32
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 2.2)
    paper = highpass(rng.standard_normal(n), 1500) * np.exp(-tt * 25) * .35
    return normalise(sub + paper, .9)


def drop_dead():
    n = int(SR * 1.4)
    tt = np.arange(n) / SR
    f = 520 * np.exp(-tt * 2.4) + 40
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .01, .5, 1.5)
    return normalise(onepole(tone, 2500), .6)


def riser_tense():
    n = int(SR * 2.0)
    tt = np.arange(n) / SR
    noise = rng.standard_normal(n)
    # Filter opens as it rises: blend two low-passes.
    lo, hi = onepole(noise, 400), onepole(noise, 5000)
    k = (tt / tt[-1]) ** 2
    swell = (lo * (1 - k) + hi * k) * k
    tone = np.sin(2 * np.pi * np.cumsum(180 + 420 * k) / SR) * k * .4
    return normalise((swell + tone) * env(n, .2, .03, 1), .7)


def whoosh_dry():
    n = int(SR * .45)
    tt = np.arange(n) / SR
    noise = rng.standard_normal(n)
    shaped = highpass(onepole(noise, 2800), 300)
    return normalise(shaped * np.sin(np.pi * tt / tt[-1]) ** 2, .55)


def progress_blip():
    tt = t(.06)
    return normalise(onepole(np.sin(2 * np.pi * 1760 * tt), 5000) * env(len(tt), .002, .03, 1), .35)


def flash_done():
    out = np.zeros(int(SR * .32))
    for start, f in ((0, 1320), (.14, 1980)):
        tt = t(.1)
        i = int(SR * start)
        out[i:i + len(tt)] += np.sin(2 * np.pi * f * tt) * env(len(tt), .003, .05, 1)
    return normalise(out, .45)


SOUNDS = {
    'phone-buzz': phone_buzz, 'sms-beep': sms_beep, 'phone-keys': phone_keys, 'sign-off': sign_off,
    'breaker-off': breaker_off, 'hit-low': hit_low, 'drop-dead': drop_dead, 'riser-tense': riser_tense,
    'whoosh-dry': whoosh_dry, 'progress-blip': progress_blip, 'flash-done': flash_done,
}


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
    for name, make in SOUNDS.items():
        write(os.path.join(out, f'{name}.wav'), make())
        print(name)


if __name__ == '__main__':
    main()
