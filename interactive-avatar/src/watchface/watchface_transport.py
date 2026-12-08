"""Authenticated Fortuna watchface upload, catalog verification and activation.

Derived from the physically verified EXP-107 sender and pinned Gadgetbridge.
"""

import asyncio
import binascii
import hashlib
import fcntl
import json
import os
import secrets
import re
from datetime import datetime, timezone
from pathlib import Path

from bleak import BleakClient, BleakScanner
from bleak.backends.device import BLEDevice
from CoreBluetooth import CBUUID
from Foundation import NSUUID

from watchface.huawei_wire import (
    auth_v1, decrypt_cbc, encrypt_cbc, frame, parse_tlvs,
    tlv, verify_auth_v1,
)
from watchface.ram_security import (
    compare_retained_battery_reads, load_preserved_binding_identity,
    load_preserved_candidate, read_counter, unique, validate_live_identity,
)
from watchface.paths import PROJECT_ROOT


TARGET = "BD78E839-4958-D01E-D6B0-1090E448A2B5"
RX = "0000fe02-0000-1000-8000-00805f9b34fb"
TX = "0000fe01-0000-1000-8000-00805f9b34fb"
CAPTURES = PROJECT_ROOT / "captures"
MAX_FILE_BLOCK_RETRIES = 6
FILE_WRITE_READY_TIMEOUT = 3


def encode_tlv(tag, value=b""):
    value = bytes(value)
    n = len(value)
    if n < 0x80:
        length = bytes((n,))
    elif n < 0x4000:
        length = bytes((0x80 | (n >> 7), n & 0x7F))
    else:
        raise ValueError("TLV field exceeds the verified two-byte length range")
    return bytes((tag,)) + length + value


def records(data):
    """Split and validate Huawei packet slices from a BLE notification stream."""
    packets = []
    while len(data) >= 3:
        if data[0] != 0x5A:
            raise ValueError("Unexpected byte before Huawei packet header")
        expected = int.from_bytes(data[1:3], "big") + 5
        if not 8 <= expected <= 4096:
            raise ValueError("Invalid Huawei slice length")
        if len(data) < expected:
            break
        packet, data = data[:expected], data[expected:]
        if binascii.crc_hqx(packet[:-2], 0) != int.from_bytes(packet[-2:], "big"):
            raise ValueError("Huawei packet CRC mismatch")
        packets.append(packet)
    return packets, data


def reassemble(packet, state):
    marker, sequence = packet[3], packet[4]
    part = packet[5:-2]
    if marker == 0:
        if state:
            raise ValueError("Unsliced packet interrupted fragmented response")
        part = packet[4:-2]
        if len(part) < 2:
            raise ValueError("Unframed Huawei packet lacks service and command")
        return part[0], part[1], part[2:]
    if marker == 1:
        if state or sequence != 0 or len(part) < 2:
            raise ValueError("Invalid first Huawei slice")
        state["key"] = (part[0], part[1])
        state["seq"] = 1
        state["payload"] = bytearray(part[2:])
        return None
    if marker not in (2, 3) or sequence != state.get("seq"):
        raise ValueError("Unexpected Huawei slice order")
    state["seq"] += 1
    state["payload"].extend(part)
    if len(state["payload"]) > 65536:
        raise ValueError("Fragmented response exceeds bound")
    if marker == 2:
        return None
    service, command = state["key"]
    payload = bytes(state["payload"])
    state.clear()
    return service, command, payload


def sliced_frames(service, command, payload, slice_size):
    """Mirror Gadgetbridge HuaweiPacket.serializeSliced for the file data path."""
    source = bytes(payload)
    capacity = slice_size - 7
    first_capacity = capacity - 2
    if not 10 <= slice_size <= 4096:
        raise ValueError("Invalid negotiated Huawei slice size")
    chunks = [source[:first_capacity]]
    source = source[first_capacity:]
    while source:
        chunks.append(source[:capacity])
        source = source[capacity:]
    if len(chunks) == 1:
        return [frame(service, command, payload)]
    if len(chunks) > 256:
        raise ValueError("Huawei slice sequence exceeds one byte")
    result = []
    for index, chunk in enumerate(chunks):
        marker = 1 if index == 0 else (3 if index == len(chunks) - 1 else 2)
        if index == 0:
            body = bytes((marker, index, service, command)) + chunk
        else:
            body = bytes((marker, index)) + chunk
        packet = b"\x5a" + len(body).to_bytes(2, "big") + body
        result.append(packet + binascii.crc_hqx(packet, 0).to_bytes(2, "big"))
    return result


