"""Cut the textures of a car out of public-domain reference photos into story textures.

A car is built from a side profile extruded across its width (src/story/vehicles.js). Its textures are
planar projections of the real car, measured in metres:

- side: the body side seen square on, x along the car (front at +x), y up. It is rectified from a
  three-quarter photo with a homography fitted to points of known position: the tops and bottoms of both
  tyres (wheel base and tyre diameter are known), so the scale is metric. The alpha channel holds the
  paint mask: where it is set, the story tints the texel with the car's colour.
- front: the car's left half of the front, cut in vertical strips (the front is curved; a bilinear map
  per strip keeps grille and lamps straight and the strips seamless), then mirrored about the centre line.
- wheel: the front wheel cut out of the rectified side.
- glass: the windscreen, rectified; paint: a patch of bonnet, for the top surfaces.

Every texture is reduced like the other photo textures of the engine: box-filtered down from a large
rectification, more contrast, a fixed palette without dithering (see docs/story-art-direction.md).

Usage: python3 scripts/vehicle-textures.py REFS_DIR [OUT_DIR] [--only CAR]
REFS_DIR holds the reference photos under the file names below (the 1920 px renditions of the Wikimedia
Commons files listed in src/story/textures/SOURCES.md).
"""
import colorsys
import os
import sys

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

