"""Cut the faces of 1980s devices out of public-domain reference photos into story textures.

Each face is a quadrilateral in a photo (corners: upper left, upper right, lower right, lower left as
seen on the object). It is rectified to a flat rectangle, brand marks are painted over with the
surrounding plastic, and the result is reduced like every photo texture of the engine: small size,
more contrast, a fixed palette without dithering (see docs/story-art-direction.md).

Usage: python3 scripts/device-textures.py REFS_DIR [OUT_DIR] [--only NAME,NAME]
REFS_DIR holds the reference photos under the file names below (downloaded at 1600-1920 px width from
the Wikimedia Commons pages listed in src/story/textures/SOURCES.md).
"""
import os
import sys

from PIL import Image, ImageEnhance, ImageFilter

# name: (photo, corners UL UR LR LL, output size, colours, boxes to paint over in output pixels)
# A box is (x0, y0, x1, y1) or (x0, y0, x1, y1, sx, sy): the fill colour is sampled at (sx, sy), else around the box.
FACES = {
    'notebook-deck': ('IBM_ThinkPad_Laptop.JPG', [(181, 679), (690, 547), (1050, 719), (503, 957)], (192, 128), 40, [(161, 102, 187, 125, 146, 99)]),
    'notebook-rim': ('IBM_ThinkPad_Laptop.JPG', [(68, 79), (635, 49), (688, 534), (161, 666)], (128, 96), 40, []),
    'notebook-shell': ('IBM_ThinkPad_Laptop.JPG', [(446, 849), (525, 816), (589, 865), (507, 907)], (64, 48), 40, []),
    'phone-face': ('IPhone_4_-_front.jpg', [(487, 249), (1590, 261), (1549, 2498), (451, 2456)], (64, 128), 40, []),
    'lightbox-trim': ('Light_table_in_command_center.jpg', [(1290, 2957), (3763, 2301), (3763, 2473), (1301, 3183)], (128, 24), 40, []),
    'lightbox-switch': ('Light_table_in_command_center.jpg', [(441, 2580), (1118, 2903), (1129, 3097), (441, 2763)], (96, 32), 40, []),
    'copier-feeder': ('The_Closest_Photocopier_(3594209596).jpg', [(422, 145), (739, 145), (723, 232), (419, 220)], (128, 48), 40, []),
    'copier-feed-track': ('The_Closest_Photocopier_(3594209596).jpg', [(306, 271), (575, 285), (574, 565), (309, 524)], (128, 128), 40, []),
    'copier-cassette': ('The_Closest_Photocopier_(3594209596).jpg', [(167, 560), (452, 607), (429, 655), (148, 605)], (128, 32), 40, []),
    'copier-service': ('The_Closest_Photocopier_(3594209596).jpg', [(803, 413), (902, 369), (870, 608), (795, 711)], (96, 128), 40, []),
    'copier-rollers': ('The_Closest_Photocopier_(3594209596).jpg', [(369, 230), (645, 245), (645, 262), (369, 245)], (128, 16), 40, []),
    'copier-vent': ('The_Closest_Photocopier_(3594209596).jpg', [(798, 467), (821, 465), (812, 532), (791, 532)], (48, 64), 40, []),
    'copier-keys': ('Impresora_Multifuncional_Canon.jpg', [(1477, 1040), (1930, 1036), (1922, 1197), (1477, 1209)], (96, 40), 40, []),
    'copier-options': ('Impresora_Multifuncional_Canon.jpg', [(559, 1040), (969, 1052), (969, 1209), (559, 1197)], (96, 40), 40, []),
    'copier-shell': ('Impresora_Multifuncional_Canon.jpg', [(488, 654), (1044, 654), (1052, 957), (390, 957)], (128, 32), 40, []),
    'copier-guide': ('Impresora_Multifuncional_Canon.jpg', [(823, 351), (1906, 347), (1906, 484), (811, 488)], (128, 32), 40, []),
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
    # Western Electric 2500 push-button desk phones, public domain (3072 x 2304); the beige one, top right.
    'desk-phone-keys': ('Western_Electric_2500.jpg', [(2090, 905), (2462, 905), (2462, 1205), (2090, 1205)], (96, 80), 32, []),
    'desk-phone-shell': ('Western_Electric_2500.jpg', [(2010, 930), (2075, 930), (2075, 1180), (2010, 1180)], (32, 64), 16, []),
    'desk-phone-handset': ('Western_Electric_2500.jpg', [(1945, 675), (2565, 675), (2585, 760), (1920, 760)], (128, 24), 24, []),
    # Sun SPARCstation 1 with its monitor and keyboard, public domain (448 x 496).
    'sparc-monitor-front': ('SPARCstation_1.jpg', [(3, 8), (350, 8), (343, 287), (5, 287)], (128, 104), 32, []),
    'sparc-box-front': ('SPARCstation_1.jpg', [(25, 331), (345, 331), (345, 362), (25, 362)], (128, 16), 24, []),
    'sparc-keyboard': ('SPARCstation_1.jpg', [(45, 388), (412, 358), (437, 468), (42, 485)], (256, 80), 32, []),
    # Nokia 1100 (2003), photographed flat from the front, CC0 (1440 x 2560); the maker's name above the screen is painted out.
    'candy-phone-face': ('Nokia_1100_2018_CC0.jpg', [(436, 316), (1086, 316), (1086, 2156), (436, 2156)], (96, 272), 40, [(26, 33, 70, 47, 18, 40)]),
    # Flat-panel monitor of the 2000s, public domain (1108 x 1220): the bezel; the screen is drawn over it.
    'lcd-monitor-front': ('Computer_monitor.jpg', [(34, 58), (1066, 47), (1066, 922), (38, 950)], (128, 112), 24, []),
    # Black office keyboard (Dell L100), public domain (2560 x 1920); the maker's name is painted out.
    'office-keyboard': ('Dell_L100_top.jpg', [(128, 710), (2458, 544), (2458, 1200), (176, 1408)], (256, 80), 24, [(170, 2, 212, 21, 214, 10)]),
    # Red-light enforcement camera, its sign and signal heads, Springfield, Ohio, public domain (1920 x 1638).
    'enforcement-camera-back': ('Red-light-camera-springfield-ohio.jpg', [(1250, 155), (1550, 145), (1540, 455), (1280, 465)], (64, 64), 24, []),
    'enforcement-camera-side': ('Red-light-camera-springfield-ohio.jpg', [(1555, 150), (1635, 245), (1590, 525), (1545, 455)], (32, 64), 24, []),
    'enforcement-sign': ('Red-light-camera-springfield-ohio.jpg', [(1208, 852), (1622, 802), (1625, 1302), (1210, 1336)], (96, 128), 40, []),
    'signal-head': ('Red-light-camera-springfield-ohio.jpg', [(642, 1088), (758, 1088), (758, 1196), (642, 1196)], (48, 48), 24, []),
}


