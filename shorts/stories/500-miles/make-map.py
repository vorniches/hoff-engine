"""Render the wall map of the 500-mile email short: the eastern United States as a 1990s printed paper map.

The projection is azimuthal equidistant, centred on Chapel Hill, North Carolina, so every distance from
the campus is true and a circle drawn around it on the map is a true distance circle (the geostatistician's
radius, and how far light gets in three milliseconds).

Geodata: Natural Earth 1:50m (public domain), https://github.com/nvkelso/natural-earth-vector, files
ne_50m_admin_1_states_provinces_lakes, ne_50m_admin_0_countries_lakes, ne_50m_lakes,
ne_50m_rivers_lake_centerlines (GeoJSON).

Usage: python3 make-map.py GEOJSON_DIR [OUT_PNG]
Writes map.png (and map.json with the map frame: pixels per mile and Chapel Hill's pixel position).
"""
import json
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont

CENTER = (35.9132, -79.0558)  # Chapel Hill
R = 3958.8  # Earth radius, miles
# Map frame in miles from Chapel Hill (x east, y north) and output size.
X0, X1, Y0, Y1 = -960.0, 720.0, -700.0, 640.0
W = 1400
PPM = W / (X1 - X0)
H = round((Y1 - Y0) * PPM)
SS = 2  # supersampling for clean lines, reduced at the end

PAPER = (238, 232, 212)
WATER = (172, 205, 222)
WATER_LINE = (92, 140, 176)
FOREIGN = (226, 220, 200)
BORDER = (96, 88, 80)
INK = (44, 40, 38)
STATES = [(241, 214, 150), (236, 180, 168), (196, 214, 160), (232, 196, 132), (206, 190, 214), (238, 222, 186)]


def project(lon, lat):
    p1, l0 = math.radians(CENTER[0]), math.radians(CENTER[1])
    p, l = math.radians(lat), math.radians(lon)
    cc = math.sin(p1) * math.sin(p) + math.cos(p1) * math.cos(p) * math.cos(l - l0)
    c = math.acos(max(-1.0, min(1.0, cc)))
    k = 1.0 if c < 1e-9 else c / math.sin(c)
    x = R * k * math.cos(p) * math.sin(l - l0)
    y = R * k * (math.cos(p1) * math.sin(p) - math.sin(p1) * math.cos(p) * math.cos(l - l0))
    return x, y


def px(lon, lat):
    x, y = project(lon, lat)
    return ((x - X0) * PPM * SS, (Y1 - y) * PPM * SS)


def rings(geometry):
    if geometry['type'] == 'Polygon':
        return [geometry['coordinates']]
    if geometry['type'] == 'MultiPolygon':
        return geometry['coordinates']
    return []


def lines(geometry):
    if geometry['type'] == 'LineString':
        return [geometry['coordinates']]
    if geometry['type'] == 'MultiLineString':
        return geometry['coordinates']
    return []


def near(feature):
    lon0, lat0, lon1, lat1 = 180, 90, -180, -90
    for poly in rings(feature['geometry']):
        for x, y in poly[0]:
            lon0, lat0, lon1, lat1 = min(lon0, x), min(lat0, y), max(lon1, x), max(lat1, y)
    return lon1 > -100 and lon0 < -55 and lat1 > 22 and lat0 < 52


def colour_states(states):
    """Greedy colouring: neighbours (states sharing border vertices) get different colours."""
    keys = []
    for f in states:
        pts = set()
        for poly in rings(f['geometry']):
            for x, y in poly[0]:
                pts.add((round(x, 3), round(y, 3)))
        keys.append(pts)
    colours = []
    for i, pts in enumerate(keys):
        taken = {colours[j] for j in range(i) if len(pts & keys[j]) >= 2}
        colours.append(next(c for c in range(len(STATES)) if c not in taken))
    return colours


def font(name, size):
    for path in [f'/System/Library/Fonts/Supplemental/{name}', f'/Library/Fonts/{name}']:
        if os.path.exists(path):
            return ImageFont.truetype(path, size * SS)
    return ImageFont.load_default()


