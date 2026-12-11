"""Generate designed sounds for a story about a talking toy owl of 1998 (CC0, made from scratch).

The toy speaks through a small speaker from a speech chip, and a single motor turns a cam that moves its
eyelids, ears and beak, so every word comes with the whirr of the motor under it. The voice here is a
small formant synthesiser: a buzzy pulse at a child-like pitch through three vowel resonances, with
noise for consonants, then a thin speaker.

Writes 44.1 kHz mono WAV files into assets/sounds/:
  furby-babble.wav  the toy's own made-up language: eight quick syllables, rising and falling, motor under it
  furby-word.wav    a two-syllable greeting in a sing-song English intonation, motor under it
  furby-lids.wav    the cam motor alone: the eyelids opening, a whirr and a small plastic tick
  furby-giggle.wav  a quick high giggle, four bursts
  furby-yawn.wav    a long falling yawn as the toy goes to sleep, the motor winding down
  furby-thump.wav   the toy set down on a hard top: a soft plush thump and the tick of its plastic feet

Usage: python3 scripts/make-furby-sounds.py [OUT_DIR]
"""
import os
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(1998)

# Vowel formants (Hz) of a small child's voice, raised: F1, F2, F3.
VOWELS = {
    'a': (1000, 1700, 3600), 'e': (650, 2700, 3700), 'i': (420, 3200, 4000),
    'o': (650, 1100, 3300), 'u': (450, 1000, 3200), 'ay': (800, 2300, 3600),
}


def lowpass(x, cutoff, order=2):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(spec / np.sqrt(1 + (f / cutoff) ** (2 * order)), len(x))


def highpass(x, cutoff, order=2):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9
    return np.fft.irfft(spec / np.sqrt(1 + (cutoff / f) ** (2 * order)), len(x))


def resonator(x, freq, bw):
    """Two-pole resonance; freq and bw may be arrays (one value per sample)."""
    n = len(x)
    freq = np.broadcast_to(np.asarray(freq, float), (n,))
    r = np.exp(-np.pi * bw / SR)
    c1 = 2 * r * np.cos(2 * np.pi * freq / SR)
    c2 = -r * r
    y = np.zeros(n)
    y1 = y2 = 0.0
    for i in range(n):
        v = x[i] + c1[i] * y1 + c2 * y2
        y[i] = v
        y2, y1 = y1, v
    return y * (1 - r)


def speak(syllables, pitch, rate=1.0):
    """syllables: [(consonant, vowel, length_s)], pitch: function of the phrase position 0..1 -> Hz."""
    total = sum(s[2] for s in syllables) / rate
    n = int(SR * total) + 1
    f1 = np.zeros(n); f2 = np.zeros(n); f3 = np.zeros(n); amp = np.zeros(n); hiss = np.zeros(n)
    at = 0
    for k, (cons, vowel, length) in enumerate(syllables):
        m = int(SR * length / rate)
        a, b, c = VOWELS[vowel]
        nxt = VOWELS[syllables[k + 1][1]] if k + 1 < len(syllables) else (a, b, c)
        glide = np.linspace(0, 1, m) ** 3
        f1[at:at + m] = a + (nxt[0] - a) * glide * .35
        f2[at:at + m] = b + (nxt[1] - b) * glide * .35
        f3[at:at + m] = c
        e = np.ones(m)
        on = int(m * .18)
        off = int(m * .25)
        e[:on] = np.linspace(0, 1, on) ** .7
        e[-off:] = np.linspace(1, .15, off)
        if cons in ('d', 't', 'b', 'k'):
            e[:int(SR * .012)] = 0
            burst = int(SR * .012)
            hiss[at + burst:at + burst + int(SR * .008)] = .8 if cons in ('t', 'k') else .35
        elif cons in ('s', 'h'):
            hl = int(m * .35)
            hiss[at:at + hl] = np.linspace(.6, .1, hl) if cons == 's' else np.linspace(.3, 0, hl)
            e[:hl] *= np.linspace(0, 1, hl)
        elif cons in ('l', 'n', 'm', 'w', 'y'):
            dip = int(m * .2)
            f1[at:at + dip] *= .55
            f2[at:at + dip] *= .8 if cons != 'y' else 1.15
            e[:dip] = np.linspace(.35, 1, dip)
        amp[at:at + m] = e
        at += m
    pos = np.arange(n) / n
    f0 = np.array([pitch(p) for p in pos]) * (1 + .025 * np.sin(2 * np.pi * 6.2 * np.arange(n) / SR))
    phase = np.cumsum(f0 / SR)
    # A buzzy glottal pulse: a sawtooth softened a little.
    pulse = lowpass(2 * (phase % 1) - 1, 6000)
    src = pulse * amp
    voice = (resonator(src, f1, 110) * 1.0 + resonator(src, f2, 160) * .7 + resonator(src, f3, 240) * .35)
    noise = rng.standard_normal(n) * hiss
    noise = highpass(noise, 3500)
    return voice / (np.max(np.abs(voice)) + 1e-9) + noise * .35