# Faces cut from a photo with a coloured body round the panel: within this many output pixels of the
# border, warm (reddish) texels are the body bleeding in and are replaced by the panel's grey.
EDGE_CLEAN = {'candy-phone-face': 8}


def clean_edge(image, width):
    px = image.load()
    for y in range(image.height):
        for x in range(image.width):
            if min(x, y, image.width - 1 - x, image.height - 1 - y) >= width:
                continue
            r, g, b = px[x, y]
            if r > b + 12 and r > g + 12:
                v = (r + g + b) // 3
                px[x, y] = (v + 10, v + 24, v + 36)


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
    args = sys.argv[1:]
    only = None
    if '--only' in args:
        i = args.index('--only')
        only = set(args[i + 1].split(','))
        del args[i:i + 2]
    refs = args[0]
    out_dir = args[1] if len(args) > 1 else os.path.join(os.path.dirname(__file__), '..', 'src', 'story', 'textures')
    for name, (photo, corners, size, colours, boxes) in FACES.items():
        if only and name not in only:
            continue
        image = face(os.path.join(refs, photo), corners, size, colours, boxes)
        if name in EDGE_CLEAN:
            clean_edge(image, EDGE_CLEAN[name])
        image.save(os.path.join(out_dir, f'{name}.png'), optimize=True)
        print(name, size)


if __name__ == '__main__':
    main()
