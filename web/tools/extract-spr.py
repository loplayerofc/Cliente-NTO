#!/usr/bin/env python3
"""Inspeciona/exporta sprites selecionados de SPR estendido (offsets de 32 bits).

A exportação serve apenas para inspeção técnica local. Não inclua os PNGs
extraídos no repositório nem os redistribua sem autorização do titular.
"""
from __future__ import annotations

import argparse
import json
import struct
import sys
import zlib
from pathlib import Path

HEADER_SIZE = 8
SPRITE_SIZE = 32
PIXEL_COUNT = SPRITE_SIZE * SPRITE_SIZE


class SprError(ValueError):
    pass


def read_spr(path: Path):
    data = path.read_bytes()
    if len(data) < HEADER_SIZE:
        raise SprError("Arquivo SPR menor que o cabeçalho mínimo.")
    signature, count = struct.unpack_from("<II", data, 0)
    table_end = HEADER_SIZE + count * 4
    if count == 0 or table_end > len(data):
        raise SprError(f"Contagem de sprites inválida: {count}.")
    offsets = struct.unpack_from(f"<{count}I", data, HEADER_SIZE)
    nonzero = [off for off in offsets if off]
    if not nonzero:
        raise SprError("Tabela de offsets sem sprites válidos.")
    if any(off < table_end or off >= len(data) for off in nonzero):
        raise SprError("A tabela contém offsets fora da área de dados do SPR.")
    if any(a > b for a, b in zip(nonzero, nonzero[1:])):
        raise SprError("Offsets de sprites fora de ordem.")

    ends = [len(data)] * count
    next_offset = len(data)
    for index in range(count - 1, -1, -1):
        ends[index] = next_offset
        if offsets[index]:
            next_offset = offsets[index]
    return data, signature, count, offsets, ends, table_end


def _record_bounds(data: bytes, offsets: tuple[int, ...], ends: tuple[int, ...], sprite_id: int):
    if sprite_id < 1 or sprite_id > len(offsets):
        raise SprError(f"Sprite ID {sprite_id} fora do intervalo 1..{len(offsets)}.")
    offset = offsets[sprite_id - 1]
    if offset == 0:
        raise SprError(f"Sprite ID {sprite_id} está vazio (offset 0).")
    limit = ends[sprite_id - 1]
    if offset + 5 > limit:
        raise SprError(f"Registro do sprite {sprite_id} truncado.")
    size = struct.unpack_from("<H", data, offset + 3)[0]
    start = offset + 5
    end = start + size
    if end > limit:
        raise SprError(f"Payload do sprite {sprite_id} ultrapassa o próximo offset.")
    return offset, limit, start, end, size


def validate_sprite(data: bytes, offsets: tuple[int, ...], ends: tuple[int, ...], sprite_id: int):
    if sprite_id < 1 or sprite_id > len(offsets):
        raise SprError(f"Sprite ID {sprite_id} fora do intervalo 1..{len(offsets)}.")
    if offsets[sprite_id - 1] == 0:
        return False
    _, _, cursor, payload_end, _ = _record_bounds(data, offsets, ends, sprite_id)
    pixel = 0
    while cursor < payload_end:
        if cursor + 4 > payload_end:
            raise SprError(f"Bloco RLE incompleto no sprite {sprite_id}.")
        transparent, colored = struct.unpack_from("<HH", data, cursor)
        cursor += 4
        pixel += transparent + colored
        cursor += colored * 3
        if cursor > payload_end:
            raise SprError(f"Dados RGB incompletos no sprite {sprite_id}.")
        if pixel > PIXEL_COUNT:
            raise SprError(f"RLE excede 32x32 no sprite {sprite_id}.")
    return True


