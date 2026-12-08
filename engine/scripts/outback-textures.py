"""Cut the textures of the Victorian mallee (location `outback`, look/mallee.js) out of CC0 photo sets.

Ground, bark and salt are photo colour maps reduced like every story texture (128 px, more contrast, a
fixed palette without dithering, see scripts/photo-texture.py), tinted to the red sand and pale bark of
the mallee. The leaf cards are composed from photographed leaves: single leaves are cut out of an
ambientCG leaf atlas by their opacity, narrowed to the sickle shape of a eucalypt leaf, tinted
grey-green and hung in pendant sprays on a transparent card; the hummock grass and saltbush cards are
built the same way from a grass-blade atlas and the same leaves. Nothing is painted.

Usage: python3 scripts/outback-textures.py SRC_DIR [OUT_DIR]
SRC_DIR holds the unzipped ambientCG 1K downloads, one folder per asset (Ground097, Ground088,
Ground093C, Bark009, LeafSet022, Foliage006). Sources are listed in src/story/textures/SOURCES.md.
"""
import math
import os
import random
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageEnhance

SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'src', 'story', 'textures')


def colour(asset, kind='Color', ext=None):
    for e in ([ext] if ext else ['jpg', 'png']):
        path = os.path.join(SRC, asset, f'{asset}_1K-{e.upper()}_{kind}.{e}')
        if os.path.exists(path):
            return Image.open(path)
    raise FileNotFoundError(f'{asset} {kind}')


