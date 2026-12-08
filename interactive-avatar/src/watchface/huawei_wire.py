"""Bounded, unsliced Huawei LPv2 diagnostic frames.

Reference: Gadgetbridge HuaweiPacket, HuaweiTLV, HuaweiCrypto and GetAuthRequest.
Fragmented frames require a separate reassembler. Encrypted TLVs are decoded
separately after validation of the outer frame.
"""

import binascii
import hashlib
import hmac
import re

from cryptography.hazmat.primitives import padding
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes


def frame(service, command, payload=b""):
    body = bytes([service, command]) + payload
    if len(body) + 1 > 244:
        raise ValueError("Diagnostic frame exceeds the observed link size")
    packet = b"\x5a" + (len(body) + 1).to_bytes(2, "big") + b"\x00" + body
    return packet + binascii.crc_hqx(packet, 0).to_bytes(2, "big")


def parse_envelope(packet):
    packet = bytes(packet)
    if len(packet) < 8 or len(packet) > 249:
        raise ValueError("Invalid diagnostic frame size")
    if packet[0] != 0x5A or int.from_bytes(packet[1:3], "big") + 5 != len(packet):
        raise ValueError("Invalid frame header or length")
    if binascii.crc_hqx(packet[:-2], 0) != int.from_bytes(packet[-2:], "big"):
        raise ValueError("Invalid frame CRC")
    if packet[3] != 0:
        raise ValueError("Fragmented frames require a separate reassembler")
    return packet[4], packet[5], bytes(packet[6:-2])


def parse_frame(packet):
    service, command, payload = parse_envelope(packet)
    return service, command, parse_tlvs(payload)


class FileBlock:
    """Collect one bounded old-protocol block, with contiguous packet numbers."""

    def __init__(self, expected_size):
        if not 0 < expected_size <= 4096:
            raise ValueError("Invalid diagnostic block size")
        self.expected_size = expected_size
        self.data = bytearray()
        self.next_number = 0

    def add(self, number, data):
        if number != self.next_number or not data or self.complete:
            raise ValueError("Unexpected or duplicate file packet")
        if len(self.data) + len(data) > self.expected_size:
            raise ValueError("File block exceeds requested size")
        self.data.extend(data)
        self.next_number += 1

    @property
    def complete(self):
        return len(self.data) == self.expected_size


def validate_file_ack(fields, filename, offset):
    expected = {127: (100000).to_bytes(4, "big"), 1: filename.encode("ascii"), 2: offset.to_bytes(4, "big")}
    for tag, value in expected.items():
        received = [data for field_tag, data in fields if field_tag == tag]
        if received != [value]:
            raise ValueError("File acknowledgement status, name or offset mismatch")


def diagnostic_transfer_sizes(fields):
    """Require the observed old transfer format before reading or closing it."""
    values = {}
    for tag in (1, 3, 4):
        matches = [data for key, data in fields if key == tag]
        if len(matches) != 1:
            raise ValueError("Missing or duplicate diagnostic transfer parameter")
        values[tag] = matches[0]
    statuses = [data for tag, data in fields if tag == 127]
    if statuses and statuses != [(100000).to_bytes(4, "big")]:
        raise ValueError("Diagnostic transfer parameters returned an error")
    if values[1] != b"1.0.0" or len(values[3]) != 2 or len(values[4]) != 2:
        raise ValueError("Unsupported diagnostic transfer format")
    packet_size = int.from_bytes(values[3], "big")
    block_size = int.from_bytes(values[4], "big")
    # The diagnostic envelope allows 249 bytes, with 9 bytes of raw-packet overhead.
    if not 0 < packet_size <= min(249 - 9, block_size) <= block_size <= 4096:
        raise ValueError("Diagnostic transfer sizes exceed supported bounds")
    return packet_size, block_size


