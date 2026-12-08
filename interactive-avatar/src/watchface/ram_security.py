"""Identify a legacy security context in preserved RAM and compare fixed reads."""

import hashlib
import binascii
import json
import re
import struct
from dataclasses import dataclass, field
from pathlib import Path

from watchface.huawei_wire import parse_frame, tlv, call_overlay_payload, stop_overlay_payload


GPU_NAME = "20261017T184411.045282Z-gpu_dump.log.bin"
GPU_SHA256 = "ff8d9750f58de167cc10b0d2bd0dc42480b86b39ed6b47d8198a3698da9a6aa6"
IDENTITY_CAPTURE = "20261018T103026.397584Z.jsonl"
IDENTITY_SHA256 = "7ae91cfa9317dee86769021eb1a8e55ffb4d3fe37886e422cb021e1568624e50"
# Public Gadgetbridge legacy constants, in the order independently observed
# in the neighboring-model security module and this preserved snapshot.
LEGACY_PREFIX = bytes.fromhex(
    "70fb6c24035fdb552f38898aeede3f69"
    "6f756a796d777134636c763933373879"
    "6231306a676664397937767375646139"
)


@dataclass(frozen=True)
class SecurityCandidate:
    address: str
    offset: int
    key: bytes = field(repr=False)


@dataclass(frozen=True)
class BindingIdentity:
    serial: bytes = field(repr=False)
    address: str = field(repr=False)


def extract_binding_identity(data, expected_copies):
    marker = struct.pack('<HHI', 0x2023, 1, 6)
    found = []
    offset = 0
    while (offset := data.find(marker, offset)) >= 0:
        start = offset - 4
        offset += 1
        if start < 0 or start + 36 > len(data):
            raise ValueError('Truncated NV identity pair')
        pair = data[start:start + 36]
        if pair[22:30] != struct.pack('<HHI', 0x2024, 1, 6):
            raise ValueError('Missing adjacent NV serial record')
        for record in (pair[:18], pair[18:]):
            if int.from_bytes(record[:4], 'little') != binascii.crc_hqx(record[4:], 0):
                raise ValueError('Invalid NV identity CRC')
        address, serial = pair[12:18], pair[30:36]
        if address in (bytes(6), b'\xff' * 6) or not all(32 <= byte < 127 for byte in serial):
            raise ValueError('Invalid retained NV identity')
        found.append((address, serial))
    if len(found) != expected_copies or not found or len(set(found)) != 1:
        raise ValueError('Missing, unexpected or conflicting NV identity copies')
    address, serial = found[0]
    return BindingIdentity(serial, ':'.join(f'{byte:02X}' for byte in address))


def load_preserved_binding_identity(project):
    project = Path(project)
    load_preserved_candidate(project)
    mcu = (project / 'captures' / '20261017T172237.770516Z-mcu_dump.log.bin').read_bytes()
    if hashlib.sha256(mcu).hexdigest() != '34fc9fe02e5c7cd818b6abcc408c70b77f06b5ad27eb0c5cd07ae11d44e12479':
        raise ValueError('Preserved MCU RAM changed')
    gpu = (project / 'captures' / GPU_NAME).read_bytes()
    if hashlib.sha256(gpu).hexdigest() != GPU_SHA256:
        raise ValueError('Preserved GPU RAM changed')
    identities = [extract_binding_identity(mcu, 1), extract_binding_identity(gpu, 2)]
    if identities[0] != identities[1]:
        raise ValueError('Conflicting preserved MCU/GPU identities')
    return identities[0]


def unique(fields, tag):
    values = [value for key, value in fields if key == tag]
    if len(values) != 1:
        raise ValueError("Missing or duplicate required field")
    return values[0]


def successful_status(fields):
    values = [value for tag, value in fields if tag == 127]
    if values and values != [(100000).to_bytes(4, "big")]:
        raise ValueError("Device returned a non-success or duplicate status")


def extract_candidate(data, address):
    if not re.fullmatch(r"(?:[0-9A-F]{2}:){5}[0-9A-F]{2}", address):
        raise ValueError("Expected the observed uppercase device MAC")
    prefix = LEGACY_PREFIX + (address.replace(":", "") + "0000").encode("ascii")
    offset = data.find(prefix)
    if offset < 0 or data.find(prefix, offset + 1) >= 0:
        raise ValueError("Expected one exact legacy security context")
    end = offset + len(prefix) + 16
    if end > len(data):
        raise ValueError("Truncated candidate field")
    key = bytes(data[offset + len(prefix):end])
    if not any(key):
        raise ValueError("Candidate field is zero")
    return SecurityCandidate(address, offset, key)


def validate_live_identity(candidate, fields):
    successful_status(fields)
    if (unique(fields, 5) != candidate.address.encode("ascii")
            or unique(fields, 7) != b"1.0.9.6"
            or unique(fields, 10) != b"Fortuna-B19V"):
        raise ValueError("Live ProductInfo differs from the preserved Fortuna identity")


