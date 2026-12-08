"""Build a themed dial and, with --send, upload it to the watch.

    python -m watchface build --image <scene.png>        # render dials/dial.png + dials/dial.bin
    python -m watchface build --send                      # also upload and activate
    python -m watchface catalog                           # read the installed catalog
    python -m watchface activate --name <id> --version <v>
"""

import argparse
import asyncio
import hashlib
import json
from pathlib import Path

from watchface.face import DEFAULT_SOURCE, render
from watchface.format import FACE_NAME, FACE_VERSION, catalog, activate, hold, package, send
from watchface.paths import PROJECT_ROOT


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)

    build = sub.add_parser("build", help="Render a dial, optionally upload it")
    build.add_argument("--image", type=Path, default=DEFAULT_SOURCE, help="Source scene image")
    build.add_argument("--focus", type=float, default=0.5, help="Horizontal crop centre, 0..1")
    build.add_argument("--vignette", type=float, default=0.25, help="Outer-ring darkening, 0..1")
    build.add_argument("--colors", type=int, default=32, help="Palette size (keeps the package in bounds)")
    build.add_argument("--pixel", type=int, default=5, help="Pixel block size (bigger = smaller package)")
    build.add_argument("--brightness", type=float, default=1.7, help="Brightness multiplier")
    build.add_argument("--gamma", type=float, default=0.8, help="Shadow lift, <1 opens shadows")
    build.add_argument("--output", type=Path, default=PROJECT_ROOT / "dials/dial.bin")
    build.add_argument("--send", action="store_true", help="Upload and activate the dial")
    build.add_argument("--name", default=FACE_NAME)
    build.add_argument("--version", default=FACE_VERSION)
    build.add_argument("--replace-reference", action="store_true",
                       help="Free the slot by removing the reproducible Shiyong sample")

    read = sub.add_parser("catalog", help="Read the installed watchface catalog")

    act = sub.add_parser("activate", help="Activate an existing catalog entry")
    act.add_argument("--name", required=True)
    act.add_argument("--version", required=True)

    held = sub.add_parser("hold", help="Keep the screen lit by re-activating the current face")
    held.add_argument("--interval", type=float, default=1.0, help="Seconds between activations")
    held.add_argument("--duration", type=int, default=600, help="Total seconds to hold")
    held.add_argument("--name", default=FACE_NAME)
    held.add_argument("--version", default=FACE_VERSION)

    args = parser.parse_args()
    try:
        if args.command == "catalog":
            print(json.dumps(asyncio.run(catalog())))
            return 0
        if args.command == "activate":
            print(json.dumps(asyncio.run(activate(args.name, args.version))))
            return 0
        if args.command == "hold":
            print(json.dumps(asyncio.run(hold(args.name, args.version, args.interval, args.duration))))
            return 0

        image = render(args.image, focus=args.focus, vignette=args.vignette, colors=args.colors, pixel=args.pixel, brightness=args.brightness, gamma=args.gamma)
        binary = package(image)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        image.save(args.output.with_suffix(".png"))
        args.output.write_bytes(binary)
        print(json.dumps({"binary": str(args.output), "preview": str(args.output.with_suffix(".png")),
                          "bytes": len(binary), "sha256": hashlib.sha256(binary).hexdigest()}))
        if args.send:
            print(json.dumps(asyncio.run(send(binary, args.name, args.version, args.replace_reference))))
        return 0
    except (ValueError, OSError, TimeoutError, RuntimeError) as error:
        print(f"Watchface build failed: {error}")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
