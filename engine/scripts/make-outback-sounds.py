"""Generate designed sounds for the Mildura short (Apple Maps and the mallee; CC0, made from scratch).

Writes 44.1 kHz mono WAV files into assets/sounds/:
  ringback-au.wav    an Australian ring tone heard in a phone's earpiece: 425 Hz pulsed by 25 Hz,
                     two short rings and a pause (the "brr-brr" of a call going through)
  heat-shimmer.wav   the heat of the mallee at midday (a loop): thin high tones beating slowly over a
                     faint dry hiss, the ringing ears of a hot, silent place
  whoosh-dust.wav    a cut through dust: a gritty band-passed sweep with a low rumble under it
  riser-crane.wav    the camera rising over the scrub: an airy riser that opens up and swells
  hit-pin.wav        the pin in the middle of nowhere: a deep soft thump with a dark tail
  strap-taut.wav     a recovery strap snapping taut: a low webbing thwack and a short creak

Usage: python3 scripts/make-outback-sounds.py [OUT_DIR]
"""
import os
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(2012)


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


def loopable(x, fade=.5):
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


def sweep_noise(dur, f0, f1, width=.5):
    """Noise through a band that moves from f0 to f1 (log), built from short overlapping frames."""
    n = int(SR * dur)
    x = rng.standard_normal(n)
    out = np.zeros(n)
    frame = 2048
    hop = frame // 4
    win = np.hanning(frame)
    for start in range(0, n - frame, hop):
        u = start / max(1, n - frame)
        fc = f0 * (f1 / f0) ** u
        seg = np.fft.rfft(x[start:start + frame] * win)
        f = np.fft.rfftfreq(frame, 1 / SR)
        gain = np.exp(-(np.log((f + 1) / fc) / width) ** 2)
        out[start:start + frame] += np.fft.irfft(seg * gain, frame) * win
    return out


def ringback_au():
    # 425 Hz amplitude-modulated by 25 Hz; on .4, off .2, on .4, off 2.0; heard through an earpiece.
    tt = t(3.0)
    carrier = np.sin(2 * np.pi * 425 * tt) * (.6 + .4 * np.sin(2 * np.pi * 25 * tt))
    gate = np.zeros(len(tt))
    for a, b in ((0, .4), (.6, 1.0)):
        i, j = int(a * SR), int(b * SR)
        gate[i:j] = env(j - i, .01, .01, 1)
    x = carrier * gate
    x = bandpass(x + rng.standard_normal(len(tt)) * .01, 300, 3400, 3)
    return x


def heat_shimmer():
    dur = 9.0
    tt = t(dur)
    x = np.zeros(len(tt))
    for i, (f, a) in enumerate(((5820, .14), (6040, .12), (7410, .08), (4630, .06))):
        wob = 1 + .0025 * np.sin(2 * np.pi * (.11 + .05 * i) * tt + i)
        x += np.sin(2 * np.pi * np.cumsum(f * wob) / SR) * a * (.6 + .4 * np.sin(2 * np.pi * (.17 + .07 * i) * tt + i * 2))
    hiss = bandpass(rng.standard_normal(len(tt)), 2500, 9000) * .05
    x += hiss * (.7 + .3 * np.sin(2 * np.pi * .13 * tt))
    return loopable(x)


def whoosh_dust():
    dur = 1.1
    n = int(SR * dur)
    x = sweep_noise(dur, 300, 3200, .55) * env(n, .55, .45, 1.6)
    grit = bandpass(rng.standard_normal(n), 2000, 7000) * (rng.random(n) < .015) * 2.5
    x += grit * env(n, .4, .5)
    rumble = lowpass(rng.standard_normal(n), 90, 3) * 6 * env(n, .35, .6)
    return reverb(x + rumble, .5, .2)


def riser_crane():
    dur = 4.0
    n = int(SR * dur)
    x = sweep_noise(dur, 400, 5000, .7) * np.linspace(.15, 1, n) ** 2 * env(n, .2, .25, 1)
    tt = t(dur)
    pad = sum(np.sin(2 * np.pi * np.cumsum(f * (1 + .6 * tt / dur)) / SR) * a for f, a in ((110, .3), (165, .2), (220, .12)))
    x += pad * np.linspace(0, 1, n) ** 1.5 * env(n, .5, .3) * .5
    return reverb(x, 1.2, .3)


def hit_pin():
    dur = 2.4
    tt = t(dur)
    f = 62 * np.exp(-tt * 2.5) + 34
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 3.2)
    click = highpass(rng.standard_normal(len(tt)), 1500) * np.exp(-tt * 120) * .25
    tail = lowpass(rng.standard_normal(len(tt)), 400) * np.exp(-tt * 1.6) * .25
    return reverb(body + click + tail, 1.4, .3)


def strap_taut():
    dur = .9
    tt = t(dur)
    thwack = lowpass(rng.standard_normal(len(tt)), 900) * np.exp(-tt * 28)
    body = np.sin(2 * np.pi * 95 * tt) * np.exp(-tt * 14) * .7
    creak = np.zeros(len(tt))
    i0 = int(.18 * SR)
    m = len(tt) - i0
    pulses = (np.arange(m) % int(SR / 38) < 40).astype(float)
    creak[i0:] = bandpass(pulses * rng.standard_normal(m), 500, 2400) * env(m, .05, .4) * .6
    return thwack + body + creak


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
    for name, x in (
        ('ringback-au', ringback_au()), ('heat-shimmer', heat_shimmer()), ('whoosh-dust', whoosh_dust()),
        ('riser-crane', riser_crane()), ('hit-pin', hit_pin()), ('strap-taut', strap_taut()),
    ):
        save(os.path.join(out, f'{name}.wav'), x)
        print(name, f'{len(x) / SR:.2f} s')


if __name__ == '__main__':
    main()