async def write_file_frame(client, characteristic, packet):
    """Send one file frame. Prefer a fast write-without-response while CoreBluetooth's queue is ready;
    if it does not drain in time, fall back to an acknowledged write so a congested link cannot stall
    the transfer silently. Both deliver the same bytes to the same characteristic."""
    peripheral = client._backend._peripheral
    loop = asyncio.get_running_loop()
    deadline = loop.time() + FILE_WRITE_READY_TIMEOUT
    while not peripheral.canSendWriteWithoutResponse():
        if loop.time() >= deadline:
            # Acknowledged write: paced by CoreBluetooth to the link, never silently queue-stalled.
            await asyncio.wait_for(client.write_gatt_char(characteristic, packet, response=True), 10)
            return
        await asyncio.sleep(0.01)
    await client.write_gatt_char(characteristic, packet, response=False)


def status(fields):
    values = [value for tag, value in fields if tag == 0x7F]
    if values and values != [(100000).to_bytes(4, "big")]:
        raise ValueError(f"Watch returned status {int.from_bytes(values[0], 'big')}")


def as_int(fields, tag, width=4):
    value = unique(fields, tag)
    if not 0 < len(value) <= width:
        raise ValueError(f"Invalid integer width for TLV tag {tag:02x}")
    return int.from_bytes(value, "big")


def validate_face_identity(name, version):
    if not re.fullmatch(r"[0-9]{9,10}", name) or not re.fullmatch(r"[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}", version):
        raise ValueError("Invalid face name or version")


def decode_catalog(fields):
    status(fields)
    result = []
    for tag, encoded in parse_tlvs(unique(fields, 0x81)):
        if tag != 0x82:
            raise ValueError("Unexpected watchface catalog entry")
        face = parse_tlvs(encoded)
        result.append({"name": unique(face, 3).decode("ascii"),
                       "version": unique(face, 4).decode("ascii"),
                       "type": unique(face, 5).hex()})
    return result


def verify_current(catalog, name, version):
    matches = [face for face in catalog if face["name"] == name and face["version"] == version]
    current = [face for face in catalog if int(face["type"], 16) & 1]
    if len(matches) != 1 or current != matches:
        raise ValueError("Requested face is not the unique active catalog entry")
    return matches[0]


async def prepare_slot(request, catalog, before, name, version, replace_reference, record):
    """Remove only a reproducible reference or a locally proven terminal install."""
    terminal = [face for face in before if face["name"] == name]
    remove = None
    if terminal:
        receipt = json.loads((PROJECT_ROOT / "analysis/watch-terminal/installed.json").read_text())
        saved = (PROJECT_ROOT / "analysis/watch-terminal/installed.bin").read_bytes()
        if (name != "092100001" or len(terminal) != 1
                or (receipt["name"], receipt["version"]) != (name, terminal[0]["version"])
                or hashlib.sha256(saved).hexdigest() != receipt["sha256"]):
            raise ValueError("Existing terminal lacks a verified local replacement receipt")
        remove = terminal[0]
    elif replace_reference:
        sample = PROJECT_ROOT / "analysis/watchface-runtime-exp082/Shiyong_2.1.1.bin"
        if hashlib.sha256(sample.read_bytes()).hexdigest() != "6746c31785dc40ea5ba319323f0bf62f4b4ddb639d1056553ff1380cab539c96":
            raise ValueError("Reference restore artifact changed")
        matches = [face for face in before if (face["name"], face["version"]) == ("058198943", "1.0.0")]
        if len(matches) != 1:
            raise ValueError("Reproducible Shiyong reference is absent")
        remove = matches[0]
    if remove is None:
        return
    # This pre-existing stock face was the verified baseline before Shiyong.
    fallback = ("101714917", "2.1.1")
    if not any((face["name"], face["version"]) == fallback for face in before):
        raise ValueError("Verified baseline fallback is absent")
    reply = await request(0x27, 3, tlv(1, fallback[0].encode()) + tlv(2, fallback[1].encode())
                          + tlv(3, b"\x01"), encrypted=True)
    status(reply)
    verify_current(await catalog(), *fallback)
    reply = await request(0x27, 3, tlv(1, remove["name"].encode()) + tlv(2, remove["version"].encode())
                          + tlv(3, b"\x02"), encrypted=True)
    status(reply)
    after = await catalog()
    expected = {(face["name"], face["version"]) for face in before} - {(remove["name"], remove["version"])}
    if {(face["name"], face["version"]) for face in after} != expected:
        raise ValueError("Catalog after replacement-slot preparation differs from expected entries")
    record("replacement_slot_prepared", removed=remove, fallback=fallback)