def speaker(x):
    """A small speaker in a plush body: no lows, no air, a boxy peak, a little hard edge."""
    x = highpass(x, 480)
    x = lowpass(x, 5200)
    x = x + .4 * resonator(x, 1900, 400)
    return np.tanh(x / (np.max(np.abs(x)) + 1e-9) * 1.8) * .8


def motor(dur, level=1.0, wind=None):
    """The cam motor: a small DC motor's whine (gear teeth at 380 Hz) and brush noise; `wind` shapes its speed."""
    n = int(SR * dur)
    s = np.ones(n) if wind is None else wind(np.arange(n) / n)
    phase = np.cumsum(380 * s / SR)
    whine = np.sign(np.sin(2 * np.pi * phase)) * .25 + np.sin(2 * np.pi * phase * 2) * .2
    rattle = np.sin(2 * np.pi * np.cumsum(23 * s / SR)) > .6
    brush = highpass(rng.standard_normal(n), 2500) * .25
    x = lowpass(whine + brush, 4000) * (.75 + .25 * rattle)
    e = np.minimum(1, np.minimum(np.arange(n) / (SR * .04), (n - np.arange(n)) / (SR * .06)))
    return x * e * level * s


def tick(n_at, n, level=.5):
    x = np.zeros(n)
    m = int(SR * .02)
    if n_at + m < n:
        x[n_at:n_at + m] = highpass(rng.standard_normal(m), 2000) * np.exp(-np.arange(m) / (SR * .003)) * level
    return x


def mix(*parts):
    n = max(len(p) for p in parts)
    out = np.zeros(n)
    for p in parts:
        out[:len(p)] += p
    return out


def furby_babble():
    syl = [('d', 'a', .16), ('', 'ay', .13), ('l', 'u', .15), ('n', 'e', .12), ('t', 'ay', .16), ('', 'o', .12),
           ('k', 'a', .14), ('h', 'i', .24)]
    v = speaker(speak(syl, lambda p: 520 + 140 * np.sin(p * 7.5) + 120 * p))
    m = motor(len(v) / SR + .1, .22)
    return mix(v * .9, m)


def furby_word():
    # Sing-song "hel-lo": up on the first syllable, down and long on the second.
    syl = [('h', 'e', .2), ('l', 'o', .42)]
    v = speaker(speak(syl, lambda p: 560 + 120 * min(1, p * 3) - 260 * max(0, p - .35)))
    m = motor(len(v) / SR + .08, .2)
    return mix(v * .95, m)


def furby_lids():
    dur = .42
    m = motor(dur, .8, lambda p: .6 + .4 * np.sin(np.pi * p))
    n = len(m)
    return m + tick(int(n * .82), n, .9)


def furby_giggle():
    syl = [('h', 'i', .09), ('h', 'i', .085), ('h', 'i', .085), ('h', 'e', .16)]
    v = speaker(speak(syl, lambda p: 760 + 220 * (1 - p) + 60 * np.sin(p * 20)))
    m = motor(len(v) / SR, .18)
    return mix(v, m)


def furby_yawn():
    syl = [('h', 'a', .55), ('w', 'o', .5), ('', 'u', .35)]
    v = speaker(speak(syl, lambda p: 640 - 330 * p ** .8))
    m = motor(len(v) / SR + .2, .3, lambda p: np.maximum(.08, 1 - p ** 1.6))
    return mix(v, m)


def furby_thump():
    n = int(SR * .35)
    tt = np.arange(n) / SR
    body = np.sin(2 * np.pi * (140 - 60 * tt / .35) * tt) * np.exp(-tt / .045)
    fluff = lowpass(rng.standard_normal(n), 900) * np.exp(-tt / .03) * .8
    return body + fluff + tick(int(SR * .008), n, .35)


def save(path, x, peak=.89):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    fade = int(SR * .01)
    x[-fade:] *= np.linspace(1, 0, fade)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'assets', 'sounds')
    os.makedirs(out, exist_ok=True)
    for name, make in (('furby-babble', furby_babble), ('furby-word', furby_word), ('furby-lids', furby_lids),
                       ('furby-giggle', furby_giggle), ('furby-yawn', furby_yawn), ('furby-thump', furby_thump)):
        save(os.path.join(out, name + '.wav'), make())
        print('wrote', name)


if __name__ == '__main__':
    main()
