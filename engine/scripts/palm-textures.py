"""Cut the fan palm textures from two public-domain photos (see src/story/textures/SOURCES.md).

Outputs, reduced like every story texture (small, contrast up, a few dozen colours, no dither):

- `palm-trunk.png`: a straight run of a Washingtonia trunk's leaf-base "boots", tiled around and up.
- `palm-frond.png`: one fan leaf with a hard alpha (alpha test, as games of the time drew foliage).
  The colour is the photographed leaf, cut with the pleats converging on the petiole at the bottom
  centre; the outline is traced over it the way car bodies are traced: a fan of leaflets that are
  joined near the petiole, split apart over their outer half and taper to points.
- `palm-skirt.png`: the skirt of dead fronds hanging under the crown, with a ragged lower edge.

Usage:
  python3 scripts/palm-textures.py PHOTO_DIR

PHOTO_DIR holds `Washingtonia_robusta_Tenerife.jpg` (1468 x 3264) and
`Washingtonia_robusta_Los_Cabos.jpg` (1536 x 2048), the originals, any EXIF rotation.
"""
import math
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageOps

OUT = Path(__file__).resolve().parent.parent / 'src' / 'story' / 'textures'

# Boxes in the upright photos.
TRUNK_BOX = (478, 1250, 548, 2250)   # Tenerife: the left palm's trunk, centre strip, below the crown
SKIRT_BOX = (690, 640, 950, 1140)    # Tenerife: the right palm's hanging skirt of dead fronds
FROND_BOX = (420, 680, 980, 975)     # Los Cabos: the centre fan, its petiole at the bottom centre


def reduce(image, size, colors, contrast=1.2, brightness=1.0):
    image = image.convert('RGB').resize(size, Image.Resampling.LANCZOS)
    image = ImageEnhance.Contrast(image).enhance(contrast)
    image = ImageEnhance.Brightness(image).enhance(brightness)
    return image.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')


def seamless_vertical(image, share=5):
    """Fold the bottom 1/share over the top so the strip tiles vertically without a seam."""
    h = image.height
    fold = h // share
    body = image.crop((0, 0, image.width, h - fold))
    tail = image.crop((0, h - fold, image.width, h))
    ramp = Image.linear_gradient('L').resize((image.width, fold)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    body.paste(Image.composite(tail, body.crop((0, 0, image.width, fold)), ramp), (0, 0))
    return body


def frond_mask(w, h, leaflets=19, spread=80, seed=7):
    """A fan leaf seen face on: leaflets radiate over +-spread degrees from the petiole at the bottom
    centre, joined over the inner half, then split and tapering, a few broken short."""
    rnd = random.Random(seed)
    big = 4
    mask = Image.new('L', (w * big, h * big), 0)
    d = ImageDraw.Draw(mask)
    ox, oy = w * big / 2, h * big - 1
    reach = min(w / 2, h) * big * .99
    step = 2 * spread / leaflets
    joined = []
    for i in range(leaflets + 1):
        a = math.radians(-spread + i * step)
        joined.append((ox + math.sin(a) * reach * .5, oy - math.cos(a) * reach * .5))
    d.polygon([(ox, oy)] + joined, fill=255)
    for i in range(leaflets):
        a0 = math.radians(-spread + i * step + step * .08)
        a1 = math.radians(-spread + (i + 1) * step - step * .08)
        mid = (a0 + a1) / 2
        length = reach * (.86 + rnd.random() * .14) * (.7 if rnd.random() < .12 else 1)
        # Outer leaflets droop: the tip bends down away from the centre line.
        droop = math.sin(mid) * abs(math.sin(mid)) * .22
        tip = (ox + math.sin(mid + droop) * length, oy - math.cos(mid + droop) * length)
        r0, r1 = reach * .48, length * .78
        d.polygon([(ox + math.sin(a0) * r0, oy - math.cos(a0) * r0),
                   (ox + math.sin(a0 + droop * .7) * r1, oy - math.cos(a0 + droop * .7) * r1), tip,
                   (ox + math.sin(a1 + droop * .7) * r1, oy - math.cos(a1 + droop * .7) * r1),
                   (ox + math.sin(a1) * r0, oy - math.cos(a1) * r0)], fill=255)
    return mask.resize((w, h), Image.Resampling.BOX).point(lambda v: 255 if v > 110 else 0)


def ragged_bottom(w, h, seed=3):
    """Opaque skirt with strands hanging to different lengths along the lower edge."""
    rnd = random.Random(seed)
    mask = Image.new('L', (w, h), 255)
    d = ImageDraw.Draw(mask)
    x = 0
    while x < w:
        width = rnd.randint(1, 3)
        top = int(h * (.72 + rnd.random() * .26))
        d.rectangle((x, top, x + width - 1, h), fill=0)
        x += width + rnd.randint(0, 2)
    return mask


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1])
    tenerife = ImageOps.exif_transpose(Image.open(src / 'Washingtonia_robusta_Tenerife.jpg')).convert('RGB')
    cabos = ImageOps.exif_transpose(Image.open(src / 'Washingtonia_robusta_Los_Cabos.jpg')).convert('RGB')

    trunk = seamless_vertical(tenerife.crop(TRUNK_BOX))
    reduce(trunk, (32, 256), 24, 1.3).save(OUT / 'palm-trunk.png', optimize=True)

    skirt = seamless_vertical(tenerife.crop(SKIRT_BOX).transpose(Image.Transpose.ROTATE_90), 4).transpose(Image.Transpose.ROTATE_270)
    skirt = reduce(skirt, (64, 128), 24, 1.2, .85).convert('RGBA')
    skirt.putalpha(ragged_bottom(64, 128))
    skirt.save(OUT / 'palm-skirt.png', optimize=True)

    frond = reduce(cabos.crop(FROND_BOX), (128, 68), 24, 1.25).convert('RGBA')
    frond.putalpha(frond_mask(128, 68))
    frond.save(OUT / 'palm-frond.png', optimize=True)
    print('wrote palm-trunk.png, palm-skirt.png, palm-frond.png')


if __name__ == '__main__':
    main()
