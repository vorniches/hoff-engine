"""Generate CC0 sounds for the first-iPhone keynote short: the US ringback, the phone's taps and its
dying, the cell tower's mast winch, and the cuts' whoosh, riser and hit."""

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


def ringback_us(t, noise, slow):
    # North American ringback: 440 + 480 Hz, two seconds on, four off; heard through an earpiece.
    on = 1 if (t % 6.0) < 2.0 else 0
    edge = min(1, (t % 6.0) * 60, max(0, (2.0 - t % 6.0) * 60)) if on else 0
    return edge * 0.32 * (tone(t, 440) + tone(t, 480)) * (0.92 + 0.08 * tone(t, 3))


def phone_tap(t, noise, slow):
    # A fingertip on glass: a short soft tick with a little body.
    return 0.55 * noise * decay(t, 420) + 0.35 * tone(t, 1900) * decay(t, 260) + 0.25 * slow * decay(t, 90)


def phone_dies(t, noise, slow):
    # The screen goes dark: a falling electrical tone that drops out, then a dull click.
    sweep = 0.30 * tone(t, 620 * math.exp(-t * 3.2) + 70) * max(0, 1 - t / 0.55) * min(1, t * 80)
    click = 0.6 * noise * decay(t - 0.58, 300) + 0.3 * tone(t - 0.58, 140) * decay(t - 0.58, 40)
    return sweep + (click if t >= 0.58 else 0)


def mast_winch(t, noise, slow):
    # An electric winch raising a telescopic mast: a motor whine rising, cable ticks, a clunk at the stop.
    length = 3.6
    envelope = min(1, t * 6, max(0, (length - t) * 5))
    pitch = 95 + 40 * min(1, t / length)
    motor = 0.22 * tone(t, pitch) + 0.12 * tone(t, pitch * 2.02) + 0.06 * tone(t, pitch * 3.1)
    ticks = 0.18 * noise * sum(decay(t - k * 0.31, 160) for k in range(12))
    clunk = 0.7 * tone(t - length, 72) * decay(t - length, 18) + 0.4 * noise * decay(t - length, 90)
    return envelope * (motor + 0.15 * slow + ticks) + (clunk if t >= length else 0)


def whoosh(t, noise, slow):
    length = 0.55
    shape = math.sin(math.pi * min(1, t / length)) ** 2
    sweep = 0.4 * slow + 0.2 * noise * (0.3 + 0.7 * t / length)
    return shape * sweep


def riser(t, noise, slow):
    length = 1.6
    rise = (t / length) ** 2 if t < length else 0
    return rise * (0.25 * tone(t, 180 + 520 * t / length) + 0.18 * noise + 0.2 * slow)


def hit(t, noise, slow):
    return 0.9 * tone(t, 55 * (1 + 0.6 * decay(t, 30))) * decay(t, 5) + 0.5 * noise * decay(t, 60) + 0.3 * slow * decay(t, 12)


if __name__ == "__main__":
    write("ringback-us", 8.0, ringback_us, 1)
    write("iphone-tap", 0.12, phone_tap, 2)
    write("iphone-dies", 1.0, phone_dies, 3)
    write("mast-winch", 4.4, mast_winch, 4)
    write("whoosh-keynote", 0.6, whoosh, 5)
    write("riser-keynote", 1.7, riser, 6)
    write("hit-keynote", 1.6, hit, 7)