CITIES = [
    # name, lat, lon, label offset (dx, dy in px), capital-size label
    ('Chapel Hill', 35.9132, -79.0558, (10, 6), True),
    ('Raleigh', 35.78, -78.64, (8, -18), False),
    ('Richmond', 37.54, -77.44, (8, -6), False),
    ('Norfolk', 36.85, -76.29, (8, 0), False),
    ('Washington', 38.91, -77.04, (8, -8), True),
    ('Baltimore', 39.29, -76.61, (8, -12), False),
    ('Philadelphia', 39.95, -75.17, (8, -2), False),
    ('Princeton', 40.36, -74.67, (8, -6), False),
    ('New York', 40.71, -74.01, (8, -6), True),
    ('Hartford', 41.76, -72.68, (-64, -8), False),
    ('Providence', 41.82, -71.41, (8, 2), False),
    ('Boston', 42.36, -71.06, (8, -12), True),
    ('Albany', 42.65, -73.75, (8, -10), False),
    ('Buffalo', 42.89, -78.88, (8, -10), False),
    ('Pittsburgh', 40.44, -79.99, (8, -8), False),
    ('Cleveland', 41.50, -81.69, (8, -12), False),
    ('Detroit', 42.33, -83.05, (8, -12), False),
    ('Toronto', 43.65, -79.38, (8, -12), False),
    ('Montreal', 45.50, -73.57, (8, -10), False),
    ('Columbus', 39.96, -83.00, (8, -8), False),
    ('Cincinnati', 39.10, -84.51, (8, -2), False),
    ('Indianapolis', 39.77, -86.16, (8, -10), False),
    ('Chicago', 41.88, -87.63, (8, -12), True),
    ('Louisville', 38.25, -85.76, (8, -6), False),
    ('St. Louis', 38.63, -90.20, (8, -10), False),
    ('Nashville', 36.16, -86.78, (8, -8), False),
    ('Memphis', 35.15, -90.05, (8, -6), True),
    ('Knoxville', 35.96, -83.92, (8, -8), False),
    ('Charlotte', 35.23, -80.84, (8, -2), False),
    ('Columbia', 34.00, -81.03, (8, -4), False),
    ('Charleston', 32.78, -79.93, (8, -4), False),
    ('Savannah', 32.08, -81.09, (8, -4), False),
    ('Atlanta', 33.75, -84.39, (8, -8), True),
    ('Birmingham', 33.52, -86.80, (8, -8), False),
    ('Jackson', 32.30, -90.18, (8, -8), False),
    ('New Orleans', 29.95, -90.07, (8, -6), False),
    ('Jacksonville', 30.33, -81.66, (8, -6), False),
    ('Orlando', 28.54, -81.38, (8, -6), False),
    ('Tampa', 27.95, -82.46, (-56, -6), False),
]
STATE_LABELS = [
    ('NORTH CAROLINA', 35.25, -78.6), ('VIRGINIA', 37.6, -78.9), ('SOUTH CAROLINA', 33.55, -80.6),
    ('GEORGIA', 32.6, -83.5), ('TENNESSEE', 35.8, -86.6), ('KENTUCKY', 37.6, -85.1),
    ('WEST VA.', 38.6, -80.7), ('OHIO', 40.3, -82.7), ('PENNSYLVANIA', 40.9, -77.6),
    ('NEW YORK', 42.9, -75.6), ('ALABAMA', 32.8, -86.8), ('MISSISSIPPI', 32.7, -89.7),
    ('FLORIDA', 28.4, -81.9), ('INDIANA', 40.0, -86.3), ('ILLINOIS', 40.0, -89.2),
    ('MICHIGAN', 43.5, -84.7), ('MAINE', 45.2, -69.2), ('MD.', 39.0, -76.4),
    ('N.J.', 40.0, -74.5), ('MASS.', 42.5, -72.0), ('VT.', 44.0, -72.7), ('N.H.', 43.6, -71.6),
    ('CONN.', 41.6, -72.7), ('DEL.', 38.9, -75.4), ('ARKANSAS', 34.9, -92.4), ('MISSOURI', 38.4, -92.5),
    ('LOUISIANA', 31.0, -92.2), ('WISCONSIN', 44.5, -89.6), ('ONTARIO', 45.6, -79.2), ('QUEBEC', 46.5, -72.0),
]
WATER_LABELS = [('ATLANTIC  OCEAN', 33.0, -73.0), ('GULF  OF  MEXICO', 26.5, -88.0)]