def reduce(image, size=128, colors=40, contrast=1.25, brightness=1.0, saturation=1.0, tint=None, strength=0.0):
    image = image.convert('RGB').resize((size, size), Image.Resampling.LANCZOS)
    image = ImageEnhance.Contrast(image).enhance(contrast)
    image = ImageEnhance.Brightness(image).enhance(brightness)
    image = ImageEnhance.Color(image).enhance(saturation)
    if tint:
        # Multiply towards a tint colour, keeping the photo's light and shade.
        a = np.asarray(image).astype(np.float32) / 255
        lum = a.mean(axis=2, keepdims=True)
        t = np.array([int(tint[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
        mixed = a * (1 - strength) + lum * t / max(t.mean(), 1e-3) * strength
        image = Image.fromarray(np.clip(mixed * 255, 0, 255).astype(np.uint8))
    return image.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')


def reduce_rgba(image, colors=32):
    """Palette-reduce the colour of an RGBA card and make its alpha binary."""
    rgb = image.convert('RGB').quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    alpha = image.getchannel('A').point(lambda v: 255 if v >= 128 else 0)
    rgb.putalpha(alpha)
    return rgb


def components(mask, minimum=200):
    """Bounding boxes of the connected regions of a boolean mask (4-neighbourhood)."""
    h, w = mask.shape
    seen = np.zeros_like(mask, bool)
    boxes = []
    for y0 in range(0, h, 2):
        for x0 in range(0, w, 2):
            if not mask[y0, x0] or seen[y0, x0]:
                continue
            q = deque([(y0, x0)])
            seen[y0, x0] = True
            xs, ys, n = [x0, x0], [y0, y0], 0
            while q:
                y, x = q.popleft()
                n += 1
                xs[0] = min(xs[0], x); xs[1] = max(xs[1], x); ys[0] = min(ys[0], y); ys[1] = max(ys[1], y)
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not seen[yy, xx]:
                        seen[yy, xx] = True
                        q.append((yy, xx))
            if n >= minimum:
                boxes.append((xs[0], ys[0], xs[1] + 1, ys[1] + 1))
    return boxes


def cutouts(asset, scale=4):
    """RGBA images of the single leaves or blades of an atlas, upright, at the atlas resolution."""
    col = colour(asset, 'Color', 'png').convert('RGB')
    op = colour(asset, 'Opacity', 'png').convert('L')
    small = np.asarray(op.resize((op.width // scale, op.height // scale))) > 128
    pieces = []
    for x0, y0, x1, y1 in components(small, minimum=40):
        box = (x0 * scale, y0 * scale, x1 * scale, y1 * scale)
        piece = col.crop(box)
        piece.putalpha(op.crop(box))
        pieces.append(piece)
    return pieces


def tinted(piece, tint, strength=.75, jitter=0.0, rnd=random):
    a = np.asarray(piece).astype(np.float32) / 255
    rgb, alpha = a[..., :3], a[..., 3:]
    lum = rgb.mean(axis=2, keepdims=True)
    t = np.array([int(tint[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
    t = t * (1 + (rnd.random() - .5) * jitter)
    out = rgb * (1 - strength) + lum / max(lum.mean(), 1e-3) * t * strength
    return Image.fromarray(np.clip(np.concatenate([out, alpha], axis=2) * 255, 0, 255).astype(np.uint8), 'RGBA')


def leaf_card(leaves, size=512, sprays=14, seed=11):
    """Pendant sprays of narrow grey-green leaves: the foliage of a mallee crown, seen from the side."""
    rnd = random.Random(seed)
    card = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    for s in range(sprays):
        # Each spray hangs from a point near the top half of the card and fans downwards.
        cx, cy = rnd.uniform(.15, .85) * size, rnd.uniform(.02, .55) * size
        for k in range(rnd.randint(10, 14)):
            leaf = rnd.choice(leaves)
            # Eucalypt leaves are long and narrow: squeeze the photographed leaf across.
            length = rnd.uniform(.2, .3) * size
            width = length * rnd.uniform(.16, .22)
            img = tinted(leaf, rnd.choice(['#8e9678', '#848e72', '#9aa084', '#7a8468', '#a4a68a']), .92, .15, rnd)
            img = img.resize((max(2, int(width)), max(2, int(length))), Image.Resampling.LANCZOS)
            angle = rnd.uniform(-50, 50) + 180      # hanging, tip down
            img = img.rotate(angle, expand=True, resample=Image.Resampling.BICUBIC)
            r = rnd.uniform(0, .16) * size
            a = math.radians(rnd.uniform(40, 140))
            x, y = cx + math.cos(a) * r - img.width / 2, cy + math.sin(a) * r * .6
            card.alpha_composite(img, (int(max(0, min(size - img.width, x))), int(max(0, min(size - img.height, y)))))
    return card


def blade_card(blades, size=512, count=70, seed=5, tints=('#a49c6c', '#948e60', '#b0a678', '#86845a')):
    """A hummock of grass blades fanning out from the bottom centre (spinifex)."""
    rnd = random.Random(seed)
    card = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    for k in range(count):
        blade = rnd.choice(blades)
        img = tinted(blade, rnd.choice(tints), .9, .2, rnd)
        length = rnd.uniform(.45, .9) * size
        img = img.resize((max(2, int(img.width * length / img.height * 1.1)), int(length)), Image.Resampling.LANCZOS)
        angle = rnd.uniform(-62, 62)
        img = img.rotate(angle, expand=True, resample=Image.Resampling.BICUBIC)
        x = size / 2 - img.width / 2 + rnd.uniform(-.12, .12) * size + math.sin(math.radians(-angle)) * length * .45
        y = size - img.height
        card.alpha_composite(img, (int(max(0, min(size - img.width, x))), int(max(0, y))))
    return card


def bush_card(leaves, size=512, count=280, seed=3):
    """Saltbush: a dense mound of small silver-grey leaves."""
    rnd = random.Random(seed)
    card = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    for k in range(count):
        leaf = rnd.choice(leaves)
        img = tinted(leaf, rnd.choice(['#a8ac98', '#9aa08c', '#b6b8a4', '#8c9480']), .85, .15, rnd)
        s = rnd.uniform(.07, .12) * size
        img = img.resize((max(2, int(s * .55)), max(2, int(s))), Image.Resampling.LANCZOS).rotate(rnd.uniform(0, 360), expand=True)
        # Inside a half ellipse resting on the bottom edge.
        while True:
            u, v = rnd.uniform(-1, 1), rnd.uniform(0, 1)
            if u * u + v * v <= 1:
                break
        x = size / 2 + u * size * .45 - img.width / 2
        y = size - v * size * .8 - img.height
        card.alpha_composite(img, (int(max(0, min(size - img.width, x))), int(max(0, min(size - img.height, y)))))
    return card


def main():
    os.makedirs(OUT, exist_ok=True)
    # Red sand with wind ripples (dunes, the deep part of a track) and compacted red dirt (tracks, shoulders).
    reduce(colour('Ground097'), contrast=1.45, saturation=.8, tint='#b4704c', strength=.6).save(os.path.join(OUT, 'outback-sand.png'))
    reduce(colour('Ground088'), contrast=1.4, saturation=.85, tint='#9c5a40', strength=.6).save(os.path.join(OUT, 'outback-dirt.png'))
    # Smooth mallee bark: pale grey and cream patches.
    reduce(colour('Bark009'), contrast=1.2, tint='#cfc4b0', strength=.6).save(os.path.join(OUT, 'gum-bark.png'))
    # Salt crust of a dry lake, faintly pink.
    reduce(colour('Ground093C'), contrast=1.15, brightness=1.12, tint='#f2e6e2', strength=.8, colors=24).save(os.path.join(OUT, 'salt-crust.png'))
    leaves = cutouts('LeafSet022')
    blades = cutouts('Foliage006')
    reduce_rgba(leaf_card(leaves).resize((128, 128), Image.Resampling.LANCZOS)).save(os.path.join(OUT, 'mallee-leaves.png'))
    reduce_rgba(blade_card(blades).resize((128, 128), Image.Resampling.LANCZOS)).save(os.path.join(OUT, 'spinifex-blades.png'))
    reduce_rgba(bush_card(leaves).resize((128, 128), Image.Resampling.LANCZOS)).save(os.path.join(OUT, 'saltbush-leaves.png'))
    print('leaves', len(leaves), 'blades', len(blades))


if __name__ == '__main__':
    main()
