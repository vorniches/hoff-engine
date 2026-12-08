"""Render a themed round dial for the 454x454 Fortuna screen from a scene image.

The source is any landscape image (the channel's boulevard scene by default). It is cropped to a
square, fitted to the screen, masked to the round display, and the outer ring is darkened so the
picture reads inside the bezel. The result is a static dial: it rests on the watch and lights on a
button wake, no ticking clock.
"""

from pathlib import Path

from watchface.format import SIZE

# The channel's boulevard banner, rendered by the shorts player. Override with --image.
DEFAULT_SOURCE = Path(__file__).resolve().parents[2].parent / "shorts/out/channel-banner/banner.png"


def render(source, focus=0.5, vignette=0.25, colors=32, pixel=5, brightness=1.7, gamma=0.8):
    """A round dial from a landscape `source`. `focus` is the horizontal crop centre (0..1).

    The image is pixelated into `pixel`-sized blocks and reduced to `colors` (a 2000s-era palette):
    it fits the low-resolution look and, more to the point, keeps the run-length package small. The
    watch's BLE transfer runs about 1.4 KB/s, so a package must stay near the proven working size (the
    earlier terminal faces were ~60 KB); a full-resolution photo would be several times larger and
    stall before it finishes.

    The night scene is lifted for the watch: `brightness` scales it and `gamma` (< 1) opens the shadows
    so the street reads on the small display.
    """
    from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

    scene = Image.open(source).convert("RGB")
    # Square crop around the focus column, then fit to the screen.
    side = min(scene.width, scene.height)
    left = max(0, min(scene.width - side, int(scene.width * focus - side / 2)))
    top = (scene.height - side) // 2
    dial = scene.crop((left, top, left + side, top + side)).resize((SIZE, SIZE), Image.LANCZOS)

    # Lift the night picture for the watch: open the shadows (gamma), then scale brightness.
    if gamma and gamma != 1:
        lut = [min(255, round(((v / 255) ** gamma) * 255)) for v in range(256)]
        dial = dial.point(lut * 3)
    if brightness and brightness != 1:
        dial = ImageEnhance.Brightness(dial).enhance(brightness)

    # Darken the outer ring so the scene sits inside the round bezel.
    ring = Image.new("L", (SIZE, SIZE), 0)
    d = ImageDraw.Draw(ring)
    inset = int(SIZE * 0.06)
    d.ellipse((inset, inset, SIZE - 1 - inset, SIZE - 1 - inset), fill=255)
    ring = ring.filter(ImageFilter.GaussianBlur(SIZE * 0.09))
    dark = Image.new("RGB", (SIZE, SIZE), (0, 0, 0))
    dial = Image.composite(dial, Image.blend(dial, dark, vignette), ring)

    # Pixelate into blocks (long identical runs for the RLE package), then reduce to a fixed palette
    # without dithering (hard texels, like the engine's textures).
    if pixel > 1:
        small = max(8, SIZE // pixel)
        dial = dial.resize((small, small), Image.LANCZOS).resize((SIZE, SIZE), Image.NEAREST)
    dial = dial.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")

    # Mask to the round screen; outside the circle is transparent (the watch shows black).
    out = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    out.paste(dial, (0, 0))
    mask = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, SIZE - 1, SIZE - 1), fill=255)
    out.putalpha(mask)
    return out
