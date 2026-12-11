# Generates `pulse-build.mp3`: one note repeated in sixteenths, a detuned saw stack with a sub, whose filter
# opens over the whole track so the tension builds to the last second. The track starts already audible and
# bright enough to carry (the build starts at --from, not from silence) and ends at full intensity with no
# fade, so the edit can cut it on the transition it leads into.
#
#   python3 longform/channel/music/make-pulse.py [--seconds 50] [--bpm 120] [--note 110] [--from 0.35]
#
# Needs numpy and ffmpeg. The edit lines the end of the track up with the cut through the bed's `start`.
import argparse, subprocess, tempfile, wave
from pathlib import Path
import numpy as np

SR = 48000
ap = argparse.ArgumentParser()
ap.add_argument('--seconds', type=float, default=50)
ap.add_argument('--bpm', type=float, default=120)
ap.add_argument('--note', type=float, default=110.0, help='Hz of the repeated note (110 = A2)')
ap.add_argument('--from', dest='start', type=float, default=0.35, help='build level at the first second, 0..1')
ap.add_argument('--out', default=str(Path(__file__).with_name('pulse-build.mp3')))
args = ap.parse_args()
rng = np.random.default_rng(3)


def saw(f, t):
    return 2 * ((np.cumsum(np.broadcast_to(f, t.shape) / SR) + rng.random()) % 1) - 1


def lowpass(x, cutoff, q):
    # State-variable filter with a per-sample cutoff.
    y = np.empty_like(x)
    low = band = 0.0
    for i in range(len(x)):
        f = 2 * np.sin(np.pi * min(cutoff[i], SR / 6) / SR)
        high = x[i] - low - band / q
        band += f * high
        low += f * band
        y[i] = low
    return y


t = np.arange(int(args.seconds * SR)) / SR
build = args.start + (1 - args.start) * (t / args.seconds) ** 1.5
step = 60 / args.bpm / 4
pos = (t % step) / step
idx = np.floor(t / step).astype(int)
since = pos * step  # seconds since the current note started
amp = np.exp(-since / (0.06 + 0.03 * build)) * (1 + 0.35 * (idx % 4 == 0))
cutoff = 250 + (300 + 2700 * build) * np.exp(-since / 0.05)
detune = [-8, 0, 8]
left = sum(saw(args.note * 2 ** (d / 1200), t) * (1 - 0.3 * k / 2) for k, d in enumerate(detune))
right = sum(saw(args.note * 2 ** (-d / 1200), t) * (0.7 + 0.3 * k / 2) for k, d in enumerate(detune))
sub = np.sin(2 * np.pi * args.note / 2 * t) * np.exp(-since / 0.09) * 0.7
attack = np.clip(t / 0.02, 0, 1)
mix = np.stack([lowpass(left, cutoff, 1.4) * amp + sub, lowpass(right, cutoff, 1.4) * amp + sub], 1) * attack[:, None]
mix = mix / np.max(np.abs(mix)) * 0.8

with tempfile.TemporaryDirectory() as tmp:
    raw = Path(tmp) / 'pulse.wav'
    with wave.open(str(raw), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', 'loudnorm=I=-18:TP=-2', '-b:a', '256k', args.out], check=True)
print(args.out)
