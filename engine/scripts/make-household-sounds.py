"""Generate CC0 household and office foley for story playback."""

from pathlib import Path
import math
import random
import struct
import wave

RATE = 24_000
OUTPUT = Path(__file__).resolve().parents[1] / "assets" / "sounds"


def write(name, duration, signal, seed):
    rng = random.Random(seed)
    slow = 0.0
    data = bytearray()
    for i in range(round(duration * RATE)):
        t = i / RATE
        noise = rng.uniform(-1, 1)
        slow += 0.10 * (noise - slow)
        sample = signal(t, noise, slow)
        data += struct.pack("<h", round(max(-1, min(1, sample)) * 32767))
    with wave.open(str(OUTPUT / f"{name}.wav"), "wb") as file:
        file.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        file.writeframes(data)


def tone(t, frequency):
    return math.sin(math.tau * frequency * t)


def decay(t, speed):
    return math.exp(-t * speed) if t >= 0 else 0


def sprinkler(t, noise, slow):
    return (0.25 * noise + 0.55 * slow) * min(1, 26*t) * max(0, 1-t/.66) * (0.67+0.33*tone(t, 11))


def printer(t, noise, slow):
    a = min(1, t*90) * max(0, 1-t/.77)
    strikes = sum(decay(t-hit, 85) for hit in (.046,.103,.155,.206,.257,.311,.366,.422,.482,.552,.620,.707))
    return a * (0.13*tone(t, 183) + 0.06*tone(t, 401) + .43*noise*strikes + .18*slow)


def stamp(t, noise, slow):
    return .66 * decay(t, 27) * tone(t, 114) + (.44*noise + .50*slow) * decay(t, 70) + .30*noise*decay(t-.12, 72)


def sleeve(t, noise, slow):
    envelope = math.sin(math.pi*t/.66) ** 2 if t < .66 else 0
    return (.17*noise + .65*slow) * envelope * (.78+.22*tone(t,31))


def delivery_idle(t, noise, slow):
    envelope = min(1, t*18, max(0, (2.1-t)*9))
    pulse = tone(t, 32) + .38*tone(t, 64) + .20*tone(t, 128)
    return envelope * (.30*pulse + .12*slow + .025*noise) * (.85+.15*tone(t, 3.1))


if __name__ == "__main__":
    write("sprinkler-spray", .72, sprinkler, 591)
    write("calculator-print", .78, printer, 138)
    write("stamp-hit", .22, stamp, 346)
    write("cloth-wipe", .66, sleeve, 978)
    write("delivery-idle", 2.1, delivery_idle, 625)