CARS = {
    # Toyota Camry 2002-2004 (XV30), US market. Wheel base 2.72 m, tyres 205/65 R15 (0.65 m).
    # Side: IFCAR, "2002-04 Toyota Camry LE.jpg"; front, glass and paint: IFCAR, "2002-2004 Toyota Camry 2.jpg".
    'camry': {
        'side': {
            'photo': '2002-04_Toyota_Camry_LE.jpg',
            # tyre top and bottom of the front (x = +1.36) and rear (x = -1.36) wheels
            'world': [(1.36, .65), (1.36, 0), (-1.36, .65), (-1.36, 0)],
            'image': [(790, 585), (800, 885), (1648, 465), (1652, 695)],
            'region': (-2.36, 2.36, .18, 1.56),
            'belt': 1.13,
            'size': (256, 76),
            # texels kept out of the paint mask (lamps, mirror glass, handles): (x0, x1, y0, y1) in metres
            'keep': [(2.0, 2.36, .78, 1.0), (-2.36, -2.22, .86, 1.1)],
        },
        'front': {
            'photo': '2002-2004_Toyota_Camry_2.jpg',
            # strips across the car's left half, u 0 (centre line) .. 1 (corner), v 0 (bumper bottom) .. 1 (bonnet edge)
            'strips': [
                ((0, .42), [(272, 505), (462, 572), (442, 926), (185, 975)]),
                ((.42, 1), [(462, 580), (850, 505), (880, 925), (442, 926)]),
            ],
            'size': (128, 54),
            'level': -.2,
            # brand mark on the grille, in output pixels of the full front
            'paint': [(57, 0, 71, 11, 64, 12)],
            'keep': [(0, .48, .55, 1), (.52, 1, .55, 1), (.36, .64, 0, .7), (0, .3, .05, .4), (.7, 1, .05, .4)],
        },
        'wheel': {'center': (1.36, .325), 'radius': .335, 'size': 48},
        'glass': {
            'photo': '2002-2004_Toyota_Camry_2.jpg',
            'image': [(800, 142), (1295, 152), (1135, 378), (535, 328)],
            'size': (96, 48),
        },
        'paint': {'photo': '2002-2004_Toyota_Camry_2.jpg', 'box': (360, 400, 760, 470), 'size': (64, 16)},
        'colours': 40,
    },

    # Honda Civic 2001-2003 sedan, US market. Wheel base 2.62 m, tyres 185/70 R14 (0.615 m).
    # All faces: IFCAR, "2001-2003 Honda Civic sedan.jpg".
    'civic': {
        'side': {
            'photo': '2001-2003_Honda_Civic_sedan.jpg',
            'world': [(1.31, .615), (1.31, 0), (-1.31, .615), (-1.31, 0)],
            'image': [(887, 663), (900, 1027), (1742, 509), (1750, 765)],
            'region': (-2.28, 2.28, .16, 1.58),
            'belt': .97,
            'size': (240, 72),
            'keep': [(1.85, 2.26, .62, .9), (-2.26, -2.1, .75, 1.0)],
        },
        'front': {
            'photo': '2001-2003_Honda_Civic_sedan.jpg',
            'strips': [
                ((0, .42), [(195, 548), (370, 598), (420, 935), (115, 950)]),
                ((.42, 1), [(370, 598), (690, 578), (720, 940), (420, 935)]),
            ],
            'size': (128, 54),
            'level': -.38,
            'paint': [(57, 2, 71, 16, 64, 20)],
            'keep': [(0, .45, .5, 1), (.55, 1, .5, 1), (.36, .64, 0, .45)],
        },
        'wheel': {'center': (1.31, .3075), 'radius': .32, 'size': 48},
        'glass': {'photo': '2001-2003_Honda_Civic_sedan.jpg', 'image': [(835, 133), (1235, 155), (1050, 430), (510, 345)], 'size': (96, 48)},
        'paint': {'photo': '2001-2003_Honda_Civic_sedan.jpg', 'box': (300, 420, 600, 480), 'size': (64, 16)},
        'colours': 40,
    },
    # Honda Accord 2003-2004 sedan, US market. Wheel base 2.74 m, tyres 205/65 R15 (0.65 m).
    # All faces: IFCAR, "2003-2004 Honda Accord LX sedan.jpg".
    'accord': {
        'side': {
            'photo': '2003-2004_Honda_Accord_LX_sedan.jpg',
            'world': [(1.37, .65), (1.37, 0), (-1.37, .65), (-1.37, 0)],
            'image': [(1005, 690), (1018, 1050), (1762, 558), (1770, 802)],
            'region': (-2.36, 2.5, .16, 1.58),
            'belt': 1.0,
            'size': (256, 72),
            'keep': [(1.95, 2.5, .68, .9), (-2.36, -2.2, .8, 1.05)],
        },
        'front': {
            'photo': '2003-2004_Honda_Accord_LX_sedan.jpg',
            'strips': [
                ((0, .42), [(203, 612), (410, 660), (430, 960), (95, 990)]),
                ((.42, 1), [(410, 660), (812, 580), (840, 970), (430, 960)]),
            ],
            'size': (128, 54),
            'level': -.38,
            'paint': [(57, 2, 71, 16, 64, 20)],
            'keep': [(0, .45, .55, 1), (.55, 1, .55, 1), (.36, .64, 0, .6)],
        },
        'wheel': {'center': (1.37, .325), 'radius': .335, 'size': 48},
        'glass': {'photo': '2003-2004_Honda_Accord_LX_sedan.jpg', 'image': [(870, 190), (1290, 212), (1110, 440), (545, 365)], 'size': (96, 48)},
        'paint': {'photo': '2003-2004_Honda_Accord_LX_sedan.jpg', 'box': (300, 470, 700, 540), 'size': (64, 16)},
        'colours': 40,
    },
    # Ford Crown Victoria 2003-2007. Wheel base 2.92 m, tyres 225/60 R16 (0.693 m).
    # All faces: IFCAR, "2003-2007 Ford Crown Victoria.jpg" (1408 px wide original).
    'crownvic': {
        'side': {
            'photo': '2003-2007_Ford_Crown_Victoria.jpg',
            'world': [(1.46, .693), (1.46, 0), (-1.46, .693), (-1.46, 0)],
            'image': [(672, 395), (680, 605), (1238, 323), (1243, 497)],
            'region': (-2.7, 2.8, .16, 1.58),
            'belt': 1.03,
            'size': (256, 64),
            'keep': [(2.2, 2.8, .72, .92), (-2.7, -2.55, .75, 1.0)],
        },
        'front': {
            'photo': '2003-2007_Ford_Crown_Victoria.jpg',
            'strips': [
                ((0, .45), [(185, 330), (300, 350), (330, 550), (120, 545)]),
                ((.45, 1), [(300, 350), (548, 360), (560, 550), (330, 550)]),
            ],
            'size': (128, 48),
            'level': -.22,
            'paint': [(58, 8, 70, 17, 52, 12)],
            'keep': [(0, 1, .55, 1), (.3, .7, 0, .35)],
        },
        'wheel': {'center': (1.46, .3465), 'radius': .355, 'size': 48},
        'glass': {'photo': '2003-2007_Ford_Crown_Victoria.jpg', 'image': [(605, 85), (870, 105), (800, 245), (425, 222)], 'size': (96, 48)},
        'paint': {'photo': '2003-2007_Ford_Crown_Victoria.jpg', 'box': (200, 260, 450, 300), 'size': (64, 16)},
        'colours': 40,
    },
}


