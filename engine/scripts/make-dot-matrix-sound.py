"""Synthesize a dot-matrix carriage pass and its brief tractor feed."""
import math
import random
import struct
import wave
from pathlib import Path


RATE = 44_100
DURATION = 1.18
TAU = 2 * math.pi
noise = random.Random(75)
samples = []

for i in range(round(RATE * DURATION)):
    time = i / RATE
    envelope = min(1, time / 0.021, (DURATION - time) / 0.085)
    if time < 0.93:
        stroke = math.exp(-((time * 147) % 1) * 7)
        motor = 0.21 * math.sin(TAU * (193 * time + 2.8 * math.sin(4 * time)))
        motor += 0.13 * math.sin(TAU * 579 * time)
        audio = motor + stroke * (0.34 * noise.uniform(-1, 1) + 0.20)
    else:
        feed = math.exp(-(((time - 0.93) * 37) % 1) * 8)
        audio = feed * (0.34 * noise.uniform(-1, 1) + 0.4 * math.sin(TAU * 177 * time))
    samples.append(round(audio * envelope * 28_000))

destination = Path(__file__).resolve().parents[1] / "assets" / "sounds" / "dot-matrix-pass.wav"
with wave.open(str(destination), "wb") as stream:
    stream.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
    stream.writeframes(struct.pack(f"<{len(samples)}h", *samples))
