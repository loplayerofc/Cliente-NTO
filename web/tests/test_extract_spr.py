import importlib.util
import struct
import tempfile
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "tools" / "extract-spr.py"
SPEC = importlib.util.spec_from_file_location("extract_spr", MODULE_PATH)
SPR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(SPR)


def synthetic_spr():
    payload1 = struct.pack("<HH", 1023, 1) + bytes((12, 34, 56))
    record1 = bytes((255, 0, 255)) + struct.pack("<H", len(payload1)) + payload1
    payload2 = struct.pack("<HH", 1024, 0)
    record2 = bytes((255, 0, 255)) + struct.pack("<H", len(payload2)) + payload2
    offset1 = 16
    offset2 = offset1 + len(record1)
    return (struct.pack("<II", 0x12345678, 2)
            + struct.pack("<II", offset1, offset2) + record1 + record2)


def parsed_sample():
    raw = synthetic_spr()
    offsets = struct.unpack_from("<II", raw, 8)
    ends = [len(raw)] * len(offsets)
    next_offset = len(raw)
    for index in range(len(offsets) - 1, -1, -1):
        ends[index] = next_offset
        if offsets[index]:
            next_offset = offsets[index]
    return raw, offsets, ends


class ExtractSprTests(unittest.TestCase):
    def test_reads_extended_u32_header_and_offsets(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "sample.spr"
            path.write_bytes(synthetic_spr())
            data, signature, count, offsets, ends, table_end = SPR.read_spr(path)
            self.assertEqual(signature, 0x12345678)
            self.assertEqual(count, 2)
            self.assertEqual(offsets, (16, 28))
            self.assertEqual(table_end, 16)
            self.assertEqual(tuple(ends), (28, len(data)))

    def test_decodes_alpha_and_writes_png(self):
        data, offsets, ends = parsed_sample()
        rgba, meta = SPR.decode_sprite(data, offsets, ends, 1)
        self.assertEqual(meta["opaquePixels"], 1)
        self.assertEqual(meta["bbox"], [31, 31, 32, 32])
        self.assertEqual(rgba[-4:], bytes((12, 34, 56, 255)))
        self.assertTrue(SPR.png_bytes(rgba).startswith(b"\x89PNG\r\n\x1a\n"))

    def test_validates_transparent_sprite_and_rejects_bad_id(self):
        data, offsets, ends = parsed_sample()
        self.assertTrue(SPR.validate_sprite(data, offsets, ends, 2))
        with self.assertRaises(SPR.SprError):
            SPR.decode_sprite(data, offsets, ends, 3)


if __name__ == "__main__":
    unittest.main()
