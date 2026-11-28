"""Turn a photo colour map into a 2000-era story texture.

Downsamples to a small square, raises the contrast, optionally tints, and reduces the image to a small
palette without dithering, so the texture shows hard texels and banding when magnified with
nearest-neighbour filtering (see src/story/look/photo.js and docs/story-art-direction.md).

Usage:
  python3 scripts/photo-texture.py INPUT OUTPUT [--size 128] [--colors 40] [--contrast 1.25]
                                   [--brightness 1.0] [--saturation 1.0]

Record the source and licence of every texture in src/story/textures/SOURCES.md.
"""
import argparse

from PIL import Image, ImageEnhance


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('input')
    parser.add_argument('output')
    parser.add_argument('--size', type=int, default=128)
    parser.add_argument('--colors', type=int, default=40)
    parser.add_argument('--contrast', type=float, default=1.25)
    parser.add_argument('--brightness', type=float, default=1.0)
    parser.add_argument('--saturation', type=float, default=1.0)
    args = parser.parse_args()

    image = Image.open(args.input).convert('RGB')
    image = image.resize((args.size, args.size), Image.Resampling.LANCZOS)
    image = ImageEnhance.Contrast(image).enhance(args.contrast)
    image = ImageEnhance.Brightness(image).enhance(args.brightness)
    image = ImageEnhance.Color(image).enhance(args.saturation)
    image = image.quantize(colors=args.colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    image.convert('RGB').save(args.output, optimize=True)


if __name__ == '__main__':
    main()
