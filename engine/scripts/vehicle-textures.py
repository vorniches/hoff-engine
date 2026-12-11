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
            'region': (-2.36, 2.52, .18, 1.56),
            'belt': 1.13,
            'size': (528, 152),
            # texels kept out of the paint mask (lamps, mirror glass, handles): (x0, x1, y0, y1) in metres
            'keep': [(1.72, 2.52, .8, .95), (-2.36, -2.22, .86, 1.1)],
        },
        'front': {
            'photo': '2002-2004_Toyota_Camry_2.jpg',
            # strips across the car's left half, u 0 (centre line) .. 1 (corner), v 0 (bumper bottom) .. 1 (bonnet edge)
            'strips': [
                ((0, .4), [(285, 512), (495, 522), (430, 920), (180, 895)]),
                ((.4, .75), [(495, 522), (700, 526), (675, 940), (430, 920)]),
                ((.75, 1), [(700, 526), (890, 535), (935, 900), (675, 940)]),
            ],
            'size': (256, 108),
            # the reference car's own plate, painted out: the model's plate holder sits there
            'paint': [(111, 55, 145, 87, 100, 70)],
            'keep': [(0, .35, .68, 1), (.65, 1, .68, 1), (.3, .7, .7, 1), (0, .25, .08, .32), (.75, 1, .08, .32)],
        },
        # Rear: Cutlass, "2005 Toyota Camry LE V6 in Lunar Mist Metallic, rear left" (CC0); the 2005 facelift
        # keeps the body of the 2002-2004 car. Strips from the centre line to the left corner.
        'rear': {
            'photo': '2005_Toyota_Camry_LE_V6_in_Lunar_Mist_Metallic_rear_left_06-06-2026.jpg',
            'strips': [
                ((0, .4), [(1531, 395), (1250, 378), (1240, 868), (1531, 860)]),
                ((.4, 1), [(1250, 378), (1085, 392), (1003, 852), (1240, 868)]),
            ],
            'size': (256, 112),
            # the reference car's plate and its TOYOTA lettering (mirrored, it would read backwards)
            'paint': [(103, 22, 153, 50, 100, 62), (74, 19, 97, 34, 100, 40), (159, 19, 182, 34, 156, 40)],
            'keep': [(0, .27, .38, .9), (.73, 1, .38, .9)],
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
            'size': (480, 144),
            'keep': [(1.85, 2.26, .62, .9), (-2.26, -2.1, .75, 1.0)],
        },
        'front': {
            'photo': '2001-2003_Honda_Civic_sedan.jpg',
            'strips': [
                ((0, .4), [(225, 527), (395, 548), (379, 894), (118, 835)]),
                ((.4, .75), [(395, 548), (570, 572), (570, 934), (379, 894)]),
                ((.75, 1), [(570, 572), (690, 581), (726, 917), (570, 934)]),
            ],
            'size': (256, 108),
            # the reference car's own plate, painted out: the model's plate holder sits there
            'paint': [(112, 54, 144, 95, 100, 62)],
            'keep': [(0, .34, .6, 1), (.66, 1, .6, 1), (.3, .7, .6, 1)],
        },
        # Rear: Cutlass, "2004 Honda Civic VP sedan in Galapagos Green Metallic, rear left" (CC0), the 2004
        # facelift of the same body. Its green is greyed out with the rest of the paint (sat: any hue is paint).
        'rear': {
            'photo': '2004_Honda_Civic_VP_sedan_in_Galapagos_Green_Metallic_rear_left_06-13-2026.jpg',
            'strips': [
                ((0, .45), [(1508, 425), (1290, 436), (1290, 915), (1505, 905)]),
                ((.45, 1), [(1290, 436), (1100, 460), (985, 925), (1290, 915)]),
            ],
            'size': (256, 112),
            'paint': [(104, 30, 152, 62, 100, 70), (18, 37, 52, 50, 60, 44), (204, 37, 238, 50, 196, 44), (55, 66, 77, 80, 85, 73), (179, 66, 201, 80, 171, 73)],
            'keep': [(0, .3, .66, 1), (.7, 1, .66, 1)],
            'sat': 1,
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
            'size': (512, 144),
            'keep': [(1.95, 2.5, .68, .9), (-2.36, -2.2, .8, 1.05)],
        },
        'front': {
            'photo': '2003-2004_Honda_Accord_LX_sedan.jpg',
            'strips': [
                ((0, .4), [(234, 590), (420, 592), (381, 906), (92, 897)]),
                ((.4, .75), [(420, 592), (640, 585), (650, 968), (381, 906)]),
                ((.75, 1), [(640, 585), (805, 580), (840, 960), (650, 968)]),
            ],
            'size': (256, 108),
            # the reference car's own plate, painted out: the model's plate holder sits there
            'paint': [(112, 45, 144, 85, 100, 62)],
            'keep': [(0, .32, .58, 1), (.68, 1, .58, 1), (.28, .72, .68, 1)],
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
            'size': (512, 128),
            'keep': [(2.2, 2.8, .72, .92), (-2.7, -2.55, .75, 1.0)],
        },
        'front': {
            'photo': '2003-2007_Ford_Crown_Victoria.jpg',
            'strips': [
                ((0, .42), [(205, 325), (300, 345), (295, 540), (118, 537)]),
                ((.42, .75), [(300, 345), (430, 350), (430, 550), (295, 540)]),
                ((.75, 1), [(430, 350), (550, 355), (560, 540), (430, 550)]),
            ],
            'size': (256, 96),
            # the reference car's own plate, painted out: the model's plate holder sits there
            'paint': [(111, 50, 146, 95, 100, 62)],
            'keep': [(0, 1, .55, 1), (.3, .7, 0, .35)],
        },
        # Rear: M75, "Crown Victoria Special Edition Rear.jpg" (public domain), square on; a black car, so
        # every texel outside the lamps is paint and is lifted to the common brightness.
        'rear': {
            'photo': 'Crown_Victoria_Special_Edition_Rear.jpg',
            'strips': [((0, 1), [(300, 200), (75, 218), (55, 352), (300, 362)])],
            'size': (256, 104),
            'paint': [],
            'keep': [(0, .3, .45, 1), (.7, 1, .45, 1), (.3, .7, .3, .75)],
            'floor': 0,
            'sat': 1,
        },
        'wheel': {'center': (1.46, .3465), 'radius': .355, 'size': 48},
        'glass': {'photo': '2003-2007_Ford_Crown_Victoria.jpg', 'image': [(605, 85), (870, 105), (800, 245), (425, 222)], 'size': (96, 48)},
        'paint': {'photo': '2003-2007_Ford_Crown_Victoria.jpg', 'side_box': (.33,.49,.39,.55), 'size': (64, 16)},
        'colours': 40,
    },

    # USPS Grumman LLV. Wheel base 2.54 m, tyres P215/75R14 (0.67 m). Side and glass: "USPS-Mail-Truck.jpg"
    # (public domain); front: "1988 Grumman LLV, front left" (CC0). The eagle mark, the web address and the
    # fleet number are painted out; the red and blue stripes stay.
    'llv': {
        'side': {
            'photo': 'USPS-Mail-Truck.jpg',
            'world': [(1.27, .67), (1.27, 0), (-1.27, .67), (-1.27, 0)],
            'image': [(745, 852), (750, 1095), (1557, 795), (1562, 1038)],
            'region': (-2.15, 2.72, .16, 2.5),
            'belt': 0,
            'size': (512, 248),
            'keep': [(0, 1, 0, 1)],
            'paint': [(60, 44, 156, 120, 172, 88), (76, 148, 164, 174, 180, 160), (312, 0, 380, 22, 292, 16)],
        },
        'front': {
            'photo': 'llv-1988-fl.jpg',
            'strips': [((0, 1), [(480, 872), (158, 885), (150, 1238), (480, 1238)])],
            'size': (256, 144),
            'paint': [],
            'keep': [(0, 1, 0, 1)],
        },
        'wheel': {'center': (1.27, .335), 'radius': .34, 'size': 48},
        'glass': {'photo': 'USPS-Mail-Truck.jpg', 'image': [(450, 325), (860, 320), (800, 505), (405, 500)], 'size': (96, 48)},
        'paint': {'photo': 'USPS-Mail-Truck.jpg', 'side_box': (.11,.23,.22,.38), 'size': (64, 16)},
        'colours': 40,
    },
    # Volvo 240 GL sedan (1986-1993 face), US market. Wheel base 2.64 m, tyres 185/70 R14 (0.615 m).
    # Side, front, glass and paint: IFCAR, "Volvo 240 sedan 1.jpg" (public domain, 1882 x 1085).
    'volvo240': {
        'side': {
            'photo': 'Volvo_240_sedan_1.jpg',
            'world': [(1.32, .615), (1.32, 0), (-1.32, .615), (-1.32, 0)],
            'image': [(1100, 692), (1035, 1020), (1668, 553), (1640, 785)],
            'region': (-2.58, 2.24, .2, 1.46),
            'belt': .98,
            'size': (512, 136),
            # lamps wrapping round the corners and the grey sill trim stay as photographed
            'keep': [(2.0, 2.24, .5, .82), (-2.58, -2.42, .58, .92), (-2.58, 2.24, .2, .4)],
        },
        'front': {
            'photo': 'Volvo_240_sedan_1.jpg',
            'strips': [
                # u = 0 on the badge (the grille's centre line); the tops sit above the lamp chrome
                ((0, .4), [(357, 528), (528, 556), (525, 915), (360, 900)]),
                ((.4, .75), [(528, 556), (735, 582), (730, 935), (525, 915)]),
                ((.75, 1), [(735, 582), (845, 592), (905, 925), (730, 935)]),
            ],
            'size': (256, 112),
            'paint': [],
            # grille, lamps and the black bumper: almost the whole face is not paint
            'keep': [(0, 1, 0, 1)],
        },
        # Rear: OSX, "1991 Volvo 240 GL sedan (2015-11-13) 02.jpg" (public domain), rear left. The plate
        # and the model lettering are painted out.
        'rear': {
            'photo': '1991_Volvo_240_GL_sedan__2015-11-13__02.jpg',
            'strips': [
                ((0, .5), [(440, 645), (690, 700), (690, 995), (445, 965)]),
                ((.5, 1), [(690, 700), (900, 745), (905, 1015), (690, 995)]),
            ],
            'size': (256, 112),
            'paint': [(70, 14, 186, 62, 40, 6), (176, 0, 226, 24, 40, 6)],
            'keep': [(0, 1, 0, .3), (.55, 1, .3, .78)],
        },
        'wheel': {'center': (1.32, .3075), 'radius': .315, 'size': 48},
        'glass': {'photo': 'Volvo_240_sedan_1.jpg', 'image': [(805, 168), (1290, 195), (1260, 410), (650, 350)], 'size': (96, 48)},
        'paint': {'photo': 'Volvo_240_sedan_1.jpg', 'box': (520, 430, 900, 500), 'size': (64, 16)},
        'colours': 40,
    },

    # Isuzu NPR box truck (1995-2004 cab), 4.17 m wheel base, tyres 215/85 R16 (0.77 m).
    # Side: "Conlin's Furniture branded Isuzu NPR truck in Gillette, Wyoming.jpg" (CC0, Mr. Satterly), lettering
    # painted out; front and glass: "Isuzu N-Series. Refrigerated box rigid truck. Spielvogel 2013.jpg" (CC0).
    'npr': {
        'side': {
            'photo': 'npr-side-cc0.jpg',
            'world': [(2.08, .772), (2.08, 0), (-2.08, .772), (-2.08, 0)],
            'image': [(400, 793), (400, 957), (1282, 793), (1282, 957)],
            'region': (-4.45, 3.35, .16, 3.5),
            'belt': 1.46,
            'size': (512, 220),
            'keep': [(3.0, 3.35, .85, 1.1), (-4.45, -4.3, .7, 1.1)],
            'paint': [(58, 29, 333, 154, 30, 90), (405, 125, 492, 170, 455, 110)],
        },
        'front': {
            'photo': 'npr-front-cc0.jpg',
            'strips': [((0, 1), [(1117, 637), (737, 637), (703, 1043), (1117, 1043)])],
            'size': (256, 144),
            'paint': [(99, 119, 157, 137, 100, 108), (102, 14, 154, 29, 160, 22)],
            'keep': [(.62, 1, .35, .62), (0, .38, .35, .62)],
        },
        'wheel': {'center': (2.08, .386), 'radius': .38, 'size': 48},
        'glass': {'photo': 'npr-front-cc0.jpg', 'image': [(750, 385), (1484, 385), (1484, 637), (750, 637)], 'size': (96, 48)},
        'paint': {'photo': 'npr-side-cc0.jpg', 'side_box': (.08, .1, .14, .2), 'size': (64, 16)},
        'colours': 40,
    },

    # Toyota Land Cruiser 70 Troop Carrier (VDJ78R, 2007-), the four-wheel drive of country police and
    # parks. Wheel base 2.98 m, tyres 7.50 R16 (0.80 m). OSX, "2008 Toyota Land Cruiser (VDJ78R) WorkMate
    # Troop Carrier 3-door wagon (2009-08-21).jpg" (public domain), saved as troopy.jpg.
    'troopy': {
        'side': {
            'photo': 'troopy.jpg',
            'world': [(1.49, .8), (1.49, 0), (-1.49, .8), (-1.49, 0)],
            'image': [(1232, 842), (1236, 1496), (1742, 630), (1734, 924)],
            'region': (-2.82, 2.5, .2, 2.0),
            'belt': 1.3,
            'size': (512, 174),
            'keep': [(2.25, 2.5, .85, 1.4), (-2.82, -2.7, .8, 1.25)],
        },
        'front': {
            'photo': 'troopy.jpg',
            # the grille from the centre line to its edge, then the headlamp and the indicator to the corner
            'strips': [
                ((0, .52), [(340, 533), (652, 612), (648, 1188), (332, 1182)]),
                ((.52, 1), [(652, 612), (1122, 632), (1112, 1186), (648, 1188)]),
            ],
            'size': (256, 144),
            # the Toyota badge in the grille and the reference car's plate
            'paint': [(119, 26, 137, 48, 112, 37), (106, 84, 150, 121, 98, 100)],
            'keep': [(0, .55, .55, 1), (.55, 1, .6, .97), (0, 1, 0, .5)],
            'floor': .5,
        },
        'wheel': {'center': (1.49, .4), 'radius': .4, 'size': 48},
        'glass': {'photo': 'troopy.jpg', 'image': [(852, 172), (1445, 118), (1412, 404), (762, 396)], 'size': (96, 48)},
        'paint': {'photo': 'troopy.jpg', 'side_box': (.5, .58, .58, .68), 'size': (64, 16)},
        'colours': 40,
    },

    # Jeep Cherokee (KL) 2014, US market Sport/Latitude body. Wheel base 2.70 m, tyres 225/60 R17 (0.70 m),
    # 4.62 m long, 1.86 m wide. OSX, "2014 Jeep Cherokee (KL) Sport wagon (2015-05-29) 01.jpg" (front
    # three-quarter) and "... 02.jpg" (rear three-quarter), both public domain, saved as cherokee-01.jpg and
    # cherokee-02.jpg. The front photo foreshortens the tail too much, so the side behind the B-pillar
    # (x < 0) comes from the rear photo (`second`), stretched along x so its rear wheel sits on its axle.
    'cherokee': {
        'side': {
            'photo': 'cherokee-01.jpg',
            'world': [(1.35, .70), (1.35, 0), (-1.35, .70), (-1.35, 0)],
            'image': [(803, 875), (822, 1290), (158, 685), (165, 965)],
            'second': {
                'photo': 'cherokee-02.jpg',
                'image': [(1810, 667), (1795, 947), (1165, 898), (1145, 1365)],
                'below': 0, 'stretch': 1.35 / 1.27,
            },
            'region': (-2.36, 2.44, .16, 1.74),
            'belt': 1.16,
            'size': (512, 168),
            # the CHEROKEE script on the front door, painted out: (x0, x1, y0, y1) in metres, sampled below it
            'paint_m': [(.25, .62, .56, .68, .5)],
            'keep': [(1.86, 2.44, .86, 1.06), (-2.36, -2.12, 1.02, 1.3)],
        },
        'front': {
            'photo': 'cherokee-01.jpg',
            # the car's right half (nearer the camera), from the centre line of the grille to the corner
            'strips': [
                ((0, .45), [(1651, 735), (1430, 742), (1418, 1222), (1765, 1240)]),
                ((.45, 1), [(1430, 742), (985, 742), (1002, 1102), (1418, 1222)]),
            ],
            'size': (256, 112),
            # the Jeep badge on the bonnet edge and the reference car's plate holder
            'paint': [(108, 0, 148, 8, 96, 3), (104, 60, 152, 88, 100, 56)],
            'keep': [(0, .55, .3, .9), (.5, 1, .62, 1), (.45, 1, .3, .55), (0, 1, 0, .3)],
        },
        'rear': {
            'photo': 'cherokee-02.jpg',
            'strips': [
                ((0, .5), [(420, 592), (660, 582), (650, 1190), (350, 1125)]),
                ((.5, 1), [(660, 582), (880, 588), (960, 1250), (650, 1190)]),
            ],
            'size': (256, 112),
            # the SPORT badges (one of them mirrored) and the reference car's plate
            'paint': [(70, 52, 114, 68, 92, 48), (160, 52, 194, 68, 176, 48), (110, 68, 146, 92, 104, 64)],
            'keep': [(.3, 1, .68, 1), (0, 1, 0, .4)],
        },
        'wheel': {'center': (1.35, .35), 'radius': .36, 'size': 48},
        'glass': {'photo': 'cherokee-01.jpg', 'image': [(600, 360), (1010, 352), (1340, 545), (790, 585)], 'size': (96, 48)},
        'paint': {'photo': 'cherokee-01.jpg', 'box': (1060, 610, 1440, 680), 'size': (64, 16)},
        'colours': 40,
    },
    # Toyota Prius (XW30) 2010-2015: 4.48 m long, 1.745 m wide, 1.49 m high, 2.70 m wheel base, 195/65 R15.
    # Side: IFCAR, "2012 Toyota Prius -- 07-08-2012 2.jpg"; front and paint: IFCAR, "2012 Toyota Prius --
    # 02-16-2012.jpg"; rear: Cutlass, "2010 Toyota Prius Two in Winter Gray Metallic, rear left, 07-04-2026.jpg".
    'prius': {
        'side': {
            'photo': 'prius-side.jpg',
            'world': [(1.35, .635), (1.35, 0), (-1.35, .635), (-1.35, 0)],
            'image': [(645, 563), (650, 835), (1688, 527), (1692, 752)],
            'region': (-2.14, 2.30, .14, 1.56),
            'belt': 1.08,
            'size': (512, 164),
            # the Hybrid Synergy Drive badge on the front wing
            'paint_m': [(.96, 1.16, .82, .92, .78)],
            'keep': [(1.86, 2.30, .78, 1.0), (-2.14, -1.92, .98, 1.26)],
        },
        'front': {
            'photo': 'prius-front.jpg',
            # the car's left half (nearer the camera), from the badge on the centre line to the corner
            'strips': [
                ((0, .5), [(1683, 668), (1290, 738), (1300, 1185), (1690, 1100)]),
                ((.5, 1), [(1290, 738), (925, 662), (905, 1120), (1300, 1185)]),
            ],
            'size': (256, 112),
            'paint': [],
            'keep': [(.45, 1, .5, 1), (0, .5, .55, .85), (0, .75, 0, .3), (.55, .85, .05, .4)],
        },
        'rear': {
            'photo': 'prius-rear.jpg',
            'strips': [
                ((0, .5), [(1513, 325), (1330, 328), (1315, 882), (1513, 890)]),
                ((.5, 1), [(1330, 328), (1015, 360), (1025, 872), (1315, 882)]),
            ],
            'size': (256, 112),
            'gain': 1.65,
            'paint': [],
            'keep': [(.6, 1, .45, 1), (0, 1, 0, .35)],
        },
        'wheel': {'center': (1.35, .317), 'radius': .33, 'size': 48},
        'glass': {'photo': 'prius-front.jpg', 'image': [(640, 230), (1450, 260), (1760, 640), (980, 600)], 'size': (96, 48)},
        'paint': {'photo': 'prius-front.jpg', 'box': (1350, 580, 1650, 640), 'size': (64, 16)},
        'colours': 40,
    },
    # Freightliner Cascadia sleeper tractor: about 7.6 m long, 2.5 m wide, 4.1 m to the roof fairing,
    # 11R22.5 tyres (1.05 m), a steer axle and a drive tandem. FLGALine1999, "Walmart Freightliner
    # Cascadia truck - Bainbridge, GA 2026.jpg" (CC0), resized to 1920 px; the fleet words painted out.
    'cascadia': {
        'side': {
            'photo': 'cascadia.jpg',
            'world': [(2.9, 1.05), (2.9, 0), (-2.35, 1.05), (-2.35, 0)],
            'image': [(483, 853), (472, 1033), (977, 882), (980, 1030)],
            'region': (-4.35, 4.35, .3, 4.2),
            'belt': 2.1,
            'size': (512, 228),
            'paint_m': [(1.35, 2.3, 1.55, 1.85, 1.45), (.45, 1.2, 1.08, 1.32, 1.42), (-.5, -.05, 2.45, 2.8, 2.35)],
            'keep': [(1.3, 2.3, 2.0, 2.8), (2.4, 4.35, 2.0, 3.2), (-4.35, 4.35, .3, 1.0)],
        },
        'front': {
            'photo': 'cascadia.jpg',
            'strips': [
                ((0, .5), [(165, 748), (255, 758), (255, 1005), (165, 1000)]),
                ((.5, 1), [(255, 758), (388, 705), (382, 995), (255, 1005)]),
            ],
            'size': (256, 112),
            'paint': [],
            'keep': [(0, .5, .2, 1), (.6, 1, .35, .65), (0, 1, 0, .2)],
        },
        'wheel': {'center': (2.9, .525), 'radius': .55, 'size': 48},
        'glass': {'photo': 'cascadia.jpg', 'image': [(255, 560), (560, 540), (600, 690), (265, 700)], 'size': (96, 48)},
        'paint': {'photo': 'cascadia.jpg', 'box': (262, 702, 330, 740), 'size': (64, 16)},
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


def even_paint(image, mask, target=.8):
    """Scale the paint texels (mask set) so their mean brightness is `target`. Photos light the panels of
    one car differently (a side in shade, a bonnet in sun); evened out, the side, front and top of a car
    take its colour alike, and the panels keep their own shading around that mean."""
    a = np.asarray(image).astype(float) / 255
    m = np.asarray(mask) > 0
    if not m.any():
        return image
    # Grey first: the reference car's own colour must not tint the story's paint.
    a[m] = (a[m] @ np.array([.299, .587, .114]))[:, None].repeat(3, axis=1)
    k = target / max(.05, a[m].mean())
    a[m] = np.clip(a[m] * k, 0, 1)
    return Image.fromarray((a * 255).round().astype(np.uint8))


def paint_mask(image, keep, belt=None, floor=.3, sat_max=.3):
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
            if (low and val > floor and sat < sat_max) or (val > .8 and sat < .07):
                mp[x, y] = 255
    for u0, u1, v0, v1 in keep:
        mask.paste(0, (round(u0 * w), round((1 - v1) * h), round(u1 * w), round((1 - v0) * h)))
    return mask


def build_face(name, face, front, open_photo, colours, out_dir):
    """A front or rear: the car's half from the centre line to the corner, cut in strips, mirrored."""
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
    if front.get('gain'):
        # A reference car in a dark colour: brighten it towards a light paint, so the tint reads as on the side.
        # The grey of the reference has a blue cast: take most of the colour out of the panels first, but
        # keep the red of the lamps.
        a = np.asarray(half).astype(float)
        red = (a[..., 0] > a[..., 2] * 1.3) & (a[..., 0] > 90)
        grey = np.asarray(ImageEnhance.Color(half).enhance(.25)).astype(float)
        a = np.where(red[..., None], a, grey * front['gain'])
        half = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    full = Image.new('RGB', (2 * S, S))
    full.paste(half.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (0, 0))
    full.paste(half, (S, 0))
    img = full.resize(front['size'], Image.Resampling.BOX)
    for box in front['paint']:
        paint_over(img, box)
    img = reduce(img, front['size'], colours)
    mask = paint_mask(img, front['keep'], None, front.get('floor', .35), front.get('sat', .3))
    img = even_paint(img, mask)
    img.putalpha(mask)
    img.save(os.path.join(out_dir, f'{name}-{face}.png'), optimize=True)


def build(name, spec, refs, out_dir):
    open_photo = lambda f: Image.open(os.path.join(refs, f)).convert('RGB')
    colours = spec['colours']
    written = []

    side = spec['side']
    x0, x1, y0, y1 = side['region']
    big = rectify(open_photo(side['photo']), side['world'], side['image'], side['region'], 400)
    if 'second' in side:
        # The side below x = `below` from a second photo of the same car, rectified over a region shrunk by
        # `stretch` along x and stretched back, so its wheel lands on the axle the geometry has.
        sec = side['second']
        cut, k = sec.get('below', 0), sec.get('stretch', 1)
        part = rectify(open_photo(sec['photo']), sec.get('world', side['world']), sec['image'], (x0 / k, cut / k, y0, y1), 400)
        width = round((cut - x0) * 400)
        part = part.resize((width, big.height), Image.Resampling.BICUBIC)
        # The two photos are lit differently: match the panels' brightness on both sides of the cut
        # (a band of door below the belt), so the seam does not show as a step.
        band = lambda im, a, b: np.asarray(im.crop((a, round((y1 - sec.get('band', (.6, 1.0))[1]) * 400), b,
                                                   round((y1 - sec.get('band', (.6, 1.0))[0]) * 400)))).astype(float).mean()
        gain = band(big, width, width + 120) / max(1, band(part, width - 120, width))
        part = Image.fromarray(np.clip(np.asarray(part).astype(float) * gain, 0, 255).astype(np.uint8))
        big.paste(part, (0, 0))
    img = reduce(big, side['size'], colours)
    for box in side.get('paint', []):
        paint_over(img, box)
    # Marks given in metres: (x0, x1, y0, y1, y of the sample just below).
    for a, b, c, d, s in side.get('paint_m', []):
        px = lambda x: round((x - x0) / (x1 - x0) * img.width)
        py = lambda y: round((y1 - y) / (y1 - y0) * img.height)
        paint_over(img, (px(a), py(d), px(b), py(c), px((a + b) / 2), py(s)))
    keep = [((a - x0) / (x1 - x0), (b - x0) / (x1 - x0), (c - y0) / (y1 - y0), (d - y0) / (y1 - y0)) for a, b, c, d in side['keep']]
    belt = (side['belt'] - y0) / (y1 - y0)
    mask = paint_mask(img, keep, belt, side.get('floor', .3))
    img = even_paint(img, mask)
    img.putalpha(mask)
    img.save(os.path.join(out_dir, f'{name}-side.png'), optimize=True)
    written.append(f'{name}-side')

    wheel = spec['wheel']
    cx, cy = wheel['center']
    r = wheel['radius']
    disc = rectify(open_photo(side['photo']), side['world'], side['image'], (cx - r, cx + r, cy - r, cy + r), 400)
    reduce(disc, (wheel['size'], wheel['size']), 24).save(os.path.join(out_dir, f'{name}-wheel.png'), optimize=True)
    written.append(f'{name}-wheel')

    for face in ('front', 'rear'):
        if face in spec:
            build_face(name, face, spec[face], open_photo, colours, out_dir)
            written.append(f'{name}-{face}')

    glass = spec['glass']
    (ulx, uly), (urx, ury), (lrx, lry), (llx, lly) = glass['image']
    big = open_photo(glass['photo']).transform((glass['size'][0] * 4, glass['size'][1] * 4), Image.Transform.QUAD,
                                               (ulx, uly, llx, lly, lrx, lry, urx, ury), Image.Resampling.BICUBIC)
    reduce(big, glass['size'], 24).save(os.path.join(out_dir, f'{name}-glass.png'), optimize=True)
    written.append(f'{name}-glass')

    paint = spec['paint']
    if 'side_box' in paint:
        panel = Image.open(os.path.join(out_dir, f'{name}-side.png')).convert('RGB')
        x0, y0, x1, y1 = paint['side_box']
        patch = panel.crop((round(x0*panel.width), round(y0*panel.height), round(x1*panel.width), round(y1*panel.height)))
    else:
        patch = open_photo(paint['photo']).crop(paint['box'])
    top = reduce(patch, paint['size'], 16)
    even_paint(top, Image.new('L', top.size, 255)).save(os.path.join(out_dir, f'{name}-paint.png'), optimize=True)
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