def homography(src, dst):
    rows = []
    for (x, y), (u, v) in zip(src, dst):
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y, -u], [0, 0, 0, x, y, 1, -v * x, -v * y, -v]]
    _, _, vt = np.linalg.svd(np.array(rows, float))
    h = vt[-1].reshape(3, 3)
    return h / h[2, 2]


def rectify(image, world, points, region, ppm):
    """Resample the plane through `points` (image) = `world` (metres) over region (x0, x1, y0, y1) at ppm."""
    x0, x1, y0, y1 = region
    h = homography(world, points)
    size = (round((x1 - x0) * ppm), round((y1 - y0) * ppm))
    out_to_world = np.array([[1 / ppm, 0, x0], [0, -1 / ppm, y1], [0, 0, 1]])
    m = h @ out_to_world
    m = m / m[2, 2]
    return image.transform(size, Image.Transform.PERSPECTIVE, tuple(m.flatten()[:8]), Image.Resampling.BICUBIC)


def paint_over(image, box):
    """Fill a box with the colour sampled at (sx, sy), blurred into its frame, so a mark disappears."""
    x0, y0, x1, y1, sx, sy = box
    colour = image.crop((sx - 1, sy - 1, sx + 2, sy + 2)).resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
    image.paste(Image.new('RGB', (x1 - x0, y1 - y0), colour), (x0, y0))
    pad = 2
    area = (max(0, x0 - pad), max(0, y0 - pad), min(image.width, x1 + pad), min(image.height, y1 + pad))
    image.paste(image.crop(area).filter(ImageFilter.GaussianBlur(1)), area[:2])