def decode_sprite(data: bytes, offsets: tuple[int, ...], ends: tuple[int, ...], sprite_id: int):
    offset, _, cursor, payload_end, payload_size = _record_bounds(data, offsets, ends, sprite_id)
    transparent_key = tuple(data[offset:offset + 3])
    rgba = bytearray(PIXEL_COUNT * 4)
    pixel = 0
    opaque = 0

    while cursor < payload_end:
        if cursor + 4 > payload_end:
            raise SprError(f"Bloco RLE incompleto no sprite {sprite_id}.")
        transparent, colored = struct.unpack_from("<HH", data, cursor)
        cursor += 4
        pixel += transparent
        if pixel + colored > PIXEL_COUNT:
            raise SprError(f"RLE excede 32x32 no sprite {sprite_id}.")
        if cursor + colored * 3 > payload_end:
            raise SprError(f"Dados RGB incompletos no sprite {sprite_id}.")
        for _ in range(colored):
            r, g, b = data[cursor:cursor + 3]
            cursor += 3
            base = pixel * 4
            rgba[base:base + 4] = bytes((r, g, b, 255))
            pixel += 1
            opaque += 1

    xs, ys = [], []
    for index in range(PIXEL_COUNT):
        if rgba[index * 4 + 3]:
            xs.append(index % SPRITE_SIZE)
            ys.append(index // SPRITE_SIZE)
    bbox = [min(xs), min(ys), max(xs) + 1, max(ys) + 1] if xs else None
    return bytes(rgba), {
        "spriteId": sprite_id,
        "offset": offset,
        "payloadBytes": payload_size,
        "transparentKey": list(transparent_key),
        "opaquePixels": opaque,
        "bbox": bbox,
    }


def png_bytes(rgba: bytes) -> bytes:
    def chunk(kind: bytes, payload: bytes) -> bytes:
        body = kind + payload
        return struct.pack(">I", len(payload)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    raw = b"".join(
        b"\x00" + rgba[y * SPRITE_SIZE * 4:(y + 1) * SPRITE_SIZE * 4]
        for y in range(SPRITE_SIZE)
    )
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", SPRITE_SIZE, SPRITE_SIZE, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("spr", type=Path, help="Caminho para Tibia.spr")
    parser.add_argument("--ids", help="IDs separados por vírgula; ex.: 86,3124")
    parser.add_argument("--validate-all", action="store_true", help="Validar o RLE de todos os sprites")
    parser.add_argument("--out", type=Path, default=Path("spr-reference"), help="Pasta local de saída")
    args = parser.parse_args()

    try:
        data, signature, count, offsets, ends, table_end = read_spr(args.spr)
        ids = sorted(set(int(value.strip()) for value in args.ids.split(",") if value.strip())) if args.ids else []
        if not ids and not args.validate_all:
            print(json.dumps({
                "signature": f"0x{signature:08x}",
                "spriteCount": count,
                "tableEnd": table_end,
                "fileBytes": len(data),
                "nonEmptySprites": sum(1 for value in offsets if value),
            }, indent=2))
            return 0

        args.out.mkdir(parents=True, exist_ok=True)
        exported = []
        for sprite_id in ids:
            rgba, metadata = decode_sprite(data, offsets, ends, sprite_id)
            (args.out / f"sprite_{sprite_id}.png").write_bytes(png_bytes(rgba))
            exported.append(metadata)

        validated = None
        if args.validate_all:
            validated = sum(
                1 for sprite_id in range(1, count + 1)
                if validate_sprite(data, offsets, ends, sprite_id)
            )

        report = {
            "format": "extended-spr-u32-offsets",
            "signature": f"0x{signature:08x}",
            "spriteCount": count,
            "tableEnd": table_end,
            "fileBytes": len(data),
            "validatedSprites": validated,
            "exported": exported,
            "notice": "Uso local de referência; não redistribuir arte extraída sem autorização.",
        }
        (args.out / "index.json").write_text(
            json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        print(json.dumps(report, ensure_ascii=False, indent=2))
    except (OSError, ValueError, struct.error) as exc:
        print(f"ERRO: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
