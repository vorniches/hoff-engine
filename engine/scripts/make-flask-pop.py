"""Generate a short pressure pop and metallic cap tick (CC0)."""
import math
from pathlib import Path
import random
import struct
import wave

rate = 48000
rng = random.Random(17)
frames = []
for i in range(round(rate * .22)):
    t = i / rate
    phase = 2 * math.pi * (390 * t - 230 * t * t / .22)
    pop = math.sin(phase) * math.exp(-t * 55) * min(1, t * 1700)
    tick = rng.uniform(-1, 1) * math.exp(-t * 260) * .32
    ring = math.sin(2 * math.pi * 2280 * t) * math.exp(-t * 85) * .12
    frames.append(struct.pack('<h', round(24000 * (pop + tick + ring))))
path = Path(__file__).resolve().parents[1] / 'assets/sounds/flask-pop.wav'
with wave.open(str(path), 'wb') as sound:
    sound.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
    sound.writeframes(b''.join(frames))
