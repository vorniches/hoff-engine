# Interactive avatar watchface

Build a themed round dial from the channel's scene and upload it to the Huawei Fortuna watch
(`HUAWEI WATCH GT-E0E`, firmware `1.0.9.6`) over Bluetooth. The dial is a single static image: it rests
on the watch and lights up on a button wake. No clock or sensor widgets.

This is a self-contained port of only the watchface build and upload code from the watch research
project. Nothing else from that project is here.

## How it works

- A watchface is one full-screen 454x454 image wrapped in the format of a working public sample
  (`format.py`): a header, one static-image widget (bytes copied verbatim), and the image in the
  sample's run-length BGRA encoding, with a strict round-trip check.
- A full-colour photo does not fit the watch's package size limit, so the dial is reduced to a small
  palette (default 56 colours, no dithering). That also gives it the 2000s-era look.
- `watchface_transport.py` uploads over BLE: it authenticates with this watch's existing binding
  (the key and identity preserved in `captures/`), transfers the file, and activates the catalog
  entry `092100001_1.0.0`. One upload takes about a minute.

## Use

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -e .

# Render a dial from the boulevard banner into dials/dial.png and dials/dial.bin (no watch needed):
.venv/bin/avatar-watchface build --focus 0.42

# Render and upload to the watch:
.venv/bin/avatar-watchface build --focus 0.42 --send

# Read the installed catalog, or return to a stock face:
.venv/bin/avatar-watchface catalog
.venv/bin/avatar-watchface activate --name 101714917 --version 2.1.1
```

Options: `--image <png>` (any landscape source; defaults to `../shorts/out/channel-banner/banner.png`),
`--focus 0..1` (horizontal crop centre), `--vignette 0..1` (outer-ring darkening), `--colors N`
(palette size; lower if a dial exceeds the size limit).

## Layout

- `src/watchface/format.py` — dial format: encode, package, upload, catalog, activate.
- `src/watchface/face.py` — render a round themed dial from a scene image.
- `src/watchface/cli.py` — `build` / `catalog` / `activate`.
- `src/watchface/watchface_transport.py`, `huawei_wire.py`, `ram_security.py`, `paths.py` — the BLE
  transport and this watch's binding, ported verbatim.
- `captures/` — the preserved binding identity the upload authenticates with (specific to this watch).
- `dials/` — rendered dials (`dial.png` preview, `dial.bin` package).