async def transact(binary=None, name="092100001", version="1.0.0", activate=True,
                   replace_reference=False, session_action=None, timeout=420):
    CAPTURES.mkdir(exist_ok=True, mode=0o700)
    lock = os.open(CAPTURES / ".watch-terminal.lock", os.O_CREAT | os.O_RDWR, 0o600)
    try:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as error:
            raise RuntimeError("Another terminal operation is using the watch") from error
        return await asyncio.wait_for(
            _transact(binary, name, version, activate, replace_reference, session_action), timeout)
    finally:
        os.close(lock)


async def _transact(binary=None, name="092100001", version="1.0.0", activate=True, replace_reference=False, session_action=None):
    validate_face_identity(name, version)
    if binary is not None and not 0 < len(binary) <= 467406:
        raise ValueError("Package exceeds the physically transferred reference size")
    digest = hashlib.sha256(binary).digest() if binary is not None else None
    run_id = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S.%fZ")
    CAPTURES.mkdir(exist_ok=True, mode=0o700)
    run_log_path = CAPTURES / f"{run_id}-terminal-watchface.jsonl"
    candidate = load_preserved_candidate(PROJECT_ROOT)
    identity = load_preserved_binding_identity(PROJECT_ROOT)
    client_nonce = secrets.token_bytes(16)
    session_key = None
    counter = 0
    slice_size = 244
    incoming_buffer = bytearray()
    slice_state = {}
    waiting = {}
    unsolicited = asyncio.Queue(maxsize=128)
    baseline_ids = set()
    response_encrypted = {}
    client = None
    tx = None
    run_log = os.open(run_log_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)

    def record(event, **values):
        row = {"time": datetime.now(timezone.utc).isoformat(), "run_id": run_id,
               "event": event, **values}
        os.write(run_log, (json.dumps(row) + "\n").encode())
        os.fsync(run_log)
        print(json.dumps(row), flush=True)

    def notified(_, chunk):
        incoming_buffer.extend(bytes(chunk))
        try:
            packets, remainder = records(incoming_buffer)
            incoming_buffer[:] = remainder
            for packet in packets:
                value = reassemble(packet, slice_state)
                if value is None:
                    continue
                service, command, payload = value
                fields = parse_tlvs(payload)
                was_encrypted = any(tag == 124 for tag, _ in fields)
                values = dict(fields)
                if 124 in values:
                    if session_key is None or values.get(124) != b"\x01":
                        raise ValueError("Encrypted watch response before validated key")
                    fields = parse_tlvs(decrypt_cbc(values[126], session_key, values[125]))
                response_encrypted[(service, command)] = was_encrypted
                record("notification", service=service, command=command,
                       encrypted=was_encrypted, fields=[(t, v.hex()) for t, v in fields])
                future = waiting.get((service, command))
                if future is not None and not future.done():
                    future.set_result(fields)
                else:
                    unsolicited.put_nowait((service, command, fields))
        except Exception as error:
            for future in waiting.values():
                if not future.done():
                    future.set_exception(error)
            record("notification_rejected", error_type=type(error).__name__, error=str(error),
                   chunk_hex=bytes(chunk).hex().upper())

    async def request(service, command, payload=b"", encrypted=False, timeout=8):
        nonlocal counter
        if encrypted:
            if session_key is None or counter >= 0xFFFFFFFF:
                raise ValueError("Validated session key unavailable or exhausted")
            counter += 1
            iv = secrets.token_bytes(12) + counter.to_bytes(4, "big")
            payload = (encode_tlv(124, b"\x01") + encode_tlv(125, iv)
                       + encode_tlv(126, encrypt_cbc(payload, session_key, iv)))
        key = (service, command)
        if key in waiting:
            raise ValueError("A response for this command is already pending")
        future = asyncio.get_running_loop().create_future()
        waiting[key] = future
        packet = frame(service, command, payload)
        record("request", service=service, command=command, encrypted=encrypted,
               bytes=len(packet), hex=packet.hex().upper())
        try:
            await asyncio.wait_for(client.write_gatt_char(tx, packet, response=True), 5)
            fields = await asyncio.wait_for(future, timeout)
            return fields
        finally:
            waiting.pop(key, None)

    async def send_only(service, command, payload=b"", encrypted=False):
        nonlocal counter
        if encrypted:
            if session_key is None or counter >= 0xFFFFFFFF:
                raise ValueError("Validated session key unavailable or exhausted")
            counter += 1
            iv = secrets.token_bytes(12) + counter.to_bytes(4, "big")
            payload = (encode_tlv(124, b"\x01") + encode_tlv(125, iv)
                       + encode_tlv(126, encrypt_cbc(payload, session_key, iv)))
        packet = frame(service, command, payload)
        record("send_only", service=service, command=command, encrypted=encrypted,
               bytes=len(packet), hex=packet.hex().upper())
        await asyncio.wait_for(client.write_gatt_char(tx, packet, response=True), 8)

    async def next_watch_request(timeout=20):
        deadline = asyncio.get_running_loop().time() + timeout
        upload_events = {(0x28, 0x03), (0x28, 0x04), (0x28, 0x05),
                         (0x28, 0x07), (0x28, 0x08), (0x27, 0x05)}
        while True:
            remaining = deadline - asyncio.get_running_loop().time()
            if remaining <= 0:
                raise asyncio.TimeoutError
            service, command, fields = await asyncio.wait_for(unsolicited.get(), remaining)
            if (service, command) not in upload_events:
                record("unrelated_async_message_during_upload", service=service,
                       command=command, fields=[(tag, value.hex()) for tag, value in fields])
                continue
            if (service, command) == (0x27, 0x05):
                event_name = unique(fields, 1).decode("ascii")
                event_version = unique(fields, 2).decode("ascii")
                event_type = unique(fields, 3)
                if (event_name, event_version) in baseline_ids and event_type in (b"\x01", b"\x03"):
                    await send_only(0x27, 5, tlv(1, event_name.encode()) + tlv(2, event_version.encode())
                                    + tlv(127, (100000).to_bytes(4, "big")), encrypted=True)
                    record("baseline_face_event_acknowledged", name=event_name, version=event_version,
                           report_type=event_type.hex())
                    continue
            if service == 0x28 and command == 0x08:
                raise ValueError(f"Watch upload error {as_int(fields, 0x7F)} for file ID {fields}")
            return service, command, fields

    try:
        CAPTURES.mkdir(exist_ok=True, mode=0o700)
        record("run_started", watch="Fortuna-B19V", firmware="1.0.9.6",
               size=len(binary) if binary is not None else None,
               sha256=digest.hex() if digest else None,
               face_name=name, face_version=version, activate=activate)

        devices = await BleakScanner.discover(timeout=10)
        target = next((device for device in devices if device.address.upper() == TARGET), None)
        if target is None:
            scanner = BleakScanner()
            await scanner.start()
            try:
                manager = scanner._backend._manager
                central = manager.central_manager
                known = list(central.retrievePeripheralsWithIdentifiers_([
                    NSUUID.alloc().initWithUUIDString_(TARGET)]))
                connected = list(central.retrieveConnectedPeripheralsWithServices_([
                    CBUUID.UUIDWithString_("FE86")]))
                peripheral = next((item for item in known + connected
                                   if str(item.identifier().UUIDString()).upper() == TARGET), None)
                if peripheral is not None:
                    target = BLEDevice(str(peripheral.identifier().UUIDString()),
                                       str(peripheral.name()), (peripheral, manager))
            finally:
                await scanner.stop()
        if target is None:
            raise RuntimeError("Physical Fortuna not discoverable")

        async with BleakClient(target, timeout=20) as client_obj:
            client = client_obj
            tx_char = next((ch for svc in client.services for ch in svc.characteristics
                            if ch.uuid.lower() == TX), None)
            rx_char = next((ch for svc in client.services for ch in svc.characteristics
                            if ch.uuid.lower() == RX), None)
            if tx_char is None or rx_char is None:
                raise RuntimeError("Expected Huawei BLE transaction characteristics are absent")
            tx = tx_char
            record("file_data_gatt_write_mode", without_response=True,
                   readiness_gate="CoreBluetooth canSendWriteWithoutResponse",
                   properties=getattr(tx, "properties", []))
            await asyncio.wait_for(client.start_notify(rx_char, notified), 5)

            link = dict(await request(1, 1, bytes.fromhex("0100020003000400")))
            nonce_field = link.get(5, b"")
            if len(nonce_field) != 18 or nonce_field[:2] != b"\x00\x01":
                raise ValueError("Unsupported observed authentication variant")
            slice_size = int.from_bytes(link[2], "big") if len(link.get(2, b"")) == 2 else 244
            await request(1, 7, bytes.fromhex("07000A00"))
            challenge = auth_v1(nonce_field[2:], client_nonce)
            answer = await request(1, 0x13, tlv(1, challenge) + tlv(2, b"\x00\x01" + client_nonce))
            if not verify_auth_v1(answer, nonce_field[2:], client_nonce):
                raise ValueError("Authentication challenge was rejected")
            product = await request(1, 7, tlv(5) + tlv(7) + tlv(10))
            validate_live_identity(candidate, product)
            params = await request(1, 0x0F,
                tlv(1) + tlv(3, identity.serial) + tlv(4, b"\x02") + tlv(5)
                + tlv(7, identity.address.encode("ascii")) + tlv(9))
            counter = read_counter(params)
            session_key = candidate.key

            async def encrypted_battery(key):
                nonlocal session_key
                session_key = key
                try:
                    return await request(1, 8, tlv(1), encrypted=True)
                finally:
                    session_key = candidate.key

            proof = await compare_retained_battery_reads(
                request, encrypted_battery, candidate.key,
                lambda: response_encrypted.get((1, 8), False))
            record("session_validated", **proof)

            async def catalog():
                return decode_catalog(await request(0x27, 0x02, tlv(1) + tlv(6, b"\x03"), encrypted=True))

            async def set_active():
                reply = await request(0x27, 0x03,
                    tlv(1, name.encode("ascii")) + tlv(2, version.encode("ascii")) + tlv(3, b"\x01"),
                    encrypted=True)
                status(reply)
                current = verify_current(await catalog(), name, version)
                record("active_face_verified", active_face=current)
                return current

            before = await catalog()
            baseline_ids.update((face["name"], face["version"]) for face in before)
            record("baseline_catalog", catalog=before,
                   previous_active=[face for face in before if int(face["type"], 16) & 1])
            if session_action is not None:
                if binary is not None:
                    raise ValueError("Session action requires an isolated operation")
                return await session_action(request, send_only, before, record, unsolicited)
            if binary is None:
                if activate:
                    if not any(face["name"] == name and face["version"] == version for face in before):
                        raise ValueError("Requested activation target is absent from catalog")
                    return await set_active()
                return before

            await prepare_slot(request, catalog, before, name, version, replace_reference, record)

            upload_id = name
            filename = f"{name}_{version}"
            fields = (tlv(1, filename.encode("ascii"))
                      + tlv(2, len(binary).to_bytes(4, "big"))
                      + tlv(3, b"\x01") + tlv(5, upload_id.encode("ascii"))
                      + tlv(6, version.encode("ascii")))
            info = await request(0x28, 0x02, fields, encrypted=True)
            status(info)
            record("file_info_accepted", upload_file_name=filename,
                   fields=[(tag, data.hex()) for tag, data in info])

            try:
                service, command, fields = await next_watch_request(timeout=3)
            except asyncio.TimeoutError:
                # Fortuna's 0x28/02 reply includes tag 0x04, unlike the
                # source model's empty success response. Test that live value
                # as the upload ID while retaining this same BLE session.
                service, command, fields = 0x28, 0x03, [(0x01, unique(info, 0x04))]
                record("hash_request_inferred_from_live_info_reply",
                       file_id=fields[0][1].hex(), basis_tag="04")
            if (service, command) != (0x28, 0x03):
                raise ValueError(f"Expected watch hash request, received {service:02x}/{command:02x}")
            file_id = unique(fields, 0x01)
            if len(file_id) != 1:
                raise ValueError("Watch hash request has an invalid file ID")
            record("watch_requested_hash", file_id=file_id.hex())
            await send_only(0x28, 0x03, tlv(1, file_id) + tlv(3, digest), encrypted=True)
            record("file_hash_sent", file_id=file_id.hex(), sha256=digest.hex())

            service, command, fields = await next_watch_request()
            if (service, command) != (0x28, 0x04):
                raise ValueError(f"Expected upload negotiation, received {service:02x}/{command:02x}")
            negotiated_id = unique(fields, 1)
            if negotiated_id != file_id:
                raise ValueError("Upload negotiation changed the file ID")
            unit_size = as_int(fields, 5)
            no_encrypt_values = [value for tag, value in fields if tag == 9]
            no_encrypt = no_encrypt_values[0] if no_encrypt_values else b"\x00"
            if len(no_encrypt_values) > 1:
                raise ValueError("Duplicate upload encryption parameter")
            if no_encrypt not in (b"\x00", b"\x01") or not 0 < unit_size <= 4096:
                raise ValueError("Unsafe upload negotiation limits")
            ack = tlv(0x7F, (100000).to_bytes(4, "big")) + tlv(1, file_id)
            if no_encrypt == b"\x01":
                ack += tlv(9, b"\x01")
            await send_only(0x28, 0x04, ack, encrypted=True)
            record("upload_parameters_accepted", file_id=file_id.hex(), unit_size=unit_size,
                   no_encrypt=no_encrypt.hex(), fields=[(tag, data.hex()) for tag, data in fields])

            expected_offset = 0
            last_block = None
            completed = False
            for block_number in range(4096):
                service, command, fields = await next_watch_request(timeout=40)
                if (service, command) == (0x28, 0x07):
                    result_id = unique(fields, 1)
                    if result_id != file_id:
                        raise ValueError("Completion request file ID mismatch")
                    if expected_offset != len(binary):
                        raise ValueError("Early file completion before all bytes were sent")
                    status(fields)
                    await send_only(0x28, 0x07,
                                    tlv(0x7F, (100000).to_bytes(4, "big")) + tlv(1, file_id),
                                    encrypted=True)
                    completed = True
                    record("file_transfer_complete", bytes_sent=expected_offset, blocks=block_number)
                    break
                if (service, command) != (0x28, 0x05):
                    raise ValueError(f"Expected chunk request or completion, received {service:02x}/{command:02x}")
                if unique(fields, 1) != file_id:
                    raise ValueError("Chunk request changed file ID")
                offset = as_int(fields, 2)
                amount = as_int(fields, 3)
                retry = (last_block is not None and offset == last_block[0]
                         and amount == last_block[1])
                if (offset != expected_offset and not retry) or amount <= 0 or amount > 65536 or offset + amount > len(binary):
                    raise ValueError("Watch requested an invalid, repeated or out-of-range file block")
                if retry and last_block[2] >= MAX_FILE_BLOCK_RETRIES:
                    raise ValueError("Watch exceeded the bounded retry limit for a file block")
                if retry:
                    last_block = (last_block[0], last_block[1], last_block[2] + 1)
                    record("file_block_retry", offset=offset, size=amount,
                           attempt=last_block[2] + 1)
                chunk = binary[offset:offset + amount]
                packet_count = (len(chunk) + unit_size - 1) // unit_size
                if packet_count > 256:
                    raise ValueError("File packet sequence exceeds one byte")
                position = offset
                packets_sent = 0
                for index in range(packet_count):
                    part = chunk[index * unit_size:(index + 1) * unit_size]
                    plain = file_id + bytes((index,)) + position.to_bytes(4, "big") + part
                    if no_encrypt == b"\x00":
                        if counter >= 0xFFFFFFFF:
                            raise ValueError("Encryption counter exhausted")
                        counter += 1
                        iv = secrets.token_bytes(12) + counter.to_bytes(4, "big")
                        encoded = (encode_tlv(124, b"\x01") + encode_tlv(125, iv)
                                   + encode_tlv(126, encrypt_cbc(plain, session_key, iv)))
                    else:
                        encoded = plain
                    for packet in sliced_frames(0x28, 0x06, encoded, slice_size):
                        await write_file_frame(client, tx, packet)
                        packets_sent += 1
                    position += len(part)
                if not retry:
                    expected_offset += amount
                    last_block = (offset, amount, 0)
                record("file_block_sent", offset=offset, size=amount, packets=packets_sent,
                       next_offset=expected_offset, retry=retry,
                       sha256=hashlib.sha256(chunk).hexdigest())
            if not completed:
                raise TimeoutError("Upload exceeded the bounded chunk request count")
            if expected_offset != len(binary):
                raise ValueError(f"Watch completed after {expected_offset} of {len(binary)} bytes")

            service, command, confirm = await next_watch_request(timeout=30)
            if (service, command) != (0x27, 0x05):
                raise ValueError(f"Expected watchface confirmation, received {service:02x}/{command:02x}")
            face_name = unique(confirm, 1).decode("ascii")
            face_version = unique(confirm, 2).decode("ascii")
            if (face_name, face_version) != (name, version):
                raise ValueError("Installed face event identity mismatch")
            status(confirm)
            report_type = next((value for tag, value in confirm if tag == 3), b"\x00")
            await send_only(0x27, 0x05,
                            tlv(1, face_name.encode()) + tlv(2, face_version.encode())
                            + tlv(0x7F, (100000).to_bytes(4, "big")), encrypted=True)
            record("watchface_confirmed_without_activation", file_name=face_name,
                   version=face_version, report_type=report_type.hex())

            after = await catalog()
            matches = [face for face in after if (face["name"], face["version"]) == (name, version)]
            if len(matches) != 1:
                raise ValueError("Transferred face is absent or duplicated in fresh catalog")
            record("installation_verified", face=matches[0], sha256=digest.hex(), catalog=after)
            if activate:
                await set_active()
            if name == "092100001":
                saved_dir = PROJECT_ROOT / "analysis/watch-terminal"
                saved_dir.mkdir(parents=True, exist_ok=True)
                (saved_dir / "installed.bin").write_bytes(binary)
                (saved_dir / "installed.json").write_text(json.dumps({
                    "name": name, "version": version, "sha256": digest.hex(), "capture": str(run_log_path)}))
            return {"name": name, "version": version, "sha256": digest.hex(),
                    "capture": str(run_log_path), "active": activate}

    except BaseException as error:
        record("run_failed", error_type=type(error).__name__, error=str(error))
        raise
    finally:
        os.close(run_log)

