"""Cut the faces of 1980s devices out of public-domain reference photos into story textures.

Each face is a quadrilateral in a photo (corners: upper left, upper right, lower right, lower left as
seen on the object). It is rectified to a flat rectangle, brand marks are painted over with the
surrounding plastic, and the result is reduced like every photo texture of the engine: small size,
more contrast, a fixed palette without dithering (see docs/story-art-direction.md).

Usage: python3 scripts/device-textures.py REFS_DIR [OUT_DIR]
REFS_DIR holds the reference photos under the file names below (downloaded at 1600-1920 px width from
the Wikimedia Commons pages listed in src/story/textures/SOURCES.md).
"""
import os
import sys

from PIL import Image, ImageEnhance, ImageFilter

# name: (photo, corners UL UR LR LL, output size, colours, boxes to paint over in output pixels)
# A box is (x0, y0, x1, y1) or (x0, y0, x1, y1, sx, sy): the fill colour is sampled at (sx, sy), else around the box.
FACES = {
    # Commodore 64, Evan-Amos, public domain (1920 x 1085)
    'c64-top': ('Commodore-64-Computer-FL.jpg', [(468, 113), (1803, 437), (1508, 798), (152, 447)], (256, 136), 40, [(0, 0, 124, 30, 128, 32)]),
    'c64-front': ('Commodore-64-Computer-FL.jpg', [(152, 449), (1508, 801), (1500, 972), (113, 550)], (256, 32), 24, []),
    'c64-side': ('Commodore-64-Computer-FL.jpg', [(1508, 801), (1803, 439), (1815, 640), (1500, 972)], (96, 32), 24, []),
    # Commodore 1541 disk drive, Evan-Amos, public domain (1920 x 1399)
    'drive-front': ('Commodore-64-1541-Floppy-Drive-01.jpg', [(60, 680), (745, 1040), (745, 1350), (65, 1000)], (128, 64), 32, [(4, 4, 124, 22, 86, 14)]),
    'drive-top': ('Commodore-64-1541-Floppy-Drive-01.jpg', [(1180, 45), (1862, 330), (750, 1000), (60, 660)], (128, 192), 24, [(46, 58, 86, 100, 40, 130)]),
    'drive-side': ('Commodore-64-1541-Floppy-Drive-01.jpg', [(750, 1002), (1862, 332), (1868, 690), (745, 1350)], (192, 48), 24, []),
    # Acoustic coupler modem with handset, public domain (1542 x 1178)
    'modem-top': ('Acoustic_coupler_20041015_175456_1.jpg', [(350, 292), (1195, 692), (900, 1095), (38, 580)], (192, 96), 32, []),
    'modem-front': ('Acoustic_coupler_20041015_175456_1.jpg', [(38, 582), (900, 1097), (905, 1140), (35, 640)], (192, 16), 16, []),
    'handset': ('Acoustic_coupler_20041015_175456_1.jpg', [(820, 140), (1180, 250), (1150, 330), (800, 250)], (128, 32), 16, [(40, 0, 90, 32)]),
    'rubber-cup': ('Acoustic_coupler_20041015_175456_1.jpg', [(790, 590), (1040, 590), (1040, 800), (790, 800)], (64, 64), 16, []),
    # Star LC-10 dot-matrix printer, public domain (1603 x 1575)
    'printer-top': ('Star-LC-10-printer-01.jpg', [(650, 470), (1445, 865), (925, 1295), (160, 790)], (192, 128), 32, []),
    'printer-front': ('Star-LC-10-printer-01.jpg', [(165, 800), (925, 1310), (912, 1475), (205, 960)], (192, 48), 24, [(10, 8, 46, 22)]),
    # Apple Monitor III on an Apple IIe, public domain (608 x 503)
    'monitor-front': ('Apple_IIe_original.jpg', [(97, 68), (408, 66), (405, 298), (100, 300)], (128, 96), 32, [(98, 52, 128, 60)]),
    'monitor-side': ('Apple_IIe_original.jpg', [(408, 66), (464, 40), (466, 250), (405, 298)], (32, 96), 16, []),
    # Round office wall clock, CC0 (1920 x 1275); the maker's name on the dial is painted out.
    'clock-face': ('Round_analog_clock.jpg', [(812, 786), (1108, 786), (1108, 1082), (812, 1082)], (128, 128), 24, [(53, 27, 78, 39, 50, 40)]),
    # IBM PC keyboard, public domain (1280 x 960)
    'ibm-keyboard': ('Ibm_5150_keyboard.jpg', [(40, 235), (1245, 235), (1255, 702), (30, 705)], (256, 96), 32, [(16, 6, 40, 30)]),
}


def paint_over(image, box):
    """Fill a box with the blurred colour of a frame around it, so a mark disappears into the plastic."""
    x0, y0, x1, y1 = box[:4]
    pad = 3
    if len(box) == 6:
        sx, sy = box[4:]
        colour = image.crop((sx - 2, sy - 2, sx + 2, sy + 2)).resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
    else:
        frame = image.crop((max(0, x0 - pad), max(0, y0 - pad), min(image.width, x1 + pad), min(image.height, y1 + pad)))
        colour = frame.resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
    patch = Image.new('RGB', (x1 - x0, y1 - y0), colour)
    image.paste(patch, (x0, y0))
    region = image.crop((max(0, x0 - pad), max(0, y0 - pad), min(image.width, x1 + pad), min(image.height, y1 + pad))).filter(ImageFilter.GaussianBlur(1))
    image.paste(region, (max(0, x0 - pad), max(0, y0 - pad)))


def face(src, corners, size, colours, boxes):
    image = Image.open(src).convert('RGB')
    (ulx, uly), (urx, ury), (lrx, lry), (llx, lly) = corners
    # Rectify at four times the target size, then box-filter down so fine detail averages instead of aliasing.
    big = (size[0] * 4, size[1] * 4)
    flat = image.transform(big, Image.Transform.QUAD, (ulx, uly, llx, lly, lrx, lry, urx, ury), Image.Resampling.BICUBIC)
    out = flat.resize(size, Image.Resampling.BOX)
    for box in boxes:
        paint_over(out, box)
    out = ImageEnhance.Contrast(out).enhance(1.15)
    return out.quantize(colors=colours, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')


def main():
    refs = sys.argv[1]
    out_dir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'src', 'story', 'textures')
    for name, (photo, corners, size, colours, boxes) in FACES.items():
        face(os.path.join(refs, photo), corners, size, colours, boxes).save(os.path.join(out_dir, f'{name}.png'), optimize=True)
        print(name, size)


if __name__ == '__main__':
    main()