def load_preserved_candidate(project):
    project = Path(project)
    capture = (project / "captures" / IDENTITY_CAPTURE).read_bytes()
    data = (project / "captures" / GPU_NAME).read_bytes()
    if (hashlib.sha256(capture).hexdigest() != IDENTITY_SHA256
            or hashlib.sha256(data).hexdigest() != GPU_SHA256):
        raise ValueError("Preserved identity capture or RAM changed")
    addresses = set()
    for line in capture.splitlines():
        row = json.loads(line)
        if row.get("event") != "notification":
            continue
        try:
            service, command, fields = parse_frame(bytes.fromhex(row["hex"]))
        except (KeyError, ValueError):
            continue
        if (service, command) == (1, 7) and any(tag == 5 for tag, _ in fields):
            address = unique(fields, 5).decode("ascii")
            validate_live_identity(SecurityCandidate(address, 0, b""), fields)
            addresses.add(address)
    if len(addresses) != 1:
        raise ValueError("Ambiguous preserved watch identity")
    return extract_candidate(data, addresses.pop())


def read_counter(fields):
    successful_status(fields)
    value = unique(fields, 9)
    if len(value) != 4:
        raise ValueError("Malformed observed encryption counter")
    counter = int.from_bytes(value, "big")
    if counter >= 0xFFFFFFFF:
        raise ValueError("Encryption counter exhausted")
    return counter


def validate_encrypted_wrapper(fields):
    if len(fields) != 3 or {tag for tag, _ in fields} != {124, 125, 126}:
        raise ValueError("Unexpected or duplicate encrypted wrapper field")
    if unique(fields, 124) != b"\x01" or len(unique(fields, 125)) != 16:
        raise ValueError("Invalid CBC wrapper mode or IV")
    ciphertext = unique(fields, 126)
    if not ciphertext or len(ciphertext) % 16:
        raise ValueError("Invalid CBC ciphertext length")


async def compare_battery_reads(request, was_encrypted):
    control = await request(1, 8, tlv(1))
    reply = await request(1, 8, tlv(1), encrypted=True)
    successful_status(reply)
    if not was_encrypted():
        raise ValueError("Plaintext reply leaves candidate key validation unresolved")
    battery = unique(reply, 1)
    if len(battery) != 1 or battery[0] > 100:
        raise ValueError("Invalid battery reply")
    return {"control_statuses": [int.from_bytes(value, "big") for tag, value in control if tag == 127],
            "encrypted_response_validated": True, "battery_percent": battery[0]}


async def compare_retained_battery_reads(request, encrypted_battery, candidate_key, was_encrypted):
    def rejected_status(fields):
        if len(fields) != 1 or fields[0][0] != 127 or len(fields[0][1]) != 4:
            raise ValueError('Control did not return one explicit error status')
        status = int.from_bytes(fields[0][1], 'big')
        if status <= 100000:
            raise ValueError('Control unexpectedly succeeded or returned an invalid status')
        return status
    if len(candidate_key) != 16:
        raise ValueError('Expected one sixteen-byte candidate')
    control = rejected_status(await request(1, 8, tlv(1)))
    changed_key = bytes([candidate_key[0] ^ 1]) + candidate_key[1:]
    negative = rejected_status(await encrypted_battery(changed_key))
    reply = await encrypted_battery(candidate_key)
    successful_status(reply)
    battery = unique(reply, 1)
    if len(battery) != 1 or battery[0] > 100:
        raise ValueError('Invalid candidate battery response')
    return {'plaintext_control_status': control, 'altered_key_status': negative,
            'candidate_encrypted_request_validated': True,
            'response_encrypted': was_encrypted(), 'battery_percent': battery[0]}


def retained_capability_reads():
    services = bytes((1, 2, 9, 10, 0x27, 0x28, 0x2A, 0x2C))
    commands = b''.join(tlv(2, bytes([service])) + tlv(3, ids) for service, ids in (
        (1, bytes((2, 3, 7, 8))), (0x0A, bytes((1, 2, 3, 4, 5, 6))),
        (0x09, bytes(range(1, 16))),
        (0x27, bytes((1, 2))),
        (0x28, bytes((2, 3, 4, 5, 6, 7))), (0x2A, bytes((2, 3, 6))),
        (0x2C, bytes((1, 2, 3, 4, 5)))))
    return (
        ('supported_services', 1, 2, tlv(1, services)),
        ('extension_commands', 1, 3, tlv(0x81, commands)),
        ('watchface_parameters', 0x27, 1, b''.join(tlv(tag) for tag in (1, 2, 3, 4, 5, 14, 15))),
        ('app_parameters', 0x2A, 6, tlv(0x81)),
    )


def retained_storage_reads():
    return tuple((name, 0x0A, 3, tlv(1, name.encode('ascii'))) for name in (
        '/user/data/security.bin', '/user/update/mcu_back.bin', '/user/update/gpu_back.bin'))


async def stock_call_overlay(request, text, pause, emit):
    start = call_overlay_payload(text, 1)
    stop = stop_overlay_payload(2)
    try:
        fields = await request(2, 1, start, encrypted=True)
        successful_status(fields)
        if unique(fields, 127) != (100000).to_bytes(4, 'big'):
            raise ValueError('Overlay start not acknowledged')
        emit('stock_overlay_start_accepted')
        await pause(8)
    finally:
        try:
            fields = await request(2, 1, stop, encrypted=True)
            successful_status(fields)
            if unique(fields, 127) != (100000).to_bytes(4, 'big'):
                raise ValueError('Overlay stop not acknowledged')
            emit('stock_overlay_stop_accepted')
        except (ValueError, TimeoutError) as error:
            emit('stock_overlay_stop_unresolved', error_type=type(error).__name__, error=str(error))