def parse_tlvs(payload):
    fields = []
    offset = 0
    while offset < len(payload):
        tag = payload[offset]
        offset += 1
        length = 0
        for _ in range(3):
            if offset >= len(payload):
                raise ValueError("Truncated TLV length")
            byte = payload[offset]
            offset += 1
            length = (length << 7) | (byte & 0x7F)
            if not byte & 0x80:
                break
        else:
            raise ValueError("TLV length exceeds diagnostic bounds")
        if offset + length > len(payload):
            raise ValueError("Truncated TLV value")
        fields.append((tag, bytes(payload[offset:offset + length])))
        offset += length
    return fields


def tlv(tag, value=b""):
    if len(value) >= 128:
        raise ValueError("Diagnostic requests use short TLVs")
    return bytes([tag, len(value)]) + value


def notification_payload(text, notification_id):
    """Build the bounded Gadgetbridge generic UTF-8 text notification."""
    if not text or not 0 <= notification_id <= 0xFFFF:
        raise ValueError("Notification requires text and a two-byte identifier")
    item = tlv(14, b"\x01") + tlv(15, b"\x02") + tlv(16, text.encode("utf-8"))
    content = tlv(132, tlv(140, tlv(141, item)))
    return tlv(1, notification_id.to_bytes(2, "big")) + tlv(2, b"\x7f") + tlv(3, b"\x01") + content


def call_overlay_payload(text, notification_id):
    if not text or not 0 < notification_id <= 0xFFFF:
        raise ValueError('Call overlay requires text and a nonzero two-byte identifier')
    items = b''.join(tlv(141, tlv(14, bytes([kind])) + tlv(15, b'\x02') +
                         tlv(16, text.encode('utf-8'))) for kind in (3, 2, 1))
    return (tlv(1, notification_id.to_bytes(2, 'big')) + tlv(2, b'\x01') +
            tlv(3, b'\x01') + tlv(132, tlv(140, items)))


def stop_overlay_payload(notification_id):
    if not 0 < notification_id <= 0xFFFF:
        raise ValueError('Stop overlay requires a nonzero two-byte identifier')
    return (tlv(1, notification_id.to_bytes(2, 'big')) + tlv(2, b'\x0c') +
            tlv(3, b'\x01') + tlv(4))


def auth_v1(server_nonce, client_nonce, response=False):
    if len(server_nonce) != 16 or len(client_nonce) != 16:
        raise ValueError("Authentication requires full nonces")
    secret = bytes.fromhex("70FB6C24035FDB552F38898AEEDE3F69")
    nonce = server_nonce + client_nonce
    message = b"\x01\x10" if response else b"\x01\x00"
    key = hmac.new(secret + message, nonce, hashlib.sha256).digest()
    return hmac.new(key, nonce, hashlib.sha256).digest()


def verify_auth_v1(fields, server_nonce, client_nonce):
    values = [value for tag, value in fields if tag == 1]
    return len(values) == 1 and hmac.compare_digest(values[0], auth_v1(server_nonce, client_nonce, response=True))


def device_key_v1(address):
    if not re.fullmatch(r"(?:[0-9A-F]{2}:){5}[0-9A-F]{2}", address):
        raise ValueError("Expected an uppercase device Bluetooth address")
    left = bytes.fromhex("6F756A796D777134636C763933373879")
    right = bytes.fromhex("6231306A676664397937767375646139")
    mixed = bytes(((a << 4) ^ b) & 255 for a, b in zip(left, right))
    digest = hashlib.sha256(mixed).digest()
    material = (address.replace(":", "") + "0000").encode("ascii")
    return hashlib.sha256(bytes((a >> 6) ^ b for a, b in zip(digest[:16], material))).digest()[:16]


def encrypt_cbc(data, key, iv):
    padder = padding.PKCS7(128).padder()
    padded = padder.update(data) + padder.finalize()
    encryptor = Cipher(algorithms.AES(key), modes.CBC(iv)).encryptor()
    return encryptor.update(padded) + encryptor.finalize()


def decrypt_cbc(data, key, iv):
    decryptor = Cipher(algorithms.AES(key), modes.CBC(iv)).decryptor()
    padded = decryptor.update(data) + decryptor.finalize()
    unpadder = padding.PKCS7(128).unpadder()
    return unpadder.update(padded) + unpadder.finalize()