def reduce(image, size, colours):
    out = image.resize(size, Image.Resampling.BOX)
    out = ImageEnhance.Contrast(out).enhance(1.15)
    return out.quantize(colors=colours, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')


def level(image, depth, reach=.45):
    """Straighten a bumper that bulges forward at the centre line: lift each column by up to `depth` of
    the height, most at the centre line (u = 0) and at the bottom, fading to nothing at u = reach and at the top."""
    a = np.asarray(image)
    h, w = a.shape[:2]
    out = np.empty_like(a)
    rows = np.arange(h)
    for x in range(w):
        k = max(0.0, 1 - (x / w) / reach)
        src = np.clip(np.round(rows + depth * h * k * rows / h).astype(int), 0, h - 1)
        out[:, x] = a[src, x]
    return Image.fromarray(out)


def paint_mask(image, keep, belt=None, floor=.3):
    """Alpha 255 where a texel is body paint, which the story tints with the car's colour.

    Below `belt` (a fraction of the height from the bottom; None: everywhere) every texel brighter than
    `floor` is paint, so shadows and reflections on the panels take the colour too; above it (glass
    with pillars and roof) only light, unsaturated texels are. `keep` boxes (fractions u0, u1, v0, v1
    from the bottom: lamps, grille, mirror) stay as photographed."""
    w, h = image.size
    mask = Image.new('L', (w, h), 0)
    px, mp = image.load(), mask.load()
    for y in range(h):
        low = belt is None or (1 - y / h) < belt
        for x in range(w):
            r, g, b = (c / 255 for c in px[x, y])
            hue, sat, val = colorsys.rgb_to_hsv(r, g, b)
            if (low and val > floor and sat < .3) or (val > .8 and sat < .07):
                mp[x, y] = 255
    for u0, u1, v0, v1 in keep:
        mask.paste(0, (round(u0 * w), round((1 - v1) * h), round(u1 * w), round((1 - v0) * h)))
    return mask


def build(name, spec, refs, out_dir):
    open_photo = lambda f: Image.open(os.path.join(refs, f)).convert('RGB')
    colours = spec['colours']
    written = []

    side = spec['side']
    x0, x1, y0, y1 = side['region']
    big = rectify(open_photo(side['photo']), side['world'], side['image'], side['region'], 400)
    img = reduce(big, side['size'], colours)
    keep = [((a - x0) / (x1 - x0), (b - x0) / (x1 - x0), (c - y0) / (y1 - y0), (d - y0) / (y1 - y0)) for a, b, c, d in side['keep']]
    belt = (side['belt'] - y0) / (y1 - y0)
    img.putalpha(paint_mask(img, keep, belt, side.get('floor', .3)))
    img.save(os.path.join(out_dir, f'{name}-side.png'), optimize=True)
    written.append(f'{name}-side')

    wheel = spec['wheel']
    cx, cy = wheel['center']
    r = wheel['radius']
    disc = rectify(open_photo(side['photo']), side['world'], side['image'], (cx - r, cx + r, cy - r, cy + r), 400)
    reduce(disc, (wheel['size'], wheel['size']), 24).save(os.path.join(out_dir, f'{name}-wheel.png'), optimize=True)
    written.append(f'{name}-wheel')

    front = spec['front']
    photo = open_photo(front['photo'])
    S = 400
    half = Image.new('RGB', (S, S))
    # Each strip is mapped bilinearly (corners UL, UR, LR, LL): neighbouring strips share an edge, and
    # a bilinear map spaces that edge the same way from both sides, so no seam opens between them.
    for (u0, u1), ((ulx, uly), (urx, ury), (lrx, lry), (llx, lly)) in front['strips']:
        w = round((u1 - u0) * S)
        strip = photo.transform((w, S), Image.Transform.QUAD, (ulx, uly, llx, lly, lrx, lry, urx, ury), Image.Resampling.BICUBIC)
        half.paste(strip, (round(u0 * S), 0))
    if front.get('level'):
        half = level(half, front['level'])
    full = Image.new('RGB', (2 * S, S))
    full.paste(half.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (0, 0))
    full.paste(half, (S, 0))
    img = full.resize(front['size'], Image.Resampling.BOX)
    for box in front['paint']:
        paint_over(img, box)
    img = reduce(img, front['size'], colours)
    img.putalpha(paint_mask(img, front['keep'], None, front.get('floor', .35)))
    img.save(os.path.join(out_dir, f'{name}-front.png'), optimize=True)
    written.append(f'{name}-front')

    glass = spec['glass']
    (ulx, uly), (urx, ury), (lrx, lry), (llx, lly) = glass['image']
    big = open_photo(glass['photo']).transform((glass['size'][0] * 4, glass['size'][1] * 4), Image.Transform.QUAD,
                                               (ulx, uly, llx, lly, lrx, lry, urx, ury), Image.Resampling.BICUBIC)
    reduce(big, glass['size'], 24).save(os.path.join(out_dir, f'{name}-glass.png'), optimize=True)
    written.append(f'{name}-glass')

    paint = spec['paint']
    reduce(open_photo(paint['photo']).crop(paint['box']), paint['size'], 16).save(os.path.join(out_dir, f'{name}-paint.png'), optimize=True)
    written.append(f'{name}-paint')
    return written


def main():
    args = sys.argv[1:]
    only = None
    if '--only' in args:
        i = args.index('--only')
        only = set(args[i + 1].split(','))
        del args[i:i + 2]
    refs = args[0]
    out_dir = args[1] if len(args) > 1 else os.path.join(os.path.dirname(__file__), '..', 'src', 'story', 'textures')
    for name, spec in CARS.items():
        if only and name not in only:
            continue
        print(name, ', '.join(build(name, spec, refs, out_dir)))


if __name__ == '__main__':
    main()
