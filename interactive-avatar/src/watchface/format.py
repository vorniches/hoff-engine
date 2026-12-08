"""Build and upload a Fortuna image-only watchface.

A watchface here is one full-screen 454x454 image, no clock or sensor widgets. The format and the
single static-image widget are taken verbatim from the working public Shiyong sample (the bytes in
`package`); only the image changes. `encode_image`/`decode_image` are the sample's BGRA run-length
representation with a strict round-trip check, so a malformed package can never be sent.

Ported from the watch research project: the renderer there drew a terminal; here any 454x454 image is
packaged and uploaded through the same verified transport.
"""

import asyncio
import struct

SIZE = 454
MAGIC = bytes.fromhex("45238888")
ESCAPE = bytes.fromhex("89674523")
# The working Shiyong package's installed catalog identity for the slot this subsystem owns.
FACE_NAME = "092100001"
FACE_VERSION = "1.0.0"
MAX_BYTES = 467406


def encode_image(image):
    """Run-length encode a 454x454 image as the sample's BGRA stream."""
    image = image.convert("RGBA")
    width, height = image.size
    if (width, height) != (SIZE, SIZE):
        raise ValueError("Watchface image must match physical screen dimensions")
    pixels = image.tobytes("raw", "BGRA")
    out = bytearray(MAGIC + struct.pack("<HH", width, height))
    offset = 0
    while offset < len(pixels):
        color = pixels[offset:offset + 4]
        end = offset + 4
        while end < len(pixels) and pixels[end:end + 4] == color:
            end += 4
        count = (end - offset) // 4
        if count >= 4 or color == ESCAPE:
            out.extend(ESCAPE + color + struct.pack("<I", count))
        else:
            out.extend(color * count)
        offset = end
    return bytes(out)


def decode_image(blob):
    """Strict round-trip validator for the generated image representation."""
    from PIL import Image
    if len(blob) < 8 or blob[:4] != MAGIC:
        raise ValueError("Invalid image header")
    width, height = struct.unpack_from("<HH", blob, 4)
    if (width, height) != (SIZE, SIZE):
        raise ValueError("Invalid image dimensions")
    pixels = bytearray()
    offset = 8
    while offset < len(blob):
        if offset + 4 > len(blob):
            raise ValueError("Truncated image pixel")
        color = blob[offset:offset + 4]
        offset += 4
        count = 1
        if color == ESCAPE:
            if offset + 8 > len(blob):
                raise ValueError("Truncated RLE run")
            color = blob[offset:offset + 4]
            count = struct.unpack_from("<I", blob, offset + 4)[0]
            offset += 8
        if count == 0 or len(pixels) + count * 4 > SIZE * SIZE * 4:
            raise ValueError("RLE run exceeds image bounds")
        pixels.extend(color * count)
    if len(pixels) != SIZE * SIZE * 4:
        raise ValueError("Incomplete image")
    return Image.frombytes("RGBA", (width, height), bytes(pixels), "raw", "BGRA")


def package(image):
    """Wrap a 454x454 image in the sample watchface container (one static image widget)."""
    blob = encode_image(image)
    if decode_image(blob).tobytes() != image.convert("RGBA").tobytes():
        raise ValueError("Image encoding round trip failed")
    # Exact static-widget structure from the working Shiyong package, resource 001.
    widget = bytes.fromhex("0a0d080012090a0330303110001800")
    proto = widget + b"\x12\x08Terminal\x1a\x04APRT"
    marker = bytes.fromhex("5555555501000001")
    header = struct.pack("<HHIII", 1, len(proto), 8, len(blob) + 8, 0)
    binary = header + proto + struct.pack("<II", 8, len(blob)) + marker + blob
    if len(binary) > MAX_BYTES:
        raise ValueError("Watchface package exceeds the transferred reference size")
    return binary


async def send(binary, name=FACE_NAME, version=FACE_VERSION, replace_reference=False):
    """Upload and activate a packaged watchface over BLE. Bounds the whole operation."""
    from watchface.watchface_transport import transact
    return await asyncio.wait_for(
        transact(binary, name, version, replace_reference=replace_reference, timeout=420), timeout=460)


async def catalog():
    """Read the authenticated watchface catalog from the watch."""
    from watchface.watchface_transport import transact
    return await asyncio.wait_for(transact(None, FACE_NAME, FACE_VERSION, activate=False), timeout=60)


async def activate(name, version):
    """Activate an existing catalog entry by name and version."""
    from watchface.watchface_transport import transact
    return await asyncio.wait_for(transact(None, name, version, activate=True), timeout=60)


async def hold(name=FACE_NAME, version=FACE_VERSION, interval=1.0, duration=600):
    """Keep the screen lit by re-activating the current face on an interval, in one BLE session.

    The watch relights the screen each time its active face is (re-)activated, so repeating the
    activation faster than the inactivity timeout holds it on. `interval` seconds between activations,
    `duration` seconds total. The face must already be the active one.
    """
    from watchface.watchface_transport import transact, verify_current, status, decode_catalog
    from watchface.huawei_wire import tlv

    async def session(request, send_only, catalog, record, events):
        verify_current(catalog, name, version)
        record("screen_hold_started", interval=interval, duration=duration)
        loop = asyncio.get_running_loop()
        deadline = loop.time() + duration
        beat = 0
        while loop.time() < deadline:
            reply = await request(0x27, 3, tlv(1, name.encode()) + tlv(2, version.encode())
                                  + tlv(3, b"\x01"), encrypted=True)
            status(reply)
            if [v for t, v in reply if t == 4] not in ([], [b"\x00"]):
                raise ValueError("Face activation returned a failure result")
            beat += 1
            # Acknowledge any face events the watch raises so the session stays clean.
            while not events.empty():
                service, command, fields = events.get_nowait()
                if (service, command) == (0x27, 5):
                    await send_only(0x27, 5, tlv(1, name.encode()) + tlv(2, version.encode())
                                    + tlv(127, (100000).to_bytes(4, "big")), encrypted=True)
            await asyncio.sleep(min(interval, max(0, deadline - loop.time())))
        record("screen_hold_completed", beats=beat)

    return await transact(None, name, version, activate=False, session_action=session, timeout=duration + 30)