def main():
    src = sys.argv[1]
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'map.png')
    load = lambda name: json.load(open(os.path.join(src, name + '.geojson')))
    countries = [f for f in load('ne_50m_admin_0_countries_lakes')['features'] if near(f)]
    states = [f for f in load('ne_50m_admin_1_states_provinces_lakes')['features']
              if f['properties'].get('adm0_a3') in ('USA', 'CAN') and near(f)]
    lakes = [f for f in load('ne_50m_lakes')['features'] if near(f)]
    rivers = load('ne_50m_rivers_lake_centerlines')['features']

    img = Image.new('RGB', (W * SS, H * SS), WATER)
    d = ImageDraw.Draw(img)
    for f in countries:
        for poly in rings(f['geometry']):
            d.polygon([px(*p) for p in poly[0]], fill=FOREIGN)
    us = [f for f in states if f['properties'].get('adm0_a3') == 'USA']
    ca = [f for f in states if f['properties'].get('adm0_a3') == 'CAN']
    colours = colour_states(us)
    for f, c in zip(us, colours):
        for poly in rings(f['geometry']):
            d.polygon([px(*p) for p in poly[0]], fill=STATES[c])
            for hole in poly[1:]:
                d.polygon([px(*p) for p in hole], fill=WATER)
    for f in lakes:
        for poly in rings(f['geometry']):
            d.polygon([px(*p) for p in poly[0]], fill=WATER, outline=WATER_LINE)
    for f in rivers:
        if f['properties'].get('scalerank', 9) > 6:
            continue
        for line in lines(f['geometry']):
            d.line([px(*p) for p in line], fill=WATER_LINE, width=2 * SS // 2 + 1)
    # Graticule every five degrees, faint.
    for lat in range(25, 51, 5):
        d.line([px(lon, lat) for lon in range(-100, -54)], fill=(150, 160, 170), width=SS)
    for lon in range(-100, -54, 5):
        d.line([px(lon, lat / 2) for lat in range(40, 105)], fill=(150, 160, 170), width=SS)
    for f in us + ca:
        for poly in rings(f['geometry']):
            d.line([px(*p) for p in poly[0]] + [px(*poly[0][0])], fill=BORDER, width=SS + 1)
    for f in countries:
        for poly in rings(f['geometry']):
            d.line([px(*p) for p in poly[0]] + [px(*poly[0][0])], fill=WATER_LINE, width=SS * 2)

    small, label, big, state_f, sea = font('Georgia.ttf', 13), font('Georgia.ttf', 15), font('Georgia Bold.ttf', 17), font('Georgia.ttf', 14), font('Georgia Italic.ttf', 20)
    spaced = lambda s: ' '.join(s)
    for name, lat, lon in STATE_LABELS:
        x, y = px(lon, lat)
        t = spaced(name)
        w = d.textlength(t, font=state_f)
        d.text((x - w / 2, y), t, font=state_f, fill=(120, 104, 90))
    for name, lat, lon in WATER_LABELS:
        x, y = px(lon, lat)
        w = d.textlength(name, font=sea)
        d.text((x - w / 2, y), name, font=sea, fill=WATER_LINE)
    for name, lat, lon, (dx, dy), major in CITIES:
        x, y = px(lon, lat)
        r = (6 if major else 4) * SS
        d.ellipse([x - r, y - r, x + r, y + r], fill=INK if major else (250, 246, 236), outline=INK, width=SS)
        d.text((x + dx * SS, y + dy * SS), name, font=big if major else label, fill=INK)

    # Title cartouche and mile scale, lower left.
    bx, by = 40 * SS, (H - 150) * SS
    d.rectangle([bx, by, bx + 500 * SS, by + 118 * SS], fill=PAPER, outline=INK, width=2 * SS)
    d.text((bx + 18 * SS, by + 12 * SS), 'EASTERN', font=font('Georgia Bold.ttf', 22), fill=INK)
    d.text((bx + 18 * SS, by + 40 * SS), 'UNITED STATES', font=font('Georgia Bold.ttf', 22), fill=INK)
    sy = by + 86 * SS
    for i in range(5):
        x0 = bx + 18 * SS + i * 100 * PPM * SS
        d.rectangle([x0, sy, x0 + 100 * PPM * SS, sy + 7 * SS], fill=INK if i % 2 == 0 else PAPER, outline=INK, width=SS)
        d.text((x0 - 4 * SS, sy + 9 * SS), str(i * 100), font=small, fill=INK)
    d.text((bx + 18 * SS + 500 * PPM * SS - 4 * SS, sy + 9 * SS), '500 MILES', font=small, fill=INK)
    # Neat line.
    d.rectangle([6 * SS, 6 * SS, (W - 6) * SS, (H - 6) * SS], outline=INK, width=3 * SS)

    img = img.resize((W, H), Image.Resampling.LANCZOS)
    img = img.quantize(colors=48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    img.save(out, optimize=True)
    cx, cy = (-X0) * PPM, Y1 * PPM
    frame = {'width': W, 'height': H, 'pixelsPerMile': PPM, 'center': [cx, cy],
             'cities': {name: [round(px(lon, lat)[0] / SS, 1), round(px(lon, lat)[1] / SS, 1)] for name, lat, lon, _, _ in CITIES}}
    json.dump(frame, open(os.path.splitext(out)[0] + '.json', 'w'), indent=1)
    print(out, W, H, 'ppm', round(PPM, 4))


if __name__ == '__main__':
    main()
